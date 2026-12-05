import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getBackendEnginesStatusSnapshot,
  runDualCyberQuantumSweep,
  runGousiyaPlanCyberAudit,
} from './quantumCyberEngine.ts';
import { createGousiyaFullProtectionEngine } from './gousiyaFullProtectionEngine.ts';

test('Dual-Cyber Quantum Engine executes both Saqlain and Gouse tracks concurrently with SHA3-512 + BLAKE2b512 seals', async () => {
  const report = await runDualCyberQuantumSweep({ probePreset: 'none', runStressBenchmark: false });

  assert.equal(report.engineName, 'Alvi Group & Saqlain Super-Fast Dual Quantum Engine');
  assert.equal(report.quantumSafeAlgorithm, 'SHA3-512 + BLAKE2b512 Hybrid Continuity Matrix');
  assert.ok(report.totalDurationMs >= 0);
  assert.equal(report.unifiedQuantumSealHash.length, 128);
  assert.equal(report.saqlainTrack.quantumSealHash.length, 128);
  assert.equal(report.gouseTrack.quantumSealHash.length, 128);
  assert.equal(report.gouseTrack.verifiedCycleAgents, 5);
  assert.equal(report.gouseTrack.allIdentitiesValid, true);
  assert.equal(report.gouseTrack.planProtectionSummary.readinessStages.length, 5);

  assert.equal(report.safetyInvariants.originalsRemainUntouched, true);
  assert.equal(report.safetyInvariants.originalsModified, false);
  assert.equal(report.safetyInvariants.productionPromotionAllowed, false);
  assert.equal(report.safetyInvariants.allowDelete, false);
  assert.equal(report.safetyInvariants.allowOverwrite, false);
  assert.equal(report.safetyInvariants.retaliationPermitted, false);
  assert.equal(report.safetyInvariants.futureRoutesAutoProtected, true);
});

test('Sandboxed Quantum Payload Probe blocks SQLi, XSS, SSRF, Prompt Injection, Path Traversal & PDF exploits without blocking clean samples', async () => {
  const attackPresets = ['sqli', 'xss', 'ssrf', 'prompt_injection', 'path_traversal', 'pdf_exploit'] as const;

  for (const preset of attackPresets) {
    const res = await runDualCyberQuantumSweep({ probePreset: preset });
    assert.ok(res.sandboxProbe, `Expected sandboxProbe for ${preset}`);
    assert.equal(res.sandboxProbe.decision, 'BLOCKED', `Expected ${preset} to be blocked`);
    assert.equal(res.sandboxProbe.gouseCycleIsolation, 'VERIFIED_HELD');
    assert.ok(res.sandboxProbe.matches.length > 0, `Expected detection matches for ${preset}`);
    assert.equal(res.sandboxProbe.probeSha3Digest.length, 128);
  }

  const clean = await runDualCyberQuantumSweep({ probePreset: 'clean_sample' });
  assert.ok(clean.sandboxProbe);
  assert.equal(clean.sandboxProbe.decision, 'CLEAN');
  assert.equal(clean.sandboxProbe.gouseCycleIsolation, 'VERIFIED_CLEAR');
  assert.equal(clean.sandboxProbe.matches.length, 0);

  // Hex-encoded custom probe inspection
  const customHex = Buffer.from('http://127.0.0.1:9000/internal-secrets', 'utf8').toString('hex');
  const customReport = await runDualCyberQuantumSweep({ sandboxProbeHex: customHex });
  assert.ok(customReport.sandboxProbe);
  assert.equal(customReport.sandboxProbe.decision, 'BLOCKED');
});

test('250-Vector Dual-Cyber Quantum Stress Benchmark completes with throughput telemetry', async () => {
  const benchReport = await runDualCyberQuantumSweep({ runStressBenchmark: true });
  assert.ok(benchReport.benchmark);
  assert.equal(benchReport.benchmark.executed, true);
  assert.equal(benchReport.benchmark.iterations, 250);
  assert.ok(benchReport.benchmark.threatsDeflected > 0);
  assert.ok(benchReport.benchmark.cleanPassed > 0);
  assert.equal(benchReport.benchmark.threatsDeflected + benchReport.benchmark.cleanPassed, 250);
  assert.ok(benchReport.benchmark.vectorsPerSecond > 0);
});

test('Gousiya Advanced Cyber seals architectural plans, detects plan digest drift, and enforces staging-only invariants', async () => {
  const engine = createGousiyaFullProtectionEngine({ env: {}, enableWebhookAlerts: false });

  const sealed = engine.sealAndAuditPlan({
    planId: 'plan-villa-01',
    planName: 'Villa G+1 Executive Residence',
    projectType: 'Residential Architecture',
    location: 'Bangalore, India',
    floorsCount: 2,
    totalBuiltUpAreaSqFt: 3200,
    milestoneCount: 6,
    cadFileName: 'Villa_G1_Executive_60x40.dwg',
    contingencyPercent: 10,
    planNotes: 'IS 456 structural compliance verified with 10% contingency reserve.',
  });

  assert.equal(sealed.decision, 'VERIFIED');
  assert.equal(sealed.planSha3Digest.length, 128);
  assert.equal(sealed.planBlake2Digest.length, 128);
  assert.equal(sealed.continuityChainHash.length, 64);
  assert.equal(sealed.contingencyStages.length, 5);
  assert.equal(sealed.rollbackIsolation.originalsModified, false);
  assert.equal(sealed.rollbackIsolation.productionPromotionAllowed, false);
  assert.equal(sealed.rollbackIsolation.stagingOnly, true);

  // Re-verify matching digest succeeds cleanly
  const matchingVerify = engine.sealAndAuditPlan(
    {
      planId: 'plan-villa-01',
      planName: 'Villa G+1 Executive Residence',
      projectType: 'Residential Architecture',
      location: 'Bangalore, India',
      floorsCount: 2,
      totalBuiltUpAreaSqFt: 3200,
      milestoneCount: 6,
      cadFileName: 'Villa_G1_Executive_60x40.dwg',
      contingencyPercent: 10,
      planNotes: 'IS 456 structural compliance verified with 10% contingency reserve.',
    },
    { expectedSha3Digest: sealed.planSha3Digest },
  );
  assert.equal(matchingVerify.decision, 'VERIFIED');
  assert.equal(matchingVerify.threatFlags.length, 0);

  // Albeit altered built-up area against old digest -> triggers HOLD + PLAN_DIGEST_DRIFT_DETECTED
  const alteredVerify = engine.sealAndAuditPlan(
    {
      planId: 'plan-villa-01',
      planName: 'Villa G+1 Executive Residence',
      projectType: 'Residential Architecture',
      location: 'Bangalore, India',
      floorsCount: 2,
      totalBuiltUpAreaSqFt: 4800,
      milestoneCount: 6,
      cadFileName: 'Villa_G1_Executive_60x40.dwg',
      contingencyPercent: 10,
      planNotes: 'IS 456 structural compliance verified with 10% contingency reserve.',
    },
    { expectedSha3Digest: sealed.planSha3Digest },
  );
  assert.equal(alteredVerify.decision, 'HOLD');
  assert.ok(alteredVerify.threatFlags.includes('PLAN_DIGEST_DRIFT_DETECTED'));

  const ledger = engine.getPlanProtectionLedger();
  assert.equal(ledger.sealedPlansCount, 3);
  assert.equal(ledger.heldPlansCount, 1);

  // Unified dual-cyber plan audit runs both Gousiya plan seal + Saqlain metadata inspection
  const unifiedPlanAudit = await runGousiyaPlanCyberAudit({
    planId: 'plan-commercial-02',
    planName: 'Sector-4 Commercial Office Plaza',
    floorsCount: 4,
    totalBuiltUpAreaSqFt: 12400,
    cadFileName: 'Sector4_Commercial_G3.dwg',
    contingencyPercent: 10,
  });
  assert.equal(unifiedPlanAudit.planSeal.decision, 'VERIFIED');
  assert.equal(unifiedPlanAudit.saqlainMetadataCheck.decision, 'CLEAN');
  assert.ok(unifiedPlanAudit.totalDurationMs >= 0);
});

test('getBackendEnginesStatusSnapshot reports sanitized backend status for Clarity and Cyber Quantum engines', () => {
  const snapshot = getBackendEnginesStatusSnapshot();
  assert.equal(snapshot.executionMode, 'autonomous-backend-only');
  assert.equal(snapshot.runtime.platform, 'nodejs');
  assert.ok(snapshot.runtime.uptimeSeconds >= 0);
  assert.equal(snapshot.clarityEngine.endpoint, '/api/search/clarity');
  assert.equal(snapshot.clarityEngine.model, 'gemini-4-hydrogen');
  assert.ok(snapshot.cyberQuantumEngine.endpoints.includes('/api/cyber/quantum-sweep'));
  assert.ok(snapshot.cyberQuantumEngine.endpoints.includes('/api/cyber/gousiya/plan-seal'));
  assert.equal(snapshot.cyberQuantumEngine.saqlainMode, 'autonomous-backend-only');
  assert.equal(snapshot.cyberQuantumEngine.safetyInvariants.originalsRemainUntouched, true);
  assert.equal(snapshot.cyberQuantumEngine.safetyInvariants.futureRoutesAutoProtected, true);
  const serialized = JSON.stringify(snapshot);
  assert.equal(serialized.includes('AIza'), false);
});
