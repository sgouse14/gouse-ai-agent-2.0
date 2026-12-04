import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Search,
  ArrowRight,
  Copy,
  Check,
  Phone,
  MessageCircle,
  MapPin,
  ExternalLink,
  AlertTriangle,
  Globe,
  RotateCcw,
  Trash2,
  X,
  Compass,
  Clock,
} from 'lucide-react';
import { Project } from '../types';
import {
  CURATED_BLR_SOUTH_PARTNERS,
  CuratedPartner,
} from './BangaloreSouthShowcaseDirectory';
import {
  buildGoogleMapsSearchUrl,
  formatPhoneToWhatsAppDigits,
} from '../utils/southIndiaGeo';
import { BackendEngineStatusStrip } from './BackendEngineStatusStrip';
import { firebaseAuth, isFirebaseConfigured } from '../firebase';

export type ClarityScope =
  | 'all'
  | 'partners'
  | 'architecture_boq'
  | 'materials_rates'
  | 'real_estate';

interface ClaritySignalPoint {
  label: string;
  detail: string;
  metric?: string;
}

interface ClarityActionStep {
  step: string;
  rationale: string;
}

interface ClaritySource {
  title: string;
  uri: string;
}

export interface ClarityResult {
  query: string;
  scope: ClarityScope;
  clarityHeadline: string;
  directAnswer: string;
  signalPoints: ClaritySignalPoint[];
  actionPlan: ClarityActionStep[];
  tradeOffsOrRisks: string[];
  matchedPartnerIds: string[];
  followUpQueries: string[];
  sources: ClaritySource[];
  model: string;
  webGrounded: boolean;
  latencyMs: number;
  timestamp: string;
}

interface ClarityHistoryItem {
  id: string;
  query: string;
  scope: ClarityScope;
  result: ClarityResult;
}

export interface ClaritySearchEngineProps {
  activeProject?: Project | null;
  initialQuery?: string;
  onInquirePartner?: (
    partnerName: string,
    location: string,
    rateHint: string,
    categoryLabel: string,
    partnerPhone?: string,
  ) => void;
  onOpenOnMap?: (query: string) => void;
  onNavigateToMarketplace?: (category?: string, query?: string) => void;
}

const HISTORY_STORAGE_KEY = 'clarity_search_engine_history_v1';

const SCOPE_OPTIONS: Array<{ id: ClarityScope; label: string }> = [
  { id: 'all', label: 'All Queries' },
  { id: 'partners', label: 'Partners & Contacts' },
  { id: 'architecture_boq', label: 'Architecture & BOQ' },
  { id: 'materials_rates', label: 'Materials & Rates' },
  { id: 'real_estate', label: 'Real Estate' },
];

const TEST_PERSONA_QUERIES: Array<{
  typeLabel: string;
  scope: ClarityScope;
  query: string;
}> = [
  {
    typeLabel: 'Contact & Address',
    scope: 'partners',
    query: "ALVI's Architecture office address, verified phone numbers & turnkey rates",
  },
  {
    typeLabel: 'Supplier Comparison',
    scope: 'partners',
    query: 'Compare Interior Suppliers near Indiranagar & Tasker Town with verified phone numbers',
  },
  {
    typeLabel: 'BOQ & Spec Breakdown',
    scope: 'architecture_boq',
    query: '30x40 G+3 residential turnkey cost breakdown & M25 vs M30 concrete spec in Bengaluru',
  },
  {
    typeLabel: 'Cost Optimization',
    scope: 'architecture_boq',
    query: 'Fastest way to reduce residential build cost by 15% without lowering structural safety',
  },
  {
    typeLabel: 'Market Diligence',
    scope: 'real_estate',
    query: 'Whitefield vs Devanahalli residential plot & villa appreciation outlook and rental yield',
  },
];

function scorePartnerForQuery(partner: CuratedPartner, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;

  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'near', 'best', 'top', 'in', 'of', 'to', 'vs', 'or', 'on', 'at', 'by', 'is', 'are', 'what', 'how', 'show', 'find', 'give', 'me', 'compare', 'phone', 'number', 'numbers', 'contact', 'address', 'verified',
  ]);
  const tokens = q
    .split(/[^a-z0-9+]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (tokens.length === 0) return 0;

  const haystack = [
    partner.name,
    partner.leadName,
    partner.categoryLabel,
    partner.category.replace(/_/g, ' '),
    partner.city,
    partner.address,
    partner.coverage,
    partner.services,
    partner.rateHint,
    partner.phone,
    partner.secondaryPhone || '',
  ]
    .join(' ')
    .toLowerCase();

  let score = 0;
  for (const token of tokens) {
    if (partner.name.toLowerCase().includes(token)) score += 6;
    if (partner.city.toLowerCase().includes(token) || partner.address.toLowerCase().includes(token)) {
      score += 4;
    }
    if (partner.categoryLabel.toLowerCase().includes(token)) score += 4;
    if (haystack.includes(token)) score += 2;
  }

  const qDigits = q.replace(/\D/g, '');
  if (qDigits.length >= 4) {
    const pDigits = `${partner.phone}${partner.secondaryPhone || ''}`.replace(/\D/g, '');
    if (pDigits.includes(qDigits)) score += 20;
  }

  return score;
}

export const ClaritySearchEngine: React.FC<ClaritySearchEngineProps> = ({
  activeProject,
  initialQuery = '',
  onInquirePartner,
  onOpenOnMap,
  onNavigateToMarketplace,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [scope, setScope] = useState<ClarityScope>('all');
  const [useWebSearch, setUseWebSearch] = useState<boolean>(true);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ClarityResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [history, setHistory] = useState<ClarityHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, 8);
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialQuery && initialQuery !== query) {
      setQuery(initialQuery);
    }
  }, [initialQuery]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 8)));
    } catch {
      // ignore storage errors
    }
  }, [history]);

  const partnerContextPayload = useMemo(
    () =>
      CURATED_BLR_SOUTH_PARTNERS.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        categoryLabel: p.categoryLabel,
        city: p.city,
        address: p.address,
        phone: p.phone,
        secondaryPhone: p.secondaryPhone,
        services: p.services,
        rateHint: p.rateHint,
      })),
    [],
  );

  // Instant deterministic partner matching alongside server IDs
  const matchedPartners = useMemo(() => {
    const activeQ = result?.query || query;
    const serverIds = result?.matchedPartnerIds || [];
    const byId = new Map(CURATED_BLR_SOUTH_PARTNERS.map((p) => [p.id, p]));
    const ordered: CuratedPartner[] = [];
    const seen = new Set<string>();

    for (const id of serverIds) {
      const found = byId.get(id);
      if (found && !seen.has(found.id)) {
        seen.add(found.id);
        ordered.push(found);
      }
    }

    const scored = CURATED_BLR_SOUTH_PARTNERS.map((p) => ({
      partner: p,
      score: scorePartnerForQuery(p, activeQ),
    }))
      .filter((entry) => entry.score >= 4)
      .sort((a, b) => b.score - a.score);

    for (const entry of scored) {
      if (!seen.has(entry.partner.id) && ordered.length < 6) {
        seen.add(entry.partner.id);
        ordered.push(entry.partner);
      }
    }

    return ordered.slice(0, 6);
  }, [result, query]);

  const executeSearch = async (overrideQuery?: string, overrideScope?: ClarityScope) => {
    const activeQuery = (overrideQuery ?? query).trim();
    const activeScope = overrideScope ?? scope;
    if (!activeQuery) {
      inputRef.current?.focus();
      return;
    }

    if (overrideQuery !== undefined) setQuery(activeQuery);
    if (overrideScope !== undefined) setScope(activeScope);

    setIsSearching(true);
    setErrorMsg(null);

    try {
      const headers = new Headers({ 'Content-Type': 'application/json' });
      if (isFirebaseConfigured && firebaseAuth?.currentUser) {
        const token = await firebaseAuth.currentUser.getIdToken();
        headers.set('Authorization', 'Bearer ' + token);
      }

      const response = await fetch('/api/search/clarity', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          query: activeQuery,
          scope: activeScope,
          useWebSearch,
          projectContext: activeProject
            ? {
                name: activeProject.name,
                projectType: activeProject.projectType,
                location: activeProject.location,
                builtUpAreaSqFt: activeProject.builtUpAreaSqFt,
                status: activeProject.status,
              }
            : undefined,
          contextPartners: partnerContextPayload,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || `Clarity Search returned status ${response.status}`);
      }

      const clarityResult = data as ClarityResult;
      setResult(clarityResult);

      setHistory((prev) => {
        const filtered = prev.filter(
          (item) => item.query.toLowerCase() !== clarityResult.query.toLowerCase(),
        );
        return [
          {
            id: `clarity-${Date.now()}`,
            query: clarityResult.query,
            scope: activeScope,
            result: clarityResult,
          },
          ...filtered,
        ].slice(0, 8);
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to execute Clarity Search Engine query.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
  };

  const formatVerdictText = (res: ClarityResult) => {
    const signals = res.signalPoints
      .map((s) => `- ${s.label}${s.metric ? ` (${s.metric})` : ''}: ${s.detail}`)
      .join('\n');
    const actions = res.actionPlan
      .map((a, idx) => `${idx + 1}. ${a.step} — ${a.rationale}`)
      .join('\n');
    return `${res.clarityHeadline}\n\n${res.directAnswer}\n\nCore Signal:\n${signals}\n\nImmediate Moves:\n${actions}`;
  };

  return (
    <div id="clarity-search-engine" className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6 text-slate-100">
      <BackendEngineStatusStrip focusEngine="clarity" />

      {/* Command Bar Header */}
      <section className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-400">
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>CLARITY SEARCH ENGINE</span>
              {activeProject && (
                <>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-400 truncate max-w-[260px]">
                    {activeProject.name} ({activeProject.location})
                  </span>
                </>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Instant Clarity Search
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Cut through noise immediately — ask any architectural, BOQ rate, real estate, partner contact, or strategic question.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 cursor-pointer select-none whitespace-nowrap shrink-0 hover:border-slate-700">
            <input
              type="checkbox"
              checked={useWebSearch}
              onChange={(e) => setUseWebSearch(e.target.checked)}
              className="rounded border-slate-700 bg-slate-900 text-amber-500 focus:ring-0"
            />
            <Globe className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>Live Web Grounding</span>
          </label>
        </div>

        {/* Focused Search Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            executeSearch();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={inputRef}
              id="clarity-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask anything — e.g. 30x40 turnkey cost in Bengaluru, ALVI's numbers, Indiranagar interior suppliers..."
              className="w-full bg-slate-950 border border-slate-700 focus:border-amber-400 rounded-xl pl-10 pr-9 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search query"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            id="btn-run-clarity-search"
            type="submit"
            disabled={isSearching || !query.trim()}
            className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{isSearching ? 'Resolving...' : 'Get Clarity'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </form>

        {/* Scope Selector Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="text-xs text-slate-500 mr-1 whitespace-nowrap shrink-0">Scope:</span>
          {SCOPE_OPTIONS.map((opt) => {
            const active = scope === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-800 border-slate-600 text-white'
                    : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Error State (Explicit upstream failure — never fake AI output) */}
      {errorMsg && (
        <section
          role="alert"
          className="rounded-xl bg-rose-950/35 border border-rose-500/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-200">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-rose-300">Search Engine Error: </span>
              <span>{errorMsg}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => executeSearch()}
            className="px-3.5 py-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-xs font-semibold text-rose-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Query</span>
          </button>
        </section>
      )}

      {/* Loading Skeleton State */}
      {isSearching && (
        <div className="space-y-4" aria-busy="true" aria-label="Resolving clarity result">
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-3">
            <div className="h-4 w-40 bg-slate-800 rounded" />
            <div className="h-6 w-3/4 bg-slate-800 rounded" />
            <div className="h-4 w-full bg-slate-800/80 rounded" />
            <div className="h-4 w-5/6 bg-slate-800/80 rounded" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 h-44" />
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 h-44" />
          </div>
        </div>
      )}

      {/* Result State */}
      {!isSearching && result && (
        <div className="space-y-5">
          {/* 1. Primary Verdict */}
          <section className="rounded-xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-mono tabular-nums">
                <span className="text-emerald-400 font-semibold">VERDICT</span>
                <span aria-hidden="true">·</span>
                <span>{result.webGrounded ? 'Web Grounded' : 'Structured Engine'}</span>
                <span aria-hidden="true">·</span>
                <span>{result.latencyMs} ms</span>
              </div>

              <button
                type="button"
                onClick={() => handleCopy('verdict', formatVerdictText(result))}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-300 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                {copiedKey === 'verdict' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Clarity</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                {result.clarityHeadline}
              </h2>
              <p className="text-sm sm:text-[15px] text-slate-200 leading-relaxed">
                {result.directAnswer}
              </p>
            </div>

            {result.sources && result.sources.length > 0 && (
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="text-xs font-medium text-slate-400">Verified Web Sources</div>
                <div className="flex flex-wrap gap-2">
                  {result.sources.map((src, idx) => (
                    <a
                      key={`${src.uri}-${idx}`}
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 hover:border-sky-500/60 text-xs text-sky-300 transition-colors"
                    >
                      <span className="truncate max-w-[220px]">{src.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 2. Core Signal Table / Grid */}
          {result.signalPoints && result.signalPoints.length > 0 && (
            <section className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Core Signal &amp; Breakdown</h3>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  {result.signalPoints.length} facts
                </span>
              </div>
              <div className="divide-y divide-slate-800">
                {result.signalPoints.map((point, idx) => (
                  <div
                    key={`${point.label}-${idx}`}
                    className="px-5 py-3.5 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="md:col-span-3 text-xs font-semibold text-slate-200">
                      {point.label}
                    </div>
                    <div className="md:col-span-6 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {point.detail}
                    </div>
                    <div className="md:col-span-3 md:text-right text-xs font-mono font-semibold text-amber-300 tabular-nums">
                      {point.metric || '—'}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. Immediate Moves & Blind Spots Side-by-Side */}
          {(result.actionPlan.length > 0 || result.tradeOffsOrRisks.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {result.actionPlan.length > 0 && (
                <section className="lg:col-span-7 rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-white">Immediate Moves</h3>
                  <ol className="space-y-2.5">
                    {result.actionPlan.map((move, idx) => (
                      <li key={`${move.step}-${idx}`} className="flex items-start gap-3 text-xs sm:text-sm">
                        <span className="w-5 h-5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="space-y-0.5">
                          <div className="font-semibold text-white">{move.step}</div>
                          <div className="text-slate-400 text-xs leading-relaxed">{move.rationale}</div>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              {result.tradeOffsOrRisks.length > 0 && (
                <section className="lg:col-span-5 rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-white">Critical Risks &amp; Blind Spots</h3>
                  <ul className="space-y-2.5">
                    {result.tradeOffsOrRisks.map((risk, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{risk}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {/* 4. Follow-Up Drill Downs */}
          {result.followUpQueries && result.followUpQueries.length > 0 && (
            <section className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-2.5">
              <div className="text-xs font-medium text-slate-400">Next Drill-Down Queries</div>
              <div className="flex flex-wrap gap-2">
                {result.followUpQueries.map((fq, idx) => (
                  <button
                    key={`${fq}-${idx}`}
                    type="button"
                    onClick={() => executeSearch(fq)}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-400/60 text-xs text-slate-200 hover:text-white inline-flex items-center gap-1.5 text-left transition-colors"
                  >
                    <span>{fq}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Matched Verified Directory Partners (Deterministic + Server IDs — works even while searching or on direct contact lookups) */}
      {matchedPartners.length > 0 && (
        <section className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Matched Verified Partners &amp; Direct Contacts
              </h3>
              <p className="text-xs text-slate-400">
                Google &amp; Google Maps verified Bangalore &amp; South India directory matches
              </p>
            </div>
            {onNavigateToMarketplace && (
              <button
                type="button"
                onClick={() => onNavigateToMarketplace(undefined, result?.query || query)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-300 whitespace-nowrap shrink-0"
              >
                Open Full Marketplace
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {matchedPartners.map((partner) => {
              const waDigits = formatPhoneToWhatsAppDigits(partner.phone);
              const mapsUrl = buildGoogleMapsSearchUrl(partner.name, partner.address || partner.city);
              return (
                <div
                  key={partner.id}
                  className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-mono text-amber-400">{partner.categoryLabel}</div>
                        <h4 className="text-sm font-bold text-white leading-snug">{partner.name}</h4>
                      </div>
                      <span className="text-xs font-mono text-emerald-400 tabular-nums whitespace-nowrap shrink-0">
                        ★ {partner.rating.toFixed(1)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-400 line-clamp-2">{partner.services}</p>

                    <div className="text-xs text-slate-300 flex items-start gap-1.5 pt-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                      <span>{partner.address}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-emerald-300 pt-1 tabular-nums">
                      <span>{partner.phone}</span>
                      {partner.secondaryPhone && <span>{partner.secondaryPhone}</span>}
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-300 font-sans">{partner.rateHint}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                    <a
                      href={`tel:${partner.phone.replace(/\s+/g, '')}`}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call</span>
                    </a>

                    {waDigits && (
                      <a
                        href={`https://wa.me/${waDigits}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-emerald-500/60 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <MessageCircle className="w-3 h-3 text-emerald-400" />
                        <span>WhatsApp</span>
                      </a>
                    )}

                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-sky-500/60 text-sky-300 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>Google Maps</span>
                    </a>

                    {onOpenOnMap && (
                      <button
                        type="button"
                        onClick={() => onOpenOnMap(partner.name)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400/60 text-amber-300 text-xs font-medium whitespace-nowrap"
                      >
                        Pin on Studio Map
                      </button>
                    )}

                    {onInquirePartner && (
                      <button
                        type="button"
                        onClick={() =>
                          onInquirePartner(
                            partner.name,
                            partner.city,
                            partner.rateHint,
                            partner.categoryLabel,
                            partner.phone,
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold whitespace-nowrap ml-auto"
                      >
                        Inquire
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Test Persona Queries Suite (Ready State or Quick Switching) */}
      <section className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Test Persona Across Query Types
            </h3>
            <p className="text-xs text-slate-400">
              Select any benchmark prompt below to test instant clarity, partner matching, or BOQ costing.
            </p>
          </div>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="px-2.5 py-1.5 rounded-lg text-xs text-slate-400 hover:text-rose-300 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear History</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {TEST_PERSONA_QUERIES.map((preset) => (
            <button
              key={preset.query}
              type="button"
              onClick={() => executeSearch(preset.query, preset.scope)}
              className="text-left p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-400/60 transition-colors flex flex-col justify-between gap-2 group"
            >
              <div className="text-[11px] font-mono text-amber-400">{preset.typeLabel}</div>
              <div className="text-xs text-slate-200 group-hover:text-white leading-snug">
                {preset.query}
              </div>
              <div className="text-[11px] text-slate-500 group-hover:text-amber-300 inline-flex items-center gap-1 pt-0.5">
                <span>Run test query</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </button>
          ))}
        </div>

        {/* Recent History Strip */}
        {history.length > 0 && (
          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Recent Clarity Searches</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setQuery(item.query);
                    setScope(item.scope);
                    setResult(item.result);
                    setErrorMsg(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs text-slate-300 hover:text-white truncate max-w-[300px] transition-colors"
                >
                  {item.query}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
