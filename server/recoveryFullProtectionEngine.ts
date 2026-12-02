import { createHash, randomUUID } from 'node:crypto';
import { lstat, readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { runRecoveryRehearsal, type RecoveryRehearsalResult } from './saqlainRecoveryAgent.ts';
import { verifyBackupCopy, verifyBackupManifest, type BackupManifest } from './saqlainBackupManifest.ts';
import { canonicalizePathForSafety, pathsOverlapByResolvedLocation } from './saqlainPathSafety.ts';
import { appendSaqlainAuditEvent, getSaqlainAuditBackendMode } from './saqlainAuditBackend.ts';
import { createSaqlainMonitoringAlertWebhookFromEnv } from './saqlainMonitoringAlertWebhook.ts';
import { gousiyaFullProtectionEngine } from './gousiyaFullProtectionEngine.ts';
import { communicationFullProtectionEngine } from './communicationFullProtectionEngine.ts';
import { SAQLAIN_MAX_DEFENSIVE_AUTHORITY } from './saqlainSecurityPolicy.ts';

export type RecoveryFullPostureStatus =
  | 'ARMED_STANDBY'
  | 'READY'
  | 'REHEARSAL_VERIFIED'
  | 'HOLD'
  | 'LOCKDOWN';

export interface RecoveryConfigurationStatus {
  configured: boolean;
  stagingRootConfigured: boolean;
  storageRootConfigured: boolean;
  auditFileConfigured: boolean;
  disjointPathsVerified: boolean;
  findings: readonly string[];
}

export interface RecoveryRehearsalLedgerEntry {
  rehearsalId: string;
  cycleId: string;
  recoveryAgentId: string;
  decision: RecoveryRehearsalResult['decision'];
  sourceSnapshotDirectory: string;
  sourceSnapshotId: string;
  stagingSnapshotDirectory: string | null;
  stagingSnapshotId: string | null;
  verifiedFiles: number;
  sourceManifestSha256: string | null;
  stagingManifestSha256: string | null;
  crossParityVerified: boolean;
  originalsModified: false;
  promotionAllowed: false;
  communicationEnvelopeId: string | null;
  executedAt: string;
  reason: string;
}

export interface StagingVaultSweepReport {
  checkedAt: string;
  stagingRoot: string;
  stagedSnapshotsInspected: number;
  verifiedSnapshots: number;
  corruptedSnapshots: readonly { snapshotId: string; reason: string }[];
  tamperDetected: boolean;
  originalsModified: false;
  promotionAllowed: false;
}

export interface RecoveryFullPosture {
  engine: 'Saqlain Recovery Agent · Full Advanced Isolated Staging & Forensics Engine';
  mode: 'autonomous-backend-only';
  status: RecoveryFullPostureStatus;
  postureId: string;
  checkedAt: string;
  configuration: RecoveryConfigurationStatus;
  totalRehearsals: number;
  verifiedRehearsals: number;
  heldRehearsals: number;
  latestRehearsal: RecoveryRehearsalLedgerEntry | null;
  latestStagingSweep: StagingVaultSweepReport | null;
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
    promotionAllowed: false;
    productionPromotionAllowed: false;
    autoPromotionBlocked: true;
    allowDelete: false;
    allowOverwrite: false;
    symlinkTraversalBlocked: true;
    disjointPathsEnforced: true;
  };
}

export interface RecoveryFullEngineOptions {
  now?: () => Date;
  env?: NodeJS.ProcessEnv;
  maxRecoveryFiles?: number;
  maxRecoveryBytes?: number;
  enableWebhookAlerts?: boolean;
  onTamperDetected?: (reason: string) => void;
}

function parseApprovedRoots(env: NodeJS.ProcessEnv): string[] {
  const raw = env.SAQLAIN_BACKUP_APPROVED_ROOTS_JSON?.trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return [];
    return Object.values(parsed).filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  } catch {
    return [];
  }
}

export function createRecoveryFullProtectionEngine(options: RecoveryFullEngineOptions = {}) {
  const now = options.now ?? (() => new Date());
  const readEnv = (): NodeJS.ProcessEnv => options.env ?? process.env;
  const maxRecoveryFiles = options.maxRecoveryFiles ?? 10_000;
  const maxRecoveryBytes = options.maxRecoveryBytes ?? 512 * 1024 * 1024;

  let sealSequence = 0;
  let previousSealHash = '0'.repeat(64);
  let latestRehearsal: RecoveryRehearsalLedgerEntry | null = null;
  let latestStagingSweep: StagingVaultSweepReport | null = null;
  let tamperSticky = false;
  const stickyFindings: string[] = [];
  const ledger: RecoveryRehearsalLedgerEntry[] = [];

  async function inspectConfiguration(env: NodeJS.ProcessEnv): Promise<{
    config: RecoveryConfigurationStatus;
    stagingRoot: string;
    storageRoot: string;
    auditFilePath: string;
  }> {
    const stagingRoot = env.SAQLAIN_RECOVERY_STAGING_ROOT?.trim() || '';
    const storageRoot = env.SAQLAIN_BACKUP_STORAGE_ROOT?.trim() || '';
    const auditFilePath =
      env.SAQLAIN_AUDIT_FILE?.trim() || env.GOUSIYA_AUDIT_FILE_PATH?.trim() || '';
    const approvedSourceRoots = parseApprovedRoots(env);

    const findings: string[] = [...stickyFindings];

    try {
      const canonicalStaging = stagingRoot ? await canonicalizePathForSafety(stagingRoot) : null;
      const canonicalStorage = storageRoot ? await canonicalizePathForSafety(storageRoot) : null;
      const canonicalAudit = auditFilePath ? await canonicalizePathForSafety(auditFilePath) : null;

      if (canonicalStaging) {
        const stagingStat = await lstat(resolve(stagingRoot)).catch((err) => {
          if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
          throw err;
        });
        if (stagingStat && (stagingStat.isSymbolicLink() || !stagingStat.isDirectory())) {
          findings.push('SAQLAIN_RECOVERY_STAGING_ROOT must be a regular non-symlink directory.');
        }
      }

      if (canonicalStaging && canonicalStorage && pathsOverlapByResolvedLocation(canonicalStaging, canonicalStorage)) {
        findings.push('Recovery stagingRoot overlaps backup storageRoot; strict separation is required.');
      }
      if (canonicalStaging && canonicalAudit && pathsOverlapByResolvedLocation(canonicalStaging, canonicalAudit)) {
        findings.push('Recovery stagingRoot overlaps durable audit log path; strict separation is required.');
      }
      for (const sourceRoot of approvedSourceRoots) {
        const canonicalSource = await canonicalizePathForSafety(sourceRoot);
        if (canonicalStaging && pathsOverlapByResolvedLocation(canonicalStaging, canonicalSource)) {
          findings.push('Recovery stagingRoot overlaps an approved original source directory.');
        }
      }
    } catch (err) {
      findings.push(
        err instanceof Error ? err.message : 'Unable to validate recovery path isolation.',
      );
    }

    const disjointPathsVerified = findings.length === 0;
    const configured = Boolean(stagingRoot && auditFilePath);

    return {
      config: Object.freeze({
        configured,
        stagingRootConfigured: Boolean(stagingRoot),
        storageRootConfigured: Boolean(storageRoot),
        auditFileConfigured: Boolean(auditFilePath),
        disjointPathsVerified,
        findings: Object.freeze(findings),
      }),
      stagingRoot,
      storageRoot,
      auditFilePath,
    };
  }

  async function forensicsVerifySourceSnapshot(sourceDirInput: string): Promise<{
    ok: boolean;
    manifest: BackupManifest | null;
    totalBytes: number;
    fileHashes: Map<string, string>;
    reason?: string;
    tamperDetected: boolean;
  }> {
    const sourceDir = resolve(sourceDirInput);
    const fileHashes = new Map<string, string>();
    try {
      await canonicalizePathForSafety(sourceDir);
      const dirStat = await lstat(sourceDir);
      if (!dirStat.isDirectory() || dirStat.isSymbolicLink()) {
        return {
          ok: false,
          manifest: null,
          totalBytes: 0,
          fileHashes,
          tamperDetected: true,
          reason: 'Source snapshot directory must be a regular non-symlink directory.',
        };
      }
      const manifestPath = join(sourceDir, 'backup-manifest.json');
      const manifestStat = await lstat(manifestPath);
      if (!manifestStat.isFile() || manifestStat.isSymbolicLink()) {
        return {
          ok: false,
          manifest: null,
          totalBytes: 0,
          fileHashes,
          tamperDetected: true,
          reason: 'Source backup-manifest.json must be a regular non-symlink file.',
        };
      }
      const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as BackupManifest;
      if (!verifyBackupManifest(manifest)) {
        return {
          ok: false,
          manifest: null,
          totalBytes: 0,
          fileHashes,
          tamperDetected: true,
          reason: 'Source backup manifest integrity verification failed.',
        };
      }
      if (manifest.entries.length > maxRecoveryFiles) {
        return {
          ok: false,
          manifest,
          totalBytes: 0,
          fileHashes,
          tamperDetected: false,
          reason: `Snapshot exceeds maxRecoveryFiles limit (${maxRecoveryFiles}).`,
        };
      }

      let totalBytes = 0;
      for (const entry of manifest.entries) {
        let cursor = sourceDir;
        for (const segment of entry.relativePath.split('/')) {
          cursor = resolve(cursor, segment);
          const segStat = await lstat(cursor);
          if (segStat.isSymbolicLink()) {
            return {
              ok: false,
              manifest,
              totalBytes,
              fileHashes,
              tamperDetected: true,
              reason: `Symlink detected in recovery source snapshot: ${entry.relativePath}`,
            };
          }
        }
        const fileStat = await lstat(cursor);
        if (!fileStat.isFile()) {
          return {
            ok: false,
            manifest,
            totalBytes,
            fileHashes,
            tamperDetected: true,
            reason: `Snapshot entry is not a regular file: ${entry.relativePath}`,
          };
        }
        totalBytes += fileStat.size;
        if (totalBytes > maxRecoveryBytes) {
          return {
            ok: false,
            manifest,
            totalBytes,
            fileHashes,
            tamperDetected: false,
            reason: `Snapshot exceeds maxRecoveryBytes limit (${maxRecoveryBytes}).`,
          };
        }
        const bytes = new Uint8Array(await readFile(cursor));
        const verified = verifyBackupCopy(entry, bytes);
        if (!verified.verified) {
          return {
            ok: false,
            manifest,
            totalBytes,
            fileHashes,
            tamperDetected: true,
            reason: `Snapshot file checksum mismatch: ${entry.relativePath}`,
          };
        }
        fileHashes.set(entry.relativePath, verified.actualSha256);
      }

      return { ok: true, manifest, totalBytes, fileHashes, tamperDetected: false };
    } catch (err) {
      return {
        ok: false,
        manifest: null,
        totalBytes: 0,
        fileHashes,
        tamperDetected: true,
        reason: err instanceof Error ? err.message : 'Forensic source snapshot verification failed.',
      };
    }
  }

  async function verifyStagingCrossParity(
    stagingDirectory: string,
    expectedHashes: Map<string, string>,
  ): Promise<{ parityOk: boolean; stagingManifestSha256: string | null; reason?: string }> {
    try {
      const manifestPath = join(stagingDirectory, 'backup-manifest.json');
      const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as BackupManifest;
      if (!verifyBackupManifest(manifest) || manifest.entries.length !== expectedHashes.size) {
        return {
          parityOk: false,
          stagingManifestSha256: manifest?.manifestSha256 ?? null,
          reason: 'Staging snapshot manifest entry count or hash validation failed.',
        };
      }
      for (const entry of manifest.entries) {
        const expected = expectedHashes.get(entry.relativePath);
        if (!expected || expected !== entry.sha256) {
          return {
            parityOk: false,
            stagingManifestSha256: manifest.manifestSha256,
            reason: `Cross-parity SHA-256 mismatch on staged file: ${entry.relativePath}`,
          };
        }
      }
      return { parityOk: true, stagingManifestSha256: manifest.manifestSha256 };
    } catch (err) {
      return {
        parityOk: false,
        stagingManifestSha256: null,
        reason: err instanceof Error ? err.message : 'Unable to verify staging cross-parity.',
      };
    }
  }

  function triggerTamperEscalation(reason: string, executedAt: string): void {
    tamperSticky = true;
    stickyFindings.unshift(reason);
    if (stickyFindings.length > 20) stickyFindings.length = 20;
    options.onTamperDetected?.(reason);
    gousiyaFullProtectionEngine.notifySecurityEscalation({
      source: 'saqlain-recovery-full-engine',
      severity: 'critical',
      reason,
    });
    if (options.enableWebhookAlerts !== false) {
      void dispatchWebhookAlert(reason, executedAt);
    }
  }

  async function runProtectedRecoveryRehearsal(input: {
    sourceSnapshotDirectory: string;
    stagingRoot?: string;
    auditFilePath?: string;
    recoveryAgentId?: string;
    projectId?: string;
  }): Promise<RecoveryRehearsalLedgerEntry> {
    const env = readEnv();
    const currentDate = now();
    const executedAt = currentDate.toISOString();
    const rehearsalId = 'saq-rec-' + randomUUID();
    const cycleId = 'saqlain-cycle-' + randomUUID();
    const recoveryAgentId = input.recoveryAgentId?.trim() || 'saq-recovery-primary';
    const projectId = input.projectId?.trim() || 'gouse-ai';

    const stagingRoot = input.stagingRoot?.trim() || env.SAQLAIN_RECOVERY_STAGING_ROOT?.trim() || '';
    const auditFilePath =
      input.auditFilePath?.trim() ||
      env.SAQLAIN_AUDIT_FILE?.trim() ||
      env.GOUSIYA_AUDIT_FILE_PATH?.trim() ||
      '';

    if (!stagingRoot) {
      throw new Error('Recovery stagingRoot is required.');
    }
    if (!auditFilePath) {
      throw new Error('Durable auditFilePath is required for recovery rehearsals.');
    }

    // 1. Strict disjoint check BEFORE forensic reads or writes
    const canonicalSource = await canonicalizePathForSafety(input.sourceSnapshotDirectory);
    const canonicalStaging = await canonicalizePathForSafety(stagingRoot);
    const canonicalAudit = await canonicalizePathForSafety(auditFilePath);
    if (
      pathsOverlapByResolvedLocation(canonicalSource, canonicalStaging) ||
      pathsOverlapByResolvedLocation(canonicalSource, canonicalAudit) ||
      pathsOverlapByResolvedLocation(canonicalStaging, canonicalAudit)
    ) {
      const reason = 'Recovery source, staging, and audit paths must be completely disjoint.';
      const heldEntry: RecoveryRehearsalLedgerEntry = Object.freeze({
        rehearsalId,
        cycleId,
        recoveryAgentId,
        decision: 'HOLD',
        sourceSnapshotDirectory: resolve(input.sourceSnapshotDirectory),
        sourceSnapshotId: 'unknown',
        stagingSnapshotDirectory: null,
        stagingSnapshotId: null,
        verifiedFiles: 0,
        sourceManifestSha256: null,
        stagingManifestSha256: null,
        crossParityVerified: false,
        originalsModified: false as const,
        promotionAllowed: false as const,
        communicationEnvelopeId: null,
        executedAt,
        reason,
      });
      latestRehearsal = heldEntry;
      ledger.unshift(heldEntry);
      if (ledger.length > 100) ledger.length = 100;
      return heldEntry;
    }

    // 2. Pre-recovery forensic validation (rejects symlinks, corruption, size bombs)
    const forensics = await forensicsVerifySourceSnapshot(input.sourceSnapshotDirectory);
    if (!forensics.ok || !forensics.manifest) {
      const reason = forensics.reason || 'Forensic snapshot verification failed.';
      if (forensics.tamperDetected) {
        triggerTamperEscalation(reason, executedAt);
      }
      const comm = communicationFullProtectionEngine.prepareSignedInternalReport({
        actorId: 'saq-communication-agent',
        actorAuthenticated: true,
        projectId,
        cycleId,
        priorResults: [
          {
            agentId: recoveryAgentId,
            role: 'RECOVERY',
            status: 'HOLD',
            summary: reason,
          },
        ],
      });
      await persistRecoveryAudit({
        eventType: 'SAQLAIN_RECOVERY_FORENSIC_HOLD',
        actorId: recoveryAgentId,
        outcome: 'HOLD',
        resource: forensics.manifest?.snapshotId || 'unknown',
        occurredAt: executedAt,
        details: {
          rehearsalId,
          tamperDetected: forensics.tamperDetected,
          originalsModified: false,
          promotionAllowed: false,
          reason: reason.slice(0, 500),
        },
      }, auditFilePath);

      const heldEntry: RecoveryRehearsalLedgerEntry = Object.freeze({
        rehearsalId,
        cycleId,
        recoveryAgentId,
        decision: 'HOLD',
        sourceSnapshotDirectory: resolve(input.sourceSnapshotDirectory),
        sourceSnapshotId: forensics.manifest?.snapshotId ?? 'unknown',
        stagingSnapshotDirectory: null,
        stagingSnapshotId: null,
        verifiedFiles: 0,
        sourceManifestSha256: forensics.manifest?.manifestSha256 ?? null,
        stagingManifestSha256: null,
        crossParityVerified: false,
        originalsModified: false as const,
        promotionAllowed: false as const,
        communicationEnvelopeId: comm.envelope?.envelopeId ?? null,
        executedAt,
        reason,
      });
      latestRehearsal = heldEntry;
      ledger.unshift(heldEntry);
      if (ledger.length > 100) ledger.length = 100;
      return heldEntry;
    }

    // 3. Isolated staging rehearsal
    const stagingSnapshotId = `rec-${forensics.manifest.snapshotId}-${randomUUID().slice(0, 8)}`.slice(0, 120);
    const rehearsalResult = await runRecoveryRehearsal({
      sourceSnapshotDirectory: input.sourceSnapshotDirectory,
      stagingRoot,
      auditFilePath,
      recoveryAgentId,
      stagingSnapshotId,
      now: currentDate,
    });

    // 4. Independent cross-parity hash check between source & staged copy
    let crossParityVerified = false;
    let stagingManifestSha256: string | null = null;
    let finalDecision = rehearsalResult.decision;
    let finalReason = rehearsalResult.reason;

    if (rehearsalResult.decision === 'VERIFIED' && rehearsalResult.stagingSnapshot) {
      const parity = await verifyStagingCrossParity(
        rehearsalResult.stagingSnapshot.directory,
        forensics.fileHashes,
      );
      crossParityVerified = parity.parityOk;
      stagingManifestSha256 = parity.stagingManifestSha256;
      if (!parity.parityOk) {
        finalDecision = 'HOLD';
        finalReason = parity.reason || 'Post-copy cross-parity verification failed.';
        triggerTamperEscalation(finalReason, executedAt);
      }
    }

    const comm = communicationFullProtectionEngine.prepareSignedInternalReport({
      actorId: 'saq-communication-agent',
      actorAuthenticated: true,
      projectId,
      cycleId,
      priorResults: [
        {
          agentId: recoveryAgentId,
          role: 'RECOVERY',
          status: finalDecision === 'VERIFIED' ? 'VERIFIED' : 'HOLD',
          summary: finalReason,
        },
      ],
    });

    const entry: RecoveryRehearsalLedgerEntry = Object.freeze({
      rehearsalId,
      cycleId,
      recoveryAgentId,
      decision: finalDecision,
      sourceSnapshotDirectory: resolve(input.sourceSnapshotDirectory),
      sourceSnapshotId: rehearsalResult.sourceSnapshotId,
      stagingSnapshotDirectory: rehearsalResult.stagingSnapshot?.directory ?? null,
      stagingSnapshotId: rehearsalResult.stagingSnapshot?.snapshotId ?? null,
      verifiedFiles: rehearsalResult.verifiedFiles,
      sourceManifestSha256: forensics.manifest.manifestSha256,
      stagingManifestSha256,
      crossParityVerified,
      originalsModified: false as const,
      promotionAllowed: false as const,
      communicationEnvelopeId: comm.envelope?.envelopeId ?? null,
      executedAt,
      reason: finalReason,
    });

    latestRehearsal = entry;
    ledger.unshift(entry);
    if (ledger.length > 100) ledger.length = 100;
    return entry;
  }

  async function sweepStagingVaultIntegrity(stagingRootInput?: string): Promise<StagingVaultSweepReport> {
    const env = readEnv();
    const targetRoot = resolve(
      stagingRootInput?.trim() || env.SAQLAIN_RECOVERY_STAGING_ROOT?.trim() || '',
    );
    if (!targetRoot || targetRoot === '/') {
      throw new Error('A valid recovery stagingRoot directory is required for staging sweep.');
    }

    const checkedAt = now().toISOString();
    const corruptedSnapshots: Array<{ snapshotId: string; reason: string }> = [];
    let stagedSnapshotsInspected = 0;
    let verifiedSnapshots = 0;

    const rootInfo = await lstat(targetRoot);
    if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
      corruptedSnapshots.push({
        snapshotId: 'staging-root',
        reason: 'Recovery staging root must be a regular non-symlink directory.',
      });
    } else {
      const entries = await readdir(targetRoot, { withFileTypes: true });
      for (const dirent of entries) {
        if (dirent.name.startsWith('.')) continue;
        stagedSnapshotsInspected += 1;
        const snapDir = join(targetRoot, dirent.name);
        try {
          const dirStat = await lstat(snapDir);
          if (!dirStat.isDirectory() || dirStat.isSymbolicLink()) {
            throw new Error('Staged snapshot entry must be a regular non-symlink directory.');
          }
          const manifestPath = join(snapDir, 'backup-manifest.json');
          const manifestStat = await lstat(manifestPath);
          if (!manifestStat.isFile() || manifestStat.isSymbolicLink()) {
            throw new Error('Staged backup-manifest.json must be a regular non-symlink file.');
          }
          const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as BackupManifest;
          if (!verifyBackupManifest(manifest) || manifest.snapshotId !== dirent.name) {
            throw new Error('Staged manifest integrity or snapshotId verification failed.');
          }
          for (const item of manifest.entries) {
            let cursor = snapDir;
            for (const part of item.relativePath.split('/')) {
              cursor = resolve(cursor, part);
              const partStat = await lstat(cursor);
              if (partStat.isSymbolicLink()) {
                throw new Error(`Symlink found inside staged recovery snapshot: ${item.relativePath}`);
              }
            }
            const fileStat = await lstat(cursor);
            if (!fileStat.isFile()) {
              throw new Error(`Staged entry is not a regular file: ${item.relativePath}`);
            }
            const bytes = new Uint8Array(await readFile(cursor));
            if (!verifyBackupCopy(item, bytes).verified) {
              throw new Error(`Checksum mismatch in staged copy: ${item.relativePath}`);
            }
          }
          verifiedSnapshots += 1;
        } catch (err) {
          corruptedSnapshots.push({
            snapshotId: dirent.name,
            reason: err instanceof Error ? err.message : 'Staging snapshot verification failed.',
          });
        }
      }
    }

    const tamperDetected = corruptedSnapshots.length > 0;
    const report: StagingVaultSweepReport = Object.freeze({
      checkedAt,
      stagingRoot: targetRoot,
      stagedSnapshotsInspected,
      verifiedSnapshots,
      corruptedSnapshots: Object.freeze(corruptedSnapshots),
      tamperDetected,
      originalsModified: false as const,
      promotionAllowed: false as const,
    });
    latestStagingSweep = report;

    if (tamperDetected) {
      triggerTamperEscalation(
        `Recovery staging sweep detected ${corruptedSnapshots.length} compromised snapshot(s): ${corruptedSnapshots[0].snapshotId} (${corruptedSnapshots[0].reason})`,
        checkedAt,
      );
    }

    return report;
  }

  function clearTamperHold(actorId = 'operator'): void {
    tamperSticky = false;
    stickyFindings.length = 0;
    void persistRecoveryAudit({
      eventType: 'SAQLAIN_RECOVERY_HOLD_CLEARED',
      actorId: actorId.trim() || 'operator',
      outcome: 'INFO',
      resource: 'saqlain-recovery-full-engine',
      occurredAt: now().toISOString(),
      details: { originalsModified: false, promotionAllowed: false },
    });
  }

  async function evaluatePostureAsync(): Promise<RecoveryFullPosture> {
    const currentDate = now();
    const checkedAt = currentDate.toISOString();
    const env = readEnv();
    const { config } = await inspectConfiguration(env);

    const verifiedRehearsals = ledger.filter((r) => r.decision === 'VERIFIED').length;
    const heldRehearsals = ledger.filter((r) => r.decision !== 'VERIFIED').length;

    let status: RecoveryFullPostureStatus;
    if (tamperSticky || !config.disjointPathsVerified || latestStagingSweep?.tamperDetected) {
      status = 'LOCKDOWN';
    } else if (latestRehearsal && latestRehearsal.decision !== 'VERIFIED') {
      status = 'HOLD';
    } else if (
      (latestRehearsal?.decision === 'VERIFIED' && latestRehearsal.crossParityVerified) ||
      (latestStagingSweep && latestStagingSweep.verifiedSnapshots > 0 && !latestStagingSweep.tamperDetected)
    ) {
      status = 'REHEARSAL_VERIFIED';
    } else if (config.configured) {
      status = 'READY';
    } else {
      status = 'ARMED_STANDBY';
    }

    sealSequence += 1;
    const sealPayload = JSON.stringify({
      sequence: sealSequence,
      previousSealHash,
      checkedAt,
      status,
      totalRehearsals: ledger.length,
      disjointPathsVerified: config.disjointPathsVerified,
    });
    const currentSealHash = createHash('sha256').update(sealPayload, 'utf8').digest('hex');
    const prev = previousSealHash;
    previousSealHash = currentSealHash;

    return Object.freeze({
      engine: 'Saqlain Recovery Agent · Full Advanced Isolated Staging & Forensics Engine' as const,
      mode: 'autonomous-backend-only' as const,
      status,
      postureId: 'saq-recovery-posture-' + randomUUID(),
      checkedAt,
      configuration: config,
      totalRehearsals: ledger.length,
      verifiedRehearsals,
      heldRehearsals,
      latestRehearsal,
      latestStagingSweep,
      continuitySeal: Object.freeze({
        sealVersion: 1 as const,
        sequence: sealSequence,
        previousSealHash: prev,
        currentSealHash,
        verified: status !== 'LOCKDOWN' && status !== 'HOLD',
      }),
      safetyInvariants: Object.freeze({
        originalsRemainUntouched: true as const,
        originalsModified: false as const,
        promotionAllowed: false as const,
        productionPromotionAllowed: false as const,
        autoPromotionBlocked: true as const,
        allowDelete: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowDelete,
        allowOverwrite: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowOverwrite,
        symlinkTraversalBlocked: true as const,
        disjointPathsEnforced: true as const,
      }),
    });
  }

  return Object.freeze({
    runProtectedRecoveryRehearsal,
    sweepStagingVaultIntegrity,
    evaluatePostureAsync,
    clearTamperHold,
    getLedger: () => Object.freeze([...ledger]),
  });
}

async function persistRecoveryAudit(
  input: {
    eventType: string;
    actorId: string;
    outcome: 'ALLOW' | 'DENY' | 'HOLD' | 'INFO';
    resource: string;
    occurredAt: string;
    details: Record<string, unknown>;
  },
  explicitFilePath?: string,
): Promise<void> {
  try {
    const mode = getSaqlainAuditBackendMode();
    const auditFile =
      explicitFilePath?.trim() ||
      process.env.SAQLAIN_AUDIT_FILE?.trim() ||
      process.env.GOUSIYA_AUDIT_FILE_PATH?.trim();
    if (mode === 'file' && !auditFile) return;
    await appendSaqlainAuditEvent(auditFile || '', input);
  } catch {
    // Non-blocking fallback audit writer never relaxes protective lockdown state.
  }
}

async function dispatchWebhookAlert(reason: string, occurredAt: string): Promise<void> {
  try {
    const webhook = createSaqlainMonitoringAlertWebhookFromEnv();
    if (!webhook) return;
    const id = 'saq-rec-alert-' + randomUUID();
    await webhook.notifyAlert({
      cycleId: id,
      idempotencyKey: id,
      status: 'HOLD',
      alert: reason,
      occurredAt,
    });
  } catch {
    // Alert dispatch errors never mask lockdown state.
  }
}

export const recoveryFullProtectionEngine = createRecoveryFullProtectionEngine();
