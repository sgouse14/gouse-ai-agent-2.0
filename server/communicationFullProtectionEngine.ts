import { createHmac, randomBytes, randomUUID, createHash } from 'node:crypto';
import {
  prepareSaqlainCommunication,
  type CommunicationPriorResult,
  type SaqlainCommunicationOutcome,
} from './saqlainCommunicationAgent.ts';
import {
  sendCycleStatusToExternalAgent,
  type ExternalAgentAuthorization,
  type ExternalAgentStatusMessage,
  type ExternalCommunicationResult,
} from './saqlainExternalCommunication.ts';
import { appendSaqlainAuditEvent, getSaqlainAuditBackendMode } from './saqlainAuditBackend.ts';
import { SAQLAIN_MAX_DEFENSIVE_AUTHORITY } from './saqlainSecurityPolicy.ts';

export type CommunicationHandoffStage =
  | 'queue-manager'
  | 'saqlain-security-review'
  | 'gouse-ai-final-review';

export type CommunicationPostureStatus = 'READY' | 'ATTENTION_REQUIRED' | 'HOLD';

export interface SignedCommunicationEnvelope {
  envelopeId: string;
  cycleId: string;
  projectId: string;
  overall: 'ALL_CHECKS_VERIFIED' | 'ATTENTION_REQUIRED';
  counts: Readonly<{ verified: number; held: number; failed: number }>;
  sanitizedSummary: string;
  currentStage: CommunicationHandoffStage;
  completedStages: readonly CommunicationHandoffStage[];
  attestationSeal: {
    algorithm: 'HMAC-SHA256';
    sequence: number;
    previousChainHash: string;
    chainHash: string;
    signatureHex: string;
    ephemeralKeyUsed: boolean;
  };
  createdAt: string;
  safetyInvariants: {
    deliveryMode: 'INTERNAL_REPORT_OR_ALLOWLISTED_STATUS_ONLY';
    remoteAccessPermitted: false;
    autoImportBlocked: true;
    arbitraryUrlsBlocked: true;
    secretRedactionActive: true;
    allowDelete: false;
    allowOverwrite: false;
  };
}

export interface ExternalDispatchRecord {
  dispatchId: string;
  cycleId: string;
  recipientAgentId: string;
  status: 'SENT' | 'HOLD' | 'RATE_LIMITED' | 'REPLAY_BLOCKED';
  messageId?: string;
  receiptId?: string;
  reason?: string;
  timestamp: string;
}

export interface CommunicationFullPosture {
  engine: 'Saqlain Communication Agent · Full Advanced Secure Handoff Engine';
  mode: 'autonomous-backend-only';
  status: CommunicationPostureStatus;
  postureId: string;
  checkedAt: string;
  approvedRecipientsCount: number;
  approvedRecipients: readonly string[];
  rateLimitConfig: {
    maxPerRecipientWindow: number;
    windowMs: number;
  };
  metrics: {
    totalInternalReports: number;
    totalSanitizedRedactions: number;
    totalExternalSent: number;
    totalExternalHeld: number;
    totalRateLimited: number;
    totalReplayBlocked: number;
  };
  continuityChain: {
    sequence: number;
    latestChainHash: string;
  };
  latestEnvelope: SignedCommunicationEnvelope | null;
  recentDispatches: readonly ExternalDispatchRecord[];
  safetyInvariants: {
    remoteAccessPermitted: false;
    autoImportBlocked: true;
    arbitraryUrlsBlocked: true;
    allowDelete: false;
    allowOverwrite: false;
    retaliationPermitted: false;
  };
}

export interface CommunicationFullProtectionOptions {
  now?: () => Date;
  signingSecret?: string;
  approvedRecipientIds?: readonly string[];
  maxPerRecipientWindow?: number;
  rateLimitWindowMs?: number;
  auditFilePath?: string;
}

const ORDERED_STAGES: readonly CommunicationHandoffStage[] = Object.freeze([
  'queue-manager',
  'saqlain-security-review',
  'gouse-ai-final-review',
]);

function parseApprovedRecipientsFromEnv(): string[] {
  const raw = process.env.SAQLAIN_COMM_APPROVED_RECIPIENTS_JSON?.trim();
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (v): v is string => typeof v === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(v.trim()),
      );
    }
  } catch {
    return [];
  }
  return [];
}

function sanitizeTextForHandoff(raw: string): { sanitized: string; redactions: number } {
  let redactions = 0;
  let text = String(raw || '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/<\s*\/?\s*script\b[^>]*>/gi, '[STRIPPED_SCRIPT]');

  const secretPatterns: Array<[RegExp, string]> = [
    [/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g, '[REDACTED_PRIVATE_KEY]'],
    [/\bAIza[0-9A-Za-z\-_]{24,}\b/g, '[REDACTED_GOOGLE_API_KEY]'],
    [/\bsk-(?:proj-|live-|test-)?[0-9A-Za-z\-_]{20,}\b/g, '[REDACTED_PROVIDER_KEY]'],
    [/\bgh[pousr]_[0-9A-Za-z]{24,}\b/g, '[REDACTED_GIT_TOKEN]'],
    [/\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED_TOKEN]'],
  ];

  for (const [pattern, replacement] of secretPatterns) {
    text = text.replace(pattern, () => {
      redactions += 1;
      return replacement;
    });
  }
  return { sanitized: text.trim().slice(0, 1200), redactions };
}

export function createCommunicationFullProtectionEngine(
  options: CommunicationFullProtectionOptions = {},
) {
  const now = options.now ?? (() => new Date());
  const configuredSecret =
    options.signingSecret?.trim() || process.env.SAQLAIN_COMM_SIGNING_SECRET?.trim() || '';
  const ephemeralKeyUsed = !configuredSecret;
  const hmacKey = configuredSecret || randomBytes(32).toString('hex');

  const maxPerRecipientWindow = options.maxPerRecipientWindow ?? 6;
  const rateLimitWindowMs = options.rateLimitWindowMs ?? 10 * 60_000;

  const approvedRecipientSet = new Set<string>(
    options.approvedRecipientIds && options.approvedRecipientIds.length > 0
      ? options.approvedRecipientIds
      : parseApprovedRecipientsFromEnv(),
  );

  let chainSequence = 0;
  let previousChainHash = '0'.repeat(64);
  let latestEnvelope: SignedCommunicationEnvelope | null = null;
  const envelopesById = new Map<string, SignedCommunicationEnvelope>();
  const completedReplayKeys = new Set<string>();
  const recipientDispatchTimestamps = new Map<string, number[]>();
  const recentDispatches: ExternalDispatchRecord[] = [];

  let totalInternalReports = 0;
  let totalSanitizedRedactions = 0;
  let totalExternalSent = 0;
  let totalExternalHeld = 0;
  let totalRateLimited = 0;
  let totalReplayBlocked = 0;

  function pruneRateWindow(recipientId: string, currentMs: number): number[] {
    const existing = recipientDispatchTimestamps.get(recipientId) ?? [];
    const active = existing.filter((ts) => currentMs - ts < rateLimitWindowMs);
    recipientDispatchTimestamps.set(recipientId, active);
    return active;
  }

  function recordDispatch(entry: ExternalDispatchRecord): void {
    recentDispatches.unshift(entry);
    if (recentDispatches.length > 60) {
      recentDispatches.length = 60;
    }
  }

  function prepareSignedInternalReport(input: {
    actorId?: string;
    actorAuthenticated: boolean;
    projectId: string;
    cycleId: string;
    priorResults: readonly CommunicationPriorResult[];
  }): {
    outcome: SaqlainCommunicationOutcome;
    envelope: SignedCommunicationEnvelope | null;
  } {
    const actorId = input.actorId?.trim() || 'saq-communication-agent';

    // Scrub summaries inside priorResults before validation/reporting
    let redactionsInCall = 0;
    const sanitizedPriorResults: readonly CommunicationPriorResult[] = Array.isArray(input.priorResults)
      ? input.priorResults.map((item) => {
          if (!item || typeof item !== 'object') return item;
          const clean = sanitizeTextForHandoff(item.summary || '');
          redactionsInCall += clean.redactions;
          return {
            agentId: item.agentId,
            role: item.role,
            status: item.status,
            ...(item.summary ? { summary: clean.sanitized } : {}),
          };
        })
      : input.priorResults;

    totalSanitizedRedactions += redactionsInCall;

    const outcome = prepareSaqlainCommunication({
      actorId,
      actorAuthenticated: input.actorAuthenticated,
      projectId: input.projectId,
      cycleId: input.cycleId,
      priorResults: sanitizedPriorResults,
    });

    if (outcome.status !== 'VERIFIED' || !outcome.report) {
      return { outcome, envelope: null };
    }

    const cleanSummary = sanitizeTextForHandoff(outcome.summary);
    totalSanitizedRedactions += cleanSummary.redactions;

    const createdAt = now().toISOString();
    const envelopeId = 'saq-comm-' + randomUUID();
    chainSequence += 1;

    const canonicalBody = JSON.stringify({
      envelopeId,
      sequence: chainSequence,
      previousChainHash,
      cycleId: outcome.report.cycleId,
      projectId: input.projectId,
      overall: outcome.report.overall,
      counts: outcome.report.counts,
      sanitizedSummary: cleanSummary.sanitized,
      createdAt,
    });
    const chainHash = createHash('sha256').update(canonicalBody, 'utf8').digest('hex');
    const signatureHex = createHmac('sha256', hmacKey).update(chainHash, 'utf8').digest('hex');
    const prev = previousChainHash;
    previousChainHash = chainHash;

    const envelope: SignedCommunicationEnvelope = Object.freeze({
      envelopeId,
      cycleId: outcome.report.cycleId,
      projectId: input.projectId,
      overall: outcome.report.overall,
      counts: outcome.report.counts,
      sanitizedSummary: cleanSummary.sanitized,
      currentStage: 'queue-manager',
      completedStages: Object.freeze(['queue-manager'] as const),
      attestationSeal: Object.freeze({
        algorithm: 'HMAC-SHA256' as const,
        sequence: chainSequence,
        previousChainHash: prev,
        chainHash,
        signatureHex,
        ephemeralKeyUsed,
      }),
      createdAt,
      safetyInvariants: Object.freeze({
        deliveryMode: 'INTERNAL_REPORT_OR_ALLOWLISTED_STATUS_ONLY' as const,
        remoteAccessPermitted: false as const,
        autoImportBlocked: true as const,
        arbitraryUrlsBlocked: true as const,
        secretRedactionActive: true as const,
        allowDelete: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowDelete,
        allowOverwrite: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowOverwrite,
      }),
    });

    totalInternalReports += 1;
    latestEnvelope = envelope;
    envelopesById.set(envelopeId, envelope);
    if (envelopesById.size > 100) {
      const oldestKey = envelopesById.keys().next().value;
      if (oldestKey) envelopesById.delete(oldestKey);
    }

    void persistCommAuditEvent({
      eventType: 'SAQLAIN_COMM_SIGNED_ENVELOPE_PREPARED',
      actorId,
      outcome: outcome.report.overall === 'ALL_CHECKS_VERIFIED' ? 'INFO' : 'HOLD',
      resource: outcome.report.cycleId,
      occurredAt: createdAt,
      details: {
        envelopeId,
        chainSequence,
        chainHash,
        overall: outcome.report.overall,
        counts: outcome.report.counts,
        remoteAccessPermitted: false,
      },
    });

    return { outcome, envelope };
  }

  function advanceHandoffStage(input: {
    envelopeId: string;
    nextStage: CommunicationHandoffStage;
    reviewerActorId: string;
  }): SignedCommunicationEnvelope {
    const existing = envelopesById.get(input.envelopeId);
    if (!existing) {
      throw new Error('Communication envelope not found.');
    }
    const reviewer = input.reviewerActorId?.trim();
    if (!reviewer) {
      throw new Error('Reviewer actor identity is required.');
    }
    const expectedIndex = existing.completedStages.length;
    if (expectedIndex >= ORDERED_STAGES.length) {
      throw new Error('Communication handoff chain has already completed final review.');
    }
    const expectedStage = ORDERED_STAGES[expectedIndex];
    if (input.nextStage !== expectedStage) {
      throw new Error(
        `Invalid handoff stage transition: expected "${expectedStage}", got "${input.nextStage}".`,
      );
    }

    const updated: SignedCommunicationEnvelope = Object.freeze({
      ...existing,
      currentStage: input.nextStage,
      completedStages: Object.freeze([...existing.completedStages, input.nextStage]),
    });
    envelopesById.set(existing.envelopeId, updated);
    if (latestEnvelope?.envelopeId === existing.envelopeId) {
      latestEnvelope = updated;
    }

    void persistCommAuditEvent({
      eventType: 'SAQLAIN_COMM_HANDOFF_STAGE_ADVANCED',
      actorId: reviewer,
      outcome: 'ALLOW',
      resource: existing.cycleId,
      occurredAt: now().toISOString(),
      details: {
        envelopeId: existing.envelopeId,
        stage: input.nextStage,
        completedStages: updated.completedStages,
      },
    });

    return updated;
  }

  async function dispatchApprovedExternalStatus(input: {
    projectId: string;
    recipientAgentId: string;
    cycleId: string;
    counts: { verified: number; held: number; failed: number };
    auditFilePath?: string;
    authorize: (ctx: {
      actorId: string;
      projectId: string;
      recipientAgentId: string;
    }) => Promise<ExternalAgentAuthorization>;
    deliver: (
      recipientAgentId: string,
      message: ExternalAgentStatusMessage,
    ) => Promise<{ receiptId?: string } | void>;
    approvedRecipientIdsOverride?: ReadonlySet<string>;
  }): Promise<ExternalCommunicationResult & { rateLimited?: boolean; replayBlocked?: boolean }> {
    const currentDate = now();
    const currentMs = currentDate.getTime();
    const timestamp = currentDate.toISOString();
    const dispatchId = 'saq-disp-' + randomUUID();
    const recipientId = (input.recipientAgentId || '').trim();
    const replayKey = `${input.projectId}::${input.cycleId}::${recipientId}`;

    // 1. Replay prevention check
    if (completedReplayKeys.has(replayKey)) {
      totalReplayBlocked += 1;
      totalExternalHeld += 1;
      const reason = 'Duplicate dispatch rejected: this cycle status was already delivered to this recipient.';
      recordDispatch({
        dispatchId,
        cycleId: input.cycleId,
        recipientAgentId: recipientId,
        status: 'REPLAY_BLOCKED',
        reason,
        timestamp,
      });
      return { status: 'HOLD', reason, replayBlocked: true };
    }

    // 2. Per-recipient rolling rate limiter
    const recentTimestamps = pruneRateWindow(recipientId, currentMs);
    if (recentTimestamps.length >= maxPerRecipientWindow) {
      totalRateLimited += 1;
      totalExternalHeld += 1;
      const reason = `External communication rate limit reached (${maxPerRecipientWindow} per rolling window) for recipient "${recipientId}".`;
      recordDispatch({
        dispatchId,
        cycleId: input.cycleId,
        recipientAgentId: recipientId,
        status: 'RATE_LIMITED',
        reason,
        timestamp,
      });
      return { status: 'HOLD', reason, rateLimited: true };
    }

    const effectiveRecipients = input.approvedRecipientIdsOverride ?? approvedRecipientSet;
    const auditFilePath =
      input.auditFilePath?.trim() ||
      options.auditFilePath?.trim() ||
      process.env.SAQLAIN_AUDIT_FILE?.trim() ||
      process.env.GOUSIYA_AUDIT_FILE_PATH?.trim() ||
      '';

    const res = await sendCycleStatusToExternalAgent(
      {
        actorId: 'saq-communication-agent',
        projectId: input.projectId,
        recipientAgentId: recipientId,
        cycleId: input.cycleId,
        counts: input.counts,
      },
      {
        auditFilePath,
        approvedRecipientIds: effectiveRecipients,
        authorize: input.authorize,
        deliver: input.deliver,
        now,
      },
    );

    if (res.status === 'SENT') {
      totalExternalSent += 1;
      completedReplayKeys.add(replayKey);
      recentTimestamps.push(currentMs);
      recipientDispatchTimestamps.set(recipientId, recentTimestamps);
      recordDispatch({
        dispatchId,
        cycleId: input.cycleId,
        recipientAgentId: recipientId,
        status: 'SENT',
        messageId: res.messageId,
        receiptId: res.receiptId,
        timestamp,
      });
    } else {
      totalExternalHeld += 1;
      recordDispatch({
        dispatchId,
        cycleId: input.cycleId,
        recipientAgentId: recipientId,
        status: 'HOLD',
        messageId: res.messageId,
        reason: res.reason,
        timestamp,
      });
    }

    return res;
  }

  function addApprovedRecipient(recipientId: string): boolean {
    const clean = (recipientId || '').trim();
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(clean)) {
      throw new Error('Recipient agent ID contains unsupported characters.');
    }
    const existed = approvedRecipientSet.has(clean);
    approvedRecipientSet.add(clean);
    return !existed;
  }

  function evaluatePosture(): CommunicationFullPosture {
    const checkedAt = now().toISOString();
    const status: CommunicationPostureStatus =
      latestEnvelope?.overall === 'ATTENTION_REQUIRED'
        ? 'ATTENTION_REQUIRED'
        : recentDispatches[0]?.status === 'HOLD'
          ? 'HOLD'
          : 'READY';

    return Object.freeze({
      engine: 'Saqlain Communication Agent · Full Advanced Secure Handoff Engine' as const,
      mode: 'autonomous-backend-only' as const,
      status,
      postureId: 'saq-comm-posture-' + randomUUID(),
      checkedAt,
      approvedRecipientsCount: approvedRecipientSet.size,
      approvedRecipients: Object.freeze([...approvedRecipientSet]),
      rateLimitConfig: Object.freeze({
        maxPerRecipientWindow,
        windowMs: rateLimitWindowMs,
      }),
      metrics: Object.freeze({
        totalInternalReports,
        totalSanitizedRedactions,
        totalExternalSent,
        totalExternalHeld,
        totalRateLimited,
        totalReplayBlocked,
      }),
      continuityChain: Object.freeze({
        sequence: chainSequence,
        latestChainHash: previousChainHash,
      }),
      latestEnvelope,
      recentDispatches: Object.freeze([...recentDispatches.slice(0, 20)]),
      safetyInvariants: Object.freeze({
        remoteAccessPermitted: false as const,
        autoImportBlocked: true as const,
        arbitraryUrlsBlocked: true as const,
        allowDelete: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowDelete,
        allowOverwrite: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowOverwrite,
        retaliationPermitted: false as const,
      }),
    });
  }

  return Object.freeze({
    prepareSignedInternalReport,
    advanceHandoffStage,
    dispatchApprovedExternalStatus,
    addApprovedRecipient,
    evaluatePosture,
  });
}

async function persistCommAuditEvent(input: {
  eventType: string;
  actorId: string;
  outcome: 'ALLOW' | 'DENY' | 'HOLD' | 'INFO';
  resource: string;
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
      resource: input.resource,
      occurredAt: input.occurredAt,
      details: input.details,
    });
  } catch {
    // Secondary audit errors never expose sensitive fields or bypass communication guards.
  }
}

export const communicationFullProtectionEngine = createCommunicationFullProtectionEngine();
