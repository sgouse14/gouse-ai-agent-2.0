import { PROJECT_MEDIA, AVATARS } from './mediaAssets';
import type { AdCampaign, AdLead } from '../components/SocialAdManager';
import { INITIAL_CAMPAIGNS, INITIAL_AD_LEADS } from '../components/SocialAdManager';

export const REALSTATE_POSTS_STORAGE_KEY = 'realstate_media_social_v4';
export const REALSTATE_ADS_STORAGE_KEY = 'realstate_media_ads_v1';
export const REALSTATE_LEADS_STORAGE_KEY = 'realstate_media_leads_v1';
export const REALSTATE_UPCOMING_STORAGE_KEY = 'realstate_upcoming_launches_v1';
export const REALSTATE_SYNC_EVENT = 'realstate-media-sync';

export type UpcomingKind = 'real_estate_launch' | 'media_drop' | 'open_house';
export type UpcomingCategory =
  | 'villa'
  | 'apartment'
  | 'pg_coliving'
  | 'plots'
  | 'commercial'
  | 'media_reel'
  | 'tour_360';

export interface UpcomingLaunchItem {
  id: string;
  projectId?: string;
  kind: UpcomingKind;
  category: UpcomingCategory;
  title: string;
  location: string;
  launchDate: string; // YYYY-MM-DD
  launchQuarter: string;
  preLaunchPriceLabel: string;
  expectedLaunchPriceLabel: string;
  estAppreciationPct: number;
  reraOrApproval: string;
  unitsTotal: number;
  unitsReserved: number;
  highlightSpec: string;
  summary: string;
  imageUrl: string;
  notifyCount: number;
  notifiedByUser?: boolean;
  adScheduled?: boolean;
  postedToFeed?: boolean;
  createdByAgent?: string;
}

const addDaysIso = (days: number): string => {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const INITIAL_UPCOMING_LAUNCHES: UpcomingLaunchItem[] = [
  {
    id: 'up-villa-devanahalli',
    kind: 'real_estate_launch',
    category: 'villa',
    title: 'Devanahalli Canopy Courtyards — Phase II Pre-Launch Villas',
    location: 'Devanahalli Aerospace Corridor, Bengaluru',
    launchDate: addDaysIso(18),
    launchQuarter: 'Pre-Launch · Opens in 18 Days',
    preLaunchPriceLabel: '₹2.35 Cr (Early-Bird)',
    expectedLaunchPriceLabel: '₹2.72 Cr Post-Launch',
    estAppreciationPct: 16,
    reraOrApproval: 'RERA Applied · A-Khata Biophilic Enclave',
    unitsTotal: 16,
    unitsReserved: 9,
    highlightSpec: '40x60 & 50x60 Corner Plots · 3,850 sq.ft · EV & 5kW Solar Included',
    summary:
      'Low-density 16-villa gated architectural enclave featuring post-tensioned overhangs, private courtyard plunge decks, and stage-linked transparent BOQ cost governance.',
    imageUrl: PROJECT_MEDIA.duskVillaCampaign,
    notifyCount: 48,
    notifiedByUser: false,
    adScheduled: true,
    postedToFeed: false,
    createdByAgent: 'Real Estate & ROI Advisor',
  },
  {
    id: 'up-pg-ecity',
    kind: 'real_estate_launch',
    category: 'pg_coliving',
    title: 'Vertex Co-Living & Executive PG Tower — Sector 1',
    location: 'Electronic City Phase 1, Bengaluru',
    launchDate: addDaysIso(32),
    launchQuarter: 'Handover & Leasing Next Month',
    preLaunchPriceLabel: '₹11,500 / mo Pre-Book',
    expectedLaunchPriceLabel: '₹13,500 / mo Standard',
    estAppreciationPct: 14,
    reraOrApproval: 'BBMP OC Stage · 0% Brokerage Direct Leasing',
    unitsTotal: 42,
    unitsReserved: 27,
    highlightSpec: '42 Furnished Suites · Rooftop Co-Work Cafe · Biometric & Solar Hot Water',
    summary:
      'High-yield 9.4% net rental asset engineered for tech park commuters. Pre-booking open for corporate cohorts and solo residents with zero brokerage fees.',
    imageUrl: PROJECT_MEDIA.pgBedroom,
    notifyCount: 63,
    notifiedByUser: false,
    adScheduled: false,
    postedToFeed: false,
    createdByAgent: 'Real Estate & ROI Advisor',
  },
  {
    id: 'up-sky-apartments-indiranagar',
    kind: 'real_estate_launch',
    category: 'apartment',
    title: 'Atelier Sky Residences — 3 & 4 BHK Boutique Tower',
    location: 'Off 100ft Rd, Indiranagar, Bengaluru',
    launchDate: addDaysIso(45),
    launchQuarter: 'Exclusive Allotment Next Quarter',
    preLaunchPriceLabel: '₹2.65 Cr',
    expectedLaunchPriceLabel: '₹3.05 Cr',
    estAppreciationPct: 15,
    reraOrApproval: 'RERA Approved · 12 Private Floor-Plate Units',
    unitsTotal: 12,
    unitsReserved: 7,
    highlightSpec: 'One Residence Per Floor · Statuario Kitchens · 2 EV Bays Each',
    summary:
      'Boutique G+12 urban sky residences with acoustic triple glazing, private lift foyer, and fluted oak turnkey interiors curated by verified Realstate Media partner studios.',
    imageUrl: PROJECT_MEDIA.mantriTower,
    notifyCount: 39,
    notifiedByUser: false,
    adScheduled: false,
    postedToFeed: false,
    createdByAgent: 'Chief Architect & Real Estate Agent',
  },
  {
    id: 'up-media-walkthrough-drop',
    kind: 'media_drop',
    category: 'tour_360',
    title: '360° Dusk Walkthrough & Interior Reel Drop — Sadashivanagar Villa',
    location: 'Sadashivanagar, Bengaluru',
    launchDate: addDaysIso(5),
    launchQuarter: 'Premieres This Week',
    preLaunchPriceLabel: 'Free VIP Preview',
    expectedLaunchPriceLabel: 'Open House Booking',
    estAppreciationPct: 12,
    reraOrApproval: 'IG Reels 9:16 + Facebook Live + 360° Interactive Tour',
    unitsTotal: 25,
    unitsReserved: 14,
    highlightSpec: '4K Twilight Drone Elevations + Fluted Oak Interior Reveal + Live BOQ Overlay',
    summary:
      'Scheduled multi-channel media release showcasing structural cantilever engineering, twilight facade lighting, and room-by-room material cost breakdown.',
    imageUrl: PROJECT_MEDIA.luxuryInteriorLiving,
    notifyCount: 84,
    notifiedByUser: false,
    adScheduled: true,
    postedToFeed: false,
    createdByAgent: 'Media Showcase Agent',
  },
  {
    id: 'up-openhouse-sarjapur',
    kind: 'open_house',
    category: 'villa',
    title: 'Sarjapur Road Turnkey Villa Structural Open House & Builder Meet',
    location: 'Sarjapur Main Rd, Bengaluru',
    launchDate: addDaysIso(9),
    launchQuarter: 'Weekend Site Tour',
    preLaunchPriceLabel: '₹2,150 / sq.ft Turnkey Lock',
    expectedLaunchPriceLabel: '₹2,380 / sq.ft Standard',
    estAppreciationPct: 11,
    reraOrApproval: 'Live Site Inspection · IS 456 M25 Cube Test Logs Open',
    unitsTotal: 20,
    unitsReserved: 11,
    highlightSpec: 'Meet Principal Architect & Structural Engineer On-Site · 30x40 & 40x60 Plot Consults',
    summary:
      'Walk the live RCC framing and AAC thermal blockwork site before plastering. Plot owners receive on-spot preliminary floor plate feasibility and turnkey BOQ estimate.',
    imageUrl: PROJECT_MEDIA.builderProj1,
    notifyCount: 31,
    notifiedByUser: false,
    adScheduled: false,
    postedToFeed: false,
    createdByAgent: 'Media Showcase Agent',
  },
];

export const INITIAL_SCHEDULED_CAMPAIGN_FALLBACK: AdCampaign = {
  id: 'camp-scheduled-devanahalli-prelaunch',
  projectId: 'proj-01',
  sourcePostId: 'eco-re-dusk-cantilever',
  name: 'Devanahalli Phase II Pre-Launch — Early Bird Campaign',
  objective: 'lead_form',
  channels: ['meta_ig_fb', 'ig_reels', 'whatsapp'],
  status: 'scheduled',
  scheduledStartDate: addDaysIso(4),
  city: 'Devanahalli & North Bengaluru',
  radiusKm: 25,
  audiencePersona: 'Luxury Villa & Home Buyers',
  dailyBudgetInr: 3000,
  durationDays: 21,
  spentInr: 0,
  impressions: 0,
  clicks: 0,
  leadsCount: 0,
  headline: 'Pre-Launch 4 BHK Courtyard Villas · ₹2.35 Cr',
  primaryText:
    'Early-bird allocation opens next week for 16 low-density courtyard villas near Devanahalli Aerospace Corridor. Register on WhatsApp for masterplan, RERA dossier & BOQ.',
  description: '40x60 & 50x60 Plots · Solar + EV Included',
  ctaLabel: 'Get Floor Plan & Price',
  mediaUrl: PROJECT_MEDIA.duskVillaCampaign,
  posterName: 'Realstate Media Properties',
  posterHandle: 'realstate_media_blr',
  posterAvatar: AVATARS.principal,
  createdAt: new Date().toISOString().slice(0, 10),
};

function notifySync() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REALSTATE_SYNC_EVENT));
  }
}

export function readStoredCampaigns(): AdCampaign[] {
  try {
    const raw = localStorage.getItem(REALSTATE_ADS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const cleaned = parsed.map((c: AdCampaign) => ({
          ...c,
          posterName: /gouse/i.test(c.posterName || '')
            ? 'Realstate Media Properties'
            : c.posterName,
          posterHandle: /gouse/i.test(c.posterHandle || '')
            ? 'realstate_media_blr'
            : c.posterHandle,
        }));
        const hasScheduled = cleaned.some((c: AdCampaign) => c.status === 'scheduled');
        if (!hasScheduled && !cleaned.some((c: AdCampaign) => c.id === INITIAL_SCHEDULED_CAMPAIGN_FALLBACK.id)) {
          return [INITIAL_SCHEDULED_CAMPAIGN_FALLBACK, ...cleaned];
        }
        return cleaned;
      }
    }
  } catch {
    // ignore storage read errors
  }
  return [INITIAL_SCHEDULED_CAMPAIGN_FALLBACK, ...INITIAL_CAMPAIGNS];
}

export function writeStoredCampaigns(campaigns: AdCampaign[]) {
  try {
    localStorage.setItem(REALSTATE_ADS_STORAGE_KEY, JSON.stringify(campaigns));
    notifySync();
  } catch {
    // ignore storage errors
  }
}

export function appendCampaignToStorage(campaign: AdCampaign) {
  const existing = readStoredCampaigns();
  const next = [campaign, ...existing.filter((c) => c.id !== campaign.id)];
  writeStoredCampaigns(next);
  return next;
}

export function readStoredLeads(): AdLead[] {
  try {
    const raw = localStorage.getItem(REALSTATE_LEADS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return INITIAL_AD_LEADS;
}

export function writeStoredLeads(leads: AdLead[]) {
  try {
    localStorage.setItem(REALSTATE_LEADS_STORAGE_KEY, JSON.stringify(leads));
    notifySync();
  } catch {
    // ignore
  }
}

export function appendLeadToStorage(lead: AdLead) {
  const existing = readStoredLeads();
  const next = [lead, ...existing.filter((l) => l.id !== lead.id)];
  writeStoredLeads(next);
  return next;
}

export function readStoredUpcomingLaunches(): UpcomingLaunchItem[] {
  try {
    const raw = localStorage.getItem(REALSTATE_UPCOMING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((item: UpcomingLaunchItem) => {
          const fallback = INITIAL_UPCOMING_LAUNCHES.find((d) => d.id === item.id);
          if (fallback && (/gouse/i.test(item.title || '') || /gouse/i.test(item.summary || ''))) {
            return { ...item, title: fallback.title, summary: fallback.summary };
          }
          return item;
        });
      }
    }
  } catch {
    // ignore
  }
  return INITIAL_UPCOMING_LAUNCHES;
}

export function writeStoredUpcomingLaunches(items: UpcomingLaunchItem[]) {
  try {
    localStorage.setItem(REALSTATE_UPCOMING_STORAGE_KEY, JSON.stringify(items));
    notifySync();
  } catch {
    // ignore
  }
}

export function appendUpcomingLaunchToStorage(item: UpcomingLaunchItem) {
  const existing = readStoredUpcomingLaunches();
  const next = [item, ...existing.filter((u) => u.id !== item.id)];
  writeStoredUpcomingLaunches(next);
  return next;
}

export function readStoredPostsRaw(): any[] {
  try {
    const raw = localStorage.getItem(REALSTATE_POSTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function appendPostToStorage(post: any) {
  const existing = readStoredPostsRaw();
  const next = [post, ...existing.filter((p: any) => p.id !== post.id)];
  try {
    localStorage.setItem(REALSTATE_POSTS_STORAGE_KEY, JSON.stringify(next));
    notifySync();
  } catch {
    // ignore
  }
  return next;
}
