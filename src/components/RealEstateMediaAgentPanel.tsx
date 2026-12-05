import React, { useState } from 'react';
import {
  Sparkles,
  Landmark,
  Camera,
  Send,
  CheckCircle2,
  ArrowUpRight,
  TrendingUp,
  Copy,
  Check,
  Lock,
} from 'lucide-react';
import { Project } from '../types';
import { PROJECT_MEDIA, AVATARS } from '../utils/mediaAssets';
import { appendPostToStorage } from '../utils/realstateMediaStore';

type AgentFocus = 'real_estate' | 'media_showcase';
type AgentLang = 'en-IN' | 'hi-IN' | 'kn-IN';

interface AgentDraftOutput {
  headline: string;
  summary: string;
  priceBand: string;
  rentalYield: string;
  targetPersona: string;
  hashtags: string[];
  recommendations: string[];
  modelUsed: string;
}

interface RealEstateMediaAgentPanelProps {
  activeProject: Project;
  contextSection: 'media' | 'ads_2028';
  onOpenSection?: (section: 'instagram' | 'ads_2028') => void;
  onItemCreated?: (message: string) => void;
}

export const RealEstateMediaAgentPanel: React.FC<RealEstateMediaAgentPanelProps> = ({
  activeProject,
  contextSection,
  onOpenSection,
  onItemCreated,
}) => {
  const [agentFocus, setAgentFocus] = useState<AgentFocus>('media_showcase');
  const [language, setLanguage] = useState<AgentLang>('en-IN');
  const [promptInput, setPromptInput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [draft, setDraft] = useState<AgentDraftOutput | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const areaSqFt = Math.max(800, Number(activeProject.builtUpAreaSqFt) || 3200);
  const location = activeProject.location || 'Bengaluru, Karnataka';

  const quickPresets: Array<{ label: string; focus: AgentFocus; prompt: string }> = [
    {
      label: 'Property Valuation & Yield',
      focus: 'real_estate',
      prompt: `Benchmark resale price, appreciation potential, and 0% brokerage rental yield for ${activeProject.name} (${areaSqFt} sq.ft) in ${location}.`,
    },
    {
      label: 'Create IG/FB Showcase Post',
      focus: 'media_showcase',
      prompt: `Draft an architectural showcase post and hashtags highlighting ${activeProject.name} in ${location} for home buyers, builders, and plot owners.`,
    },
    {
      label: '360° & Interior Story Hook',
      focus: 'media_showcase',
      prompt: `Write a compelling 360° tour and interior walkthrough caption showcasing finishes and natural ventilation for ${activeProject.name}.`,
    },
    {
      label: 'Direct Buyer Inquiry Pitch',
      focus: 'real_estate',
      prompt: `Prepare a direct WhatsApp and site-visit pitch highlighting BOQ transparency and IS-code build quality for ${activeProject.name}.`,
    },
  ];

  const handleRunAgent = async (overridePrompt?: string, overrideFocus?: AgentFocus) => {
    const focusToUse = overrideFocus || agentFocus;
    const objective =
      (overridePrompt ?? promptInput).trim() ||
      `Generate ${
        focusToUse === 'real_estate'
          ? 'real estate valuation, buyer persona, and direct sales positioning'
          : 'Instagram/Facebook media showcase post copy, architectural highlights, and hashtags'
      } for ${activeProject.name} (${areaSqFt} sq.ft) in ${location}.`;

    setIsRunning(true);
    setActionNotice(null);

    try {
      const [superRes, mediaRes] = await Promise.allSettled([
        fetch('/api/agent/super-run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: focusToUse,
            objective,
            language,
            projectData: {
              id: activeProject.id,
              name: activeProject.name,
              projectType: activeProject.projectType,
              location,
              builtUpAreaSqFt: areaSqFt,
              contingencyPercent: activeProject.contingencyPercent,
              status: activeProject.status,
              description: activeProject.description,
            },
            boqItems: [],
            useLiveMarketData: false,
          }),
        }).then((r) => (r.ok ? r.json() : null)),
        fetch('/api/media/generate-post', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            role: focusToUse === 'real_estate' ? 'real_estate' : 'architect',
            companyName: 'Realstate Media Platform',
            title: `${activeProject.name} — ${activeProject.projectType}`,
            priceLabel: `₹${((areaSqFt * 7800) / 10000000).toFixed(2)} Cr`,
            location,
            areaSpec: `${areaSqFt.toLocaleString()} sq.ft`,
            category: 'for_sale',
            projectContext: objective,
          }),
        }).then((r) => (r.ok ? r.json() : null)),
      ]);

      const superData = superRes.status === 'fulfilled' ? superRes.value : null;
      const mediaData = mediaRes.status === 'fulfilled' ? mediaRes.value : null;
      const report = superData?.agentReports?.[0];

      const estAssetCrores = ((areaSqFt * 7800) / 10000000).toFixed(2);
      const estMonthlyRentK = Math.round((areaSqFt * 38) / 1000);

      setDraft({
        headline:
          mediaData?.title ||
          superData?.missionTitle ||
          `${activeProject.name} — ${location}`,
        summary:
          mediaData?.caption ||
          report?.keyFinding ||
          `Positioned ${activeProject.name} (${areaSqFt.toLocaleString()} sq.ft) in ${location} with transparent IS-code specs and direct zero-brokerage representation.`,
        priceBand: `₹${estAssetCrores} Cr · ₹7,800/sq.ft`,
        rentalYield: `~₹${estMonthlyRentK}k/mo (5.8% – 9.2% yield)`,
        targetPersona:
          focusToUse === 'real_estate'
            ? 'End-User Villa Buyers & NRI Investors'
            : 'Plot Owners, Homeowners & Design Seekers',
        hashtags: Array.isArray(mediaData?.hashtags)
          ? mediaData.hashtags
          : ['#RealstateMedia', '#BengaluruRealEstate', '#ZeroBrokerage', '#ArchitectureIndia'],
        recommendations:
          Array.isArray(report?.recommendations) && report.recommendations.length > 0
            ? report.recommendations
            : [
                'Pair dusk exterior photography with line-item BOQ transparency to convert more qualified organic inquiries.',
                'Include 360° room walkthrough previews and direct WhatsApp contact details on every post.',
              ],
        modelUsed: superData?.modelUsed || 'Real Estate & Media AI Desk',
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handlePublishPost = () => {
    if (!draft) return;
    const newPost = {
      id: `eco-agent-${Date.now()}`,
      projectId: activeProject.id,
      type: 'photo',
      posterRole: agentFocus === 'real_estate' ? 'real_estate' : 'architect',
      posterName:
        agentFocus === 'real_estate'
          ? 'Realstate Media Properties'
          : 'Realstate Media Design Showcase',
      posterHandle:
        agentFocus === 'real_estate' ? 'realstate_media_blr' : 'realstate_design_blr',
      posterAvatar: agentFocus === 'real_estate' ? AVATARS.principal : AVATARS.seniorArchitect,
      posterPhone: agentFocus === 'real_estate' ? '+91 80 2559 1080' : '+91 94489 49831',
      title: draft.headline,
      caption: draft.summary,
      url: PROJECT_MEDIA.duskVillaCampaign,
      thumbnailUrl: PROJECT_MEDIA.duskVillaCampaign,
      aspectRatio: '4:5',
      platform: 'all',
      category: 'handover',
      propertyCategory: agentFocus === 'real_estate' ? 'for_sale' : 'architectural_design',
      listingStatus: agentFocus === 'real_estate' ? 'Verified Listing' : 'Portfolio Showcase',
      priceLabel: draft.priceBand.split('·')[0].trim(),
      location,
      areaSpec: `${areaSqFt.toLocaleString()} sq.ft`,
      bhkOrType: activeProject.projectType || 'Custom Residence',
      facing: 'AI Positioned',
      possessionStatus: 'Active Listing',
      postedAgo: 'Just now',
      uploadedAt: new Date().toISOString().slice(0, 10),
      architectAttribution: 'Realstate Media Verified',
      tags: ['AgentGenerated', 'RealstateMedia'],
      hashtags: draft.hashtags,
      likesCount: 1,
      viewsCount: 24,
      liked: true,
      saved: false,
      sharesCount: 0,
      comments: [],
    };
    appendPostToStorage(newPost);
    const msg = `Published "${draft.headline}" to Realstate Media feed.`;
    setActionNotice(msg);
    onItemCreated?.(msg);
  };

  const handleCopyCaption = () => {
    if (!draft) return;
    const text = `${draft.headline}\n${draft.summary}\n${draft.hashtags.join(' ')}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 1800);
  };

  return (
    <section
      id="realstate-media-ai-agent-panel"
      className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Real Estate &amp; Media AI Agents</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeProject.name}</span>
          </div>
          <p className="text-xs text-slate-400">
            Develop Real Estate valuations, Instagram/Facebook architectural posts, and buyer inquiry scripts in English, हिन्दी, or ಕನ್ನಡ.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setAgentFocus('real_estate')}
              className={`px-2.5 py-1.5 rounded-md font-semibold flex items-center gap-1.5 transition whitespace-nowrap ${
                agentFocus === 'real_estate'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>Real Estate Agent</span>
            </button>
            <button
              type="button"
              onClick={() => setAgentFocus('media_showcase')}
              className={`px-2.5 py-1.5 rounded-md font-semibold flex items-center gap-1.5 transition whitespace-nowrap ${
                agentFocus === 'media_showcase'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Media Showcase Agent</span>
            </button>
          </div>

          <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 text-xs">
            {(
              [
                { code: 'en-IN', label: 'EN' },
                { code: 'hi-IN', label: 'हिन्दी' },
                { code: 'kn-IN', label: 'ಕನ್ನಡ' },
              ] as Array<{ code: AgentLang; label: string }>
            ).map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLanguage(l.code)}
                className={`px-2 py-1 rounded-md font-medium transition ${
                  language === l.code
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Presets + Prompt Bar */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {quickPresets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              disabled={isRunning}
              onClick={() => {
                setAgentFocus(preset.focus);
                setPromptInput(preset.prompt);
                void handleRunAgent(preset.prompt, preset.focus);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-[11px] font-medium text-slate-300 hover:text-amber-300 whitespace-nowrap shrink-0 transition"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleRunAgent();
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder={`Ask ${
              agentFocus === 'real_estate' ? 'Real Estate Agent' : 'Media Showcase Agent'
            } to value property, draft showcase post, or prepare client pitch...`}
            className="flex-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isRunning}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isRunning ? 'Agent Working...' : 'Run Agent'}</span>
          </button>
        </form>
      </div>

      {/* Generated Agent Output + 1-Click Publish to Feed */}
      {draft && (
        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
            <div>
              <span className="text-[11px] font-mono text-amber-400">{draft.modelUsed}</span>
              <h4 className="text-sm font-bold text-white mt-0.5">{draft.headline}</h4>
            </div>
            <div className="flex items-center gap-4 text-xs tabular-nums shrink-0">
              <div>
                <span className="text-slate-500 block">Target Valuation</span>
                <span className="font-semibold text-emerald-400">{draft.priceBand}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Yield Forecast</span>
                <span className="font-semibold text-sky-300 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  <span>{draft.rentalYield}</span>
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">{draft.summary}</p>
          <p className="text-xs text-sky-400">{draft.hashtags.join(' ')}</p>

          <ul className="space-y-1 text-xs text-slate-400">
            {draft.recommendations.slice(0, 2).map((rec, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={handlePublishPost}
              className="px-3 py-1.5 rounded-lg bg-sky-500/15 border border-sky-500/40 hover:bg-sky-500/25 text-sky-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Publish to Media Feed</span>
            </button>

            <button
              type="button"
              onClick={handleCopyCaption}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition"
            >
              {copiedDraft ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Caption</span>
                </>
              )}
            </button>

            {onOpenSection && contextSection !== 'ads_2028' && (
              <button
                type="button"
                onClick={() => onOpenSection('ads_2028')}
                className="ml-auto text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap"
              >
                <Lock className="w-3 h-3" />
                <span>Ads Section (Scheduled Launch 2028)</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {actionNotice && (
        <div className="rounded-lg bg-emerald-950/40 border border-emerald-500/40 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionNotice}</span>
        </div>
      )}
    </section>
  );
};
