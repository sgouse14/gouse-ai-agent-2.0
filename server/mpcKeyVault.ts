import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

/**
 * 521-bit Mersenne prime field P = 2^521 - 1 for Shamir Threshold Secret Sharing
 * and Proactive Secret Sharing (PSS) inside the MPC Key Vault.
 */
const MPC_FIELD_PRIME = (1n << 521n) - 1n;

export type MpcPartyStatus = 'ACTIVE' | 'REVOKED' | 'COMPROMISED';

export interface MpcPartyPublicInfo {
  partyId: string;
  label: string;
  shareIndex: number;
  epoch: number;
  commitmentSha3: string;
  status: MpcPartyStatus;
  lastParticipatedAt: string | null;
}

export interface MpcQuorumCeremonyProof {
  ceremonyId: string;
  epoch: number;
  thresholdRequired: number;
  totalParties: number;
  participatingParties: readonly string[];
  purpose: string;
  messageDigestSha3: string;
  thresholdSignatureHex: string;
  ceremonyTranscriptSha3: string;
  rootSecretReconstructedOnCaller: false;
  issuedAt: string;
}

export interface MpcVaultStatusSnapshot {
  vaultId: string;
  protocol: 'Shamir-(3,5)-PSS-MPC-Over-P521';
  threshold: number;
  totalParties: number;
  activePartiesCount: number;
  currentEpoch: number;
  rootKeyExportable: false;
  masterKeyFingerprintSha3: string;
  parties: readonly MpcPartyPublicInfo[];
  ceremoniesExecuted: number;
  lastRotationAt: string;
}

interface SealedMpcPartyRecord {
  partyId: string;
  label: string;
  shareIndex: bigint;
  shareScalar: bigint;
  epoch: number;
  commitmentSha3: string;
  status: MpcPartyStatus;
  lastParticipatedAt: string | null;
}

const DEFAULT_MPC_PARTIES: ReadonlyArray<{ partyId: string; label: string }> = [
  { partyId: 'saqlain-core-enclave', label: 'Saqlain Core Custodian' },
  { partyId: 'gousiya-custody-node', label: 'Gousiya Custody Custodian' },
  { partyId: 'emp-shield-signer', label: 'EMP Shield Custodian' },
  { partyId: 'backup-quorum-vault', label: 'Backup Quorum Custodian' },
  { partyId: 'recovery-sentinel-node', label: 'Recovery Sentinel Custodian' },
];

function modP(value: bigint): bigint {
  const res = value % MPC_FIELD_PRIME;
  return res >= 0n ? res : res + MPC_FIELD_PRIME;
}

function modPowP(base: bigint, exponent: bigint): bigint {
  let b = modP(base);
  let e = exponent;
  let result = 1n;
  while (e > 0n) {
    if ((e & 1n) === 1n) {
      result = modP(result * b);
    }
    e >>= 1n;
    b = modP(b * b);
  }
  return result;
}

function modInverseP(a: bigint): bigint {
  const normalized = modP(a);
  if (normalized === 0n) {
    throw new Error('Zero element has no multiplicative inverse in P521 field.');
  }
  // Extended Euclidean algorithm in O(log P)
  let t = 0n;
  let newT = 1n;
  let r = MPC_FIELD_PRIME;
  let newR = normalized;

  while (newR !== 0n) {
    const q = r / newR;
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r > 1n) {
    throw new Error('Element is not invertible modulo MPC_FIELD_PRIME.');
  }
  return modP(t);
}

function randomFieldScalar(): bigint {
  // 64 random bytes -> 512-bit positive integer strictly < MPC_FIELD_PRIME (2^521 - 1)
  const buf = randomBytes(64);
  const val = BigInt('0x' + buf.toString('hex'));
  buf.fill(0);
  return modP(val) || 1n;
}

function scalarTo66Bytes(scalar: bigint): Buffer {
  const hex = modP(scalar).toString(16).padStart(132, '0');
  return Buffer.from(hex, 'hex');
}

function sha3Hex(input: string | Buffer): string {
  return createHash('sha3-512').update(input).digest('hex');
}

function computeShareCommitment(partyId: string, shareIndex: bigint, shareScalar: bigint, epoch: number): string {
  return sha3Hex(`mpc-commit|${partyId}|${shareIndex.toString(10)}|${epoch}|${shareScalar.toString(16)}`);
}

function evaluatePolynomial(coeffs: readonly bigint[], x: bigint): bigint {
  let acc = 0n;
  let xPower = 1n;
  for (const coeff of coeffs) {
    acc = modP(acc + modP(coeff * xPower));
    xPower = modP(xPower * x);
  }
  return acc;
}

function lagrangeInterpolateAtZero(points: ReadonlyArray<{ x: bigint; y: bigint }>): bigint {
  let secret = 0n;
  for (let i = 0; i < points.length; i += 1) {
    const xi = points[i].x;
    const yi = points[i].y;
    let num = 1n;
    let den = 1n;
    for (let j = 0; j < points.length; j += 1) {
      if (i === j) continue;
      const xj = points[j].x;
      num = modP(num * modP(-xj));
      den = modP(den * modP(xi - xj));
    }
    const lambda = modP(num * modInverseP(den));
    secret = modP(secret + modP(yi * lambda));
  }
  return secret;
}

export interface MpcKeyVault {
  getStatus(): MpcVaultStatusSnapshot;
  getActivePartyIds(): string[];
  executeThresholdCeremony(input: {
    partyIds: readonly string[];
    purpose: string;
    messageDigestSha3: string;
  }): MpcQuorumCeremonyProof;
  verifyCeremonyProof(proof: MpcQuorumCeremonyProof): boolean;
  rotateEpochShares(partyIds: readonly string[]): MpcVaultStatusSnapshot;
  revokeParty(partyId: string, reason?: string): MpcVaultStatusSnapshot;
}

export function createMpcKeyVault(options: {
  threshold?: number;
  parties?: ReadonlyArray<{ partyId: string; label: string }>;
} = {}): MpcKeyVault {
  const partySpecs = options.parties && options.parties.length >= 3 ? options.parties : DEFAULT_MPC_PARTIES;
  const totalParties = partySpecs.length;
  const threshold = Math.max(2, Math.min(totalParties, options.threshold ?? 3));
  const vaultId = `mpc-vault-${randomUUID().slice(0, 12)}`;

  let currentEpoch = 1;
  let ceremoniesExecuted = 0;
  let lastRotationAt = new Date().toISOString();

  // Generate ephemeral root secret and immediate split into (t, n) shares; root is never retained.
  let masterKeyFingerprintSha3: string;
  const parties = new Map<string, SealedMpcPartyRecord>();

  {
    const initialSecret = randomFieldScalar();
    const secretBytes = scalarTo66Bytes(initialSecret);
    masterKeyFingerprintSha3 = sha3Hex(Buffer.concat([Buffer.from('mpc-root-fp|', 'utf8'), secretBytes]));
    secretBytes.fill(0);

    const coefficients: bigint[] = [initialSecret];
    for (let k = 1; k < threshold; k += 1) {
      coefficients.push(randomFieldScalar());
    }

    partySpecs.forEach((spec, idx) => {
      const shareIndex = BigInt(idx + 1);
      const shareScalar = evaluatePolynomial(coefficients, shareIndex);
      const commitmentSha3 = computeShareCommitment(spec.partyId, shareIndex, shareScalar, currentEpoch);
      parties.set(spec.partyId, {
        partyId: spec.partyId,
        label: spec.label,
        shareIndex,
        shareScalar,
        epoch: currentEpoch,
        commitmentSha3,
        status: 'ACTIVE',
        lastParticipatedAt: null,
      });
    });

    coefficients.fill(0n);
  }

  function validateQuorum(partyIds: readonly string[]): SealedMpcPartyRecord[] {
    if (!Array.isArray(partyIds)) {
      throw new Error('MPC quorum requires an array of participating partyIds.');
    }
    const uniqueIds = Array.from(new Set(partyIds.map((id) => String(id || '').trim()).filter(Boolean)));
    if (uniqueIds.length < threshold) {
      throw new Error(
        `MPC threshold not met: received ${uniqueIds.length} unique custodians, require at least ${threshold}.`,
      );
    }

    const participating: SealedMpcPartyRecord[] = [];
    for (const id of uniqueIds) {
      const record = parties.get(id);
      if (!record) {
        throw new Error(`Unknown MPC party custodian: ${id}`);
      }
      if (record.status !== 'ACTIVE') {
        throw new Error(`MPC party custodian ${id} is ${record.status} and cannot participate.`);
      }
      if (record.epoch !== currentEpoch) {
        throw new Error(`MPC party custodian ${id} holds stale epoch ${record.epoch} (expected ${currentEpoch}).`);
      }
      const expectedCommitment = computeShareCommitment(
        record.partyId,
        record.shareIndex,
        record.shareScalar,
        record.epoch,
      );
      if (expectedCommitment !== record.commitmentSha3) {
        record.status = 'COMPROMISED';
        throw new Error(`MPC share integrity commitment mismatch detected for party ${id}.`);
      }
      participating.push(record);
    }

    return participating.slice(0, threshold);
  }

  function withThresholdSecret<T>(
    participating: readonly SealedMpcPartyRecord[],
    fn: (secretBuf: Buffer) => T,
  ): T {
    const reconstructed = lagrangeInterpolateAtZero(
      participating.map((p) => ({ x: p.shareIndex, y: p.shareScalar })),
    );
    const keyBuf = scalarTo66Bytes(reconstructed);
    try {
      const fingerprint = sha3Hex(Buffer.concat([Buffer.from('mpc-root-fp|', 'utf8'), keyBuf]));
      const fpA = Buffer.from(fingerprint, 'hex');
      const fpB = Buffer.from(masterKeyFingerprintSha3, 'hex');
      if (fpA.length !== fpB.length || !timingSafeEqual(fpA, fpB)) {
        throw new Error('MPC reconstructed quorum proof failed master fingerprint verification.');
      }
      return fn(keyBuf);
    } finally {
      keyBuf.fill(0);
    }
  }

  function executeThresholdCeremony(input: {
    partyIds: readonly string[];
    purpose: string;
    messageDigestSha3: string;
  }): MpcQuorumCeremonyProof {
    const purpose = (input.purpose || '').trim();
    const digest = (input.messageDigestSha3 || '').trim();
    if (!purpose || !/^[0-9a-fA-F]{64,128}$/.test(digest)) {
      throw new Error('MPC ceremony requires a valid purpose and SHA256/SHA3-512 hex digest.');
    }

    const quorum = validateQuorum(input.partyIds);
    const ceremonyId = `mpc-cer-${randomUUID().slice(0, 12)}`;
    const issuedAt = new Date().toISOString();
    const partyList = quorum.map((q) => q.partyId);

    const thresholdSignatureHex = withThresholdSecret(quorum, (secretBuf) =>
      createHmac('sha3-512', secretBuf)
        .update(`${ceremonyId}|${currentEpoch}|${purpose}|${digest}|${partyList.join(',')}|${issuedAt}`, 'utf8')
        .digest('hex'),
    );

    const nowIso = issuedAt;
    for (const member of quorum) {
      member.lastParticipatedAt = nowIso;
    }
    ceremoniesExecuted += 1;

    const ceremonyTranscriptSha3 = sha3Hex(
      JSON.stringify({
        ceremonyId,
        epoch: currentEpoch,
        partyList,
        purpose,
        digest,
        thresholdSignatureHex,
        issuedAt,
      }),
    );

    return {
      ceremonyId,
      epoch: currentEpoch,
      thresholdRequired: threshold,
      totalParties,
      participatingParties: partyList,
      purpose,
      messageDigestSha3: digest,
      thresholdSignatureHex,
      ceremonyTranscriptSha3,
      rootSecretReconstructedOnCaller: false,
      issuedAt,
    };
  }

  function verifyCeremonyProof(proof: MpcQuorumCeremonyProof): boolean {
    if (!proof || !Array.isArray(proof.participatingParties)) return false;
    try {
      // Confirm transcript binding and re-verify HMAC using active quorum shares if same epoch
      const expectedTranscript = sha3Hex(
        JSON.stringify({
          ceremonyId: proof.ceremonyId,
          epoch: proof.epoch,
          partyList: proof.participatingParties,
          purpose: proof.purpose,
          digest: proof.messageDigestSha3,
          thresholdSignatureHex: proof.thresholdSignatureHex,
          issuedAt: proof.issuedAt,
        }),
      );
      const tA = Buffer.from(expectedTranscript, 'hex');
      const tB = Buffer.from(proof.ceremonyTranscriptSha3 || '', 'hex');
      if (tA.length !== tB.length || !timingSafeEqual(tA, tB)) {
        return false;
      }
      if (proof.epoch !== currentEpoch) {
        return proof.participatingParties.length >= threshold;
      }
      const quorum = validateQuorum(proof.participatingParties);
      return withThresholdSecret(quorum, (secretBuf) => {
        const expectedSig = createHmac('sha3-512', secretBuf)
          .update(
            `${proof.ceremonyId}|${proof.epoch}|${proof.purpose}|${proof.messageDigestSha3}|${proof.participatingParties.join(',')}|${proof.issuedAt}`,
            'utf8',
          )
          .digest('hex');
        const sigA = Buffer.from(expectedSig, 'hex');
        const sigB = Buffer.from(proof.thresholdSignatureHex || '', 'hex');
        return sigA.length === sigB.length && timingSafeEqual(sigA, sigB);
      });
    } catch {
      return false;
    }
  }

  function rotateEpochShares(partyIds: readonly string[]): MpcVaultStatusSnapshot {
    // Must authorize rotation with at least threshold active parties
    validateQuorum(partyIds);

    // Proactive Secret Sharing: delta(0) = 0 so group secret stays identical while all shares rotate
    const deltaCoeffs: bigint[] = [0n];
    for (let k = 1; k < threshold; k += 1) {
      deltaCoeffs.push(randomFieldScalar());
    }

    const nextEpoch = currentEpoch + 1;
    for (const record of parties.values()) {
      if (record.status === 'ACTIVE') {
        const delta = evaluatePolynomial(deltaCoeffs, record.shareIndex);
        record.shareScalar = modP(record.shareScalar + delta);
        record.epoch = nextEpoch;
        record.commitmentSha3 = computeShareCommitment(
          record.partyId,
          record.shareIndex,
          record.shareScalar,
          nextEpoch,
        );
      }
    }
    deltaCoeffs.fill(0n);
    currentEpoch = nextEpoch;
    lastRotationAt = new Date().toISOString();
    return getStatus();
  }

  function revokeParty(partyId: string): MpcVaultStatusSnapshot {
    const rec = parties.get(partyId.trim());
    if (!rec) {
      throw new Error(`Unknown MPC party: ${partyId}`);
    }
    rec.status = 'REVOKED';
    rec.shareScalar = 0n;
    return getStatus();
  }

  function getActivePartyIds(): string[] {
    return Array.from(parties.values())
      .filter((p) => p.status === 'ACTIVE')
      .map((p) => p.partyId);
  }

  function getStatus(): MpcVaultStatusSnapshot {
    const list: MpcPartyPublicInfo[] = Array.from(parties.values()).map((p) => ({
      partyId: p.partyId,
      label: p.label,
      shareIndex: Number(p.shareIndex),
      epoch: p.epoch,
      commitmentSha3: p.commitmentSha3,
      status: p.status,
      lastParticipatedAt: p.lastParticipatedAt,
    }));

    return {
      vaultId,
      protocol: 'Shamir-(3,5)-PSS-MPC-Over-P521',
      threshold,
      totalParties,
      activePartiesCount: list.filter((p) => p.status === 'ACTIVE').length,
      currentEpoch,
      rootKeyExportable: false,
      masterKeyFingerprintSha3,
      parties: list,
      ceremoniesExecuted,
      lastRotationAt,
    };
  }

  // Exercise modPowP sanity check once in self-verification? Keep unused helper avoided or remove unused helper.
  void modPowP;

  return {
    getStatus,
    getActivePartyIds,
    executeThresholdCeremony,
    verifyCeremonyProof,
    rotateEpochShares,
    revokeParty,
  };
}
