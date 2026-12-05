import React, { useState } from 'react';
import {
  Clock,
  Lock,
  Calendar,
  Bell,
  CheckCircle2,
  Compass,
  ClipboardList,
  Calculator,
  Wand2,
  Cpu,
  Workflow,
  Unlock,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import { Project } from '../types';

interface StudioUtilitiesLaunchViewProps {
  activeProject: Project;
  isOwnerUser: boolean;
  isSignedIn: boolean;
  selectedUtilityName?: string;
  onEnterPreLaunchUtilities?: () => void;
  onOpenSignIn?: () => void;
  onClose?: () => void;
}

const WAITLIST_UTILITIES_2029_KEY = 'gouse_studio_utilities_2029_waitlist_v1';

interface Utilities2029WaitlistEntry {
  id: string;
  name: string;
  contact: string;
  utilityFocus: string;
  createdAt: string;
}

export const StudioUtilitiesLaunchView: React.FC<StudioUtilitiesLaunchViewProps> = ({
  activeProject,
  isOwnerUser,
  isSignedIn,
  selectedUtilityName = 'Studio Utilities Suite',
  onEnterPreLaunchUtilities,
  onOpenSignIn,
  onClose,
}) => {
  const [entries, setEntries] = useState<Utilities2029WaitlistEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(WAITLIST_UTILITIES_2029_KEY);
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
  const [utilityFocus, setUtilityFocus] = useState('Feasibility & Carbon');
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const handleJoinWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanContact = contact.trim();
    if (!cleanName || !cleanContact) return;

    const newEntry: Utilities2029WaitlistEntry = {
      id: `su2029-${Date.now()}`,
      name: cleanName,
      contact: cleanContact,
      utilityFocus,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [newEntry, ...entries];
    setEntries(next);
    try {
      window.localStorage.setItem(WAITLIST_UTILITIES_2029_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setSubmittedNote(
      `Registered ${cleanName} for the Studio Utilities launch in 2029.`
    );
    setName('');
    setContact('');
  };

  return (
    <div id="studio-utilities-scheduled-launch-2029" className="space-y-6 text-slate-100">
      {/* Main Scheduled Launch 2029 Banner */}
      <div className="rounded-2xl bg-slate-900 border border-amber-500/35 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-semibold">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>COMING SOON · SCHEDULED LAUNCH 2029</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Studio Utilities Launch Opens in 2029</span>
          </div>
        </div>

        <div className="space-y-2.5 max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {selectedUtilityName} — <span className="text-amber-400">Scheduled Launch 2029</span>
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Advanced Studio Utilities (Site Feasibility &amp; Yield, RFIs &amp; Change Orders, Engineering &amp; Carbon Calculators, AI Render &amp; Site Translator, Smart Building SKA IoT, Natural Voice Chat, CAD Workflow Engine, and Site Camera Audit) for{' '}
            <span className="text-white font-medium">{activeProject.name}</span> are on{' '}
            <strong className="text-white">Scheduled Launch 2029</strong>. Realstate Media launches{' '}
            <strong className="text-emerald-400">1 Jan 2027</strong>, and Architecture &amp; Zero-Broker launch in{' '}
            <strong className="text-amber-300">2028</strong>.
          </p>
        </div>

        {/* 3-Tier Master Platform Rollout Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/35">
            <div className="text-[11px] font-mono text-slate-400 uppercase">Studio Utilities</div>
            <div className="text-base font-bold text-amber-400 mt-0.5 flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Scheduled Launch 2029</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Feasibility, RFIs, Carbon, Render, SKA IoT, Voice &amp; CAD
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[11px] font-mono text-slate-400 uppercase">Architecture &amp; Zero-Broker</div>
            <div className="text-base font-bold text-slate-200 mt-0.5 tabular-nums">Scheduled Launch 2028</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Projects, BOQ, Interior, Materials, Ads &amp; Zero-Broker
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/35">
            <div className="text-[11px] font-mono text-slate-400 uppercase">Realstate Media</div>
            <div className="text-base font-bold text-emerald-400 mt-0.5 tabular-nums">Launching 1 Jan 2027</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              First platform release on 1 Jan 2027
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {isOwnerUser && onEnterPreLaunchUtilities ? (
            <button
              id="btn-studio-utilities-owner-prelaunch"
              type="button"
              onClick={onEnterPreLaunchUtilities}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Owner Pre-Launch Utilities (Prepare for 2029)</span>
            </button>
          ) : (
            onOpenSignIn && (
              <button
                type="button"
                onClick={onOpenSignIn}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 text-amber-400" />
                <span>{isSignedIn ? 'Switch Account (Owner Pre-Launch)' : 'Owner Sign In (Gouse AI)'}</span>
              </button>
            )
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              <span>Close</span>
            </button>
          )}
        </div>
      </div>

      {/* Studio Utilities 2029 Roadmap Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Compass className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Site Feasibility &amp; Yield</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2029</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Automated FAR/FSI calculations, setback validation, and development yield modeling.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ClipboardList className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>RFIs &amp; Change Orders</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2029</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Structured field RFIs, variation orders, and snag-list closures synced to BOQ items.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Calculator className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Engineering &amp; Carbon</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2029</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Concrete mix ratios, steel tonnage estimators, and embodied carbon footprint calculators.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Wand2 className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Render, Translate &amp; Dossier</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2029</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Visualization render briefs, multilingual site memo translation, and COA fee dossiers.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Smart Building (SKA IoT)</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2029</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Autonomous lighting, HVAC, water, and EV charging orchestration controls.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Workflow className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Voice, CAD Engine &amp; Site Camera</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">2029</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Natural two-way voice chat, 4-stage CAD workflow engine, and AI site camera audits.
          </p>
        </div>
      </div>

      {/* Notify Me for 2029 Studio Utilities Launch */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Get Notified for the 2029 Studio Utilities Launch</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Leave your contact to receive early access when the Studio Utilities Suite launches in 2029.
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
            placeholder="Your Name / Studio"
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
            value={utilityFocus}
            onChange={(e) => setUtilityFocus(e.target.value)}
            className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400"
          >
            <option value="Feasibility & Carbon">Feasibility &amp; Carbon</option>
            <option value="RFIs & Site Camera">RFIs &amp; Site Camera</option>
            <option value="Render & SKA IoT">Render &amp; SKA IoT</option>
            <option value="Voice & CAD Engine">Voice &amp; CAD Engine</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition-colors whitespace-nowrap"
          >
            Notify Me (2029)
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Realstate Media launches 1 Jan 2027</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Architecture &amp; Zero-Broker: 2028 · Studio Utilities: 2029</span>
          </span>
        </div>
      </div>
    </div>
  );
};
