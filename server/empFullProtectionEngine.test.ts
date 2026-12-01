import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmpFullProtectionEngine } from './empFullProtectionEngine.ts';

test('evaluates hardened EMP readiness posture as NORMAL with cryptographic continuity seal and strict safety invariants', () => {
  let clockMs = 1_700_000_000_000;
  let monoNs = 1_000_000_000n;

  const engine = createEmpFullProtectionEngine({
    now: () => new Date(clockMs),
    hrtimeNs: () => monoNs,
    enableWebhookAlerts: false,
    initialSignals: {
      shieldingAssessed: true,
      surgeProtection: true,
      offlineBackups: true,
      recoveryRunbookTested: true,
      spareHardwareAvailable: true,
      alternateCommunicationAvailable: true,
      reportedObservations: [],
      reportedThreatIndicators: [],
    },
  });

  clockMs += 1_000;
  monoNs += 1_000_000_000n;
  const posture1 = engine.evaluatePostureSync();
  assert.equal(posture1.status, 'NORMAL');
  assert.equal(posture1.readinessAssessment.status, 'READY');
  assert.equal(posture1.continuitySeal.sequence, 1);
  assert.equal(posture1.continuitySeal.verifiedBackupAvailable, true);
  assert.equal(posture1.safetyInvariants.automaticPhysicalActionsTaken, false);
  assert.equal(posture1.safetyInvariants.retaliationPermitted, false);
  assert.equal(posture1.safetyInvariants.externalSystemsMayBeTargeted, false);
  assert.equal(posture1.safetyInvariants.allowDelete, false);

  clockMs += 1_000;
  monoNs += 1_000_000_000n;
  const posture2 = engine.evaluatePostureSync();
  assert.equal(posture2.continuitySeal.sequence, 2);
  assert.notEqual(posture2.continuitySeal.currentSealHash, posture1.continuitySeal.currentSealHash);
});

test('detects large wall-clock drift / event-loop stalls and escalates to WATCH or HOLD without false physical claims', () => {
  let clockMs = 1_700_000_000_000;
  let monoNs = 1_000_000_000n;
  const escalations: string[] = [];

  const engine = createEmpFullProtectionEngine({
    now: () => new Date(clockMs),
    hrtimeNs: () => monoNs,
    enableWebhookAlerts: false,
    initialSignals: {
      shieldingAssessed: true,
      surgeProtection: true,
      offlineBackups: true,
      recoveryRunbookTested: true,
      spareHardwareAvailable: true,
      alternateCommunicationAvailable: true,
      reportedObservations: [],
    },
    onEscalation: (entry) => escalations.push(entry.status),
  });

  // Simulate sudden 12-second wall clock jump relative to monotonic clock across cycles
  for (let i = 0; i < 3; i++) {
    clockMs += 12_000;
    monoNs += 1_000_000_000n;
    engine.evaluatePostureSync();
  }

  const afterDrift = engine.evaluatePostureSync();
  assert.equal(afterDrift.runtimeDiagnostics.eventLoopStalls >= 3, true);
  assert.ok(afterDrift.status === 'WATCH' || afterDrift.status === 'HOLD');

  // Escalate via trusted telemetry correlation with explicit EMP alarm
  const telemetry = engine.correlateTelemetrySnapshot(
    {
      sourceId: 'ups-rack-01',
      observedAt: new Date(clockMs).toISOString(),
      sourceHealth: 'HEALTHY',
      explicitEmpAlarm: true,
      powerQualityAlarmCount: 4,
      unexpectedRestartCount: 1,
      networkInterfaceFlapCount: 0,
      clockDriftMs: 500,
      telemetryGapCount: 0,
    },
    ['ups-rack-01'],
    'operator-gouse',
  );
  assert.equal(telemetry.status, 'HOLD');
  assert.equal(telemetry.automaticPhysicalActionsTaken, false);

  const heldPosture = engine.evaluatePostureSync();
  assert.equal(heldPosture.status, 'HOLD');
  assert.equal(escalations.includes('HOLD'), true);

  // Operator clears resolved incident & watch state
  const cleared = engine.clearWatchAndIncidents();
  assert.equal(cleared.status, 'NORMAL');
  assert.equal(cleared.runtimeDiagnostics.eventLoopStalls, 0);
});

test('updates operator readiness signals and rejects untrusted telemetry sources fail-closed', () => {
  const fixedNow = new Date('2026-11-30T12:00:00.000Z');
  const engine = createEmpFullProtectionEngine({
    now: () => fixedNow,
    enableWebhookAlerts: false,
  });

  const degraded = engine.evaluatePostureSync();
  assert.equal(degraded.status, 'WATCH');
  assert.equal(degraded.readinessAssessment.status, 'DEGRADED');

  const alertPosture = engine.updateOperatorSignals({
    shieldingAssessed: true,
    surgeProtection: true,
    offlineBackups: true,
    recoveryRunbookTested: true,
    spareHardwareAvailable: true,
    alternateCommunicationAvailable: true,
    reportedObservations: ['unexpected_power_loss', 'communications_loss'],
    reportedThreatIndicators: ['suspected_targeted_emp_activity'],
  }, 'operator-saqlain');

  assert.equal(alertPosture.status, 'ALERT');
  assert.equal(alertPosture.readinessAssessment.incidentResponse.retaliationPermitted, false);
  assert.equal(alertPosture.readinessAssessment.incidentResponse.externalSystemsMayBeTargeted, false);

  const untrusted = engine.correlateTelemetrySnapshot(
    {
      sourceId: 'rogue-sensor',
      observedAt: fixedNow.toISOString(),
      sourceHealth: 'HEALTHY',
      explicitEmpAlarm: false,
      powerQualityAlarmCount: 0,
      unexpectedRestartCount: 0,
      networkInterfaceFlapCount: 0,
      clockDriftMs: 0,
      telemetryGapCount: 0,
    },
    ['approved-ups-01'],
  );
  assert.equal(untrusted.status, 'HOLD');
  assert.equal(untrusted.telemetry.freshness, 'UNTRUSTED_SOURCE');
});
