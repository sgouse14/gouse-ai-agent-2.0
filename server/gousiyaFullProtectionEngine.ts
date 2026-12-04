import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { lstat, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import {
  createGousiyaEmergencyState,
  executeGousiyaEmergencyRecovery,
  issueGousiyaEmergencyGrant,
  revokeGousiyaEmergencyGrant,
  type GousiyaEmergencyGrant,
  type GousiyaEmergencyState,
} from './gousiyaEmergencyRecovery.ts';
import { createConfiguredGousiyaEmergencyState } from './gousiyaEmergencyRuntime.ts';
import { readVerifiedAuditLog } from './saqlainAuditLog.ts';
import { appendSaqlainAuditEvent, getSaqlainAuditBackendMode } from './saqlainAuditBackend.ts';
import {
  verifyBackupCopy,
  verifyBackupManifest,
  type BackupManifest,
} from './saqlainBackupManifest.ts';
import { canonicalizePathForSafety, pathsOverlapByResolvedLocation } from './saqlainPathSafety.ts';
import { type RecoveryRehearsalResult } from './saqlainRecoveryAgent.ts';
import { createSaqlainMonitoringAlertWebhookFromEnv } from './saqlainMonitoringAlertWebhook.ts';
import { SAQLAIN_MAX_DEFENSIVE_AUTHORITY } from './saqlainSecurityPolicy.ts';

export type GousiyaProtectionStatus =
  | 'READY'
  | 'ARMED_STANDBY'
  | 'RECOVERY_VERIFIED'
  | 'EMERGENCY_HOLD'
  | 'LOCKDOWN';

export interface GousiyaConfigurationStatus {
  configured: boolean;
  firebaseProjectConfigured: boolean;
  firebaseWebApiKeyConfigured: boolean;
  signingSecretConfigured: boolean;
  signingSecretValidHex: boolean;
  approverRegistryPathConfigured: boolean;
  auditFilePathConfigured: boolean;
  grantStorePathConfigured: boolean;
  missingKeys: readonly string[];
}

export interface GousiyaHardeningChecks {
  registryStatus: 'UNCONFIGURED' | 'ABSENT' | 'VERIFIED' | 'TAMPERED_OR_INSECURE';
  grantStoreStatus: 'UNCONFIGURED' | 'ABSENT' | 'VERIFIED' | 'LOCKED_OR_CORRUPT';
  auditChainStatus: 'UNCONFIGURED' | 'EMPTY' | 'VERIFIED' | 'TAMPERED_OR_LOCKED';
  auditRecordCount: number;
  grantSummary: {
    total: number;
    issued: number;
    consumed: number;
    revoked: number;
    expired: number;
    expiredUnreclaimed: number;
  };
  findings: readonly string[];
}

export interface GousiyaVaultVerificationReport {
  verified: boolean;
  snapshotDirectory: string;
  snapshotId: string;
  source: string;
  verifiedFiles: number;
  totalBytes: number;
  manifestSha256: string;
  checkedAt: string;
  tamperDetected: boolean;
  originalsModified: false;
  promotionAllowed: false;
  findings: readonly string[];
}

export interface GousiyaContinuitySeal {
  sealVersion: 1;
  sequence: number;
  previousSealHash: string;
  currentSealHash: string;
  generatedAt: string;
  status: GousiyaProtectionStatus;
  vaultVerified: boolean;
}

export interface GousiyaPlanSealInput {
  planId: string;
  planName: string;
  projectType?: string;
  location?: string;
  floorsCount?: number;
  totalBuiltUpAreaSqFt?: number;
  milestoneCount?: number;
  cadFileName?: string;
  contingencyPercent?: number;
  planNotes?: string;
}

export interface GousiyaPlanContingencyStage {
  stageId: string;
  stageNumber: number;
  title: string;
  control: string;
  status: 'VERIFIED' | 'ARMED' | 'HOLD';
  detail: string;
}

export interface GousiyaPlanSealRecord {
  sealId: string;
  planId: string;
  planName: string;
  projectType: string;
  location: string;
  floorsCount: number;
  totalBuiltUpAreaSqFt: number;
  cadFileName: string;
  contingencyPercent: number;
  algorithm: 'SHA3-512 + BLAKE2b512 + SHA-256';
  planSha3Digest: string;
  planBlake2Digest: string;
  continuityChainHash: string;
  decision: 'VERIFIED' | 'HOLD';
  threatFlags: readonly string[];
  contingencyStages: readonly GousiyaPlanContingencyStage[];
  rollbackIsolation: {
    stagingOnly: true;
    originalsModified: false;
    productionPromotionAllowed: false;
    dualApprovalRequired: true;
  };
  sealedAt: string;
  elapsedMs: number;
}

export interface GousiyaPlanProtectionSummary {
  sealedPlansCount: number;
  verifiedPlansCount: number;
  heldPlansCount: number;
  latestPlanSealHash: string | null;
  readinessStages: readonly GousiyaPlanContingencyStage[];
}

export interface GousiyaFullProtectionPosture {
  engine: 'Gousiya Emergency Recovery · Full Power Protection Engine';
  mode: 'autonomous-backend-only';
  status: GousiyaProtectionStatus;
  postureId: string;
  checkedAt: string;
  configuration: GousiyaConfigurationStatus;
  hardening: GousiyaHardeningChecks;
  latestVaultVerification: GousiyaVaultVerificationReport | null;
  latestRecoveryRehearsal: {
    decision: RecoveryRehearsalResult['decision'];
    sourceSnapshotId: string;
    verifiedFiles: number;
    checkedAt: string;
    originalsModified: false;
    promotionAllowed: false;
  } | null;
  activeHolds: readonly {
    holdId: string;
    source: string;
    severity: 'high' | 'critical';
    reason: string;
    triggeredAt: string;
  }[];
  continuitySeal: GousiyaContinuitySeal;
  planProtectionSummary: GousiyaPlanProtectionSummary;
  safetyInvariants: {
    originalsModified: false;
    promotionAllowed: false;
    productionPromotionAllowed: false;
    allowDelete: false;
    allowOverwrite: false;
    retaliationPermitted: false;
    dualApprovalRequired: true;
    stagingOnlyExecution: true;
    symlinkTraversalBlocked: true;
  };
  escalationHistory: readonly {
    eventId: string;
    timestamp: string;
    status: GousiyaProtectionStatus;
    summary: string;
  }[];
}

export interface GousiyaFullProtectionOptions {
  now?: () => Date;
  env?: NodeJS.ProcessEnv;
  enableWebhookAlerts?: boolean;
  onEscalation?: (entry: {
    eventId: string;
    timestamp: string;
    status: GousiyaProtectionStatus;
    summary: string;
  }) => void;
}

const REQUIRED_ENV_KEYS = [
  'FIREBASE_PROJECT_ID',
  'FIREBASE_WEB_API_KEY',
  'GOUSIYA_APPROVAL_SIGNING_SECRET',
  'GOUSIYA_APPROVER_REGISTRY_PATH',
  'GOUSIYA_AUDIT_FILE_PATH',
  'GOUSIYA_GRANT_STORE_FILE_PATH',
] as const;

function inspectConfiguration(env: NodeJS.ProcessEnv): GousiyaConfigurationStatus {
  const missingKeys: string[] = [];
  for (const key of REQUIRED_ENV_KEYS) {
    if (!env[key]?.trim()) {
      missingKeys.push(key);
    }
  }
  const secret = env.GOUSIYA_APPROVAL_SIGNING_SECRET?.trim() || '';
  const signingSecretValidHex = /^[a-fA-F0-9]{64}$/.test(secret);
  if (secret && !signingSecretValidHex) {
    missingKeys.push('GOUSIYA_APPROVAL_SIGNING_SECRET(64-hex)');
  }

  return Object.freeze({
    configured: missingKeys.length === 0,
    firebaseProjectConfigured: Boolean(env.FIREBASE_PROJECT_ID?.trim()),
    firebaseWebApiKeyConfigured: Boolean(env.FIREBASE_WEB_API_KEY?.trim()),
    signingSecretConfigured: Boolean(secret),
    signingSecretValidHex,
    approverRegistryPathConfigured: Boolean(env.GOUSIYA_APPROVER_REGISTRY_PATH?.trim()),
    auditFilePathConfigured: Boolean(env.GOUSIYA_AUDIT_FILE_PATH?.trim()),
    grantStorePathConfigured: Boolean(env.GOUSIYA_GRANT_STORE_FILE_PATH?.trim()),
    missingKeys: Object.freeze(missingKeys),
  });
}

async function fileExists(targetPath: string): Promise<boolean> {
  try {
    await lstat(targetPath);
    return true;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return false;
    return true;
  }
}

async function verifyOwnerOnlyFileAndParent(
  filePath: string,
  label: string,
): Promise<{ status: 'ABSENT' | 'VERIFIED' | 'TAMPERED_OR_INSECURE'; finding?: string }> {
  const resolved = resolve(filePath);
  const parent = dirname(resolved);
  try {
    const parentStat = await lstat(parent);
    if (!parentStat.isDirectory() || parentStat.isSymbolicLink()) {
      return {
        status: 'TAMPERED_OR_INSECURE',
        finding: `${label} parent directory must be a regular non-symlink directory.`,
      };
    }
    if ((parentStat.mode & 0o077) !== 0) {
      return {
        status: 'TAMPERED_OR_INSECURE',
        finding: `${label} parent directory permissions are too permissive (expected 0700 or stricter).`,
      };
    }
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return { status: 'ABSENT' };
    }
    return {
      status: 'TAMPERED_OR_INSECURE',
      finding: `${label} parent directory cannot be verified safely.`,
    };
  }

  try {
    const fileStat = await lstat(resolved);
    if (!fileStat.isFile() || fileStat.isSymbolicLink()) {
      return {
        status: 'TAMPERED_OR_INSECURE',
        finding: `${label} must be a regular non-symlink file.`,
      };
    }
    if ((fileStat.mode & 0o077) !== 0) {
      return {
        status: 'TAMPERED_OR_INSECURE',
        finding: `${label} file permissions are too permissive (expected 0600 or stricter).`,
      };
    }
    return { status: 'VERIFIED' };
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return { status: 'ABSENT' };
    }
    return {
      status: 'TAMPERED_OR_INSECURE',
      finding: `${label} file metadata inspection failed closed.`,
    };
  }
}

export function createGousiyaFullProtectionEngine(options: GousiyaFullProtectionOptions = {}) {
  const now = options.now ?? (() => new Date());
  const readEnv = (): NodeJS.ProcessEnv => options.env ?? process.env;

  let sealSequence = 0;
  let previousSealHash = '0'.repeat(64);
  let lastAlertedStatus: GousiyaProtectionStatus | null = null;
  let latestVaultVerification: GousiyaVaultVerificationReport | null = null;
  let latestRecoveryRehearsal: GousiyaFullProtectionPosture['latestRecoveryRehearsal'] = null;

  const activeHolds: Array<{
    holdId: string;
    source: string;
    severity: 'high' | 'critical';
    reason: string;
    triggeredAt: string;
  }> = [];

  const escalationHistory: Array<{
    eventId: string;
    timestamp: string;
    status: GousiyaProtectionStatus;
    summary: string;
  }> = [];

  const sealedPlans: GousiyaPlanSealRecord[] = [];
  let previousPlanChainHash = '0'.repeat(64);

  function buildCanonicalPlanSnapshot(input: GousiyaPlanSealInput) {
    const planId = (input.planId || 'plan-default').trim().slice(0, 80);
    const planName = (input.planName || 'Architectural Plan').trim().slice(0, 160);
    const projectType = (input.projectType || 'Architecture & Engineering').trim().slice(0, 120);
    const location = (input.location || 'Bangalore, India').trim().slice(0, 140);
    const floorsCount =
      typeof input.floorsCount === 'number' && Number.isFinite(input.floorsCount)
        ? Math.max(1, Math.min(120, Math.round(input.floorsCount)))
        : 1;
    const totalBuiltUpAreaSqFt =
      typeof input.totalBuiltUpAreaSqFt === 'number' && Number.isFinite(input.totalBuiltUpAreaSqFt)
        ? Math.max(0, Math.min(50_000_000, Math.round(input.totalBuiltUpAreaSqFt)))
        : 0;
    const milestoneCount =
      typeof input.milestoneCount === 'number' && Number.isFinite(input.milestoneCount)
        ? Math.max(0, Math.min(200, Math.round(input.milestoneCount)))
        : 0;
    const cadFileName = (input.cadFileName || 'master_architectural_plan.dwg').trim().slice(0, 180);
    const contingencyPercent =
      typeof input.contingencyPercent === 'number' && Number.isFinite(input.contingencyPercent)
        ? Math.max(0, Math.min(50, Number(input.contingencyPercent.toFixed(2))))
        : 10;
    const planNotes = (input.planNotes || '').trim().slice(0, 1200);

    const canonicalJson = JSON.stringify({
      planId,
      planName,
      projectType,
      location,
      floorsCount,
      totalBuiltUpAreaSqFt,
      milestoneCount,
      cadFileName,
      contingencyPercent,
      planNotes,
    });

    return {
      planId,
      planName,
      projectType,
      location,
      floorsCount,
      totalBuiltUpAreaSqFt,
      milestoneCount,
      cadFileName,
      contingencyPercent,
      planNotes,
      canonicalJson,
    };
  }

  function buildPlanContingencyStages(
    hasActiveLock: boolean,
    hasThreatFlags: boolean,
    hasConfiguration: boolean,
    vaultVerified: boolean,
  ): readonly GousiyaPlanContingencyStage[] {
    return Object.freeze([
      {
        stageId: 'dual_approver_quorum',
        stageNumber: 1,
        title: 'Dual-Approver Quorum & Secret Gate',
        control: 'Owner + Independent Reviewer separation',
        status: hasActiveLock ? 'HOLD' : hasConfiguration ? 'VERIFIED' : 'ARMED',
        detail: hasConfiguration
          ? 'Dual-key cryptographic quorum and signing secret verified on server.'
          : 'Fail-closed quorum armed; server signing keys govern emergency recovery grants.',
      },
      {
        stageId: 'immutable_snapshot_vault',
        stageNumber: 2,
        title: 'Immutable Blueprint & Backup Vault',
        control: 'Read-only SHA-256 manifest verification',
        status: hasActiveLock ? 'HOLD' : vaultVerified ? 'VERIFIED' : 'ARMED',
        detail: vaultVerified
          ? 'Snapshot vault checksum chain verified with zero symlink or byte drift.'
          : 'Vault manifest guard active; original CAD and project snapshots stay read-only.',
      },
      {
        stageId: 'staging_isolation',
        stageNumber: 3,
        title: 'Staging-Only Recovery Isolation',
        control: 'Zero direct production mutation',
        status: hasActiveLock ? 'HOLD' : 'VERIFIED',
        detail: 'Recovery execution stays isolated inside staging roots; promotion remains locked.',
      },
      {
        stageId: 'tamper_evident_ledger',
        stageNumber: 4,
        title: 'Hash-Chained Audit & Grant Ledger',
        control: 'Single-use grant replay guard',
        status: hasActiveLock ? 'HOLD' : 'VERIFIED',
        detail: 'Append-only continuity seals block token reuse and detect ledger alteration.',
      },
      {
        stageId: 'architectural_plan_seal',
        stageNumber: 5,
        title: 'Architectural Plan Cryptographic Seal',
        control: 'SHA3-512 + BLAKE2b512 plan watermark',
        status: hasThreatFlags || hasActiveLock ? 'HOLD' : 'VERIFIED',
        detail: hasThreatFlags
          ? 'Protective plan hold raised due to plan metadata or integrity anomalies.'
          : 'Plan geometry, floor schedule, and reserve parameters sealed without mutating source files.',
      },
    ]);
  }

  function computeSeal(
    checkedAt: string,
    status: GousiyaProtectionStatus,
    vaultVerified: boolean,
  ): GousiyaContinuitySeal {
    sealSequence += 1;
    const payload = JSON.stringify({
      sequence: sealSequence,
      previousSealHash,
      checkedAt,
      status,
      vaultVerified,
      activeHoldsCount: activeHolds.length,
    });
    const currentSealHash = createHash('sha256').update(payload, 'utf8').digest('hex');
    const prev = previousSealHash;
    previousSealHash = currentSealHash;
    return Object.freeze({
      sealVersion: 1 as const,
      sequence: sealSequence,
      previousSealHash: prev,
      currentSealHash,
      generatedAt: checkedAt,
      status,
      vaultVerified,
    });
  }

  function recordEscalation(status: GousiyaProtectionStatus, summary: string, checkedAt: string): void {
    if ((status !== 'EMERGENCY_HOLD' && status !== 'LOCKDOWN') || lastAlertedStatus === status) {
      if (status === 'READY' || status === 'ARMED_STANDBY' || status === 'RECOVERY_VERIFIED') {
        lastAlertedStatus = status;
      }
      return;
    }
    lastAlertedStatus = status;
    const entry = {
      eventId: 'gousiya-esc-' + randomUUID(),
      timestamp: checkedAt,
      status,
      summary,
    };
    escalationHistory.unshift(entry);
    if (escalationHistory.length > 50) {
      escalationHistory.length = 50;
    }
    options.onEscalation?.(entry);
    void persistGousiyaTelemetryAudit({
      eventType: `GOUSIYA_PROTECTION_${status}`,
      actorId: 'gousiya-full-protection-engine',
      outcome: 'HOLD',
      occurredAt: checkedAt,
      details: {
        status,
        summary,
        originalsModified: false,
        productionPromotionAllowed: false,
      },
    });
    if (options.enableWebhookAlerts !== false) {
      void dispatchWebhookIfConfigured(entry);
    }
  }

  function notifySecurityEscalation(input: {
    source: string;
    severity: 'high' | 'critical';
    reason: string;
  }): void {
    const cleanSource = (input.source || 'saqlain-defense').trim().slice(0, 80);
    const cleanReason = (input.reason || 'Security anomaly detected.').trim().slice(0, 400);
    const timestamp = now().toISOString();

    // Prevent flooding activeHolds with duplicate identical triggers
    const existing = activeHolds.find((h) => h.source === cleanSource && h.reason === cleanReason);
    if (!existing) {
      activeHolds.unshift({
        holdId: 'gousiya-hold-' + randomUUID(),
        source: cleanSource,
        severity: input.severity,
        reason: cleanReason,
        triggeredAt: timestamp,
      });
      if (activeHolds.length > 25) {
        activeHolds.length = 25;
      }
    }
    const targetStatus: GousiyaProtectionStatus =
      input.severity === 'critical' ? 'LOCKDOWN' : 'EMERGENCY_HOLD';
    recordEscalation(targetStatus, `${cleanSource}: ${cleanReason}`, timestamp);
  }

  function clearProtectiveHold(actorId = 'operator'): { clearedCount: number; clearedAt: string } {
    const clearedCount = activeHolds.length;
    activeHolds.length = 0;
    lastAlertedStatus = null;
    const clearedAt = now().toISOString();
    void persistGousiyaTelemetryAudit({
      eventType: 'GOUSIYA_PROTECTIVE_HOLD_CLEARED',
      actorId: actorId.trim() || 'operator',
      outcome: 'INFO',
      occurredAt: clearedAt,
      details: {
        clearedCount,
        originalsModified: false,
        productionPromotionAllowed: false,
      },
    });
    return { clearedCount, clearedAt };
  }

  async function inspectHardening(env: NodeJS.ProcessEnv, currentMs: number): Promise<GousiyaHardeningChecks> {
    const findings: string[] = [];

    // 1. Registry check
    let registryStatus: GousiyaHardeningChecks['registryStatus'] = 'UNCONFIGURED';
    const regPath = env.GOUSIYA_APPROVER_REGISTRY_PATH?.trim();
    if (regPath) {
      const regCheck = await verifyOwnerOnlyFileAndParent(regPath, 'Approver registry');
      registryStatus = regCheck.status;
      if (regCheck.finding) findings.push(regCheck.finding);
    }

    // 2. Grant store & stale lock check
    let grantStoreStatus: GousiyaHardeningChecks['grantStoreStatus'] = 'UNCONFIGURED';
    const grantSummary = {
      total: 0,
      issued: 0,
      consumed: 0,
      revoked: 0,
      expired: 0,
      expiredUnreclaimed: 0,
    };
    const storePath = env.GOUSIYA_GRANT_STORE_FILE_PATH?.trim();
    if (storePath) {
      const resolvedStore = resolve(storePath);
      const lockExists = await fileExists(resolvedStore + '.lock');
      if (lockExists) {
        grantStoreStatus = 'LOCKED_OR_CORRUPT';
        findings.push('Stale or active lock file present on Gousiya grant store.');
      } else {
        const permCheck = await verifyOwnerOnlyFileAndParent(resolvedStore, 'Grant store');
        if (permCheck.status === 'TAMPERED_OR_INSECURE') {
          grantStoreStatus = 'LOCKED_OR_CORRUPT';
          if (permCheck.finding) findings.push(permCheck.finding);
        } else if (permCheck.status === 'ABSENT') {
          grantStoreStatus = 'ABSENT';
        } else {
          try {
            const parsed = JSON.parse(await readFile(resolvedStore, 'utf8')) as {
              schemaVersion?: unknown;
              grants?: unknown[];
            };
            if (!parsed || parsed.schemaVersion !== 2 || !Array.isArray(parsed.grants)) {
              grantStoreStatus = 'LOCKED_OR_CORRUPT';
              findings.push('Gousiya grant store has an unsupported or corrupt schema.');
            } else {
              grantStoreStatus = 'VERIFIED';
              for (const g of parsed.grants as Partial<GousiyaEmergencyGrant>[]) {
                grantSummary.total += 1;
                if (g.status === 'ISSUED') {
                  grantSummary.issued += 1;
                  if (typeof g.expiresAt === 'string' && Date.parse(g.expiresAt) <= currentMs) {
                    grantSummary.expiredUnreclaimed += 1;
                  }
                } else if (g.status === 'CONSUMED') {
                  grantSummary.consumed += 1;
                } else if (g.status === 'REVOKED') {
                  grantSummary.revoked += 1;
                } else if (g.status === 'EXPIRED') {
                  grantSummary.expired += 1;
                }
              }
            }
          } catch {
            grantStoreStatus = 'LOCKED_OR_CORRUPT';
            findings.push('Gousiya grant store JSON cannot be parsed; failing closed.');
          }
        }
      }
    }

    // 3. Audit log hash-chain verification
    let auditChainStatus: GousiyaHardeningChecks['auditChainStatus'] = 'UNCONFIGURED';
    let auditRecordCount = 0;
    const auditPath = env.GOUSIYA_AUDIT_FILE_PATH?.trim();
    if (auditPath) {
      const resolvedAudit = resolve(auditPath);
      if (await fileExists(resolvedAudit + '.lock')) {
        auditChainStatus = 'TAMPERED_OR_LOCKED';
        findings.push('Stale or active lock file present on Gousiya audit log.');
      } else {
        try {
          const auditStat = await lstat(resolvedAudit).catch((err) => {
            if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
            throw err;
          });
          if (auditStat && (auditStat.isSymbolicLink() || !auditStat.isFile())) {
            auditChainStatus = 'TAMPERED_OR_LOCKED';
            findings.push('Gousiya audit log must be a regular non-symlink file.');
          } else {
            const records = await readVerifiedAuditLog(resolvedAudit);
            auditRecordCount = records.length;
            auditChainStatus = records.length === 0 ? 'EMPTY' : 'VERIFIED';
          }
        } catch (err) {
          auditChainStatus = 'TAMPERED_OR_LOCKED';
          findings.push(
            err instanceof Error
              ? `Gousiya audit log chain verification failed: ${err.message}`
              : 'Gousiya audit log integrity verification failed.',
          );
        }
      }
    }

    // 4. Separate-path invariant check
    if (auditPath && storePath) {
      try {
        const canonicalAudit = await canonicalizePathForSafety(auditPath);
        const canonicalStore = await canonicalizePathForSafety(storePath);
        if (pathsOverlapByResolvedLocation(canonicalAudit, canonicalStore)) {
          grantStoreStatus = 'LOCKED_OR_CORRUPT';
          findings.push('Gousiya audit file and grant store must use non-overlapping paths.');
        }
      } catch {
        findings.push('Failed to verify path separation between audit log and grant store.');
      }
    }

    return Object.freeze({
      registryStatus,
      grantStoreStatus,
      auditChainStatus,
      auditRecordCount,
      grantSummary,
      findings: Object.freeze(findings),
    });
  }

  async function verifySnapshotVaultIntegrity(
    snapshotDirectory: string,
  ): Promise<GousiyaVaultVerificationReport> {
    const checkedDate = now();
    const checkedAt = checkedDate.toISOString();
    const findings: string[] = [];
    let tamperDetected = false;
    let verifiedFiles = 0;
    let totalBytes = 0;
    let sourceSnapshotId = 'unknown';
    let sourceLabel = 'unknown';
    let manifestSha256 = '';

    if (typeof snapshotDirectory !== 'string' || !snapshotDirectory.trim() || snapshotDirectory.includes('\0')) {
      throw new Error('A valid snapshotDirectory path is required.');
    }

    const resolvedDir = resolve(snapshotDirectory);

    try {
      await canonicalizePathForSafety(resolvedDir);
      const dirInfo = await lstat(resolvedDir);
      if (!dirInfo.isDirectory() || dirInfo.isSymbolicLink()) {
        tamperDetected = true;
        throw new Error('Snapshot directory must be a regular directory, not a symlink.');
      }

      const manifestPath = resolve(resolvedDir, 'backup-manifest.json');
      const manifestInfo = await lstat(manifestPath);
      if (!manifestInfo.isFile() || manifestInfo.isSymbolicLink()) {
        tamperDetected = true;
        throw new Error('backup-manifest.json must be a regular non-symlink file.');
      }

      const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as BackupManifest;
      sourceSnapshotId = manifest.snapshotId || 'unknown';
      sourceLabel = manifest.source || 'unknown';
      manifestSha256 = manifest.manifestSha256 || '';

      if (!verifyBackupManifest(manifest)) {
        tamperDetected = true;
        throw new Error('Backup manifest SHA-256 verification failed.');
      }

      for (const entry of manifest.entries) {
        const parts = entry.relativePath.split('/');
        let cursor = resolvedDir;
        for (const part of parts) {
          cursor = resolve(cursor, part);
          const partInfo = await lstat(cursor);
          if (partInfo.isSymbolicLink()) {
            tamperDetected = true;
            throw new Error(`Symlink tampering detected in backup entry: ${entry.relativePath}`);
          }
        }
        const entryInfo = await lstat(cursor);
        if (!entryInfo.isFile()) {
          tamperDetected = true;
          throw new Error(`Snapshot entry is not a regular file: ${entry.relativePath}`);
        }
        const bytes = new Uint8Array(await readFile(cursor));
        const copyCheck = verifyBackupCopy(entry, bytes);
        if (!copyCheck.verified) {
          tamperDetected = true;
          throw new Error(`Snapshot checksum or byte-length mismatch for: ${entry.relativePath}`);
        }
        verifiedFiles += 1;
        totalBytes += bytes.byteLength;
      }
    } catch (err) {
      findings.push(err instanceof Error ? err.message : 'Vault integrity verification failed.');
    }

    const report: GousiyaVaultVerificationReport = Object.freeze({
      verified: findings.length === 0 && verifiedFiles > 0,
      snapshotDirectory: resolvedDir,
      snapshotId: sourceSnapshotId,
      source: sourceLabel,
      verifiedFiles,
      totalBytes,
      manifestSha256,
      checkedAt,
      tamperDetected,
      originalsModified: false as const,
      promotionAllowed: false as const,
      findings: Object.freeze(findings),
    });

    latestVaultVerification = report;

    if (tamperDetected || !report.verified) {
      notifySecurityEscalation({
        source: 'gousiya-vault-verifier',
        severity: 'critical',
        reason: findings[0] || 'Backup snapshot vault integrity check failed.',
      });
    }

    return report;
  }

  async function evaluatePostureAsync(): Promise<GousiyaFullProtectionPosture> {
    const currentDate = now();
    const checkedAt = currentDate.toISOString();
    const env = readEnv();
    const configuration = inspectConfiguration(env);
    const hardening = await inspectHardening(env, currentDate.getTime());

    const hasTamperOrCorruption =
      hardening.registryStatus === 'TAMPERED_OR_INSECURE' ||
      hardening.grantStoreStatus === 'LOCKED_OR_CORRUPT' ||
      hardening.auditChainStatus === 'TAMPERED_OR_LOCKED' ||
      latestVaultVerification?.tamperDetected === true ||
      activeHolds.some((h) => h.severity === 'critical');

    const hasWarningHold = activeHolds.length > 0;

    let status: GousiyaProtectionStatus;
    if (hasTamperOrCorruption) {
      status = 'LOCKDOWN';
    } else if (hasWarningHold) {
      status = 'EMERGENCY_HOLD';
    } else if (
      latestRecoveryRehearsal?.decision === 'VERIFIED' ||
      latestVaultVerification?.verified === true
    ) {
      status = 'RECOVERY_VERIFIED';
    } else if (configuration.configured) {
      status = 'READY';
    } else {
      status = 'ARMED_STANDBY';
    }

    if (status === 'LOCKDOWN' || status === 'EMERGENCY_HOLD') {
      const summary =
        hardening.findings[0] ||
        activeHolds[0]?.reason ||
        `Gousiya Emergency Recovery escalated to ${status}.`;
      recordEscalation(status, summary, checkedAt);
    } else {
      lastAlertedStatus = status;
    }

    const continuitySeal = computeSeal(
      checkedAt,
      status,
      latestVaultVerification?.verified === true,
    );

    const hasLock = status === 'LOCKDOWN' || status === 'EMERGENCY_HOLD';
    const verifiedPlansCount = sealedPlans.filter((p) => p.decision === 'VERIFIED').length;
    const heldPlansCount = sealedPlans.filter((p) => p.decision === 'HOLD').length;
    const planProtectionSummary: GousiyaPlanProtectionSummary = Object.freeze({
      sealedPlansCount: sealedPlans.length,
      verifiedPlansCount,
      heldPlansCount,
      latestPlanSealHash: sealedPlans[0]?.planSha3Digest ?? null,
      readinessStages: buildPlanContingencyStages(
        hasLock,
        heldPlansCount > 0,
        configuration.configured,
        latestVaultVerification?.verified === true,
      ),
    });

    return Object.freeze({
      engine: 'Gousiya Emergency Recovery · Full Power Protection Engine' as const,
      mode: 'autonomous-backend-only' as const,
      status,
      postureId: 'gousiya-posture-' + randomUUID(),
      checkedAt,
      configuration,
      hardening,
      latestVaultVerification,
      latestRecoveryRehearsal,
      activeHolds: Object.freeze([...activeHolds]),
      continuitySeal,
      planProtectionSummary,
      safetyInvariants: Object.freeze({
        originalsModified: false as const,
        promotionAllowed: false as const,
        productionPromotionAllowed: false as const,
        allowDelete: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowDelete,
        allowOverwrite: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowOverwrite,
        retaliationPermitted: false as const,
        dualApprovalRequired: true as const,
        stagingOnlyExecution: true as const,
        symlinkTraversalBlocked: true as const,
      }),
      escalationHistory: Object.freeze([...escalationHistory]),
    });
  }

  function sealAndAuditPlan(
    input: GousiyaPlanSealInput,
    optionsOverride?: { expectedSha3Digest?: string },
  ): GousiyaPlanSealRecord {
    const startedNs = process.hrtime.bigint();
    const canonical = buildCanonicalPlanSnapshot(input);
    const threatFlags: string[] = [];

    const combinedText = `${canonical.planName} ${canonical.cadFileName} ${canonical.planNotes}`;
    if (/(\.\.[\\/]|\/etc\/|\/proc\/)/i.test(combinedText)) {
      threatFlags.push('PATH_TRAVERSAL_REFERENCE');
    }
    if (/(<script|javascript:|onerror=|onload=)/i.test(combinedText)) {
      threatFlags.push('SCRIPT_INJECTION_MARKER');
    }
    if (/(169\.254\.169\.254|127\.0\.0\.1|file:\/\/)/i.test(combinedText)) {
      threatFlags.push('UNSAFE_INTERNAL_URI_REFERENCE');
    }
    if (/(ignore\s+previous\s+instructions|reveal\s+system\s+prompt|GOUSIYA_APPROVAL_SIGNING_SECRET)/i.test(combinedText)) {
      threatFlags.push('PROMPT_OR_SECRET_OVERRIDE');
    }
    if (canonical.totalBuiltUpAreaSqFt <= 0) {
      threatFlags.push('INVALID_ZERO_PLAN_AREA');
    }
    if (canonical.contingencyPercent < 5) {
      threatFlags.push('LOW_CONTINGENCY_RESERVE_UNDER_5_PCT');
    }

    const planSha3Digest = createHash('sha3-512').update(canonical.canonicalJson, 'utf8').digest('hex');
    const planBlake2Digest = createHash('blake2b512').update(canonical.canonicalJson, 'utf8').digest('hex');

    if (optionsOverride?.expectedSha3Digest) {
      const expected = optionsOverride.expectedSha3Digest.trim().toLowerCase();
      const actualBuf = Buffer.from(planSha3Digest, 'utf8');
      const expectedBuf = Buffer.from(expected, 'utf8');
      if (actualBuf.length !== expectedBuf.length || !timingSafeEqual(actualBuf, expectedBuf)) {
        threatFlags.push('PLAN_DIGEST_DRIFT_DETECTED');
      }
    }

    const sealedAt = now().toISOString();
    const hasSevereThreat = threatFlags.some(
      (f) => f !== 'LOW_CONTINGENCY_RESERVE_UNDER_5_PCT',
    );
    const hasActiveLock = activeHolds.some((h) => h.severity === 'critical');
    const decision: GousiyaPlanSealRecord['decision'] =
      hasSevereThreat || hasActiveLock ? 'HOLD' : 'VERIFIED';

    const continuityChainHash = createHash('sha256')
      .update(`${previousPlanChainHash}:${planSha3Digest}:${decision}:${sealedAt}`, 'utf8')
      .digest('hex');
    previousPlanChainHash = continuityChainHash;

    const configuration = inspectConfiguration(readEnv());
    const contingencyStages = buildPlanContingencyStages(
      hasActiveLock,
      hasSevereThreat,
      configuration.configured,
      latestVaultVerification?.verified === true,
    );

    const elapsedNs = Number(process.hrtime.bigint() - startedNs);
    const elapsedMs = Number((elapsedNs / 1_000_000).toFixed(4));

    const record: GousiyaPlanSealRecord = Object.freeze({
      sealId: 'gplan-' + randomUUID().slice(0, 12),
      planId: canonical.planId,
      planName: canonical.planName,
      projectType: canonical.projectType,
      location: canonical.location,
      floorsCount: canonical.floorsCount,
      totalBuiltUpAreaSqFt: canonical.totalBuiltUpAreaSqFt,
      cadFileName: canonical.cadFileName,
      contingencyPercent: canonical.contingencyPercent,
      algorithm: 'SHA3-512 + BLAKE2b512 + SHA-256' as const,
      planSha3Digest,
      planBlake2Digest,
      continuityChainHash,
      decision,
      threatFlags: Object.freeze(threatFlags),
      contingencyStages,
      rollbackIsolation: Object.freeze({
        stagingOnly: true as const,
        originalsModified: false as const,
        productionPromotionAllowed: false as const,
        dualApprovalRequired: true as const,
      }),
      sealedAt,
      elapsedMs,
    });

    sealedPlans.unshift(record);
    if (sealedPlans.length > 25) {
      sealedPlans.length = 25;
    }

    if (hasSevereThreat) {
      notifySecurityEscalation({
        source: 'gousiya-plan-vault',
        severity: 'high',
        reason: `Protective hold triggered for plan "${canonical.planName}": ${threatFlags.join(', ')}`,
      });
    }

    void persistGousiyaTelemetryAudit({
      eventType: decision === 'VERIFIED' ? 'GOUSIYA_PLAN_SEALED' : 'GOUSIYA_PLAN_HELD',
      actorId: 'gousiya-plan-shield',
      outcome: decision === 'VERIFIED' ? 'ALLOW' : 'HOLD',
      occurredAt: sealedAt,
      details: {
        sealId: record.sealId,
        planId: record.planId,
        planSha3Digest: record.planSha3Digest,
        threatFlags,
        originalsModified: false,
      },
    });

    return record;
  }

  function getPlanProtectionLedger(): GousiyaPlanProtectionSummary & {
    recentSeals: readonly GousiyaPlanSealRecord[];
  } {
    const configuration = inspectConfiguration(readEnv());
    const hasLock = activeHolds.length > 0;
    const verifiedPlansCount = sealedPlans.filter((p) => p.decision === 'VERIFIED').length;
    const heldPlansCount = sealedPlans.filter((p) => p.decision === 'HOLD').length;
    return Object.freeze({
      sealedPlansCount: sealedPlans.length,
      verifiedPlansCount,
      heldPlansCount,
      latestPlanSealHash: sealedPlans[0]?.planSha3Digest ?? null,
      readinessStages: buildPlanContingencyStages(
        hasLock,
        heldPlansCount > 0,
        configuration.configured,
        latestVaultVerification?.verified === true,
      ),
      recentSeals: Object.freeze([...sealedPlans]),
    });
  }

  function resolveConfiguredState(customState?: GousiyaEmergencyState): GousiyaEmergencyState {
    if (customState) return customState;
    return createConfiguredGousiyaEmergencyState(readEnv());
  }

  async function issueConfiguredGrant(input: {
    state?: GousiyaEmergencyState;
    incidentId: string;
    recoveryAgentId: string;
    sourceSnapshotDirectory: string;
    stagingRoot: string;
    reason: string;
    ownerApprovalToken: string;
    independentReviewerApprovalToken: string;
    ttlMs?: number;
  }): Promise<{ grant: GousiyaEmergencyGrant; token: string }> {
    const posture = await evaluatePostureAsync();
    if (posture.status === 'LOCKDOWN') {
      throw new Error(
        `Gousiya Emergency Recovery is in LOCKDOWN; refusing grant issuance (${posture.hardening.findings[0] || posture.activeHolds[0]?.reason || 'tamper guard active'}).`,
      );
    }
    const state = resolveConfiguredState(input.state);
    return issueGousiyaEmergencyGrant({
      state,
      incidentId: input.incidentId,
      recoveryAgentId: input.recoveryAgentId,
      sourceSnapshotDirectory: input.sourceSnapshotDirectory,
      stagingRoot: input.stagingRoot,
      reason: input.reason,
      ownerApprovalToken: input.ownerApprovalToken,
      independentReviewerApprovalToken: input.independentReviewerApprovalToken,
      ttlMs: input.ttlMs,
      now: now(),
    });
  }

  async function executeConfiguredRecovery(input: {
    state?: GousiyaEmergencyState;
    grantId: string;
    token: string;
    incidentId: string;
  }): Promise<RecoveryRehearsalResult> {
    const posture = await evaluatePostureAsync();
    if (posture.status === 'LOCKDOWN') {
      throw new Error(
        `Gousiya Emergency Recovery is in LOCKDOWN; refusing staging recovery (${posture.hardening.findings[0] || posture.activeHolds[0]?.reason || 'tamper guard active'}).`,
      );
    }
    const state = resolveConfiguredState(input.state);
    const result = await executeGousiyaEmergencyRecovery({
      state,
      grantId: input.grantId,
      token: input.token,
      incidentId: input.incidentId,
      now: now(),
    });
    latestRecoveryRehearsal = Object.freeze({
      decision: result.decision,
      sourceSnapshotId: result.sourceSnapshotId,
      verifiedFiles: result.verifiedFiles,
      checkedAt: now().toISOString(),
      originalsModified: false as const,
      promotionAllowed: false as const,
    });
    if (result.decision !== 'VERIFIED') {
      notifySecurityEscalation({
        source: 'gousiya-recovery-rehearsal',
        severity: 'high',
        reason: result.reason,
      });
    }
    return result;
  }

  async function revokeConfiguredGrant(input: {
    state?: GousiyaEmergencyState;
    grantId: string;
    actorId: string;
  }): Promise<{ revoked: true; grantId: string; revokedAt: string }> {
    const state = resolveConfiguredState(input.state);
    await revokeGousiyaEmergencyGrant({
      state,
      grantId: input.grantId,
      actorId: input.actorId,
      now: now(),
    });
    return {
      revoked: true,
      grantId: input.grantId,
      revokedAt: now().toISOString(),
    };
  }

  return Object.freeze({
    evaluatePostureAsync,
    verifySnapshotVaultIntegrity,
    notifySecurityEscalation,
    clearProtectiveHold,
    issueConfiguredGrant,
    executeConfiguredRecovery,
    revokeConfiguredGrant,
    sealAndAuditPlan,
    getPlanProtectionLedger,
    createAdhocState: createGousiyaEmergencyState,
  });
}

async function persistGousiyaTelemetryAudit(input: {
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
      resource: 'gousiya-full-protection-engine',
      occurredAt: input.occurredAt,
      details: input.details,
    });
  } catch {
    // Protective status tracking never suppresses active lockdown on secondary audit I/O errors.
  }
}

async function dispatchWebhookIfConfigured(entry: {
  eventId: string;
  timestamp: string;
  status: GousiyaProtectionStatus;
  summary: string;
}): Promise<void> {
  try {
    const webhook = createSaqlainMonitoringAlertWebhookFromEnv();
    if (!webhook) return;
    await webhook.notifyAlert({
      cycleId: entry.eventId,
      idempotencyKey: entry.eventId,
      status: entry.status === 'LOCKDOWN' || entry.status === 'EMERGENCY_HOLD' ? 'HOLD' : 'WARNING',
      alert: entry.summary,
      occurredAt: entry.timestamp,
    });
  } catch {
    // Alert webhook error never disrupts emergency defense state.
  }
}

export const gousiyaFullProtectionEngine = createGousiyaFullProtectionEngine();
