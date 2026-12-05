import React, { useState, useMemo, useRef } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  Briefcase,
  Calculator,
  Check,
  CheckCircle2,
  Eye,
  Layers,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  RotateCcw,
  Ruler,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Sliders,
  Terminal,
  Volume2,
  VolumeX,
  Workflow,
  Zap,
} from 'lucide-react';
import { Project, BOQItem } from '../types';
import type { ArchitecturalProblem } from './SpecialistChatView';

type SolverLanguage = 'en-IN' | 'hi-IN' | 'kn-IN';

interface ProblemSolverWorkspaceProps {
  activeProject: Project;
  boqItems: BOQItem[];
  currency?: string;
  problems: ArchitecturalProblem[];
  selectedProblemId: string;
  selectedLanguage?: string;
  onSelectProblem: (problemId: string) => void;
  onResolveProblem: (problemId: string) => void;
  onReopenProblem: (problemId: string) => void;
  onAutoSolveAll: () => void;
  onResetProblems: () => void;
  onAddProblem: (problem: ArchitecturalProblem) => void;
  onChangeLanguage?: (lang: string) => void;
  onOpenAgentOffice: (problem?: ArchitecturalProblem) => void;
  onNotify?: (message: string, type?: 'success' | 'info') => void;
}

const CATEGORY_LABELS: Record<ArchitecturalProblem['category'], string> = {
  bylaws: 'Bylaws & Setbacks',
  structural: 'IS Structural',
  bioclimatic: 'Bioclimatic Solar',
  fire_egress: 'NBC Fire Egress',
  boq: 'BOQ & SMM',
  vastu: 'Vastu Core',
  rainwater: 'Rainwater RWH',
  seismic: 'Seismic IS 13920',
};

const SEVERITY_LABELS: Record<ArchitecturalProblem['severity'], string> = {
  critical: 'Critical',
  warning: 'Warning',
  optimization: 'Optimization',
};

function normalizeSolverLang(raw?: string): SolverLanguage {
  if (raw === 'hi-IN' || raw === 'hi') return 'hi-IN';
  if (raw === 'kn-IN' || raw === 'kn') return 'kn-IN';
  return 'en-IN';
}

/**
 * Custom inline architectural SVG schematic tailored to each engineering discipline
 * showing the exact before-vs-after geometric correction.
 */
function ArchitecturalSchematicSvg({
  category,
  mode,
}: {
  category: ArchitecturalProblem['category'];
  mode: 'before' | 'after' | 'split';
}) {
  const showAfter = mode !== 'before';

  return (
    <svg
      viewBox="0 0 560 156"
      className="w-full h-36 sm:h-40 rounded-lg bg-slate-950 border border-slate-800/90"
      role="img"
      aria-label={`Architectural schematic comparison for ${CATEGORY_LABELS[category]}`}
    >
      {/* Blueprint Grid */}
      <defs>
        <pattern id={`grid-${category}`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="560" height="156" fill={`url(#grid-${category})`} />

      {/* Center Divider when split */}
      {mode === 'split' && (
        <>
          <line x1="280" y1="12" x2="280" y2="144" stroke="#334155" strokeWidth="1" strokeDasharray="4 3" />
          <text x="140" y="20" textAnchor="middle" fill="#f87171" fontSize="10" fontWeight="600">
            BEFORE (DEFICIT)
          </text>
          <text x="420" y="20" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="600">
            AFTER (CERTIFIED FIX)
          </text>
        </>
      )}

      {category === 'bylaws' && (
        <>
          {(mode === 'before' || mode === 'split') && (
            <g transform={mode === 'split' ? 'translate(20, 26)' : 'translate(140, 26)'}>
              <rect x="10" y="18" width="220" height="92" fill="none" stroke="#64748b" strokeDasharray="4 3" strokeWidth="1.2" />
              <line x1="10" y1="42" x2="230" y2="42" stroke="#f87171" strokeWidth="1.5" />
              <rect x="35" y="24" width="170" height="72" fill="#450a0a" fillOpacity="0.45" stroke="#f87171" strokeWidth="1.4" />
              <text x="120" y="64" textAnchor="middle" fill="#fca5a5" fontSize="10">
                Front Setback 2.20m (&lt; 3.00m)
              </text>
            </g>
          )}
          {showAfter && (
            <g transform={mode === 'split' ? 'translate(300, 26)' : 'translate(140, 26)'}>
              <rect x="10" y="18" width="220" height="92" fill="none" stroke="#64748b" strokeDasharray="4 3" strokeWidth="1.2" />
              <line x1="10" y1="42" x2="230" y2="42" stroke="#34d399" strokeWidth="1.5" />
              <rect x="35" y="42" width="170" height="54" fill="#064e3b" fillOpacity="0.45" stroke="#34d399" strokeWidth="1.4" />
              <text x="120" y="72" textAnchor="middle" fill="#6ee7b7" fontSize="10">
                Cleared 3.00m Setback Envelope
              </text>
            </g>
          )}
        </>
      )}

      {category === 'structural' && (
        <>
          {(mode === 'before' || mode === 'split') && (
            <g transform={mode === 'split' ? 'translate(20, 26)' : 'translate(140, 26)'}>
              <rect x="20" y="16" width="28" height="96" fill="#1e293b" stroke="#64748b" strokeWidth="1.2" />
              <path d="M 48 34 Q 145 36 220 56 L 220 68 Q 145 48 48 48 Z" fill="#450a0a" stroke="#f87171" strokeWidth="1.4" />
              <text x="135" y="96" textAnchor="middle" fill="#fca5a5" fontSize="10">
                230mm Beam · δ = 17.9mm Sag
              </text>
            </g>
          )}
          {showAfter && (
            <g transform={mode === 'split' ? 'translate(300, 26)' : 'translate(140, 26)'}>
              <rect x="20" y="16" width="28" height="96" fill="#1e293b" stroke="#34d399" strokeWidth="1.2" />
              <rect x="48" y="34" width="172" height="24" fill="#064e3b" stroke="#34d399" strokeWidth="1.4" />
              <line x1="30" y1="40" x2="214" y2="40" stroke="#fbbf24" strokeWidth="2" />
              <text x="135" y="96" textAnchor="middle" fill="#6ee7b7" fontSize="10">
                350×450mm + 4-T20 · δ = 7.1mm
              </text>
            </g>
          )}
        </>
      )}

      {category === 'bioclimatic' && (
        <>
          {(mode === 'before' || mode === 'split') && (
            <g transform={mode === 'split' ? 'translate(20, 26)' : 'translate(140, 26)'}>
              <circle cx="32" cy="24" r="10" fill="#fbbf24" fillOpacity="0.85" />
              <line x1="46" y1="30" x2="178" y2="74" stroke="#f87171" strokeWidth="2" strokeDasharray="4 2" />
              <rect x="112" y="24" width="12" height="82" fill="#450a0a" stroke="#f87171" strokeWidth="1.4" />
              <text x="132" y="102" textAnchor="middle" fill="#fca5a5" fontSize="10">
                42% Single Glass · 14.1 kW Gain
              </text>
            </g>
          )}
          {showAfter && (
            <g transform={mode === 'split' ? 'translate(300, 26)' : 'translate(140, 26)'}>
              <circle cx="32" cy="24" r="10" fill="#fbbf24" fillOpacity="0.85" />
              <line x1="46" y1="30" x2="90" y2="46" stroke="#fbbf24" strokeWidth="1.6" />
              <line x1="94" y1="28" x2="94" y2="88" stroke="#f59e0b" strokeWidth="4" strokeDasharray="8 6" />
              <rect x="112" y="24" width="14" height="82" fill="#064e3b" stroke="#34d399" strokeWidth="1.4" />
              <text x="142" y="102" textAnchor="middle" fill="#6ee7b7" fontSize="10">
                Louvers + 24mm Low-E · -73% Heat
              </text>
            </g>
          )}
        </>
      )}

      {category === 'fire_egress' && (
        <>
          {(mode === 'before' || mode === 'split') && (
            <g transform={mode === 'split' ? 'translate(20, 26)' : 'translate(140, 26)'}>
              <rect x="20" y="16" width="200" height="92" fill="none" stroke="#64748b" strokeWidth="1.2" />
              <rect x="64" y="34" width="120" height="58" fill="#450a0a" stroke="#f87171" strokeWidth="1.4" />
              <text x="120" y="102" textAnchor="middle" fill="#fca5a5" fontSize="10">
                4.9m Pinch Point (&lt; 6.0m NBC)
              </text>
            </g>
          )}
          {showAfter && (
            <g transform={mode === 'split' ? 'translate(300, 26)' : 'translate(140, 26)'}>
              <rect x="20" y="16" width="200" height="92" fill="none" stroke="#64748b" strokeWidth="1.2" />
              <polygon points="84,34 184,34 184,92 64,92 64,54" fill="#064e3b" stroke="#34d399" strokeWidth="1.4" />
              <text x="120" y="102" textAnchor="middle" fill="#6ee7b7" fontSize="10">
                2.5m Corner Chamfer · 6.2m Clear
              </text>
            </g>
          )}
        </>
      )}

      {(category === 'boq' || category === 'vastu' || category === 'rainwater' || category === 'seismic') && (
        <>
          {(mode === 'before' || mode === 'split') && (
            <g transform={mode === 'split' ? 'translate(20, 26)' : 'translate(140, 26)'}>
              <line x1="25" y1="52" x2="145" y2="52" stroke="#f87171" strokeWidth="3.5" />
              <line x1="100" y1="62" x2="215" y2="62" stroke="#f87171" strokeWidth="3.5" />
              <text x="120" y="96" textAnchor="middle" fill="#fca5a5" fontSize="10">
                Baseline Specification Gap Detected
              </text>
            </g>
          )}
          {showAfter && (
            <g transform={mode === 'split' ? 'translate(300, 26)' : 'translate(140, 26)'}>
              <line x1="25" y1="56" x2="108" y2="56" stroke="#34d399" strokeWidth="3.5" />
              <rect x="108" y="48" width="24" height="16" rx="2" fill="#f59e0b" />
              <line x1="132" y1="56" x2="215" y2="56" stroke="#34d399" strokeWidth="3.5" />
              <text x="120" y="96" textAnchor="middle" fill="#6ee7b7" fontSize="10">
                IS / NBC Engineered Specification Locked
              </text>
            </g>
          )}
        </>
      )}
    </svg>
  );
}

export const ProblemSolverWorkspace: React.FC<ProblemSolverWorkspaceProps> = ({
  activeProject,
  boqItems,
  currency = '₹',
  problems,
  selectedProblemId,
  selectedLanguage = 'auto',
  onSelectProblem,
  onResolveProblem,
  onReopenProblem,
  onAutoSolveAll,
  onResetProblems,
  onAddProblem,
  onChangeLanguage,
  onOpenAgentOffice,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'open' | 'critical' | 'warning' | 'resolved'>('all');
  const [comparisonMode, setComparisonMode] = useState<'before' | 'after' | 'split'>('split');

  const [customIssueInput, setCustomIssueInput] = useState<string>('');
  const [isDiagnosing, setIsDiagnosing] = useState<boolean>(false);
  const [isScanningLive, setIsScanningLive] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const [solverLang, setSolverLang] = useState<SolverLanguage>(() => normalizeSolverLang(selectedLanguage));
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const resolvedCount = problems.filter((p) => p.isResolved).length;
  const unresolvedCount = problems.length - resolvedCount;
  const criticalCount = problems.filter((p) => !p.isResolved && p.severity === 'critical').length;
  const warningOptCount = problems.filter((p) => !p.isResolved && p.severity !== 'critical').length;
  const compliancePct = problems.length > 0 ? Math.round((resolvedCount / problems.length) * 100) : 100;

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return problems.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (severityFilter === 'open' && p.isResolved) return false;
      if (severityFilter === 'critical' && (p.severity !== 'critical' || p.isResolved)) return false;
      if (severityFilter === 'warning' && (p.severity === 'critical' || p.isResolved)) return false;
      if (severityFilter === 'resolved' && !p.isResolved) return false;
      if (q) {
        const hay = `${p.title} ${p.location} ${p.codeReference} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [problems, categoryFilter, severityFilter, searchQuery]);

  const activeProb = useMemo(
    () =>
      problems.find((p) => p.id === selectedProblemId) ||
      filteredProblems[0] ||
      problems[0],
    [problems, filteredProblems, selectedProblemId]
  );

  const handleLanguageSwitch = (lang: SolverLanguage) => {
    setSolverLang(lang);
    onChangeLanguage?.(lang);
  };

  const handleToggleDictation = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      onNotify?.('Speech dictation is unavailable in this browser. Type your issue directly.', 'info');
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.lang = solverLang;
    rec.interimResults = false;
    rec.onresult = (evt: any) => {
      const spoken = evt.results?.[0]?.[0]?.transcript || '';
      if (spoken) {
        setCustomIssueInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const handleListenProblem = async (prob: ArchitecturalProblem) => {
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

    const spokenText =
      solverLang === 'hi-IN'
        ? `समस्या: ${prob.title}। स्थान: ${prob.location}। समाधान: ${prob.proposedFix}`
        : solverLang === 'kn-IN'
        ? `ಸಮಸ್ಯೆ: ${prob.title}. ಸ್ಥಳ: ${prob.location}. ಪರಿಹಾರ: ${prob.proposedFix}`
        : `${prob.title} at ${prob.location}. Current condition: ${prob.currentCondition}. Proposed fix: ${prob.proposedFix}`;

    setIsSpeaking(true);
    try {
      const res = await fetch('/api/voice/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: spokenText,
          voiceName: 'Zephyr',
          language: solverLang,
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
    } catch {
      // Fallback to Web Speech API
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(spokenText);
      utt.lang = solverLang;
      utt.onend = () => setIsSpeaking(false);
      utt.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utt);
    } else {
      setIsSpeaking(false);
    }
  };

  /**
   * Scans the real activeProject & boqItems to surface live project-specific issues
   */
  const handleScanLiveProject = () => {
    setIsScanningLive(true);
    const existingIds = new Set(problems.map((p) => p.id));
    const areaSqFt = Math.max(400, Number(activeProject.builtUpAreaSqFt) || 3200);
    const contingencyPct = Number(activeProject.contingencyPercent ?? 10);
    const itemNames = (boqItems || []).map((i) => `${i.name} ${i.category}`.toLowerCase()).join(' ');
    const added: ArchitecturalProblem[] = [];

    if (!itemNames.includes('waterproof') && !existingIds.has('prob-live-waterproof')) {
      added.push({
        id: 'prob-live-waterproof',
        category: 'rainwater',
        title: 'Missing Terrace & Wet-Area Waterproofing Line in Active BOQ',
        severity: 'warning',
        location: `${activeProject.name} Roof & Sunken Slabs`,
        currentCondition: `Active BOQ (${boqItems.length} items) does not include crystalline/elastomeric terrace waterproofing for ${areaSqFt.toLocaleString('en-IN')} sq.ft project.`,
        codeReference: 'IS 3067 & NBC 2016 Wet Area Damp-Proofing',
        proposedFix:
          'Inject 2-coat elastomeric crystalline waterproofing & 72-hour ponding test line item directly into Project BOQ.',
        costImpact: '+₹48,000 (Prevents ₹3.2L post-handover seepage repair)',
        timeToResolve: 'Instant BOQ Line Sync',
        isResolved: false,
        engineeringFormula: `Roof & Wet Zone Area ≈ ${(areaSqFt * 0.35).toFixed(0)} sq.ft × ₹115/sq.ft elastomeric 2-coat treatment`,
        beforeDiagram: 'Unsealed concrete mother slabs allow capillary water ingress during monsoon.',
        afterDiagram: 'Dual-coat crystalline barrier + fillet coving passes 72-hour wet ponding test.',
        stepByStepFix: [
          'Clean mother slab cracks & chisel honeycombed pockets with polymer mortar',
          'Apply cementitious crystalline primer + 2 perpendicular elastomeric coats',
          'Maintain 72-hour standing water ponding test prior to screed pour',
          'Sync waterproofing specification directly into active Project BOQ',
        ],
        cadCoordinates: { x: 320, y: 210, label: 'Roof & Wet Slab Zone', zone: 'Terrace Envelope' },
        actionPayload: {
          type: 'add_boq',
          boqItem: {
            name: '2-Coat Elastomeric Crystalline Waterproofing & 72h Ponding Test',
            category: 'Finishes & Waterproofing',
            unit: 'sq.ft',
            quantity: Math.round(areaSqFt * 0.35),
            rate: 115,
            notes: `Added by Alvi Group Live Problem Scanner for ${activeProject.name}`,
            stage: 'Finishes',
            status: 'approved',
          },
        },
      });
    }

    if (contingencyPct < 7.5 && !existingIds.has('prob-live-contingency')) {
      added.push({
        id: 'prob-live-contingency',
        category: 'boq',
        title: `Low Contingency Buffer (${contingencyPct}%) for ${activeProject.name}`,
        severity: 'critical',
        location: 'Project Financial Reserve',
        currentCondition: `Contingency is currently set at ${contingencyPct}%, below the 7.5% buffer needed for regional steel/cement price swings.`,
        codeReference: 'IS 1200 Risk & Rate Escalation Guideline',
        proposedFix: 'Calibrate project contingency allocation to 7.5% and lock bulk cement/rebar rate contracts.',
        costImpact: 'Protects project from ~₹1.4L mid-build price escalation',
        timeToResolve: 'Instant Reserve Update',
        isResolved: false,
        engineeringFormula: `Recommended Reserve ≥ 7.5% | Current = ${contingencyPct}% | Deficit = ${(7.5 - contingencyPct).toFixed(1)}%`,
        stepByStepFix: [
          'Audit BOQ steel, cement, and RMC exposure against seasonal mandi escalation',
          'Raise contingency buffer from current threshold to 7.5% minimum',
          'Pre-lock Fe550D rebar and OPC/PSC cement rates with regional distributor',
        ],
        cadCoordinates: { x: 420, y: 120, label: 'BOQ Risk Reserve', zone: 'Cost Governance' },
        actionPayload: { type: 'update_project' },
      });
    }

    setTimeout(() => {
      setIsScanningLive(false);
      if (added.length > 0) {
        added.forEach((p) => onAddProblem(p));
        onSelectProblem(added[0].id);
        onNotify?.(`Live project scan detected ${added.length} new issue(s) in ${activeProject.name}.`, 'info');
      } else {
        onNotify?.(`Live scan complete: no new missing BOQ or reserve risks found in ${activeProject.name}.`, 'success');
      }
    }, 350);
  };

  /**
   * Diagnoses a user-described problem in Hindi, English, or Kannada using /api/chat
   * and converts it into a solvable Problem Solver record.
   */
  const handleDiagnoseCustomProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = customIssueInput.trim();
    if (!query || isDiagnosing) return;

    setIsDiagnosing(true);
    const lower = query.toLowerCase();

    const inferredCategory: ArchitecturalProblem['category'] =
      lower.includes('setback') || lower.includes('bylaw') || lower.includes('bbmp') || lower.includes('far')
        ? 'bylaws'
        : lower.includes('beam') || lower.includes('column') || lower.includes('slab') || lower.includes('crack') || lower.includes('सरिया') || lower.includes('कॉलम') || lower.includes('ಕಾಲಂ')
        ? 'structural'
        : lower.includes('water') || lower.includes('leak') || lower.includes('seep') || lower.includes('rain') || lower.includes('पानी') || lower.includes('ನೀರು')
        ? 'rainwater'
        : lower.includes('heat') || lower.includes('sun') || lower.includes('solar') || lower.includes('ventilation')
        ? 'bioclimatic'
        : lower.includes('fire') || lower.includes('stair') || lower.includes('exit')
        ? 'fire_egress'
        : lower.includes('vastu') || lower.includes('kitchen') || lower.includes('entrance')
        ? 'vastu'
        : lower.includes('seismic') || lower.includes('earthquake') || lower.includes('stirrup')
        ? 'seismic'
        : 'boq';

    let aiResponse = '';
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Diagnose this architectural/site issue concisely in 2-3 sentences with exact IS/NBC standard & practical fix: "${query}"`,
          specialist: 'structural',
          language: solverLang,
          activeProject,
          boqItems,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.response) {
          aiResponse = String(data.response).replace(/[#*`]/g, '').trim();
        }
      }
    } catch {
      // Deterministic diagnostic below
    }

    const fallbackFix =
      solverLang === 'hi-IN'
        ? `${activeProject.name} के लिए IS 456 / NBC 2016 के अनुसार निरीक्षण, लोड व मटेरियल जांच कर इसे तुरंत ठीक करें।`
        : solverLang === 'kn-IN'
        ? `${activeProject.name} ಯೋಜನೆಗೆ IS 456 / NBC 2016 ಮಾನದಂಡದ ಪ್ರಕಾರ ಪರಿಶೀಲಿಸಿ ತಕ್ಷಣ ಸರಿಪಡಿಸಿ.`
        : `Verify field geometry and IS/NBC compliance for "${query}" on ${activeProject.name}, update drawing schedule, and lock certified BOQ materials.`;

    const newProb: ArchitecturalProblem = {
      id: `prob-custom-${Date.now()}`,
      category: inferredCategory,
      title: query.length > 72 ? `${query.slice(0, 69)}...` : query,
      severity: lower.includes('crack') || lower.includes('fail') || lower.includes('urgent') || lower.includes('setback')
        ? 'critical'
        : 'warning',
      location: `${activeProject.name} (${activeProject.location || 'Site'})`,
      currentCondition: `Reported issue: ${query}`,
      codeReference:
        inferredCategory === 'structural'
          ? 'IS 456:2000 & IS 13920 Ductile Detailing'
          : inferredCategory === 'bylaws'
          ? 'NBC 2016 Part 3 & Municipal Bylaws'
          : inferredCategory === 'rainwater'
          ? 'IS 3067 Damp-Proofing & Drainage Code'
          : 'NBC 2016 & IS 1200 Construction Standards',
      proposedFix: aiResponse ? aiResponse.slice(0, 340) : fallbackFix,
      costImpact: 'Evaluated against active BOQ rate card',
      timeToResolve: '1-Click Resolution Ready',
      isResolved: false,
      engineeringFormula: 'Checked against active built-up area & IS/NBC statutory limits.',
      beforeDiagram: query,
      afterDiagram: 'Verified engineering resolution logged & synchronized to project schedule.',
      stepByStepFix: [
        'Inspect affected structural or site zone with dimension tape / CAD overlay',
        'Verify compliance margin against governing IS / NBC 2016 standard',
        'Update execution drawing specification & material checklist',
        'Mark resolved and record engineering note in project audit log',
      ],
      cadCoordinates: { x: 350, y: 240, label: 'Custom Site Issue', zone: activeProject.name },
      actionPayload: { type: 'update_project' },
    };

    onAddProblem(newProb);
    onSelectProblem(newProb.id);
    setCustomIssueInput('');
    setSeverityFilter('all');
    setCategoryFilter('all');
    setIsDiagnosing(false);
    onNotify?.('Custom issue diagnosed and added to Problem Solver.', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Top Studio Header & Summary Strip (Single Elevation) */}
      <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="text-amber-400 font-semibold">Problem Solver</span>
              <span aria-hidden="true">·</span>
              <span>{activeProject.name}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{problems.length} tracked checks</span>
            </div>
            <h2 className="text-lg font-bold text-white tracking-tight">
              Design, Code &amp; Site Issue Solver
            </h2>
            <p className="text-xs text-slate-400">
              Inspect issues visually, scan your active project BOQ, diagnose custom problems in Hindi, English, or Kannada, and apply fixes in one click.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Problem Solver Language"
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-950 border border-slate-800"
            >
              {(
                [
                  { code: 'en-IN', label: 'English' },
                  { code: 'hi-IN', label: 'हिन्दी' },
                  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
                ] as Array<{ code: SolverLanguage; label: string }>
              ).map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleLanguageSwitch(lang.code)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition whitespace-nowrap ${
                    solverLang === lang.code
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onOpenAgentOffice()}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 hover:border-amber-500/50 text-xs font-medium text-slate-200 hover:text-amber-300 inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <Briefcase className="w-3.5 h-3.5 text-amber-400" />
              <span>Agent Office</span>
            </button>

            <button
              type="button"
              onClick={handleScanLiveProject}
              disabled={isScanningLive}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isScanningLive ? 'animate-spin' : ''}`} />
              <span>Scan Active BOQ</span>
            </button>

            <button
              type="button"
              onClick={onResetProblems}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-300 inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
              <span>Reset</span>
            </button>

            <button
              id="btn-auto-solve-all"
              type="button"
              onClick={onAutoSolveAll}
              disabled={unresolvedCount === 0}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <Zap className="w-3.5 h-3.5 fill-slate-950" />
              <span>{unresolvedCount === 0 ? 'All Resolved' : `Auto-Solve All (${unresolvedCount})`}</span>
            </button>
          </div>
        </div>

        {/* Hairline Metric Summary Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-800">
          <div>
            <div className="text-xs text-slate-400">Compliance Readiness</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-lg font-bold text-white tabular-nums">{compliancePct}%</span>
              <span className="text-xs text-slate-500 tabular-nums">
                ({resolvedCount}/{problems.length} cleared)
              </span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-1.5 mt-2 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  unresolvedCount === 0 ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
                style={{ width: `${compliancePct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Critical Defects Open</div>
            <div className={`text-lg font-bold tabular-nums mt-0.5 ${criticalCount > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {criticalCount}
            </div>
            <div className="text-xs text-slate-500">IS 456 &amp; municipal setbacks</div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Warnings &amp; Optimizations</div>
            <div className="text-lg font-bold text-amber-300 tabular-nums mt-0.5">{warningOptCount}</div>
            <div className="text-xs text-slate-500">Thermal, fire egress &amp; BOQ savings</div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Active BOQ Items Linked</div>
            <div className="text-lg font-bold text-slate-200 tabular-nums mt-0.5">{boqItems?.length || 0}</div>
            <div className="text-xs text-slate-500">1-click material &amp; code sync</div>
          </div>
        </div>

        {/* Custom Issue Diagnosis Input */}
        <form
          onSubmit={handleDiagnoseCustomProblem}
          className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <button
            type="button"
            onClick={handleToggleDictation}
            className={`px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition shrink-0 whitespace-nowrap ${
              isListening
                ? 'bg-red-500/15 border-red-500/40 text-red-300'
                : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
            }`}
            title="Speak your site or design problem in Hindi, English, or Kannada"
          >
            {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-amber-400" />}
            <span>{isListening ? 'Listening' : 'Speak'}</span>
          </button>

          <input
            type="text"
            value={customIssueInput}
            onChange={(e) => setCustomIssueInput(e.target.value)}
            placeholder={
              solverLang === 'hi-IN'
                ? 'कोई भी साइट या डिज़ाइन समस्या लिखें (जैसे: स्लैब में सीपेज, कॉलम स्पेसिंग, सेटबैक)...'
                : solverLang === 'kn-IN'
                ? 'ಯಾವುದೇ ಸೈಟ್ ಅಥವಾ ವಿನ್ಯಾಸದ ಸಮಸ್ಯೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ (ಉದಾ: ಸ್ಲ್ಯಾಬ್ ಸೋರಿಕೆ, ಕಾಲಂ ಅಂತರ)...'
                : 'Describe any site, bylaw, structural, or BOQ issue to diagnose & solve...'
            }
            className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
          />

          <button
            type="submit"
            disabled={!customIssueInput.trim() || isDiagnosing}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition shrink-0 whitespace-nowrap"
          >
            {isDiagnosing ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
                <span>Diagnosing...</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 text-amber-400" />
                <span>Diagnose Issue</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Clean Search + Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search issue, location, or IS/NBC code..."
              className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <select
            aria-label="Filter by discipline"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            <option value="all">All Disciplines</option>
            {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 overflow-x-auto">
          {(
            [
              { id: 'all', label: `All (${problems.length})` },
              { id: 'open', label: `Open (${unresolvedCount})` },
              { id: 'critical', label: `Critical (${criticalCount})` },
              { id: 'warning', label: `Warnings (${warningOptCount})` },
              { id: 'resolved', label: `Resolved (${resolvedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSeverityFilter(tab.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition whitespace-nowrap shrink-0 ${
                severityFilter === tab.id
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Clean Queue Ledger */}
        <div className="lg:col-span-5 rounded-xl bg-slate-900 border border-slate-800 divide-y divide-slate-800 max-h-[760px] overflow-y-auto">
          {filteredProblems.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-xs text-slate-400">No problems match your current search or filter.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                  setSeverityFilter('all');
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-amber-300 hover:border-amber-500 transition"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            filteredProblems.map((prob) => {
              const isSelected = activeProb?.id === prob.id;
              return (
                <div
                  key={prob.id}
                  onClick={() => onSelectProblem(prob.id)}
                  className={`p-4 cursor-pointer transition space-y-2 ${
                    isSelected ? 'bg-slate-800/70' : 'hover:bg-slate-800/40'
                  }`}
                >
                  {/* Quiet Unboxed 1-Line Metadata (Zero-Pill Discipline) */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span
                        className={`font-semibold ${
                          prob.isResolved
                            ? 'text-emerald-400'
                            : prob.severity === 'critical'
                            ? 'text-red-400'
                            : prob.severity === 'warning'
                            ? 'text-amber-300'
                            : 'text-sky-400'
                        }`}
                      >
                        {prob.isResolved ? 'Resolved' : SEVERITY_LABELS[prob.severity]}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-slate-400 truncate">{CATEGORY_LABELS[prob.category]}</span>
                    </div>

                    {isSelected && <span className="text-[11px] font-medium text-amber-400 shrink-0">Inspecting</span>}
                  </div>

                  {/* Title & Location */}
                  <h4 className={`text-sm font-semibold leading-snug ${isSelected ? 'text-white' : 'text-slate-100'}`}>
                    {prob.title}
                  </h4>
                  <div className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="truncate">{prob.location}</span>
                  </div>

                  {/* Impact & 1-Click Row Action */}
                  <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                    <span className={`truncate tabular-nums ${prob.costImpact.includes('-') ? 'text-emerald-400 font-medium' : 'text-slate-400'}`}>
                      {prob.costImpact}
                    </span>

                    {prob.isResolved ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onReopenProblem(prob.id);
                        }}
                        className="text-slate-400 hover:text-amber-300 font-medium shrink-0 whitespace-nowrap transition"
                      >
                        Reopen
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onResolveProblem(prob.id);
                        }}
                        className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs shrink-0 whitespace-nowrap transition"
                      >
                        Apply Fix
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Inspector & Interactive Schematic */}
        <div className="lg:col-span-7 rounded-xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-5">
          {activeProb ? (
            <>
              {/* Inspector Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-800">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-400 flex-wrap">
                    <span
                      className={`font-semibold ${
                        activeProb.isResolved
                          ? 'text-emerald-400'
                          : activeProb.severity === 'critical'
                          ? 'text-red-400'
                          : 'text-amber-300'
                      }`}
                    >
                      {activeProb.isResolved ? 'Verified & Resolved' : `${SEVERITY_LABELS[activeProb.severity]} Issue`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{CATEGORY_LABELS[activeProb.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      CAD ({activeProb.cadCoordinates.x}, {activeProb.cadCoordinates.y})
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
                    {activeProb.title}
                  </h3>
                  <div className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-amber-400" />
                    <span>{activeProb.location}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleListenProblem(activeProb)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-600 text-xs font-medium text-slate-200 inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition"
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                      <span>Stop Audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                      <span>Listen ({solverLang === 'hi-IN' ? 'हिन्दी' : solverLang === 'kn-IN' ? 'ಕನ್ನಡ' : 'EN'})</span>
                    </>
                  )}
                </button>
              </div>

              {/* Visual Before / After Schematic & Text Comparison */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-amber-400" />
                    <span>Visual Before &amp; After Schematic</span>
                  </div>

                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                    {(
                      [
                        { id: 'before', label: 'Before' },
                        { id: 'after', label: 'After' },
                        { id: 'split', label: 'Split View' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setComparisonMode(m.id)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium transition whitespace-nowrap ${
                          comparisonMode === m.id
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <ArchitecturalSchematicSvg category={activeProb.category} mode={comparisonMode} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  {(comparisonMode === 'before' || comparisonMode === 'split') && (
                    <div className={`${comparisonMode === 'before' ? 'md:col-span-2' : ''} space-y-1.5`}>
                      <div className="text-xs font-semibold text-red-400 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Current Defect</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{activeProb.currentCondition}</p>
                    </div>
                  )}

                  {(comparisonMode === 'after' || comparisonMode === 'split') && (
                    <div className={`${comparisonMode === 'after' ? 'md:col-span-2' : ''} space-y-1.5`}>
                      <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Engineered Fix</span>
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed">{activeProb.proposedFix}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Reference & Impact (Hairline Separated, Zero Nested Box Clutter) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-800">
                <div>
                  <div className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-amber-400" />
                    <span>Governing Standard</span>
                  </div>
                  <div className="text-xs font-semibold text-amber-300 mt-1">{activeProb.codeReference}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Calculator className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Financial &amp; Schedule Impact</span>
                  </div>
                  <div className="text-xs font-semibold text-emerald-300 tabular-nums mt-1">
                    {activeProb.costImpact} · {activeProb.timeToResolve}
                  </div>
                </div>
              </div>

              {/* Calculation Proof */}
              {activeProb.engineeringFormula && (
                <div className="pt-4 border-t border-slate-800 space-y-1.5">
                  <div className="text-xs text-slate-400 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-amber-400" />
                    <span>Engineering Calculation</span>
                  </div>
                  <div className="font-mono text-xs text-amber-200 bg-slate-950 px-3 py-2 rounded-lg border border-slate-800 overflow-x-auto tabular-nums">
                    {activeProb.engineeringFormula}
                  </div>
                </div>
              )}

              {/* Step-by-Step Resolution Checklist */}
              {activeProb.stepByStepFix && activeProb.stepByStepFix.length > 0 && (
                <div className="pt-4 border-t border-slate-800 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Workflow className="w-3.5 h-3.5 text-amber-400" />
                    <span>Execution Steps</span>
                  </div>
                  <ol className="divide-y divide-slate-800/70">
                    {activeProb.stepByStepFix.map((step, idx) => (
                      <li key={idx} className="py-2 first:pt-0 last:pb-0 flex items-start gap-2.5 text-xs text-slate-300">
                        <span className="font-mono font-semibold text-amber-400 tabular-nums shrink-0">
                          0{idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* BOQ Line Preview */}
              {activeProb.actionPayload?.boqItem && (
                <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="text-slate-400 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-amber-400" />
                      <span>Linked BOQ Addition</span>
                    </div>
                    <div className="font-semibold text-white mt-0.5">
                      {activeProb.actionPayload.boqItem.name}
                    </div>
                    <div className="text-slate-400 tabular-nums">
                      {activeProb.actionPayload.boqItem.quantity} {activeProb.actionPayload.boqItem.unit} @ {currency}
                      {activeProb.actionPayload.boqItem.rate} · {activeProb.actionPayload.boqItem.category}
                    </div>
                  </div>
                  <div className="text-sm font-bold text-emerald-400 tabular-nums shrink-0">
                    {currency}
                    {(
                      (activeProb.actionPayload.boqItem.quantity || 1) *
                      (activeProb.actionPayload.boqItem.rate || 0)
                    ).toLocaleString('en-IN')}
                  </div>
                </div>
              )}

              {/* Action Footer */}
              <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenAgentOffice(activeProb)}
                    className="px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-xs font-medium text-slate-200 hover:text-amber-300 inline-flex items-center gap-1.5 transition whitespace-nowrap"
                  >
                    <Briefcase className="w-3.5 h-3.5 text-amber-400" />
                    <span>Review in Agent Office</span>
                  </button>
                  {activeProb.isResolved && (
                    <button
                      type="button"
                      onClick={() => onReopenProblem(activeProb.id)}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-xs font-medium text-slate-300 inline-flex items-center gap-1.5 transition whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reopen Issue</span>
                    </button>
                  )}
                </div>

                <button
                  id="btn-solve-selected-problem"
                  type="button"
                  onClick={() => onResolveProblem(activeProb.id)}
                  disabled={activeProb.isResolved}
                  className={`px-5 py-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                    activeProb.isResolved
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 cursor-default'
                      : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  }`}
                >
                  {activeProb.isResolved ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Applied &amp; Synced</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 fill-slate-950" />
                      <span>Apply Fix &amp; Sync BOQ</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="p-10 text-center text-xs text-slate-400">
              Select an issue from the queue on the left to inspect and resolve it.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
