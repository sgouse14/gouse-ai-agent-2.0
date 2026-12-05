import React, { useEffect, useState } from 'react';
import {
  Activity,
  Cpu,
  Gauge,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Zap,
} from 'lucide-react';
import { apiFetch } from '../apiClient';
import {
  GousiyaPlanShieldCard,
  type GousiyaPlanContingencyStage,
} from './GousiyaPlanShieldCard';

export type QuantumProbePreset =
  | 'none'
  | 'sqli'
  | 'xss'
  | 'ssrf'
  | 'prompt_injection'
  | 'path_traversal'
  | 'pdf_exploit'
  | 'clean_sample';

export interface DualCyberQuantumSweepReport {
  sweepId: string;
  engineName: string;
  quantumSafeAlgorithm: string;
  totalDurationMs: number;
  checkedAt: string;
  overallPosture: 'NOMINAL' | 'ELEVATED' | 'HIGH' | 'LOCKDOWN';
  unifiedQuantumSealHash: string;
  saqlainTrack: {
    trackName: string;
    status: string;
    elapsedMs: number;
    quantumSealHash: string;
    compositeSha256: string;
    sealSequence: number;
    protectedSurfacesCount: number;
    wafMetrics: {
      totalInspectedRequests: number;
      totalBlockedRequests: number;
      totalQuarantinedFiles: number;
      totalDlpRedactions: number;
      activeQuarantinedIps: number;
    };
    subsystems: {
      empStatus: string;
      communicationStatus: string;
      secureBackupStatus: string;
      recoveryStatus: string;
    };
  };
  gouseTrack: {
    trackName: string;
    status: string;
    cycleStatus: string;
    elapsedMs: number;
    quantumSealHash: string;
    gousiyaContinuityHash: string;
    verifiedCycleAgents: number;
    allIdentitiesValid: boolean;
    activeHoldsCount: number;
    hardeningSummary: {
      registryStatus: string;
      grantStoreStatus: string;
      auditChainStatus: string;
      auditRecordCount: number;
    };
    planProtectionSummary?: {
      sealedPlansCount: number;
      verifiedPlansCount: number;
      heldPlansCount: number;
      latestPlanSealHash: string | null;
      readinessStages: readonly GousiyaPlanContingencyStage[];
    };
  };
  safetyInvariants: {
    originalsRemainUntouched: true;
    originalsModified: false;
    productionPromotionAllowed: false;
    allowDelete: false;
    allowOverwrite: false;
    retaliationPermitted: false;
    futureRoutesAutoProtected: true;
  };
  sandboxProbe: {
    executed: boolean;
    label: string;
    decision: 'CLEAN' | 'BLOCKED';
    elapsedMs: number;
    matches: Array<{
      code: string;
      agentName: string;
      severity: string;
      category: string;
      threatAction: string;
      detail: string;
    }>;
    gouseCycleIsolation: 'VERIFIED_HELD' | 'VERIFIED_CLEAR';
    probeSha3Digest: string;
  } | null;
  benchmark: {
    executed: boolean;
    iterations: number;
    totalElapsedMs: number;
    avgMicrosPerVector: number;
    vectorsPerSecond: number;
    threatsDeflected: number;
    cleanPassed: number;
  } | null;
}

interface QuantumCyberClarityResponse {
  query: string;
  verdictHeadline: string;
  directAnswer: string;
  signalMatrix: Array<{ domain: string; finding: string; status: string }>;
  immediateActions: Array<{ step: string; impact: string }>;
  blindSpots: string[];
  model: string;
  latencyMs: number;
  sweepSummary: {
    sweepId: string;
    overallPosture: string;
    totalDurationMs: number;
    unifiedQuantumSealHash: string;
  };
}

interface QuantumCyberEnginePanelProps {
  mode?: 'operations' | 'sentinel';
  activeProjectName?: string;
}

const PROBE_PRESET_LABELS: Array<{ id: Exclude<QuantumProbePreset, 'none'>; label: string }> = [
  { id: 'sqli', label: 'SQL Injection' },
  { id: 'xss', label: 'XSS Script' },
  { id: 'ssrf', label: 'Internal Network Target' },
  { id: 'prompt_injection', label: 'Prompt Override' },
  { id: 'path_traversal', label: 'Path Traversal' },
  { id: 'pdf_exploit', label: 'Active PDF JS' },
  { id: 'clean_sample', label: 'Clean Spec Sample' },
];

function encodeUtf8Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function shortDigest(hex?: string, head = 14, tail = 10): string {
  if (!hex || hex.length <= head + tail + 3) return hex || '—';
  return `${hex.slice(0, head)}…${hex.slice(-tail)}`;
}

function postureBadgeStyle(posture: string): string {
  switch (posture) {
    case 'NOMINAL':
    case 'GREEN':
    case 'ACTIVE':
    case 'READY':
      return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300';
    case 'ELEVATED':
    case 'HOLD':
    case 'EMERGENCY_HOLD':
      return 'border-amber-500/35 bg-amber-500/10 text-amber-300';
    default:
      return 'border-rose-500/35 bg-rose-500/10 text-rose-300';
  }
}

export const QuantumCyberEnginePanel: React.FC<QuantumCyberEnginePanelProps> = ({
  mode = 'operations',
  activeProjectName,
}) => {
  const [report, setReport] = useState<DualCyberQuantumSweepReport | null>(null);
  const [isSweeping, setIsSweeping] = useState(false);
  const [isBenchmarking, setIsBenchmarking] = useState(false);
  const [sweepError, setSweepError] = useState<string | null>(null);

  const [selectedPreset, setSelectedPreset] = useState<QuantumProbePreset>('none');
  const [customPayload, setCustomPayload] = useState('');

  const [clarityQuery, setClarityQuery] = useState('');
  const [isClarityLoading, setIsClarityLoading] = useState(false);
  const [clarityError, setClarityError] = useState<string | null>(null);
  const [clarityResult, setClarityResult] = useState<QuantumCyberClarityResponse | null>(null);

  const executeSweep = async (options: {
    probePreset?: QuantumProbePreset;
    customInput?: string;
    runStressBenchmark?: boolean;
  } = {}) => {
    const useBenchmark = options.runStressBenchmark === true;
    if (useBenchmark) {
      setIsBenchmarking(true);
    } else {
      setIsSweeping(true);
    }
    setSweepError(null);

    try {
      const presetToSend = options.probePreset ?? 'none';
      const customText = (options.customInput ?? '').trim();
      const sandboxProbeHex = customText ? encodeUtf8Hex(customText.slice(0, 1024)) : undefined;

      const response = await apiFetch('/api/cyber/quantum-sweep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          probePreset: sandboxProbeHex ? 'none' : presetToSend,
          sandboxProbeHex,
          runStressBenchmark: useBenchmark,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Quantum cyber sweep failed.');
      }
      setReport(data as DualCyberQuantumSweepReport);
    } catch (err: any) {
      setSweepError(err?.message || 'Unable to execute Dual-Cyber Quantum Sweep.');
    } finally {
      setIsSweeping(false);
      setIsBenchmarking(false);
    }
  };

  useEffect(() => {
    void executeSweep({ probePreset: 'none', runStressBenchmark: false });
  }, []);

  const handleRunCustomProbe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customPayload.trim()) return;
    setSelectedPreset('none');
    void executeSweep({ probePreset: 'none', customInput: customPayload.trim() });
  };

  const handleRunClarity = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = clarityQuery.trim();
    if (!cleaned || isClarityLoading) return;
    setIsClarityLoading(true);
    setClarityError(null);

    try {
      const response = await apiFetch('/api/cyber/quantum-clarity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: cleaned,
          probePreset: selectedPreset,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Quantum Cyber Clarity AI unavailable.');
      }
      setClarityResult(data as QuantumCyberClarityResponse);
    } catch (err: any) {
      setClarityError(err?.message || 'Unable to generate Quantum Cyber Clarity analysis.');
    } finally {
      setIsClarityLoading(false);
    }
  };

  const scopeLabel = activeProjectName?.trim() || 'Alvi Group Unified Studio';

  return (
    <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
      {/* Header & Action Controls */}
      <div className="flex flex-col gap-4 border-b border-slate-800 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
              <Zap className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                {mode === 'sentinel'
                  ? 'Dual-Cyber Autonomous Sentinel · SHA3-512 + BLAKE2b512'
                  : 'Super-Fast Dual-Cyber Quantum Engine'}
              </div>
              <h3 className="text-lg font-semibold text-white tracking-tight">
                Alvi Group &amp; Saqlain Quantum Defense Matrix
              </h3>
            </div>
            {report && (
              <span
                className={`rounded border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${postureBadgeStyle(
                  report.overallPosture,
                )}`}
              >
                {report.overallPosture}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400">
            Concurrent sub-millisecond verification across{' '}
            <span className="text-slate-200 font-medium">Track A (Saqlain Sentinel)</span> &amp;{' '}
            <span className="text-slate-200 font-medium">Track B (Gouse &amp; Gousiya Engine)</span> ·
            Scope: <span className="text-slate-200">{scopeLabel}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => executeSweep({ probePreset: selectedPreset, customInput: customPayload })}
            disabled={isSweeping || isBenchmarking}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSweeping ? 'animate-spin' : ''}`} />
            <span>{isSweeping ? 'Sweeping…' : 'Run Quantum Sweep'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              executeSweep({
                probePreset: selectedPreset,
                customInput: customPayload,
                runStressBenchmark: true,
              })
            }
            disabled={isSweeping || isBenchmarking}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25 disabled:opacity-50"
          >
            <Gauge className={`h-3.5 w-3.5 ${isBenchmarking ? 'animate-spin' : ''}`} />
            <span>{isBenchmarking ? 'Running 250 Vectors…' : '250-Vector Benchmark'}</span>
          </button>
        </div>
      </div>

      {sweepError && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-200">
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{sweepError}</span>
        </div>
      )}

      {/* Top KPI Strip */}
      {report && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Dual-Track Latency
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-cyan-300 tabular-nums">
              {report.totalDurationMs.toFixed(3)} ms
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">Parallel Promise Execution</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Protected Surfaces
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-white tabular-nums">
              {report.saqlainTrack.protectedSurfacesCount} / Auto
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">Future routes auto-covered</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Gouse Cycle Agents
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-emerald-300 tabular-nums">
              {report.gouseTrack.verifiedCycleAgents} / 5 Verified
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">
              Audit Chain: {report.gouseTrack.hardeningSummary.auditChainStatus}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Unified Quantum Seal
            </div>
            <div className="mt-1 font-mono text-xs font-medium text-amber-300 truncate" title={report.unifiedQuantumSealHash}>
              {shortDigest(report.unifiedQuantumSealHash, 12, 8)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">SHA3-512 + BLAKE2b512</div>
          </div>
        </div>
      )}

      {/* Dual Track Breakdown */}
      {report && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Track A: Saqlain Cyber Track */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-cyan-400 shrink-0" />
                <span className="text-sm font-semibold text-white">{report.saqlainTrack.trackName}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-cyan-300 tabular-nums">
                  {report.saqlainTrack.elapsedMs.toFixed(3)} ms
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${postureBadgeStyle(
                    report.saqlainTrack.status,
                  )}`}
                >
                  {report.saqlainTrack.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500">EMP &amp; Surge Grid</div>
                <div className="mt-0.5 font-mono font-medium text-slate-200">
                  {report.saqlainTrack.subsystems.empStatus}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500">Internal Comms</div>
                <div className="mt-0.5 font-mono font-medium text-slate-200">
                  {report.saqlainTrack.subsystems.communicationStatus}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500">Secure Backup Vault</div>
                <div className="mt-0.5 font-mono font-medium text-slate-200">
                  {report.saqlainTrack.subsystems.secureBackupStatus}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500">Recovery Agent</div>
                <div className="mt-0.5 font-mono font-medium text-slate-200">
                  {report.saqlainTrack.subsystems.recoveryStatus}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-slate-400">
              <span className="tabular-nums">
                Inspected: {report.saqlainTrack.wafMetrics.totalInspectedRequests} · Blocked:{' '}
                {report.saqlainTrack.wafMetrics.totalBlockedRequests} · DLP:{' '}
                {report.saqlainTrack.wafMetrics.totalDlpRedactions}
              </span>
              <span className="text-cyan-400/90" title={report.saqlainTrack.quantumSealHash}>
                Seal: {shortDigest(report.saqlainTrack.quantumSealHash, 10, 6)}
              </span>
            </div>
          </div>

          {/* Track B: Gouse & Gousiya Cyber Track */}
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-emerald-400 shrink-0" />
                <span className="text-sm font-semibold text-white">{report.gouseTrack.trackName}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-emerald-300 tabular-nums">
                  {report.gouseTrack.elapsedMs.toFixed(3)} ms
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${postureBadgeStyle(
                    report.gouseTrack.status,
                  )}`}
                >
                  {report.gouseTrack.status}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500">Gouse Cycle Sweep</div>
                <div className="mt-0.5 font-mono font-medium text-emerald-300">
                  {report.gouseTrack.cycleStatus}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500">Approval Registry</div>
                <div className="mt-0.5 font-mono font-medium text-slate-200">
                  {report.gouseTrack.hardeningSummary.registryStatus}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500">Single-Use Grant Store</div>
                <div className="mt-0.5 font-mono font-medium text-slate-200">
                  {report.gouseTrack.hardeningSummary.grantStoreStatus}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2.5">
                <div className="text-[10px] font-mono uppercase text-slate-500">Active Recovery Holds</div>
                <div className="mt-0.5 font-mono font-medium text-slate-200 tabular-nums">
                  {report.gouseTrack.activeHoldsCount} holds
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-slate-400">
              <span className="tabular-nums">
                Audit Records: {report.gouseTrack.hardeningSummary.auditRecordCount} · Plans Sealed:{' '}
                {report.gouseTrack.planProtectionSummary?.sealedPlansCount ?? 0} · Identities:{' '}
                {report.gouseTrack.allIdentitiesValid ? 'VALID' : 'FLAGGED'}
              </span>
              <span className="text-emerald-400/90" title={report.gouseTrack.quantumSealHash}>
                Seal: {shortDigest(report.gouseTrack.quantumSealHash, 10, 6)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Gousiya Advanced Cyber Plan Shield & 5-Stage Contingency Matrix */}
      <GousiyaPlanShieldCard
        mode="operations"
        planId="workspace-master-plan"
        planName={scopeLabel}
      />

      {/* 250-Vector Benchmark Readout */}
      {report?.benchmark && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Activity className="h-4 w-4" />
              <span>250-Vector Dual-Track Stress Benchmark Results</span>
            </div>
            <span className="font-mono text-xs text-amber-200 tabular-nums">
              {report.benchmark.totalElapsedMs.toFixed(3)} ms total ·{' '}
              {report.benchmark.vectorsPerSecond.toLocaleString()} vectors/sec
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div>
              <div className="font-mono text-[10px] uppercase text-slate-400">Avg Latency / Vector</div>
              <div className="font-mono text-sm font-semibold text-white tabular-nums">
                {report.benchmark.avgMicrosPerVector} µs
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase text-slate-400">Threats Deflected</div>
              <div className="font-mono text-sm font-semibold text-emerald-300 tabular-nums">
                {report.benchmark.threatsDeflected}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase text-slate-400">Clean Requests Passed</div>
              <div className="font-mono text-sm font-semibold text-cyan-300 tabular-nums">
                {report.benchmark.cleanPassed}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase text-slate-400">Throughput</div>
              <div className="font-mono text-sm font-semibold text-amber-300 tabular-nums">
                {report.benchmark.vectorsPerSecond.toLocaleString()} req/s
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sandboxed Payload Probe Console */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Terminal className="h-4 w-4 text-cyan-400" />
            <span>Sandboxed Threat Probe Inspector (Zero IP Lockout Risk)</span>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            Tests payloads against isolated dual-engine core
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PROBE_PRESET_LABELS.map((preset) => {
            const active = selectedPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isSweeping}
                onClick={() => {
                  setSelectedPreset(preset.id);
                  setCustomPayload('');
                  void executeSweep({ probePreset: preset.id });
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleRunCustomProbe} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={customPayload}
            onChange={(e) => setCustomPayload(e.target.value)}
            placeholder="Test any sample payload, URL, or spec text inside isolated sandbox…"
            className="flex-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!customPayload.trim() || isSweeping}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-40"
          >
            <Cpu className="h-3.5 w-3.5" />
            <span>Inspect in Sandbox</span>
          </button>
        </form>

        {report?.sandboxProbe && (
          <div
            className={`rounded-lg border p-3 text-xs space-y-2 ${
              report.sandboxProbe.decision === 'BLOCKED'
                ? 'border-emerald-500/35 bg-emerald-950/20'
                : 'border-cyan-500/30 bg-cyan-950/15'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-white">
                {report.sandboxProbe.label} ·{' '}
                <span
                  className={
                    report.sandboxProbe.decision === 'BLOCKED' ? 'text-emerald-300' : 'text-cyan-300'
                  }
                >
                  {report.sandboxProbe.decision === 'BLOCKED'
                    ? 'DEFLECTED & ISOLATED'
                    : 'VERIFIED CLEAN'}
                </span>
              </div>
              <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                {report.sandboxProbe.elapsedMs.toFixed(3)} ms · Gouse Isolation:{' '}
                {report.sandboxProbe.gouseCycleIsolation}
              </div>
            </div>
            {report.sandboxProbe.matches.length > 0 && (
              <div className="space-y-1">
                {report.sandboxProbe.matches.map((m, idx) => (
                  <div
                    key={`${m.code}-${idx}`}
                    className="rounded border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 font-mono text-[11px] text-slate-300"
                  >
                    <span className="text-amber-300 font-semibold">{m.code}</span> · {m.agentName} (
                    {m.severity.toUpperCase()}) — {m.detail}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Quantum Cyber Clarity AI (Gemini 4 Hydrogen) */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-white">
            <Search className="h-4 w-4 text-amber-400" />
            <span>Quantum Cyber Clarity Advisor (Gemini 4 Hydrogen)</span>
          </div>
          <span className="font-mono text-[10px] text-slate-500">Live Telemetry Grounded</span>
        </div>

        <form onSubmit={handleRunClarity} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={clarityQuery}
            onChange={(e) => setClarityQuery(e.target.value)}
            placeholder="Ask for instant cyber clarity (e.g., Audit backup isolation, API protection & grant readiness)…"
            className="flex-1 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-500/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!clarityQuery.trim() || isClarityLoading}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 disabled:opacity-40"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>{isClarityLoading ? 'Analyzing…' : 'Analyze Posture'}</span>
          </button>
        </form>

        {clarityError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">
            {clarityError}
          </div>
        )}

        {clarityResult && (
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3.5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold text-amber-300">{clarityResult.verdictHeadline}</div>
              <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                {clarityResult.model} · {clarityResult.latencyMs} ms
              </div>
            </div>
            <p className="leading-relaxed text-slate-300">{clarityResult.directAnswer}</p>
            {clarityResult.signalMatrix.length > 0 && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {clarityResult.signalMatrix.map((sig, idx) => (
                  <div key={idx} className="rounded border border-slate-800 bg-slate-950 p-2.5">
                    <div className="flex items-center justify-between font-mono text-[10px] text-cyan-300">
                      <span>{sig.domain}</span>
                      <span>{sig.status}</span>
                    </div>
                    <div className="mt-1 text-slate-300">{sig.finding}</div>
                  </div>
                ))}
              </div>
            )}
            {clarityResult.immediateActions.length > 0 && (
              <div className="space-y-1">
                <div className="font-mono text-[10px] uppercase text-emerald-400">Immediate Actions</div>
                {clarityResult.immediateActions.map((act, idx) => (
                  <div key={idx} className="text-slate-300">
                    • <span className="font-medium text-white">{act.step}</span> — {act.impact}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Verified Safety Invariants Footer */}
      {report && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-slate-800/80 pt-3 text-[11px] font-mono text-slate-400">
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <Lock className="h-3 w-3" />
            Originals Read-Only ({String(!report.safetyInvariants.originalsModified)})
          </span>
          <span>Auto-Delete: {String(report.safetyInvariants.allowDelete)}</span>
          <span>Auto-Overwrite: {String(report.safetyInvariants.allowOverwrite)}</span>
          <span>Retaliation: {String(report.safetyInvariants.retaliationPermitted)}</span>
          <span>Future Routes Shielded: {String(report.safetyInvariants.futureRoutesAutoProtected)}</span>
        </div>
      )}
    </div>
  );
};
