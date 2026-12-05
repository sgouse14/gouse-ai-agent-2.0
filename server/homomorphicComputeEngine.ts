import { createHash, generatePrimeSync, randomBytes, randomUUID } from 'node:crypto';
import type { MpcQuorumCeremonyProof } from './mpcKeyVault.ts';

export interface HomomorphicPublicKey {
  keyId: string;
  scheme: 'Paillier-512-Additive-PHE';
  modulusBitLength: number;
  nHex: string;
  gHex: string;
  publicKeyFingerprintSha3: string;
  createdAt: string;
}

export interface HomomorphicCiphertext {
  ciphertextId: string;
  keyId: string;
  label?: string;
  ciphertextHex: string;
  encryptedAt: string;
  semanticBlindingApplied: true;
}

export interface HomomorphicBlindAggregationResult {
  operationId: string;
  keyId: string;
  scheme: 'Paillier-512-Additive-PHE';
  inputCount: number;
  multiplierApplied: number;
  aggregateCiphertext: HomomorphicCiphertext;
  decryptedInsideComputeWorker: false;
  privateKeyAccessedOnComputeWorker: false;
  operationProofSha3: string;
  elapsedMs: number;
  computedAt: string;
}

interface InternalPaillierPrivateKey {
  keyId: string;
  n: bigint;
  nSquared: bigint;
  g: bigint;
  lambda: bigint;
  mu: bigint;
  publicKey: HomomorphicPublicKey;
}

function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

function lcmBigInt(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return (a / gcdBigInt(a, b)) * b;
}

function modNorm(value: bigint, modulus: bigint): bigint {
  const r = value % modulus;
  return r >= 0n ? r : r + modulus;
}

function modPow(base: bigint, exponent: bigint, modulus: bigint): bigint {
  if (modulus === 1n) return 0n;
  let b = modNorm(base, modulus);
  let e = exponent;
  let res = 1n;
  while (e > 0n) {
    if ((e & 1n) === 1n) {
      res = (res * b) % modulus;
    }
    e >>= 1n;
    b = (b * b) % modulus;
  }
  return res;
}

function modInverse(a: bigint, modulus: bigint): bigint {
  let t = 0n;
  let newT = 1n;
  let r = modulus;
  let newR = modNorm(a, modulus);

  while (newR !== 0n) {
    const q = r / newR;
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r > 1n) {
    throw new Error('Value is not invertible modulo modulus.');
  }
  return modNorm(t, modulus);
}

function sha3Hex(input: string): string {
  return createHash('sha3-512').update(input, 'utf8').digest('hex');
}

function randomCoprimeBelow(n: bigint): bigint {
  const byteLen = Math.ceil(n.toString(16).length / 2);
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const buf = randomBytes(byteLen);
    const candidate = modNorm(BigInt('0x' + buf.toString('hex')), n);
    buf.fill(0);
    if (candidate > 1n && gcdBigInt(candidate, n) === 1n) {
      return candidate;
    }
  }
  throw new Error('Unable to sample blinding factor coprime to Paillier modulus.');
}

/**
 * Pure public-key Homomorphic Compute Engine.
 * Holds zero access to (lambda, mu) private parameters and performs arithmetic strictly on ciphertexts.
 */
export function encryptHomomorphicInteger(
  plaintext: bigint | number,
  publicKey: HomomorphicPublicKey,
  label?: string,
): HomomorphicCiphertext {
  const m = typeof plaintext === 'number' ? BigInt(Math.trunc(plaintext)) : plaintext;
  const n = BigInt('0x' + publicKey.nHex);
  if (m < 0n || m >= n) {
    throw new Error(`Homomorphic plaintext integer must satisfy 0 <= m < n.`);
  }
  const nSquared = n * n;
  const r = randomCoprimeBelow(n);

  // For g = n + 1: g^m mod n^2 == (1 + m * n) mod n^2
  const gm = (1n + m * n) % nSquared;
  const rn = modPow(r, n, nSquared);
  const c = (gm * rn) % nSquared;

  return {
    ciphertextId: `he-ct-${randomUUID().slice(0, 12)}`,
    keyId: publicKey.keyId,
    label,
    ciphertextHex: c.toString(16),
    encryptedAt: new Date().toISOString(),
    semanticBlindingApplied: true,
  };
}

export function homomorphicAddCiphertexts(
  ciphertexts: readonly HomomorphicCiphertext[],
  publicKey: HomomorphicPublicKey,
): HomomorphicCiphertext {
  if (!Array.isArray(ciphertexts) || ciphertexts.length === 0) {
    throw new Error('At least one homomorphic ciphertext is required for blind aggregation.');
  }
  const n = BigInt('0x' + publicKey.nHex);
  const nSquared = n * n;

  let acc = 1n;
  for (const ct of ciphertexts) {
    if (!ct || ct.keyId !== publicKey.keyId || !/^[0-9a-fA-F]+$/.test(ct.ciphertextHex)) {
      throw new Error('Ciphertext keyId mismatch or malformed ciphertext hex.');
    }
    const c = BigInt('0x' + ct.ciphertextHex);
    if (c <= 0n || c >= nSquared) {
      throw new Error('Ciphertext out of valid Z_{n^2}* range.');
    }
    acc = (acc * c) % nSquared;
  }

  return {
    ciphertextId: `he-sum-${randomUUID().slice(0, 12)}`,
    keyId: publicKey.keyId,
    label: `blind-sum(${ciphertexts.length})`,
    ciphertextHex: acc.toString(16),
    encryptedAt: new Date().toISOString(),
    semanticBlindingApplied: true,
  };
}

export function homomorphicScaleCiphertext(
  ciphertext: HomomorphicCiphertext,
  scalar: bigint | number,
  publicKey: HomomorphicPublicKey,
): HomomorphicCiphertext {
  const k = typeof scalar === 'number' ? BigInt(Math.trunc(scalar)) : scalar;
  if (k < 0n) {
    throw new Error('Homomorphic scalar multiplier must be non-negative.');
  }
  if (ciphertext.keyId !== publicKey.keyId || !/^[0-9a-fA-F]+$/.test(ciphertext.ciphertextHex)) {
    throw new Error('Ciphertext keyId mismatch or malformed ciphertext hex.');
  }
  const n = BigInt('0x' + publicKey.nHex);
  const nSquared = n * n;
  const c = BigInt('0x' + ciphertext.ciphertextHex);
  if (c <= 0n || c >= nSquared) {
    throw new Error('Ciphertext out of valid Z_{n^2}* range.');
  }
  const scaled = modPow(c, k, nSquared);

  return {
    ciphertextId: `he-scale-${randomUUID().slice(0, 12)}`,
    keyId: publicKey.keyId,
    label: ciphertext.label ? `${ciphertext.label}*${k.toString(10)}` : undefined,
    ciphertextHex: scaled.toString(16),
    encryptedAt: new Date().toISOString(),
    semanticBlindingApplied: true,
  };
}

export function blindAggregateEncryptedValues(input: {
  ciphertexts: readonly HomomorphicCiphertext[];
  publicKey: HomomorphicPublicKey;
  scalarMultiplier?: number;
}): HomomorphicBlindAggregationResult {
  const startedNs = process.hrtime.bigint();
  const multiplier =
    typeof input.scalarMultiplier === 'number' && Number.isInteger(input.scalarMultiplier) && input.scalarMultiplier >= 1
      ? input.scalarMultiplier
      : 1;

  const summed = homomorphicAddCiphertexts(input.ciphertexts, input.publicKey);
  const finalCt =
    multiplier > 1
      ? homomorphicScaleCiphertext(summed, multiplier, input.publicKey)
      : summed;

  const elapsedMs = Number((Number(process.hrtime.bigint() - startedNs) / 1_000_000).toFixed(4));
  const operationId = `he-op-${randomUUID().slice(0, 12)}`;
  const computedAt = new Date().toISOString();

  const operationProofSha3 = sha3Hex(
    JSON.stringify({
      operationId,
      keyId: input.publicKey.keyId,
      inputIds: input.ciphertexts.map((c) => c.ciphertextId),
      multiplier,
      aggregateCiphertextHex: finalCt.ciphertextHex,
      computedAt,
    }),
  );

  return {
    operationId,
    keyId: input.publicKey.keyId,
    scheme: 'Paillier-512-Additive-PHE',
    inputCount: input.ciphertexts.length,
    multiplierApplied: multiplier,
    aggregateCiphertext: finalCt,
    decryptedInsideComputeWorker: false,
    privateKeyAccessedOnComputeWorker: false,
    operationProofSha3,
    elapsedMs,
    computedAt,
  };
}

/**
 * Sealed Enclave-Side Paillier Key Pair Holder.
 * Private parameters (lambda, mu) never leave the closure and require a valid MPC Quorum Proof to decrypt.
 */
export interface HomomorphicKeyAuthority {
  getPublicKey(): HomomorphicPublicKey;
  decryptWithMpcQuorum(
    ciphertext: HomomorphicCiphertext,
    mpcProof: MpcQuorumCeremonyProof,
    verifyMpcProof: (proof: MpcQuorumCeremonyProof) => boolean,
  ): bigint;
  runBlindSelfTest(
    issueMpcProof: (digestSha3: string) => MpcQuorumCeremonyProof,
    verifyMpcProof: (proof: MpcQuorumCeremonyProof) => boolean,
  ): {
    verified: boolean;
    sampleInputs: [number, number];
    blindSumVerified: boolean;
    blindScaleVerified: boolean;
    elapsedMs: number;
  };
}

export function createHomomorphicKeyAuthority(primeBits = 256): HomomorphicKeyAuthority {
  let p = generatePrimeSync(primeBits, { bigint: true });
  let q = generatePrimeSync(primeBits, { bigint: true });
  while (q === p || gcdBigInt(p * q, (p - 1n) * (q - 1n)) !== 1n) {
    q = generatePrimeSync(primeBits, { bigint: true });
  }

  const n = p * q;
  const nSquared = n * n;
  const g = n + 1n;
  const lambda = lcmBigInt(p - 1n, q - 1n);

  // L(g^lambda mod n^2) = L((1 + lambda * n) mod n^2) = lambda mod n -> invert mod n
  const u = modPow(g, lambda, nSquared);
  const lOfU = (u - 1n) / n;
  const mu = modInverse(lOfU, n);

  // Clear prime factors once lambda & mu are derived
  p = 0n;
  q = 0n;

  const keyId = `paillier-${randomUUID().slice(0, 12)}`;
  const nHex = n.toString(16);
  const gHex = g.toString(16);
  const createdAt = new Date().toISOString();

  const publicKey: HomomorphicPublicKey = Object.freeze({
    keyId,
    scheme: 'Paillier-512-Additive-PHE',
    modulusBitLength: n.toString(2).length,
    nHex,
    gHex,
    publicKeyFingerprintSha3: sha3Hex(`${keyId}|${nHex}|${gHex}`),
    createdAt,
  });

  const privateHolder: InternalPaillierPrivateKey = {
    keyId,
    n,
    nSquared,
    g,
    lambda,
    mu,
    publicKey,
  };

  function decryptInternal(ciphertext: HomomorphicCiphertext): bigint {
    if (!ciphertext || ciphertext.keyId !== privateHolder.keyId) {
      throw new Error('Ciphertext does not belong to this Paillier authority.');
    }
    const c = BigInt('0x' + ciphertext.ciphertextHex);
    if (c <= 0n || c >= privateHolder.nSquared) {
      throw new Error('Ciphertext outside valid modulus domain.');
    }
    const uVal = modPow(c, privateHolder.lambda, privateHolder.nSquared);
    const lVal = (uVal - 1n) / privateHolder.n;
    return (lVal * privateHolder.mu) % privateHolder.n;
  }

  function decryptWithMpcQuorum(
    ciphertext: HomomorphicCiphertext,
    mpcProof: MpcQuorumCeremonyProof,
    verifyMpcProof: (proof: MpcQuorumCeremonyProof) => boolean,
  ): bigint {
    if (!mpcProof || !verifyMpcProof(mpcProof)) {
      throw new Error('Zero-Trust Refusal: Valid MPC Quorum Ceremony Proof is mandatory to decrypt homomorphic data.');
    }
    const expectedDigest = sha3Hex(`decrypt:${ciphertext.ciphertextId}:${ciphertext.ciphertextHex}`);
    if (mpcProof.messageDigestSha3 !== expectedDigest) {
      throw new Error('MPC Quorum Proof digest is not bound to this exact homomorphic ciphertext.');
    }
    return decryptInternal(ciphertext);
  }

  function runBlindSelfTest(
    issueMpcProof: (digestSha3: string) => MpcQuorumCeremonyProof,
    verifyMpcProof: (proof: MpcQuorumCeremonyProof) => boolean,
  ) {
    const startedNs = process.hrtime.bigint();
    const a = 1450000;
    const b = 825000;
    const ctA = encryptHomomorphicInteger(a, publicKey, 'self-test-a');
    const ctB = encryptHomomorphicInteger(b, publicKey, 'self-test-b');
    const blind = blindAggregateEncryptedValues({
      ciphertexts: [ctA, ctB],
      publicKey,
      scalarMultiplier: 2,
    });

    const digest = sha3Hex(
      `decrypt:${blind.aggregateCiphertext.ciphertextId}:${blind.aggregateCiphertext.ciphertextHex}`,
    );
    const proof = issueMpcProof(digest);
    const decrypted = decryptWithMpcQuorum(blind.aggregateCiphertext, proof, verifyMpcProof);
    const expected = BigInt((a + b) * 2);

    // Also confirm additive without scaling
    const sumOnly = homomorphicAddCiphertexts([ctA, ctB], publicKey);
    const sumDigest = sha3Hex(`decrypt:${sumOnly.ciphertextId}:${sumOnly.ciphertextHex}`);
    const sumProof = issueMpcProof(sumDigest);
    const decryptedSum = decryptWithMpcQuorum(sumOnly, sumProof, verifyMpcProof);

    const elapsedMs = Number((Number(process.hrtime.bigint() - startedNs) / 1_000_000).toFixed(4));
    return {
      verified: decrypted === expected && decryptedSum === BigInt(a + b),
      sampleInputs: [a, b] as [number, number],
      blindSumVerified: decryptedSum === BigInt(a + b),
      blindScaleVerified: decrypted === expected,
      elapsedMs,
    };
  }

  return {
    getPublicKey: () => publicKey,
    decryptWithMpcQuorum,
    runBlindSelfTest,
  };
}
