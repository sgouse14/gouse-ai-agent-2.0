import React, { useMemo, useState } from 'react';
import {
  Clock,
  Lock,
  Calendar,
  Bell,
  CheckCircle2,
  Image as ImageIcon,
  Map as MapIcon,
  Compass,
  Sparkles,
  ArrowLeft,
  Unlock,
  ShieldCheck,
} from 'lucide-react';
import { Project } from '../types';

interface RealstateMediaLaunchViewProps {
  activeProject: Project;
  isOwnerUser: boolean;
  onEnterPreLaunchPreview?: () => void;
  onReturnToWorkspace?: () => void;
}

const WAITLIST_JAN_2027_KEY = 'realstate_media_jan_2027_waitlist_v1';

interface Launch2027WaitlistEntry {
  id: string;
  name: string;
  contact: string;
  role: string;
  createdAt: string;
}

export const RealstateMediaLaunchView: React.FC<RealstateMediaLaunchViewProps> = ({
  activeProject,
  isOwnerUser,
  onEnterPreLaunchPreview,
  onReturnToWorkspace,
}) => {
  const [entries, setEntries] = useState<Launch2027WaitlistEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(WAITLIST_JAN_2027_KEY);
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
  const [role, setRole] = useState('Architect / Builder');
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const daysUntilLaunch = useMemo(() => {
    const targetMs = new Date('2027-01-01T00:00:00').getTime();
    const nowMs = Date.now();
    return Math.max(0, Math.ceil((targetMs - nowMs) / (1000 * 60 * 60 * 24)));
  }, []);

  const handleJoinWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanContact = contact.trim();
    if (!cleanName || !cleanContact) return;

    const newEntry: Launch2027WaitlistEntry = {
      id: `rm2027-${Date.now()}`,
      name: cleanName,
      contact: cleanContact,
      role,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [newEntry, ...entries];
    setEntries(next);
    try {
      window.localStorage.setItem(WAITLIST_JAN_2027_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setSubmittedNote(
      `Registered ${cleanName} for the Realstate Media launch on 1 Jan 2027.`
    );
    setName('');
    setContact('');
  };

  return (
    <div id="realstate-media-launch-jan-2027" className="space-y-6 text-slate-100">
      {/* Main Scheduled Launch Banner */}
      <div className="rounded-2xl bg-slate-900 border border-amber-500/35 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-semibold">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>COMING SOON · LAUNCHING 1 JAN 2027</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Public Launch Opens 1 Jan 2027</span>
          </div>
        </div>

        <div className="space-y-2.5 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Realstate Media — <span className="text-amber-400">Launching 1 Jan 2027</span>
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Realstate Media — our dedicated showcase feed, architectural reels, Google Map partner directory, 360° tours, and PDF lookbooks for{' '}
            <span className="text-white font-medium">{activeProject.name}</span> — will officially launch on{' '}
            <strong className="text-white">1 Jan 2027</strong>. Paid Ads &amp; Zero-Broker Property remain on{' '}
            <strong className="text-amber-300">Scheduled Launch 2028</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[11px] font-mono text-slate-400 uppercase">Scheduled Launch</div>
            <div className="text-base font-bold text-amber-400 mt-0.5 flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-4 h-4 shrink-0" />
              <span>1 Jan 2027</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {daysUntilLaunch > 0
                ? `${daysUntilLaunch} days to official launch`
                : 'Target launch window reached'}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[11px] font-mono text-slate-400 uppercase">Paid Ads &amp; Zero-Broker</div>
            <div className="text-base font-bold text-slate-200 mt-0.5 tabular-nums">Scheduled Launch 2028</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Paid Ads, PG &amp; Zero-Broker open in 2028
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="text-[11px] font-mono text-slate-400 uppercase">Architecture &amp; Costing</div>
            <div className="text-base font-bold text-amber-300 mt-0.5 tabular-nums">Scheduled Launch 2028</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Architecture, BOQ, Interior &amp; Materials: 2028 · Marketplace: Jan 2029
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {isOwnerUser && onEnterPreLaunchPreview && (
            <button
              id="btn-realstate-owner-prelaunch-preview"
              type="button"
              onClick={onEnterPreLaunchPreview}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Owner Pre-Launch Studio (Prepare for 1 Jan 2027)</span>
            </button>
          )}

          {onReturnToWorkspace && (
            <button
              type="button"
              onClick={onReturnToWorkspace}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Studio Workspace</span>
            </button>
          )}
        </div>
      </div>

      {/* Launch Roadmap Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ImageIcon className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Architectural &amp; Property Feed</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">1 Jan 2027</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Multi-role showcase stream for architects, builders, interior designers, material suppliers, and homeowners opening 1 Jan 2027.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <MapIcon className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Verified Partners &amp; Google Map</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">1 Jan 2027</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Geo-indexed South India studio showcase pins, direct WhatsApp verification, and side-by-side vendor comparison matrix.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>360° Tours &amp; PDF Lookbooks</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">1 Jan 2027</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Interactive panoramic walkthroughs and downloadable investor dossiers synchronized directly from your live project BOQ.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Paid Ads &amp; Zero-Broker Sync</span>
            </div>
            <span className="text-[11px] font-mono text-slate-300 tabular-nums">Scheduled 2028</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Sponsored ad boosts, automated campaign syndication, and Zero-Broker 0% commission listings remain scheduled for 2028.
          </p>
        </div>
      </div>

      {/* Notify Me for 1 Jan 2027 Form */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Get Notified for the 1 Jan 2027 Realstate Media Launch</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Leave your contact details to receive day-one access when Realstate Media goes live on 1 Jan 2027.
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
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400"
          >
            <option value="Architect / Builder">Architect / Builder</option>
            <option value="Property Seller">Property Seller</option>
            <option value="Material Supplier">Material Supplier</option>
            <option value="Home Buyer">Home Buyer</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition-colors whitespace-nowrap"
          >
            Notify Me (1 Jan 2027)
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Realstate Media launches 1 Jan 2027</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Architecture, Zero-Broker &amp; Ads: 2028 · Marketplace: Jan 2029 · Studio Utilities: 2029</span>
          </span>
        </div>
      </div>
    </div>
  );
};
