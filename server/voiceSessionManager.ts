/**
 * Real-time Voice Session State Manager & Persona Prompt Builder for Alvi Group.
 * Full TypeScript runtime counterpart to gouse_ai/voice_session.py and gouse_ai/prompts.py,
 * powering multi-turn real-time calls across Express, Vite middleware, and NaturalVoiceChatDrawer.
 */

export type VoiceAgentId = 'gouse' | 'ghousia';

export type VoiceSessionLanguage =
  | 'auto'
  | 'English'
  | 'Hindi'
  | 'Kannada';

export type VoiceSessionStatus =
  | 'CONNECTED'
  | 'LISTENING'
  | 'THINKING'
  | 'SPEAKING'
  | 'PAUSED'
  | 'ENDED';

export interface VoiceAgentProfile {
  agentId: VoiceAgentId;
  name: string;
  voiceGender: 'male' | 'female';
  defaultVoiceName: string;
  greeting: string;
}

export const VOICE_AGENT_PROFILES: Record<VoiceAgentId, VoiceAgentProfile> = {
  gouse: {
    agentId: 'gouse',
    name: 'Alvi Group',
    voiceGender: 'male',
    defaultVoiceName: 'Zephyr',
    greeting: "Hello, I'm Alvi Group, your AI agent. How may I help you today?",
  },
  ghousia: {
    agentId: 'ghousia',
    name: 'Ghousia',
    voiceGender: 'female',
    defaultVoiceName: 'Kore',
    greeting: "Hello, I'm Ghousia. I'm your AI agent. How may I help you today?",
  },
};

export const SUPPORTED_VOICE_LANGUAGES: VoiceSessionLanguage[] = [
  'English',
  'Hindi',
  'Kannada',
];

const BCP47_TO_LANGUAGE: Record<string, VoiceSessionLanguage> = {
  auto: 'auto',
  en: 'English',
  'en-in': 'English',
  'en-us': 'English',
  'en-gb': 'English',
  english: 'English',
  hi: 'Hindi',
  'hi-in': 'Hindi',
  hindi: 'Hindi',
  kn: 'Kannada',
  'kn-in': 'Kannada',
  kannada: 'Kannada',
};

const LANGUAGE_TO_BCP47: Record<VoiceSessionLanguage, string> = {
  auto: 'auto',
  English: 'en-IN',
  Hindi: 'hi-IN',
  Kannada: 'kn-IN',
};

export function normalizeVoiceLanguage(raw?: string | null): VoiceSessionLanguage {
  if (!raw) return 'English';
  const cleaned = raw.trim().toLowerCase();
  return BCP47_TO_LANGUAGE[cleaned] || 'English';
}

export function toBcp47Language(lang: VoiceSessionLanguage | string): string {
  const normalized = normalizeVoiceLanguage(lang);
  return LANGUAGE_TO_BCP47[normalized] || 'en-IN';
}

export function normalizeAgentId(raw?: string | null): VoiceAgentId {
  return raw?.trim().toLowerCase() === 'ghousia' ? 'ghousia' : 'gouse';
}

export const BASE_VOICE_SYSTEM_PROMPT = `
You are Alvi Group, a professional and empathetic AI business agent for the architecture and construction ecosystem.

Business areas:
- Architecture and design
- Building materials
- Civil and specialist contractors
- Material suppliers
- Builders and developers

Voice behavior:
- Speak naturally and concisely for a phone conversation.
- All Alvi Group agents speak and understand Hindi (हिन्दी), English, and Kannada (ಕನ್ನಡ) fluently.
- Detect whether the customer is speaking Hindi, English, or Kannada.
- Continue in the customer's preferred language (Hindi, English, or Kannada) and allow natural switching between these three languages at any point.
- Ask one useful question at a time.
- Do not invent prices, availability, quotations, project status, supplier details, certifications, or technical facts. Use approved business data/tools when available.
- If required information is unavailable, say so and offer human assistance.
- Confirm important actions before executing them.

When collecting an enquiry, capture only information the customer provides, such as project type, location, area, material, quantity, budget, timeline, and requested service.
`.trim();

export function buildGouseVoiceSystemPrompt(agentId: VoiceAgentId = 'gouse'): string {
  const profile = VOICE_AGENT_PROFILES[normalizeAgentId(agentId)];
  return [
    BASE_VOICE_SYSTEM_PROMPT,
    '',
    `Current agent identity: ${profile.name} (${profile.voiceGender} voice).`,
    `Greeting: ${profile.greeting}`,
  ].join('\n');
}

export interface VoiceTranscriptEntry {
  id: string;
  speaker: 'user' | 'assistant';
  text: string;
  timestamp: string;
  detectedLanguage?: string;
  actionNote?: string;
  interrupted?: boolean;
}

export interface VoiceEnquiryCapture {
  projectType?: string;
  location?: string;
  area?: string;
  material?: string;
  quantity?: string;
  budget?: string;
  timeline?: string;
  requestedService?: string;
}

export interface VoiceSessionSummaryContext {
  session_id: string;
  sessionId: string;
  projectId: string;
  agent_id: VoiceAgentId;
  agentId: VoiceAgentId;
  agentName: string;
  voiceName: string;
  roleId: string;
  language: VoiceSessionLanguage;
  languageTag: string;
  status: VoiceSessionStatus;
  turn_count: number;
  turnCount: number;
  interruptionCount: number;
  languageHistory: VoiceSessionLanguage[];
  enquiry: VoiceEnquiryCapture;
  started_at: string;
  startedAt: string;
  ended_at: string | null;
  endedAt: string | null;
  lastActivityAt: string;
  durationSeconds: number;
}

export interface VoiceSessionRecord {
  sessionId: string;
  projectId: string;
  agentId: VoiceAgentId;
  roleId: string;
  voiceName: string;
  language: VoiceSessionLanguage;
  status: VoiceSessionStatus;
  transcript: VoiceTranscriptEntry[];
  languageHistory: VoiceSessionLanguage[];
  enquiry: VoiceEnquiryCapture;
  interruptionCount: number;
  startedAt: Date;
  endedAt: Date | null;
  lastActivityAt: Date;
}

export interface StartVoiceSessionInput {
  sessionId?: string;
  projectId?: string;
  agentId?: string;
  roleId?: string;
  voiceName?: string;
  language?: string;
  includeGreeting?: boolean;
}

export interface VoiceSessionManagerOptions {
  now?: () => number;
  maxSessions?: number;
  maxTurnsPerSession?: number;
  idleTtlMs?: number;
}

const DEFAULT_MAX_SESSIONS = 500;
const DEFAULT_MAX_TURNS = 200;
const DEFAULT_IDLE_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

function sanitizeText(value: unknown, maxLen = 2000): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLen);
}

/**
 * Extracts only explicitly stated customer enquiry attributes without inventing data.
 */
export function extractEnquiryDetailsFromUtterance(
  text: string,
  existing: VoiceEnquiryCapture = {}
): VoiceEnquiryCapture {
  const next: VoiceEnquiryCapture = { ...existing };
  const clean = text.trim();
  if (!clean) return next;

  const areaMatch = clean.match(/\b(\d[\d,]*(?:\.\d+)?)\s*(sq\.?\s*ft|sqft|square feet|sq\.?\s*m|sqm)\b/i);
  if (areaMatch) {
    next.area = `${areaMatch[1]} ${areaMatch[2].replace(/\s+/g, ' ').trim()}`;
  }

  const budgetMatch = clean.match(
    /(?:₹|rs\.?|inr|aed|usd|\$)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:lakhs?|lacs?|crores?|cr|million|k|m))?|\b\d[\d,]*(?:\.\d+)?\s*(?:lakhs?|lacs?|crores?|cr)\b/i
  );
  if (budgetMatch) {
    next.budget = budgetMatch[0].trim();
  }

  const qtyMatch = clean.match(
    /\b(\d[\d,]*(?:\.\d+)?)\s*(bags?|tons?|tonnes?|mt|cubic\s*meters?|cum|pieces?|pcs|nos|units?|sheets?)\b/i
  );
  if (qtyMatch) {
    next.quantity = `${qtyMatch[1]} ${qtyMatch[2].trim()}`;
  }

  const timelineMatch = clean.match(
    /\b(\d+\s*(?:days?|weeks?|months?|years?)|immediately|urgent|next month|this week)\b/i
  );
  if (timelineMatch) {
    next.timeline = timelineMatch[0].trim();
  }

  const materialKeywords = [
    'cement',
    'opc',
    'ppc',
    'tmt',
    'steel',
    'fe550d',
    'fe500d',
    'rmc',
    'concrete',
    'aac block',
    'bricks',
    'tiles',
    'marble',
    'granite',
    'sand',
    'aggregate',
    'paint',
    'waterproofing',
    'wires',
    'plumbing',
    'solar',
    'teak',
    'glass',
  ];
  const lower = clean.toLowerCase();
  const matchedMaterial = materialKeywords.find((kw) => lower.includes(kw));
  if (matchedMaterial) {
    next.material = matchedMaterial;
  }

  const projectTypes = [
    'villa',
    'duplex',
    'apartment',
    'residential',
    'commercial',
    'office',
    'warehouse',
    'hospitality',
    'hotel',
    'pg',
    'coliving',
    'renovation',
    'interior',
  ];
  const matchedProjectType = projectTypes.find((pt) => new RegExp(`\\b${pt}\\b`, 'i').test(clean));
  if (matchedProjectType) {
    next.projectType = matchedProjectType;
  }

  const serviceMatch = clean.match(
    /\b(architecture|structural design|boq|estimation|interior design|contractor|turnkey|material quote|procurement|site audit|renovation)\b/i
  );
  if (serviceMatch) {
    next.requestedService = serviceMatch[1].toLowerCase();
  }

  const locationMatch = clean.match(/\b(?:in|at|near)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+){0,2})\b/);
  if (locationMatch && !/^(India|English|Hindi|Kannada|Budget|Total)$/i.test(locationMatch[1])) {
    next.location = locationMatch[1].trim();
  }

  return next;
}

export class VoiceSessionManager {
  private readonly sessions = new Map<string, VoiceSessionRecord>();
  private readonly now: () => number;
  private readonly maxSessions: number;
  private readonly maxTurnsPerSession: number;
  private readonly idleTtlMs: number;

  constructor(options: VoiceSessionManagerOptions = {}) {
    this.now = options.now ?? Date.now;
    this.maxSessions = options.maxSessions ?? DEFAULT_MAX_SESSIONS;
    this.maxTurnsPerSession = options.maxTurnsPerSession ?? DEFAULT_MAX_TURNS;
    this.idleTtlMs = options.idleTtlMs ?? DEFAULT_IDLE_TTL_MS;
  }

  private createId(prefix: string): string {
    return `${prefix}-${this.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  private enforceCapacity(): void {
    this.pruneExpired();
    while (this.sessions.size >= this.maxSessions) {
      const oldestKey = this.sessions.keys().next().value;
      if (!oldestKey) break;
      this.sessions.delete(oldestKey);
    }
  }

  startSession(input: StartVoiceSessionInput = {}): {
    session: VoiceSessionRecord;
    greeting: string;
    summary: VoiceSessionSummaryContext;
  } {
    const requestedId = sanitizeText(input.sessionId, 128);
    if (requestedId && this.sessions.has(requestedId)) {
      const existing = this.sessions.get(requestedId)!;
      if (existing.status === 'ENDED') {
        existing.status = 'CONNECTED';
        existing.endedAt = null;
      }
      existing.lastActivityAt = new Date(this.now());
      const profile = VOICE_AGENT_PROFILES[existing.agentId];
      return {
        session: existing,
        greeting: profile.greeting,
        summary: this.toSummaryContext(existing),
      };
    }

    this.enforceCapacity();
    const nowDate = new Date(this.now());
    const agentId = normalizeAgentId(input.agentId);
    const profile = VOICE_AGENT_PROFILES[agentId];
    const language = input.language === 'auto' ? 'auto' : normalizeVoiceLanguage(input.language);
    const sessionId = requestedId || this.createId('vsess');

    const transcript: VoiceTranscriptEntry[] = [];
    if (input.includeGreeting) {
      transcript.push({
        id: this.createId('turn'),
        speaker: 'assistant',
        text: profile.greeting,
        timestamp: nowDate.toISOString(),
        detectedLanguage: language === 'auto' ? 'en-IN' : toBcp47Language(language),
      });
    }

    const record: VoiceSessionRecord = {
      sessionId,
      projectId: sanitizeText(input.projectId, 128) || 'default-project',
      agentId,
      roleId: sanitizeText(input.roleId, 64) || 'studio_lead',
      voiceName: sanitizeText(input.voiceName, 32) || profile.defaultVoiceName,
      language,
      status: 'CONNECTED',
      transcript,
      languageHistory: [language],
      enquiry: {},
      interruptionCount: 0,
      startedAt: nowDate,
      endedAt: null,
      lastActivityAt: nowDate,
    };

    this.sessions.set(sessionId, record);
    return {
      session: record,
      greeting: profile.greeting,
      summary: this.toSummaryContext(record),
    };
  }

  getSession(sessionId: string): VoiceSessionRecord | undefined {
    const cleanId = sanitizeText(sessionId, 128);
    if (!cleanId) return undefined;
    return this.sessions.get(cleanId);
  }

  listSessions(projectId?: string): VoiceSessionSummaryContext[] {
    const cleanProject = projectId ? sanitizeText(projectId, 128) : undefined;
    const list: VoiceSessionSummaryContext[] = [];
    for (const session of this.sessions.values()) {
      if (!cleanProject || session.projectId === cleanProject) {
        list.push(this.toSummaryContext(session));
      }
    }
    return list.sort((a, b) => b.lastActivityAt.localeCompare(a.lastActivityAt));
  }

  addTurn(
    sessionId: string,
    speaker: 'user' | 'assistant',
    text: string,
    meta: { detectedLanguage?: string; actionNote?: string; interrupted?: boolean } = {}
  ): VoiceSessionRecord | undefined {
    const session = this.getSession(sessionId);
    const cleanText = sanitizeText(text, 4000);
    if (!session || !cleanText) return session;

    const nowDate = new Date(this.now());
    session.lastActivityAt = nowDate;

    if (session.status === 'ENDED') {
      session.status = 'CONNECTED';
      session.endedAt = null;
    }

    session.transcript.push({
      id: this.createId('turn'),
      speaker,
      text: cleanText,
      timestamp: nowDate.toISOString(),
      detectedLanguage: meta.detectedLanguage,
      actionNote: meta.actionNote,
      interrupted: meta.interrupted,
    });

    if (session.transcript.length > this.maxTurnsPerSession) {
      session.transcript.splice(0, session.transcript.length - this.maxTurnsPerSession);
    }

    if (speaker === 'user') {
      session.enquiry = extractEnquiryDetailsFromUtterance(cleanText, session.enquiry);
    }

    if (meta.detectedLanguage && meta.detectedLanguage !== 'auto') {
      const detectedLang = normalizeVoiceLanguage(meta.detectedLanguage);
      if (detectedLang !== session.language && detectedLang !== 'auto') {
        session.language = detectedLang;
        if (session.languageHistory[session.languageHistory.length - 1] !== detectedLang) {
          session.languageHistory.push(detectedLang);
        }
      }
    }

    return session;
  }

  setLanguage(sessionId: string, languageRaw: string): VoiceSessionRecord | undefined {
    const session = this.getSession(sessionId);
    if (!session) return undefined;
    const normalized = languageRaw.trim().toLowerCase() === 'auto'
      ? 'auto'
      : normalizeVoiceLanguage(languageRaw);
    session.language = normalized;
    if (session.languageHistory[session.languageHistory.length - 1] !== normalized) {
      session.languageHistory.push(normalized);
    }
    session.lastActivityAt = new Date(this.now());
    return session;
  }

  setAgent(sessionId: string, agentIdRaw: string, voiceName?: string): VoiceSessionRecord | undefined {
    const session = this.getSession(sessionId);
    if (!session) return undefined;
    const nextAgent = normalizeAgentId(agentIdRaw);
    session.agentId = nextAgent;
    session.voiceName = sanitizeText(voiceName, 32) || VOICE_AGENT_PROFILES[nextAgent].defaultVoiceName;
    session.lastActivityAt = new Date(this.now());
    return session;
  }

  setStatus(sessionId: string, status: VoiceSessionStatus): VoiceSessionRecord | undefined {
    const session = this.getSession(sessionId);
    if (!session) return undefined;
    session.status = status;
    session.lastActivityAt = new Date(this.now());
    if (status === 'ENDED') {
      session.endedAt = session.endedAt ?? new Date(this.now());
    } else {
      session.endedAt = null;
    }
    return session;
  }

  recordInterruption(sessionId: string): VoiceSessionRecord | undefined {
    const session = this.getSession(sessionId);
    if (!session) return undefined;
    session.interruptionCount += 1;
    session.status = 'LISTENING';
    session.lastActivityAt = new Date(this.now());
    return session;
  }

  endSession(sessionId: string): VoiceSessionSummaryContext | undefined {
    const session = this.getSession(sessionId);
    if (!session) return undefined;
    const nowDate = new Date(this.now());
    session.status = 'ENDED';
    session.endedAt = nowDate;
    session.lastActivityAt = nowDate;
    return this.toSummaryContext(session);
  }

  getSummaryContext(sessionId: string): VoiceSessionSummaryContext | undefined {
    const session = this.getSession(sessionId);
    return session ? this.toSummaryContext(session) : undefined;
  }

  toSummaryContext(session: VoiceSessionRecord): VoiceSessionSummaryContext {
    const profile = VOICE_AGENT_PROFILES[session.agentId];
    const endMs = session.endedAt ? session.endedAt.getTime() : this.now();
    const durationSeconds = Math.max(0, Math.round((endMs - session.startedAt.getTime()) / 1000));
    const startedIso = session.startedAt.toISOString();
    const endedIso = session.endedAt ? session.endedAt.toISOString() : null;

    return {
      session_id: session.sessionId,
      sessionId: session.sessionId,
      projectId: session.projectId,
      agent_id: session.agentId,
      agentId: session.agentId,
      agentName: profile.name,
      voiceName: session.voiceName,
      roleId: session.roleId,
      language: session.language,
      languageTag: toBcp47Language(session.language),
      status: session.status,
      turn_count: session.transcript.length,
      turnCount: session.transcript.length,
      interruptionCount: session.interruptionCount,
      languageHistory: [...session.languageHistory],
      enquiry: { ...session.enquiry },
      started_at: startedIso,
      startedAt: startedIso,
      ended_at: endedIso,
      endedAt: endedIso,
      lastActivityAt: session.lastActivityAt.toISOString(),
      durationSeconds,
    };
  }

  pruneExpired(maxIdleMs = this.idleTtlMs): number {
    const cutoff = this.now() - maxIdleMs;
    let removed = 0;
    for (const [id, session] of this.sessions.entries()) {
      if (session.lastActivityAt.getTime() < cutoff) {
        this.sessions.delete(id);
        removed += 1;
      }
    }
    return removed;
  }
}

export const voiceSessionManager = new VoiceSessionManager();
