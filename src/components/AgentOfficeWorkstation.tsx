import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Building2,
  Calculator,
  TrendingUp,
  ShieldCheck,
  Sun,
  HardHat,
  Landmark,
  Camera,
  Lock,
  RefreshCw,
  Volume2,
  VolumeX,
  Download,
  CheckCircle2,
  Clock,
  Send,
  Calendar,
  Briefcase,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { Project, BOQItem } from '../types';
import { formatCurrency, CurrencyCode } from '../utils/formatters';
import { useAuth, isFreeProfile } from '../context/AuthContext';
import type {
  SuperAgentMissionResult,
  SuperAgentRole,
  SuperAgentReport,
} from './SuperAgentCommandCenter';

export type DailyCadenceMode = 'morning_standup' | 'twice_daily' | 'on_open';

interface OfficeDeskDefinition {
  id: Exclude<SuperAgentRole, 'auto_orchestrate'>;
  deskCode: string;
  bayName: string;
  agentName: string;
  shortRole: string;
  icon: React.ComponentType<{ className?: string }>;
  defaultFocus: string;
}

const STUDIO_DESKS: OfficeDeskDefinition[] = [
  {
    id: 'architect',
    deskCode: 'Desk 01',
    bayName: 'Design & Client Studio',
    agentName: 'Chief Architect',
    shortRole: 'Massing, Daylight & Spatial Grid',
    icon: Building2,
    defaultFocus: 'Verifying floor plate proportions, natural ventilation corridors, and setback envelopes.',
  },
  {
    id: 'media_showcase',
    deskCode: 'Desk 02',
    bayName: 'Design & Client Studio',
    agentName: 'Media Showcase',
    shortRole: 'Client Briefs & 4K Walkthroughs',
    icon: Camera,
    defaultFocus: 'Preparing owner progress visuals and milestone presentation highlights.',
  },
  {
    id: 'boq_qs',
    deskCode: 'Desk 03',
    bayName: 'Estimation & Procurement',
    agentName: 'BOQ & Cost QS',
    shortRole: 'IS 1200 Takeoffs & Cost Control',
    icon: Calculator,
    defaultFocus: 'Auditing active BOQ line quantities, division coverage, and contingency margin.',
  },
  {
    id: 'procurement',
    deskCode: 'Desk 04',
    bayName: 'Estimation & Procurement',
    agentName: 'Live Market Buyer',
    shortRole: 'Cement, Steel & RMC Mandi Watch',
    icon: TrendingUp,
    defaultFocus: 'Tracking regional wholesale prices for Grade-53 Cement, Fe550D TMT Steel, and M25 RMC.',
  },
  {
    id: 'compliance',
    deskCode: 'Desk 05',
    bayName: 'Engineering & Site QA',
    agentName: 'Structural & NBC',
    shortRole: 'IS 456, Seismic & Fire Code',
    icon: ShieldCheck,
    defaultFocus: 'Cross-checking ductile detailing, structural column spacing, and municipal compliance.',
  },
  {
    id: 'mep_solar',
    deskCode: 'Desk 06',
    bayName: 'Engineering & Site QA',
    agentName: 'MEP, Solar & RWH',
    shortRole: 'Solar PV, Rainwater & ECBC',
    icon: Sun,
    defaultFocus: 'Sizing rooftop solar PV capacity, rainwater recharge pit volume, and FRLS wiring loads.',
  },
  {
    id: 'site_billing',
    deskCode: 'Desk 07',
    bayName: 'Engineering & Site QA',
    agentName: 'Site & RA Billing',
    shortRole: 'Pour Gates & Stage Cashflow',
    icon: HardHat,
    defaultFocus: 'Monitoring slab pour readiness checks, curing logs, and contractor RA billing stages.',
  },
  {
    id: 'real_estate',
    deskCode: 'Desk 08',
    bayName: 'Asset & ROI Advisory',
    agentName: 'Real Estate & ROI',
    shortRole: 'Valuation & Zero-Brokerage Yield',
    icon: Landmark,
    defaultFocus: 'Benchmarking build cost per sq.ft against neighborhood rental and resale comparables.',
  },
];

const STUDIO_BAYS = [
  'Design & Client Studio',
  'Estimation & Procurement',
  'Engineering & Site QA',
  'Asset & ROI Advisory',
];

export interface DailyDeskUpdateItem {
  deskId: Exclude<SuperAgentRole, 'auto_orchestrate'>;
  agentName: string;
  bayName: string;
  status: 'ready' | 'action_required' | 'reviewed';
  metricLabel: string;
  metricValue: string;
  summary: string;
  actionItems: string[];
  updatedAt: string;
}

export interface DailyOfficeBriefing {
  id: string;
  dateKey: string;
  projectId: string;
  projectName: string;
  generatedAt: string;
  cadenceLabel: string;
  headline: string;
  executiveDigest: string;
  boqTotal: number;
  projectedTotal: number;
  estimatedSavings: number;
  complianceScore: number;
  missingTradesCount: number;
  ownerNote: string;
  reviewedDeskIds: string[];
  deskUpdates: DailyDeskUpdateItem[];
}

interface AgentOfficeWorkstationProps {
  activeProject: Project;
  boqItems: BOQItem[];
  currency?: string;
  onUpdateBOQItems?: (items: BOQItem[]) => void;
  onUpdateProject?: (project: Project) => void;
  onNavigateToBOQ?: () => void;
  initialDeskPrompt?: {
    deskId?: Exclude<SuperAgentRole, 'auto_orchestrate'>;
    prompt: string;
    nonce: number;
  } | null;
  onNotify?: (message: string, type?: 'success' | 'info') => void;
}

const DAILY_BRIEF_STORAGE_KEY = 'gouse_owner_daily_office_briefs_v1';
const CADENCE_STORAGE_KEY = 'gouse_owner_office_cadence_v1';
const OFFICE_LANG_STORAGE_KEY = 'gouse_owner_office_lang_v1';

type OfficeLanguage = 'en-IN' | 'hi-IN' | 'kn-IN';

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(dateKey: string): string {
  try {
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return dt.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dateKey;
  }
}

function DeskIllustration({ selected }: { selected: boolean }) {
  return (
    <svg
      viewBox="0 0 120 56"
      className="w-full h-12 shrink-0"
      aria-hidden="true"
    >
      {/* Studio desk surface */}
      <rect
        x="10"
        y="26"
        width="100"
        height="20"
        rx="4"
        fill={selected ? '#1e293b' : '#0f172a'}
        stroke={selected ? '#f59e0b' : '#334155'}
        strokeWidth="1.2"
      />
      {/* Dual monitors */}
      <rect
        x="28"
        y="10"
        width="30"
        height="14"
        rx="2"
        fill="#020617"
        stroke={selected ? '#fbbf24' : '#475569'}
        strokeWidth="1.2"
      />
      <rect
        x="62"
        y="10"
        width="30"
        height="14"
        rx="2"
        fill="#020617"
        stroke={selected ? '#38bdf8' : '#475569'}
        strokeWidth="1.2"
      />
      {/* Screen blueprint lines */}
      <line x1="33" y1="15" x2="52" y2="15" stroke={selected ? '#f59e0b' : '#64748b'} strokeWidth="1.2" />
      <line x1="33" y1="19" x2="47" y2="19" stroke="#475569" strokeWidth="1" />
      <line x1="67" y1="15" x2="86" y2="15" stroke={selected ? '#34d399' : '#64748b'} strokeWidth="1.2" />
      <line x1="67" y1="19" x2="80" y2="19" stroke="#475569" strokeWidth="1" />
      {/* Desk lamp */}
      <circle cx="19" cy="18" r="2.5" fill={selected ? '#fbbf24' : '#475569'} />
      <line x1="19" y1="20.5" x2="19" y2="26" stroke="#64748b" strokeWidth="1.2" />
      {/* Ergonomic chair back */}
      <rect
        x="48"
        y="48"
        width="24"
        height="5"
        rx="2.5"
        fill={selected ? '#f59e0b' : '#334155'}
      />
    </svg>
  );
}

export const AgentOfficeWorkstation: React.FC<AgentOfficeWorkstationProps> = ({
  activeProject,
  boqItems,
  currency = 'INR',
  onUpdateBOQItems,
  onNavigateToBOQ,
  initialDeskPrompt,
  onNotify,
}) => {
  const { user, openLoginModal } = useAuth();
  const isOwnerGouse = Boolean(user && user.role === 'owner' && isFreeProfile(user));

  const [selectedDeskId, setSelectedDeskId] = useState<Exclude<SuperAgentRole, 'auto_orchestrate'>>('architect');
  const [cadence, setCadence] = useState<DailyCadenceMode>(() => {
    if (typeof window === 'undefined') return 'morning_standup';
    const saved = window.localStorage.getItem(CADENCE_STORAGE_KEY);
    if (saved === 'twice_daily' || saved === 'on_open' || saved === 'morning_standup') {
      return saved;
    }
    return 'morning_standup';
  });

  const [officeLanguage, setOfficeLanguage] = useState<OfficeLanguage>(() => {
    if (typeof window === 'undefined') return 'en-IN';
    const saved = window.localStorage.getItem(OFFICE_LANG_STORAGE_KEY);
    if (saved === 'hi-IN' || saved === 'kn-IN' || saved === 'en-IN') {
      return saved;
    }
    return 'en-IN';
  });

  const [dailyBriefs, setDailyBriefs] = useState<DailyOfficeBriefing[]>([]);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(getTodayDateKey);
  const [deskFilter, setDeskFilter] = useState<'all' | 'action_required' | 'reviewed'>('all');
  const [deskTaskInput, setDeskTaskInput] = useState<string>('');
  const [isRefreshingOffice, setIsRefreshingOffice] = useState<boolean>(false);
  const [officeError, setOfficeError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoCheckedKeyRef = useRef<string>('');

  const currencyCode = (['INR', 'USD', 'EUR', 'GBP', 'AED'].includes(currency)
    ? currency
    : 'INR') as CurrencyCode;

  const formatMoney = useCallback(
    (amount: number) => formatCurrency(amount, currencyCode),
    [currencyCode]
  );

  const currentBoqTotal = useMemo(
    () =>
      (boqItems || []).reduce(
        (sum, item) => sum + (item.amount || Number(item.quantity) * Number(item.rate) || 0),
        0
      ),
    [boqItems]
  );

  // Persist cadence and language settings strictly for owner
  useEffect(() => {
    if (!isOwnerGouse || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CADENCE_STORAGE_KEY, cadence);
      window.localStorage.setItem(OFFICE_LANG_STORAGE_KEY, officeLanguage);
    } catch {
      // ignore storage errors
    }
  }, [cadence, officeLanguage, isOwnerGouse]);

  useEffect(() => {
    if (!initialDeskPrompt) return;
    if (initialDeskPrompt.deskId) {
      setSelectedDeskId(initialDeskPrompt.deskId);
    }
    if (initialDeskPrompt.prompt) {
      setDeskTaskInput(initialDeskPrompt.prompt);
    }
  }, [initialDeskPrompt]);

  // Load owner daily office briefs only when authenticated as Ar. S. Gouse (owner)
  useEffect(() => {
    if (!isOwnerGouse || typeof window === 'undefined') {
      setDailyBriefs([]);
      return;
    }
    try {
      const raw = window.localStorage.getItem(DAILY_BRIEF_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setDailyBriefs(parsed);
        }
      }
    } catch {
      // ignore storage read error
    }
  }, [isOwnerGouse]);

  const saveDailyBriefs = useCallback(
    (updater: (prev: DailyOfficeBriefing[]) => DailyOfficeBriefing[]) => {
      if (!isOwnerGouse) return;
      setDailyBriefs((prev) => {
        const next = updater(prev).slice(0, 30);
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(DAILY_BRIEF_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore storage quota errors
          }
        }
        return next;
      });
    },
    [isOwnerGouse]
  );

  const buildBriefingFromMission = useCallback(
    (
      mission: SuperAgentMissionResult | null,
      existing?: DailyOfficeBriefing
    ): DailyOfficeBriefing => {
      const dateKey = getTodayDateKey();
      const nowTime = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const areaSqFt = activeProject.builtUpAreaSqFt || 3500;
      const location = activeProject.location || 'Bangalore, India';
      const cadenceLabel =
        cadence === 'twice_daily'
          ? 'Morning & EOD Office Brief'
          : cadence === 'on_open'
          ? 'Live Office Sync'
          : 'Morning 9:00 AM Standup';

      const reportsById = new Map<string, SuperAgentReport>();
      mission?.agentReports?.forEach((r) => reportsById.set(r.agentId, r));

      const reviewedSet = new Set(existing?.reviewedDeskIds || []);

      const deskUpdates: DailyDeskUpdateItem[] = STUDIO_DESKS.map((desk) => {
        const report = reportsById.get(desk.id);
        const isReviewed = reviewedSet.has(desk.id);
        if (report) {
          return {
            deskId: desk.id,
            agentName: desk.agentName,
            bayName: desk.bayName,
            status: isReviewed
              ? 'reviewed'
              : report.status === 'action_required'
              ? 'action_required'
              : 'ready',
            metricLabel: report.metricLabel,
            metricValue: report.metricValue,
            summary: report.keyFinding,
            actionItems: report.recommendations.slice(0, 3),
            updatedAt: nowTime,
          };
        }

        // Deterministic live-project fallback summary per workstation desk
        const itemCount = boqItems?.length || 0;
        const missingCount = mission?.autonomousSummary?.boqHealthMetrics?.missingDivisions?.length ?? (itemCount < 6 ? 4 : 0);

        let metricLabel = 'Project Status';
        let metricValue = 'On Track';
        let summary = desk.defaultFocus;
        let actionItems: string[] = [`Confirm daily check-in for ${activeProject.name}`];
        let needsAction = false;

        if (desk.id === 'boq_qs') {
          metricLabel = 'Active BOQ';
          metricValue = formatMoney(currentBoqTotal);
          summary =
            itemCount === 0
              ? `BOQ sheet for ${activeProject.name} has 0 line items. Generate IS 1200 base schedule from ${areaSqFt.toLocaleString('en-IN')} sq.ft area.`
              : `Tracking ${itemCount} active BOQ line items (${formatMoney(currentBoqTotal)}) for ${areaSqFt.toLocaleString('en-IN')} sq.ft build.`;
          needsAction = itemCount < 5;
          actionItems = [
            missingCount > 0 ? `Review ${missingCount} unadded IS 1200 construction divisions` : 'Verify line quantities against latest floor area',
            'Maintain contingency reserve between 5% and 10%',
          ];
        } else if (desk.id === 'procurement') {
          metricLabel = 'Mandi Rates';
          metricValue = location.split(',')[0] || 'Regional';
          summary = `Daily wholesale watch in ${location}: Grade-53 Cement near ₹375/bag, Fe550D TMT Steel near ₹67,800/MT.`;
          actionItems = ['Lock wholesale steel & cement quotes before slab stage'];
        } else if (desk.id === 'architect') {
          metricLabel = 'Built-Up Area';
          metricValue = `${areaSqFt.toLocaleString('en-IN')} sq.ft`;
          summary = `${activeProject.name} (${activeProject.projectType || 'Architecture'}) envelope and daylight grid active in ${location}.`;
          actionItems = ['Confirm client elevation sign-off and setback clearances'];
        } else if (desk.id === 'compliance') {
          metricLabel = 'Code Gate';
          metricValue = `${mission?.metrics?.complianceScore ?? 88}/100`;
          summary = 'IS 456 RCC detailing, seismic Zone compliance, and municipal setback checks standing by.';
          actionItems = ['Verify structural drawings prior to excavation & PCC'];
        } else if (desk.id === 'mep_solar') {
          metricLabel = 'Solar + RWH';
          metricValue = `${Math.max(3, Math.round(areaSqFt / 650))} kWp`;
          summary = `Recommended ${Math.max(3, Math.round(areaSqFt / 650))} kWp rooftop PV system and rainwater recharge sizing ready.`;
          actionItems = ['Confirm shaft routing and inverter placement on terrace plan'];
        } else if (desk.id === 'site_billing') {
          metricLabel = 'Active Stage';
          metricValue = String(activeProject.status || 'Design').replace(/_/g, ' ');
          summary = `Site QA checklist aligned with current phase for ${activeProject.name}.`;
          actionItems = ['Inspect bar-bending schedule and cube test milestones'];
        } else if (desk.id === 'real_estate') {
          metricLabel = 'Cost / Sq.Ft';
          metricValue = areaSqFt > 0 && currentBoqTotal > 0 ? formatMoney(Math.round(currentBoqTotal / areaSqFt)) : 'Calibrating';
          summary = `Benchmarking asset yield and 0% brokerage positioning in ${location}.`;
          actionItems = ['Compare target finishing grade against neighborhood resale benchmark'];
        }

        return {
          deskId: desk.id,
          agentName: desk.agentName,
          bayName: desk.bayName,
          status: isReviewed ? 'reviewed' : needsAction ? 'action_required' : 'ready',
          metricLabel,
          metricValue,
          summary,
          actionItems,
          updatedAt: nowTime,
        };
      });

      const boqTotal = mission?.metrics?.currentBoqTotal ?? currentBoqTotal;
      const projectedTotal = mission?.metrics?.projectedOptimizedTotal ?? currentBoqTotal;
      const estimatedSavings = mission?.metrics?.estimatedSavings ?? 0;
      const complianceScore = mission?.metrics?.complianceScore ?? 88;
      const missingTradesCount =
        mission?.autonomousSummary?.boqHealthMetrics?.missingDivisions?.length ?? 0;

      const headline =
        mission?.missionTitle ||
        `Daily Office Briefing · ${activeProject.name}`;

      const executiveDigest =
        mission?.executiveSummary ||
        `All 8 specialist desks checked in for ${activeProject.name} (${areaSqFt.toLocaleString('en-IN')} sq.ft in ${location}). Active BOQ stands at ${formatMoney(boqTotal)} across ${boqItems?.length || 0} items.`;

      return {
        id: existing?.id || `brief-${activeProject.id}-${dateKey}`,
        dateKey,
        projectId: activeProject.id,
        projectName: activeProject.name,
        generatedAt: nowTime,
        cadenceLabel,
        headline,
        executiveDigest,
        boqTotal,
        projectedTotal,
        estimatedSavings,
        complianceScore,
        missingTradesCount,
        ownerNote: existing?.ownerNote || '',
        reviewedDeskIds: existing?.reviewedDeskIds || [],
        deskUpdates,
      };
    },
    [activeProject, boqItems, cadence, currentBoqTotal, formatMoney]
  );

  const handleRefreshOfficeUpdate = useCallback(
    async (targetRole: SuperAgentRole = 'auto_orchestrate', customDirective?: string) => {
      if (!isOwnerGouse || isRefreshingOffice) return;
      setIsRefreshingOffice(true);
      setOfficeError(null);

      try {
        const objective =
          customDirective?.trim() ||
          (officeLanguage === 'hi-IN'
            ? `Ar. S. Gouse के लिए ${activeProject.name} का निजी दैनिक ऑफिस अपडेट हिन्दी में तैयार करें। सभी 8 डेस्क के मुख्य निष्कर्ष, BOQ पूर्णता और मंडी दरें सारांशित करें।`
            : officeLanguage === 'kn-IN'
            ? `Ar. S. Gouse ಅವರಿಗೆ ${activeProject.name} ಯೋಜನೆಯ ಖಾಸಗಿ ದೈನಂದಿನ ಆಫೀಸ್ ವರದಿಯನ್ನು ಕನ್ನಡದಲ್ಲಿ ಸಿದ್ಧಪಡಿಸಿ. ಎಲ್ಲಾ 8 ಡೆಸ್ಕ್‌ಗಳ ಪ್ರಮುಖ ಅಂಶಗಳು, BOQ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ದರಗಳನ್ನು ಸಾರಾಂಶಿಸಿ.`
            : `Generate Ar. S. Gouse's private daily executive workstation update for ${activeProject.name}. Summarize concrete deliverables across all 8 studio desks, verify BOQ completeness, check regional material prices, and highlight priority owner decisions for today.`);

        const res = await fetch('/api/agent/super-run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: targetRole,
            objective,
            executionPolicy: 'supervised',
            triggerReason: 'scheduled_watch',
            activeProject,
            boqItems,
            currency: currencyCode,
            language: officeLanguage,
            useLiveMarketData: true,
          }),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const mission: SuperAgentMissionResult = await res.json();
        const todayKey = getTodayDateKey();

        saveDailyBriefs((prev) => {
          const existing = prev.find(
            (b) => b.projectId === activeProject.id && b.dateKey === todayKey
          );
          const updatedBrief = buildBriefingFromMission(mission, existing);
          const withoutToday = prev.filter(
            (b) => !(b.projectId === activeProject.id && b.dateKey === todayKey)
          );
          return [updatedBrief, ...withoutToday];
        });

        setSelectedDateKey(todayKey);
        if (customDirective) {
          setDeskTaskInput('');
          onNotify?.(`Desk assignment completed for ${activeProject.name}.`, 'success');
        } else {
          onNotify?.(`Today's office update refreshed across all 8 desks.`, 'success');
        }
      } catch (err: any) {
        setOfficeError(err?.message || 'Unable to sync live agent desks right now.');
        // Still record a local deterministic daily standup check-in so owner always has today's brief
        const todayKey = getTodayDateKey();
        saveDailyBriefs((prev) => {
          const existing = prev.find(
            (b) => b.projectId === activeProject.id && b.dateKey === todayKey
          );
          if (existing) return prev;
          return [buildBriefingFromMission(null, undefined), ...prev];
        });
      } finally {
        setIsRefreshingOffice(false);
      }
    },
    [
      activeProject,
      boqItems,
      buildBriefingFromMission,
      currencyCode,
      isOwnerGouse,
      isRefreshingOffice,
      officeLanguage,
      onNotify,
      saveDailyBriefs,
    ]
  );

  // Automatically create/sync today's owner standup brief once per project/day when owner opens the office
  useEffect(() => {
    if (!isOwnerGouse) return;
    const todayKey = getTodayDateKey();
    const checkKey = `${activeProject.id}::${todayKey}`;
    if (autoCheckedKeyRef.current === checkKey) return;

    const alreadyHasToday = dailyBriefs.some(
      (b) => b.projectId === activeProject.id && b.dateKey === todayKey
    );
    autoCheckedKeyRef.current = checkKey;

    if (!alreadyHasToday) {
      void handleRefreshOfficeUpdate('auto_orchestrate');
    }
  }, [activeProject.id, dailyBriefs, handleRefreshOfficeUpdate, isOwnerGouse]);

  // Briefs scoped strictly to active project
  const projectBriefs = useMemo(
    () =>
      dailyBriefs
        .filter((b) => b.projectId === activeProject.id)
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [dailyBriefs, activeProject.id]
  );

  const activeBrief = useMemo(() => {
    return (
      projectBriefs.find((b) => b.dateKey === selectedDateKey) ||
      projectBriefs[0] ||
      buildBriefingFromMission(null)
    );
  }, [projectBriefs, selectedDateKey, buildBriefingFromMission]);

  const selectedDeskMeta = useMemo(
    () => STUDIO_DESKS.find((d) => d.id === selectedDeskId) || STUDIO_DESKS[0],
    [selectedDeskId]
  );

  const selectedDeskUpdate = useMemo(
    () =>
      activeBrief.deskUpdates.find((u) => u.deskId === selectedDeskId) ||
      activeBrief.deskUpdates[0],
    [activeBrief, selectedDeskId]
  );

  const visibleDeskUpdates = useMemo(() => {
    if (deskFilter === 'all') return activeBrief.deskUpdates;
    if (deskFilter === 'reviewed') {
      return activeBrief.deskUpdates.filter((u) => u.status === 'reviewed');
    }
    return activeBrief.deskUpdates.filter((u) => u.status === 'action_required');
  }, [activeBrief, deskFilter]);

  const handleToggleDeskReviewed = (deskId: string) => {
    if (!isOwnerGouse) return;
    saveDailyBriefs((prev) => {
      const hasBrief = prev.some(
        (b) => b.projectId === activeProject.id && b.dateKey === activeBrief.dateKey
      );
      const list = hasBrief ? prev : [activeBrief, ...prev];
      return list.map((b) => {
        if (b.projectId !== activeProject.id || b.dateKey !== activeBrief.dateKey) return b;
        const reviewedSet = new Set(b.reviewedDeskIds || []);
        if (reviewedSet.has(deskId)) {
          reviewedSet.delete(deskId);
        } else {
          reviewedSet.add(deskId);
        }
        return {
          ...b,
          reviewedDeskIds: Array.from(reviewedSet),
          deskUpdates: b.deskUpdates.map((u) =>
            u.deskId === deskId
              ? { ...u, status: reviewedSet.has(deskId) ? 'reviewed' : 'ready' }
              : u
          ),
        };
      });
    });
  };

  const handleUpdateOwnerNote = (note: string) => {
    if (!isOwnerGouse) return;
    saveDailyBriefs((prev) => {
      const hasBrief = prev.some(
        (b) => b.projectId === activeProject.id && b.dateKey === activeBrief.dateKey
      );
      const list = hasBrief ? prev : [activeBrief, ...prev];
      return list.map((b) =>
        b.projectId === activeProject.id && b.dateKey === activeBrief.dateKey
          ? { ...b, ownerNote: note }
          : b
      );
    });
  };

  const handleListenDailyBrief = async () => {
    if (!isOwnerGouse) return;
    if (isSpeaking) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsSpeaking(false);
      return;
    }

    const cleanDigest = activeBrief.executiveDigest.replace(/[*#_]/g, '');
    const spokenText =
      officeLanguage === 'hi-IN'
        ? `नमस्ते गौस। ${activeProject.name} के लिए आज का ऑफिस अपडेट प्रस्तुत है। ${cleanDigest}`
        : officeLanguage === 'kn-IN'
        ? `ನಮಸ್ಕಾರ ಗೌಸ್. ${activeProject.name} ಯೋಜನೆಯ ಇಂದಿನ ಸ್ಟುಡಿಯೋ ಆಫೀಸ್ ವರದಿ ಹೀಗಿದೆ. ${cleanDigest}`
        : `Good day Gouse. Here is your daily studio office briefing for ${activeProject.name}. ${cleanDigest}`;
    setIsSpeaking(true);

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: spokenText, voiceName: 'Zephyr', language: officeLanguage }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.audioBase64) {
          const audio = new Audio(`data:audio/wav;base64,${data.audioBase64}`);
          audioRef.current = audio;
          audio.onended = () => setIsSpeaking(false);
          audio.onerror = () => setIsSpeaking(false);
          await audio.play();
          return;
        }
      }
    } catch {
      // Fallback below
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(spokenText);
      utt.lang = officeLanguage;
      utt.onend = () => setIsSpeaking(false);
      utt.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utt);
    } else {
      setIsSpeaking(false);
    }
  };

  const handleExportDailyBrief = () => {
    if (!isOwnerGouse) return;
    const lines = [
      `# Gouse AI Private Office Briefing (${activeBrief.dateKey})`,
      `Owner: Ar. S. Gouse (sgouse14@gmail.com)`,
      `Project: ${activeProject.name} · ${activeProject.location || 'India'}`,
      `Cadence: ${activeBrief.cadenceLabel} · Checked at ${activeBrief.generatedAt}`,
      '',
      `## Executive Summary`,
      activeBrief.executiveDigest,
      '',
      `- Current BOQ Total: ${formatMoney(activeBrief.boqTotal)}`,
      `- Projected Optimized Total: ${formatMoney(activeBrief.projectedTotal)}`,
      `- Compliance Readiness: ${activeBrief.complianceScore}/100`,
      '',
      `## Desk-by-Desk Office Updates`,
      ...activeBrief.deskUpdates.map(
        (u) =>
          `### ${u.agentName} (${u.bayName}) — ${u.metricLabel}: ${u.metricValue}\n${u.summary}\n${u.actionItems.map((item) => `- ${item}`).join('\n')}`
      ),
      ...(activeBrief.ownerNote ? ['', '## Owner Note', activeBrief.ownerNote] : []),
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Gouse_Daily_Office_Brief_${activeBrief.dateKey}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // STRICT OWNER-ONLY GUARD: never expose office desks or private daily updates to non-owner users
  if (!isOwnerGouse) {
    return (
      <section
        id="agent-office-workstation-locked"
        className="rounded-xl bg-slate-900 border border-slate-800 p-8 sm:p-12 flex flex-col items-center text-center space-y-4"
      >
        <div className="w-12 h-12 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center text-amber-400">
          <Lock className="w-5 h-5" />
        </div>
        <div className="space-y-1.5 max-w-md">
          <h2 className="text-lg font-bold text-white tracking-tight">
            Owner-Only Agent Office Workstation
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            This studio floor workstation and its daily executive agent briefings are private exclusively to Principal Owner{' '}
            <span className="text-slate-200 font-medium">Ar. S. Gouse (sgouse14@gmail.com)</span>.
          </p>
          {user && (
            <p className="text-xs text-slate-500 pt-1">
              Signed in currently as {user.name} ({user.role.replace(/_/g, ' ')})
            </p>
          )}
        </div>
        <button
          id="btn-owner-office-signin"
          type="button"
          onClick={openLoginModal}
          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          Sign In as Principal Owner
        </button>
      </section>
    );
  }

  const reviewedCount = activeBrief.deskUpdates.filter((u) => u.status === 'reviewed').length;
  const actionNeededCount = activeBrief.deskUpdates.filter((u) => u.status === 'action_required').length;

  return (
    <section id="agent-office-workstation" className="space-y-6">
      {/* Owner Office Header */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
              <span className="text-amber-400 font-semibold inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>Private Owner Office</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{user?.email || 'sgouse14@gmail.com'}</span>
              <span aria-hidden="true">·</span>
              <span>{formatReadableDate(activeBrief.dateKey)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activeProject.name}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Gouse AI Agent Office Workstation
            </h2>
            <p className="text-xs text-slate-400 max-w-3xl">
              Your private 8-desk architectural and engineering studio floor. Specialists work continuously on {activeProject.name} and deliver your dated daily briefing here.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Office Agent Language"
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-950 border border-slate-800"
            >
              {(
                [
                  { code: 'en-IN', label: 'English' },
                  { code: 'hi-IN', label: 'हिन्दी' },
                  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
                ] as Array<{ code: OfficeLanguage; label: string }>
              ).map((langOpt) => (
                <button
                  key={langOpt.code}
                  type="button"
                  onClick={() => setOfficeLanguage(langOpt.code)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition whitespace-nowrap ${
                    officeLanguage === langOpt.code
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {langOpt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <select
                aria-label="Daily Briefing Schedule"
                value={cadence}
                onChange={(e) => setCadence(e.target.value as DailyCadenceMode)}
                className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="morning_standup" className="bg-slate-900">
                  Daily 9:00 AM Standup
                </option>
                <option value="twice_daily" className="bg-slate-900">
                  Morning + 6:00 PM EOD
                </option>
                <option value="on_open" className="bg-slate-900">
                  Auto-Sync on Office Open
                </option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleListenDailyBrief}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {isSpeaking ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                  <span>Stop Audio</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                  <span>Listen to Update</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportDailyBrief}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span>Export Brief</span>
            </button>

            <button
              id="btn-refresh-daily-office"
              type="button"
              disabled={isRefreshingOffice}
              onClick={() => void handleRefreshOfficeUpdate('auto_orchestrate')}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingOffice ? 'animate-spin' : ''}`} />
              <span>{isRefreshingOffice ? 'Updating Desks...' : "Refresh Today's Update"}</span>
            </button>
          </div>
        </div>

        {/* Clean Summary Strip (Tabular Figures) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-slate-800">
          <div>
            <div className="text-xs text-slate-400">Active BOQ Estimate</div>
            <div className="text-base font-bold text-white tabular-nums mt-0.5">
              {formatMoney(activeBrief.boqTotal)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Compliance Readiness</div>
            <div className="text-base font-bold text-emerald-400 tabular-nums mt-0.5">
              {activeBrief.complianceScore} / 100
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Desks Reviewed Today</div>
            <div className="text-base font-bold text-amber-300 tabular-nums mt-0.5">
              {reviewedCount} / {STUDIO_DESKS.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Action Items Open</div>
            <div className="text-base font-bold text-slate-200 tabular-nums mt-0.5">
              {actionNeededCount}
            </div>
          </div>
        </div>

        {officeError && (
          <div className="rounded-lg bg-slate-950 border border-amber-500/40 px-3 py-2 text-xs text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{officeError}</span>
          </div>
        )}
      </div>

      {/* Main 2-Column Studio Floor + Active Desk Workstation Brief */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: Architectural Studio Office Floor Plan (8 Specialist Desks across 4 Bays) */}
        <div className="xl:col-span-7 rounded-xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-amber-400" />
                <span>Studio Office Floor Plan · 8 Active Workstations</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Select any workstation desk to inspect work in progress or assign a direct task.
              </p>
            </div>
            {onNavigateToBOQ && (
              <button
                type="button"
                onClick={onNavigateToBOQ}
                className="text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
              >
                Open Live BOQ
              </button>
            )}
          </div>

          <div className="space-y-4">
            {STUDIO_BAYS.map((bayName, bayIdx) => {
              const bayDesks = STUDIO_DESKS.filter((d) => d.bayName === bayName);
              return (
                <div key={bayName} className="space-y-2 pt-3 first:pt-0 border-t first:border-t-0 border-slate-800/80">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold text-slate-300">
                      0{bayIdx + 1}. {bayName}
                    </span>
                    <span className="tabular-nums">{bayDesks.length} desks</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {bayDesks.map((desk) => {
                      const Icon = desk.icon;
                      const update = activeBrief.deskUpdates.find((u) => u.deskId === desk.id);
                      const isSelected = selectedDeskId === desk.id;
                      const statusText =
                        update?.status === 'reviewed'
                          ? 'Reviewed'
                          : update?.status === 'action_required'
                          ? 'Needs Review'
                          : 'Working';

                      return (
                        <button
                          key={desk.id}
                          id={`office-desk-${desk.id}`}
                          type="button"
                          onClick={() => setSelectedDeskId(desk.id)}
                          className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between gap-2 ${
                            isSelected
                              ? 'bg-slate-950 border-amber-500 text-white'
                              : 'bg-slate-950/60 border-slate-800 hover:border-slate-600 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-amber-400' : 'text-slate-400'}`} />
                              <span className="text-xs font-semibold truncate">{desk.agentName}</span>
                            </div>
                            <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                              {desk.deskCode}
                            </span>
                          </div>

                          <DeskIllustration selected={isSelected} />

                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span
                                className={
                                  update?.status === 'reviewed'
                                    ? 'text-emerald-400 font-medium'
                                    : update?.status === 'action_required'
                                    ? 'text-amber-400 font-medium'
                                    : 'text-sky-400 font-medium'
                                }
                              >
                                {statusText}
                              </span>
                              <span className="text-slate-300 font-mono tabular-nums truncate">
                                {update?.metricValue || 'Active'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                              {update?.summary || desk.defaultFocus}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Active Desk Inspection & Task Assignment */}
        <div className="xl:col-span-5 rounded-xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span>{selectedDeskMeta.deskCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedDeskMeta.bayName}</span>
                </div>
                <h3 className="text-base font-bold text-white">{selectedDeskMeta.agentName}</h3>
                <p className="text-xs text-slate-400">{selectedDeskMeta.shortRole}</p>
              </div>

              <button
                id="btn-mark-desk-reviewed"
                type="button"
                onClick={() => handleToggleDeskReviewed(selectedDeskMeta.id)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  selectedDeskUpdate?.status === 'reviewed'
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-950 border-slate-700 hover:border-amber-500/50 text-slate-200'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {selectedDeskUpdate?.status === 'reviewed' ? 'Reviewed' : 'Mark Reviewed'}
                </span>
              </button>
            </div>

            {/* Key Desk Metric & Finding */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  {selectedDeskUpdate?.metricLabel || 'Current Focus'}
                </span>
                <span className="font-mono font-semibold text-amber-300 tabular-nums">
                  {selectedDeskUpdate?.metricValue || 'Active'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {selectedDeskUpdate?.summary || selectedDeskMeta.defaultFocus}
              </p>
            </div>

            {/* Today's Deliverables at This Desk */}
            <div className="space-y-2 pt-3 border-t border-slate-800">
              <div className="text-xs font-semibold text-slate-300">
                Today&apos;s Workstation Deliverables
              </div>
              <ul className="space-y-2">
                {(selectedDeskUpdate?.actionItems || [selectedDeskMeta.defaultFocus]).map((item, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Direct Task Assignment to Selected Workstation */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!deskTaskInput.trim() || isRefreshingOffice) return;
                void handleRefreshOfficeUpdate(selectedDeskMeta.id, deskTaskInput);
              }}
              className="space-y-2"
            >
              <label
                htmlFor="input-assign-desk-task"
                className="block text-xs font-medium text-slate-300"
              >
                Assign Direct Task to {selectedDeskMeta.agentName}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="input-assign-desk-task"
                  type="text"
                  value={deskTaskInput}
                  onChange={(e) => setDeskTaskInput(e.target.value)}
                  placeholder={`Ask ${selectedDeskMeta.agentName} to check or update...`}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  disabled={!deskTaskInput.trim() || isRefreshingOffice}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Assign</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Daily Executive Briefing History & Owner Sign-off Feed */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-400" />
              <span>Daily Executive Updates for Ar. S. Gouse</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeBrief.cadenceLabel} · Checked at {activeBrief.generatedAt}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {projectBriefs.length > 0 && (
              <select
                aria-label="Select Daily Briefing Date"
                value={activeBrief.dateKey}
                onChange={(e) => setSelectedDateKey(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                {projectBriefs.map((b) => (
                  <option key={b.id} value={b.dateKey} className="bg-slate-900">
                    {formatReadableDate(b.dateKey)}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg">
              {(
                [
                  { id: 'all', label: 'All Desks' },
                  { id: 'action_required', label: 'Needs Review' },
                  { id: 'reviewed', label: 'Reviewed' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDeskFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    deskFilter === tab.id
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Executive Digest Summary */}
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-4xl">
          {activeBrief.executiveDigest}
        </p>

        {/* Clean High-Density Desk Check-In Table */}
        {visibleDeskUpdates.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400 border border-slate-800 rounded-lg bg-slate-950/40">
            No workstation updates match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Workstation</th>
                  <th className="py-2.5 px-3 font-medium">Studio Bay</th>
                  <th className="py-2.5 px-3 font-medium">Daily Report</th>
                  <th className="py-2.5 px-3 font-medium text-right">Metric</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Owner Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {visibleDeskUpdates.map((item) => (
                  <tr
                    key={item.deskId}
                    onClick={() => setSelectedDeskId(item.deskId)}
                    className="hover:bg-slate-950/60 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pr-3 font-semibold text-white whitespace-nowrap">
                      {item.agentName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap">
                      {item.bayName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 max-w-md truncate">
                      {item.summary}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-amber-300 tabular-nums whitespace-nowrap">
                      {item.metricValue}
                    </td>
                    <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleDeskReviewed(item.deskId);
                        }}
                        className={`text-xs font-medium ${
                          item.status === 'reviewed'
                            ? 'text-emerald-400'
                            : item.status === 'action_required'
                            ? 'text-amber-400'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {item.status === 'reviewed'
                          ? 'Reviewed'
                          : item.status === 'action_required'
                          ? 'Review Needed'
                          : 'Acknowledge'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Owner's Private Daily Note */}
        <div className="pt-3 border-t border-slate-800 space-y-1.5">
          <label
            htmlFor="input-owner-daily-note"
            className="block text-xs font-medium text-slate-400"
          >
            Owner&apos;s Private Decision Log ({formatReadableDate(activeBrief.dateKey)})
          </label>
          <textarea
            id="input-owner-daily-note"
            rows={2}
            value={activeBrief.ownerNote}
            onChange={(e) => handleUpdateOwnerNote(e.target.value)}
            placeholder="Record your private notes, material approvals, or instructions for tomorrow's standup..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
          />
        </div>
      </div>
    </section>
  );
};
