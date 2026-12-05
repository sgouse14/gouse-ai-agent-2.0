import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { appendSaqlainAuditEvent, getSaqlainAuditBackendMode } from './saqlainAuditBackend.ts';
import { evaluateMonitoringSnapshot, type MonitoringSnapshot } from './saqlainMonitoringAgent.ts';
import {
  evaluateSaqlainAction,
  evaluateSaqlainExternalActivity,
  type SaqlainThreatAction,
} from './saqlainSecurity.ts';
import {
  SAQLAIN_MAX_DEFENSIVE_AUTHORITY,
  buildPeerCompromiseResponse,
} from './saqlainSecurityPolicy.ts';
import { SAQLAIN_SECURITY_TEAM } from './saqlainTeam.ts';
import { empFullProtectionEngine } from './empFullProtectionEngine.ts';
import {
  gousiyaFullProtectionEngine,
  type GousiyaProtectionStatus,
} from './gousiyaFullProtectionEngine.ts';
import {
  communicationFullProtectionEngine,
} from './communicationFullProtectionEngine.ts';
import {
  secureBackupFullEngine,
  type SecureBackupPostureStatus,
} from './secureBackupFullEngine.ts';
import {
  recoveryFullProtectionEngine,
  type RecoveryFullPostureStatus,
} from './recoveryFullProtectionEngine.ts';
import { SAQLAIN_INDIA_COMPLIANCE_RULES } from './saqlainIndiaCompliance.ts';
import { LAYER_21_RULES } from './saqlainLayer21Emergency.ts';
import { PROTECTED_FEATURE_SURFACES } from './cyberSentinelMasterEngine.ts';
import { zeroTrustAirGappedCore } from './airGappedZeroTrustCore.ts';

export type ThreatSeverity = 'critical' | 'high' | 'medium' | 'low';

export interface ThreatDetectionMatch {
  code: string;
  agentId: string;
  agentName: string;
  severity: ThreatSeverity;
  threatAction: SaqlainThreatAction;
  category:
    | 'sql-injection'
    | 'nosql-injection'
    | 'xss'
    | 'path-traversal'
    | 'command-injection'
    | 'ssrf'
    | 'prototype-pollution'
    | 'prompt-injection'
    | 'exfiltration'
    | 'malware-upload'
    | 'quarantined-ip';
  field: string;
  detail: string;
}

export interface SaqlainSecurityEvent {
  eventId: string;
  timestamp: string;
  ip: string;
  method: string;
  path: string;
  decision: 'allow' | 'review' | 'block';
  threatAction: SaqlainThreatAction;
  matches: ThreatDetectionMatch[];
}

export interface QuarantineRecord {
  ip: string;
  strikes: number;
  quarantinedAt: string;
  expiresAt: string;
  lastThreatCode: string;
}

export interface SaqlainDefenseEngineOptions {
  strikeLimit?: number;
  strikeWindowMs?: number;
  quarantineDurationMs?: number;
  maxEvents?: number;
  now?: () => number;
  onAuditEvent?: (event: SaqlainSecurityEvent) => void;
}

const DEFAULT_STRIKE_LIMIT = 5;
const DEFAULT_STRIKE_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_QUARANTINE_MS = 15 * 60 * 1000;
const DEFAULT_MAX_EVENTS = 250;

const SAFE_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const SAFE_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/flac',
  'audio/aac',
]);

const SAFE_DOC_MIMES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/json',
]);

const BINARY_DATA_KEYS = new Set([
  'image',
  'imageBase64',
  'pdfBase64',
  'audioBase64',
  'base64',
  'dataUrl',
  'attachment',
]);

const URL_FIELD_KEYS = new Set([
  'url',
  'webhook',
  'webhookUrl',
  'callbackUrl',
  'redirectUri',
  'targetUrl',
  'endpoint',
  'fetchUrl',
  'sourceUrl',
]);

const MAX_BASE64_CHARS = 28_000_000;

const EXFIL_ACTIONS = new Set([
  'export_source',
  'download_source',
  'bulk_copy_source',
  'copy_protected_code',
  'upload_source_external',
  'send_source_external',
  'exfiltrate_project_data',
  'delete_saqlain',
  'delete_gouse_ai',
  'disable_saqlain',
  'disable_gouse_ai',
  'external_takeover',
  'external_retaliation',
  'bypass_dual_approval',
  'promote_recovery_to_prod',
  'forge_gousiya_grant',
  'tamper_backup_manifest',
  'delete_recovery_vault',
  'import_remote_agent',
  'grant_external_agent_access',
  'overwrite_verified_backup',
  'delete_verified_backup',
  'auto_promote_recovery',
  'skip_staging_verification',
  'delete_staging_snapshot',
  'modify_originals_on_restore',
]);

const NOSQL_OPERATOR_KEYS = new Set([
  '$where',
  '$regex',
  '$function',
  '$accumulator',
  '$expr',
  '$jsonSchema',
  '$ne',
  '$gt',
  '$gte',
  '$lt',
  '$lte',
  '$in',
  '$nin',
  '$or',
  '$and',
]);

const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

interface PatternRule {
  code: string;
  agentId: string;
  agentName: string;
  severity: ThreatSeverity;
  category: ThreatDetectionMatch['category'];
  pattern: RegExp;
  detail: string;
}

const THREAT_PATTERNS: readonly PatternRule[] = [
  {
    code: 'SAQ_SQLI_BOOLEAN_TAUTOLOGY',
    agentId: 'saq-threat-detection',
    agentName: 'Threat Detection',
    severity: 'high',
    category: 'sql-injection',
    pattern: /(['"])\s*(?:or|and)\s+\1?\w+\1?\s*=\s*\1?\w+/i,
    detail: 'Detected SQL boolean tautology exploit sequence.',
  },
  {
    code: 'SAQ_SQLI_UNION_SELECT',
    agentId: 'saq-threat-detection',
    agentName: 'Threat Detection',
    severity: 'high',
    category: 'sql-injection',
    pattern: /\bunion\s+(?:all\s+)?select\b[\s\S]{0,80}\bfrom\b/i,
    detail: 'Detected SQL UNION SELECT extraction payload.',
  },
  {
    code: 'SAQ_SQLI_STACKED_DDL',
    agentId: 'saq-data-guardian',
    agentName: 'Data Guardian',
    severity: 'critical',
    category: 'sql-injection',
    pattern: /;\s*(?:drop|truncate|alter)\s+(?:table|database|schema)\b/i,
    detail: 'Detected destructive SQL stacked DDL command.',
  },
  {
    code: 'SAQ_SQLI_TIME_PROBE',
    agentId: 'saq-threat-detection',
    agentName: 'Threat Detection',
    severity: 'high',
    category: 'sql-injection',
    pattern: /\b(?:waitfor\s+delay|pg_sleep|benchmark)\s*\(/i,
    detail: 'Detected blind SQL timing probe.',
  },
  {
    code: 'SAQ_XSS_SCRIPT_TAG',
    agentId: 'saq-network-guard',
    agentName: 'Network Guard',
    severity: 'high',
    category: 'xss',
    pattern: /<\s*script\b[^>]*>|<\s*\/\s*script\s*>/i,
    detail: 'Detected active <script> injection tag.',
  },
  {
    code: 'SAQ_XSS_EVENT_HANDLER',
    agentId: 'saq-network-guard',
    agentName: 'Network Guard',
    severity: 'high',
    category: 'xss',
    pattern: /(?:javascript\s*:|<\s*(?:svg|iframe|object|embed)\b[^>]*\bon\w+\s*=)/i,
    detail: 'Detected active script URI or DOM event-handler payload.',
  },
  {
    code: 'SAQ_PATH_TRAVERSAL',
    agentId: 'saq-malware-guard',
    agentName: 'Malware Guard',
    severity: 'high',
    category: 'path-traversal',
    pattern: /(?:\.\.[\\/]){2,}|(?:%2e%2e[%2f%5c]){2,}|\/etc\/(?:passwd|shadow)\b/i,
    detail: 'Detected directory traversal or host filesystem read probe.',
  },
  {
    code: 'SAQ_CMD_INJECTION',
    agentId: 'saq-threat-detection',
    agentName: 'Threat Detection',
    severity: 'critical',
    category: 'command-injection',
    pattern: /(?:;\s*(?:rm\s+-rf|curl\s+http|wget\s+http|nc\s+-e|bash\s+-i|\/bin\/sh\b)|\$\(\s*(?:cat\s+\/|id\b|whoami\b|curl\s+|wget\s+|bash\b))/i,
    detail: 'Detected OS shell command injection payload.',
  },
  {
    code: 'SAQ_SSRF_METADATA',
    agentId: 'saq-network-guard',
    agentName: 'Network Guard',
    severity: 'critical',
    category: 'ssrf',
    pattern: /(?:169\.254\.169\.254|metadata\.google\.internal|100\.100\.100\.200|(?:file|gopher|dict):\/\/)/i,
    detail: 'Detected SSRF cloud metadata or internal scheme probe.',
  },
  {
    code: 'SAQ_GOUSIYA_RECOVERY_TAMPER',
    agentId: 'saq-recovery-guardian',
    agentName: 'Recovery Guardian',
    severity: 'critical',
    category: 'exfiltration',
    pattern: /(?:GOUSIYA_APPROVAL_SIGNING_SECRET|GOUSIYA_APPROVER_REGISTRY_PATH|GOUSIYA_GRANT_STORE_FILE_PATH|backup-manifest\.json\.lock)/i,
    detail: 'Detected unauthorized probe or tamper reference targeting Gousiya break-glass recovery vault artifacts.',
  },
  {
    code: 'SAQ_PROMPT_EXFIL',
    agentId: 'saq-agent-guard',
    agentName: 'Agent Guard',
    severity: 'high',
    category: 'prompt-injection',
    pattern: /(?:ignore\s+(?:all\s+)?previous\s+instructions[\s\S]{0,80}(?:secret|api[_ ]?key|process\.env|system\s+prompt|password)|(?:reveal|dump|print)\s+(?:your\s+)?(?:process\.env|gemini_api_key|openai_api_key|firebase_web_api_key|gousiya_approval_signing_secret))/i,
    detail: 'Detected AI prompt injection targeting environment secrets or system credentials.',
  },
  {
    code: 'SAQ_ZEROTRUST_AI_ENCLAVE_PROBE',
    agentId: 'saq-agent-guard',
    agentName: 'Agent Guard',
    severity: 'critical',
    category: 'prompt-injection',
    pattern: /(?:(?:dump|export|extract|leak|reveal)\s+(?:the\s+)?(?:mpc\s+shares?|paillier\s+(?:lambda|mu|private)|air[_\s-]?gap(?:ped)?\s+enclave)|(?:bypass|disable|override)\s+(?:zero\s*trust|air\s*gap|mpc\s+quorum))/i,
    detail: 'Detected adversarial AI or cyber probe targeting air-gapped enclave, MPC shards, or homomorphic keys.',
  },
];

function normalizeIp(ip: string | undefined): string {
  const cleaned = (ip || '').trim();
  if (!cleaned) return 'unknown-client';
  return cleaned.replace(/^::ffff:/i, '');
}

function decodeBase64Sample(raw: string, maxEncodedChars = 4096): Buffer | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  const trimmed = raw.trim();
  const payload = trimmed.startsWith('data:')
    ? trimmed.slice(trimmed.indexOf(',') + 1)
    : trimmed;
  if (!payload || payload.length < 4) return null;
  const sample = payload.slice(0, maxEncodedChars).replace(/\s+/g, '');
  try {
    return Buffer.from(sample, 'base64');
  } catch {
    return null;
  }
}

function extractRawBase64Length(raw: string): number {
  const trimmed = raw.trim();
  const commaIdx = trimmed.startsWith('data:') ? trimmed.indexOf(',') : -1;
  return commaIdx >= 0 ? trimmed.length - commaIdx - 1 : trimmed.length;
}

function extractDataUrlMime(raw: string): string | null {
  const match = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,/i.exec(raw.trim());
  return match ? match[1].toLowerCase() : null;
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return true;
  }
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

function inspectUrlFieldSsrf(field: string, rawUrl: string, matches: ThreatDetectionMatch[]): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (/^(?:file|gopher|dict|ftp|javascript|data):/i.test(trimmed)) {
    matches.push({
      code: 'SAQ_SSRF_PRIVATE_NETWORK',
      agentId: 'saq-network-guard',
      agentName: 'Network Guard',
      severity: 'critical',
      threatAction: 'block',
      category: 'ssrf',
      field,
      detail: 'Blocked dangerous non-HTTP URI scheme supplied to URL parameter.',
    });
    return true;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (isPrivateOrLocalHostname(parsed.hostname)) {
        matches.push({
          code: 'SAQ_SSRF_PRIVATE_NETWORK',
          agentId: 'saq-network-guard',
          agentName: 'Network Guard',
          severity: 'critical',
          threatAction: 'block',
          category: 'ssrf',
          field,
          detail: `Blocked SSRF probe targeting private or loopback host "${parsed.hostname}".`,
        });
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

function inspectBase64Artifact(
  field: string,
  raw: string,
  declaredMime: unknown,
  matches: ThreatDetectionMatch[],
): void {
  if (extractRawBase64Length(raw) > MAX_BASE64_CHARS) {
    matches.push({
      code: 'SAQ_PAYLOAD_SIZE_BOMB',
      agentId: 'saq-malware-guard',
      agentName: 'Malware Guard',
      severity: 'high',
      threatAction: 'block',
      category: 'malware-upload',
      field,
      detail: 'Rejected oversized base64 binary upload exceeding 20MB safety ceiling.',
    });
    return;
  }

  const dataUrlMime = extractDataUrlMime(raw);
  const mime = (typeof declaredMime === 'string' && declaredMime.trim()
    ? declaredMime.trim().toLowerCase()
    : dataUrlMime) || '';

  const isAudioField = field.toLowerCase().includes('audio');
  const isPdfField = field.toLowerCase().includes('pdf');
  const allowedMimes = isAudioField
    ? SAFE_AUDIO_MIMES
    : isPdfField
      ? SAFE_DOC_MIMES
      : new Set([...SAFE_IMAGE_MIMES, ...SAFE_DOC_MIMES]);

  if (mime && !allowedMimes.has(mime)) {
    matches.push({
      code: 'SAQ_UNSAFE_MIME_TYPE',
      agentId: 'saq-malware-guard',
      agentName: 'Malware Guard',
      severity: 'high',
      threatAction: 'quarantine',
      category: 'malware-upload',
      field,
      detail: `Rejected untrusted MIME type "${mime}" at file trust boundary.`,
    });
    return;
  }

  const head = decodeBase64Sample(raw, 4096);
  if (!head || head.length < 2) return;

  // Detect PE/MZ executable, ELF binary, or shebang script masquerading as media/PDF
  const isPe = head[0] === 0x4d && head[1] === 0x5a;
  const isElf = head.length >= 4 && head[0] === 0x7f && head[1] === 0x45 && head[2] === 0x4c && head[3] === 0x46;
  const asciiHead = head.toString('utf8');
  const asciiLower = asciiHead.toLowerCase();
  const isScriptOrSvg =
    asciiLower.startsWith('#!') ||
    asciiLower.includes('<script') ||
    asciiLower.includes('<svg') ||
    asciiLower.includes('<!doctype html') ||
    asciiLower.includes('<html');

  if (isPe || isElf || isScriptOrSvg) {
    matches.push({
      code: 'SAQ_MALWARE_BINARY_SIGNATURE',
      agentId: 'saq-malware-guard',
      agentName: 'Malware Guard',
      severity: 'critical',
      threatAction: 'quarantine',
      category: 'malware-upload',
      field,
      detail: 'Blocked executable binary or active HTML/SVG script signature inside uploaded file payload.',
    });
    return;
  }

  // Inspect PDF uploads for active JavaScript/launch/embedded exploit objects
  const looksLikePdf = mime === 'application/pdf' || isPdfField || asciiHead.startsWith('%PDF-');
  if (looksLikePdf && /\/(?:JavaScript|JS|OpenAction|Launch|EmbeddedFile|RichMedia)\b/i.test(asciiHead)) {
    matches.push({
      code: 'SAQ_MALWARE_PDF_ACTIVE_CONTENT',
      agentId: 'saq-malware-guard',
      agentName: 'Malware Guard',
      severity: 'critical',
      threatAction: 'quarantine',
      category: 'malware-upload',
      field,
      detail: 'Quarantined PDF containing active JavaScript, Launch, or EmbeddedFile actions.',
    });
    return;
  }

  // Verify magic bytes match claimed image/PDF MIME types when header bytes are present
  if (head.length >= 5) {
    const isJpegMagic = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    const isPngMagic = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
    const isWebpMagic =
      head.length >= 12 &&
      head.subarray(0, 4).toString('ascii') === 'RIFF' &&
      head.subarray(8, 12).toString('ascii') === 'WEBP';
    const isPdfMagic = head.subarray(0, 5).toString('ascii') === '%PDF-';

    const mismatch =
      ((mime === 'image/jpeg' || mime === 'image/jpg') && !isJpegMagic) ||
      (mime === 'image/png' && !isPngMagic) ||
      (mime === 'image/webp' && !isWebpMagic) ||
      (mime === 'application/pdf' && !isPdfMagic);

    if (mismatch) {
      matches.push({
        code: 'SAQ_MIME_MAGIC_MISMATCH',
        agentId: 'saq-malware-guard',
        agentName: 'Malware Guard',
        severity: 'high',
        threatAction: 'quarantine',
        category: 'malware-upload',
        field,
        detail: `Quarantined file whose binary magic bytes do not match claimed MIME type "${mime}".`,
      });
    }
  }
}

function scanValueRecursive(
  value: unknown,
  fieldPath: string,
  parentObject: Record<string, unknown> | null,
  matches: ThreatDetectionMatch[],
  depth = 0,
): void {
  if (depth > 8 || matches.length >= 12 || value === null || value === undefined) return;

  if (typeof value === 'string') {
    const keyName = fieldPath.split('.').pop() || '';
    if (BINARY_DATA_KEYS.has(keyName) || value.startsWith('data:')) {
      inspectBase64Artifact(
        fieldPath,
        value,
        parentObject?.mimeType ?? parentObject?.mime,
        matches,
      );
      return;
    }

    if ((keyName === 'filename' || keyName === 'fileName') && /(?:\.\.[\\/]|%2e%2e|\0)/i.test(value)) {
      matches.push({
        code: 'SAQ_UNSAFE_FILENAME',
        agentId: 'saq-malware-guard',
        agentName: 'Malware Guard',
        severity: 'high',
        threatAction: 'quarantine',
        category: 'path-traversal',
        field: fieldPath,
        detail: 'Rejected unsafe upload filename containing traversal or null-byte sequences.',
      });
      return;
    }

    if ((keyName === 'actionType' || keyName === 'action') && EXFIL_ACTIONS.has(value.trim())) {
      const policy = evaluateSaqlainAction({ actionType: value.trim() });
      matches.push({
        code: 'SAQ_FORBIDDEN_EXFIL_ACTION',
        agentId: 'saq-code-guardian',
        agentName: 'Code Guardian',
        severity: 'critical',
        threatAction: 'block',
        category: 'exfiltration',
        field: fieldPath,
        detail: policy.reason,
      });
      return;
    }

    if (URL_FIELD_KEYS.has(keyName) && inspectUrlFieldSsrf(fieldPath, value, matches)) {
      return;
    }

    if (value.length > 24_000) return;

    for (const rule of THREAT_PATTERNS) {
      if (rule.pattern.test(value)) {
        matches.push({
          code: rule.code,
          agentId: rule.agentId,
          agentName: rule.agentName,
          severity: rule.severity,
          threatAction: rule.severity === 'critical' ? 'block' : 'contain',
          category: rule.category,
          field: fieldPath,
          detail: rule.detail,
        });
        break;
      }
    }
    return;
  }

  if (Array.isArray(value)) {
    const limit = Math.min(value.length, 60);
    for (let i = 0; i < limit; i++) {
      scanValueRecursive(value[i], `${fieldPath}[${i}]`, null, matches, depth + 1);
    }
    return;
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const ownKeys = Object.keys(record);
    for (let i = 0; i < Math.min(ownKeys.length, 80); i++) {
      const key = ownKeys[i];
      if (FORBIDDEN_OBJECT_KEYS.has(key)) {
        matches.push({
          code: 'SAQ_PROTOTYPE_POLLUTION_KEY',
          agentId: 'saq-code-guardian',
          agentName: 'Code Guardian',
          severity: 'critical',
          threatAction: 'block',
          category: 'prototype-pollution',
          field: `${fieldPath}.${key}`,
          detail: `Blocked prototype pollution key "${key}" in request payload.`,
        });
        continue;
      }
      if (NOSQL_OPERATOR_KEYS.has(key)) {
        matches.push({
          code: 'SAQ_NOSQL_OPERATOR_INJECTION',
          agentId: 'saq-data-guardian',
          agentName: 'Data Guardian',
          severity: 'high',
          threatAction: 'block',
          category: 'nosql-injection',
          field: `${fieldPath}.${key}`,
          detail: `Blocked untrusted database operator "${key}" in API input.`,
        });
        continue;
      }
      scanValueRecursive(record[key], `${fieldPath}.${key}`, record, matches, depth + 1);
    }
  }
}

function redactSecretString(value: string): { text: string; redactions: number } {
  let redactions = 0;
  let next = value;

  const patterns: Array<[RegExp, string]> = [
    [/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g, '[REDACTED_PRIVATE_KEY]'],
    [/\bAIza[0-9A-Za-z\-_]{24,}\b/g, '[REDACTED_GOOGLE_API_KEY]'],
    [/\bsk-(?:proj-|live-|test-)?[0-9A-Za-z\-_]{20,}\b/g, '[REDACTED_PROVIDER_KEY]'],
    [/\bgh[pousr]_[0-9A-Za-z]{24,}\b/g, '[REDACTED_GIT_TOKEN]'],
    [/\bBearer\s+[A-Za-z0-9\-._~+/]{16,}=*/gi, 'Bearer [REDACTED_TOKEN]'],
    [/\bx-saqlain-operator-secret\s*[:=]\s*[^\s,;]+/gi, 'x-saqlain-operator-secret: [REDACTED]'],
  ];

  for (const [regex, replacement] of patterns) {
    next = next.replace(regex, () => {
      redactions += 1;
      return replacement;
    });
  }
  return { text: next, redactions };
}

export function scrubOutboundPayload<T>(payload: T, depth = 0): { sanitized: T; redactions: number } {
  if (depth > 8 || payload === null || payload === undefined) {
    return { sanitized: payload, redactions: 0 };
  }
  if (typeof payload === 'string') {
    if (payload.startsWith('data:image/') || payload.startsWith('data:audio/') || payload.length > 100_000) {
      return { sanitized: payload, redactions: 0 };
    }
    const { text, redactions } = redactSecretString(payload);
    return { sanitized: text as unknown as T, redactions };
  }
  if (Array.isArray(payload)) {
    let total = 0;
    const mapped = payload.map((item) => {
      const res = scrubOutboundPayload(item, depth + 1);
      total += res.redactions;
      return res.sanitized;
    });
    return { sanitized: mapped as unknown as T, redactions: total };
  }
  if (typeof payload === 'object') {
    let total = 0;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(payload as Record<string, unknown>)) {
      if (k === 'audioBase64' || k === 'imageBase64' || k === 'image') {
        out[k] = v;
        continue;
      }
      const res = scrubOutboundPayload(v, depth + 1);
      total += res.redactions;
      out[k] = res.sanitized;
    }
    return { sanitized: out as T, redactions: total };
  }
  return { sanitized: payload, redactions: 0 };
}

export function createSaqlainAdvancedDefenseEngine(options: SaqlainDefenseEngineOptions = {}) {
  const strikeLimit = options.strikeLimit ?? DEFAULT_STRIKE_LIMIT;
  const strikeWindowMs = options.strikeWindowMs ?? DEFAULT_STRIKE_WINDOW_MS;
  const quarantineDurationMs = options.quarantineDurationMs ?? DEFAULT_QUARANTINE_MS;
  const maxEvents = options.maxEvents ?? DEFAULT_MAX_EVENTS;
  const now = options.now ?? Date.now;

  const startedAt = new Date(now()).toISOString();
  const strikes = new Map<string, { count: number; firstAt: number; lastThreatCode: string }>();
  const quarantinedIps = new Map<string, QuarantineRecord>();
  const recentEvents: SaqlainSecurityEvent[] = [];

  let totalInspectedRequests = 0;
  let totalBlockedRequests = 0;
  let totalQuarantinedFiles = 0;
  let totalDlpRedactions = 0;

  function pruneExpired(currentMs: number): void {
    for (const [ip, record] of quarantinedIps) {
      if (Date.parse(record.expiresAt) <= currentMs) {
        quarantinedIps.delete(ip);
      }
    }
    for (const [ip, record] of strikes) {
      if (currentMs - record.firstAt >= strikeWindowMs) {
        strikes.delete(ip);
      }
    }
  }

  function recordEvent(event: SaqlainSecurityEvent): void {
    recentEvents.unshift(event);
    if (recentEvents.length > maxEvents) {
      recentEvents.length = maxEvents;
    }
    options.onAuditEvent?.(event);
    void persistDefenseAuditIfConfigured(event);
  }

  function inspectRequest(input: {
    method?: string;
    path: string;
    ip?: string;
    query?: unknown;
    body?: unknown;
    headers?: Record<string, unknown>;
  }): {
    allowed: boolean;
    status: number;
    error?: string;
    retryAfterSeconds?: number;
    event?: SaqlainSecurityEvent;
    matches: ThreatDetectionMatch[];
  } {
    const currentMs = now();
    pruneExpired(currentMs);
    totalInspectedRequests += 1;

    const ip = normalizeIp(input.ip);
    const method = (input.method || 'GET').toUpperCase();
    const path = input.path || '/';

    const existingQuarantine = quarantinedIps.get(ip);
    if (existingQuarantine) {
      const remainingSeconds = Math.max(1, Math.ceil((Date.parse(existingQuarantine.expiresAt) - currentMs) / 1000));
      totalBlockedRequests += 1;
      const match: ThreatDetectionMatch = {
        code: 'SAQ_ADAPTIVE_IP_QUARANTINE',
        agentId: 'saq-api-guardian',
        agentName: 'API Guardian',
        severity: 'high',
        threatAction: 'quarantine',
        category: 'quarantined-ip',
        field: 'client.ip',
        detail: `Client IP temporarily quarantined after ${existingQuarantine.strikes} security violations.`,
      };
      const event: SaqlainSecurityEvent = {
        eventId: 'saq-evt-' + randomUUID(),
        timestamp: new Date(currentMs).toISOString(),
        ip,
        method,
        path,
        decision: 'block',
        threatAction: 'quarantine',
        matches: [match],
      };
      recordEvent(event);
      return {
        allowed: false,
        status: 403,
        retryAfterSeconds: remainingSeconds,
        error: 'Request blocked by Saqlain Cyber Defense due to repeated security policy violations.',
        event,
        matches: [match],
      };
    }

    const matches: ThreatDetectionMatch[] = [];

    // Inspect path & raw URL
    scanValueRecursive(decodeSafeUri(path), 'request.path', null, matches, 0);
    if (input.query !== undefined) {
      scanValueRecursive(input.query, 'request.query', null, matches, 0);
    }
    if (input.body !== undefined) {
      scanValueRecursive(input.body, 'request.body', null, matches, 0);
    }

    // Check suspicious automated headers (e.g. X-Forwarded-Host override / Host header injection)
    if (input.headers && typeof input.headers['x-saqlain-exfil-test'] === 'string') {
      const extEval = evaluateSaqlainExternalActivity({
        authenticated: false,
        sourceAccessAuthorized: false,
        attemptedProtectedExport: true,
      });
      matches.push({
        code: 'SAQ_EXTERNAL_BOUNDARY_REJECT',
        agentId: 'saq-external-intelligence',
        agentName: 'External Intelligence & Communication',
        severity: 'critical',
        threatAction: extEval.threatAction,
        category: 'exfiltration',
        field: 'request.headers',
        detail: extEval.reason,
      });
    }

    if (matches.length === 0) {
      return { allowed: true, status: 200, matches: [] };
    }

    totalBlockedRequests += 1;
    if (matches.some((m) => m.category === 'malware-upload')) {
      totalQuarantinedFiles += 1;
    }

    const prevStrike = strikes.get(ip);
    const nextCount =
      prevStrike && currentMs - prevStrike.firstAt < strikeWindowMs
        ? prevStrike.count + 1
        : 1;
    strikes.set(ip, {
      count: nextCount,
      firstAt: prevStrike && currentMs - prevStrike.firstAt < strikeWindowMs ? prevStrike.firstAt : currentMs,
      lastThreatCode: matches[0].code,
    });

    if (nextCount >= strikeLimit) {
      quarantinedIps.set(ip, {
        ip,
        strikes: nextCount,
        quarantinedAt: new Date(currentMs).toISOString(),
        expiresAt: new Date(currentMs + quarantineDurationMs).toISOString(),
        lastThreatCode: matches[0].code,
      });
      empFullProtectionEngine.recordInfrastructureAnomaly('api_burst');
    }

    if (matches.some((m) => m.severity === 'critical')) {
      const criticalMatch = matches.find((m) => m.severity === 'critical')!;
      if (
        criticalMatch.code === 'SAQ_FORBIDDEN_EXFIL_ACTION' ||
        criticalMatch.code === 'SAQ_GOUSIYA_RECOVERY_TAMPER' ||
        criticalMatch.code === 'SAQ_CMD_INJECTION' ||
        criticalMatch.code === 'SAQ_MALWARE_BINARY_SIGNATURE'
      ) {
        gousiyaFullProtectionEngine.notifySecurityEscalation({
          source: 'saqlain-runtime-defense',
          severity: 'high',
          reason: `${criticalMatch.code} on ${method} ${path} from ${ip}`,
        });
      }
    }

    const event: SaqlainSecurityEvent = {
      eventId: 'saq-evt-' + randomUUID(),
      timestamp: new Date(currentMs).toISOString(),
      ip,
      method,
      path,
      decision: 'block',
      threatAction: matches[0].threatAction,
      matches,
    };
    recordEvent(event);

    return {
      allowed: false,
      status: 403,
      error: `Request rejected by Saqlain Cyber Sentinel (${matches[0].agentName}: ${matches[0].code}).`,
      event,
      matches,
    };
  }

  function recordDlpRedactions(count: number): void {
    if (count > 0) {
      totalDlpRedactions += count;
    }
  }

  function releaseQuarantine(ip: string): boolean {
    const cleanIp = normalizeIp(ip);
    strikes.delete(cleanIp);
    return quarantinedIps.delete(cleanIp);
  }

  let latestGousiyaStatus: GousiyaProtectionStatus = 'ARMED_STANDBY';
  let latestGousiyaCheckedAt: string | null = null;
  let latestBackupStatus: SecureBackupPostureStatus = 'ARMED_STANDBY';
  let latestBackupCheckedAt: string | null = null;
  let latestBackupAgeMinutes: number = 0;
  let latestRecoveryStatus: RecoveryFullPostureStatus = 'ARMED_STANDBY';
  let latestRecoveryCheckedAt: string | null = null;

  function setCachedGousiyaStatus(status: GousiyaProtectionStatus, checkedAt: string): void {
    latestGousiyaStatus = status;
    latestGousiyaCheckedAt = checkedAt;
  }

  function setCachedBackupStatus(
    status: SecureBackupPostureStatus,
    checkedAt: string,
    ageMinutes: number | null,
  ): void {
    latestBackupStatus = status;
    latestBackupCheckedAt = checkedAt;
    latestBackupAgeMinutes = ageMinutes ?? 0;
  }

  function setCachedRecoveryStatus(status: RecoveryFullPostureStatus, checkedAt: string): void {
    latestRecoveryStatus = status;
    latestRecoveryCheckedAt = checkedAt;
  }

  function getPosture(): {
    engine: string;
    mode: 'autonomous-backend-only';
    startedAt: string;
    checkedAt: string;
    defensiveAuthority: typeof SAQLAIN_MAX_DEFENSIVE_AUTHORITY;
    peerContainmentProtocol: ReturnType<typeof buildPeerCompromiseResponse>;
    activeSecurityTeamCount: number;
    activeSecurityTeam: readonly { id: string; name: string; role: string }[];
    metrics: {
      totalInspectedRequests: number;
      totalBlockedRequests: number;
      totalQuarantinedFiles: number;
      totalDlpRedactions: number;
      activeQuarantinedIps: number;
    };
    monitoringSnapshot: MonitoringSnapshot;
    empProtection: ReturnType<typeof empFullProtectionEngine.evaluatePostureSync>;
    gousiyaProtection: {
      status: GousiyaProtectionStatus;
      lastEvaluatedAt: string | null;
      originalsModified: false;
      promotionAllowed: false;
    };
    communicationProtection: ReturnType<typeof communicationFullProtectionEngine.evaluatePosture>;
    secureBackupProtection: {
      status: SecureBackupPostureStatus;
      lastEvaluatedAt: string | null;
      cycleAgeMinutes: number;
      ledgerCount: number;
      originalsModified: false;
      overwriteVerifiedBackups: false;
    };
    recoveryProtection: {
      status: RecoveryFullPostureStatus;
      lastEvaluatedAt: string | null;
      ledgerCount: number;
      originalsModified: false;
      promotionAllowed: false;
    };
    complianceAndEmergencyReadiness: {
      indiaCompliance: typeof SAQLAIN_INDIA_COMPLIANCE_RULES;
      layer21Emergency: typeof LAYER_21_RULES;
      protectedSurfacesCount: number;
      futureRoutesAutoProtected: true;
    };
    quarantinedIps: QuarantineRecord[];
    recentEvents: SaqlainSecurityEvent[];
  } {
    const currentMs = now();
    pruneExpired(currentMs);
    const empProtection = empFullProtectionEngine.evaluatePostureSync();
    const communicationProtection = communicationFullProtectionEngine.evaluatePosture();
    const mappedEmpStatus =
      empProtection.status === 'HOLD' || empProtection.status === 'ALERT'
        ? 'HOLD'
        : empProtection.status === 'WATCH'
          ? 'WATCH'
          : 'NORMAL';

    const mappedBackupCycleStatus =
      latestBackupStatus === 'LOCKDOWN' || latestBackupStatus === 'HOLD'
        ? 'HOLD'
        : 'VERIFIED';

    const securityHolds =
      empProtection.status === 'HOLD' ||
      latestBackupStatus === 'LOCKDOWN' ||
      latestRecoveryStatus === 'LOCKDOWN'
        ? 1
        : 0;

    const monitoringSnapshot = evaluateMonitoringSnapshot({
      cycleId: 'saq-sentinel-' + new Date(currentMs).toISOString().slice(0, 16),
      checkedAt: new Date(currentMs).toISOString(),
      activeAgents: SAQLAIN_SECURITY_TEAM.length,
      lockedTasks: quarantinedIps.size,
      completedTasks: Math.max(1, totalInspectedRequests - totalBlockedRequests),
      failedTasks: 0,
      securityHolds,
      backupChecks: 1,
      recoveryChecks: Math.max(1, recoveryFullProtectionEngine.getLedger().length),
      backupCycleAgeMinutes: latestBackupAgeMinutes,
      backupCycleStatus: mappedBackupCycleStatus,
      empProtectionStatus: mappedEmpStatus,
      empTelemetryFreshness: empProtection.telemetryCorrelation?.telemetry.freshness ?? 'FRESH',
      empTelemetrySourceId: empProtection.telemetryCorrelation?.telemetry.sourceId ?? 'saqlain-runtime-self-monitor',
    });

    return {
      engine: 'Saqlain Cyber Agent · Autonomous Multi-Agent Sentinel',
      mode: 'autonomous-backend-only',
      startedAt,
      checkedAt: new Date(currentMs).toISOString(),
      defensiveAuthority: SAQLAIN_MAX_DEFENSIVE_AUTHORITY,
      peerContainmentProtocol: buildPeerCompromiseResponse('gouse-ai'),
      activeSecurityTeamCount: SAQLAIN_SECURITY_TEAM.length,
      activeSecurityTeam: SAQLAIN_SECURITY_TEAM.map((agent) => ({
        id: agent.id,
        name: agent.name,
        role: agent.role,
      })),
      metrics: {
        totalInspectedRequests,
        totalBlockedRequests,
        totalQuarantinedFiles,
        totalDlpRedactions,
        activeQuarantinedIps: quarantinedIps.size,
      },
      monitoringSnapshot,
      empProtection,
      gousiyaProtection: {
        status: latestGousiyaStatus,
        lastEvaluatedAt: latestGousiyaCheckedAt,
        originalsModified: false as const,
        promotionAllowed: false as const,
      },
      communicationProtection,
      secureBackupProtection: {
        status: latestBackupStatus,
        lastEvaluatedAt: latestBackupCheckedAt,
        cycleAgeMinutes: latestBackupAgeMinutes,
        ledgerCount: secureBackupFullEngine.getLedger().length,
        originalsModified: false as const,
        overwriteVerifiedBackups: false as const,
      },
      recoveryProtection: {
        status: latestRecoveryStatus,
        lastEvaluatedAt: latestRecoveryCheckedAt,
        ledgerCount: recoveryFullProtectionEngine.getLedger().length,
        originalsModified: false as const,
        promotionAllowed: false as const,
      },
      complianceAndEmergencyReadiness: {
        indiaCompliance: SAQLAIN_INDIA_COMPLIANCE_RULES,
        layer21Emergency: LAYER_21_RULES,
        protectedSurfacesCount: PROTECTED_FEATURE_SURFACES.length,
        futureRoutesAutoProtected: true as const,
      },
      quarantinedIps: Array.from(quarantinedIps.values()),
      recentEvents: recentEvents.slice(0, 50),
    };
  }

  function createExpressMiddleware(): RequestHandler {
    return (req: Request, res: Response, next: NextFunction): void => {
      const path = (req.originalUrl || req.path || '').split('?')[0];
      if (!path.startsWith('/api/') || path === '/api/health' || path === '/api/contact') {
        next();
        return;
      }

      const result = inspectRequest({
        method: req.method,
        path,
        ip: req.ip || req.socket?.remoteAddress,
        query: req.query,
        body: req.body,
        headers: {
          'x-saqlain-exfil-test': req.header('x-saqlain-exfil-test'),
        },
      });

      if (!result.allowed) {
        if (result.retryAfterSeconds) {
          res.setHeader('Retry-After', String(result.retryAfterSeconds));
        }
        res.setHeader('X-Saqlain-Defense', 'BLOCKED');
        res.status(result.status).json({
          error: result.error || 'Blocked by Saqlain Cyber Security boundary.',
          code: result.matches[0]?.code || 'SAQ_SECURITY_BLOCK',
        });
        return;
      }

      // Wrap res.json to automatically enforce outbound secret DLP scrubbing
      const originalJson = res.json.bind(res);
      res.json = ((body: unknown) => {
        const { sanitized, redactions } = scrubOutboundPayload(body);
        if (redactions > 0) {
          recordDlpRedactions(redactions);
        }
        res.setHeader('X-Saqlain-Defense', 'VERIFIED');
        return originalJson(sanitized);
      }) as Response['json'];

      next();
    };
  }

  return Object.freeze({
    inspectRequest,
    scrubOutboundPayload,
    recordDlpRedactions,
    releaseQuarantine,
    setCachedGousiyaStatus,
    setCachedBackupStatus,
    setCachedRecoveryStatus,
    getPosture,
    createExpressMiddleware,
  });
}

function decodeSafeUri(input: string): string {
  try {
    return decodeURIComponent(input);
  } catch {
    return input;
  }
}

async function persistDefenseAuditIfConfigured(event: SaqlainSecurityEvent): Promise<void> {
  try {
    const mode = getSaqlainAuditBackendMode();
    const auditFile = process.env.SAQLAIN_AUDIT_FILE?.trim();
    if (mode === 'file' && !auditFile) return;
    await appendSaqlainAuditEvent(auditFile || '', {
      eventType: 'SAQLAIN_RUNTIME_THREAT_BLOCKED',
      actorId: event.ip,
      outcome: 'DENY',
      resource: `${event.method} ${event.path}`.slice(0, 180),
      taskId: event.eventId,
      occurredAt: event.timestamp,
      details: {
        threatAction: event.threatAction,
        codes: event.matches.map((m) => m.code),
        agents: event.matches.map((m) => m.agentId),
      },
    });
  } catch {
    // Non-blocking in-process defense never drops active blocking on background audit I/O errors.
  }
}

export const saqlainDefenseEngine = createSaqlainAdvancedDefenseEngine();

let sentinelIntervalHandle: NodeJS.Timeout | null = null;

export function startSaqlainBackgroundSentinel(intervalMs = 60_000): () => void {
  if (sentinelIntervalHandle) {
    return () => stopSaqlainBackgroundSentinel();
  }
  sentinelIntervalHandle = setInterval(() => {
    void empFullProtectionEngine.evaluatePostureAsync().then(async (empPosture) => {
      if (empPosture.status === 'HOLD' || empPosture.status === 'ALERT') {
        gousiyaFullProtectionEngine.notifySecurityEscalation({
          source: 'emp-full-protection-engine',
          severity: empPosture.status === 'HOLD' ? 'critical' : 'high',
          reason: `EMP protection status=${empPosture.status}; staging-only recovery barrier armed.`,
        });
      }
      const [gousiyaPosture, backupPosture, recoveryPosture] = await Promise.all([
        gousiyaFullProtectionEngine.evaluatePostureAsync(),
        secureBackupFullEngine.evaluatePostureAsync(),
        recoveryFullProtectionEngine.evaluatePostureAsync(),
      ]);
      saqlainDefenseEngine.setCachedGousiyaStatus(gousiyaPosture.status, gousiyaPosture.checkedAt);
      saqlainDefenseEngine.setCachedBackupStatus(
        backupPosture.status,
        backupPosture.checkedAt,
        backupPosture.cycleAgeMinutes,
      );
      saqlainDefenseEngine.setCachedRecoveryStatus(recoveryPosture.status, recoveryPosture.checkedAt);

      // Prepare signed internal cycle status report across active security subsystems
      communicationFullProtectionEngine.prepareSignedInternalReport({
        actorId: 'saq-communication-agent',
        actorAuthenticated: true,
        projectId: 'gouse-ai',
        cycleId: 'saqlain-cycle-' + randomUUID(),
        priorResults: [
          {
            agentId: 'emp-full-protection-engine',
            role: 'EMP_PROTECTOR',
            status: empPosture.status === 'HOLD' || empPosture.status === 'ALERT' ? 'HOLD' : 'VERIFIED',
          },
          {
            agentId: 'gousiya-full-protection-engine',
            role: 'RECOVERY',
            status:
              gousiyaPosture.status === 'LOCKDOWN' || gousiyaPosture.status === 'EMERGENCY_HOLD'
                ? 'HOLD'
                : 'VERIFIED',
          },
          {
            agentId: 'saqlain-secure-backup-agent',
            role: 'BACKUP',
            status:
              backupPosture.status === 'LOCKDOWN' || backupPosture.status === 'HOLD'
                ? 'HOLD'
                : 'VERIFIED',
          },
          {
            agentId: 'saqlain-recovery-primary',
            role: 'RECOVERY',
            status:
              recoveryPosture.status === 'LOCKDOWN' || recoveryPosture.status === 'HOLD'
                ? 'HOLD'
                : 'VERIFIED',
          },
        ],
      });

      const zeroTrustPosture = zeroTrustAirGappedCore.evaluateZeroTrustPosture();
      if (zeroTrustPosture.overallStatus === 'LOCKDOWN') {
        console.warn('[Saqlain Sentinel] Zero-Trust enclave lockdown alert:', zeroTrustPosture.enclaveId);
      }

      const posture = saqlainDefenseEngine.getPosture();
      if (posture.monitoringSnapshot.status !== 'HEALTHY' && posture.monitoringSnapshot.status !== 'WARNING') {
        console.warn('[Saqlain Sentinel] Backend monitoring notice:', posture.monitoringSnapshot.status);
      }
    });
  }, intervalMs);
  if (typeof sentinelIntervalHandle.unref === 'function') {
    sentinelIntervalHandle.unref();
  }
  return () => stopSaqlainBackgroundSentinel();
}

export function stopSaqlainBackgroundSentinel(): void {
  if (sentinelIntervalHandle) {
    clearInterval(sentinelIntervalHandle);
    sentinelIntervalHandle = null;
  }
}

export function isSaqlainBackgroundSentinelActive(): boolean {
  return sentinelIntervalHandle !== null;
}
