import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  Cpu,
  Sparkles,
  Building2,
  Calculator,
  TrendingUp,
  ShieldCheck,
  Sun,
  HardHat,
  Landmark,
  Camera,
  Upload,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Download,
  CheckCircle2,
  ArrowRight,
  Layers,
  RefreshCw,
  Send,
  Play,
  Check,
  FileText,
  X,
  ExternalLink,
  MessageSquare,
  Sliders,
  Zap,
  RotateCcw,
  Clock,
  Pause,
  AlertTriangle,
  Briefcase,
} from 'lucide-react';
import { Project, BOQItem } from '../types';
import { formatCurrency, CurrencyCode } from '../utils/formatters';

export type SuperAgentRole =
  | 'auto_orchestrate'
  | 'architect'
  | 'boq_qs'
  | 'procurement'
  | 'compliance'
  | 'mep_solar'
  | 'site_billing'
  | 'real_estate'
  | 'media_showcase';

export type SuperAgentExecutionPolicy = 'autonomous' | 'supervised';

export type SuperAgentTriggerReason =
  | 'manual'
  | 'auto_startup'
  | 'boq_change'
  | 'scheduled_watch';

export interface SuperAgentReport {
  agentId: Exclude<SuperAgentRole, 'auto_orchestrate'>;
  agentName: string;
  role: string;
  status: 'completed' | 'action_required';
  keyFinding: string;
  metricLabel: string;
  metricValue: string;
  recommendations: string[];
}

export interface SuperAgentExecutableAction {
  id: string;
  type:
    | 'add_boq_item'
    | 'sync_boq_live_rates'
    | 'update_contingency'
    | 'update_project_specs'
    | 'resolve_compliance_issues'
    | 'navigate_workspace';
  title: string;
  description: string;
  impactSummary: string;
  autoApplySafe?: boolean;
  payload: any;
  applied?: boolean;
}

export interface SuperAgentVerificationCheck {
  check: string;
  passed: boolean;
  detail: string;
}

export interface SuperAgentAutonomousSummary {
  executionPolicy: SuperAgentExecutionPolicy;
  triggerReason: SuperAgentTriggerReason;
  autoEligibleActionIds: string[];
  boqHealthMetrics: {
    completenessScore: number;
    coveredDivisionsCount: number;
    totalRequiredDivisions: number;
    missingDivisions: string[];
    rateDriftItemsCount: number;
    estimatedCostVarianceInr: number;
  };
  verificationChecks: SuperAgentVerificationCheck[];
  nextRecommendedCycleMinutes: number;
}

export interface SuperAgentMissionResult {
  missionId: string;
  timestamp: string;
  mode: SuperAgentRole;
  modelUsed: string;
  missionTitle: string;
  executiveSummary: string;
  metrics: {
    confidenceScore: number;
    complianceScore: number;
    currentBoqTotal: number;
    projectedOptimizedTotal: number;
    estimatedSavings: number;
    costPerSqFt: number;
    recommendedContingencyPct: number;
  };
  autonomousSummary?: SuperAgentAutonomousSummary;
  agentReports: SuperAgentReport[];
  executableActions: SuperAgentExecutableAction[];
  roadmap: Array<{
    step: number;
    phase: string;
    ownerAgent: string;
    deliverable: string;
    timeline: string;
  }>;
  liveMarketSnapshot: Array<{
    name: string;
    unit: string;
    currentPrice: number;
    trend: 'up' | 'down' | 'stable';
    changePercent: number;
  }>;
  citations: Array<{ title: string; uri?: string }>;
}

interface SuperAgentCommandCenterProps {
  activeProject: Project;
  boqItems: BOQItem[];
  currency?: string;
  onUpdateBOQItems?: (items: BOQItem[]) => void;
  onUpdateProject?: (project: Project) => void;
  onNavigateToBOQ?: () => void;
  onOpenWorkflowEngine?: () => void;
  onOpenOfficeWorkstation?: (context?: {
    deskId?: Exclude<SuperAgentRole, 'auto_orchestrate'>;
    prompt?: string;
  }) => void;
  onNotify?: (message: string, type?: 'success' | 'info') => void;
}

interface AgentMeta {
  id: SuperAgentRole;
  name: string;
  shortRole: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

const AGENT_ROSTER: AgentMeta[] = [
  {
    id: 'auto_orchestrate',
    name: 'Super Orchestrator',
    shortRole: 'All 8 Agents Combined',
    icon: Sparkles,
    accent: 'text-amber-400',
  },
  {
    id: 'architect',
    name: 'Chief Architect',
    shortRole: 'Massing, Daylight & Vastu',
    icon: Building2,
    accent: 'text-sky-400',
  },
  {
    id: 'boq_qs',
    name: 'BOQ & Cost QS',
    shortRole: 'IS 1200 Takeoffs & Audit',
    icon: Calculator,
    accent: 'text-emerald-400',
  },
  {
    id: 'procurement',
    name: 'Live Market Buyer',
    shortRole: 'Mandi Spot Rates & Hedges',
    icon: TrendingUp,
    accent: 'text-amber-300',
  },
  {
    id: 'compliance',
    name: 'Structural & NBC',
    shortRole: 'IS 456 & Setback Gates',
    icon: ShieldCheck,
    accent: 'text-cyan-400',
  },
  {
    id: 'mep_solar',
    name: 'MEP, Solar & RWH',
    shortRole: 'PV Sizing & ECBC Thermal',
    icon: Sun,
    accent: 'text-yellow-400',
  },
  {
    id: 'site_billing',
    name: 'Site & RA Billing',
    shortRole: 'QA Gates & Cashflow',
    icon: HardHat,
    accent: 'text-orange-400',
  },
  {
    id: 'real_estate',
    name: 'Real Estate & ROI',
    shortRole: 'Valuation & 0% Brokerage',
    icon: Landmark,
    accent: 'text-indigo-400',
  },
  {
    id: 'media_showcase',
    name: 'Media Showcase',
    shortRole: 'Client Brief & 4K Angles',
    icon: Camera,
    accent: 'text-rose-400',
  },
];

const QUICK_MISSIONS: Array<{
  id: string;
  title: string;
  subtitle: string;
  mode: SuperAgentRole;
  objective: string;
}> = [
  {
    id: 'm-full-audit',
    title: 'Full BOQ & Market Cost Optimization',
    subtitle: 'Audits all line items against live rates, adds missing divisions, calibrates reserve.',
    mode: 'auto_orchestrate',
    objective:
      'Audit my active project BOQ end-to-end against live regional wholesale rates, flag any missing IS 1200 construction trades, compute direct savings, and generate 1-click workspace updates.',
  },
  {
    id: 'm-complete-estimate',
    title: 'Design & Estimate Complete Build',
    subtitle: 'Generates structural steel, cement, waterproofing, and solar packages from built-up area.',
    mode: 'auto_orchestrate',
    objective:
      'Design an optimized spatial, structural, and complete material estimation package calibrated to the active project built-up area and location.',
  },
  {
    id: 'm-live-hedge',
    title: 'Live Mandi Rate Sync & Procurement',
    subtitle: 'Pulls live regional Steel, Cement, Sand & RMC rates to lock favorable quotes.',
    mode: 'procurement',
    objective:
      'Compare our current BOQ material rates against live wholesale spot market prices in our city, pinpoint overpriced lines, and issue immediate rate-sync and bulk lock actions.',
  },
  {
    id: 'm-code-safety',
    title: 'IS 456 / NBC 2016 Compliance Check',
    subtitle: 'Checks seismic ductile stirrups, stairwell egress, setbacks, and waterproofing gates.',
    mode: 'compliance',
    objective:
      'Audit structural safety per IS 456 & IS 13920, NBC 2016 fire egress corridors, municipal setbacks, and identify mandatory compliance additions for the BOQ.',
  },
  {
    id: 'm-solar-mep',
    title: 'Solar PV, Rainwater & MEP Sizing',
    subtitle: 'Calculates rooftop kW capacity, annual energy payback, and plumbing shafts.',
    mode: 'mep_solar',
    objective:
      'Size rooftop on-grid solar PV capacity, rainwater harvesting recharge capacity, EV charging conduits, and MEP shaft coordination with annual ROI savings.',
  },
  {
    id: 'm-billing-pitch',
    title: 'RA Billing Stages & Client Brief',
    subtitle: 'Generates 5-stage contractor billing gates, valuation ROI, and media showcase brief.',
    mode: 'site_billing',
    objective:
      'Establish 5 stage-wise contractor RA billing gates tied to cube/steel quality tests, plus completed valuation ROI and client showcase talking points.',
  },
];

const AGENT_LANGUAGES = [
  { code: 'auto', label: 'Auto (Hindi · English · Kannada)' },
  { code: 'en-IN', label: 'English (India)' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'trilingual', label: 'Hindi + English + Kannada' },
];

export const SuperAgentCommandCenter: React.FC<SuperAgentCommandCenterProps> = ({
  activeProject,
  boqItems,
  currency = 'INR',
  onUpdateBOQItems,
  onUpdateProject,
  onNavigateToBOQ,
  onOpenWorkflowEngine,
  onOpenOfficeWorkstation,
  onNotify,
}) => {
  const [selectedMode, setSelectedMode] = useState<SuperAgentRole>('auto_orchestrate');
  const [objectiveInput, setObjectiveInput] = useState<string>('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('auto');
  const [useLiveMarketData, setUseLiveMarketData] = useState<boolean>(true);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeAgentProgressIdx, setActiveAgentProgressIdx] = useState<number>(-1);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [attachment, setAttachment] = useState<{
    fileName: string;
    mimeType: string;
    base64Data?: string;
    textContent?: string;
    sizeKb: number;
  } | null>(null);

  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const [missionHistory, setMissionHistory] = useState<SuperAgentMissionResult[]>([]);
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [showRoster, setShowRoster] = useState<boolean>(false);
  const [resultView, setResultView] = useState<'reports' | 'checks' | 'roadmap' | 'rates'>('reports');

  // Automatic Working Agent controls & state
  const [autoWatchEnabled, setAutoWatchEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('gouse_super_agent_auto_watch');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [autoPilotApply, setAutoPilotApply] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('gouse_super_agent_auto_apply');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [autoCycleMinutes, setAutoCycleMinutes] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('gouse_super_agent_cycle_min'));
      return Number.isFinite(saved) && (saved === 0 || saved === 5 || saved === 15) ? saved : 5;
    } catch {
      return 5;
    }
  });
  const [lastAutoCycleAt, setLastAutoCycleAt] = useState<string | null>(null);
  const [autoActivityFeed, setAutoActivityFeed] = useState<Array<{ id: string; time: string; message: string }>>([]);
  const [lastAutoSnapshot, setLastAutoSnapshot] = useState<{
    appliedCount: number;
    summary: string;
    previousBoqItems: BOQItem[];
    previousProject: Project;
    timestamp: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isRunningRef = useRef<boolean>(false);
  const lastWatchedSignatureRef = useRef<string>('');

  const computeWorkspaceSignature = useCallback(
    (proj: Project, items: BOQItem[]): string => {
      const total = (items || []).reduce(
        (sum, item) => sum + (Number(item.amount) || (Number(item.quantity) || 0) * (Number(item.rate) || 0)),
        0
      );
      return `${proj.id}:${proj.builtUpAreaSqFt || 3500}:${proj.contingencyPercent ?? 10}:${(items || []).length}:${Math.round(total)}`;
    },
    []
  );

  const appendAutoActivity = useCallback((message: string) => {
    setAutoActivityFeed((prev) => [
      {
        id: `auto-evt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        message,
      },
      ...prev.slice(0, 7),
    ]);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('gouse_super_agent_auto_watch', String(autoWatchEnabled));
      localStorage.setItem('gouse_super_agent_auto_apply', String(autoPilotApply));
      localStorage.setItem('gouse_super_agent_cycle_min', String(autoCycleMinutes));
    } catch {
      // Ignore storage quota errors
    }
  }, [autoWatchEnabled, autoPilotApply, autoCycleMinutes]);

  const formatMoney = (amountInInr: number): string => {
    const validCodes: CurrencyCode[] = ['INR', 'USD', 'EUR', 'GBP', 'AED'];
    if (validCodes.includes(currency as CurrencyCode)) {
      return formatCurrency(amountInInr, currency as CurrencyCode);
    }
    return `₹${Math.round(amountInInr).toLocaleString('en-IN')}`;
  };

  const currentBoqTotal = useMemo(
    () =>
      (boqItems || []).reduce(
        (sum, item) => sum + (Number(item.amount) || (Number(item.quantity) || 0) * (Number(item.rate) || 0)),
        0
      ),
    [boqItems]
  );

  const activeMission = useMemo(
    () => missionHistory.find((m) => m.missionId === activeMissionId) || missionHistory[0] || null,
    [missionHistory, activeMissionId]
  );

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const isImage = file.type.startsWith('image/');
    const reader = new FileReader();

    reader.onload = () => {
      const resultStr = typeof reader.result === 'string' ? reader.result : '';
      setAttachment({
        fileName: file.name,
        mimeType: file.type || (isImage ? 'image/png' : 'text/plain'),
        base64Data: isImage ? resultStr : undefined,
        textContent: isImage ? undefined : resultStr.slice(0, 12000),
        sizeKb,
      });
    };

    if (isImage) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const handleToggleVoice = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setErrorBanner('Speech dictation is unavailable in this browser. Type your mission directly.');
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang =
      selectedLanguage === 'auto' || selectedLanguage === 'trilingual'
        ? 'en-IN'
        : selectedLanguage;
    rec.interimResults = false;
    rec.onresult = (evt: any) => {
      const spoken = evt.results?.[0]?.[0]?.transcript || '';
      if (spoken) {
        setObjectiveInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const applyActionsToWorkspace = useCallback(
    (
      actionsToApply: SuperAgentExecutableAction[],
      targetMissionId?: string,
      isAutomatic = false
    ): { appliedIds: Set<string>; appliedCount: number } => {
      const missionRef =
        (targetMissionId ? missionHistory.find((m) => m.missionId === targetMissionId) : activeMission) ||
        null;
      if (actionsToApply.length === 0) {
        return { appliedIds: new Set<string>(), appliedCount: 0 };
      }

      const previousBoqSnapshot = [...(boqItems || [])];
      const previousProjectSnapshot = { ...activeProject };

      let updatedBoq = [...(boqItems || [])];
      let boqChanged = false;
      let updatedProject = { ...activeProject };
      let projectChanged = false;
      const appliedTitles: string[] = [];
      const appliedIdSet = new Set<string>();

      for (const act of actionsToApply) {
        if (act.applied) continue;

        if (act.type === 'add_boq_item' && act.payload) {
          const qty = Number(act.payload.quantity) || 1;
          const rate = Number(act.payload.rate) || 0;
          const itemName = act.payload.name || act.title;
          const alreadyExists = updatedBoq.some(
            (b) => b.name.toLowerCase() === itemName.toLowerCase()
          );

          if (!alreadyExists && qty > 0 && rate > 0) {
            updatedBoq.push({
              id: `boq-super-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: itemName,
              category: act.payload.category || 'Concrete Works',
              unit: act.payload.unit || 'nos',
              quantity: qty,
              rate,
              amount: Math.round(qty * rate),
              notes:
                act.payload.notes ||
                (isAutomatic
                  ? 'Auto-added by Alvi Group Autonomous Super Agent'
                  : 'Committed by Alvi Group Super Agent'),
              stage: act.payload.stage || 'Superstructure',
              status: 'approved',
            });
            boqChanged = true;
          }
          appliedTitles.push(act.title);
          appliedIdSet.add(act.id);
        } else if (act.type === 'sync_boq_live_rates' && Array.isArray(act.payload?.updates)) {
          const rateMap = new Map<string, number>();
          for (const u of act.payload.updates) {
            if (u.itemId && Number(u.newRate) > 0) {
              rateMap.set(u.itemId, Number(u.newRate));
            }
          }
          updatedBoq = updatedBoq.map((item) => {
            const liveRate = rateMap.get(item.id);
            if (liveRate !== undefined) {
              boqChanged = true;
              return {
                ...item,
                rate: liveRate,
                amount: Math.round((Number(item.quantity) || 1) * liveRate),
                notes: `${item.notes ? item.notes + ' · ' : ''}Synced to live market rate by Super Agent`,
              };
            }
            return item;
          });
          appliedTitles.push(act.title);
          appliedIdSet.add(act.id);
        } else if (act.type === 'update_contingency' && act.payload?.percent !== undefined) {
          updatedProject = {
            ...updatedProject,
            contingencyPercent: Number(act.payload.percent),
          };
          projectChanged = true;
          appliedTitles.push(act.title);
          appliedIdSet.add(act.id);
        } else if (act.type === 'update_project_specs' && act.payload) {
          updatedProject = {
            ...updatedProject,
            builtUpAreaSqFt: Number(act.payload.builtUpAreaSqFt) || updatedProject.builtUpAreaSqFt,
            location: act.payload.location || updatedProject.location,
            description: act.payload.description || updatedProject.description,
          };
          projectChanged = true;
          appliedTitles.push(act.title);
          appliedIdSet.add(act.id);
        }
      }

      if (boqChanged || projectChanged) {
        // Pre-record post-apply workspace signature so auto-watch does not re-trigger an echo loop
        lastWatchedSignatureRef.current = computeWorkspaceSignature(updatedProject, updatedBoq);
        setLastAutoSnapshot({
          appliedCount: appliedTitles.length,
          summary: appliedTitles.slice(0, 3).join(', '),
          previousBoqItems: previousBoqSnapshot,
          previousProject: previousProjectSnapshot,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        });
      }

      if (boqChanged && onUpdateBOQItems) {
        onUpdateBOQItems(updatedBoq);
      }
      if (projectChanged && onUpdateProject) {
        onUpdateProject({
          ...updatedProject,
          auditLogs: [
            ...(updatedProject.auditLogs || []),
            {
              id: `log-super-${Date.now()}`,
              projectId: updatedProject.id,
              actor: isAutomatic ? 'Alvi Group Super Agent (Auto-Pilot)' : 'Alvi Group Super Agent',
              action: isAutomatic ? 'Autonomous Execution Batch' : 'Applied Multi-Agent Execution Batch',
              details: appliedTitles.join('; '),
              timestamp: new Date().toISOString(),
            },
          ],
        });
      }

      const mIdToUpdate = targetMissionId || missionRef?.missionId;
      if (mIdToUpdate) {
        setMissionHistory((prev) =>
          prev.map((m) =>
            m.missionId !== mIdToUpdate
              ? m
              : {
                  ...m,
                  executableActions: m.executableActions.map((a) =>
                    appliedIdSet.has(a.id) ? { ...a, applied: true } : a
                  ),
                }
          )
        );
      }

      if (appliedTitles.length > 0) {
        appendAutoActivity(
          `${isAutomatic ? 'Auto-Applied' : 'Applied'} ${appliedTitles.length} update${appliedTitles.length > 1 ? 's' : ''}: ${appliedTitles[0]}`
        );
        onNotify?.(
          `${isAutomatic ? 'Auto-Pilot applied' : 'Applied'} ${appliedTitles.length} Super Agent update${appliedTitles.length > 1 ? 's' : ''} to live workspace.`,
          'success'
        );
      }

      return { appliedIds: appliedIdSet, appliedCount: appliedTitles.length };
    },
    [
      activeMission,
      activeProject,
      appendAutoActivity,
      boqItems,
      computeWorkspaceSignature,
      missionHistory,
      onNotify,
      onUpdateBOQItems,
      onUpdateProject,
    ]
  );

  const handleUndoLastAutoApply = () => {
    if (!lastAutoSnapshot) return;
    lastWatchedSignatureRef.current = computeWorkspaceSignature(
      lastAutoSnapshot.previousProject,
      lastAutoSnapshot.previousBoqItems
    );
    onUpdateBOQItems?.(lastAutoSnapshot.previousBoqItems);
    onUpdateProject?.(lastAutoSnapshot.previousProject);
    appendAutoActivity(`Rolled back batch (${lastAutoSnapshot.appliedCount} updates restored).`);
    onNotify?.('Restored previous BOQ & project state before Super Agent batch.', 'info');
    setLastAutoSnapshot(null);
  };

  const handleExecuteMission = useCallback(
    async (
      overrideObjective?: string,
      overrideMode?: SuperAgentRole,
      triggerReason: SuperAgentTriggerReason = 'manual'
    ) => {
      const goal = (
        overrideObjective ??
        (triggerReason !== 'manual'
          ? `Automatically audit ${activeProject.name} BOQ completeness, live regional mandi rates, structural compliance, and cost optimization.`
          : objectiveInput)
      ).trim();

      if (!goal || isRunningRef.current) return;

      const modeToRun = overrideMode ?? selectedMode;
      isRunningRef.current = true;
      setSelectedMode(modeToRun);
      if (!overrideObjective && triggerReason === 'manual') setObjectiveInput('');
      setErrorBanner(null);
      setIsRunning(true);
      setActiveAgentProgressIdx(0);

      if (triggerReason !== 'manual') {
        appendAutoActivity(`Auto-cycle started (${triggerReason.replace('_', ' ')}).`);
      }

      const progressTimer = setInterval(() => {
        setActiveAgentProgressIdx((prev) => (prev + 1) % 8);
      }, 450);

      try {
        const res = await fetch('/api/agent/super-run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            objective: goal,
            mode: modeToRun,
            executionPolicy: autoPilotApply ? 'autonomous' : 'supervised',
            triggerReason,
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
            language: selectedLanguage,
            useLiveMarketData,
            attachment: attachment
              ? {
                  fileName: attachment.fileName,
                  mimeType: attachment.mimeType,
                  base64Data: attachment.base64Data,
                  textContent: attachment.textContent,
                }
              : undefined,
          }),
        });

        if (!res.ok) {
          throw new Error(`Orchestration returned HTTP ${res.status}`);
        }

        const data: SuperAgentMissionResult = await res.json();
        setLastAutoCycleAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));

        // If Auto-Pilot execution is active, immediately apply verified auto-eligible workspace actions
        let missionRecord = data;
        if (autoPilotApply && Array.isArray(data.executableActions) && data.executableActions.length > 0) {
          const eligibleIds = new Set(data.autonomousSummary?.autoEligibleActionIds || []);
          const toAutoApply = data.executableActions.filter(
            (a) => eligibleIds.size === 0 ? a.autoApplySafe !== false : eligibleIds.has(a.id)
          );
          if (toAutoApply.length > 0) {
            const { appliedIds } = applyActionsToWorkspace(toAutoApply, undefined, true);
            missionRecord = {
              ...data,
              executableActions: data.executableActions.map((a) =>
                appliedIds.has(a.id) ? { ...a, applied: true } : a
              ),
            };
          } else {
            appendAutoActivity('Audit complete — workspace already optimal with 0 pending changes.');
          }
        } else {
          appendAutoActivity(`Mission finished (${data.executableActions.length} actions queued for review).`);
        }

        setMissionHistory((prev) => [missionRecord, ...prev.slice(0, 4)]);
        setActiveMissionId(missionRecord.missionId);
        if (triggerReason === 'manual') {
          onNotify?.(`Super Agent completed: ${missionRecord.missionTitle}`, 'success');
        }
      } catch (err: any) {
        setErrorBanner(err?.message || 'Unable to execute multi-agent run. Verify server connectivity.');
        appendAutoActivity('Auto-cycle paused due to connection notice.');
      } finally {
        clearInterval(progressTimer);
        setActiveAgentProgressIdx(-1);
        setIsRunning(false);
        isRunningRef.current = false;
      }
    },
    [
      activeProject,
      appendAutoActivity,
      applyActionsToWorkspace,
      attachment,
      autoPilotApply,
      boqItems,
      objectiveInput,
      onNotify,
      selectedLanguage,
      selectedMode,
      useLiveMarketData,
    ]
  );

  // Automatic debounced watcher: reacts to project switches, built-up area updates, or external BOQ changes
  useEffect(() => {
    if (!autoWatchEnabled) return;
    const sig = computeWorkspaceSignature(activeProject, boqItems || []);
    if (sig === lastWatchedSignatureRef.current) return;

    const reason: SuperAgentTriggerReason =
      lastWatchedSignatureRef.current === '' ? 'auto_startup' : 'boq_change';

    const timer = setTimeout(() => {
      if (isRunningRef.current) return;
      lastWatchedSignatureRef.current = sig;
      void handleExecuteMission(undefined, 'auto_orchestrate', reason);
    }, reason === 'auto_startup' ? 350 : 1200);

    return () => clearTimeout(timer);
  }, [activeProject, autoWatchEnabled, boqItems, computeWorkspaceSignature, handleExecuteMission]);

  // Scheduled background re-sync loop (checks live market spot prices on configured cadence)
  useEffect(() => {
    if (!autoWatchEnabled || autoCycleMinutes <= 0) return;
    const interval = setInterval(() => {
      if (!isRunningRef.current) {
        void handleExecuteMission(undefined, 'auto_orchestrate', 'scheduled_watch');
      }
    }, autoCycleMinutes * 60_000);
    return () => clearInterval(interval);
  }, [autoCycleMinutes, autoWatchEnabled, handleExecuteMission]);

  const handleExportBrief = () => {
    if (!activeMission) return;
    const lines = [
      `# ${activeMission.missionTitle}`,
      `Project: ${activeProject.name} · ${activeProject.location || 'India'} · ${(activeProject.builtUpAreaSqFt || 0).toLocaleString()} sq.ft`,
      `Engine: ${activeMission.modelUsed} · Generated: ${new Date(activeMission.timestamp).toLocaleString()}`,
      '',
      `## Executive Summary`,
      activeMission.executiveSummary,
      '',
      `## Financial & Compliance Metrics`,
      `- Current BOQ Total: ${formatMoney(activeMission.metrics.currentBoqTotal)}`,
      `- Projected Optimized Total: ${formatMoney(activeMission.metrics.projectedOptimizedTotal)}`,
      `- Estimated Savings: ${formatMoney(activeMission.metrics.estimatedSavings)}`,
      `- Compliance Score: ${activeMission.metrics.complianceScore}/100`,
      '',
      `## Specialist Agent Reports`,
      ...activeMission.agentReports.map(
        (r) =>
          `### ${r.agentName} (${r.metricLabel}: ${r.metricValue})\n${r.keyFinding}\n${r.recommendations.map((rec) => `- ${rec}`).join('\n')}`
      ),
      '',
      `## Execution Roadmap`,
      ...activeMission.roadmap.map(
        (s) => `${s.step}. **${s.phase}** (${s.timeline}) — ${s.ownerAgent}: ${s.deliverable}`
      ),
    ].join('\n');

    const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.name.replace(/[^a-z0-9]+/gi, '_')}_SuperAgent_Brief.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleToggleSpeak = async () => {
    if (!activeMission) return;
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

    const speechText = `${activeMission.missionTitle}. ${activeMission.executiveSummary.replace(/[*#_]/g, '')}`;
    setIsSpeaking(true);

    const resolvedTtsLang =
      selectedLanguage === 'hi-IN' || selectedLanguage === 'kn-IN' || selectedLanguage === 'en-IN'
        ? selectedLanguage
        : /[\u0900-\u097F]/.test(speechText)
        ? 'hi-IN'
        : /[\u0C80-\u0CFF]/.test(speechText)
        ? 'kn-IN'
        : 'en-IN';

    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: speechText,
          specialist: 'general',
          language: resolvedTtsLang,
        }),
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
    } catch (_e) {
      // Fallback to SpeechSynthesis
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(speechText);
      utt.lang = resolvedTtsLang;
      utt.onend = () => setIsSpeaking(false);
      utt.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utt);
    } else {
      setIsSpeaking(false);
    }
  };

  const pendingActions = activeMission?.executableActions.filter((a) => !a.applied) || [];

  const selectedAgentMeta = AGENT_ROSTER.find((a) => a.id === selectedMode) || AGENT_ROSTER[0];
  const runningAgentName =
    activeAgentProgressIdx >= 0
      ? AGENT_ROSTER[Math.min(AGENT_ROSTER.length - 1, activeAgentProgressIdx + 1)]?.name || 'Specialists'
      : 'All 8 Specialists';

  return (
    <div id="super-agent-command-center" className="space-y-6">
      {/* Studio Command Sheet (1-2-3 Effortless Flow) */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-5">
        {/* Top Context Row */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
              <span className="text-amber-400 font-semibold">Studio Command Desk</span>
              <span aria-hidden="true">·</span>
              <span>{activeProject.name}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {(activeProject.builtUpAreaSqFt || 3500).toLocaleString('en-IN')} sq.ft
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-emerald-400 font-medium">
                BOQ {formatMoney(currentBoqTotal)}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Ask Alvi Group — One Command, Complete Studio Execution
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onOpenOfficeWorkstation && (
              <button
                id="btn-open-office-workstation"
                type="button"
                onClick={() => onOpenOfficeWorkstation()}
                className="px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 hover:border-amber-500/50 text-xs font-medium text-slate-200 hover:text-amber-300 transition whitespace-nowrap inline-flex items-center gap-1.5"
              >
                <Briefcase className="w-3.5 h-3.5 text-amber-400" />
                <span>Agent Office</span>
              </button>
            )}
            {onOpenWorkflowEngine && (
              <button
                type="button"
                onClick={onOpenWorkflowEngine}
                className="px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-300 hover:text-white transition whitespace-nowrap inline-flex items-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
                <span>CAD Gatekeeper</span>
              </button>
            )}
          </div>
        </div>

        {/* Step 1: Unified Ask Bar */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,.txt,.csv,.json,.md,.dxf"
              onChange={handleFileAttach}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition shrink-0 whitespace-nowrap"
              title="Attach floor plan, site photo, CSV BOQ, or specification"
            >
              <Upload className="w-3.5 h-3.5 text-amber-400" />
              <span>Plan / File</span>
            </button>

            <button
              type="button"
              onClick={handleToggleVoice}
              className={`px-3 py-2.5 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition shrink-0 whitespace-nowrap ${
                isListening
                  ? 'bg-red-500 border-red-400 text-white'
                  : 'bg-slate-950 border-slate-800 hover:border-slate-600 text-slate-300 hover:text-white'
              }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-amber-400" />}
              <span>{isListening ? 'Listening...' : 'Speak'}</span>
            </button>

            <input
              id="input-super-agent-objective"
              type="text"
              value={objectiveInput}
              onChange={(e) => setObjectiveInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleExecuteMission();
              }}
              placeholder={
                selectedMode === 'auto_orchestrate'
                  ? 'Type what you need (e.g. "Audit my BOQ and add missing structural items")...'
                  : `Ask ${selectedAgentMeta.name} about ${activeProject.name}...`
              }
              className="flex-1 bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-lg px-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none"
            />

            <button
              id="btn-launch-super-agent"
              type="button"
              onClick={() => handleExecuteMission()}
              disabled={!objectiveInput.trim() || isRunning}
              className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition shrink-0 whitespace-nowrap"
            >
              {isRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Working ({runningAgentName})...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-slate-950" />
                  <span>Ask Alvi Group</span>
                </>
              )}
            </button>
          </div>

          {attachment && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950 border border-amber-500/40 text-xs text-amber-300">
              <FileText className="w-3.5 h-3.5" />
              <span className="truncate max-w-[260px]">
                {attachment.fileName} ({attachment.sizeKb} KB)
              </span>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                className="text-slate-400 hover:text-white"
                title="Remove attachment"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Effortless 1-Tap Preset Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs text-slate-500 mr-1">Quick Actions:</span>
            {QUICK_MISSIONS.slice(0, 4).map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={isRunning}
                onClick={() => handleExecuteMission(m.objective, m.mode)}
                className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 text-xs text-slate-200 hover:text-amber-300 transition whitespace-nowrap disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                <span>{m.title}</span>
                <ArrowRight className="w-3 h-3 text-slate-500" />
              </button>
            ))}
          </div>
        </div>

        {/* Quiet Single-Line Auto-Watch & Specialist Controls */}
        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-toggle-auto-watch"
              type="button"
              onClick={() => setAutoWatchEnabled((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                autoWatchEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {autoWatchEnabled ? <Zap className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{autoWatchEnabled ? 'Auto-Watch Active' : 'Auto-Watch Paused'}</span>
            </button>

            <button
              id="btn-toggle-auto-pilot"
              type="button"
              onClick={() => setAutoPilotApply((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                autoPilotApply
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{autoPilotApply ? 'Auto-Apply: ON' : 'Supervised'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRoster((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                showRoster || selectedMode !== 'auto_orchestrate'
                  ? 'bg-slate-800 border-amber-500/40 text-amber-300'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Specialist: {selectedAgentMeta.name}</span>
            </button>

            <div className="inline-flex items-center gap-1.5 text-slate-400 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <select
                aria-label="Market Re-Sync Interval"
                value={autoCycleMinutes}
                onChange={(e) => setAutoCycleMinutes(Number(e.target.value))}
                className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer"
              >
                <option value={0} className="bg-slate-900">Sync: On Edit</option>
                <option value={5} className="bg-slate-900">Sync: Every 5m</option>
                <option value={15} className="bg-slate-900">Sync: Every 15m</option>
              </select>
            </div>

            <select
              aria-label="Output Language"
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
            >
              {AGENT_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-slate-900">
                  {l.label}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none text-slate-400 pl-1">
              <input
                type="checkbox"
                checked={useLiveMarketData}
                onChange={(e) => setUseLiveMarketData(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-0"
              />
              <span>Live Rates</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lastAutoCycleAt && (
              <span className="text-[11px] text-slate-400 tabular-nums">
                Synced {lastAutoCycleAt}
              </span>
            )}
            {lastAutoSnapshot && (
              <button
                id="btn-undo-auto-apply"
                type="button"
                onClick={handleUndoLastAutoApply}
                className="px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-amber-500/40 font-medium text-amber-300 inline-flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo ({lastAutoSnapshot.appliedCount})</span>
              </button>
            )}
            <button
              id="btn-run-auto-cycle-now"
              type="button"
              disabled={isRunning}
              onClick={() => void handleExecuteMission(undefined, 'auto_orchestrate', 'scheduled_watch')}
              className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isRunning ? 'animate-spin' : ''}`} />
              <span>Re-Audit Now</span>
            </button>
          </div>
        </div>

        {/* Collapsible Specialist Picker (Hidden by default for clean simplicity) */}
        {showRoster && (
          <div className="pt-3 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
            {AGENT_ROSTER.map((agent) => {
              const Icon = agent.icon;
              const isSelected = selectedMode === agent.id;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => {
                    setSelectedMode(agent.id);
                    setShowRoster(false);
                  }}
                  className={`p-2.5 rounded-lg border text-left transition flex flex-col gap-1 ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-500/60 text-white'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-600 text-slate-300'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-amber-400' : agent.accent}`} />
                  <div className="text-xs font-semibold leading-tight truncate">{agent.name}</div>
                  <div className="text-[10px] text-slate-400 leading-tight truncate">{agent.shortRole}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Error Notice */}
      {errorBanner && (
        <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center justify-between gap-2">
          <span>{errorBanner}</span>
          <button type="button" onClick={() => setErrorBanner(null)} className="text-red-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Studio Blueprint Ledger Results */}
      {activeMission && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* 1. Decision Summary & 4 Clean Tabular Metrics */}
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
                  <span className="text-emerald-400 font-semibold">Completed</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeMission.modelUsed}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {new Date(activeMission.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">{activeMission.missionTitle}</h3>
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {missionHistory.length > 1 && (
                  <select
                    aria-label="Mission Run History"
                    value={activeMission.missionId}
                    onChange={(e) => setActiveMissionId(e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                  >
                    {missionHistory.map((m, idx) => (
                      <option key={m.missionId} value={m.missionId} className="bg-slate-900">
                        Run {missionHistory.length - idx} · {new Date(m.timestamp).toLocaleTimeString()}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={handleToggleSpeak}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs text-slate-200 inline-flex items-center gap-1.5 transition whitespace-nowrap"
                >
                  {isSpeaking ? <VolumeX className="w-3.5 h-3.5 text-amber-400" /> : <Volume2 className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{isSpeaking ? 'Stop Audio' : 'Read Brief'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportBrief}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs text-slate-200 inline-flex items-center gap-1.5 transition whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>Export</span>
                </button>
                {onNavigateToBOQ && (
                  <button
                    type="button"
                    onClick={onNavigateToBOQ}
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-emerald-500/50 text-xs text-emerald-300 inline-flex items-center gap-1.5 transition whitespace-nowrap"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Open BOQ</span>
                  </button>
                )}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-4xl">
              {activeMission.executiveSummary}
            </p>

            {/* Hairline-Separated Metric Strip (Zero Nested Box Clutter) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-800">
              <div>
                <div className="text-xs text-slate-400">Current Workspace BOQ</div>
                <div className="text-lg font-bold text-white tabular-nums mt-0.5">
                  {formatMoney(activeMission.metrics.currentBoqTotal)}
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {formatMoney(activeMission.metrics.costPerSqFt)} / sq.ft avg
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400">Projected Optimized Total</div>
                <div className="text-lg font-bold text-amber-400 tabular-nums mt-0.5">
                  {formatMoney(activeMission.metrics.projectedOptimizedTotal)}
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  Contingency target: {activeMission.metrics.recommendedContingencyPct}%
                </div>
              </div>

              <div>
                <div className="text-xs text-emerald-400">Identified Cost Savings</div>
                <div className="text-lg font-bold text-emerald-300 tabular-nums mt-0.5">
                  {formatMoney(activeMission.metrics.estimatedSavings)}
                </div>
                <div className="text-xs text-slate-400">Rate lock &amp; value engineering</div>
              </div>

              <div>
                <div className="text-xs text-slate-400">Code &amp; BOQ Readiness</div>
                <div className="text-lg font-bold text-cyan-400 tabular-nums mt-0.5">
                  {activeMission.metrics.complianceScore} / 100
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {activeMission.autonomousSummary
                    ? `${activeMission.autonomousSummary.boqHealthMetrics.completenessScore}% IS 1200 coverage`
                    : `Confidence: ${activeMission.metrics.confidenceScore}%`}
                </div>
              </div>
            </div>
          </div>

          {/* 2. Ready Workspace Actions */}
          {activeMission.executableActions.length > 0 && (
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div>
                  <h4 className="text-sm font-bold text-white">
                    Ready Project Updates ({activeMission.executableActions.length})
                  </h4>
                  <p className="text-xs text-slate-400">
                    Apply verified BOQ additions or rate syncs to your project in one click.
                  </p>
                </div>
                <button
                  id="btn-apply-all-super-actions"
                  type="button"
                  disabled={pendingActions.length === 0}
                  onClick={() => applyActionsToWorkspace(pendingActions)}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 transition shrink-0 whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {pendingActions.length > 0
                      ? `Apply All (${pendingActions.length})`
                      : 'All Applied'}
                  </span>
                </button>
              </div>

              <div className="divide-y divide-slate-800/80">
                {activeMission.executableActions.map((act) => (
                  <div
                    key={act.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-semibold text-white">{act.title}</div>
                      <div className="text-xs text-slate-400">{act.description}</div>
                      <div className="text-xs text-emerald-400 font-medium">{act.impactSummary}</div>
                    </div>
                    <button
                      type="button"
                      disabled={act.applied}
                      onClick={() => applyActionsToWorkspace([act])}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 whitespace-nowrap transition inline-flex items-center gap-1 ${
                        act.applied
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      }`}
                    >
                      {act.applied ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Applied</span>
                        </>
                      ) : (
                        <span>Apply</span>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Focused Inspection Switcher (Clean Single-View Tabs Instead of Long Wall) */}
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-lg overflow-x-auto">
                {(
                  [
                    { id: 'reports', label: `Specialists (${activeMission.agentReports.length})` },
                    {
                      id: 'checks',
                      label: `Verification (${activeMission.autonomousSummary?.verificationChecks.length || 0})`,
                    },
                    { id: 'roadmap', label: `Roadmap (${activeMission.roadmap.length})` },
                    { id: 'rates', label: `Live Mandi Rates (${activeMission.liveMarketSnapshot.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setResultView(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition whitespace-nowrap shrink-0 ${
                      resultView === tab.id
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* View A: 8 Specialist Reports */}
            {resultView === 'reports' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeMission.agentReports.map((rep) => {
                  const rosterMeta = AGENT_ROSTER.find((r) => r.id === rep.agentId);
                  const Icon = rosterMeta?.icon || Cpu;
                  return (
                    <div
                      key={rep.agentId}
                      className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Icon className={`w-4 h-4 shrink-0 ${rosterMeta?.accent || 'text-amber-400'}`} />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">{rep.agentName}</div>
                              <div className="text-[11px] text-slate-400 truncate">{rep.role}</div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[10px] text-slate-500">{rep.metricLabel}</div>
                            <div className="text-xs font-bold text-amber-300 tabular-nums">
                              {rep.metricValue}
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-slate-200 leading-relaxed">{rep.keyFinding}</p>

                        <ul className="space-y-1 text-[11px] text-slate-400">
                          {rep.recommendations.map((rec, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="text-amber-400">·</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {onOpenOfficeWorkstation && (
                        <div className="pt-2 border-t border-slate-800/80 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenOfficeWorkstation({
                                deskId: rep.agentId,
                                prompt: `Elaborate on the ${rep.agentName} finding for ${activeProject.name}: "${rep.keyFinding}"`,
                              })
                            }
                            className="text-xs text-amber-400 hover:text-amber-300 font-medium inline-flex items-center gap-1.5 transition"
                          >
                            <Briefcase className="w-3.5 h-3.5" />
                            <span>Open in Agent Office</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* View B: Verification Checks & Auto Activity */}
            {resultView === 'checks' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 space-y-2.5">
                  {activeMission.autonomousSummary ? (
                    activeMission.autonomousSummary.verificationChecks.map((vc, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 flex items-start gap-2.5 text-xs"
                      >
                        {vc.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="font-semibold text-white">{vc.check}</div>
                          <div className="text-slate-400 mt-0.5">{vc.detail}</div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400">Run an audit cycle to populate verification checks.</p>
                  )}
                </div>
                <div className="lg:col-span-5 p-4 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-white">Recent Auto-Watch Log</div>
                  {autoActivityFeed.length > 0 ? (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {autoActivityFeed.slice(0, 8).map((entry) => (
                        <div key={entry.id} className="text-xs flex items-start gap-2 text-slate-300">
                          <span className="text-slate-500 tabular-nums shrink-0">{entry.time}</span>
                          <span>{entry.message}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Watching active project and BOQ edits automatically.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* View C: Action Roadmap */}
            {resultView === 'roadmap' && (
              <div className="divide-y divide-slate-800/80">
                {activeMission.roadmap.map((step) => (
                  <div
                    key={step.step}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4 text-xs"
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-md bg-amber-500/15 text-amber-300 font-bold flex items-center justify-center shrink-0 tabular-nums">
                        {step.step}
                      </span>
                      <div>
                        <div className="font-semibold text-white">{step.phase}</div>
                        <div className="text-slate-300 mt-0.5">{step.deliverable}</div>
                        <div className="text-slate-500 mt-0.5">{step.ownerAgent}</div>
                      </div>
                    </div>
                    <span className="text-amber-300 font-medium shrink-0 whitespace-nowrap tabular-nums">
                      {step.timeline}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* View D: Live Market Rates */}
            {resultView === 'rates' && (
              <div className="space-y-3">
                {activeMission.liveMarketSnapshot.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400">
                          <th className="py-2 pr-3 font-medium">Material</th>
                          <th className="py-2 px-3 font-medium">Unit</th>
                          <th className="py-2 px-3 font-medium text-right">Spot Price</th>
                          <th className="py-2 pl-3 font-medium text-right">Change</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {activeMission.liveMarketSnapshot.map((item, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 pr-3 font-medium text-white">{item.name}</td>
                            <td className="py-2.5 px-3 text-slate-400">{item.unit}</td>
                            <td className="py-2.5 px-3 text-right font-semibold text-white tabular-nums">
                              {formatMoney(item.currentPrice)}
                            </td>
                            <td
                              className={`py-2.5 pl-3 text-right tabular-nums ${
                                item.trend === 'up'
                                  ? 'text-red-400'
                                  : item.trend === 'down'
                                  ? 'text-emerald-400'
                                  : 'text-slate-400'
                              }`}
                            >
                              {item.changePercent > 0 ? '+' : ''}
                              {item.changePercent}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    Enable Live Rates in the controls above to include regional wholesale benchmarks.
                  </p>
                )}

                {activeMission.citations.length > 0 && (
                  <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                    <span className="text-slate-500 font-medium">Standards:</span>
                    {activeMission.citations.map((c, idx) =>
                      c.uri ? (
                        <a
                          key={idx}
                          href={c.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-amber-300 hover:underline"
                        >
                          <span>{c.title}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span key={idx}>{c.title}</span>
                      )
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
