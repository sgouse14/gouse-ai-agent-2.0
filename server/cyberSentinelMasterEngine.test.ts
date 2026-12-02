import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createCyberSentinelMasterEngine,
  PROTECTED_FEATURE_SURFACES,
} from './cyberSentinelMasterEngine.ts';
import { empFullProtectionEngine } from './empFullProtectionEngine.ts';
import {
  createSaqlainAdvancedDefenseEngine,
  scrubOutboundPayload,
} from './saqlainAdvancedDefense.ts';
import { createApplicationApiAuthorizer } from './applicationSecurity.ts';
import type { FirebaseVerifiedIdentity } from './gousiyaFirebaseApprovalVerifier.ts';

test('Master Cyber Sentinel aggregates all engines, continuity seals, compliance & future-route shields', async () => {
  const master = createCyberSentinelMasterEngine();

  const p1 = await master.evaluateMasterPostureAsync();
  assert.equal(p1.mode, 'autonomous-backend-only');
  assert.equal(p1.threatLevel, 'ELEVATED');
  assert.equal(p1.compositeContinuitySeal.sequence, 1);
  assert.equal(p1.compositeContinuitySeal.previousSealHash, '0'.repeat(64));

  empFullProtectionEngine.updateOperatorSignals(
    {
      shieldingAssessed: true,
      surgeProtection: true,
      offlineBackups: true,
      recoveryRunbookTested: true,
      spareHardwareAvailable: true,
      alternateCommunicationAvailable: true,
      reportedObservations: [],
      reportedThreatIndicators: [],
    },
    'master-sentinel-test',
  );

  let p2;
  try {
    p2 = await master.evaluateMasterPostureAsync();
  } finally {
    empFullProtectionEngine.updateOperatorSignals(
      {
        shieldingAssessed: null,
        surgeProtection: null,
        offlineBackups: null,
        recoveryRunbookTested: null,
        spareHardwareAvailable: null,
        alternateCommunicationAvailable: null,
        reportedObservations: [],
        reportedThreatIndicators: [],
      },
      'master-sentinel-test-reset',
    );
  }

  assert.equal(p2.threatLevel, 'GREEN');
  assert.equal(p2.compositeContinuitySeal.sequence, 2);
  assert.equal(p2.compositeContinuitySeal.previousSealHash, p1.compositeContinuitySeal.currentSealHash);
  assert.notEqual(p2.compositeContinuitySeal.currentSealHash, p1.compositeContinuitySeal.currentSealHash);

  assert.equal(p1.subsystems.indiaCompliance.jurisdiction, 'IN');
  assert.equal(p1.subsystems.indiaCompliance.allowUnreviewedAutomaticProductionPolicyChange, false);
  assert.equal(p1.subsystems.layer21Emergency.authorizationIsSingleUse, true);
  assert.equal(p1.subsystems.layer21Emergency.mayAttackExternalSystems, false);

  assert.equal(p1.safetyInvariants.originalsModified, false);
  assert.equal(p1.safetyInvariants.promotionAllowed, false);
  assert.equal(p1.safetyInvariants.productionPromotionAllowed, false);
  assert.equal(p1.safetyInvariants.allowDelete, false);
  assert.equal(p1.safetyInvariants.allowOverwrite, false);
  assert.equal(p1.safetyInvariants.retaliationPermitted, false);
  assert.equal(p1.safetyInvariants.futureRoutesAutoProtected, true);

  assert.ok(PROTECTED_FEATURE_SURFACES.some((s) => s.routePatterns.includes('/api/*')));
  assert.ok(PROTECTED_FEATURE_SURFACES.some((s) => s.routePatterns.includes('/api/architecture/site-audit-agent')));
  assert.ok(PROTECTED_FEATURE_SURFACES.some((s) => s.routePatterns.includes('/api/agent/super-run')));
});

test('Saqlain Advanced Defense blocks active PDF exploits, MIME magic mismatches, and oversized binary bombs', () => {
  const engine = createSaqlainAdvancedDefenseEngine({ strikeLimit: 20 });

  // Active JavaScript inside PDF upload must be quarantined
  const maliciousPdf = Buffer.from('%PDF-1.7\n1 0 obj\n<< /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>\nendobj').toString('base64');
  const pdfAttack = engine.inspectRequest({
    method: 'POST',
    path: '/api/materials/parse-pdf-specs',
    ip: '198.51.100.31',
    body: {
      fileName: 'boq-specs.pdf',
      mimeType: 'application/pdf',
      pdfBase64: maliciousPdf,
    },
  });
  assert.equal(pdfAttack.allowed, false);
  assert.equal(pdfAttack.matches[0]?.code, 'SAQ_MALWARE_PDF_ACTIVE_CONTENT');

  // Clean benign PDF passes magic-byte & exploit inspection
  const cleanPdf = Buffer.from('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj').toString('base64');
  const cleanCheck = engine.inspectRequest({
    method: 'POST',
    path: '/api/materials/parse-pdf-specs',
    ip: '198.51.100.32',
    body: {
      fileName: 'is456-concrete-code.pdf',
      mimeType: 'application/pdf',
      pdfBase64: cleanPdf,
    },
  });
  assert.equal(cleanCheck.allowed, true);

  // Spoofed PNG with ASCII text payload fails magic-byte verification
  const spoofedPng = Buffer.from('NOT_A_REAL_PNG_FILE_CONTENT').toString('base64');
  const spoofCheck = engine.inspectRequest({
    method: 'POST',
    path: '/api/architecture/analyze-image',
    ip: '198.51.100.33',
    body: {
      filename: 'facade.png',
      mimeType: 'image/png',
      image: `data:image/png;base64,${spoofedPng}`,
    },
  });
  assert.equal(spoofCheck.allowed, false);
  assert.equal(spoofCheck.matches[0]?.code, 'SAQ_MIME_MAGIC_MISMATCH');

  // Oversized base64 bomb (> 28M encoded chars) is rejected immediately
  const bombRes = engine.inspectRequest({
    method: 'POST',
    path: '/api/architecture/analyze-image',
    ip: '198.51.100.34',
    body: {
      mimeType: 'image/jpeg',
      image: 'A'.repeat(28_000_005),
    },
  });
  assert.equal(bombRes.allowed, false);
  assert.equal(bombRes.matches[0]?.code, 'SAQ_PAYLOAD_SIZE_BOMB');
});

test('Future feature URL fields block private-network SSRF and outbound DLP scrubs Bearer and operator secrets', () => {
  const engine = createSaqlainAdvancedDefenseEngine({ strikeLimit: 20 });

  const privateWebhook = engine.inspectRequest({
    method: 'POST',
    path: '/api/future/site-webhook-sync',
    ip: '198.51.100.40',
    body: {
      webhookUrl: 'http://127.0.0.1:8080/internal-admin',
    },
  });
  assert.equal(privateWebhook.allowed, false);
  assert.equal(privateWebhook.matches[0]?.code, 'SAQ_SSRF_PRIVATE_NETWORK');

  const lanTarget = engine.inspectRequest({
    method: 'POST',
    path: '/api/future/bim-connector',
    ip: '198.51.100.40',
    body: {
      callbackUrl: 'https://192.168.1.15/secrets',
    },
  });
  assert.equal(lanTarget.allowed, false);
  assert.equal(lanTarget.matches[0]?.code, 'SAQ_SSRF_PRIVATE_NETWORK');

  const safeWebhook = engine.inspectRequest({
    method: 'POST',
    path: '/api/future/bim-connector',
    ip: '198.51.100.41',
    body: {
      callbackUrl: 'https://api.example.com/webhooks/project-updates',
    },
  });
  assert.equal(safeWebhook.allowed, true);

  const scrubbed = scrubOutboundPayload({
    note: 'Debug header Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.payload1234567890 and x-saqlain-operator-secret=super-secret-value-99',
  });
  assert.equal(scrubbed.redactions, 2);
  assert.ok(!scrubbed.sanitized.note.includes('eyJhbGci'));
  assert.ok(!scrubbed.sanitized.note.includes('super-secret-value-99'));

  const posture = engine.getPosture();
  assert.equal(posture.complianceAndEmergencyReadiness.futureRoutesAutoProtected, true);
  assert.equal(posture.complianceAndEmergencyReadiness.indiaCompliance.jurisdiction, 'IN');
  assert.equal(posture.complianceAndEmergencyReadiness.layer21Emergency.mayAttackExternalSystems, false);
});

test('Application security middleware enforces project scoping and provider limits on new AI routes', async () => {
  const nowMs = Date.parse('2026-12-01T12:00:00.000Z');
  const identity: FirebaseVerifiedIdentity = {
    uid: 'architect-uid-1',
    authTime: Math.floor(nowMs / 1000) - 60,
    tokenIssuedAt: Math.floor(nowMs / 1000) - 60,
    tokenExpiresAt: Math.floor(nowMs / 1000) + 3600,
  };
  const auth = createApplicationApiAuthorizer({
    now: () => nowMs,
    getProjectMembershipsJson: () => '{"architect-uid-1":["proj-alpha"]}',
    authenticateToken: async () => identity,
  });

  // Super Agent run requires project ID when project-scoped
  const missingProject = await auth({
    method: 'POST',
    path: '/api/agent/super-run',
    authorization: 'Bearer valid-firebase-token-with-enough-length',
    ipAddress: '203.0.113.80',
  });
  assert.equal(missingProject.status, 400);

  // Site Audit Agent approves valid project member
  const validAuditAgent = await auth({
    method: 'POST',
    path: '/api/architecture/site-audit-agent',
    authorization: 'Bearer valid-firebase-token-with-enough-length',
    projectIdHeader: 'proj-alpha',
    ipAddress: '203.0.113.80',
  });
  assert.equal(validAuditAgent.allowed, true);
  assert.equal(validAuditAgent.projectId, 'proj-alpha');

  // Media Studio AI post route enforces per-user provider ceiling (20/min)
  let lastMediaRes;
  for (let i = 0; i < 21; i++) {
    lastMediaRes = await auth({
      method: 'POST',
      path: '/api/media/generate-post',
      authorization: 'Bearer valid-firebase-token-with-enough-length',
      ipAddress: '203.0.113.81',
    });
  }
  assert.equal(lastMediaRes?.status, 429);
});
