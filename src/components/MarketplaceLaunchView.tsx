import React, { useState } from 'react';
import {
  Clock,
  Lock,
  Calendar,
  Bell,
  CheckCircle2,
  Store,
  ShieldCheck,
  Send,
  Scale,
  Unlock,
  ArrowRight,
} from 'lucide-react';
import { Project } from '../types';

interface MarketplaceLaunchViewProps {
  activeProject: Project;
  isOwnerUser: boolean;
  isSignedIn?: boolean;
  onEnterPreLaunchMarketplace: () => void;
  onOpenSignIn?: () => void;
  onOpenArchitecture: () => void;
  onOpenRealstateMedia: () => void;
}

const WAITLIST_MARKETPLACE_JAN_2029_KEY = 'gouse_marketplace_jan_2029_waitlist_v1';

interface Marketplace2029WaitlistEntry {
  id: string;
  name: string;
  contact: string;
  vendorType: string;
  createdAt: string;
}

export const MarketplaceLaunchView: React.FC<MarketplaceLaunchViewProps> = ({
  activeProject,
  isOwnerUser,
  onEnterPreLaunchMarketplace,
  onOpenArchitecture,
  onOpenRealstateMedia,
}) => {
  const [entries, setEntries] = useState<Marketplace2029WaitlistEntry[]>(() => {
    try {
      const raw = window.localStorage.getItem(WAITLIST_MARKETPLACE_JAN_2029_KEY);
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
  const [vendorType, setVendorType] = useState('Builder / Contractor');
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const handleJoinWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanContact = contact.trim();
    if (!cleanName || !cleanContact) return;

    const newEntry: Marketplace2029WaitlistEntry = {
      id: `mkt2029-${Date.now()}`,
      name: cleanName,
      contact: cleanContact,
      vendorType,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [newEntry, ...entries];
    setEntries(next);
    try {
      window.localStorage.setItem(WAITLIST_MARKETPLACE_JAN_2029_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setSubmittedNote(
      `Registered ${cleanName} for the Vendor Marketplace launch in Jan 2029.`
    );
    setName('');
    setContact('');
  };

  return (
    <div id="marketplace-scheduled-launch-jan-2029" className="max-w-5xl mx-auto px-4 lg:px-8 py-8 sm:py-10 space-y-6 text-slate-100">
      {/* Main Scheduled Launch Jan 2029 Banner */}
      <div className="rounded-2xl bg-slate-900 border border-amber-500/35 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-mono font-semibold">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>COMING SOON · LAUNCHING JAN 2029</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Marketplace Public Launch Opens Jan 2029</span>
          </div>
        </div>

        <div className="space-y-2.5 max-w-3xl">
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Vendor Marketplace &amp; Enquiries — <span className="text-amber-400">Launching Jan 2029</span>
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Our verified regional Marketplace for Architects, Turnkey Builders, Material Suppliers, Guided Alvi Group Verification, and Broadcast RFQs for{' '}
            <span className="text-white font-medium">{activeProject.name}</span> will launch in{' '}
            <strong className="text-white">Jan 2029</strong>. Realstate Media launches{' '}
            <strong className="text-emerald-400">1 Jan 2027</strong>, Architecture &amp; Zero-Broker launch in{' '}
            <strong className="text-amber-300">2028</strong>, and Studio Utilities launch in{' '}
            <strong className="text-amber-300">2029</strong>.
          </p>
        </div>

        {/* 3-Card Master Rollout Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/35">
            <div className="text-[11px] font-mono text-slate-400 uppercase">Vendor Marketplace</div>
            <div className="text-base font-bold text-amber-400 mt-0.5 flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Launching Jan 2029</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Vetted partners, RFQs, bid leveling &amp; BOQ quote sync
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/35 flex flex-col justify-between gap-2">
            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase">Realstate Media</div>
              <div className="text-base font-bold text-emerald-400 mt-0.5 tabular-nums">Launching 1 Jan 2027</div>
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
              <div className="text-[11px] font-mono text-slate-400 uppercase">Architecture &amp; Utilities</div>
              <div className="text-base font-bold text-slate-200 mt-0.5 tabular-nums">2028 · 2029</div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Architecture &amp; Zero-Broker: 2028 · Utilities: 2029
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenArchitecture}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200 transition-colors"
            >
              <span>View Architecture Schedule</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {isOwnerUser && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              id="btn-marketplace-owner-prelaunch"
              type="button"
              onClick={onEnterPreLaunchMarketplace}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Owner Pre-Launch Marketplace (Prepare for Jan 2029)</span>
            </button>
          </div>
        )}
      </div>

      {/* Marketplace Jan 2029 Roadmap Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Store className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Verified Regional Partner Directory</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">Jan 2029</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Searchable network of vetted architects, civil contractors, interior studios, and verified material suppliers.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Guided Alvi Group Verification Gate</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">Jan 2029</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Structured scope and rate-benchmarking guidance prior to initiating WhatsApp, Call, Email, or formal RFQ threads.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Send className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Multi-Vendor Broadcast RFQs</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">Jan 2029</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Dispatch itemized BOQ packages to multiple shortlisted contractors and track formal quote submissions in one inbox.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Scale className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Side-by-Side Bid Leveling &amp; BOQ Sync</span>
            </div>
            <span className="text-[11px] font-mono text-amber-400 tabular-nums">Jan 2029</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Compare up to 4 vendor quotes side-by-side and sync accepted rates straight into your active Project BOQ.
          </p>
        </div>
      </div>

      {/* Notify Me Form for Jan 2029 Marketplace Launch */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Get Notified for the Jan 2029 Marketplace Launch</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Leave your contact to receive vendor onboarding &amp; tender access when the Marketplace opens in Jan 2029.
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
            placeholder="Your Name / Company"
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
            value={vendorType}
            onChange={(e) => setVendorType(e.target.value)}
            className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400"
          >
            <option value="Builder / Contractor">Builder / Contractor</option>
            <option value="Material Supplier">Material Supplier</option>
            <option value="Architect / Designer">Architect / Designer</option>
            <option value="Project Buyer">Project Buyer</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition-colors whitespace-nowrap"
          >
            Notify Me (Jan 2029)
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Realstate Media: 1 Jan 2027 · Architecture &amp; Zero-Broker: 2028</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>Marketplace: Jan 2029 · Studio Utilities: 2029</span>
          </span>
        </div>
      </div>
    </div>
  );
};
