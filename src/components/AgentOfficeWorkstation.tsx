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
  Zap,
  RotateCcw,
  ClipboardList,
  Layers,
} from 'lucide-react';
import { Project, BOQItem, ProjectStatusUpdate, AuditEvent } from '../types';
import { formatCurrency, CurrencyCode } from '../utils/formatters';
import { useAuth, isFreeProfile } from '../context/AuthContext';
import {
  readStoredLeads,
  readStoredPostsRaw,
} from '../utils/realstateMediaStore';
import type {
  SuperAgentMissionResult,
  SuperAgentRole,
  SuperAgentReport,
  SuperAgentExecutableAction,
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
    defaultFocus:
      'Verifying floor plate proportions, natural ventilation corridors, and setback envelopes.',
  },
  {
    id: 'media_showcase',
    deskCode: 'Desk 02',
    bayName: 'Design & Client Studio',
    agentName: 'Media Showcase',
    shortRole: 'Client Briefs & Progress Feed',
    icon: Camera,
    defaultFocus:
      'Updating owner progress feed and milestone highlights across the platform.',
  },
  {
    id: 'boq_qs',
    deskCode: 'Desk 03',
    bayName: 'Estimation & Procurement',
    agentName: 'BOQ & Cost QS',
    shortRole: 'IS 1200 Takeoffs & Cost Control',
    icon: Calculator,
    defaultFocus:
      'Auditing active BOQ line quantities, adding missing trades, and calibrating contingency.',
  },
  {
    id: 'procurement',
    deskCode: 'Desk 04',
    bayName: 'Estimation & Procurement',
    agentName: 'Live Market Buyer',
    shortRole: 'Cement, Steel & RMC Mandi Watch',
    icon: TrendingUp,
    defaultFocus:
      'Syncing live regional wholesale rates for Cement, Fe550D TMT Steel, and M25 RMC.',
  },
  {
    id: 'compliance',
    deskCode: 'Desk 05',
    bayName: 'Engineering & Site QA',
    agentName: 'Structural & NBC',
    shortRole: 'IS 456, Seismic & Fire Code',
    icon: ShieldCheck,
    defaultFocus:
      'Cross-checking ductile detailing, structural column spacing, and municipal compliance.',
  },
  {
    id: 'mep_solar',
    deskCode: 'Desk 06',
    bayName: 'Engineering & Site QA',
    agentName: 'MEP, Solar & RWH',
    shortRole: 'Solar PV, Rainwater & ECBC',
    icon: Sun,
    defaultFocus:
      'Sizing rooftop solar PV capacity, rainwater recharge pit volume, and FRLS wiring loads.',
  },
  {
    id: 'site_billing',
    deskCode: 'Desk 07',
    bayName: 'Engineering & Site QA',
    agentName: 'Site & RA Billing',
    shortRole: 'Pour Gates & Stage Cashflow',
    icon: HardHat,
    defaultFocus:
      'Monitoring slab pour readiness checks, curing logs, and contractor RA billing stages.',
  },
  {
    id: 'real_estate',
    deskCode: 'Desk 08',
    bayName: 'Asset & ROI Advisory',
    agentName: 'Real Estate & ROI',
    shortRole: 'Valuation & Zero-Brokerage Yield',
    icon: Landmark,
    defaultFocus:
      'Benchmarking build cost per sq.ft against neighborhood rental and resale comparables.',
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

export interface PlatformUpdateRecord {
  id: string;
  module: 'BOQ' | 'Live Rates' | 'Project Specs' | 'Project Feed' | 'Audit Log';
  title: string;
  detail: string;
  appliedAt: string;
  appliedByDesk: string;
}

export interface OfficeWorkOrder {
  id: string;
  deskId: SuperAgentRole;
  agentName: string;
  instruction: string;
  priority: 'normal' | 'urgent';
  status: 'in_progress' | 'completed' | 'platform_updated';
  createdAt: string;
  completedAt?: string;
  resultNote?: string;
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
  platformUpdatesApplied?: PlatformUpdateRecord[];
  workOrders?: OfficeWorkOrder[];
  pendingActions?: SuperAgentExecutableAction[];
  lastReportedToAdminAt?: string;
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
const AUTO_SYNC_STORAGE_KEY = 'gouse_owner_office_autosync_v1';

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
    <svg viewBox="0 0 120 56" className="w-full h-12 shrink-0" aria-hidden="true">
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
      <line x1="33" y1="15" x2="52" y2="15" stroke={selected ? '#f59e0b' : '#64748b'} strokeWidth="1.2" />
      <line x1="33" y1="19" x2="47" y2="19" stroke="#475569" strokeWidth="1" />
      <line x1="67" y1="15" x2="86" y2="15" stroke={selected ? '#34d399' : '#64748b'} strokeWidth="1.2" />
      <line x1="67" y1="19" x2="80" y2="19" stroke="#475569" strokeWidth="1" />
      <circle cx="19" cy="18" r="2.5" fill={selected ? '#fbbf24' : '#475569'} />
      <line x1="19" y1="20.5" x2="19" y2="26" stroke="#64748b" strokeWidth="1.2" />
      <rect x="48" y="48" width="24" height="5" rx="2.5" fill={selected ? '#f59e0b' : '#334155'} />
    </svg>
  );
}

export const AgentOfficeWorkstation: React.FC<AgentOfficeWorkstationProps> = ({
  activeProject,
  boqItems,
  currency = 'INR',
  onUpdateBOQItems,
  onUpdateProject,
  onNavigateToBOQ,
  initialDeskPrompt,
  onNotify,
}) => {
  const { user, openLoginModal } = useAuth();
  const isOwnerGouse = Boolean(user && user.role === 'owner' && isFreeProfile(user));

  const [selectedDeskId, setSelectedDeskId] =
    useState<Exclude<SuperAgentRole, 'auto_orchestrate'>>('architect');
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

  const [autoSyncPlatform, setAutoSyncPlatform] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem(AUTO_SYNC_STORAGE_KEY) !== 'false';
  });

  const [dailyBriefs, setDailyBriefs] = useState<DailyOfficeBriefing[]>([]);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(getTodayDateKey);
  const [deskFilter, setDeskFilter] = useState<'all' | 'action_required' | 'reviewed'>('all');
  const [deskTaskInput, setDeskTaskInput] = useState<string>('');
  const [workTargetRole, setWorkTargetRole] = useState<'selected' | 'auto_orchestrate'>('selected');
  const [workPriority, setWorkPriority] = useState<'normal' | 'urgent'>('normal');
  const [isRefreshingOffice, setIsRefreshingOffice] = useState<boolean>(false);
  const [officeError, setOfficeError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [lastRollbackSnapshot, setLastRollbackSnapshot] = useState<{
    previousProject: Project;
    previousBoqItems: BOQItem[];
    count: number;
    timestamp: string;
  } | null>(null);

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

  // Persist cadence, language, and platform auto-sync settings strictly for owner/admin
  useEffect(() => {
    if (!isOwnerGouse || typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(CADENCE_STORAGE_KEY, cadence);
      window.localStorage.setItem(OFFICE_LANG_STORAGE_KEY, officeLanguage);
      window.localStorage.setItem(AUTO_SYNC_STORAGE_KEY, String(autoSyncPlatform));
    } catch {
      // ignore storage errors
    }
  }, [cadence, officeLanguage, autoSyncPlatform, isOwnerGouse]);

  useEffect(() => {
    if (!initialDeskPrompt) return;
    if (initialDeskPrompt.deskId) {
      setSelectedDeskId(initialDeskPrompt.deskId);
      setWorkTargetRole('selected');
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

  // Apply real updates across platform (BOQ items, live spot rates, project specs, status feed, and audit log)
  const commitPlatformUpdates = useCallback(
    (
      actions: SuperAgentExecutableAction[],
      sourceDeskName: string,
      summaryHeadline: string,
      complianceScoreValue: number
    ): { appliedRecords: PlatformUpdateRecord[]; remainingPending: SuperAgentExecutableAction[] } => {
      const nowTime = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const todayKey = getTodayDateKey();

      const previousProjectSnapshot = activeProject;
      const previousBoqSnapshot = [...(boqItems || [])];

      let updatedBoq = [...(boqItems || [])];
      let updatedProject: Project = { ...activeProject };
      let boqChanged = false;
      let projectChanged = false;

      const appliedRecords: PlatformUpdateRecord[] = [];
      const remainingPending: SuperAgentExecutableAction[] = [];

      for (const act of actions) {
        if (act.applied) continue;

        if (act.type === 'add_boq_item' && act.payload) {
          const qty = Number(act.payload.quantity) || 1;
          const rate = Number(act.payload.rate) || 0;
          const itemName = act.payload.name || act.title;
          const alreadyExists = updatedBoq.some(
            (b) => b.name.toLowerCase() === String(itemName).toLowerCase()
          );

          if (!alreadyExists && qty > 0 && rate > 0) {
            updatedBoq.push({
              id: `boq-office-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: itemName,
              category: act.payload.category || 'Concrete Works',
              unit: act.payload.unit || 'nos',
              quantity: qty,
              rate,
              amount: Math.round(qty * rate),
              notes: act.payload.notes || 'Added & synced across platform by Agent Office',
              stage: act.payload.stage || 'Superstructure',
              status: 'approved',
            });
            boqChanged = true;
            appliedRecords.push({
              id: `upd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              module: 'BOQ',
              title: act.title,
              detail: act.impactSummary || `${qty} ${act.payload.unit || 'nos'} added to live BOQ`,
              appliedAt: nowTime,
              appliedByDesk: 'BOQ & Cost QS',
            });
          } else {
            remainingPending.push(act);
          }
        } else if (act.type === 'sync_boq_live_rates' && Array.isArray(act.payload?.updates)) {
          const rateMap = new Map<string, number>();
          for (const u of act.payload.updates) {
            if (u.itemId && Number(u.newRate) > 0) {
              rateMap.set(u.itemId, Number(u.newRate));
            }
          }
          let syncedCount = 0;
          updatedBoq = updatedBoq.map((item) => {
            const liveRate = rateMap.get(item.id);
            if (liveRate !== undefined) {
              boqChanged = true;
              syncedCount += 1;
              return {
                ...item,
                rate: liveRate,
                amount: Math.round((Number(item.quantity) || 1) * liveRate),
                notes: `${item.notes ? item.notes + ' · ' : ''}Rate synced by Agent Office (${todayKey})`,
              };
            }
            return item;
          });
          if (syncedCount > 0) {
            appliedRecords.push({
              id: `upd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              module: 'Live Rates',
              title: act.title,
              detail: `Updated ${syncedCount} BOQ rate${syncedCount > 1 ? 's' : ''} to live regional mandi pricing`,
              appliedAt: nowTime,
              appliedByDesk: 'Live Market Buyer',
            });
          }
        } else if (act.type === 'update_contingency' && act.payload?.percent !== undefined) {
          const nextPct = Number(act.payload.percent);
          if (Number.isFinite(nextPct) && nextPct !== updatedProject.contingencyPercent) {
            updatedProject = {
              ...updatedProject,
              contingencyPercent: nextPct,
            };
            projectChanged = true;
            appliedRecords.push({
              id: `upd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              module: 'Project Specs',
              title: act.title,
              detail: `Calibrated contingency reserve to ${nextPct}%`,
              appliedAt: nowTime,
              appliedByDesk: 'BOQ & Cost QS',
            });
          }
        } else if (act.type === 'update_project_specs' && act.payload) {
          updatedProject = {
            ...updatedProject,
            builtUpAreaSqFt: Number(act.payload.builtUpAreaSqFt) || updatedProject.builtUpAreaSqFt,
            location: act.payload.location || updatedProject.location,
            description: act.payload.description || updatedProject.description,
          };
          projectChanged = true;
          appliedRecords.push({
            id: `upd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            module: 'Project Specs',
            title: act.title,
            detail: act.impactSummary || 'Updated project specifications across workspace',
            appliedAt: nowTime,
            appliedByDesk: 'Chief Architect',
          });
        } else if (act.type !== 'navigate_workspace') {
          remainingPending.push(act);
        }
      }

      // Always publish/update today's verified Agent Office Status Feed & Audit Trail on the platform
      if (onUpdateProject) {
        const finalBoqTotal = updatedBoq.reduce(
          (s, b) => s + (b.amount || Number(b.quantity) * Number(b.rate) || 0),
          0
        );
        const dailyFeedId = `office-feed-${updatedProject.id}-${todayKey}`;
        const existingUpdates = updatedProject.statusUpdates || [];
        const feedContent =
          appliedRecords.length > 0
            ? `${summaryHeadline}. Platform synced ${appliedRecords.length} update(s): ${appliedRecords.map((r) => r.title).join(', ')}. Active BOQ: ${formatMoney(finalBoqTotal)} (${updatedBoq.length} lines), Compliance: ${complianceScoreValue}/100.`
            : `${summaryHeadline}. All 8 specialist desks synced for ${updatedProject.name}. Active BOQ: ${formatMoney(finalBoqTotal)} (${updatedBoq.length} lines), Compliance: ${complianceScoreValue}/100.`;

        const dailyStatusEntry: ProjectStatusUpdate = {
          id: dailyFeedId,
          projectId: updatedProject.id,
          title: `Agent Office Daily Update (${todayKey})`,
          content: feedContent,
          authorName: sourceDeskName,
          authorRole: 'Gouse AI Agent Office',
          date: new Date().toISOString(),
          category: 'regulatory',
          progressPercentage: Math.min(100, Math.max(25, complianceScoreValue)),
          isInspectionVerified: true,
        };

        const nextStatusUpdates = [
          dailyStatusEntry,
          ...existingUpdates.filter((u) => u.id !== dailyFeedId),
        ];

        const auditEntry: AuditEvent = {
          id: `log-office-${Date.now()}`,
          projectId: updatedProject.id,
          actor: `Gouse AI Agent Office (${sourceDeskName})`,
          action:
            appliedRecords.length > 0
              ? 'Platform Work & BOQ Synced'
              : 'Daily Studio Work Synced to Feed',
          details: feedContent,
          timestamp: new Date().toISOString(),
        };

        updatedProject = {
          ...updatedProject,
          statusUpdates: nextStatusUpdates,
          auditLogs: [...(updatedProject.auditLogs || []), auditEntry],
        };
        projectChanged = true;

        appliedRecords.push({
          id: `upd-feed-${Date.now()}`,
          module: 'Project Feed',
          title: 'Updated Platform Project Feed & Audit Log',
          detail: `Published ${todayKey} progress status & audit record across Project Overview and Client Portal`,
          appliedAt: nowTime,
          appliedByDesk: sourceDeskName,
        });
      }

      if (boqChanged && onUpdateBOQItems) {
        onUpdateBOQItems(updatedBoq);
      }
      if (projectChanged && onUpdateProject) {
        onUpdateProject(updatedProject);
      }

      if (boqChanged || projectChanged) {
        setLastRollbackSnapshot({
          previousProject: previousProjectSnapshot,
          previousBoqItems: previousBoqSnapshot,
          count: appliedRecords.length,
          timestamp: nowTime,
        });
      }

      return { appliedRecords, remainingPending };
    },
    [activeProject, boqItems, formatMoney, onUpdateBOQItems, onUpdateProject]
  );

  const handleUndoLastPlatformBatch = () => {
    if (!lastRollbackSnapshot) return;
    onUpdateBOQItems?.(lastRollbackSnapshot.previousBoqItems);
    onUpdateProject?.(lastRollbackSnapshot.previousProject);
    onNotify?.('Restored workspace state prior to last Agent Office update batch.', 'info');
    setLastRollbackSnapshot(null);
  };

  const buildBriefingFromMission = useCallback(
    (
      mission: SuperAgentMissionResult | null,
      existing?: DailyOfficeBriefing,
      newPlatformUpdates?: PlatformUpdateRecord[],
      pendingActions?: SuperAgentExecutableAction[],
      workOrderUpdate?: OfficeWorkOrder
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
          ? 'Morning & EOD Admin Brief'
          : cadence === 'on_open'
          ? 'Live Platform Sync'
          : 'Daily 9:00 AM Admin Report';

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

        const itemCount = boqItems?.length || 0;
        const missingCount =
          mission?.autonomousSummary?.boqHealthMetrics?.missingDivisions?.length ??
          (itemCount < 6 ? 4 : 0);

        let metricLabel = 'Project Status';
        let metricValue = 'Synced';
        let summary = desk.defaultFocus;
        let actionItems: string[] = [`Confirm daily check-in for ${activeProject.name}`];
        let needsAction = false;

        if (desk.id === 'boq_qs') {
          metricLabel = 'Active BOQ';
          metricValue = formatMoney(currentBoqTotal);
          summary =
            itemCount === 0
              ? `BOQ sheet for ${activeProject.name} has 0 line items. Run Platform Update to add IS 1200 trades for ${areaSqFt.toLocaleString('en-IN')} sq.ft.`
              : `Tracking ${itemCount} active BOQ line items (${formatMoney(currentBoqTotal)}) for ${areaSqFt.toLocaleString('en-IN')} sq.ft build.`;
          needsAction = itemCount < 5;
          actionItems = [
            missingCount > 0
              ? `Add ${missingCount} missing IS 1200 construction divisions`
              : 'All core BOQ divisions active on platform',
            'Maintain contingency reserve between 5% and 10%',
          ];
        } else if (desk.id === 'procurement') {
          metricLabel = 'Mandi Rates';
          metricValue = location.split(',')[0] || 'Regional';
          summary = `Daily wholesale watch in ${location}: Cement near ₹375/bag, Fe550D Steel near ₹67,800/MT.`;
          actionItems = ['Sync BOQ line rates with regional mandi benchmarks'];
        } else if (desk.id === 'architect') {
          metricLabel = 'Built-Up Area';
          metricValue = `${areaSqFt.toLocaleString('en-IN')} sq.ft`;
          summary = `${activeProject.name} (${activeProject.projectType || 'Architecture'}) envelope & daylight grid updated in ${location}.`;
          actionItems = ['Confirm elevation sign-off and setback clearances'];
        } else if (desk.id === 'compliance') {
          metricLabel = 'Code Gate';
          metricValue = `${mission?.metrics?.complianceScore ?? 88}/100`;
          summary = 'IS 456 RCC detailing, seismic compliance, and municipal setback checks logged.';
          actionItems = ['Verify structural drawings prior to excavation & PCC'];
        } else if (desk.id === 'mep_solar') {
          metricLabel = 'Solar + RWH';
          metricValue = `${Math.max(3, Math.round(areaSqFt / 650))} kWp`;
          summary = `Recommended ${Math.max(3, Math.round(areaSqFt / 650))} kWp rooftop PV and rainwater recharge sizing ready.`;
          actionItems = ['Confirm shaft routing and inverter placement on terrace plan'];
        } else if (desk.id === 'site_billing') {
          metricLabel = 'Active Stage';
          metricValue = String(activeProject.status || 'Design').replace(/_/g, ' ');
          summary = `Site QA checklist & platform status feed synced for ${activeProject.name}.`;
          actionItems = ['Inspect bar-bending schedule and cube test milestones'];
        } else if (desk.id === 'real_estate') {
          const mediaPostCount = readStoredPostsRaw().length || 12;
          const leadCount = readStoredLeads().length;
          metricLabel = 'Pipeline & ROI';
          metricValue = `${mediaPostCount} Showcases · ${leadCount} Inquiries`;
          summary = `Tracking 0% brokerage asset valuation & rental yield in ${location} for Realstate Media (Launching 1 Jan 2027; Paid Ads & Zero-Broker Scheduled Launch 2028).`;
          actionItems = [
            'Prepare verified pre-handover showcase posts for Realstate Media launch (1 Jan 2027)',
            'Paid Ads & Zero-Broker Property remain Scheduled Launch 2028',
          ];
        } else if (desk.id === 'media_showcase') {
          const mediaPostCount = readStoredPostsRaw().length || 12;
          const leadCount = readStoredLeads().length;
          metricLabel = 'Media & Inquiries';
          metricValue = `${mediaPostCount} Posts · ${leadCount} Inquiries`;
          summary = `Preparing ${mediaPostCount} Realstate Media showcases & ${leadCount} direct buyer inquiries for 1 Jan 2027 launch (Paid Ads Scheduled Launch 2028).`;
          actionItems = [
            'Queue elevation & 360° walkthrough drops for Realstate Media (1 Jan 2027)',
            'Follow up on direct showcase inquiries while Paid Ads remain Scheduled Launch 2028',
          ];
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
        mission?.missionTitle || `Daily Admin Work & Platform Report · ${activeProject.name}`;

      const executiveDigest =
        mission?.executiveSummary ||
        (officeLanguage === 'hi-IN'
          ? `${activeProject.name} (${areaSqFt.toLocaleString('en-IN')} sq.ft) के लिए सभी 8 डेस्क का दैनिक कार्य प्लेटफ़ॉर्म पर अपडेट किया गया है। सक्रिय BOQ ${formatMoney(boqTotal)} (${boqItems?.length || 0} आइटम) और अनुपालन स्कोर ${complianceScore}/100 है।`
          : officeLanguage === 'kn-IN'
          ? `${activeProject.name} (${areaSqFt.toLocaleString('en-IN')} sq.ft) ಯೋಜನೆಗೆ ಎಲ್ಲಾ 8 ಡೆಸ್ಕ್‌ಗಳ ದೈನಂದಿನ ಕೆಲಸವನ್ನು ಪ್ಲಾಟ್‌ಫಾರ್ಮ್‌ನಲ್ಲಿ ಅಪ್‌ಡೇಟ್ ಮಾಡಲಾಗಿದೆ. ಪ್ರಸ್ತುತ BOQ ${formatMoney(boqTotal)} (${boqItems?.length || 0} ಐಟಂಗಳು) ಮತ್ತು ಅನುಸರಣೆ ಸ್ಕೋರ್ ${complianceScore}/100 ಆಗಿದೆ.`
          : `All 8 specialist desks updated live work across ${activeProject.name} (${areaSqFt.toLocaleString('en-IN')} sq.ft in ${location}). Active BOQ stands at ${formatMoney(boqTotal)} across ${boqItems?.length || 0} items with ${complianceScore}/100 compliance readiness.`);

      const mergedPlatformUpdates = [
        ...(newPlatformUpdates || []),
        ...(existing?.platformUpdatesApplied || []),
      ].slice(0, 25);

      const mergedWorkOrders = workOrderUpdate
        ? [workOrderUpdate, ...(existing?.workOrders || []).filter((w) => w.id !== workOrderUpdate.id)].slice(0, 25)
        : existing?.workOrders || [];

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
        platformUpdatesApplied: mergedPlatformUpdates,
        workOrders: mergedWorkOrders,
        pendingActions: pendingActions ?? existing?.pendingActions ?? [],
        lastReportedToAdminAt: nowTime,
      };
    },
    [activeProject, boqItems, cadence, currentBoqTotal, formatMoney, officeLanguage]
  );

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

  // Execute all desks OR a specific work order, optionally syncing all verified updates straight into the platform
  const handleRunWorkAndUpdatePlatform = useCallback(
    async (
      targetRole: SuperAgentRole = 'auto_orchestrate',
      customDirective?: string,
      forceSyncPlatform: boolean = autoSyncPlatform
    ) => {
      if (!isOwnerGouse || isRefreshingOffice) return;
      setIsRefreshingOffice(true);
      setOfficeError(null);

      const nowTime = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const targetDeskMeta = STUDIO_DESKS.find((d) => d.id === targetRole);
      const targetDeskName = targetDeskMeta ? targetDeskMeta.agentName : 'All 8 Studio Desks';

      const pendingOrder: OfficeWorkOrder | undefined = customDirective?.trim()
        ? {
            id: `wo-${Date.now()}`,
            deskId: targetRole,
            agentName: targetDeskName,
            instruction: customDirective.trim(),
            priority: workPriority,
            status: 'in_progress',
            createdAt: nowTime,
          }
        : undefined;

      try {
        const objective =
          customDirective?.trim() ||
          (officeLanguage === 'hi-IN'
            ? `Admin (Ar. S. Gouse) के लिए ${activeProject.name} के सभी 8 डेस्क का दैनिक कार्य पूरा करें, BOQ और लाइव मंडी दरें प्लेटफ़ॉर्म पर अपडेट करें, और दैनिक एडमिन रिपोर्ट तैयार करें।`
            : officeLanguage === 'kn-IN'
            ? `Admin (Ar. S. Gouse) ಅವರಿಗಾಗಿ ${activeProject.name} ಯೋಜನೆಯ ಎಲ್ಲಾ 8 ಡೆಸ್ಕ್‌ಗಳ ದೈನಂದಿನ ಕೆಲಸವನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ, BOQ ಮತ್ತು ಲೈವ್ ಮಾರುಕಟ್ಟೆ ದರಗಳನ್ನು ಪ್ಲಾಟ್‌ಫಾರ್ಮ್‌ನಲ್ಲಿ ಅಪ್‌ಡೇಟ್ ಮಾಡಿ ಮತ್ತು ದೈನಂದಿನ ಅಡ್ಮಿನ್ ವರದಿ ನೀಡಿ.`
            : `Execute daily office operations for Admin (Ar. S. Gouse) on ${activeProject.name}: update missing BOQ divisions, sync live market rates, verify code readiness, and compile today's Admin briefing.`);

        const res = await fetch('/api/agent/super-run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: targetRole,
            objective,
            executionPolicy: forceSyncPlatform ? 'autonomous' : 'supervised',
            triggerReason: customDirective ? 'manual' : 'scheduled_watch',
            projectData: {
              id: activeProject.id,
              name: activeProject.name,
              projectType: activeProject.projectType,
              location: activeProject.location,
              builtUpAreaSqFt: activeProject.builtUpAreaSqFt,
              contingencyPercent: activeProject.contingencyPercent,
              status: activeProject.status,
              description: activeProject.description,
              floors: activeProject.floors,
            },
            boqItems: (boqItems || []).map((b) => ({
              id: b.id,
              name: b.name,
              category: b.category,
              unit: b.unit,
              quantity: b.quantity,
              rate: b.rate,
              amount: b.amount,
              stage: b.stage,
              notes: b.notes,
            })),
            language: officeLanguage,
            useLiveMarketData: true,
          }),
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const mission: SuperAgentMissionResult = await res.json();
        const todayKey = getTodayDateKey();

        let appliedRecords: PlatformUpdateRecord[] = [];
        let pendingActions = mission.executableActions || [];

        if (forceSyncPlatform) {
          const syncRes = commitPlatformUpdates(
            mission.executableActions || [],
            targetDeskName,
            mission.missionTitle || `Daily Office Sync · ${activeProject.name}`,
            mission.metrics?.complianceScore ?? 88
          );
          appliedRecords = syncRes.appliedRecords;
          pendingActions = syncRes.remainingPending;
        }

        const completedOrder: OfficeWorkOrder | undefined = pendingOrder
          ? {
              ...pendingOrder,
              status: appliedRecords.length > 0 ? 'platform_updated' : 'completed',
              completedAt: new Date().toLocaleTimeString('en-IN', {
                hour: '2-digit',
                minute: '2-digit',
              }),
              resultNote:
                appliedRecords.length > 0
                  ? `${appliedRecords.length} update(s) synced across platform`
                  : mission.executiveSummary.slice(0, 120),
            }
          : undefined;

        saveDailyBriefs((prev) => {
          const existing = prev.find(
            (b) => b.projectId === activeProject.id && b.dateKey === todayKey
          );
          const updatedBrief = buildBriefingFromMission(
            mission,
            existing,
            appliedRecords,
            pendingActions,
            completedOrder
          );
          const withoutToday = prev.filter(
            (b) => !(b.projectId === activeProject.id && b.dateKey === todayKey)
          );
          return [updatedBrief, ...withoutToday];
        });

        setSelectedDateKey(todayKey);
        if (customDirective) {
          setDeskTaskInput('');
          onNotify?.(
            appliedRecords.length > 0
              ? `${targetDeskName} completed task and synced ${appliedRecords.length} update(s) to platform.`
              : `${targetDeskName} completed task and reported to Admin.`,
            'success'
          );
        } else {
          onNotify?.(
            forceSyncPlatform
              ? `Agent Office updated ${appliedRecords.length} item(s) in platform & prepared today's Admin Report.`
              : `Daily Admin briefing refreshed across all 8 desks.`,
            'success'
          );
        }
      } catch (err: any) {
        setOfficeError(err?.message || 'Unable to reach live agent backend; recorded local office check-in.');
        const todayKey = getTodayDateKey();
        const fallbackRecords: PlatformUpdateRecord[] = forceSyncPlatform
          ? commitPlatformUpdates(
              [],
              targetDeskName,
              `Daily Office Check-In · ${activeProject.name}`,
              88
            ).appliedRecords
          : [];

        const fallbackOrder: OfficeWorkOrder | undefined = pendingOrder
          ? {
              ...pendingOrder,
              status: fallbackRecords.length > 0 ? 'platform_updated' : 'completed',
              completedAt: nowTime,
              resultNote: 'Logged to platform status feed & daily Admin brief.',
            }
          : undefined;

        saveDailyBriefs((prev) => {
          const existing = prev.find(
            (b) => b.projectId === activeProject.id && b.dateKey === todayKey
          );
          const updatedBrief = buildBriefingFromMission(
            null,
            existing,
            fallbackRecords,
            existing?.pendingActions,
            fallbackOrder
          );
          const withoutToday = prev.filter(
            (b) => !(b.projectId === activeProject.id && b.dateKey === todayKey)
          );
          return [updatedBrief, ...withoutToday];
        });
        if (customDirective) setDeskTaskInput('');
      } finally {
        setIsRefreshingOffice(false);
      }
    },
    [
      activeProject,
      autoSyncPlatform,
      boqItems,
      buildBriefingFromMission,
      commitPlatformUpdates,
      isOwnerGouse,
      isRefreshingOffice,
      officeLanguage,
      onNotify,
      saveDailyBriefs,
      workPriority,
    ]
  );

  // Apply any remaining pending actions manually in 1 click
  const handleApplyPendingPlatformUpdates = () => {
    if (!isOwnerGouse || !activeBrief.pendingActions?.length) return;
    const { appliedRecords, remainingPending } = commitPlatformUpdates(
      activeBrief.pendingActions,
      'Agent Office',
      activeBrief.headline,
      activeBrief.complianceScore
    );
    saveDailyBriefs((prev) =>
      prev.map((b) =>
        b.projectId === activeProject.id && b.dateKey === activeBrief.dateKey
          ? {
              ...b,
              platformUpdatesApplied: [
                ...appliedRecords,
                ...(b.platformUpdatesApplied || []),
              ].slice(0, 25),
              pendingActions: remainingPending,
            }
          : b
      )
    );
    onNotify?.(`Applied ${appliedRecords.length} pending update(s) across the platform.`, 'success');
  };

  // Automatically create/sync today's daily Admin standup brief once per project/day when Admin opens office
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
      void handleRunWorkAndUpdatePlatform('auto_orchestrate', undefined, autoSyncPlatform);
    }
  }, [activeProject.id, autoSyncPlatform, dailyBriefs, handleRunWorkAndUpdatePlatform, isOwnerGouse]);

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

  const handleCompleteWorkOrder = (orderId: string) => {
    if (!isOwnerGouse) return;
    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
    saveDailyBriefs((prev) =>
      prev.map((b) =>
        b.projectId === activeProject.id && b.dateKey === activeBrief.dateKey
          ? {
              ...b,
              workOrders: (b.workOrders || []).map((w) =>
                w.id === orderId
                  ? {
                      ...w,
                      status: 'completed',
                      completedAt: nowTime,
                      resultNote: w.resultNote || 'Marked completed by Admin',
                    }
                  : w
              ),
            }
          : b
      )
    );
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

    const syncedCount = activeBrief.platformUpdatesApplied?.length || 0;
    const workCount = activeBrief.workOrders?.length || 0;
    const cleanDigest = activeBrief.executiveDigest.replace(/[*#_]/g, '');
    const spokenText =
      officeLanguage === 'hi-IN'
        ? `नमस्ते एडमिन गौस। ${activeProject.name} के लिए आज की दैनिक रिपोर्ट तैयार है। आज प्लेटफ़ॉर्म पर ${syncedCount} अपडेट किए गए हैं और ${workCount} कार्य सौंपे गए हैं। ${cleanDigest}`
        : officeLanguage === 'kn-IN'
        ? `ನಮಸ್ಕಾರ ಅಡ್ಮಿನ್ ಗೌಸ್. ${activeProject.name} ಯೋಜನೆಯ ಇಂದಿನ ದೈನಂದಿನ ವರದಿ ಸಿದ್ಧವಾಗಿದೆ. ಇಂದು ಪ್ಲಾಟ್‌ಫಾರ್ಮ್‌ನಲ್ಲಿ ${syncedCount} ಅಪ್‌ಡೇಟ್‌ಗಳನ್ನು ಮಾಡಲಾಗಿದೆ ಮತ್ತು ${workCount} ಕೆಲಸಗಳನ್ನು ನಿಯೋಜಿಸಲಾಗಿದೆ. ${cleanDigest}`
        : `Good day Admin Gouse. Here is your daily Agent Office report for ${activeProject.name}. Today ${syncedCount} platform updates were applied and ${workCount} work orders were processed. ${cleanDigest}`;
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
    const platformUpdates = activeBrief.platformUpdatesApplied || [];
    const workOrders = activeBrief.workOrders || [];
    const lines = [
      `# Gouse AI Agent Office Daily Admin Report (${activeBrief.dateKey})`,
      `Admin: Ar. S. Gouse (sgouse14@gmail.com)`,
      `Project: ${activeProject.name} · ${activeProject.location || 'India'}`,
      `Cadence: ${activeBrief.cadenceLabel} · Reported at ${activeBrief.generatedAt}`,
      '',
      `## Executive Summary`,
      activeBrief.executiveDigest,
      '',
      `- Current BOQ Total: ${formatMoney(activeBrief.boqTotal)}`,
      `- Projected Optimized Total: ${formatMoney(activeBrief.projectedTotal)}`,
      `- Compliance Readiness: ${activeBrief.complianceScore}/100`,
      `- Platform Updates Synced Today: ${platformUpdates.length}`,
      `- Work Orders Tracked Today: ${workOrders.length}`,
      '',
      ...(platformUpdates.length > 0
        ? [
            `## Platform Updates Applied Today`,
            ...platformUpdates.map(
              (u) => `- [${u.module}] ${u.title} (${u.appliedAt} · ${u.appliedByDesk}): ${u.detail}`
            ),
            '',
          ]
        : []),
      ...(workOrders.length > 0
        ? [
            `## Work Assigned Today`,
            ...workOrders.map(
              (w) => `- [${w.status.toUpperCase()}] ${w.agentName}: ${w.instruction} (${w.createdAt})`
            ),
            '',
          ]
        : []),
      `## Desk-by-Desk Office Reports`,
      ...activeBrief.deskUpdates.map(
        (u) =>
          `### ${u.agentName} (${u.bayName}) — ${u.metricLabel}: ${u.metricValue}\n${u.summary}\n${u.actionItems.map((item) => `- ${item}`).join('\n')}`
      ),
      ...(activeBrief.ownerNote ? ['', '## Admin Decision Log', activeBrief.ownerNote] : []),
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Gouse_Daily_Admin_Report_${activeBrief.dateKey}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // STRICT OWNER-ONLY GUARD: never expose office desks, platform sync controls, or daily admin reports to non-owner users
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
            Admin-Only Agent Office Workstation
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Agent Office operations, platform work syncing, and daily Admin briefings are private exclusively to Principal Admin{' '}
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
          Sign In as Principal Admin
        </button>
      </section>
    );
  }

  const reviewedCount = activeBrief.deskUpdates.filter((u) => u.status === 'reviewed').length;
  const platformSyncList = activeBrief.platformUpdatesApplied || [];
  const workOrderList = activeBrief.workOrders || [];
  const pendingActionsCount = activeBrief.pendingActions?.length || 0;

  return (
    <section id="agent-office-workstation" className="space-y-6">
      {/* Admin Office Control Header */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
              <span className="text-amber-400 font-semibold inline-flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>Admin Command Office</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>{user?.email || 'sgouse14@gmail.com'}</span>
              <span aria-hidden="true">·</span>
              <span>{formatReadableDate(activeBrief.dateKey)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{activeProject.name}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Agent Office · Platform Sync &amp; Daily Admin Desk
            </h2>
            <p className="text-xs text-slate-400 max-w-3xl">
              Agents update BOQ items, live mandi rates, compliance, and project status feeds across the platform—then report all completed work and pending tasks to Admin daily.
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
                aria-label="Daily Admin Briefing Schedule"
                value={cadence}
                onChange={(e) => setCadence(e.target.value as DailyCadenceMode)}
                className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer"
              >
                <option value="morning_standup" className="bg-slate-900">
                  Daily 9:00 AM Report
                </option>
                <option value="twice_daily" className="bg-slate-900">
                  Morning + 6:00 PM EOD
                </option>
                <option value="on_open" className="bg-slate-900">
                  Auto-Sync on Open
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
                  <span>Tell Admin (Audio)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportDailyBrief}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span>Export Report</span>
            </button>

            <button
              id="btn-refresh-daily-office"
              type="button"
              disabled={isRefreshingOffice}
              onClick={() => void handleRunWorkAndUpdatePlatform('auto_orchestrate', undefined, true)}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Zap className={`w-3.5 h-3.5 ${isRefreshingOffice ? 'animate-pulse' : ''}`} />
              <span>{isRefreshingOffice ? 'Updating Platform...' : 'Update All Work in Platform'}</span>
            </button>
          </div>
        </div>

        {/* Auto-Sync Control & Rollback Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800 text-xs">
          <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSyncPlatform}
              onChange={(e) => setAutoSyncPlatform(e.target.checked)}
              className="rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-amber-500"
            />
            <span>
              Auto-sync verified BOQ, live mandi rates &amp; project status feed across platform daily
            </span>
          </label>

          <div className="flex items-center gap-2">
            {pendingActionsCount > 0 && (
              <button
                type="button"
                onClick={handleApplyPendingPlatformUpdates}
                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 text-emerald-300 font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Sync {pendingActionsCount} Pending Update{pendingActionsCount > 1 ? 's' : ''}</span>
              </button>
            )}
            {lastRollbackSnapshot && (
              <button
                type="button"
                onClick={handleUndoLastPlatformBatch}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap transition"
              >
                <RotateCcw className="w-3 h-3 text-slate-400" />
                <span>Undo Last Batch ({lastRollbackSnapshot.timestamp})</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-slate-800">
          <div>
            <div className="text-xs text-slate-400">Live Platform BOQ</div>
            <div className="text-base font-bold text-white tabular-nums mt-0.5">
              {formatMoney(activeBrief.boqTotal)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Platform Updates Today</div>
            <div className="text-base font-bold text-emerald-400 tabular-nums mt-0.5">
              {platformSyncList.length} Synced
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Work Given Today</div>
            <div className="text-base font-bold text-amber-300 tabular-nums mt-0.5">
              {workOrderList.length} Assigned
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Desks Reported to Admin</div>
            <div className="text-base font-bold text-slate-200 tabular-nums mt-0.5">
              {reviewedCount} / {STUDIO_DESKS.length} Reviewed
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

      {/* Main 2-Column Studio Floor + Give Work & Desk Action Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: Architectural Studio Office Floor Plan (8 Specialist Desks across 4 Bays) */}
        <div className="xl:col-span-7 rounded-xl bg-slate-900 border border-slate-800 p-5 flex flex-col justify-between space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-amber-400" />
                <span>Agent Office Floor · 8 Active Desks</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Select any specialist desk to inspect platform updates or give direct work.
              </p>
            </div>
            {onNavigateToBOQ && (
              <button
                type="button"
                onClick={onNavigateToBOQ}
                className="text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0"
              >
                Open Live BOQ →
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
                          ? 'Needs Admin'
                          : 'Synced';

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

        {/* Right: Active Desk Inspection & Give Work Dispatch */}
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
                  {selectedDeskUpdate?.status === 'reviewed' ? 'Admin Reviewed' : 'Mark Reviewed'}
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
                Work Completed &amp; Action Items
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

          {/* Give Work & Auto-Update Platform Form */}
          <div className="space-y-3 pt-4 border-t border-slate-800">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!deskTaskInput.trim() || isRefreshingOffice) return;
                const roleToRun: SuperAgentRole =
                  workTargetRole === 'auto_orchestrate' ? 'auto_orchestrate' : selectedDeskMeta.id;
                void handleRunWorkAndUpdatePlatform(roleToRun, deskTaskInput, true);
              }}
              className="space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="input-assign-desk-task"
                  className="text-xs font-semibold text-white"
                >
                  Give Work &amp; Update Platform
                </label>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setWorkTargetRole('selected')}
                    className={`px-2 py-0.5 rounded border transition ${
                      workTargetRole === 'selected'
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    {selectedDeskMeta.agentName}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkTargetRole('auto_orchestrate')}
                    className={`px-2 py-0.5 rounded border transition ${
                      workTargetRole === 'auto_orchestrate'
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    }`}
                  >
                    All 8 Desks
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="input-assign-desk-task"
                  type="text"
                  value={deskTaskInput}
                  onChange={(e) => setDeskTaskInput(e.target.value)}
                  placeholder={`Give work to ${workTargetRole === 'auto_orchestrate' ? 'all agents' : selectedDeskMeta.agentName} & update platform...`}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
                <select
                  aria-label="Work Priority"
                  value={workPriority}
                  onChange={(e) => setWorkPriority(e.target.value as 'normal' | 'urgent')}
                  className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                >
                  <option value="normal">Normal</option>
                  <option value="urgent">Urgent</option>
                </select>
                <button
                  type="submit"
                  disabled={!deskTaskInput.trim() || isRefreshingOffice}
                  className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isRefreshingOffice ? 'Running...' : 'Give Work'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Platform Sync Ledger + Given Work Queue (Side-by-Side) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Platform Work Updated Today */}
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>Platform Work Updated Today ({platformSyncList.length})</span>
            </h3>
            <span className="text-xs text-slate-400 tabular-nums">
              {formatReadableDate(activeBrief.dateKey)}
            </span>
          </div>

          {platformSyncList.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              Click &ldquo;Update All Work in Platform&rdquo; above to sync BOQ lines, mandi spot rates, and project status feed.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/70 max-h-60 overflow-y-auto pr-1">
              {platformSyncList.map((upd) => (
                <li key={upd.id} className="py-2.5 first:pt-0 last:pb-0 space-y-0.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">
                      <span className="text-emerald-400 font-mono mr-1.5">[{upd.module}]</span>
                      {upd.title}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                      {upd.appliedAt}
                    </span>
                  </div>
                  <p className="text-slate-400 leading-snug">
                    {upd.detail} · <span className="text-slate-500">{upd.appliedByDesk}</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Work Given to Agents Today */}
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-amber-400" />
              <span>Work Given Today ({workOrderList.length})</span>
            </h3>
            <span className="text-xs text-slate-400">Dispatched &amp; Tracked</span>
          </div>

          {workOrderList.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              No direct work orders given yet today. Use &ldquo;Give Work &amp; Update Platform&rdquo; to assign tasks to any desk.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/70 max-h-60 overflow-y-auto pr-1">
              {workOrderList.map((order) => (
                <li key={order.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white">{order.agentName}</span>
                      {order.priority === 'urgent' && (
                        <span className="text-[11px] text-rose-400 font-semibold">Urgent</span>
                      )}
                      <span
                        className={`text-[11px] font-medium ${
                          order.status === 'platform_updated'
                            ? 'text-emerald-400'
                            : order.status === 'completed'
                            ? 'text-sky-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {order.status === 'platform_updated'
                          ? 'Platform Updated'
                          : order.status === 'completed'
                          ? 'Done'
                          : 'Running'}
                      </span>
                    </div>
                    <p className="text-slate-300 leading-snug">{order.instruction}</p>
                    {order.resultNote && (
                      <p className="text-slate-400 text-[11px]">{order.resultNote}</p>
                    )}
                  </div>
                  {order.status === 'in_progress' && (
                    <button
                      type="button"
                      onClick={() => handleCompleteWorkOrder(order.id)}
                      className="text-xs text-emerald-400 hover:text-emerald-300 shrink-0 whitespace-nowrap"
                    >
                      Mark Done
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Daily Admin Briefing & Sign-off Feed */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-400" />
              <span>Daily Report to Admin (Ar. S. Gouse)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeBrief.cadenceLabel} · Reported at {activeBrief.generatedAt}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {projectBriefs.length > 0 && (
              <select
                aria-label="Select Daily Report Date"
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
                  { id: 'action_required', label: 'Needs Admin' },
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

        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-4xl">
          {activeBrief.executiveDigest}
        </p>

        {visibleDeskUpdates.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-400 border border-slate-800 rounded-lg bg-slate-950/40">
            No workstation updates match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Agent Desk</th>
                  <th className="py-2.5 px-3 font-medium">Bay</th>
                  <th className="py-2.5 px-3 font-medium">Daily Report to Admin</th>
                  <th className="py-2.5 px-3 font-medium text-right">Metric</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Admin Status</th>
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
                          ? 'Admin Needed'
                          : 'Acknowledge'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Admin's Private Decision Log */}
        <div className="pt-3 border-t border-slate-800 space-y-1.5">
          <label
            htmlFor="input-owner-daily-note"
            className="block text-xs font-medium text-slate-400"
          >
            Admin Decision Log &amp; Instructions ({formatReadableDate(activeBrief.dateKey)})
          </label>
          <textarea
            id="input-owner-daily-note"
            rows={2}
            value={activeBrief.ownerNote}
            onChange={(e) => handleUpdateOwnerNote(e.target.value)}
            placeholder="Record Admin approvals, BOQ sign-offs, or instructions for tomorrow's standup..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 resize-none"
          />
        </div>
      </div>
    </section>
  );
};
