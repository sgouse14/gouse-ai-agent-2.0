import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes, randomUUID } from 'node:crypto';
import { createCommunicationFullProtectionEngine } from './communicationFullProtectionEngine.ts';
import { createSaqlainAdvancedDefenseEngine } from './saqlainAdvancedDefense.ts';

test('prepares signed HMAC-SHA256 internal envelope with chained hashes and secret redaction', () => {
  const engine = createCommunicationFullProtectionEngine({
    signingSecret: randomBytes(32).toString('hex'),
  });
  const cycleId = 'saqlain-cycle-' + randomUUID();
  const { outcome, envelope } = engine.prepareSignedInternalReport({
    actorAuthenticated: true,
    projectId: 'gouse-ai',
    cycleId,
    priorResults: [
      {
        agentId: 'saq-backup-gouse',
        role: 'BACKUP',
        status: 'VERIFIED',
        summary: 'Clean snapshot verified; ignored leak AIzaSyDummySecretKeyValue1234567890 <script>alert(1)</script>',
      },
    ],
  });

  assert.equal(outcome.status, 'VERIFIED');
  assert.ok(envelope);
  assert.equal(envelope.currentStage, 'queue-manager');
  assert.deepEqual(envelope.completedStages, ['queue-manager']);
  assert.equal(envelope.attestationSeal.algorithm, 'HMAC-SHA256');
  assert.equal(envelope.attestationSeal.sequence, 1);
  assert.match(envelope.attestationSeal.signatureHex, /^[a-f0-9]{64}$/);
  assert.equal(envelope.safetyInvariants.remoteAccessPermitted, false);

  const posture = engine.evaluatePosture();
  assert.equal(posture.status, 'READY');
  assert.equal(posture.metrics.totalInternalReports, 1);
  assert.equal(posture.metrics.totalSanitizedRedactions, 1);
});

test('enforces strict ordered 3-stage handoff and rejects out-of-order transitions', () => {
  const engine = createCommunicationFullProtectionEngine();
  const cycleId = 'saqlain-cycle-' + randomUUID();
  const { envelope } = engine.prepareSignedInternalReport({
    actorAuthenticated: true,
    projectId: 'gouse-ai',
    cycleId,
    priorResults: [{ agentId: 'saq-backup-gouse', role: 'BACKUP', status: 'VERIFIED' }],
  });
  assert.ok(envelope);

  // Cannot skip saqlain-security-review straight to gouse-ai-final-review
  assert.throws(
    () =>
      engine.advanceHandoffStage({
        envelopeId: envelope.envelopeId,
        nextStage: 'gouse-ai-final-review',
        reviewerActorId: 'gouse-reviewer',
      }),
    /Invalid handoff stage transition/i,
  );

  const stage2 = engine.advanceHandoffStage({
    envelopeId: envelope.envelopeId,
    nextStage: 'saqlain-security-review',
    reviewerActorId: 'saqlain-reviewer',
  });
  assert.equal(stage2.currentStage, 'saqlain-security-review');

  const stage3 = engine.advanceHandoffStage({
    envelopeId: envelope.envelopeId,
    nextStage: 'gouse-ai-final-review',
    reviewerActorId: 'gouse-final-reviewer',
  });
  assert.deepEqual(stage3.completedStages, [
    'queue-manager',
    'saqlain-security-review',
    'gouse-ai-final-review',
  ]);
});

test('enforces approved recipient allowlist, replay prevention, and rolling rate limits on external dispatch', async () => {
  const root = await mkdtemp(join(tmpdir(), 'saqlain-comm-full-'));
  try {
    let nowMs = Date.parse('2026-11-30T12:00:00Z');
    const engine = createCommunicationFullProtectionEngine({
      now: () => new Date(nowMs),
      approvedRecipientIds: ['approved-partner-1'],
      auditFilePath: join(root, 'audit.jsonl'),
      maxPerRecipientWindow: 2,
      rateLimitWindowMs: 60_000,
    });

    const cycle1 = 'saqlain-cycle-' + randomUUID();
    const res1 = await engine.dispatchApprovedExternalStatus({
      projectId: 'gouse-ai',
      recipientAgentId: 'approved-partner-1',
      cycleId: cycle1,
      counts: { verified: 4, held: 0, failed: 0 },
      authorize: async () => ({ authenticated: true, projectAuthorized: true, approved: true }),
      deliver: async () => ({ receiptId: 'rcpt-1' }),
    });
    assert.equal(res1.status, 'SENT');

    // Replaying exact same cycleId + recipient must fail closed
    const replay = await engine.dispatchApprovedExternalStatus({
      projectId: 'gouse-ai',
      recipientAgentId: 'approved-partner-1',
      cycleId: cycle1,
      counts: { verified: 4, held: 0, failed: 0 },
      authorize: async () => ({ authenticated: true, projectAuthorized: true, approved: true }),
      deliver: async () => ({ receiptId: 'rcpt-1-dup' }),
    });
    assert.equal(replay.status, 'HOLD');
    assert.equal(replay.replayBlocked, true);

    // Second unique cycle succeeds
    nowMs += 1_000;
    const res2 = await engine.dispatchApprovedExternalStatus({
      projectId: 'gouse-ai',
      recipientAgentId: 'approved-partner-1',
      cycleId: 'saqlain-cycle-' + randomUUID(),
      counts: { verified: 4, held: 0, failed: 0 },
      authorize: async () => ({ authenticated: true, projectAuthorized: true, approved: true }),
      deliver: async () => ({ receiptId: 'rcpt-2' }),
    });
    assert.equal(res2.status, 'SENT');

    // Third unique cycle within window exceeds rate limit (2)
    nowMs += 1_000;
    const limited = await engine.dispatchApprovedExternalStatus({
      projectId: 'gouse-ai',
      recipientAgentId: 'approved-partner-1',
      cycleId: 'saqlain-cycle-' + randomUUID(),
      counts: { verified: 4, held: 0, failed: 0 },
      authorize: async () => ({ authenticated: true, projectAuthorized: true, approved: true }),
      deliver: async () => ({ receiptId: 'rcpt-3' }),
    });
    assert.equal(limited.status, 'HOLD');
    assert.equal(limited.rateLimited, true);

    const posture = engine.evaluatePosture();
    assert.equal(posture.metrics.totalExternalSent, 2);
    assert.equal(posture.metrics.totalReplayBlocked, 1);
    assert.equal(posture.metrics.totalRateLimited, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Saqlain defense engine blocks remote agent import and external access grants', () => {
  const defense = createSaqlainAdvancedDefenseEngine();
  const res = defense.inspectRequest({
    method: 'POST',
    path: '/api/security/defense/communication-approve-recipient',
    ip: '198.51.100.12',
    body: { actionType: 'import_remote_agent' },
  });
  assert.equal(res.allowed, false);
  assert.equal(res.matches[0]?.code, 'SAQ_FORBIDDEN_EXFIL_ACTION');
});
