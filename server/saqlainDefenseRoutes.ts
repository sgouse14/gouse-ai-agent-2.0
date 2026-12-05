import express, { type RequestHandler } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { saqlainDefenseEngine } from './saqlainAdvancedDefense.ts';
import { empFullProtectionEngine } from './empFullProtectionEngine.ts';
import { gousiyaFullProtectionEngine } from './gousiyaFullProtectionEngine.ts';
import { communicationFullProtectionEngine } from './communicationFullProtectionEngine.ts';
import { secureBackupFullEngine } from './secureBackupFullEngine.ts';
import { recoveryFullProtectionEngine } from './recoveryFullProtectionEngine.ts';
import { cyberSentinelMasterEngine } from './cyberSentinelMasterEngine.ts';
import {
  createFirebaseIdentityTokenAuthenticator,
  createFirebaseRestTokenActivityChecker,
} from './gousiyaFirebaseApprovalVerifier.ts';
import {
  runDualCyberQuantumSweep,
  runGousiyaPlanCyberAudit,
  type QuantumProbePreset,
} from './quantumCyberEngine.ts';
import {
  zeroTrustAirGappedCore,
  type ZeroTrustCapabilityScope,
} from './airGappedZeroTrustCore.ts';

const ALLOWED_QUANTUM_PRESETS = new Set<QuantumProbePreset>([
  'none',
  'sqli',
  'xss',
  'ssrf',
  'prompt_injection',
  'path_traversal',
  'pdf_exploit',
  'clean_sample',
]);

function isOperatorSecretAuthorized(headerValue: string | undefined): boolean {
  const configured = process.env.SAQLAIN_OPERATOR_SECRET?.trim() || process.env.SAQLAIN_ADMIN_TOKEN?.trim();
  if (!configured || !headerValue?.trim()) return false;
  const expected = Buffer.from(configured, 'utf8');
  const provided = Buffer.from(headerValue.trim(), 'utf8');
  if (expected.length !== provided.length) return false;
  return timingSafeEqual(expected, provided);
}

function validateAllowedVaultPath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed.includes('\0') || trimmed.length > 1024) {
    throw new Error('A valid filesystem path is required.');
  }
  const resolved = resolve(trimmed);
  const rawRoots = process.env.GOUSIYA_ALLOWED_VAULT_ROOTS_JSON?.trim();
  if (rawRoots) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawRoots);
    } catch {
      throw new Error('GOUSIYA_ALLOWED_VAULT_ROOTS_JSON is malformed; failing closed.');
    }
    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new Error('No approved vault roots are configured.');
    }
    const allowed = parsed.some((root) => {
      if (typeof root !== 'string' || !root.trim()) return false;
      const base = resolve(root);
      const rel = relative(base, resolved);
      return rel === '' || (rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel));
    });
    if (!allowed) {
      throw new Error('Requested path falls outside configured GOUSIYA_ALLOWED_VAULT_ROOTS_JSON.');
    }
  }
  return resolved;
}

export function createSaqlainDefenseRouter(options: {
  engine?: typeof saqlainDefenseEngine;
  empEngine?: typeof empFullProtectionEngine;
  gousiyaEngine?: typeof gousiyaFullProtectionEngine;
  communicationEngine?: typeof communicationFullProtectionEngine;
  backupEngine?: typeof secureBackupFullEngine;
  recoveryEngine?: typeof recoveryFullProtectionEngine;
  firebaseGuard?: RequestHandler;
} = {}) {
  const router = express.Router();
  const engine = options.engine ?? saqlainDefenseEngine;
  const empEngine = options.empEngine ?? empFullProtectionEngine;
  const gousiyaEngine = options.gousiyaEngine ?? gousiyaFullProtectionEngine;
  const communicationEngine = options.communicationEngine ?? communicationFullProtectionEngine;
  const backupEngine = options.backupEngine ?? secureBackupFullEngine;
  const recoveryEngine = options.recoveryEngine ?? recoveryFullProtectionEngine;
  const customGuard = options.firebaseGuard;

  let cachedFirebaseAuthenticator: ((token: string) => Promise<{ uid: string }>) | null = null;
  function getStrictFirebaseAuthenticator(): (token: string) => Promise<{ uid: string }> {
    if (cachedFirebaseAuthenticator) return cachedFirebaseAuthenticator;
    const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
    const apiKey = process.env.FIREBASE_WEB_API_KEY?.trim();
    if (!projectId || !apiKey) {
      throw new Error('Firebase operator identity verification is not configured.');
    }
    cachedFirebaseAuthenticator = createFirebaseIdentityTokenAuthenticator({
      projectId,
      verifyFirebaseTokenIsActive: createFirebaseRestTokenActivityChecker({ apiKey }),
      maxAuthAgeSeconds: 7 * 24 * 60 * 60,
    });
    return cachedFirebaseAuthenticator;
  }

  const authorizeOperator: RequestHandler = async (req, res, next) => {
    if (isOperatorSecretAuthorized(req.header('x-saqlain-operator-secret'))) {
      next();
      return;
    }
    if (customGuard) {
      customGuard(req, res, next);
      return;
    }
    const authHeader = req.header('authorization') || '';
    const match = /^Bearer ([^\s]+)$/i.exec(authHeader.trim());
    if (!match || match[1].length < 20 || match[1].length > 16_384) {
      res.status(401).json({ error: 'Zero-Trust Refusal: Valid operator secret or Firebase bearer token required.' });
      return;
    }
    let authenticate: (token: string) => Promise<{ uid: string }>;
    try {
      authenticate = getStrictFirebaseAuthenticator();
    } catch {
      res.status(503).json({ error: 'Operator identity verification is not configured on the server.' });
      return;
    }
    try {
      const identity = await authenticate(match[1]);
      req.saqlainIdentity = identity as any;
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired operator bearer token.' });
    }
  };

  router.get('/posture', authorizeOperator, (_req, res) => {
    res.json(engine.getPosture());
  });

  router.get('/master-posture', authorizeOperator, async (_req, res) => {
    const masterPosture = await cyberSentinelMasterEngine.evaluateMasterPostureAsync();
    const wafPosture = engine.getPosture();
    res.json({
      ...masterPosture,
      wafMetrics: wafPosture.metrics,
      quarantinedIpsCount: wafPosture.quarantinedIps.length,
    });
  });

  router.get('/protected-surfaces', authorizeOperator, (_req, res) => {
    res.json({
      surfaces: cyberSentinelMasterEngine.getProtectedSurfaces(),
      futureRoutesAutoProtected: true,
      checkedAt: new Date().toISOString(),
    });
  });

  router.post('/scan-payload', authorizeOperator, (req, res) => {
    const result = engine.inspectRequest({
      method: 'POST',
      path: '/api/security/defense/scan-payload',
      ip: req.ip || req.socket?.remoteAddress,
      body: req.body,
      headers: {
        'x-saqlain-exfil-test': req.header('x-saqlain-exfil-test'),
      },
    });
    res.status(result.allowed ? 200 : result.status).json({
      allowed: result.allowed,
      matches: result.matches,
      checkedAt: new Date().toISOString(),
    });
  });

  router.post('/release-quarantine', authorizeOperator, (req, res) => {
    const ip = typeof req.body?.ip === 'string' ? req.body.ip.trim() : '';
    if (!ip || ip.length > 64) {
      res.status(400).json({ error: 'A valid IP string is required.' });
      return;
    }
    const released = engine.releaseQuarantine(ip);
    res.json({ ip, released, checkedAt: new Date().toISOString() });
  });

  router.get('/emp-posture', authorizeOperator, async (_req, res) => {
    const posture = await empEngine.evaluatePostureAsync();
    res.json(posture);
  });

  router.post('/emp-assess', authorizeOperator, (req, res) => {
    try {
      const actorId = req.saqlainIdentity?.uid || 'operator';
      const posture = empEngine.updateOperatorSignals(req.body?.signals, actorId);
      res.json(posture);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Invalid EMP readiness assessment signals.' });
    }
  });

  router.post('/emp-telemetry-correlate', authorizeOperator, (req, res) => {
    try {
      const actorId = req.saqlainIdentity?.uid || 'operator';
      const allowlist = Array.isArray(req.body?.allowedSourceIds) ? req.body.allowedSourceIds : [];
      const assessment = empEngine.correlateTelemetrySnapshot(req.body?.snapshot, allowlist, actorId);
      res.json(assessment);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Invalid EMP telemetry correlation input.' });
    }
  });

  router.post('/emp-reset-watch', authorizeOperator, (_req, res) => {
    res.json(empEngine.clearWatchAndIncidents());
  });

  // ── Gousiya Emergency Recovery Full Power Protection Endpoints ─────────────

  router.get('/gousiya-posture', authorizeOperator, async (_req, res) => {
    const posture = await gousiyaEngine.evaluatePostureAsync();
    engine.setCachedGousiyaStatus(posture.status, posture.checkedAt);
    res.json(posture);
  });

  router.post('/gousiya-verify-vault', authorizeOperator, async (req, res) => {
    try {
      const rawDir = typeof req.body?.snapshotDirectory === 'string' ? req.body.snapshotDirectory : '';
      const safeDir = validateAllowedVaultPath(rawDir);
      const report = await gousiyaEngine.verifySnapshotVaultIntegrity(safeDir);
      res.status(report.verified ? 200 : 422).json(report);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Invalid snapshot directory for vault verification.' });
    }
  });

  router.post('/gousiya-issue-grant', authorizeOperator, async (req, res) => {
    try {
      const incidentId = typeof req.body?.incidentId === 'string' ? req.body.incidentId.trim() : '';
      const recoveryAgentId = typeof req.body?.recoveryAgentId === 'string' ? req.body.recoveryAgentId.trim() : '';
      const sourceRaw = typeof req.body?.sourceSnapshotDirectory === 'string' ? req.body.sourceSnapshotDirectory : '';
      const stagingRaw = typeof req.body?.stagingRoot === 'string' ? req.body.stagingRoot : '';
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
      const ownerApprovalToken = typeof req.body?.ownerApprovalToken === 'string' ? req.body.ownerApprovalToken : '';
      const independentReviewerApprovalToken =
        typeof req.body?.independentReviewerApprovalToken === 'string'
          ? req.body.independentReviewerApprovalToken
          : '';
      const ttlMs = typeof req.body?.ttlMs === 'number' ? req.body.ttlMs : undefined;

      if (!incidentId || !recoveryAgentId || !sourceRaw || !stagingRaw || !reason) {
        res.status(400).json({ error: 'incidentId, recoveryAgentId, sourceSnapshotDirectory, stagingRoot, and reason are required.' });
        return;
      }

      const sourceSnapshotDirectory = validateAllowedVaultPath(sourceRaw);
      const stagingRoot = validateAllowedVaultPath(stagingRaw);

      const issued = await gousiyaEngine.issueConfiguredGrant({
        incidentId,
        recoveryAgentId,
        sourceSnapshotDirectory,
        stagingRoot,
        reason,
        ownerApprovalToken,
        independentReviewerApprovalToken,
        ttlMs,
      });
      res.status(201).json(issued);
    } catch (err: any) {
      const msg = err?.message || 'Unable to issue emergency recovery grant.';
      if (msg.includes('Required emergency-recovery configuration is missing')) {
        res.status(503).json({ error: msg });
        return;
      }
      if (msg.includes('LOCKDOWN')) {
        res.status(423).json({ error: msg });
        return;
      }
      res.status(403).json({ error: msg });
    }
  });

  router.post('/gousiya-execute-recovery', authorizeOperator, async (req, res) => {
    try {
      const grantId = typeof req.body?.grantId === 'string' ? req.body.grantId.trim() : '';
      const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
      const incidentId = typeof req.body?.incidentId === 'string' ? req.body.incidentId.trim() : '';
      if (!grantId || !token || !incidentId) {
        res.status(400).json({ error: 'grantId, token, and incidentId are required.' });
        return;
      }
      const result = await gousiyaEngine.executeConfiguredRecovery({ grantId, token, incidentId });
      res.status(result.decision === 'VERIFIED' ? 200 : 422).json(result);
    } catch (err: any) {
      const msg = err?.message || 'Emergency recovery execution refused.';
      if (msg.includes('Required emergency-recovery configuration is missing')) {
        res.status(503).json({ error: msg });
        return;
      }
      if (msg.includes('LOCKDOWN')) {
        res.status(423).json({ error: msg });
        return;
      }
      res.status(403).json({ error: msg });
    }
  });

  router.post('/gousiya-revoke-grant', authorizeOperator, async (req, res) => {
    try {
      const grantId = typeof req.body?.grantId === 'string' ? req.body.grantId.trim() : '';
      if (!grantId) {
        res.status(400).json({ error: 'grantId is required.' });
        return;
      }
      const actorId = req.saqlainIdentity?.uid || 'operator';
      const result = await gousiyaEngine.revokeConfiguredGrant({ grantId, actorId });
      res.json(result);
    } catch (err: any) {
      const msg = err?.message || 'Unable to revoke emergency grant.';
      if (msg.includes('Required emergency-recovery configuration is missing')) {
        res.status(503).json({ error: msg });
        return;
      }
      res.status(400).json({ error: msg });
    }
  });

  router.post('/gousiya-clear-hold', authorizeOperator, async (req, res) => {
    const actorId = req.saqlainIdentity?.uid || 'operator';
    gousiyaEngine.clearProtectiveHold(actorId);
    const posture = await gousiyaEngine.evaluatePostureAsync();
    engine.setCachedGousiyaStatus(posture.status, posture.checkedAt);
    res.json(posture);
  });

  // ── Full Advanced Communication Agent Endpoints ───────────────────────────

  router.get('/communication-posture', authorizeOperator, (_req, res) => {
    res.json(communicationEngine.evaluatePosture());
  });

  router.post('/communication-prepare-report', authorizeOperator, (req, res) => {
    const projectId = typeof req.body?.projectId === 'string' ? req.body.projectId.trim() : '';
    const cycleId = typeof req.body?.cycleId === 'string' ? req.body.cycleId.trim() : '';
    const priorResults = Array.isArray(req.body?.priorResults) ? req.body.priorResults : [];

    const result = communicationEngine.prepareSignedInternalReport({
      actorId: 'saq-communication-agent',
      actorAuthenticated: true,
      projectId,
      cycleId,
      priorResults,
    });
    res.status(result.outcome.status === 'VERIFIED' ? 200 : 400).json(result);
  });

  router.post('/communication-advance-stage', authorizeOperator, (req, res) => {
    try {
      const envelopeId = typeof req.body?.envelopeId === 'string' ? req.body.envelopeId.trim() : '';
      const nextStage = req.body?.nextStage;
      const reviewerActorId = req.saqlainIdentity?.uid || 'operator';
      const updated = communicationEngine.advanceHandoffStage({
        envelopeId,
        nextStage,
        reviewerActorId,
      });
      res.json(updated);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to advance handoff stage.' });
    }
  });

  router.post('/communication-approve-recipient', authorizeOperator, (req, res) => {
    try {
      const recipientId = typeof req.body?.recipientAgentId === 'string' ? req.body.recipientAgentId.trim() : '';
      const added = communicationEngine.addApprovedRecipient(recipientId);
      res.json({ recipientAgentId: recipientId, added, posture: communicationEngine.evaluatePosture() });
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Invalid recipientAgentId.' });
    }
  });

  // ── Full Advanced Secure Backup Agent Endpoints ───────────────────────────

  router.get('/backup-posture', authorizeOperator, async (_req, res) => {
    const posture = await backupEngine.evaluatePostureAsync();
    engine.setCachedBackupStatus(posture.status, posture.checkedAt, posture.cycleAgeMinutes);
    res.json(posture);
  });

  router.post('/backup-sweep', authorizeOperator, async (req, res) => {
    try {
      const rawRoot = typeof req.body?.storageRoot === 'string' ? req.body.storageRoot : '';
      const safeRoot = rawRoot.trim() ? validateAllowedVaultPath(rawRoot) : undefined;
      const report = await backupEngine.sweepStorageVaultIntegrity(safeRoot);
      res.status(report.tamperDetected ? 422 : 200).json(report);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to execute secure backup vault sweep.' });
    }
  });

  router.post('/backup-clear-hold', authorizeOperator, async (req, res) => {
    const actorId = req.saqlainIdentity?.uid || 'operator';
    backupEngine.clearTamperHold(actorId);
    const posture = await backupEngine.evaluatePostureAsync();
    engine.setCachedBackupStatus(posture.status, posture.checkedAt, posture.cycleAgeMinutes);
    res.json(posture);
  });

  // ── Full Advanced Recovery Agent Endpoints ────────────────────────────────

  router.get('/recovery-posture', authorizeOperator, async (_req, res) => {
    const posture = await recoveryEngine.evaluatePostureAsync();
    engine.setCachedRecoveryStatus(posture.status, posture.checkedAt);
    res.json(posture);
  });

  router.post('/recovery-rehearse', authorizeOperator, async (req, res) => {
    try {
      const sourceRaw = typeof req.body?.sourceSnapshotDirectory === 'string' ? req.body.sourceSnapshotDirectory : '';
      const stagingRaw = typeof req.body?.stagingRoot === 'string' ? req.body.stagingRoot : '';
      const projectId = typeof req.body?.projectId === 'string' ? req.body.projectId.trim() : 'gouse-ai';
      const safeSource = validateAllowedVaultPath(sourceRaw);
      const safeStaging = stagingRaw.trim() ? validateAllowedVaultPath(stagingRaw) : undefined;

      const entry = await recoveryEngine.runProtectedRecoveryRehearsal({
        sourceSnapshotDirectory: safeSource,
        stagingRoot: safeStaging,
        recoveryAgentId: 'saq-recovery-primary',
        projectId,
      });
      const posture = await recoveryEngine.evaluatePostureAsync();
      engine.setCachedRecoveryStatus(posture.status, posture.checkedAt);
      res.status(entry.decision === 'VERIFIED' ? 200 : 422).json(entry);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to execute protected recovery rehearsal.' });
    }
  });

  router.post('/recovery-sweep-staging', authorizeOperator, async (req, res) => {
    try {
      const rawRoot = typeof req.body?.stagingRoot === 'string' ? req.body.stagingRoot : '';
      const safeRoot = rawRoot.trim() ? validateAllowedVaultPath(rawRoot) : undefined;
      const report = await recoveryEngine.sweepStagingVaultIntegrity(safeRoot);
      res.status(report.tamperDetected ? 422 : 200).json(report);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to sweep recovery staging vault.' });
    }
  });

  router.post('/recovery-clear-hold', authorizeOperator, async (req, res) => {
    const actorId = req.saqlainIdentity?.uid || 'operator';
    recoveryEngine.clearTamperHold(actorId);
    const posture = await recoveryEngine.evaluatePostureAsync();
    engine.setCachedRecoveryStatus(posture.status, posture.checkedAt);
    res.json(posture);
  });

  // ── Super-Fast Dual-Cyber Quantum Engine Operator Endpoints ─────────────

  router.get('/quantum-posture', authorizeOperator, async (_req, res) => {
    const report = await runDualCyberQuantumSweep({ probePreset: 'none', runStressBenchmark: false });
    res.json(report);
  });

  router.post('/quantum-scan', authorizeOperator, async (req, res) => {
    try {
      const rawPreset = typeof req.body?.probePreset === 'string' ? req.body.probePreset.trim() : 'none';
      const probePreset: QuantumProbePreset = ALLOWED_QUANTUM_PRESETS.has(rawPreset as QuantumProbePreset)
        ? (rawPreset as QuantumProbePreset)
        : 'none';
      const sandboxProbeHex =
        typeof req.body?.sandboxProbeHex === 'string' && /^[0-9a-fA-F]{2,8192}$/.test(req.body.sandboxProbeHex.trim())
          ? req.body.sandboxProbeHex.trim()
          : undefined;
      const runStressBenchmark = req.body?.runStressBenchmark === true;
      const report = await runDualCyberQuantumSweep({
        probePreset,
        sandboxProbeHex,
        runStressBenchmark,
      });
      res.json(report);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Quantum cyber sweep failed.' });
    }
  });

  router.get('/gousiya-plan-ledger', authorizeOperator, (_req, res) => {
    res.json(gousiyaEngine.getPlanProtectionLedger());
  });

  router.post('/gousiya-plan-seal', authorizeOperator, async (req, res) => {
    try {
      const planName = typeof req.body?.planName === 'string' ? req.body.planName.trim() : '';
      if (!planName) {
        res.status(400).json({ error: 'planName is required for Gousiya plan sealing.' });
        return;
      }
      const auditReport = await runGousiyaPlanCyberAudit({
        planId: typeof req.body?.planId === 'string' ? req.body.planId : `plan-${Date.now()}`,
        planName,
        projectType: typeof req.body?.projectType === 'string' ? req.body.projectType : undefined,
        location: typeof req.body?.location === 'string' ? req.body.location : undefined,
        floorsCount: typeof req.body?.floorsCount === 'number' ? req.body.floorsCount : undefined,
        totalBuiltUpAreaSqFt:
          typeof req.body?.totalBuiltUpAreaSqFt === 'number' ? req.body.totalBuiltUpAreaSqFt : undefined,
        milestoneCount: typeof req.body?.milestoneCount === 'number' ? req.body.milestoneCount : undefined,
        cadFileName: typeof req.body?.cadFileName === 'string' ? req.body.cadFileName : undefined,
        contingencyPercent:
          typeof req.body?.contingencyPercent === 'number' ? req.body.contingencyPercent : undefined,
        planNotes: typeof req.body?.planNotes === 'string' ? req.body.planNotes : undefined,
        expectedSha3Digest:
          typeof req.body?.expectedSha3Digest === 'string' ? req.body.expectedSha3Digest : undefined,
      });
      res.json(auditReport);
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Unable to seal plan with Gousiya Cyber.' });
    }
  });

  // ── Air-Gapped Zero-Trust, MPC Threshold Vault & Homomorphic Compute ──────

  router.get('/zero-trust-posture', authorizeOperator, (_req, res) => {
    res.json(zeroTrustAirGappedCore.evaluateZeroTrustPosture());
  });

  router.post('/zero-trust-verify', authorizeOperator, (req, res) => {
    const receipt = zeroTrustAirGappedCore.verifyEnvelope({
      actorId: typeof req.body?.actorId === 'string' ? req.body.actorId : '',
      capabilityScope: req.body?.capabilityScope as ZeroTrustCapabilityScope,
      nonce: typeof req.body?.nonce === 'string' ? req.body.nonce : '',
      timestampMs: typeof req.body?.timestampMs === 'number' ? req.body.timestampMs : 0,
      payload: req.body?.payload ?? null,
      quorumPartyIds: Array.isArray(req.body?.quorumPartyIds) ? req.body.quorumPartyIds : undefined,
    });
    res.status(receipt.verified ? 200 : 403).json(receipt);
  });

  router.post('/homomorphic-aggregate', authorizeOperator, (req, res) => {
    try {
      const actorId = typeof req.body?.actorId === 'string' ? req.body.actorId : 'operator-node';
      const nonce = typeof req.body?.nonce === 'string' ? req.body.nonce : '';
      const timestampMs = typeof req.body?.timestampMs === 'number' ? req.body.timestampMs : 0;
      const values = Array.isArray(req.body?.values) ? req.body.values : [];
      const scalarMultiplier =
        typeof req.body?.scalarMultiplier === 'number' ? req.body.scalarMultiplier : undefined;
      const quorumPartyIdsForDecrypt = Array.isArray(req.body?.quorumPartyIdsForDecrypt)
        ? req.body.quorumPartyIdsForDecrypt
        : undefined;

      const report = zeroTrustAirGappedCore.processHomomorphicBlindWorkflow({
        actorId,
        nonce,
        timestampMs,
        values,
        scalarMultiplier,
        quorumPartyIdsForDecrypt,
      });
      res.json(report);
    } catch (err: any) {
      res.status(403).json({ error: err?.message || 'Zero-Trust homomorphic computation refused.' });
    }
  });

  router.post('/mpc-rotate', authorizeOperator, (req, res) => {
    try {
      const actorId = typeof req.body?.actorId === 'string' ? req.body.actorId : 'operator-node';
      const nonce = typeof req.body?.nonce === 'string' ? req.body.nonce : '';
      const timestampMs = typeof req.body?.timestampMs === 'number' ? req.body.timestampMs : 0;
      const quorumPartyIds = Array.isArray(req.body?.quorumPartyIds) ? req.body.quorumPartyIds : [];

      const rotated = zeroTrustAirGappedCore.rotateMpcEpoch({
        actorId,
        nonce,
        timestampMs,
        quorumPartyIds,
      });
      res.json(rotated);
    } catch (err: any) {
      res.status(403).json({ error: err?.message || 'Zero-Trust MPC epoch rotation refused.' });
    }
  });

  return router;
}

export const saqlainDefenseRouter = createSaqlainDefenseRouter();
