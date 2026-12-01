import { createHash, randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import {
  assessEmpProtection,
  type EmpObservation,
  type EmpProtectionSignals,
  type EmpThreatIndicator,
} from './empAttackProtector.ts';
import {
  assessEmpResilience,
  type EmpProtectionAssessment,
  type EmpSignalSnapshot,
} from './saqlainEmpAttackProtector.ts';
import { createSaqlainEmpTelemetryFileReader } from './saqlainEmpTelemetryAdapter.ts';
import { appendSaqlainAuditEvent, getSaqlainAuditBackendMode } from './saqlainAuditBackend.ts';
import { createSaqlainMonitoringAlertWebhookFromEnv } from './saqlainMonitoringAlertWebhook.ts';
import { SAQLAIN_MAX_DEFENSIVE_AUTHORITY } from './saqlainSecurityPolicy.ts';

export type EmpUnifiedPostureStatus = 'NORMAL' | 'WATCH' | 'ALERT' | 'HOLD';

export interface EmpRuntimeDiagnostics {
  bootedAt: string;
  uptimeSeconds: number;
  lastCheckedAt: string;
  observedClockDriftMs: number;
  maxClockDriftMs: number;
  eventLoopStalls: number;
  networkOrApiAnomalies: number;
  telemetryMode: 'TRUSTED_FILE_ADAPTER' | 'SELF_MONITORED';
}

export interface EmpContinuitySeal {
  sealVersion: 1;
  sequence: number;
  previousSealHash: string;
  currentSealHash: string;
  generatedAt: string;
  verifiedBackupAvailable: boolean;
}

export interface EmpUnifiedProtectionPosture {
  engine: 'Gouse & Saqlain Full EMP Attack Protection Engine';
  mode: 'autonomous-backend-only';
  status: EmpUnifiedPostureStatus;
  postureId: string;
  checkedAt: string;
  readinessAssessment: ReturnType<typeof assessEmpProtection>;
  telemetryCorrelation: EmpProtectionAssessment | null;
  runtimeDiagnostics: EmpRuntimeDiagnostics;
  continuitySeal: EmpContinuitySeal;
  safetyInvariants: {
    automaticPhysicalActionsTaken: false;
    retaliationPermitted: false;
    externalSystemsMayBeTargeted: false;
    allowDelete: false;
    allowOverwrite: false;
  };
  escalationHistory: readonly {
    eventId: string;
    timestamp: string;
    status: EmpUnifiedPostureStatus;
    summary: string;
  }[];
}

export interface EmpFullProtectionOptions {
  now?: () => Date;
  hrtimeNs?: () => bigint;
  telemetryFilePath?: string;
  allowedSourceIds?: readonly string[];
  initialSignals?: Partial<EmpProtectionSignals>;
  enableWebhookAlerts?: boolean;
  onEscalation?: (entry: {
    eventId: string;
    timestamp: string;
    status: EmpUnifiedPostureStatus;
    summary: string;
  }) => void;
}

const DEFAULT_SIGNALS: EmpProtectionSignals = {
  shieldingAssessed: null,
  surgeProtection: null,
  offlineBackups: null,
  recoveryRunbookTested: null,
  spareHardwareAvailable: null,
  alternateCommunicationAvailable: null,
  reportedObservations: [],
  reportedThreatIndicators: [],
};

function parseAllowedSourceIdsFromEnv(): string[] {
  const raw = process.env.SAQLAIN_EMP_ALLOWED_SOURCES_JSON?.trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
    }
  } catch {
    return [];
  }
  return [];
}

function readEnvBoolean(name: string): boolean | null {
  const raw = process.env[name]?.trim().toLowerCase();
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return null;
}

export function createEmpFullProtectionEngine(options: EmpFullProtectionOptions = {}) {
  const now = options.now ?? (() => new Date());
  const hrtimeNs = options.hrtimeNs ?? (() => process.hrtime.bigint());

  const bootedDate = now();
  const bootedAt = bootedDate.toISOString();
  let lastWallMs = bootedDate.getTime();
  let lastMonoNs = hrtimeNs();

  let observedClockDriftMs = 0;
  let maxClockDriftMs = 0;
  let eventLoopStalls = 0;
  let networkOrApiAnomalies = 0;

  let currentSignals: EmpProtectionSignals = {
    shieldingAssessed: options.initialSignals?.shieldingAssessed ?? readEnvBoolean('SAQLAIN_EMP_SHIELDING_ASSESSED'),
    surgeProtection: options.initialSignals?.surgeProtection ?? readEnvBoolean('SAQLAIN_EMP_SURGE_PROTECTION'),
    offlineBackups: options.initialSignals?.offlineBackups ?? readEnvBoolean('SAQLAIN_EMP_OFFLINE_BACKUPS'),
    recoveryRunbookTested:
      options.initialSignals?.recoveryRunbookTested ?? readEnvBoolean('SAQLAIN_EMP_RECOVERY_RUNBOOK_TESTED'),
    spareHardwareAvailable:
      options.initialSignals?.spareHardwareAvailable ?? readEnvBoolean('SAQLAIN_EMP_SPARE_HARDWARE_AVAILABLE'),
    alternateCommunicationAvailable:
      options.initialSignals?.alternateCommunicationAvailable ??
      readEnvBoolean('SAQLAIN_EMP_ALTERNATE_COMM_AVAILABLE'),
    reportedObservations: [...(options.initialSignals?.reportedObservations ?? DEFAULT_SIGNALS.reportedObservations)],
    reportedThreatIndicators: [
      ...(options.initialSignals?.reportedThreatIndicators ?? DEFAULT_SIGNALS.reportedThreatIndicators ?? []),
    ],
  };

  let latestTelemetryCorrelation: EmpProtectionAssessment | null = null;
  let sealSequence = 0;
  let previousSealHash = '0'.repeat(64);
  let lastAlertedCycleStatus: EmpUnifiedPostureStatus | null = null;
  const escalationHistory: Array<{
    eventId: string;
    timestamp: string;
    status: EmpUnifiedPostureStatus;
    summary: string;
  }> = [];

  const telemetryFilePath = options.telemetryFilePath ?? process.env.SAQLAIN_EMP_TELEMETRY_FILE?.trim();
  const allowedSourceIds =
    options.allowedSourceIds && options.allowedSourceIds.length > 0
      ? [...options.allowedSourceIds]
      : parseAllowedSourceIdsFromEnv();

  const fileReader =
    telemetryFilePath && allowedSourceIds.length > 0
      ? createSaqlainEmpTelemetryFileReader({
          filePath: telemetryFilePath,
          allowedSourceIds,
          now,
        })
      : null;

  function sampleRuntimeClock(): void {
    const currentDate = now();
    const currentWallMs = currentDate.getTime();
    const currentMonoNs = hrtimeNs();

    const wallDeltaMs = currentWallMs - lastWallMs;
    const monoDeltaMs = Number(currentMonoNs - lastMonoNs) / 1_000_000;
    const drift = Math.abs(wallDeltaMs - monoDeltaMs);

    if (Number.isFinite(drift)) {
      observedClockDriftMs = Math.round(drift);
      if (observedClockDriftMs > maxClockDriftMs) {
        maxClockDriftMs = observedClockDriftMs;
      }
      if (observedClockDriftMs >= 2_500) {
        eventLoopStalls += 1;
      }
    }

    // Track unusually sluggish event loop utilization if available
    if (typeof performance.eventLoopUtilization === 'function') {
      const elu = performance.eventLoopUtilization();
      if (elu && typeof elu.utilization === 'number' && elu.utilization > 0.95) {
        eventLoopStalls += 1;
      }
    }

    lastWallMs = currentWallMs;
    lastMonoNs = currentMonoNs;
  }

  function recordInfrastructureAnomaly(kind: 'api_burst' | 'clock_jump' | 'unexpected_restart'): void {
    networkOrApiAnomalies += 1;
    if (kind === 'clock_jump') {
      eventLoopStalls += 1;
    }
    if (kind === 'unexpected_restart') {
      const obs = new Set<EmpObservation>(currentSignals.reportedObservations);
      obs.add('unexpected_restart');
      currentSignals = { ...currentSignals, reportedObservations: Array.from(obs) };
    }
  }

  function updateOperatorSignals(
    nextSignals: EmpProtectionSignals,
    actorId = 'operator',
  ): EmpUnifiedProtectionPosture {
    const assessed = assessEmpProtection(nextSignals);
    currentSignals = {
      ...nextSignals,
      reportedObservations: [...nextSignals.reportedObservations],
      reportedThreatIndicators: [...(nextSignals.reportedThreatIndicators ?? [])],
    };

    const posture = evaluatePostureSync();
    void persistEmpAuditEvent({
      eventType: 'EMP_OPERATOR_READINESS_UPDATED',
      actorId,
      outcome: assessed.status === 'READY' ? 'INFO' : 'HOLD',
      occurredAt: posture.checkedAt,
      details: {
        status: posture.status,
        readiness: assessed.readiness.status,
        impactAssessment: assessed.impactAssessment.status,
        recovery: assessed.recovery.status,
      },
    });
    return posture;
  }

  function correlateTelemetrySnapshot(
    snapshot: EmpSignalSnapshot,
    sourceAllowlist: readonly string[],
    actorId = 'operator',
  ): EmpProtectionAssessment {
    const allowlist = sourceAllowlist.length > 0 ? sourceAllowlist : allowedSourceIds;
    const assessment = assessEmpResilience(snapshot, {
      allowedSourceIds: allowlist,
      now,
    });
    latestTelemetryCorrelation = assessment;

    if (assessment.status === 'HOLD') {
      const indicators = new Set<EmpThreatIndicator>(currentSignals.reportedThreatIndicators ?? []);
      if (snapshot.explicitEmpAlarm) {
        indicators.add('suspected_targeted_emp_activity');
      }
      currentSignals = {
        ...currentSignals,
        reportedThreatIndicators: Array.from(indicators),
      };
    }

    void persistEmpAuditEvent({
      eventType: 'EMP_TELEMETRY_CORRELATED',
      actorId,
      outcome: assessment.status === 'NORMAL' ? 'INFO' : 'HOLD',
      occurredAt: now().toISOString(),
      details: {
        sourceId: snapshot.sourceId,
        status: assessment.status,
        score: assessment.score,
        freshness: assessment.telemetry.freshness,
      },
    });

    return assessment;
  }

  function clearWatchAndIncidents(): EmpUnifiedProtectionPosture {
    currentSignals = {
      ...currentSignals,
      reportedObservations: [],
      reportedThreatIndicators: [],
    };
    latestTelemetryCorrelation = null;
    eventLoopStalls = 0;
    networkOrApiAnomalies = 0;
    observedClockDriftMs = 0;
    lastAlertedCycleStatus = null;
    return evaluatePostureSync();
  }

  function computeContinuitySeal(
    checkedAt: string,
    status: EmpUnifiedPostureStatus,
    readinessStatus: string,
  ): EmpContinuitySeal {
    sealSequence += 1;
    const payload = JSON.stringify({
      sequence: sealSequence,
      previousSealHash,
      checkedAt,
      status,
      readinessStatus,
      observedClockDriftMs,
      eventLoopStalls,
      offlineBackups: currentSignals.offlineBackups === true,
    });
    const currentSealHash = createHash('sha256').update(payload, 'utf8').digest('hex');
    previousSealHash = currentSealHash;
    return Object.freeze({
      sealVersion: 1 as const,
      sequence: sealSequence,
      previousSealHash,
      currentSealHash,
      generatedAt: checkedAt,
      verifiedBackupAvailable: currentSignals.offlineBackups === true,
    });
  }

  function evaluatePostureSync(): EmpUnifiedProtectionPosture {
    sampleRuntimeClock();
    const checkedDate = now();
    const checkedAt = checkedDate.toISOString();
    const uptimeSeconds = Math.max(0, Math.floor((checkedDate.getTime() - bootedDate.getTime()) / 1000));

    // Automatically fold severe clock drift or high anomaly bursts into correlated telemetry if no file adapter overrides
    let correlatedTelemetry = latestTelemetryCorrelation;
    if (!correlatedTelemetry && (maxClockDriftMs >= 2_500 || eventLoopStalls >= 3 || networkOrApiAnomalies >= 10)) {
      correlatedTelemetry = assessEmpResilience(
        {
          sourceId: 'saqlain-runtime-self-monitor',
          observedAt: checkedAt,
          sourceHealth: 'HEALTHY',
          explicitEmpAlarm: false,
          powerQualityAlarmCount: 0,
          unexpectedRestartCount: 0,
          networkInterfaceFlapCount: networkOrApiAnomalies >= 10 ? 3 : 0,
          clockDriftMs: observedClockDriftMs,
          telemetryGapCount: eventLoopStalls,
        },
        {
          allowedSourceIds: ['saqlain-runtime-self-monitor'],
          now,
        },
      );
    }

    const readinessAssessment = assessEmpProtection(currentSignals);

    let status: EmpUnifiedPostureStatus = 'NORMAL';
    if (
      correlatedTelemetry?.status === 'HOLD' ||
      readinessAssessment.status === 'HOLD'
    ) {
      status = 'HOLD';
    } else if (readinessAssessment.status === 'ALERT') {
      status = 'ALERT';
    } else if (
      correlatedTelemetry?.status === 'WATCH' ||
      readinessAssessment.status === 'DEGRADED'
    ) {
      status = 'WATCH';
    }

    if ((status === 'HOLD' || status === 'ALERT') && lastAlertedCycleStatus !== status) {
      lastAlertedCycleStatus = status;
      const entry = {
        eventId: 'emp-esc-' + randomUUID(),
        timestamp: checkedAt,
        status,
        summary: `EMP posture escalated to ${status} (readiness=${readinessAssessment.readiness.status}, drift=${observedClockDriftMs}ms, stalls=${eventLoopStalls}).`,
      };
      escalationHistory.unshift(entry);
      if (escalationHistory.length > 50) {
        escalationHistory.length = 50;
      }
      options.onEscalation?.(entry);
      if (options.enableWebhookAlerts !== false) {
        void dispatchWebhookIfConfigured(entry);
      }
    } else if (status === 'NORMAL') {
      lastAlertedCycleStatus = 'NORMAL';
    }

    const continuitySeal = computeContinuitySeal(checkedAt, status, readinessAssessment.readiness.status);

    return Object.freeze({
      engine: 'Gouse & Saqlain Full EMP Attack Protection Engine' as const,
      mode: 'autonomous-backend-only' as const,
      status,
      postureId: 'emp-posture-' + randomUUID(),
      checkedAt,
      readinessAssessment,
      telemetryCorrelation: correlatedTelemetry,
      runtimeDiagnostics: Object.freeze({
        bootedAt,
        uptimeSeconds,
        lastCheckedAt: checkedAt,
        observedClockDriftMs,
        maxClockDriftMs,
        eventLoopStalls,
        networkOrApiAnomalies,
        telemetryMode: fileReader ? 'TRUSTED_FILE_ADAPTER' : 'SELF_MONITORED',
      }),
      continuitySeal,
      safetyInvariants: Object.freeze({
        automaticPhysicalActionsTaken: false as const,
        retaliationPermitted: false as const,
        externalSystemsMayBeTargeted: false as const,
        allowDelete: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowDelete,
        allowOverwrite: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowOverwrite,
      }),
      escalationHistory: Object.freeze([...escalationHistory]),
    });
  }

  async function evaluatePostureAsync(): Promise<EmpUnifiedProtectionPosture> {
    if (fileReader) {
      try {
        latestTelemetryCorrelation = await fileReader.read();
      } catch {
        latestTelemetryCorrelation = {
          status: 'HOLD',
          telemetry: Object.freeze({
            sourceId: 'configured-file-adapter',
            observedAt: now().toISOString(),
            ageMs: 0,
            freshness: 'UNTRUSTED_SOURCE',
          }),
          score: 0,
          reasons: Object.freeze(['Configured EMP telemetry file could not be verified; posture held fail-closed.']),
          recommendedOperatorActions: Object.freeze([
            'Verify permissions, ownership, and freshness of the configured EMP telemetry file.',
          ]),
          automaticPhysicalActionsTaken: false as const,
          limitation: 'Software telemetry correlation cannot confirm EMP exposure or certify physical EMP immunity.',
        };
      }
    }
    return evaluatePostureSync();
  }

  return Object.freeze({
    evaluatePostureSync,
    evaluatePostureAsync,
    updateOperatorSignals,
    correlateTelemetrySnapshot,
    recordInfrastructureAnomaly,
    clearWatchAndIncidents,
  });
}

async function persistEmpAuditEvent(input: {
  eventType: string;
  actorId: string;
  outcome: 'ALLOW' | 'DENY' | 'HOLD' | 'INFO';
  occurredAt: string;
  details: Record<string, unknown>;
}): Promise<void> {
  try {
    const mode = getSaqlainAuditBackendMode();
    const auditFile = process.env.SAQLAIN_AUDIT_FILE?.trim();
    if (mode === 'file' && !auditFile) return;
    await appendSaqlainAuditEvent(auditFile || '', {
      eventType: input.eventType,
      actorId: input.actorId,
      outcome: input.outcome,
      resource: 'emp-full-protection-engine',
      occurredAt: input.occurredAt,
      details: input.details,
    });
  } catch {
    // Audit persistence issues never disable active defensive posture monitoring.
  }
}

async function dispatchWebhookIfConfigured(entry: {
  eventId: string;
  timestamp: string;
  status: EmpUnifiedPostureStatus;
  summary: string;
}): Promise<void> {
  try {
    const webhook = createSaqlainMonitoringAlertWebhookFromEnv();
    if (!webhook) return;
    await webhook.notifyAlert({
      cycleId: entry.eventId,
      idempotencyKey: entry.eventId,
      status: entry.status === 'HOLD' || entry.status === 'ALERT' ? 'HOLD' : 'WARNING',
      alert: entry.summary,
      occurredAt: entry.timestamp,
    });
  } catch {
    // Webhook delivery failure must not crash background security loop.
  }
}

export const empFullProtectionEngine = createEmpFullProtectionEngine();
