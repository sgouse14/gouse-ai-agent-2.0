import { createHash, randomUUID } from 'node:crypto';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { runSecureBackupAgent, type SecureBackupAgentResult } from './saqlainSecureBackupAgent.ts';
import { type ApprovedBackupAgentConfig } from './saqlainApprovedBackupCycle.ts';
import { SAQLAIN_BACKUP_TEAM, type SaqlainBackupAgent } from './saqlainBackupTeam.ts';
import { verifyBackupCopy, verifyBackupManifest, type BackupManifest } from './saqlainBackupManifest.ts';
import { canonicalizePathForSafety, pathsOverlapByResolvedLocation } from './saqlainPathSafety.ts';
import { appendSaqlainAuditEvent, getSaqlainAuditBackendMode } from './saqlainAuditBackend.ts';
import { type BackupStorageResult } from './saqlainBackupStorage.ts';
import { type SaqlainGoogleCloudStorageArchiveReceipt } from './saqlainGoogleCloudStorageArchive.ts';
import { gousiyaFullProtectionEngine } from './gousiyaFullProtectionEngine.ts';
import { communicationFullProtectionEngine } from './communicationFullProtectionEngine.ts';
import { SAQLAIN_MAX_DEFENSIVE_AUTHORITY } from './saqlainSecurityPolicy.ts';

export type SecureBackupPostureStatus =
  | 'ARMED_STANDBY'
  | 'ACTIVE_VERIFIED'
  | 'STALE_WARNING'
  | 'HOLD'
  | 'LOCKDOWN';

export interface SecureBackupConfigurationStatus {
  configured: boolean;
  storageRootConfigured: boolean;
  approvedSourcesConfigured: readonly BackupManifest['source'][];
  auditFileConfigured: boolean;
  gcsArchiveBucketConfigured: boolean;
  offsiteRequired: boolean;
}

export interface BackupLedgerRecord {
  snapshotId: string;
  agentId: string;
  source: BackupManifest['source'];
  manifestSha256: string;
  verifiedFiles: number;
  createdAt: string;
  offsiteArchived: boolean;
}

export interface BackupVaultSweepReport {
  checkedAt: string;
  storageRoot: string;
  snapshotsInspected: number;
  verifiedSnapshots: number;
  corruptedSnapshots: readonly { snapshotId: string; reason: string }[];
  tamperDetected: boolean;
  originalsModified: false;
}

export interface SecureBackupFullCycleSummary {
  cycleId: string;
  status: 'VERIFIED' | 'PARTIAL' | 'HOLD';
  startedAt: string;
  finishedAt: string;
  agentResults: readonly SecureBackupAgentResult[];
  verifiedSnapshotsCount: number;
  totalVerifiedFiles: number;
  originalsModified: false;
  communicationEnvelopeId: string | null;
}

export interface SecureBackupFullPosture {
  engine: 'Saqlain Secure Backup Agent · Full Advanced Zero-Mutation Backup Engine';
  mode: 'autonomous-backend-only';
  status: SecureBackupPostureStatus;
  postureId: string;
  checkedAt: string;
  configuration: SecureBackupConfigurationStatus;
  disjointPathsVerified: boolean;
  pathFindings: readonly string[];
  cycleAgeMinutes: number | null;
  maxCycleAgeMinutes: number;
  ledgerCount: number;
  latestVaultSweep: BackupVaultSweepReport | null;
  latestCycle: SecureBackupFullCycleSummary | null;
  continuitySeal: {
    sealVersion: 1;
    sequence: number;
    previousSealHash: string;
    currentSealHash: string;
    verified: boolean;
  };
  safetyInvariants: {
    originalsRemainUntouched: true;
    originalsModified: false;
    allowDelete: false;
    allowOverwrite: false;
    overwriteVerifiedBackups: false;
    symlinkTraversalBlocked: true;
    disjointPathsEnforced: true;
  };
}

export interface SecureBackupFullEngineOptions {
  now?: () => Date;
  env?: NodeJS.ProcessEnv;
  maxCycleAgeMinutes?: number;
  onTamperDetected?: (reason: string) => void;
}

function parseApprovedRootsFromEnv(
  env: NodeJS.ProcessEnv,
): Partial<Record<BackupManifest['source'], string>> {
  const raw = env.SAQLAIN_BACKUP_APPROVED_ROOTS_JSON?.trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Partial<Record<BackupManifest['source'], string>> = {};
    for (const key of ['gouse-ai', 'saqlain-ai', 'protected-files'] as const) {
      if (typeof parsed[key] === 'string' && parsed[key]!.trim()) {
        out[key] = parsed[key]!.trim();
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function createSecureBackupFullEngine(options: SecureBackupFullEngineOptions = {}) {
  const now = options.now ?? (() => new Date());
  const readEnv = (): NodeJS.ProcessEnv => options.env ?? process.env;
  const maxCycleAgeMinutes = options.maxCycleAgeMinutes ?? 45;

  let sealSequence = 0;
  let previousSealHash = '0'.repeat(64);
  let latestCycle: SecureBackupFullCycleSummary | null = null;
  let latestVaultSweep: BackupVaultSweepReport | null = null;
  let tamperDetectedSticky = false;
  const tamperReasons: string[] = [];
  const ledger: BackupLedgerRecord[] = [];
  const knownSnapshotIds = new Set<string>();

  function inspectConfiguration(env: NodeJS.ProcessEnv): {
    status: SecureBackupConfigurationStatus;
    storageRoot: string;
    auditFilePath: string;
    approvedRoots: Partial<Record<BackupManifest['source'], string>>;
  } {
    const storageRoot = env.SAQLAIN_BACKUP_STORAGE_ROOT?.trim() || '';
    const auditFilePath =
      env.SAQLAIN_AUDIT_FILE?.trim() || env.GOUSIYA_AUDIT_FILE_PATH?.trim() || '';
    const approvedRoots = parseApprovedRootsFromEnv(env);
    const approvedSourcesConfigured = Object.keys(approvedRoots) as BackupManifest['source'][];
    const gcsArchiveBucketConfigured = Boolean(env.SAQLAIN_BACKUP_GCS_BUCKET?.trim());
    const offsiteRequired = env.SAQLAIN_BACKUP_OFFSITE_REQUIRED?.trim().toLowerCase() === 'true';

    const configured = Boolean(
      storageRoot &&
        auditFilePath &&
        approvedSourcesConfigured.length > 0 &&
        (!offsiteRequired || gcsArchiveBucketConfigured),
    );

    return {
      status: Object.freeze({
        configured,
        storageRootConfigured: Boolean(storageRoot),
        approvedSourcesConfigured: Object.freeze(approvedSourcesConfigured),
        auditFileConfigured: Boolean(auditFilePath),
        gcsArchiveBucketConfigured,
        offsiteRequired,
      }),
      storageRoot,
      auditFilePath,
      approvedRoots,
    };
  }

  async function validateDisjointPaths(
    storageRoot: string,
    auditFilePath: string,
    approvedRoots: Partial<Record<BackupManifest['source'], string>>,
  ): Promise<{ valid: boolean; findings: string[] }> {
    const findings: string[] = [];
    if (!storageRoot && !auditFilePath && Object.keys(approvedRoots).length === 0) {
      return { valid: true, findings };
    }
    try {
      const canonicalStorage = storageRoot ? await canonicalizePathForSafety(storageRoot) : null;
      const canonicalAudit = auditFilePath ? await canonicalizePathForSafety(auditFilePath) : null;

      if (canonicalStorage && canonicalAudit && pathsOverlapByResolvedLocation(canonicalStorage, canonicalAudit)) {
        findings.push('Backup storageRoot and audit log path overlap; disjoint paths required.');
      }

      for (const [source, root] of Object.entries(approvedRoots)) {
        if (!root) continue;
        const canonicalSource = await canonicalizePathForSafety(root);
        if (canonicalStorage && pathsOverlapByResolvedLocation(canonicalSource, canonicalStorage)) {
          findings.push(`Approved source "${source}" overlaps with backup storageRoot.`);
        }
        if (canonicalAudit && pathsOverlapByResolvedLocation(canonicalSource, canonicalAudit)) {
          findings.push(`Approved source "${source}" overlaps with durable audit log.`);
        }
      }
    } catch (err) {
      findings.push(
        err instanceof Error ? err.message : 'Unable to validate backup path isolation cleanly.',
      );
    }
    return { valid: findings.length === 0, findings };
  }

  async function sweepStorageVaultIntegrity(storageRootInput?: string): Promise<BackupVaultSweepReport> {
    const env = readEnv();
    const targetRoot = resolve(
      storageRootInput?.trim() || env.SAQLAIN_BACKUP_STORAGE_ROOT?.trim() || '',
    );
    if (!targetRoot || targetRoot === '/') {
      throw new Error('A valid backup storageRoot directory is required for vault sweep.');
    }

    const checkedAt = now().toISOString();
    const corruptedSnapshots: Array<{ snapshotId: string; reason: string }> = [];
    let snapshotsInspected = 0;
    let verifiedSnapshots = 0;

    const rootInfo = await lstat(targetRoot);
    if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
      corruptedSnapshots.push({
        snapshotId: 'storage-root',
        reason: 'Backup storage root is missing or is a symlink.',
      });
    } else {
      const entries = await readdir(targetRoot, { withFileTypes: true });
      for (const dirent of entries) {
        if (dirent.name.startsWith('.')) continue;
        snapshotsInspected += 1;
        const snapDir = join(targetRoot, dirent.name);
        try {
          const dirStat = await lstat(snapDir);
          if (!dirStat.isDirectory() || dirStat.isSymbolicLink()) {
            throw new Error('Snapshot entry must be a real non-symlink directory.');
          }
          const manifestPath = join(snapDir, 'backup-manifest.json');
          const manifestStat = await lstat(manifestPath);
          if (!manifestStat.isFile() || manifestStat.isSymbolicLink()) {
            throw new Error('backup-manifest.json must be a regular non-symlink file.');
          }
          const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as BackupManifest;
          if (!verifyBackupManifest(manifest) || manifest.snapshotId !== dirent.name) {
            throw new Error('Backup manifest hash verification or snapshot ID check failed.');
          }
          for (const entry of manifest.entries) {
            let cursor = snapDir;
            for (const segment of entry.relativePath.split('/')) {
              cursor = resolve(cursor, segment);
              const segStat = await lstat(cursor);
              if (segStat.isSymbolicLink()) {
                throw new Error(`Symlink tampering found in snapshot entry: ${entry.relativePath}`);
              }
            }
            const fileStat = await lstat(cursor);
            if (!fileStat.isFile()) {
              throw new Error(`Entry is not a regular file: ${entry.relativePath}`);
            }
            const bytes = new Uint8Array(await readFile(cursor));
            if (!verifyBackupCopy(entry, bytes).verified) {
              throw new Error(`SHA-256 mismatch detected for ${entry.relativePath}`);
            }
          }
          verifiedSnapshots += 1;
        } catch (err) {
          corruptedSnapshots.push({
            snapshotId: dirent.name,
            reason: err instanceof Error ? err.message : 'Snapshot integrity check failed.',
          });
        }
      }
    }

    const tamperDetected = corruptedSnapshots.length > 0;
    const report: BackupVaultSweepReport = Object.freeze({
      checkedAt,
      storageRoot: targetRoot,
      snapshotsInspected,
      verifiedSnapshots,
      corruptedSnapshots: Object.freeze(corruptedSnapshots),
      tamperDetected,
      originalsModified: false as const,
    });
    latestVaultSweep = report;

    if (tamperDetected) {
      tamperDetectedSticky = true;
      const reason = `Secure Backup vault sweep detected ${corruptedSnapshots.length} compromised snapshot(s): ${corruptedSnapshots[0].snapshotId} (${corruptedSnapshots[0].reason})`;
      tamperReasons.unshift(reason);
      if (tamperReasons.length > 20) tamperReasons.length = 20;
      options.onTamperDetected?.(reason);
      gousiyaFullProtectionEngine.notifySecurityEscalation({
        source: 'saqlain-secure-backup-agent',
        severity: 'critical',
        reason,
      });
    }

    return report;
  }

  async function runVerifiedBackupCycle(input: {
    config: ApprovedBackupAgentConfig;
    auditFilePath: string;
    projectId?: string;
    archiveSnapshot?: (snapshot: BackupStorageResult) => Promise<SaqlainGoogleCloudStorageArchiveReceipt>;
  }): Promise<SecureBackupFullCycleSummary> {
    const startedDate = now();
    const startedAt = startedDate.toISOString();
    const cycleId = 'saqlain-cycle-' + randomUUID();
    const projectId = input.projectId?.trim() || 'gouse-ai';

    const sourceBackupAgents = SAQLAIN_BACKUP_TEAM.filter(
      (agent: SaqlainBackupAgent) =>
        agent.role === 'BACKUP' &&
        agent.id !== 'saq-backup-verify' &&
        Boolean(input.config.sourceByAgentId[agent.id]),
    );

    if (sourceBackupAgents.length === 0) {
      throw new Error('At least one source-copying backup agent mapping is required.');
    }

    const agentResults: SecureBackupAgentResult[] = [];
    for (const agent of sourceBackupAgents) {
      const result = await runSecureBackupAgent({
        agent,
        cycleId,
        config: input.config,
        auditFilePath: input.auditFilePath,
        archiveSnapshot: input.archiveSnapshot,
      });
      agentResults.push(result);

      if (result.decision === 'VERIFIED' && result.snapshot) {
        if (knownSnapshotIds.has(result.snapshot.snapshotId)) {
          tamperDetectedSticky = true;
          throw new Error(`Duplicate snapshot ID detected (${result.snapshot.snapshotId}); overwrite blocked.`);
        }
        knownSnapshotIds.add(result.snapshot.snapshotId);
        ledger.unshift(
          Object.freeze({
            snapshotId: result.snapshot.snapshotId,
            agentId: result.agentId,
            source: result.source,
            manifestSha256: result.snapshot.manifest.manifestSha256,
            verifiedFiles: result.verifiedFiles,
            createdAt: result.snapshot.manifest.createdAt,
            offsiteArchived: Boolean(result.remoteArchive),
          }),
        );
        if (ledger.length > 200) ledger.length = 200;
      }
    }

    const verifiedCount = agentResults.filter((r) => r.decision === 'VERIFIED').length;
    const totalVerifiedFiles = agentResults.reduce((acc, r) => acc + r.verifiedFiles, 0);
    const status: SecureBackupFullCycleSummary['status'] =
      verifiedCount === agentResults.length
        ? 'VERIFIED'
        : verifiedCount > 0
          ? 'PARTIAL'
          : 'HOLD';

    // Run cross-agent Communication handoff cleanly with prior results
    const commResult = communicationFullProtectionEngine.prepareSignedInternalReport({
      actorId: 'saq-communication-agent',
      actorAuthenticated: true,
      projectId,
      cycleId,
      priorResults: agentResults.map((r) => ({
        agentId: r.agentId,
        role: 'BACKUP',
        status: r.decision,
        summary: r.reason,
      })),
    });

    if (status !== 'VERIFIED') {
      gousiyaFullProtectionEngine.notifySecurityEscalation({
        source: 'saqlain-secure-backup-agent',
        severity: 'high',
        reason: `Secure backup cycle ${cycleId} ended with status=${status}.`,
      });
    }

    const summary: SecureBackupFullCycleSummary = Object.freeze({
      cycleId,
      status,
      startedAt,
      finishedAt: now().toISOString(),
      agentResults: Object.freeze(agentResults),
      verifiedSnapshotsCount: verifiedCount,
      totalVerifiedFiles,
      originalsModified: false as const,
      communicationEnvelopeId: commResult.envelope?.envelopeId ?? null,
    });

    latestCycle = summary;
    return summary;
  }

  function clearTamperHold(actorId = 'operator'): void {
    tamperDetectedSticky = false;
    tamperReasons.length = 0;
    void persistBackupEngineAudit({
      eventType: 'SAQLAIN_SECURE_BACKUP_HOLD_CLEARED',
      actorId: actorId.trim() || 'operator',
      outcome: 'INFO',
      occurredAt: now().toISOString(),
      details: { originalsModified: false },
    });
  }

  async function evaluatePostureAsync(): Promise<SecureBackupFullPosture> {
    const currentDate = now();
    const checkedAt = currentDate.toISOString();
    const env = readEnv();
    const cfg = inspectConfiguration(env);
    const disjoint = await validateDisjointPaths(cfg.storageRoot, cfg.auditFilePath, cfg.approvedRoots);

    const pathFindings = [...disjoint.findings, ...tamperReasons];

    let cycleAgeMinutes: number | null = null;
    if (latestCycle) {
      cycleAgeMinutes = Math.max(
        0,
        Math.round((currentDate.getTime() - Date.parse(latestCycle.finishedAt)) / 60_000),
      );
    }

    let status: SecureBackupPostureStatus;
    if (tamperDetectedSticky || !disjoint.valid || latestVaultSweep?.tamperDetected) {
      status = 'LOCKDOWN';
    } else if (latestCycle?.status === 'HOLD' || latestCycle?.status === 'PARTIAL') {
      status = 'HOLD';
    } else if (cycleAgeMinutes !== null && cycleAgeMinutes > maxCycleAgeMinutes) {
      status = 'STALE_WARNING';
    } else if (
      latestCycle?.status === 'VERIFIED' ||
      (latestVaultSweep && latestVaultSweep.verifiedSnapshots > 0 && !latestVaultSweep.tamperDetected)
    ) {
      status = 'ACTIVE_VERIFIED';
    } else {
      status = 'ARMED_STANDBY';
    }

    sealSequence += 1;
    const sealPayload = JSON.stringify({
      sequence: sealSequence,
      previousSealHash,
      checkedAt,
      status,
      ledgerCount: ledger.length,
      disjointValid: disjoint.valid,
    });
    const currentSealHash = createHash('sha256').update(sealPayload, 'utf8').digest('hex');
    const prev = previousSealHash;
    previousSealHash = currentSealHash;

    return Object.freeze({
      engine: 'Saqlain Secure Backup Agent · Full Advanced Zero-Mutation Backup Engine' as const,
      mode: 'autonomous-backend-only' as const,
      status,
      postureId: 'saq-backup-posture-' + randomUUID(),
      checkedAt,
      configuration: cfg.status,
      disjointPathsVerified: disjoint.valid,
      pathFindings: Object.freeze(pathFindings),
      cycleAgeMinutes,
      maxCycleAgeMinutes,
      ledgerCount: ledger.length,
      latestVaultSweep,
      latestCycle,
      continuitySeal: Object.freeze({
        sealVersion: 1 as const,
        sequence: sealSequence,
        previousSealHash: prev,
        currentSealHash,
        verified: status === 'ACTIVE_VERIFIED' || status === 'ARMED_STANDBY',
      }),
      safetyInvariants: Object.freeze({
        originalsRemainUntouched: true as const,
        originalsModified: false as const,
        allowDelete: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowDelete,
        allowOverwrite: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowOverwrite,
        overwriteVerifiedBackups: false as const,
        symlinkTraversalBlocked: true as const,
        disjointPathsEnforced: true as const,
      }),
    });
  }

  return Object.freeze({
    runVerifiedBackupCycle,
    sweepStorageVaultIntegrity,
    evaluatePostureAsync,
    clearTamperHold,
    getLedger: () => Object.freeze([...ledger]),
  });
}

async function persistBackupEngineAudit(input: {
  eventType: string;
  actorId: string;
  outcome: 'ALLOW' | 'DENY' | 'HOLD' | 'INFO';
  occurredAt: string;
  details: Record<string, unknown>;
}): Promise<void> {
  try {
    const mode = getSaqlainAuditBackendMode();
    const auditFile = process.env.SAQLAIN_AUDIT_FILE?.trim() || process.env.GOUSIYA_AUDIT_FILE_PATH?.trim();
    if (mode === 'file' && !auditFile) return;
    await appendSaqlainAuditEvent(auditFile || '', {
      eventType: input.eventType,
      actorId: input.actorId,
      outcome: input.outcome,
      resource: 'saqlain-secure-backup-full-engine',
      occurredAt: input.occurredAt,
      details: input.details,
    });
  } catch {
    // Non-blocking audit helper never relaxes path or checksum locks.
  }
}

export const secureBackupFullEngine = createSecureBackupFullEngine();
