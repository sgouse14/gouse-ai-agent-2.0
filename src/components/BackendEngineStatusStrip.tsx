import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Server, ShieldCheck, Search, AlertTriangle } from 'lucide-react';
import { firebaseAuth, isFirebaseConfigured } from '../firebase';

export interface BackendEnginesStatusData {
  checkedAt: string;
  executionMode: 'autonomous-backend-only';
  runtime: {
    platform: 'nodejs';
    uptimeSeconds: number;
    backgroundSentinelActive: boolean;
  };
  clarityEngine: {
    name: string;
    role: string;
    endpoint: string;
    model: string;
    webGroundingSupported: boolean;
    geminiConfigured: boolean;
    status: 'READY' | 'NEEDS_SERVER_KEY';
  };
  cyberQuantumEngine: {
    name: string;
    role: string;
    endpoints: readonly string[];
    algorithm: string;
    saqlainMode: string;
    monitoringStatus: string;
    activeSecurityTeamCount: number;
    inspectedRequests: number;
    blockedRequests: number;
    quarantinedFiles: number;
    dlpRedactions: number;
    gousiyaPostureStatus: string;
    sealedPlansCount: number;
    verifiedPlansCount: number;
    heldPlansCount: number;
    safetyInvariants: {
      originalsRemainUntouched: boolean;
      productionPromotionAllowed: boolean;
      futureRoutesAutoProtected: boolean;
    };
  };
}

interface BackendEngineStatusStripProps {
  focusEngine: 'clarity' | 'quantum';
}

function formatUptime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0s';
  if (totalSeconds < 60) return `${totalSeconds}s`;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins < 60) return `${mins}m ${secs}s`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

export const BackendEngineStatusStrip: React.FC<BackendEngineStatusStripProps> = ({
  focusEngine,
}) => {
  const [statusData, setStatusData] = useState<BackendEnginesStatusData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setIsLoading(true);
    setErrorText(null);
    try {
      const headers = new Headers();
      if (isFirebaseConfigured && firebaseAuth?.currentUser) {
        const token = await firebaseAuth.currentUser.getIdToken();
        headers.set('Authorization', 'Bearer ' + token);
      }

      const res = await fetch('/api/backend/engines-status', {
        method: 'GET',
        headers,
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload?.error || `Backend status returned ${res.status}`);
      }
      setStatusData(payload as BackendEnginesStatusData);
    } catch (err: any) {
      setErrorText(err?.message || 'Unable to reach backend engine status endpoint.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  return (
    <section
      id={`backend-engine-status-${focusEngine}`}
      className="rounded-xl border border-slate-800 bg-slate-900/95 p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
          <Server className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="font-semibold text-white">BACKEND ENGINE RUNTIME</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-cyan-300">
            {statusData ? statusData.executionMode : 'connecting'}
          </span>
          {statusData && (
            <>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
              <span className="text-slate-400 hidden sm:inline tabular-nums">
                Node uptime {formatUptime(statusData.runtime.uptimeSeconds)}
              </span>
              <span className="text-slate-600 hidden md:inline" aria-hidden="true">·</span>
              <span className="text-slate-400 hidden md:inline">
                Sentinel {statusData.runtime.backgroundSentinelActive ? 'Active' : 'Standby'}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => void loadStatus()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-500 disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Checking...' : 'Refresh Backend Status'}</span>
        </button>
      </div>

      {errorText ? (
        <div className="rounded-lg border border-rose-500/35 bg-rose-950/30 px-3 py-2 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
          <span>{errorText}</span>
        </div>
      ) : statusData ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Clarity Search Backend Card */}
          <div
            className={`rounded-lg border p-3 space-y-1.5 ${
              focusEngine === 'clarity'
                ? 'border-amber-500/40 bg-slate-950'
                : 'border-slate-800 bg-slate-950/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Search className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{statusData.clarityEngine.name}</span>
              </div>
              <span
                className={`font-mono text-[11px] font-semibold ${
                  statusData.clarityEngine.status === 'READY'
                    ? 'text-emerald-400'
                    : 'text-amber-300'
                }`}
              >
                {statusData.clarityEngine.status === 'READY' ? 'SERVER READY' : 'SERVER KEY MISSING'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">{statusData.clarityEngine.role}</div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 font-mono text-[11px] text-slate-300 tabular-nums">
              <span className="text-cyan-300">POST {statusData.clarityEngine.endpoint}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>{statusData.clarityEngine.model}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>Web Grounding Enabled</span>
            </div>
          </div>

          {/* Dual-Cyber Quantum Backend Card */}
          <div
            className={`rounded-lg border p-3 space-y-1.5 ${
              focusEngine === 'quantum'
                ? 'border-cyan-500/40 bg-slate-950'
                : 'border-slate-800 bg-slate-950/70'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>Dual-Cyber Quantum Engine</span>
              </div>
              <span className="font-mono text-[11px] font-semibold text-emerald-400">
                {statusData.cyberQuantumEngine.monitoringStatus} · {statusData.cyberQuantumEngine.gousiyaPostureStatus}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">{statusData.cyberQuantumEngine.role}</div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 font-mono text-[11px] text-slate-300 tabular-nums">
              <span className="text-cyan-300">POST /api/cyber/quantum-sweep</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>Inspected {statusData.cyberQuantumEngine.inspectedRequests}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>Blocked {statusData.cyberQuantumEngine.blockedRequests}</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span>Sealed Plans {statusData.cyberQuantumEngine.sealedPlansCount}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3" aria-busy="true">
          <div className="h-20 rounded-lg border border-slate-800 bg-slate-950/60" />
          <div className="h-20 rounded-lg border border-slate-800 bg-slate-950/60" />
        </div>
      )}
    </section>
  );
};
