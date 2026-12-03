import React, { useState } from 'react';
import {
  Clock,
  Lock,
  Bell,
  CheckCircle2,
  Calendar,
  Sparkles,
  Layers,
  ShieldCheck,
  CalendarClock,
  Image as ImageIcon,
  ArrowLeft,
} from 'lucide-react';
import { Project } from '../types';

interface UpcomingMediaAndAdsViewProps {
  activeProject: Project;
  onOpenMediaFeed: () => void;
}

const WAITLIST_ADS_2028_KEY = 'realstate_upcoming_ads_2028_waitlist_v1';

interface Ads2028WaitlistEntry {
  id: string;
  name: string;
  contact: string;
  goal: string;
  createdAt: string;
}

export const UpcomingMediaAndAdsView: React.FC<UpcomingMediaAndAdsViewProps> = ({
  activeProject,
  onOpenMediaFeed,
}) => {
  const [waitlistEntries, setWaitlistEntries] = useState<Ads2028WaitlistEntry[]>(() => {
    try {
      const raw = localStorage.getItem(WAITLIST_ADS_2028_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [waitName, setWaitName] = useState('');
  const [waitContact, setWaitContact] = useState('');
  const [waitGoal, setWaitGoal] = useState('Real Estate Ads (2028)');
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const handleJoin2028Waitlist = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = waitName.trim();
    const cleanContact = waitContact.trim();
    if (!cleanName || !cleanContact) return;

    const entry: Ads2028WaitlistEntry = {
      id: `ads2028-${Date.now()}`,
      name: cleanName,
      contact: cleanContact,
      goal: waitGoal,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [entry, ...waitlistEntries];
    setWaitlistEntries(next);
    try {
      localStorage.setItem(WAITLIST_ADS_2028_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setWaitName('');
    setWaitContact('');
    setSubmittedNotice(
      `Registered ${cleanName} to get notified when Realstate Media Ads opens in 2028.`
    );
  };

  return (
    <div id="upcoming-ads-2028-section" className="space-y-6 text-slate-100">
      {/* Main "Not Available Now · Upcoming 2028" Banner */}
      <div className="rounded-2xl bg-slate-900 border border-amber-500/35 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="inline-flex items-center gap-2 text-amber-300 font-semibold">
            <Clock className="w-4 h-4 shrink-0" />
            <span>Ads Not Available Now · Upcoming 2028</span>
          </div>
          <div className="inline-flex items-center gap-1.5 text-slate-400">
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span>Paid Ads Closed Until 2028</span>
          </div>
        </div>

        <div className="space-y-2.5 max-w-3xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Realstate Media Ads Section —{' '}
            <span className="text-amber-400">Upcoming 2028</span>
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Paid ad campaigns, sponsored boosts, and paid promotion slots inside Realstate Media are{' '}
            <strong className="text-white">not available right now</strong>. The dedicated{' '}
            <strong className="text-amber-300">Ads Section</strong> will launch in{' '}
            <strong className="text-white">2028</strong>. Organic project posts, Instagram/Facebook showcases, 360° tours, PDF lookbooks, and direct client inquiries remain active now for{' '}
            <span className="text-white font-medium">{activeProject.name}</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
          <div>
            <div className="text-xs text-slate-400">Current Availability</div>
            <div className="text-base font-bold text-rose-400 mt-1 flex items-center gap-1.5">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Not Available Now</span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Paid ad creation &amp; boosts disabled now
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Scheduled Opening</div>
            <div className="text-base font-bold text-amber-400 mt-1 flex items-center gap-1.5 tabular-nums">
              <Calendar className="w-4 h-4 shrink-0" />
              <span>2028</span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              Opening alongside Zero-Broker (2028)
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-400">Active Now Instead</div>
            <div className="text-base font-bold text-emerald-400 mt-1 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span>Media Showcase</span>
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              IG/FB posts, 360° tours &amp; direct inquiries
            </div>
          </div>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={onOpenMediaFeed}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Realstate Media Feed</span>
          </button>
        </div>
      </div>

      {/* 2028 Upcoming Ads Roadmap Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Autonomous Multi-Channel Ad Engine</span>
            </div>
            <span className="text-xs font-semibold text-amber-400 tabular-nums">2028</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Self-optimizing campaigns across Instagram Reels, Facebook Lead Forms, YouTube Shorts, and Google Maps pins opening in 2028.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Layers className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Interactive 3D &amp; Live BOQ Ad Cards</span>
            </div>
            <span className="text-xs font-semibold text-amber-400 tabular-nums">2028</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Sponsored showcase cards featuring interactive floor-plan swipes, 360° room tours, and verified IS-code build specs.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Zero-Brokerage Ad Syndication Sync</span>
            </div>
            <span className="text-xs font-semibold text-amber-400 tabular-nums">2028</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Direct campaign syndication connected to Zero-Broker (2028) verified villas, PG suites, and plot listings with 0% commission.
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <CalendarClock className="w-4 h-4 text-fuchsia-400 shrink-0" />
              <span>Multilingual AI Voice &amp; WhatsApp Closer</span>
            </div>
            <span className="text-xs font-semibold text-amber-400 tabular-nums">2028</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Automated buyer screening and weekend site-visit scheduling in English, हिन्दी, and ಕನ್ನಡ straight from 2028 ad clicks.
          </p>
        </div>
      </div>

      {/* Optional 2028 Notify Me Form */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Get Notified When Ads Open in 2028</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Leave your contact to receive early access when the Realstate Media Ads section launches in 2028.
            </p>
          </div>
          {waitlistEntries.length > 0 && (
            <span className="text-xs font-mono text-emerald-400 tabular-nums">
              {waitlistEntries.length} registered on this device
            </span>
          )}
        </div>

        {submittedNotice && (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{submittedNotice}</span>
          </div>
        )}

        <form onSubmit={handleJoin2028Waitlist} className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
          <input
            type="text"
            required
            value={waitName}
            onChange={(e) => setWaitName(e.target.value)}
            placeholder="Your Name / Brand"
            className="sm:col-span-4 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
          />
          <input
            type="text"
            required
            value={waitContact}
            onChange={(e) => setWaitContact(e.target.value)}
            placeholder="Email or WhatsApp (+91...)"
            className="sm:col-span-4 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
          />
          <select
            value={waitGoal}
            onChange={(e) => setWaitGoal(e.target.value)}
            className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400"
          >
            <option value="Real Estate Ads (2028)">Real Estate Ads (2028)</option>
            <option value="Architect & Builder Ads (2028)">Architect &amp; Builder</option>
            <option value="Material Supplier Ads (2028)">Material Supplier</option>
          </select>
          <button
            type="submit"
            className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold transition-colors whitespace-nowrap"
          >
            Notify Me (2028)
          </button>
        </form>
      </div>
    </div>
  );
};
