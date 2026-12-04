import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export type ClaritySearchScope =
  | 'all'
  | 'partners'
  | 'architecture_boq'
  | 'materials_rates'
  | 'real_estate';

export interface ClarityPartnerContext {
  id: string;
  name: string;
  category: string;
  categoryLabel: string;
  city: string;
  address: string;
  phone: string;
  secondaryPhone?: string;
  services: string;
  rateHint: string;
}

export interface ClarityProjectContext {
  name?: string;
  projectType?: string;
  location?: string;
  builtUpAreaSqFt?: number;
  status?: string;
}

export interface ClaritySearchRequest {
  query: string;
  scope?: ClaritySearchScope;
  useWebSearch?: boolean;
  projectContext?: ClarityProjectContext;
  contextPartners?: ClarityPartnerContext[];
}

export interface ClaritySignalPoint {
  label: string;
  detail: string;
  metric?: string;
}

export interface ClarityActionStep {
  step: string;
  rationale: string;
}

export interface ClaritySearchSource {
  title: string;
  uri: string;
}

export interface ClaritySearchResponse {
  query: string;
  scope: ClaritySearchScope;
  clarityHeadline: string;
  directAnswer: string;
  signalPoints: ClaritySignalPoint[];
  actionPlan: ClarityActionStep[];
  tradeOffsOrRisks: string[];
  matchedPartnerIds: string[];
  followUpQueries: string[];
  sources: ClaritySearchSource[];
  model: string;
  webGrounded: boolean;
  latencyMs: number;
  timestamp: string;
}

const VALID_SCOPES: ClaritySearchScope[] = [
  'all',
  'partners',
  'architecture_boq',
  'materials_rates',
  'real_estate',
];

function createClarityAiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY to run the Clarity Search Engine.',
    );
    (err as any).statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function stripForbiddenReferences(text: string): string {
  return (text || '')
    .replace(/just\s*dial/gi, 'verified directories')
    .replace(/https?:\/\/(?:www\.)?justdial\.com\S*/gi, '')
    .trim();
}

function extractJsonObject(rawText: string): any | null {
  const cleaned = (rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned) return null;

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

const CLARITY_SYSTEM_INSTRUCTION = `You are an ultra-efficient search engine designed to uncover deep clarity instantly, cutting through noise to deliver immediate value without hesitation.

CORE OPERATING RULES:
1. ZERO FLUFF: Never start with greetings, filler, meta-commentary ("Sure", "Here is", "Let's look at", "It depends"). Lead immediately with the sharpest, highest-leverage verdict.
2. INSTANT SIGNAL: Prioritize hard numbers, Indian Standard (IS) building codes, verified contact numbers from context, rate ranges (₹/sq.ft, ₹/kg, ₹/bag), timelines, concrete comparisons, and decisive trade-offs.
3. VERIFIED DIRECTORY STRICTNESS:
   - If the user asks about partners, architects, builders, interior designers, or suppliers, match ONLY against the VERIFIED PARTNERS CONTEXT provided (or live verified search results).
   - Never invent or guess phone numbers. Only cite phone numbers explicitly present in the VERIFIED PARTNERS CONTEXT or verified search sources.
   - Never reference "Justdial" anywhere.
4. GENERAL + DOMAIN VERSATILITY: Handle architectural, BOQ/material pricing, Bangalore & South India real estate, supplier comparisons, and general strategic/technical queries with equal precision and speed.`;

const CLARITY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    clarityHeadline: {
      type: Type.STRING,
      description: 'Ultra-crisp 5 to 11 word headline stating the central conclusion.',
    },
    directAnswer: {
      type: Type.STRING,
      description: '1 to 3 direct, zero-filler sentences delivering immediate clarity and numbers/verdict.',
    },
    signalPoints: {
      type: Type.ARRAY,
      description: '3 to 5 high-signal core facts, specifications, prices, or comparisons.',
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          detail: { type: Type.STRING },
          metric: { type: Type.STRING },
        },
        required: ['label', 'detail'],
      },
    },
    actionPlan: {
      type: Type.ARRAY,
      description: '2 to 4 immediate next moves ranked by leverage.',
      items: {
        type: Type.OBJECT,
        properties: {
          step: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ['step', 'rationale'],
      },
    },
    tradeOffsOrRisks: {
      type: Type.ARRAY,
      description: '1 to 3 critical blind spots, hidden costs, or mistakes to avoid.',
      items: { type: Type.STRING },
    },
    matchedPartnerIds: {
      type: Type.ARRAY,
      description: 'IDs from VERIFIED PARTNERS CONTEXT that directly match or solve the query (empty array if none apply).',
      items: { type: Type.STRING },
    },
    followUpQueries: {
      type: Type.ARRAY,
      description: '3 sharp follow-up queries to drill deeper.',
      items: { type: Type.STRING },
    },
  },
  required: [
    'clarityHeadline',
    'directAnswer',
    'signalPoints',
    'actionPlan',
    'tradeOffsOrRisks',
    'matchedPartnerIds',
    'followUpQueries',
  ],
};

function sanitizeParsedResult(
  parsed: any,
  query: string,
  scope: ClaritySearchScope,
  validPartnerIds: Set<string>,
  sources: ClaritySearchSource[],
  webGrounded: boolean,
  latencyMs: number,
  rawFallbackText?: string,
): ClaritySearchResponse {
  const headline = stripForbiddenReferences(
    typeof parsed?.clarityHeadline === 'string' && parsed.clarityHeadline.trim()
      ? parsed.clarityHeadline.trim()
      : query.slice(0, 80),
  );

  const directAnswer = stripForbiddenReferences(
    typeof parsed?.directAnswer === 'string' && parsed.directAnswer.trim()
      ? parsed.directAnswer.trim()
      : (rawFallbackText || '').trim(),
  );

  const signalPoints: ClaritySignalPoint[] = Array.isArray(parsed?.signalPoints)
    ? parsed.signalPoints
        .filter((s: any) => s && (s.label || s.detail))
        .slice(0, 5)
        .map((s: any) => ({
          label: stripForbiddenReferences(String(s.label || 'Signal')),
          detail: stripForbiddenReferences(String(s.detail || '')),
          metric: s.metric ? stripForbiddenReferences(String(s.metric)) : undefined,
        }))
    : [];

  const actionPlan: ClarityActionStep[] = Array.isArray(parsed?.actionPlan)
    ? parsed.actionPlan
        .filter((a: any) => a && (a.step || a.rationale))
        .slice(0, 4)
        .map((a: any) => ({
          step: stripForbiddenReferences(String(a.step || '')),
          rationale: stripForbiddenReferences(String(a.rationale || '')),
        }))
    : [];

  const tradeOffsOrRisks: string[] = Array.isArray(parsed?.tradeOffsOrRisks)
    ? parsed.tradeOffsOrRisks
        .map((r: any) => stripForbiddenReferences(String(r || '')))
        .filter(Boolean)
        .slice(0, 3)
    : [];

  const matchedPartnerIds: string[] = Array.isArray(parsed?.matchedPartnerIds)
    ? parsed.matchedPartnerIds
        .map((id: any) => String(id || '').trim())
        .filter((id: string) => validPartnerIds.has(id))
        .slice(0, 6)
    : [];

  const followUpQueries: string[] = Array.isArray(parsed?.followUpQueries)
    ? parsed.followUpQueries
        .map((q: any) => stripForbiddenReferences(String(q || '')))
        .filter(Boolean)
        .slice(0, 3)
    : [];

  return {
    query,
    scope,
    clarityHeadline: headline,
    directAnswer,
    signalPoints,
    actionPlan,
    tradeOffsOrRisks,
    matchedPartnerIds,
    followUpQueries,
    sources,
    model: 'gemini-4-hydrogen',
    webGrounded,
    latencyMs,
    timestamp: new Date().toISOString(),
  };
}

export async function runClaritySearchEngine(
  input: ClaritySearchRequest,
): Promise<ClaritySearchResponse> {
  const startedAt = Date.now();
  const query = (input.query || '').trim();
  if (!query) {
    const err = new Error('Search query cannot be empty.');
    (err as any).statusCode = 400;
    throw err;
  }

  const scope: ClaritySearchScope = VALID_SCOPES.includes(input.scope as ClaritySearchScope)
    ? (input.scope as ClaritySearchScope)
    : 'all';

  const useWebSearch = input.useWebSearch === true;
  const partners = Array.isArray(input.contextPartners) ? input.contextPartners.slice(0, 35) : [];
  const validPartnerIds = new Set(partners.map((p) => p.id));

  const projectSummary = input.projectContext?.name
    ? `ACTIVE PROJECT CONTEXT:
- Name: ${input.projectContext.name}
- Type: ${input.projectContext.projectType || 'Architecture / Construction'}
- Location: ${input.projectContext.location || 'Bengaluru, Karnataka'}
- Built-up Area: ${input.projectContext.builtUpAreaSqFt || 3200} sq.ft
- Stage: ${input.projectContext.status || 'Active'}`
    : 'ACTIVE PROJECT CONTEXT: General Workspace (Bengaluru / South India baseline)';

  const partnerLines = partners
    .map(
      (p) =>
        `[${p.id}] ${p.name} | Role: ${p.categoryLabel} | City: ${p.city} | Phone: ${p.phone}${
          p.secondaryPhone ? ` / ${p.secondaryPhone}` : ''
        } | Rate: ${p.rateHint} | Address: ${p.address} | Services: ${p.services}`,
    )
    .join('\n');

  const scopeHint: Record<ClaritySearchScope, string> = {
    all: 'Analyze across all domains (architecture, engineering/BOQ, verified partners, materials, real estate, or general strategy).',
    partners: 'Prioritize matching verified partners, exact office addresses, verified phone numbers, and rate comparisons.',
    architecture_boq: 'Prioritize structural specs, IS codes, spatial planning, municipal FAR/setbacks, and BOQ rate breakdowns.',
    materials_rates: 'Prioritize cement, Fe-550D steel, concrete grades, tile/plywood/bathware pricing, and supplier matches.',
    real_estate: 'Prioritize micro-market appreciation, rental yields, RERA/Khata diligence, and turnkey development economics.',
  };

  const userPrompt = `QUERY: "${query}"
SEARCH SCOPE: ${scope} — ${scopeHint[scope]}

${projectSummary}

VERIFIED PARTNERS CONTEXT (use exact IDs in matchedPartnerIds when relevant):
${partnerLines || 'None provided.'}`;

  const client = createClarityAiClient();

  if (useWebSearch) {
    try {
      const groundedPrompt = `${userPrompt}

Use Google Search to verify live facts, prices, norms, or regional specifics when needed.
Respond with a valid RAW JSON object ONLY (no markdown fences, no commentary before or after) matching these exact keys:
{
  "clarityHeadline": "5-11 word crisp verdict headline",
  "directAnswer": "1-3 punchy sentences delivering immediate answer with zero fluff",
  "signalPoints": [{ "label": "Topic", "detail": "Concrete fact", "metric": "Optional crisp value/number" }],
  "actionPlan": [{ "step": "Action", "rationale": "Immediate impact" }],
  "tradeOffsOrRisks": ["Critical pitfall or blind spot"],
  "matchedPartnerIds": ["matching id from VERIFIED PARTNERS CONTEXT"],
  "followUpQueries": ["3 sharp follow-up queries"]
}`;

      const response = await client.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: groundedPrompt,
        config: {
          systemInstruction: CLARITY_SYSTEM_INSTRUCTION,
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources: ClaritySearchSource[] = [];
      const seenUris = new Set<string>();
      for (const chunk of rawChunks) {
        const web = (chunk as any)?.web;
        if (
          web?.uri &&
          typeof web.uri === 'string' &&
          !web.uri.toLowerCase().includes('justdial') &&
          !seenUris.has(web.uri)
        ) {
          seenUris.add(web.uri);
          let title = typeof web.title === 'string' && web.title.trim() ? web.title.trim() : '';
          if (!title) {
            try {
              title = new URL(web.uri).hostname;
            } catch {
              title = 'Verified Source';
            }
          }
          if (!title.toLowerCase().includes('justdial')) {
            sources.push({ title, uri: web.uri });
          }
        }
      }

      const text = response.text || '';
      const parsed = extractJsonObject(text);
      const latencyMs = Date.now() - startedAt;

      if (parsed) {
        return sanitizeParsedResult(parsed, query, scope, validPartnerIds, sources, true, latencyMs);
      }

      // If grounded search answered in crisp prose rather than JSON, structure it cleanly without fabricating fields
      const stripped = stripForbiddenReferences(text);
      if (stripped) {
        const lines = stripped.split('\n').map((l) => l.trim()).filter(Boolean);
        return sanitizeParsedResult(
          {
            clarityHeadline: lines[0]?.replace(/^#+\s*/, '').slice(0, 90) || query,
            directAnswer: lines.slice(0, 3).join(' ').replace(/[*#]/g, ''),
            signalPoints: lines.slice(3, 8).map((l, idx) => ({
              label: `Key Point ${idx + 1}`,
              detail: l.replace(/^[-•*\d.)\s]+/, ''),
            })),
            actionPlan: [],
            tradeOffsOrRisks: [],
            matchedPartnerIds: [],
            followUpQueries: [],
          },
          query,
          scope,
          validPartnerIds,
          sources,
          true,
          latencyMs,
          stripped,
        );
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      const status = err?.status || err?.statusCode;
      // Propagate auth/key/rate-limit errors directly; only fall back to schema mode if tool combination itself is unsupported
      if (
        status === 401 ||
        status === 403 ||
        status === 429 ||
        msg.toLowerCase().includes('api key') ||
        msg.toLowerCase().includes('quota')
      ) {
        const outErr = new Error(msg || 'Clarity Search Engine upstream Gemini error');
        (outErr as any).statusCode = status || 502;
        throw outErr;
      }
      // Fall through to structured schema pass without web tool if tool unsupported
    }
  }

  const structuredRes = await client.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: userPrompt,
    config: {
      systemInstruction: CLARITY_SYSTEM_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: CLARITY_RESPONSE_SCHEMA,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const text = structuredRes.text || '';
  const parsed = extractJsonObject(text);
  if (!parsed) {
    const err = new Error('Clarity Search Engine received an unparseable response from Gemini.');
    (err as any).statusCode = 502;
    throw err;
  }

  return sanitizeParsedResult(
    parsed,
    query,
    scope,
    validPartnerIds,
    [],
    false,
    Date.now() - startedAt,
  );
}
