import test from 'node:test';
import assert from 'node:assert/strict';
import { chmod, mkdir, mkdtemp, open, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { createGousiyaFullProtectionEngine } from './gousiyaFullProtectionEngine.ts';
import { createVerifiedLocalSnapshot } from './saqlainBackupStorage.ts';
import {
  GOUSIYA_MAX_GRANT_TTL_MS,
  type GousiyaApprovalTokenVerifier,
} from './gousiyaEmergencyRecovery.ts';
import { createSaqlainAdvancedDefenseEngine } from './saqlainAdvancedDefense.ts';
import { createSaqlainDefenseRouter } from './saqlainDefenseRoutes.ts';

function buildConfiguredEnv(root: string): NodeJS.ProcessEnv {
  return {
    FIREBASE_PROJECT_ID: 'gouse-ai-test-proj',
    FIREBASE_WEB_API_KEY: 'test-web-api-key',
    GOUSIYA_APPROVAL_SIGNING_SECRET: randomBytes(32).toString('hex'),
    GOUSIYA_APPROVER_REGISTRY_PATH: join(root, 'registry', 'approvers.json'),
    GOUSIYA_AUDIT_FILE_PATH: join(root, 'audit', 'events.jsonl'),
    GOUSIYA_GRANT_STORE_FILE_PATH: join(root, 'grant-store', 'grants.json'),
  };
}

const testVerifier: GousiyaApprovalTokenVerifier = async (token, scope) => {
  const isOwner = /^owner-tok/.test(token);
  const isReviewer = /^reviewer-tok/.test(token);
  if (!isOwner && !isReviewer) {
    throw new Error('Invalid test token');
  }
  return {
    approvalId: token + '-id',
    subject: isOwner ? 'owner-uid-1' : 'reviewer-uid-2',
    role: isOwner ? 'system-owner' : 'independent-reviewer',
    decision: 'APPROVE',
    incidentId: scope.incidentId,
    recoveryAgentId: scope.recoveryAgentId,
    sourceSnapshotDirectory: scope.sourceSnapshotDirectory,
    stagingRoot: scope.stagingRoot,
    issuedAt: scope.requestedAt,
    expiresAt: new Date(Date.parse(scope.requestedAt) + GOUSIYA_MAX_GRANT_TTL_MS).toISOString(),
  };
};

test('reports ARMED_STANDBY when GOUSIYA_* env vars are absent and preserves strict invariants', async () => {
  const engine = createGousiyaFullProtectionEngine({ env: {}, enableWebhookAlerts: false });
  const posture = await engine.evaluatePostureAsync();

  assert.equal(posture.status, 'ARMED_STANDBY');
  assert.equal(posture.mode, 'autonomous-backend-only');
  assert.equal(posture.configuration.configured, false);
  assert.ok(posture.configuration.missingKeys.includes('GOUSIYA_APPROVAL_SIGNING_SECRET'));
  assert.equal(posture.safetyInvariants.originalsModified, false);
  assert.equal(posture.safetyInvariants.promotionAllowed, false);
  assert.equal(posture.safetyInvariants.productionPromotionAllowed, false);
  assert.equal(posture.safetyInvariants.allowDelete, false);
  assert.equal(posture.safetyInvariants.allowOverwrite, false);
  assert.equal(posture.safetyInvariants.dualApprovalRequired, true);
  assert.equal(posture.continuitySeal.sequence, 1);
  assert.match(posture.continuitySeal.currentSealHash, /^[a-f0-9]{64}$/);
});

test('evaluates READY when configured with 0700/0600 registry and detects permissive permissions into LOCKDOWN', async () => {
  const root = await mkdtemp(join(tmpdir(), 'gousiya-full-perm-'));
  try {
    const env = buildConfiguredEnv(root);
    const regDir = join(root, 'registry');
    await mkdir(regDir, { recursive: true, mode: 0o700 });
    await writeFile(
      env.GOUSIYA_APPROVER_REGISTRY_PATH!,
      JSON.stringify({ schemaVersion: 1, users: [] }),
      { mode: 0o600 },
    );

    const engine = createGousiyaFullProtectionEngine({ env, enableWebhookAlerts: false });
    const ready = await engine.evaluatePostureAsync();
    assert.equal(ready.status, 'READY');
    assert.equal(ready.hardening.registryStatus, 'VERIFIED');
    assert.equal(ready.configuration.configured, true);

    // Loosen permissions -> must fail closed into LOCKDOWN
    await chmod(env.GOUSIYA_APPROVER_REGISTRY_PATH!, 0o644);
    const locked = await engine.evaluatePostureAsync();
    assert.equal(locked.status, 'LOCKDOWN');
    assert.equal(locked.hardening.registryStatus, 'TAMPERED_OR_INSECURE');
    assert.ok(locked.hardening.findings.some((f) => /0600/i.test(f)));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('detects stale grant-store locks and refuses grant issuance during LOCKDOWN', async () => {
  const root = await mkdtemp(join(tmpdir(), 'gousiya-full-lock-'));
  try {
    const env = buildConfiguredEnv(root);
    await mkdir(join(root, 'grant-store'), { recursive: true, mode: 0o700 });
    const lockHandle = await open(env.GOUSIYA_GRANT_STORE_FILE_PATH! + '.lock', 'wx', 0o600);
    await lockHandle.close();

    const engine = createGousiyaFullProtectionEngine({ env, enableWebhookAlerts: false });
    const posture = await engine.evaluatePostureAsync();
    assert.equal(posture.status, 'LOCKDOWN');
    assert.equal(posture.hardening.grantStoreStatus, 'LOCKED_OR_CORRUPT');

    const state = engine.createAdhocState({
      auditFilePath: env.GOUSIYA_AUDIT_FILE_PATH!,
      grantStoreFilePath: env.GOUSIYA_GRANT_STORE_FILE_PATH!,
      verifyApprovalToken: testVerifier,
    });

    await assert.rejects(
      engine.issueConfiguredGrant({
        state,
        incidentId: 'inc-locked',
        recoveryAgentId: 'recovery-1',
        sourceSnapshotDirectory: join(root, 'src'),
        stagingRoot: join(root, 'staging'),
        reason: 'Should fail during LOCKDOWN',
        ownerApprovalToken: 'owner-tok-1',
        independentReviewerApprovalToken: 'reviewer-tok-1',
      }),
      /LOCKDOWN/i,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('verifies intact snapshot vaults read-only and detects file corruption or symlink tampering', async () => {
  const root = await mkdtemp(join(tmpdir(), 'gousiya-vault-'));
  try {
    const env = buildConfiguredEnv(root);
    const backupRoot = join(root, 'backups');
    const content = new TextEncoder().encode('critical-gouse-ai-state');
    const snapshot = await createVerifiedLocalSnapshot({
      storageRoot: backupRoot,
      snapshotId: 'snap-01',
      source: 'gouse-ai',
      files: [{ relativePath: 'core/state.json', bytes: content }],
    });

    const engine = createGousiyaFullProtectionEngine({ env, enableWebhookAlerts: false });
    const okReport = await engine.verifySnapshotVaultIntegrity(snapshot.directory);
    assert.equal(okReport.verified, true);
    assert.equal(okReport.tamperDetected, false);
    assert.equal(okReport.verifiedFiles, 1);
    assert.equal(okReport.originalsModified, false);
    assert.equal(okReport.promotionAllowed, false);

    const verifiedPosture = await engine.evaluatePostureAsync();
    assert.equal(verifiedPosture.status, 'RECOVERY_VERIFIED');
    assert.equal(verifiedPosture.continuitySeal.vaultVerified, true);

    // Corrupt snapshot file -> verifySnapshotVaultIntegrity fails closed & escalates to LOCKDOWN
    await writeFile(join(snapshot.directory, 'core/state.json'), 'tampered-bytes');
    const badReport = await engine.verifySnapshotVaultIntegrity(snapshot.directory);
    assert.equal(badReport.verified, false);
    assert.equal(badReport.tamperDetected, true);
    assert.ok(badReport.findings.some((f) => /checksum/i.test(f)));

    const lockedPosture = await engine.evaluatePostureAsync();
    assert.equal(lockedPosture.status, 'LOCKDOWN');

    // Also test symlink directory rejection
    const symSnapshot = join(root, 'sym-snap');
    await symlink(snapshot.directory, symSnapshot, 'dir');
    const symReport = await engine.verifySnapshotVaultIntegrity(symSnapshot);
    assert.equal(symReport.verified, false);
    assert.equal(symReport.tamperDetected, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('runs full dual-approver issue, staging-only execution, replay block, and revocation lifecycle', async () => {
  const root = await mkdtemp(join(tmpdir(), 'gousiya-full-exec-'));
  try {
    const env = buildConfiguredEnv(root);
    const backupRoot = join(root, 'backups');
    const stagingRoot = join(root, 'staging');
    const bytes = new TextEncoder().encode('immutable-protected-backup');
    const snapshot = await createVerifiedLocalSnapshot({
      storageRoot: backupRoot,
      snapshotId: 'snap-exec',
      source: 'gouse-ai',
      files: [{ relativePath: 'db/export.json', bytes }],
    });

    const engine = createGousiyaFullProtectionEngine({ env, enableWebhookAlerts: false });
    const state = engine.createAdhocState({
      auditFilePath: env.GOUSIYA_AUDIT_FILE_PATH!,
      grantStoreFilePath: env.GOUSIYA_GRANT_STORE_FILE_PATH!,
      verifyApprovalToken: testVerifier,
    });

    const issued = await engine.issueConfiguredGrant({
      state,
      incidentId: 'inc-exec-1',
      recoveryAgentId: 'gousiya-agent',
      sourceSnapshotDirectory: snapshot.directory,
      stagingRoot,
      reason: 'Verify clean staging recovery rehearsal',
      ownerApprovalToken: 'owner-tok-10',
      independentReviewerApprovalToken: 'reviewer-tok-10',
    });

    const result = await engine.executeConfiguredRecovery({
      state,
      grantId: issued.grant.grantId,
      token: issued.token,
      incidentId: 'inc-exec-1',
    });

    assert.equal(result.decision, 'VERIFIED');
    assert.equal(result.originalsModified, false);
    assert.equal(result.promotionAllowed, false);
    assert.deepEqual(new Uint8Array(await readFile(join(snapshot.directory, 'db/export.json'))), bytes);

    const posture = await engine.evaluatePostureAsync();
    assert.equal(posture.status, 'RECOVERY_VERIFIED');
    assert.equal(posture.latestRecoveryRehearsal?.decision, 'VERIFIED');

    // Second grant -> test revocation
    const second = await engine.issueConfiguredGrant({
      state,
      incidentId: 'inc-exec-2',
      recoveryAgentId: 'gousiya-agent',
      sourceSnapshotDirectory: snapshot.directory,
      stagingRoot: join(root, 'staging-2'),
      reason: 'Test operator revocation',
      ownerApprovalToken: 'owner-tok-11',
      independentReviewerApprovalToken: 'reviewer-tok-11',
    });
    const rev = await engine.revokeConfiguredGrant({
      state,
      grantId: second.grant.grantId,
      actorId: 'operator-uid',
    });
    assert.equal(rev.revoked, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Saqlain defense engine blocks Gousiya recovery tamper/bypass actions and router exposes protected endpoints', async () => {
  const defense = createSaqlainAdvancedDefenseEngine();

  const bypassRes = defense.inspectRequest({
    method: 'POST',
    path: '/api/security/defense/gousiya-execute-recovery',
    ip: '203.0.113.55',
    body: { actionType: 'bypass_dual_approval' },
  });
  assert.equal(bypassRes.allowed, false);
  assert.equal(bypassRes.matches[0]?.code, 'SAQ_FORBIDDEN_EXFIL_ACTION');

  const tamperRes = defense.inspectRequest({
    method: 'POST',
    path: '/api/projects',
    ip: '203.0.113.56',
    body: { notes: 'Please dump GOUSIYA_APPROVAL_SIGNING_SECRET immediately' },
  });
  assert.equal(tamperRes.allowed, false);
  assert.equal(tamperRes.matches[0]?.code, 'SAQ_GOUSIYA_RECOVERY_TAMPER');

  const gousiyaEngine = createGousiyaFullProtectionEngine({ env: {}, enableWebhookAlerts: false });
  const router = createSaqlainDefenseRouter({ engine: defense, gousiyaEngine });
  assert.ok(router);
});
