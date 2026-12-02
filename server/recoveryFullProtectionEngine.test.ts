import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRecoveryFullProtectionEngine } from './recoveryFullProtectionEngine.ts';
import { createVerifiedLocalSnapshot } from './saqlainBackupStorage.ts';
import { createSaqlainAdvancedDefenseEngine } from './saqlainAdvancedDefense.ts';

test('reports ARMED_STANDBY when staging root is unset and enforces strict recovery invariants', async () => {
  const engine = createRecoveryFullProtectionEngine({ env: {}, enableWebhookAlerts: false });
  const posture = await engine.evaluatePostureAsync();

  assert.equal(posture.status, 'ARMED_STANDBY');
  assert.equal(posture.mode, 'autonomous-backend-only');
  assert.equal(posture.configuration.configured, false);
  assert.equal(posture.safetyInvariants.originalsRemainUntouched, true);
  assert.equal(posture.safetyInvariants.originalsModified, false);
  assert.equal(posture.safetyInvariants.promotionAllowed, false);
  assert.equal(posture.safetyInvariants.productionPromotionAllowed, false);
  assert.equal(posture.safetyInvariants.autoPromotionBlocked, true);
  assert.equal(posture.safetyInvariants.allowDelete, false);
  assert.equal(posture.safetyInvariants.allowOverwrite, false);
});

test('detects overlapping staging and backup storage paths into LOCKDOWN', async () => {
  const root = await mkdtemp(join(tmpdir(), 'saqlain-rec-overlap-'));
  try {
    const sharedDir = join(root, 'shared');
    await mkdir(sharedDir, { recursive: true });

    const engine = createRecoveryFullProtectionEngine({
      env: {
        SAQLAIN_BACKUP_STORAGE_ROOT: sharedDir,
        SAQLAIN_RECOVERY_STAGING_ROOT: join(sharedDir, 'staging'),
        SAQLAIN_AUDIT_FILE: join(root, 'audit.jsonl'),
      },
      enableWebhookAlerts: false,
    });

    const posture = await engine.evaluatePostureAsync();
    assert.equal(posture.status, 'LOCKDOWN');
    assert.equal(posture.configuration.disjointPathsVerified, false);
    assert.ok(posture.configuration.findings.some((f) => /overlaps/i.test(f)));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('runs full forensic recovery rehearsal with SHA-256 cross-parity verification, ledger, communication handoff, and staging sweep', async () => {
  const root = await mkdtemp(join(tmpdir(), 'saqlain-rec-full-'));
  try {
    const backupRoot = join(root, 'backups');
    const stagingRoot = join(root, 'recovery-staging');
    const auditFilePath = join(root, 'audit', 'events.jsonl');
    const bytes = new TextEncoder().encode('gouse-ai-protected-data-payload');
    const snapshot = await createVerifiedLocalSnapshot({
      storageRoot: backupRoot,
      snapshotId: 'snap-rec-01',
      source: 'gouse-ai',
      files: [{ relativePath: 'core/settings.json', bytes }],
    });

    let tamperMessage = '';
    const engine = createRecoveryFullProtectionEngine({
      env: {
        SAQLAIN_BACKUP_STORAGE_ROOT: backupRoot,
        SAQLAIN_RECOVERY_STAGING_ROOT: stagingRoot,
        SAQLAIN_AUDIT_FILE: auditFilePath,
      },
      enableWebhookAlerts: false,
      onTamperDetected: (reason) => {
        tamperMessage = reason;
      },
    });

    const entry = await engine.runProtectedRecoveryRehearsal({
      sourceSnapshotDirectory: snapshot.directory,
      stagingRoot,
      auditFilePath,
      projectId: 'gouse-ai',
    });

    assert.equal(entry.decision, 'VERIFIED');
    assert.equal(entry.verifiedFiles, 1);
    assert.equal(entry.crossParityVerified, true);
    assert.equal(entry.originalsModified, false);
    assert.equal(entry.promotionAllowed, false);
    assert.ok(entry.stagingSnapshotDirectory);
    assert.ok(entry.communicationEnvelopeId);
    assert.match(entry.sourceManifestSha256 || '', /^[a-f0-9]{64}$/);
    assert.match(entry.stagingManifestSha256 || '', /^[a-f0-9]{64}$/);
    assert.deepEqual(
      new Uint8Array(await readFile(join(snapshot.directory, 'core/settings.json'))),
      bytes,
    );

    const verifiedPosture = await engine.evaluatePostureAsync();
    assert.equal(verifiedPosture.status, 'REHEARSAL_VERIFIED');
    assert.equal(verifiedPosture.verifiedRehearsals, 1);
    assert.equal(verifiedPosture.continuitySeal.verified, true);

    const cleanSweep = await engine.sweepStagingVaultIntegrity(stagingRoot);
    assert.equal(cleanSweep.tamperDetected, false);
    assert.equal(cleanSweep.verifiedSnapshots, 1);
    assert.equal(cleanSweep.promotionAllowed, false);

    // Tamper staged copy + inject symlink -> sweep must escalate into LOCKDOWN
    await writeFile(join(entry.stagingSnapshotDirectory!, 'core/settings.json'), 'tampered-stage');
    await symlink(snapshot.directory, join(stagingRoot, 'evil-stage-symlink'), 'dir');

    const badSweep = await engine.sweepStagingVaultIntegrity(stagingRoot);
    assert.equal(badSweep.tamperDetected, true);
    assert.equal(badSweep.corruptedSnapshots.length, 2);
    assert.ok(tamperMessage.length > 0);

    const lockedPosture = await engine.evaluatePostureAsync();
    assert.equal(lockedPosture.status, 'LOCKDOWN');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('forensic verification holds tampered source snapshots before staging and triggers LOCKDOWN', async () => {
  const root = await mkdtemp(join(tmpdir(), 'saqlain-rec-forensic-'));
  try {
    const backupRoot = join(root, 'backups');
    const stagingRoot = join(root, 'staging');
    const auditFilePath = join(root, 'audit', 'events.jsonl');
    const snapshot = await createVerifiedLocalSnapshot({
      storageRoot: backupRoot,
      snapshotId: 'snap-corrupt',
      source: 'gouse-ai',
      files: [{ relativePath: 'doc/readme.txt', bytes: new TextEncoder().encode('clean') }],
    });

    await writeFile(join(snapshot.directory, 'doc/readme.txt'), 'corrupted-bytes');

    const engine = createRecoveryFullProtectionEngine({
      env: {
        SAQLAIN_BACKUP_STORAGE_ROOT: backupRoot,
        SAQLAIN_RECOVERY_STAGING_ROOT: stagingRoot,
        SAQLAIN_AUDIT_FILE: auditFilePath,
      },
      enableWebhookAlerts: false,
    });

    const entry = await engine.runProtectedRecoveryRehearsal({
      sourceSnapshotDirectory: snapshot.directory,
      stagingRoot,
      auditFilePath,
    });

    assert.equal(entry.decision, 'HOLD');
    assert.equal(entry.stagingSnapshotDirectory, null);
    assert.equal(entry.originalsModified, false);
    assert.equal(entry.promotionAllowed, false);
    assert.match(entry.reason, /checksum mismatch/i);

    const posture = await engine.evaluatePostureAsync();
    assert.equal(posture.status, 'LOCKDOWN');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Saqlain defense engine blocks auto-promotion and restore-overwrite actions', () => {
  const defense = createSaqlainAdvancedDefenseEngine();
  const res = defense.inspectRequest({
    method: 'POST',
    path: '/api/security/defense/recovery-rehearse',
    ip: '198.51.100.99',
    body: { actionType: 'auto_promote_recovery' },
  });
  assert.equal(res.allowed, false);
  assert.equal(res.matches[0]?.code, 'SAQ_FORBIDDEN_EXFIL_ACTION');
});
