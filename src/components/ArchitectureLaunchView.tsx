import React, { useState } from 'react';
import {
  Clock,
  Lock,
  Calendar,
  Bell,
  CheckCircle2,
  Building2,
  Calculator,
  Sofa,
  Layers,
  Sparkles,
  Store,
  Unlock,
  ArrowRight,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import { Project } from '../types';

interface ArchitectureLaunchViewProps {
  activeProject: Project;
  isOwnerUser: boolean;
  isSignedIn: boolean;
  sectionTitle?: string;
  onEnterPreLaunchStudio: () => void;
  onOpenSignIn: () => void;
  onOpenRealstateMedia: () => void;
  onOpenZeroBroker: () => void;
}

const WAITLIST_ARCH_2028_KEY = 'gouse_architecture_2028_waitlist_v1';

interface Arch2028WaitlistEntry {
  id: string;
  name: string;
  contact: string;
  discipline: string;
  createdAt: string;
}

export const ArchitectureLaunchView: React.FC<ArchitectureLaunchViewProps> = ({
  activeProject,
  isOwnerUser,
  isSignedIn,
  sectionTitle = 'Architecture & Construction Studio',
  onEnterPreLaunchStudio,
  onOpenSignIn,
  onOpenRealstateMedia,
  onOpenZeroBroker,
}) => {
  const [entries, setEntries] = useState<Arch2028WaitlistEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(WAITLIST_ARCH_2028_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [discipline, setDiscipline] = useState('Architect / Studio');
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const handleJoinWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanContact = contact.trim();
    if (!cleanName || !cleanContact) return;

    const newEntry: Arch2028WaitlistEntry = {
      id: `arch2028-${Date.now()}`,
      name: cleanName,
      contact: cleanContact,
      discipline,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [newEntry, ...entries];
    setEntries(next);
    try {
      window.localStorage.setItem(WAITLIST_ARCH_2028_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setSubmittedNote(
      `Registered ${cleanName} for the Gouse AI Architecture Scheduled Launch in 2028.`
    );
    setName('');
    setContact('');
  };

  return (
    <div id="architecture-scheduled-launch-2028" className="max-w-5xl mx-auto px-4 lg:px-8 py-8 sm:py-10 space-y-6 text-slate-100">
      {/* Hero Scheduled Launch 2028 Banner */}
      <div className="rounded-2xl bg-slate-900 border border-amber-500/35 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-semibold">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>COMING SOON · SCHEDULED LAUNCH 2028</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Public Architecture Launch Opens in 2028</span>
          </div>
        </div>

        <div className="space-y-2.5 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {sectionTitle} — <span className="text-amber-400">Scheduled Launch 2028</span>
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Gouse AI&apos;s full Architecture &amp; Construction Engineering platform (Projects &amp; Site Audits, CAD-to-BOQ Estimation, Interior Fit-Out, Materials Mandi, Marketplace, and Super Agent) for{' '}
            <span className="text-white font-medium">{activeProject.name}</span> is on{' '}
            <strong className="text-white">Scheduled Launch 2028</strong> alongside Zero-Broker &amp; Paid Ads.{' '}
            <strong className="text-emerald-400">Realstate Media</strong> will launch first on{' '}
            <strong className="text-white">1 Jan 2027</strong>.
          </p>
        </div>

        {/* 3-Card Master Launch Timeline */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/30">
            <div className="text-[11px] font-mono text-slate-400 uppercase">Architecture &amp; Costing</div>
            <div className="text-base font-bold text-amber-400 mt-0.5 flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Scheduled Launch 2028</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Projects, BOQ, Interior, Materials &amp; AI Tools
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/35 flex flex-col justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase">Realstate Media</div>
              <div className="text-base font-bold text-emerald-400 mt-0.5 flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-4 h-4 shrink-0" />
                <span>Launching 1 Jan 2027</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                First platform release (1 Jan 2027)
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenRealstateMedia}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 hover:text-emerald-200 transition-colors"
            >
              <span>View Realstate Media Schedule</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase">Zero-Broker &amp; Paid Ads</div>
              <div className="text-base font-bold text-amber-300 mt-0.5 flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-4 h-4 shrink-0" />
                <span>Scheduled Launch 2028</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                0% commission portal &amp; sponsored ads
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenZeroBroker}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200 transition-colors"
            >
              <span>View Zero-Broker Schedule</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {isOwnerUser ? (
            <button
              id="btn-architecture-owner-prelaunch"
              type="button"
              onClick={onEnterPreLaunchStudio}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Owner Pre-Launch Workspace (Prepare for 2028)</span>
            </button>
          ) : (
            <button
              id="btn-architecture-owner-signin"
              type="button"
              onClick={onOpenSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 text-amber-400" />
              <span>{isSignedIn ? 'Switch Account (Owner Pre-Launch)' : 'Owner Sign In (Gouse AI)'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Architecture 2028 Roadmap Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Building2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Projects &amp; Site Audit Timeline</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2028</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            CAD drawing management, Site Camera field inspections, RFI tracking, and milestone accountability.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Calculator className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Dynamic BOQ &amp; Estimation</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2028</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Automated floor-by-floor quantity takeoffs, IS 1200 rate locks, contingency modeling, and Excel/PDF tender exports.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Sofa className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Interior &amp; Materials Mandi</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2028</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Bespoke room-wise fit-out budgets paired with live steel, cement, marble, and timber market benchmarks.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Store className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Verified Vendor Marketplace</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2028</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Guided RFQ tenders across vetted architects, EPC builders, and regional material suppliers.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Gouse AI Super Agent &amp; SKA IoT</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2028</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Autonomous IS 456 compliance audits, voice control, multilingual translation, and smart building controls.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-emerald-500/35 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Layers className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Realstate Media (First Release)</span>
            </div>
            <span className="text-[11px] font-mono text-emerald-400 tabular-nums">1 Jan 2027</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Architectural showcase feed, Google Map partner directory, and 360° tours launch first on 1 Jan 2027.
          </p>
        </div>
      </div>

      {/* Notify Me Form for 2028 Architecture Launch */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Get Notified for the 2028 Architecture Launch</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Register for early studio onboarding when Architecture &amp; Construction Engineering launches in 2028.
            </p>
          </div>
          {entries.length > 0 && (
            <span className="text-xs font-mono text-emerald-400 tabular-nums">
              {entries.length} registered on this device
            </span>
          )}
        </div>

        {submittedNote && (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{submittedNote}</span>
          </div>
        )}

        <form onSubmit={handleJoinWaitlist} className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your Name / Firm"
            className="sm:col-span-4 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
          />
          <input
            type="text"
            required
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="Email or WhatsApp (+91...)"
            className="sm:col-span-4 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
          />
          <select
            value={discipline}
            onChange={(e) => setDiscipline(e.target.value)}
            className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400"
          >
            <option value="Architect / Studio">Architect / Studio</option>
            <option value="Builder / EPC">Builder / EPC</option>
            <option value="Quantity Surveyor">Quantity Surveyor</option>
            <option value="Homeowner / Client">Homeowner / Client</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition-colors whitespace-nowrap"
          >
            Notify Me (2028)
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Realstate Media launches 1 Jan 2027</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Architecture, Zero-Broker &amp; Ads: 2028 · Studio Utilities: 2029</span>
          </span>
        </div>
      </div>
    </div>
  );
};
