import { createHash, randomUUID } from 'node:crypto';
import { empFullProtectionEngine } from './empFullProtectionEngine.ts';
import { gousiyaFullProtectionEngine } from './gousiyaFullProtectionEngine.ts';
import { communicationFullProtectionEngine } from './communicationFullProtectionEngine.ts';
import { secureBackupFullEngine } from './secureBackupFullEngine.ts';
import { recoveryFullProtectionEngine } from './recoveryFullProtectionEngine.ts';
import { SAQLAIN_INDIA_COMPLIANCE_RULES } from './saqlainIndiaCompliance.ts';
import { LAYER_21_RULES } from './saqlainLayer21Emergency.ts';
import { SAQLAIN_MAX_DEFENSIVE_AUTHORITY } from './saqlainSecurityPolicy.ts';

export type MasterThreatLevel = 'GREEN' | 'ELEVATED' | 'HIGH' | 'CRITICAL_LOCKDOWN';

export interface ProtectedSurfaceCoverage {
  surfaceId: string;
  label: string;
  routePatterns: readonly string[];
  wafActive: true;
  malwareAndPdfGuardActive: true;
  ssrfFutureUrlGuardActive: true;
  outboundDlpActive: true;
}

export interface CyberSentinelMasterPosture {
  engine: 'Alvi Group & Saqlain Master Cyber Sentinel · Unified Advance Protector';
  mode: 'autonomous-backend-only';
  threatLevel: MasterThreatLevel;
  postureId: string;
  checkedAt: string;
  subsystems: {
    empStatus: string;
    gousiyaStatus: string;
    communicationStatus: string;
    secureBackupStatus: string;
    recoveryStatus: string;
    indiaCompliance: {
      jurisdiction: 'IN';
      requireAccessControls: true;
      maintainSecurityAuditRecords: true;
      requireHumanLegalReviewForRegulatoryChanges: true;
      allowUnreviewedAutomaticProductionPolicyChange: false;
    };
    layer21Emergency: {
      authorizationIsSingleUse: true;
      authorizationLifetimeMinutes: 1;
      mayModifyProductionCodeWithoutReview: false;
      mayAttackExternalSystems: false;
    };
  };
  protectedSurfaces: readonly ProtectedSurfaceCoverage[];
  compositeContinuitySeal: {
    sealVersion: 1;
    sequence: number;
    previousSealHash: string;
    currentSealHash: string;
    quantumAlgorithm: 'SHA3-512';
    quantumSealHash: string;
    evaluationLatencyMs: number;
    componentHashes: {
      empSeal: string;
      gousiyaSeal: string;
      communicationChain: string;
      backupSeal: string;
      recoverySeal: string;
    };
  };
  safetyInvariants: {
    originalsRemainUntouched: true;
    originalsModified: false;
    promotionAllowed: false;
    productionPromotionAllowed: false;
    allowDelete: false;
    allowOverwrite: false;
    retaliationPermitted: false;
    autoImportBlocked: true;
    futureRoutesAutoProtected: true;
  };
}

export const PROTECTED_FEATURE_SURFACES: readonly ProtectedSurfaceCoverage[] = Object.freeze([
  {
    surfaceId: 'chat-and-super-agent',
    label: 'Alvi Group Chat & 8-Agent Super Orchestrator',
    routePatterns: ['/api/chat', '/api/agent/super-run', '/api/intelligence', '/api/projects/ai-brief'],
    wafActive: true,
    malwareAndPdfGuardActive: true,
    ssrfFutureUrlGuardActive: true,
    outboundDlpActive: true,
  },
  {
    surfaceId: 'site-camera-visual-audit',
    label: 'Site Camera Audit & Multimodal Co-Pilot',
    routePatterns: ['/api/architecture/analyze-image', '/api/architecture/site-audit-agent', '/api/architecture/render-prompt'],
    wafActive: true,
    malwareAndPdfGuardActive: true,
    ssrfFutureUrlGuardActive: true,
    outboundDlpActive: true,
  },
  {
    surfaceId: 'voice-multimodal',
    label: 'Multilingual Voice & Live Audio Intelligence',
    routePatterns: [
      '/api/voice/tts',
      '/api/voice/process-command',
      '/api/voice/gemini-audio',
      '/api/voice/natural-chat',
      '/api/voice/session/start',
      '/api/voice/session/state',
      '/api/voice/session/end',
      '/api/voice/session/summary',
      '/api/translate',
    ],
    wafActive: true,
    malwareAndPdfGuardActive: true,
    ssrfFutureUrlGuardActive: true,
    outboundDlpActive: true,
  },
  {
    surfaceId: 'boq-materials-marketplace',
    label: 'BOQ Generator, Live Material Radar, PDF Spec Parser & Marketplace',
    routePatterns: ['/api/boq/generate', '/api/materials/live-prices', '/api/materials/radar-alerts', '/api/materials/parse-pdf-specs', '/api/search/professionals', '/api/companies/ai-generate', '/api/enquiries/live-quote'],
    wafActive: true,
    malwareAndPdfGuardActive: true,
    ssrfFutureUrlGuardActive: true,
    outboundDlpActive: true,
  },
  {
    surfaceId: 'realstate-media-studio',
    label: 'Realstate Media AI Post & Ad Kit Studio',
    routePatterns: ['/api/media/generate-post', '/api/media/generate-ad-kit'],
    wafActive: true,
    malwareAndPdfGuardActive: true,
    ssrfFutureUrlGuardActive: true,
    outboundDlpActive: true,
  },
  {
    surfaceId: 'future-api-wildcard-shield',
    label: 'Future Platform Modules (Wildcard Auto-Shield)',
    routePatterns: ['/api/*'],
    wafActive: true,
    malwareAndPdfGuardActive: true,
    ssrfFutureUrlGuardActive: true,
    outboundDlpActive: true,
  },
]);

export function createCyberSentinelMasterEngine(options: { now?: () => Date } = {}) {
  const now = options.now ?? (() => new Date());
  let sealSequence = 0;
  let previousSealHash = '0'.repeat(64);

  async function evaluateMasterPostureAsync(): Promise<CyberSentinelMasterPosture> {
    const startedNs = process.hrtime.bigint();
    const checkedAt = now().toISOString();
    const [empPosture, gousiyaPosture, backupPosture, recoveryPosture] = await Promise.all([
      empFullProtectionEngine.evaluatePostureAsync(),
      gousiyaFullProtectionEngine.evaluatePostureAsync(),
      secureBackupFullEngine.evaluatePostureAsync(),
      recoveryFullProtectionEngine.evaluatePostureAsync(),
    ]);
    const commPosture = communicationFullProtectionEngine.evaluatePosture();

    let threatLevel: MasterThreatLevel = 'GREEN';
    if (
      gousiyaPosture.status === 'LOCKDOWN' ||
      backupPosture.status === 'LOCKDOWN' ||
      recoveryPosture.status === 'LOCKDOWN' ||
      empPosture.status === 'HOLD'
    ) {
      threatLevel = 'CRITICAL_LOCKDOWN';
    } else if (
      empPosture.status === 'ALERT' ||
      gousiyaPosture.status === 'EMERGENCY_HOLD' ||
      backupPosture.status === 'HOLD' ||
      recoveryPosture.status === 'HOLD'
    ) {
      threatLevel = 'HIGH';
    } else if (
      empPosture.status === 'WATCH' ||
      backupPosture.status === 'STALE_WARNING' ||
      commPosture.status === 'ATTENTION_REQUIRED' ||
      commPosture.status === 'HOLD'
    ) {
      threatLevel = 'ELEVATED';
    }

    const componentHashes = {
      empSeal: empPosture.continuitySeal.currentSealHash,
      gousiyaSeal: gousiyaPosture.continuitySeal.currentSealHash,
      communicationChain: commPosture.continuityChain.latestChainHash,
      backupSeal: backupPosture.continuitySeal.currentSealHash,
      recoverySeal: recoveryPosture.continuitySeal.currentSealHash,
    };

    sealSequence += 1;
    const sealPayload = JSON.stringify({
      sequence: sealSequence,
      previousSealHash,
      checkedAt,
      threatLevel,
      componentHashes,
    });
    const currentSealHash = createHash('sha256').update(sealPayload, 'utf8').digest('hex');
    const quantumSealHash = createHash('sha3-512')
      .update(`${currentSealHash}:${previousSealHash}:${sealSequence}`, 'utf8')
      .digest('hex');
    const prev = previousSealHash;
    previousSealHash = currentSealHash;
    const evaluationLatencyMs = Number(
      (Number(process.hrtime.bigint() - startedNs) / 1_000_000).toFixed(4),
    );

    return Object.freeze({
      engine: 'Alvi Group & Saqlain Master Cyber Sentinel · Unified Advance Protector' as const,
      mode: 'autonomous-backend-only' as const,
      threatLevel,
      postureId: 'saq-master-' + randomUUID(),
      checkedAt,
      subsystems: Object.freeze({
        empStatus: empPosture.status,
        gousiyaStatus: gousiyaPosture.status,
        communicationStatus: commPosture.status,
        secureBackupStatus: backupPosture.status,
        recoveryStatus: recoveryPosture.status,
        indiaCompliance: Object.freeze({
          jurisdiction: SAQLAIN_INDIA_COMPLIANCE_RULES.jurisdiction,
          requireAccessControls: SAQLAIN_INDIA_COMPLIANCE_RULES.requireAccessControls,
          maintainSecurityAuditRecords: SAQLAIN_INDIA_COMPLIANCE_RULES.maintainSecurityAuditRecords,
          requireHumanLegalReviewForRegulatoryChanges:
            SAQLAIN_INDIA_COMPLIANCE_RULES.requireHumanLegalReviewForRegulatoryChanges,
          allowUnreviewedAutomaticProductionPolicyChange:
            SAQLAIN_INDIA_COMPLIANCE_RULES.allowUnreviewedAutomaticProductionPolicyChange,
        }),
        layer21Emergency: Object.freeze({
          authorizationIsSingleUse: LAYER_21_RULES.authorizationIsSingleUse,
          authorizationLifetimeMinutes: LAYER_21_RULES.authorizationLifetimeMinutes,
          mayModifyProductionCodeWithoutReview: LAYER_21_RULES.mayModifyProductionCodeWithoutReview,
          mayAttackExternalSystems: LAYER_21_RULES.mayAttackExternalSystems,
        }),
      }),
      protectedSurfaces: PROTECTED_FEATURE_SURFACES,
      compositeContinuitySeal: Object.freeze({
        sealVersion: 1 as const,
        sequence: sealSequence,
        previousSealHash: prev,
        currentSealHash,
        quantumAlgorithm: 'SHA3-512' as const,
        quantumSealHash,
        evaluationLatencyMs,
        componentHashes: Object.freeze(componentHashes),
      }),
      safetyInvariants: Object.freeze({
        originalsRemainUntouched: true as const,
        originalsModified: false as const,
        promotionAllowed: false as const,
        productionPromotionAllowed: false as const,
        allowDelete: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowDelete,
        allowOverwrite: SAQLAIN_MAX_DEFENSIVE_AUTHORITY.allowOverwrite,
        retaliationPermitted: false as const,
        autoImportBlocked: true as const,
        futureRoutesAutoProtected: true as const,
      }),
    });
  }

  return Object.freeze({
    evaluateMasterPostureAsync,
    getProtectedSurfaces: () => PROTECTED_FEATURE_SURFACES,
  });
}

export const cyberSentinelMasterEngine = createCyberSentinelMasterEngine();
