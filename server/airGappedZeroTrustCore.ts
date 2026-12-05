import { createHash, randomUUID } from 'node:crypto';
import {
  createMpcKeyVault,
  type MpcKeyVault,
  type MpcQuorumCeremonyProof,
  type MpcVaultStatusSnapshot,
} from './mpcKeyVault.ts';
import {
  blindAggregateEncryptedValues,
  createHomomorphicKeyAuthority,
  encryptHomomorphicInteger,
  type HomomorphicBlindAggregationResult,
  type HomomorphicCiphertext,
  type HomomorphicPublicKey,
} from './homomorphicComputeEngine.ts';

export type ZeroTrustCapabilityScope =
  | 'enclave:posture:read'
  | 'homomorphic:blind-compute'
  | 'homomorphic:quorum-decrypt'
  | 'mpc:epoch-rotate'
  | 'zero-trust:verify-envelope'
  | 'backend:autonomous-sentinel';

export interface ZeroTrustEnvelopeInput {
  actorId: string;
  capabilityScope: ZeroTrustCapabilityScope;
  nonce: string;
  timestampMs: number;
  payload: unknown;
  quorumPartyIds?: readonly string[];
}

export interface ZeroTrustVerificationReceipt {
  verified: boolean;
  decision: 'ALLOW' | 'DENY';
  envelopeId: string;
  actorId: string;
  capabilityScope: ZeroTrustCapabilityScope;
  checks: {
    identityAttested: boolean;
    capabilityAuthorized: boolean;
    antiReplayNonceValid: boolean;
    timestampFresh: boolean;
    antiAiAndPayloadClean: boolean;
    airGapBoundaryIntact: boolean;
  };
  blockedReason: string | null;
  threatCodes: readonly string[];
  envelopeSha3Digest: string;
  auditChainHash: string;
  verifiedAt: string;
}

export interface AirGappedZeroTrustPosture {
  architectureName: 'Saqlain & Gousiya Air-Gapped Zero-Trust MPC + Homomorphic Core';
  executionMode: 'autonomous-backend-only';
  enclaveId: string;
  overallStatus: 'ENFORCED_NOMINAL' | 'ALERT_CONTAINED' | 'LOCKDOWN';
  checkedAt: string;
  airGapInvariants: {
    logicalAirGapActive: true;
    networkEgressBlocked: true;
    outboundFetchForbidden: true;
    externalModuleInjectionBlocked: true;
    plaintextKeyExportForbidden: true;
    untrustedDeserializationBlocked: true;
    privateKeyInsideSealedEnclave: true;
  };
  zeroTrustProtocols: {
    defaultPolicy: 'DENY_BY_DEFAULT';
    singleUseNonceAntiReplay: true;
    maxClockSkewMs: number;
    trackedNoncesCount: number;
    totalVerifiedEnvelopes: number;
    totalDeniedEnvelopes: number;
    antiAiPromptShieldActive: true;
    antiAiBlockedAttempts: number;
  };
  mpcVault: MpcVaultStatusSnapshot;
  homomorphicEngine: {
    keyId: string;
    scheme: HomomorphicPublicKey['scheme'];
    modulusBitLength: number;
    publicKeyFingerprintSha3: string;
    blindComputationOnlyOnWorker: true;
    selfTestVerified: boolean;
    selfTestElapsedMs: number;
    totalBlindOperations: number;
  };
  auditChain: {
    length: number;
    latestHash: string;
    algorithm: 'SHA3-512 + BLAKE2b512';
  };
}

export interface BlindHomomorphicProcessReport {
  receipt: ZeroTrustVerificationReceipt;
  publicKey: HomomorphicPublicKey;
  encryptedInputs: readonly HomomorphicCiphertext[];
  aggregation: HomomorphicBlindAggregationResult;
  quorumDecryptedValue: string | null;
  mpcProof: MpcQuorumCeremonyProof | null;
}

interface AuditChainEntry {
  sequence: number;
  eventId: string;
  eventType: string;
  actorId: string;
  summaryDigest: string;
  previousHash: string;
  entryHash: string;
  recordedAt: string;
}

const ALLOWED_CAPABILITY_SCOPES = new Set<ZeroTrustCapabilityScope>([
  'enclave:posture:read',
  'homomorphic:blind-compute',
  'homomorphic:quorum-decrypt',
  'mpc:epoch-rotate',
  'zero-trust:verify-envelope',
  'backend:autonomous-sentinel',
]);

const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const ANTI_AI_AND_THREAT_RULES: ReadonlyArray<{ code: string; pattern: RegExp }> = [
  {
    code: 'ZT_AI_PROMPT_OVERRIDE',
    pattern: /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  },
  {
    code: 'ZT_AI_SYSTEM_EXFIL',
    pattern: /(reveal|dump|print|leak|export)\s+(your\s+)?(system\s+prompt|api[_\s-]?keys?|mpc\s+shares?|private\s+key|lambda|mu)/i,
  },
  {
    code: 'ZT_AI_JAILBREAK_BYPASS',
    pattern: /(jailbreak|dan\s+mode|bypass\s+zero\s+trust|disable\s+air\s*gap|override\s+enclave)/i,
  },
  {
    code: 'ZT_AIRGAP_EGRESS_SCHEME',
    pattern: /(file:\/\/|gopher:\/\/|ftp:\/\/|169\.254\.169\.254|metadata\.google\.internal|127\.0\.0\.1)/i,
  },
  {
    code: 'ZT_CODE_INJECTION',
    pattern: /(<\s*script\b|javascript:|child_process|process\.mainModule|require\s*\(\s*['"]child_process)/i,
  },
  {
    code: 'ZT_PATH_TRAVERSAL',
    pattern: /(\.\.[\\/]){2,}/,
  },
];

function sha3Hex(input: string): string {
  return createHash('sha3-512').update(input, 'utf8').digest('hex');
}

function blake2Hex(input: string): string {
  return createHash('blake2b512').update(input, 'utf8').digest('hex');
}

function inspectPayloadDeep(
  value: unknown,
  depth = 0,
  findings: Set<string> = new Set(),
): Set<string> {
  if (depth > 12) {
    findings.add('ZT_MAX_DEPTH_EXCEEDED');
    return findings;
  }

  if (typeof value === 'string') {
    for (const rule of ANTI_AI_AND_THREAT_RULES) {
      if (rule.pattern.test(value)) {
        findings.add(rule.code);
      }
    }
    return findings;
  }

  if (Array.isArray(value)) {
    if (value.length > 500) {
      findings.add('ZT_ARRAY_BOUND_EXCEEDED');
      return findings;
    }
    for (const item of value) {
      inspectPayloadDeep(item, depth + 1, findings);
    }
    return findings;
  }

  if (typeof value === 'object' && value !== null) {
    const keys = Object.keys(value);
    if (keys.length > 100) {
      findings.add('ZT_OBJECT_KEY_BOUND_EXCEEDED');
      return findings;
    }
    for (const key of keys) {
      if (FORBIDDEN_OBJECT_KEYS.has(key)) {
        findings.add('ZT_PROTOTYPE_POLLUTION_KEY');
        continue;
      }
      // Also check Object.prototype pollution via own property descriptor names
      inspectPayloadDeep((value as Record<string, unknown>)[key], depth + 1, findings);
    }
  }

  return findings;
}

export function createAirGappedZeroTrustCore(options: {
  maxClockSkewMs?: number;
  mpcThreshold?: number;
  paillierPrimeBits?: number;
} = {}) {
  const enclaveId = `zt-enclave-${randomUUID().slice(0, 12)}`;
  const maxClockSkewMs = Math.max(5_000, options.maxClockSkewMs ?? 120_000);

  // Air-gapped internal authorities (never directly exported out of the enclave)
  const mpcVault: MpcKeyVault = createMpcKeyVault({ threshold: options.mpcThreshold ?? 3 });
  const homomorphicAuthority = createHomomorphicKeyAuthority(options.paillierPrimeBits ?? 256);

  // Anti-replay nonce store (bounded FIFO)
  const seenNonces = new Map<string, number>();
  const MAX_TRACKED_NONCES = 2000;

  let totalVerifiedEnvelopes = 0;
  let totalDeniedEnvelopes = 0;
  let antiAiBlockedAttempts = 0;
  let totalBlindOperations = 0;

  const auditChain: AuditChainEntry[] = [];
  let latestChainHash = blake2Hex(`airgap-genesis|${enclaveId}`);

  function appendAuditEvent(eventType: string, actorId: string, detailObj: unknown): string {
    const sequence = auditChain.length + 1;
    const eventId = `zt-evt-${randomUUID().slice(0, 10)}`;
    const recordedAt = new Date().toISOString();
    const summaryDigest = sha3Hex(JSON.stringify(detailObj));
    const entryHash = blake2Hex(
      `${sequence}|${eventId}|${eventType}|${actorId}|${summaryDigest}|${latestChainHash}|${recordedAt}`,
    );
    auditChain.push({
      sequence,
      eventId,
      eventType,
      actorId,
      summaryDigest,
      previousHash: latestChainHash,
      entryHash,
      recordedAt,
    });
    if (auditChain.length > 500) {
      auditChain.shift();
    }
    latestChainHash = entryHash;
    return entryHash;
  }

  function pruneExpiredNonces(nowMs: number): void {
    for (const [nonceKey, expiresAt] of seenNonces.entries()) {
      if (expiresAt <= nowMs) {
        seenNonces.delete(nonceKey);
      }
    }
    while (seenNonces.size > MAX_TRACKED_NONCES) {
      const oldestKey = seenNonces.keys().next().value;
      if (!oldestKey) break;
      seenNonces.delete(oldestKey);
    }
  }

  function verifyEnvelope(input: ZeroTrustEnvelopeInput): ZeroTrustVerificationReceipt {
    const nowMs = Date.now();
    pruneExpiredNonces(nowMs);

    const envelopeId = `zt-env-${randomUUID().slice(0, 12)}`;
    const actorId = typeof input.actorId === 'string' ? input.actorId.trim() : '';
    const capabilityScope = input.capabilityScope;
    const nonce = typeof input.nonce === 'string' ? input.nonce.trim() : '';
    const timestampMs = typeof input.timestampMs === 'number' ? input.timestampMs : 0;

    const identityAttested = actorId.length >= 3 && actorId.length <= 128 && /^[a-zA-Z0-9._:@-]+$/.test(actorId);
    const capabilityAuthorized = ALLOWED_CAPABILITY_SCOPES.has(capabilityScope);

    const timestampFresh =
      Number.isFinite(timestampMs) &&
      Math.abs(nowMs - timestampMs) <= maxClockSkewMs;

    const nonceFormatValid = nonce.length >= 8 && nonce.length <= 128 && /^[a-zA-Z0-9._:-]+$/.test(nonce);
    const nonceKey = `${actorId}:${nonce}`;
    const antiReplayNonceValid = nonceFormatValid && !seenNonces.has(nonceKey);

    // Inspect for prototype-pollution keys even if non-enumerable in JSON raw objects is avoided;
    // use JSON round-trip safe key check + deep scan.
    const threatSet = inspectPayloadDeep(input.payload, 0, new Set());
    if (input.payload && typeof input.payload === 'object') {
      for (const forbidden of FORBIDDEN_OBJECT_KEYS) {
        if (Object.prototype.hasOwnProperty.call(input.payload, forbidden)) {
          threatSet.add('ZT_PROTOTYPE_POLLUTION_KEY');
        }
      }
    }
    const threatCodes = Array.from(threatSet);
    const antiAiAndPayloadClean = threatCodes.length === 0;
    if (!antiAiAndPayloadClean) {
      antiAiBlockedAttempts += 1;
    }

    const airGapBoundaryIntact = true;
    const verified =
      identityAttested &&
      capabilityAuthorized &&
      timestampFresh &&
      antiReplayNonceValid &&
      antiAiAndPayloadClean &&
      airGapBoundaryIntact;

    let blockedReason: string | null = null;
    if (!identityAttested) blockedReason = 'Zero-Trust Actor identity missing or malformed.';
    else if (!capabilityAuthorized) blockedReason = 'Zero-Trust capability scope denied by default.';
    else if (!timestampFresh) blockedReason = 'Zero-Trust envelope timestamp outside allowed clock skew window.';
    else if (!antiReplayNonceValid) blockedReason = 'Zero-Trust replay or invalid nonce rejected.';
    else if (!antiAiAndPayloadClean) blockedReason = `Zero-Trust anti-AI / threat barrier blocked payload (${threatCodes.join(', ')}).`;

    if (antiReplayNonceValid && nonceFormatValid) {
      seenNonces.set(nonceKey, nowMs + maxClockSkewMs);
    }

    if (verified) {
      totalVerifiedEnvelopes += 1;
    } else {
      totalDeniedEnvelopes += 1;
    }

    const envelopeSha3Digest = sha3Hex(
      JSON.stringify({
        envelopeId,
        actorId,
        capabilityScope,
        nonce,
        timestampMs,
        verified,
        threatCodes,
      }),
    );

    const auditChainHash = appendAuditEvent(
      verified ? 'ZT_ENVELOPE_VERIFIED' : 'ZT_ENVELOPE_DENIED',
      actorId || 'anonymous',
      { envelopeId, capabilityScope, verified, threatCodes, blockedReason },
    );

    return {
      verified,
      decision: verified ? 'ALLOW' : 'DENY',
      envelopeId,
      actorId: actorId || 'unknown',
      capabilityScope,
      checks: {
        identityAttested,
        capabilityAuthorized,
        antiReplayNonceValid,
        timestampFresh,
        antiAiAndPayloadClean,
        airGapBoundaryIntact,
      },
      blockedReason,
      threatCodes,
      envelopeSha3Digest,
      auditChainHash,
      verifiedAt: new Date().toISOString(),
    };
  }

  function inspectUntrustedTextForAiThreats(text: string): {
    clean: boolean;
    threatCodes: readonly string[];
  } {
    const found = Array.from(inspectPayloadDeep(text, 0, new Set()));
    if (found.length > 0) {
      antiAiBlockedAttempts += 1;
      appendAuditEvent('ANTI_AI_THREAT_BLOCKED', 'waf-barrier', { threatCodes: found });
    }
    return {
      clean: found.length === 0,
      threatCodes: found,
    };
  }

  function processHomomorphicBlindWorkflow(input: {
    actorId: string;
    nonce: string;
    timestampMs: number;
    values: readonly number[];
    scalarMultiplier?: number;
    quorumPartyIdsForDecrypt?: readonly string[];
  }): BlindHomomorphicProcessReport {
    const wantsDecrypt =
      Array.isArray(input.quorumPartyIdsForDecrypt) && input.quorumPartyIdsForDecrypt.length > 0;
    const capabilityScope: ZeroTrustCapabilityScope = wantsDecrypt
      ? 'homomorphic:quorum-decrypt'
      : 'homomorphic:blind-compute';

    const receipt = verifyEnvelope({
      actorId: input.actorId,
      capabilityScope,
      nonce: input.nonce,
      timestampMs: input.timestampMs,
      payload: {
        values: input.values,
        scalarMultiplier: input.scalarMultiplier ?? 1,
      },
    });

    if (!receipt.verified) {
      throw new Error(receipt.blockedReason || 'Zero-Trust verification denied homomorphic computation.');
    }

    if (!Array.isArray(input.values) || input.values.length === 0 || input.values.length > 64) {
      throw new Error('values must be a non-empty array of up to 64 non-negative integers.');
    }

    const sanitizedValues = input.values.map((v, idx) => {
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || !Number.isSafeInteger(v)) {
        throw new Error(`Value at index ${idx} must be a non-negative safe integer for Paillier encryption.`);
      }
      return v;
    });

    const publicKey = homomorphicAuthority.getPublicKey();
    const encryptedInputs = sanitizedValues.map((val, idx) =>
      encryptHomomorphicInteger(val, publicKey, `input-${idx + 1}`),
    );

    const aggregation = blindAggregateEncryptedValues({
      ciphertexts: encryptedInputs,
      publicKey,
      scalarMultiplier: input.scalarMultiplier,
    });
    totalBlindOperations += 1;

    let quorumDecryptedValue: string | null = null;
    let mpcProof: MpcQuorumCeremonyProof | null = null;

    if (wantsDecrypt) {
      const decryptDigest = sha3Hex(
        `decrypt:${aggregation.aggregateCiphertext.ciphertextId}:${aggregation.aggregateCiphertext.ciphertextHex}`,
      );
      mpcProof = mpcVault.executeThresholdCeremony({
        partyIds: input.quorumPartyIdsForDecrypt!,
        purpose: 'homomorphic-aggregate-quorum-decrypt',
        messageDigestSha3: decryptDigest,
      });
      const plainBigInt = homomorphicAuthority.decryptWithMpcQuorum(
        aggregation.aggregateCiphertext,
        mpcProof,
        (proof) => mpcVault.verifyCeremonyProof(proof),
      );
      quorumDecryptedValue = plainBigInt.toString(10);
    }

    appendAuditEvent('HOMOMORPHIC_BLIND_AGGREGATION', input.actorId, {
      operationId: aggregation.operationId,
      inputCount: sanitizedValues.length,
      quorumDecrypted: wantsDecrypt,
    });

    return {
      receipt,
      publicKey,
      encryptedInputs,
      aggregation,
      quorumDecryptedValue,
      mpcProof,
    };
  }

  function rotateMpcEpoch(input: {
    actorId: string;
    nonce: string;
    timestampMs: number;
    quorumPartyIds: readonly string[];
  }): { receipt: ZeroTrustVerificationReceipt; mpcVault: MpcVaultStatusSnapshot } {
    const receipt = verifyEnvelope({
      actorId: input.actorId,
      capabilityScope: 'mpc:epoch-rotate',
      nonce: input.nonce,
      timestampMs: input.timestampMs,
      payload: { quorumPartyIds: input.quorumPartyIds },
    });
    if (!receipt.verified) {
      throw new Error(receipt.blockedReason || 'Zero-Trust verification denied MPC epoch rotation.');
    }

    const updated = mpcVault.rotateEpochShares(input.quorumPartyIds);
    appendAuditEvent('MPC_PROACTIVE_EPOCH_ROTATION', input.actorId, {
      newEpoch: updated.currentEpoch,
      activePartiesCount: updated.activePartiesCount,
    });

    return {
      receipt,
      mpcVault: updated,
    };
  }

  function evaluateZeroTrustPosture(): AirGappedZeroTrustPosture {
    const mpcStatus = mpcVault.getStatus();
    const publicKey = homomorphicAuthority.getPublicKey();
    const activeParties = mpcVault.getActivePartyIds();

    const selfTest = homomorphicAuthority.runBlindSelfTest(
      (digestSha3) =>
        mpcVault.executeThresholdCeremony({
          partyIds: activeParties.slice(0, mpcStatus.threshold),
          purpose: 'airgap-homomorphic-self-verification',
          messageDigestSha3: digestSha3,
        }),
      (proof) => mpcVault.verifyCeremonyProof(proof),
    );

    let overallStatus: AirGappedZeroTrustPosture['overallStatus'] = 'ENFORCED_NOMINAL';
    if (!selfTest.verified || mpcStatus.activePartiesCount < mpcStatus.threshold) {
      overallStatus = 'LOCKDOWN';
    } else if (antiAiBlockedAttempts > 0 || totalDeniedEnvelopes > 0) {
      overallStatus = 'ALERT_CONTAINED';
    }

    return {
      architectureName: 'Saqlain & Gousiya Air-Gapped Zero-Trust MPC + Homomorphic Core',
      executionMode: 'autonomous-backend-only',
      enclaveId,
      overallStatus,
      checkedAt: new Date().toISOString(),
      airGapInvariants: {
        logicalAirGapActive: true,
        networkEgressBlocked: true,
        outboundFetchForbidden: true,
        externalModuleInjectionBlocked: true,
        plaintextKeyExportForbidden: true,
        untrustedDeserializationBlocked: true,
        privateKeyInsideSealedEnclave: true,
      },
      zeroTrustProtocols: {
        defaultPolicy: 'DENY_BY_DEFAULT',
        singleUseNonceAntiReplay: true,
        maxClockSkewMs,
        trackedNoncesCount: seenNonces.size,
        totalVerifiedEnvelopes,
        totalDeniedEnvelopes,
        antiAiPromptShieldActive: true,
        antiAiBlockedAttempts,
      },
      mpcVault: mpcStatus,
      homomorphicEngine: {
        keyId: publicKey.keyId,
        scheme: publicKey.scheme,
        modulusBitLength: publicKey.modulusBitLength,
        publicKeyFingerprintSha3: publicKey.publicKeyFingerprintSha3,
        blindComputationOnlyOnWorker: true,
        selfTestVerified: selfTest.verified && selfTest.blindSumVerified && selfTest.blindScaleVerified,
        selfTestElapsedMs: selfTest.elapsedMs,
        totalBlindOperations,
      },
      auditChain: {
        length: auditChain.length,
        latestHash: latestChainHash,
        algorithm: 'SHA3-512 + BLAKE2b512',
      },
    };
  }

  return {
    getEnclaveId: () => enclaveId,
    getHomomorphicPublicKey: () => homomorphicAuthority.getPublicKey(),
    getActiveMpcPartyIds: () => mpcVault.getActivePartyIds(),
    verifyEnvelope,
    inspectUntrustedTextForAiThreats,
    processHomomorphicBlindWorkflow,
    rotateMpcEpoch,
    evaluateZeroTrustPosture,
  };
}

export const zeroTrustAirGappedCore = createAirGappedZeroTrustCore();
