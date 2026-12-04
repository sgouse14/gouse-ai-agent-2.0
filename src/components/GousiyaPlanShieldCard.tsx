import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../apiClient';

export interface GousiyaPlanContingencyStage {
  stageId: string;
  stageNumber: number;
  title: string;
  control: string;
  status: 'VERIFIED' | 'ARMED' | 'HOLD';
  detail: string;
}

export interface GousiyaPlanSealRecord {
  sealId: string;
  planId: string;
  planName: string;
  projectType: string;
  location: string;
  floorsCount: number;
  totalBuiltUpAreaSqFt: number;
  cadFileName: string;
  contingencyPercent: number;
  algorithm: string;
  planSha3Digest: string;
  planBlake2Digest: string;
  continuityChainHash: string;
  decision: 'VERIFIED' | 'HOLD';
  threatFlags: readonly string[];
  contingencyStages: readonly GousiyaPlanContingencyStage[];
  rollbackIsolation: {
    stagingOnly: true;
    originalsModified: false;
    productionPromotionAllowed: false;
    dualApprovalRequired: true;
  };
  sealedAt: string;
  elapsedMs: number;
}

export interface GousiyaPlanAuditResponse {
  auditId: string;
  planSeal: GousiyaPlanSealRecord;
  saqlainMetadataCheck: {
    decision: 'CLEAN' | 'BLOCKED';
    matchesCount: number;
  };
  gousiyaPostureStatus: string;
  totalDurationMs: number;
}

interface PlanLedgerResponse {
  sealedPlansCount: number;
  verifiedPlansCount: number;
  heldPlansCount: number;
  latestPlanSealHash: string | null;
  readinessStages: readonly GousiyaPlanContingencyStage[];
  recentSeals: readonly GousiyaPlanSealRecord[];
}

export interface GousiyaPlanShieldCardProps {
  mode?: 'workflow' | 'operations';
  planId?: string;
  planName?: string;
  projectType?: string;
  location?: string;
  floorsCount?: number;
  totalBuiltUpAreaSqFt?: number;
  milestoneCount?: number;
  cadFileName?: string;
  contingencyPercent?: number;
  planNotes?: string;
  onPlanSealed?: (seal: GousiyaPlanSealRecord) => void;
}

function shortHash(hex?: string | null, head = 12, tail = 8): string {
  if (!hex || hex.length <= head + tail + 3) return hex || '—';
  return `${hex.slice(0, head)}…${hex.slice(-tail)}`;
}

function stageStatusClass(status: string): string {
  if (status === 'VERIFIED') return 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300';
  if (status === 'ARMED') return 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300';
  return 'border-rose-500/35 bg-rose-500/10 text-rose-300';
}

export const GousiyaPlanShieldCard: React.FC<GousiyaPlanShieldCardProps> = ({
  mode = 'workflow',
  planId = 'plan-active-01',
  planName = 'Architectural Project Plan',
  projectType = 'Architecture & Engineering',
  location = 'Bangalore, India',
  floorsCount = 2,
  totalBuiltUpAreaSqFt = 2400,
  milestoneCount = 6,
  cadFileName = 'master_architectural_plan.dwg',
  contingencyPercent = 10,
  planNotes = '',
  onPlanSealed,
}) => {
  const [auditReport, setAuditReport] = useState<GousiyaPlanAuditResponse | null>(null);
  const [ledger, setLedger] = useState<PlanLedgerResponse | null>(null);
  const [storedDigest, setStoredDigest] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [opPlanName, setOpPlanName] = useState(planName);
  const [opAreaSqFt, setOpAreaSqFt] = useState(String(totalBuiltUpAreaSqFt || 3200));
  const [opFloors, setOpFloors] = useState(String(floorsCount || 2));

  const fetchLedger = async () => {
    try {
      const res = await apiFetch('/api/cyber/gousiya/plan-ledger');
      if (res.ok) {
        const data = (await res.json()) as PlanLedgerResponse;
        setLedger(data);
      }
    } catch {
      // ignore passive ledger refresh failure
    }
  };

  useEffect(() => {
    if (mode === 'operations') {
      void fetchLedger();
    }
  }, [mode]);

  const handleSealPlan = async (useVerification = false) => {
    setIsWorking(true);
    setErrorMsg(null);
    try {
      const targetName = mode === 'operations' ? opPlanName.trim() || planName : planName;
      const targetArea =
        mode === 'operations'
          ? Math.max(0, Number(opAreaSqFt) || 0)
          : Math.max(0, Number(totalBuiltUpAreaSqFt) || 0);
      const targetFloors =
        mode === 'operations'
          ? Math.max(1, Number(opFloors) || 1)
          : Math.max(1, Number(floorsCount) || 1);

      const endpoint =
        useVerification && storedDigest
          ? '/api/cyber/gousiya/plan-verify'
          : '/api/cyber/gousiya/plan-seal';

      const payload: Record<string, unknown> = {
        planId,
        planName: targetName,
        projectType,
        location,
        floorsCount: targetFloors,
        totalBuiltUpAreaSqFt: targetArea,
        milestoneCount,
        cadFileName,
        contingencyPercent,
        planNotes,
      };
      if (useVerification && storedDigest) {
        payload.expectedSha3Digest = storedDigest;
      }

      const response = await apiFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Gousiya plan cyber check failed.');
      }

      const typed = data as GousiyaPlanAuditResponse;
      setAuditReport(typed);
      if (!useVerification || typed.planSeal.decision === 'VERIFIED') {
        setStoredDigest(typed.planSeal.planSha3Digest);
      }
      onPlanSealed?.(typed.planSeal);
      if (mode === 'operations') {
        await fetchLedger();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to verify plan inside Gousiya Cyber Engine.');
    } finally {
      setIsWorking(false);
    }
  };

  const activeStages =
    auditReport?.planSeal.contingencyStages ?? ledger?.readinessStages ?? [];

  return (
    <div className="rounded-xl border border-emerald-500/30 bg-slate-950 p-4 space-y-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="text-xs font-semibold text-white">
              Gousiya Advanced Cyber · Plan Seal &amp; Contingency Shield
            </span>
            {auditReport && (
              <span
                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${stageStatusClass(
                  auditReport.planSeal.decision,
                )}`}
              >
                {auditReport.planSeal.decision}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
            <span className="truncate max-w-[260px] text-slate-200 font-medium">{planName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {Number(totalBuiltUpAreaSqFt || 0).toLocaleString()} sq.ft
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{floorsCount} floors</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{contingencyPercent}% reserve</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isWorking}
            onClick={() => void handleSealPlan(false)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50 whitespace-nowrap"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{isWorking ? 'Sealing…' : 'Seal & Verify Plan'}</span>
          </button>

          {storedDigest && (
            <button
              type="button"
              disabled={isWorking}
              onClick={() => void handleSealPlan(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isWorking ? 'animate-spin' : ''}`} />
              <span>Verify Integrity</span>
            </button>
          )}
        </div>
      </div>

      {mode === 'operations' && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
          <input
            type="text"
            value={opPlanName}
            onChange={(e) => setOpPlanName(e.target.value)}
            placeholder="Plan or blueprint title"
            aria-label="Plan title for Gousiya Cyber Seal"
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500/60 focus:outline-none"
          />
          <input
            type="number"
            min={0}
            value={opAreaSqFt}
            onChange={(e) => setOpAreaSqFt(e.target.value)}
            placeholder="Built-up sq.ft"
            aria-label="Built-up area in square feet"
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-100 tabular-nums focus:border-emerald-500/60 focus:outline-none"
          />
          <input
            type="number"
            min={1}
            max={120}
            value={opFloors}
            onChange={(e) => setOpFloors(e.target.value)}
            placeholder="Floors count"
            aria-label="Floor count"
            className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 font-mono text-xs text-slate-100 tabular-nums focus:border-emerald-500/60 focus:outline-none"
          />
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {auditReport && (
        <div className="space-y-2.5 text-xs">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
              <div className="font-mono text-[10px] uppercase text-slate-500">Audit Latency</div>
              <div className="mt-0.5 font-mono font-semibold text-emerald-300 tabular-nums">
                {auditReport.totalDurationMs.toFixed(3)} ms
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
              <div className="font-mono text-[10px] uppercase text-slate-500">Plan SHA3-512</div>
              <div
                className="mt-0.5 font-mono text-[11px] text-cyan-300 truncate"
                title={auditReport.planSeal.planSha3Digest}
              >
                {shortHash(auditReport.planSeal.planSha3Digest, 10, 6)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
              <div className="font-mono text-[10px] uppercase text-slate-500">Chain Link</div>
              <div
                className="mt-0.5 font-mono text-[11px] text-amber-300 truncate"
                title={auditReport.planSeal.continuityChainHash}
              >
                {shortHash(auditReport.planSeal.continuityChainHash, 10, 6)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
              <div className="font-mono text-[10px] uppercase text-slate-500">Dual Guard Status</div>
              <div className="mt-0.5 font-mono font-semibold text-white">
                {auditReport.saqlainMetadataCheck.decision} · {auditReport.gousiyaPostureStatus}
              </div>
            </div>
          </div>

          {auditReport.planSeal.threatFlags.length > 0 && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-950/25 px-3 py-2 text-[11px] font-mono text-amber-200">
              Plan Check Notices: {auditReport.planSeal.threatFlags.join(' · ')}
            </div>
          )}
        </div>
      )}

      {/* 5-Stage Gousiya Cyber Plan Defense Readiness */}
      {activeStages.length > 0 && (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-5">
          {activeStages.map((stage) => (
            <div
              key={stage.stageId}
              className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-1 text-[10px] font-mono">
                <span className="text-slate-400">0{stage.stageNumber}</span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-semibold ${stageStatusClass(
                    stage.status,
                  )}`}
                >
                  {stage.status}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-white leading-snug">{stage.title}</div>
              <div className="text-[10px] text-slate-400 leading-relaxed">{stage.control}</div>
            </div>
          ))}
        </div>
      )}

      {mode === 'operations' && ledger && ledger.recentSeals.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-800/80 pt-3">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
            <span>Recent Gousiya Sealed Plans ({ledger.sealedPlansCount})</span>
            <span className="tabular-nums">
              Verified: {ledger.verifiedPlansCount} · Held: {ledger.heldPlansCount}
            </span>
          </div>
          <div className="divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-slate-900/50">
            {ledger.recentSeals.slice(0, 4).map((seal) => (
              <div
                key={seal.sealId}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 shrink-0 ${
                      seal.decision === 'VERIFIED' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  />
                  <span className="font-medium text-white truncate max-w-[200px]">
                    {seal.planName}
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {seal.totalBuiltUpAreaSqFt.toLocaleString()} sq.ft · {seal.floorsCount}F
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[10px] text-slate-400 tabular-nums">
                  <span>{shortHash(seal.planSha3Digest, 8, 6)}</span>
                  <span className={seal.decision === 'VERIFIED' ? 'text-emerald-300' : 'text-rose-300'}>
                    {seal.decision}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 text-[10px] font-mono text-slate-500">
        <span className="inline-flex items-center gap-1 text-emerald-400">
          <Lock className="h-3 w-3" />
          Source Plan Read-Only (Originals Untouched)
        </span>
        <span>Staging-Only Recovery · Dual-Approval Quorum</span>
      </div>
    </div>
  );
};
