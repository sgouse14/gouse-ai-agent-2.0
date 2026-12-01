import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createSecureBackupFullEngine } from './secureBackupFullEngine.ts';
import { createSaqlainAdvancedDefenseEngine } from './saqlainAdvancedDefense.ts';

test('reports ARMED_STANDBY when backup roots are not configured and preserves strict invariants', async () => {
  const engine = createSecureBackupFullEngine({ env: {} });
  const posture = await engine.evaluatePostureAsync();

  assert.equal(posture.status, 'ARMED_STANDBY');
  assert.equal(posture.mode, 'autonomous-backend-only');
  assert.equal(posture.configuration.configured, false);
  assert.equal(posture.safetyInvariants.originalsRemainUntouched, true);
  assert.equal(posture.safetyInvariants.originalsModified, false);
  assert.equal(posture.safetyInvariants.allowDelete, false);
  assert.equal(posture.safetyInvariants.allowOverwrite, false);
  assert.equal(posture.safetyInvariants.overwriteVerifiedBackups, false);
});

test('detects overlapping source and storage directories and escalates into LOCKDOWN', async () => {
  const root = await mkdtemp(join(tmpdir(), 'saqlain-backup-overlap-'));
  try {
    const sourceDir = join(root, 'source');
    const overlappingStorage = join(sourceDir, 'nested-backups');
    await mkdir(overlappingStorage, { recursive: true });

    const engine = createSecureBackupFullEngine({
      env: {
        SAQLAIN_BACKUP_STORAGE_ROOT: overlappingStorage,
        SAQLAIN_AUDIT_FILE: join(root, 'audit.jsonl'),
        SAQLAIN_BACKUP_APPROVED_ROOTS_JSON: JSON.stringify({ 'gouse-ai': sourceDir }),
      },
    });
    const posture = await engine.evaluatePostureAsync();
    assert.equal(posture.status, 'LOCKDOWN');
    assert.equal(posture.disjointPathsVerified, false);
    assert.ok(posture.pathFindings.some((f) => /overlaps/i.test(f)));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('executes full verified multi-agent backup cycle, records append-only ledger, and detects vault corruption or symlinks', async () => {
  const root = await mkdtemp(join(tmpdir(), 'saqlain-backup-full-'));
  try {
    const gouseSource = join(root, 'sources', 'gouse-ai');
    const filesSource = join(root, 'sources', 'protected-files');
    const storageRoot = join(root, 'backups');
    const auditFilePath = join(root, 'audit', 'backup-events.jsonl');

    await mkdir(gouseSource, { recursive: true });
    await mkdir(filesSource, { recursive: true });
    await writeFile(join(gouseSource, 'app-config.json'), '{"version":4}', 'utf8');
    await writeFile(join(filesSource, 'rules.txt'), 'immutable-protected-rule', 'utf8');

    let tamperAlerted = '';
    const engine = createSecureBackupFullEngine({
      env: {
        SAQLAIN_BACKUP_STORAGE_ROOT: storageRoot,
        SAQLAIN_AUDIT_FILE: auditFilePath,
        SAQLAIN_BACKUP_APPROVED_ROOTS_JSON: JSON.stringify({
          'gouse-ai': gouseSource,
          'protected-files': filesSource,
        }),
      },
      onTamperDetected: (reason) => {
        tamperAlerted = reason;
      },
    });

    const summary = await engine.runVerifiedBackupCycle({
      config: {
        storageRoot,
        approvedRoots: {
          'gouse-ai': gouseSource,
          'protected-files': filesSource,
        },
        sourceByAgentId: {
          'saq-backup-gouse': 'gouse-ai',
          'saq-backup-files': 'protected-files',
        },
      },
      auditFilePath,
      projectId: 'gouse-ai',
    });

    assert.equal(summary.status, 'VERIFIED');
    assert.equal(summary.verifiedSnapshotsCount, 2);
    assert.equal(summary.totalVerifiedFiles, 2);
    assert.equal(summary.originalsModified, false);
    assert.ok(summary.communicationEnvelopeId);
    assert.equal(await readFile(join(gouseSource, 'app-config.json'), 'utf8'), '{"version":4}');

    const cleanSweep = await engine.sweepStorageVaultIntegrity(storageRoot);
    assert.equal(cleanSweep.tamperDetected, false);
    assert.equal(cleanSweep.verifiedSnapshots, 2);
    assert.equal(cleanSweep.originalsModified, false);

    const activePosture = await engine.evaluatePostureAsync();
    assert.equal(activePosture.status, 'ACTIVE_VERIFIED');
    assert.equal(activePosture.ledgerCount, 2);

    // Corrupt a file inside one snapshot + inject a symlink entry -> sweep must fail closed and trigger LOCKDOWN
    const firstSnapId = summary.agentResults[0].snapshot!.snapshotId;
    await writeFile(join(storageRoot, firstSnapId, 'app-config.json'), '{"version":999}', 'utf8');
    await symlink(gouseSource, join(storageRoot, 'evil-symlink-snap'), 'dir');

    const badSweep = await engine.sweepStorageVaultIntegrity(storageRoot);
    assert.equal(badSweep.tamperDetected, true);
    assert.equal(badSweep.corruptedSnapshots.length, 2);
    assert.ok(tamperAlerted.length > 0);

    const lockedPosture = await engine.evaluatePostureAsync();
    assert.equal(lockedPosture.status, 'LOCKDOWN');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('Saqlain defense engine blocks backup overwrite or deletion actions', () => {
  const defense = createSaqlainAdvancedDefenseEngine();
  const res = defense.inspectRequest({
    method: 'POST',
    path: '/api/security/defense/backup-sweep',
    ip: '198.51.100.77',
    body: { actionType: 'overwrite_verified_backup' },
  });
  assert.equal(res.allowed, false);
  assert.equal(res.matches[0]?.code, 'SAQ_FORBIDDEN_EXFIL_ACTION');
});
