import React, { useState, useMemo, useEffect, useCallback } from 'react';
import PptxGenJS from 'pptxgenjs';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Maximize2,
  Minimize2,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  FileText,
  CheckCircle2,
  Loader2,
  Play,
  Building2,
  Calculator,
  Store,
  ShieldCheck,
  Sparkles,
  Home,
  Compass,
  Clock,
  Layers,
} from 'lucide-react';
import { Project, BOQItem, ProfessionalProfile, MarketplaceEnquiry } from '../types';
import { CurrencyCode, formatCurrency } from '../utils/formatters';

export interface PlatformPresentationViewProps {
  projects: Project[];
  activeProject: Project;
  boqItems: BOQItem[];
  professionals: ProfessionalProfile[];
  enquiries: MarketplaceEnquiry[];
  currency: CurrencyCode;
  contingencyPercent: number;
  onClose: () => void;
}

type SlideLayoutKind =
  | 'cover'
  | 'split'
  | 'metrics'
  | 'table'
  | 'pillars'
  | 'pricing'
  | 'closing';

interface SlideStat {
  label: string;
  value: string;
  sublabel?: string;
}

interface SlideTableData {
  headers: string[];
  rows: string[][];
}

interface PresentationSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  layout: SlideLayoutKind;
  bullets: string[];
  secondaryTitle?: string;
  secondaryBullets?: string[];
  stats?: SlideStat[];
  table?: SlideTableData;
  speakerNotes: string;
  isCustom?: boolean;
}

const STORAGE_KEY = 'gouse_ai_platform_presentation_v1';

function buildDefaultSlides(params: {
  projects: Project[];
  activeProject: Project;
  boqItems: BOQItem[];
  professionals: ProfessionalProfile[];
  enquiries: MarketplaceEnquiry[];
  currency: CurrencyCode;
  contingencyPercent: number;
}): PresentationSlide[] {
  const {
    projects,
    activeProject,
    boqItems,
    professionals,
    enquiries,
    currency,
    contingencyPercent,
  } = params;

  const boqSubtotal = boqItems.reduce((sum, item) => sum + (item.amount || 0), 0);
  const contingencyAmount = Math.round(boqSubtotal * (contingencyPercent / 100));
  const grandTotal = boqSubtotal + contingencyAmount;

  const stageMap = new Map<string, { count: number; total: number }>();
  (['Substructure', 'Superstructure', 'Finishes', 'Services'] as const).forEach((s) =>
    stageMap.set(s, { count: 0, total: 0 })
  );
  boqItems.forEach((item) => {
    const stage = item.stage || 'Superstructure';
    const curr = stageMap.get(stage) || { count: 0, total: 0 };
    curr.count += 1;
    curr.total += item.amount || 0;
    stageMap.set(stage, curr);
  });

  const architectsCount = professionals.filter((p) => p.professionalType === 'architect').length;
  const buildersCount = professionals.filter((p) => p.professionalType === 'builder').length;
  const suppliersCount = professionals.filter(
    (p) => p.professionalType === 'material_supplier'
  ).length;
  const verifiedCount = professionals.filter((p) => p.verified).length;
  const auditsCount = activeProject?.siteAudits?.length || 0;
  const milestonesCount = activeProject?.milestones?.length || 0;
  const completedMilestones = (activeProject?.milestones || []).filter(
    (m) => m.status === 'completed'
  ).length;

  return [
    {
      id: 'slide-01-cover',
      kicker: 'Executive Platform Overview',
      title: 'Alvi Group — Architecture, BOQ & Construction Intelligence',
      subtitle:
        'A unified operating system connecting architectural planning, dynamic quantity takeoffs, site audit milestone tracking, verified vendor sourcing, and zero-broker property management.',
      layout: 'cover',
      bullets: [
        'Principal Architect: Alvi Group (COA Reg. CA/2012/55190) · Bangalore, India',
        'End-to-end project lifecycle from conceptual CAD workflows to audited handover',
        'Multi-currency costing across INR, USD, EUR, GBP, and AED with live export tools',
      ],
      stats: [
        {
          label: 'Active Projects',
          value: String(projects.length),
          sublabel: activeProject?.name || 'Portfolio',
        },
        {
          label: 'Live BOQ Valuation',
          value: formatCurrency(grandTotal, currency),
          sublabel: `${boqItems.length} line items`,
        },
        {
          label: 'Verified Directory',
          value: professionals.length.toLocaleString(),
          sublabel: `${verifiedCount.toLocaleString()} vetted firms`,
        },
        {
          label: 'Active RFQs',
          value: String(enquiries.length),
          sublabel: 'Marketplace tender log',
        },
      ],
      speakerNotes:
        'Introduce Alvi Group as an integrated architecture and construction intelligence workspace built for architects, quantity surveyors, contractors, clients, and zero-broker property owners.',
    },
    {
      id: 'slide-02-problem-solution',
      kicker: '01 · Industry Landscape',
      title: 'Solving Fragmented Construction Workflows',
      subtitle:
        'Replacing disconnected spreadsheets, unverified contractor calls, and manual audit logs with one structured platform.',
      layout: 'split',
      bullets: [
        'CAD drawings and BOQ spreadsheets drift out of sync during revisions',
        'Volatile steel, cement, and finish rates cause late-stage budget overruns',
        'Site inspections remain trapped in chat threads without milestone accountability',
        'Direct vendor sourcing lacks structured scope alignment and rate benchmarking',
      ],
      secondaryTitle: 'Alvi Group Unified Architecture',
      secondaryBullets: [
        'Sequential CAD-to-BOQ workflow engine with stage & floor breakdowns',
        'Daily Material Mandi rate benchmarks synced straight into estimates',
        'Interactive Site Audit Timeline linking camera inspections to project completion %',
        'Guided Marketplace contact flow with Alvi Group verification & direct RFQs',
      ],
      speakerNotes:
        'Contrast traditional fragmented project delivery on the left with the single-source-of-truth workflow inside Alvi Group on the right.',
    },
    {
      id: 'slide-03-projects-timeline',
      kicker: '02 · Projects & Site Audits',
      title: 'Project Workspace & Site Audit Milestone Timeline',
      subtitle:
        'Real-time visibility across drawings, structural files, audit logs, and chronological milestone progress.',
      layout: 'metrics',
      bullets: [
        'Interactive SiteAuditTimeline pulls status observations directly from site audit logs',
        'Visualizes completion percentage, upcoming deadlines, and critical/warning flags',
        'Site Visit Camera modal captures visual field evidence straight into project records',
        'Maintains full team rosters, activity audit trails, and downloadable PDF dossiers',
      ],
      stats: [
        {
          label: 'Active Project',
          value: activeProject?.name || 'Active Workspace',
          sublabel: activeProject?.location || 'India',
        },
        {
          label: 'Built-Up Area',
          value: activeProject?.builtUpAreaSqFt
            ? `${activeProject.builtUpAreaSqFt.toLocaleString()} sq.ft`
            : 'Custom Scope',
          sublabel: activeProject?.projectType || 'Architectural',
        },
        {
          label: 'Site Audits Logged',
          value: String(auditsCount),
          sublabel: 'Verified field inspections',
        },
        {
          label: 'Milestones Tracked',
          value: `${completedMilestones}/${milestonesCount || 4}`,
          sublabel: 'Chronological tracker',
        },
      ],
      speakerNotes:
        'Highlight the SiteAuditTimeline added to ProjectsView: project managers can track completion percentage, audit pass/warning/critical states, and upcoming deadlines in one chronological view.',
    },
    {
      id: 'slide-04-boq-engine',
      kicker: '03 · Quantity Surveying & Costing',
      title: 'Dynamic BOQ & Stage-Wise Cost Estimation',
      subtitle:
        'Automated floor-by-floor and construction-stage budgeting with contingency control and formal tender exports.',
      layout: 'table',
      bullets: [
        `Includes ${contingencyPercent}% adjustable contingency modeling (${formatCurrency(contingencyAmount, currency)})`,
        'Breaks down material vs. labor components across Ground, Typical Floors, and Terrace',
        'Exports branded PDF BOQ schedules, Excel workbooks (.xlsx), and Marketplace RFQ packages',
      ],
      table: {
        headers: ['Construction Stage', 'BOQ Line Items', 'Stage Estimate', 'Share of Subtotal'],
        rows: Array.from(stageMap.entries()).map(([stage, data]) => {
          const share =
            boqSubtotal > 0 ? `${((data.total / boqSubtotal) * 100).toFixed(1)}%` : '0.0%';
          return [
            stage,
            String(data.count),
            formatCurrency(data.total, currency),
            share,
          ];
        }),
      },
      speakerNotes:
        'Walk through live BOQ figures pulled straight from the active workspace. Emphasize how any stage package can be pushed straight into the Marketplace as an itemized RFQ.',
    },
    {
      id: 'slide-05-interior-materials',
      kicker: '04 · Interior & Material Intelligence',
      title: 'Interior Execution Costing & Daily Material Mandi',
      subtitle:
        'Precision interior package estimation paired with live regional material pricing and IS engineering standards.',
      layout: 'pillars',
      bullets: [
        'Room-by-room modular woodwork, false ceiling, lighting, flooring, and painting calculators',
        'Daily Material Mandi rate tracker covering Fe550D TMT Steel, OPC 53 Cement, RMC, and Bricks',
        'Material-to-Marketplace routing lets teams source plywood, marble, quartz, and lighting lots',
        'Engineering & Carbon calculators estimate concrete mix quantities and embodied carbon impact',
      ],
      stats: [
        { label: 'Steel Benchmark', value: 'Fe550D TMT', sublabel: 'Live Mandi tracking' },
        { label: 'Cement Grade', value: 'OPC 53 / PPC', sublabel: 'Bulk bag & RMC rates' },
        { label: 'Interior Modules', value: 'Room-Wise', sublabel: 'Joinery & MEP finishes' },
      ],
      speakerNotes:
        'Explain how InteriorView and MaterialsView ensure interior designers and quantity surveyors always work from up-to-date market rates.',
    },
    {
      id: 'slide-06-marketplace',
      kicker: '05 · Partner Network & Guided Contact',
      title: 'Vendor Marketplace with Alvi Group Verification Gate',
      subtitle:
        'A vetted regional network of architects, turnkey builders, and suppliers — protected by a guided Alvi Group contact flow.',
      layout: 'metrics',
      bullets: [
        'Verification Gate: initiating RFQ, WhatsApp, Call, or Email first prompts connection with Alvi Group for rate & scope guidance',
        'Full Transparency: once confirmed, the professional’s original phone, WhatsApp, email, and address remain accessible inside the message interface',
        'Side-by-side comparison (up to 4 vendors), Multi-Vendor Broadcast RFQ, and bid leveling',
        'Accepted vendor quotes sync directly back into the active Project BOQ',
      ],
      stats: [
        {
          label: 'Architects',
          value: architectsCount.toLocaleString(),
          sublabel: 'Design & interior studios',
        },
        {
          label: 'Builders & EPC',
          value: buildersCount.toLocaleString(),
          sublabel: 'Turnkey civil contractors',
        },
        {
          label: 'Material Suppliers',
          value: suppliersCount.toLocaleString(),
          sublabel: 'Steel, cement & finishes',
        },
        {
          label: 'Verification Gate',
          value: 'Alvi Group',
          sublabel: 'Guided contact + original info',
        },
      ],
      speakerNotes:
        'Demonstrate the new Marketplace contact verification gate: users first see the Alvi Group guidance modal before engaging a vendor, and once confirmed, all original vendor details stay accessible inside the message interface.',
    },
    {
      id: 'slide-07-super-agent',
      kicker: '06 · Autonomous AI & Studio Toolkit',
      title: 'Alvi Group Super Agent & Integrated Studio Utilities',
      subtitle:
        'Voice-enabled architectural intelligence, multilingual translation, site feasibility, and smart building IoT.',
      layout: 'pillars',
      bullets: [
        'Alvi Group Super Agent: autonomous spec auditing, BOQ cost checks, and structured guidance',
        'Natural Two-Way Voice Chat: hands-free navigation, project switching, and live cost Q&A',
        'Multilingual Transel Engine: translates structural notes & dispatch slips while preserving IS codes',
        'Studio Toolkit: Site Feasibility & Yield, RFIs & Change Orders, and Smart Building (SKA IoT)',
      ],
      stats: [
        { label: 'Voice Control', value: 'Two-Way', sublabel: 'Natural workspace commands' },
        { label: 'Field Capture', value: 'Site Camera', sublabel: 'Visual audit logging' },
        { label: 'Smart Systems', value: 'SKA IoT', sublabel: 'Autonomic building controls' },
      ],
      speakerNotes:
        'Showcase the breadth of Studio Utilities available in one click from the sidebar without forcing users into separate apps.',
    },
    {
      id: 'slide-08-portals-isolation',
      kicker: '07 · Role-Isolated Portals',
      title: 'Zero-Broker (2028), Realstate Media (1 Jan 2027) & Client Portal',
      subtitle:
        'Strict role separation and scheduled launch roadmap across Realstate Media, Zero-Broker Real Estate, and dedicated client environments.',
      layout: 'split',
      bullets: [
        'Realstate Media (Launching 1 Jan 2027): architectural showcase reels, Google Map partners & 360° tours',
        'Zero-Broker & Paid Ads (Scheduled Launch 2028): 0% brokerage sales, direct rentals, PG/Co-Living & paid boosts',
        'Alvi Group Owner Access enters directly without requiring separate login',
      ],
      secondaryTitle: 'Client Access (Clients Only)',
      secondaryBullets: [
        'Strictly isolated Separate Client Login portal for project stakeholders',
        'Real-time milestone progress, approved BOQ transparency, and drawing review',
        'Public-facing Client Showcase & enquiry intake linked directly to studio RFQs',
      ],
      speakerNotes:
        'Emphasize security and UX separation: Client users stay inside Client Portal/Client View, Zero-Broker users stay inside Zero-Broker View, and Alvi Group has seamless access across the platform.',
    },
    {
      id: 'slide-09-pricing-access',
      kicker: '08 · Access & Commercial Model',
      title: 'Transparent Trial & Lifetime Free Ownership Structure',
      subtitle:
        'Designed for rapid studio onboarding with Full Platform reserved for Pro Licensing — and Lifetime Free access for Alvi Group.',
      layout: 'pricing',
      bullets: [
        'Alvi Group (sgouse14@gmail.com) retains Lifetime Free (₹0 forever) access across the Full Platform',
        'Other Studio Roles receive a 3-Month Free Trial scoped to Projects Overview & Guided Marketplace',
        'Full Platform is NOT included in the 3-Month Free Trial — unlock all modules & agents for ₹1,500 / year',
      ],
      table: {
        headers: ['Account Tier', '3-Month Trial Scope', 'Full Platform & Pro Tools', 'Zero-Broker & Client Access'],
        rows: [
          ['Alvi Group (Owner)', 'Lifetime Free (₹0)', 'Lifetime Free (Full Platform)', 'Direct Access Without Login'],
          ['Studio Roles (Trial)', '3-Month Free Trial (Projects & Marketplace)', 'Paid Full Platform Pro (₹1,500/yr)', 'Separate Role Login Required'],
          ['Zero-Broker Users', 'Isolated Portal Only', 'Studio Access Restricted', 'Separate Zero-Broker Login (0% Fee)'],
          ['Client Stakeholders', 'Isolated Client View', 'Read-Only Milestone View', 'Separate Client Login Only'],
        ],
      },
      speakerNotes:
        'Clearly summarize the exact licensing and role rules built into AuthContext and the subscription gate.',
    },
    {
      id: 'slide-10-closing',
      kicker: '09 · Summary & Live Workspace',
      title: 'Ready for Live Deployment & Client Presentations',
      subtitle:
        'Export this deck natively as a PowerPoint (.pptx) file, present full-screen inside the browser, or print executive handouts.',
      layout: 'closing',
      bullets: [
        'Launch Schedule: Realstate Media (1 Jan 2027) · Architecture & Zero-Broker (2028) · Marketplace (Jan 2029) · Studio Utilities (2029)',
        'Built-in PowerPoint studio keeps metrics synchronized with live project data',
        'Direct Principal Desk: Alvi Group · +91 80739 47241 · sgouse14@gmail.com',
      ],
      stats: [
        { label: 'Projects Loaded', value: String(projects.length), sublabel: 'Live state' },
        {
          label: 'Grand Estimate',
          value: formatCurrency(grandTotal, currency),
          sublabel: `Incl. ${contingencyPercent}% contingency`,
        },
        {
          label: 'Realstate Media',
          value: '1 Jan 2027',
          sublabel: 'First public release',
        },
        { label: 'Arch, Mkt & Util', value: '2028 · Jan 2029', sublabel: 'Arch 2028 · Mkt Jan 2029 · Util 2029' },
      ],
      speakerNotes:
        'Wrap up with Q&A, invite stakeholders to click Present for fullscreen walkthrough or Download PowerPoint (.pptx) for offline sharing.',
    },
  ];
}

export const PlatformPresentationView: React.FC<PlatformPresentationViewProps> = ({
  projects,
  activeProject,
  boqItems,
  professionals,
  enquiries,
  currency,
  contingencyPercent,
  onClose,
}) => {
  const defaultSlides = useMemo(
    () =>
      buildDefaultSlides({
        projects,
        activeProject,
        boqItems,
        professionals,
        enquiries,
        currency,
        contingencyPercent,
      }),
    [projects, activeProject, boqItems, professionals, enquiries, currency, contingencyPercent]
  );

  const [slides, setSlides] = useState<PresentationSlide[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return defaultSlides;
  });

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isEditingSlide, setIsEditingSlide] = useState<boolean>(false);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState<boolean>(true);
  const [isExportingPptx, setIsExportingPptx] = useState<boolean>(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slides));
    } catch {
      // ignore storage errors
    }
  }, [slides]);

  useEffect(() => {
    if (!isFullscreen) {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isFullscreen]);

  const safeIndex = Math.min(currentIndex, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIndex] || slides[0];

  const notify = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const goNext = useCallback(() => {
    setCurrentIndex((prev) => Math.min(slides.length - 1, prev + 1));
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (isFullscreen && e.key === ' ')) {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'Home') {
        setCurrentIndex(0);
      } else if (e.key === 'End') {
        setCurrentIndex(slides.length - 1);
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, isFullscreen, slides.length]);

  const handleResetSlides = () => {
    setSlides(defaultSlides);
    setCurrentIndex(0);
    setIsEditingSlide(false);
    localStorage.removeItem(STORAGE_KEY);
    notify('Presentation synchronized with live workspace metrics.');
  };

  const handleAddCustomSlide = () => {
    const newSlide: PresentationSlide = {
      id: `slide-custom-${Date.now()}`,
      kicker: `Slide ${String(slides.length + 1).padStart(2, '0')} · Custom Note`,
      title: `${activeProject?.name || 'Project'} — Executive Briefing`,
      subtitle: 'Custom discussion slide added inside the Alvi Group Presentation Studio.',
      layout: 'pillars',
      bullets: [
        'Confirm architectural milestones and client approval sign-offs',
        'Review stage-wise BOQ allocation and vendor shortlists',
        'Align procurement timelines via Alvi Group Marketplace verification',
      ],
      stats: [
        { label: 'Active Project', value: activeProject?.name || 'Workspace' },
        { label: 'Currency', value: currency },
        { label: 'Prepared By', value: 'Alvi Group' },
      ],
      speakerNotes: 'Custom slide for stakeholder review.',
      isCustom: true,
    };
    const next = [...slides, newSlide];
    setSlides(next);
    setCurrentIndex(next.length - 1);
    setIsEditingSlide(true);
    notify('Added a new customizable slide.');
  };

  const handleDeleteSlide = (id: string) => {
    if (slides.length <= 1) return;
    const next = slides.filter((s) => s.id !== id);
    setSlides(next);
    setCurrentIndex((prev) => Math.min(prev, next.length - 1));
    notify('Slide removed from deck.');
  };

  const updateCurrentSlide = (patch: Partial<PresentationSlide>) => {
    if (!currentSlide) return;
    setSlides((prev) =>
      prev.map((s) => (s.id === currentSlide.id ? { ...s, ...patch } : s))
    );
  };

  const handleExportPptx = async () => {
    setIsExportingPptx(true);
    try {
      const pres = new PptxGenJS();
      pres.layout = 'LAYOUT_WIDE';
      pres.author = 'Alvi Group';
      pres.company = 'Alvi Group Architecture & Construction Studio';
      pres.subject = 'Platform Overview Presentation';
      pres.title = 'Alvi Group — Platform PowerPoint Presentation';

      slides.forEach((s, idx) => {
        const slide = pres.addSlide();
        slide.background = { color: '0F172A' };

        // Top accent rule
        slide.addShape('rect', {
          x: 0,
          y: 0,
          w: 13.333,
          h: 0.08,
          fill: { color: 'F59E0B' },
          line: { color: 'F59E0B', width: 0 },
        });

        // Kicker & Slide counter
        slide.addText(s.kicker.toUpperCase(), {
          x: 0.7,
          y: 0.4,
          w: 9.5,
          h: 0.3,
          fontSize: 10,
          bold: true,
          color: 'F59E0B',
          fontFace: 'Arial',
        });

        slide.addText(`${String(idx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`, {
          x: 11.2,
          y: 0.4,
          w: 1.45,
          h: 0.3,
          fontSize: 10,
          align: 'right',
          color: '94A3B8',
          fontFace: 'Arial',
        });

        // Title & Subtitle
        slide.addText(s.title, {
          x: 0.7,
          y: 0.75,
          w: 11.9,
          h: 0.65,
          fontSize: s.layout === 'cover' ? 28 : 22,
          bold: true,
          color: 'FFFFFF',
          fontFace: 'Arial',
        });

        slide.addText(s.subtitle, {
          x: 0.7,
          y: 1.42,
          w: 11.9,
          h: 0.55,
          fontSize: 12.5,
          color: 'CBD5E1',
          fontFace: 'Arial',
        });

        // Divider line
        slide.addShape('rect', {
          x: 0.7,
          y: 2.08,
          w: 11.9,
          h: 0.015,
          fill: { color: '334155' },
          line: { color: '334155', width: 0 },
        });

        if (s.layout === 'split' && s.secondaryBullets) {
          // Left Column
          slide.addShape('rect', {
            x: 0.7,
            y: 2.35,
            w: 5.75,
            h: 4.35,
            fill: { color: '1E293B' },
            line: { color: '334155', width: 1 },
          });
          slide.addText('Key Highlights', {
            x: 0.95,
            y: 2.55,
            w: 5.25,
            h: 0.35,
            fontSize: 13,
            bold: true,
            color: 'F59E0B',
            fontFace: 'Arial',
          });
          slide.addText(
            s.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
            {
              x: 0.95,
              y: 3.0,
              w: 5.25,
              h: 3.45,
              fontSize: 12,
              color: 'E2E8F0',
              valign: 'top',
              paraSpaceAfter: 10,
              fontFace: 'Arial',
            }
          );

          // Right Column
          slide.addShape('rect', {
            x: 6.85,
            y: 2.35,
            w: 5.75,
            h: 4.35,
            fill: { color: '1E293B' },
            line: { color: '10B981', width: 1 },
          });
          slide.addText(s.secondaryTitle || 'Alvi Group Solution', {
            x: 7.1,
            y: 2.55,
            w: 5.25,
            h: 0.35,
            fontSize: 13,
            bold: true,
            color: '34D399',
            fontFace: 'Arial',
          });
          slide.addText(
            s.secondaryBullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
            {
              x: 7.1,
              y: 3.0,
              w: 5.25,
              h: 3.45,
              fontSize: 12,
              color: 'E2E8F0',
              valign: 'top',
              paraSpaceAfter: 10,
              fontFace: 'Arial',
            }
          );
        } else if (s.table) {
          const tableRows: PptxGenJS.TableRow[] = [
            s.table.headers.map((h) => ({
              text: h,
              options: {
                bold: true,
                fill: { color: '1E293B' },
                color: 'F59E0B',
                fontSize: 11,
              },
            })),
            ...s.table.rows.map((row) =>
              row.map((cell) => ({
                text: cell,
                options: {
                  fill: { color: '0F172A' },
                  color: 'E2E8F0',
                  fontSize: 10.5,
                },
              }))
            ),
          ];

          slide.addTable(tableRows, {
            x: 0.7,
            y: 2.35,
            w: 11.9,
            border: { type: 'solid', pt: 1, color: '334155' },
            margin: [6, 8, 6, 8],
          });

          slide.addText(
            s.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
            {
              x: 0.7,
              y: 5.1,
              w: 11.9,
              h: 1.65,
              fontSize: 11.5,
              color: 'CBD5E1',
              valign: 'top',
              paraSpaceAfter: 8,
              fontFace: 'Arial',
            }
          );
        } else {
          if (s.stats && s.stats.length > 0) {
            const count = s.stats.length;
            const gap = 0.25;
            const cardW = (11.9 - gap * (count - 1)) / count;
            s.stats.forEach((st, statIdx) => {
              const cardX = 0.7 + statIdx * (cardW + gap);
              slide.addShape('rect', {
                x: cardX,
                y: 2.35,
                w: cardW,
                h: 1.35,
                fill: { color: '1E293B' },
                line: { color: '334155', width: 1 },
              });
              slide.addText(st.label, {
                x: cardX + 0.18,
                y: 2.5,
                w: cardW - 0.36,
                h: 0.28,
                fontSize: 10,
                color: '94A3B8',
                fontFace: 'Arial',
              });
              slide.addText(st.value, {
                x: cardX + 0.18,
                y: 2.8,
                w: cardW - 0.36,
                h: 0.42,
                fontSize: 16,
                bold: true,
                color: 'F59E0B',
                fontFace: 'Arial',
              });
              if (st.sublabel) {
                slide.addText(st.sublabel, {
                  x: cardX + 0.18,
                  y: 3.28,
                  w: cardW - 0.36,
                  h: 0.28,
                  fontSize: 9.5,
                  color: 'CBD5E1',
                  fontFace: 'Arial',
                });
              }
            });
          }

          const bulletsY = s.stats && s.stats.length > 0 ? 4.0 : 2.4;
          slide.addShape('rect', {
            x: 0.7,
            y: bulletsY,
            w: 11.9,
            h: 6.75 - bulletsY,
            fill: { color: '1E293B' },
            line: { color: '334155', width: 1 },
          });
          slide.addText(
            s.bullets.map((b) => ({ text: b, options: { bullet: true, breakLine: true } })),
            {
              x: 0.95,
              y: bulletsY + 0.25,
              w: 11.4,
              h: 6.75 - bulletsY - 0.45,
              fontSize: 13,
              color: 'E2E8F0',
              valign: 'top',
              paraSpaceAfter: 12,
              fontFace: 'Arial',
            }
          );
        }

        // Footer
        slide.addText('Alvi Group · Architecture, Cost Engineering & Marketplace Platform', {
          x: 0.7,
          y: 7.0,
          w: 8.5,
          h: 0.28,
          fontSize: 9,
          color: '64748B',
          fontFace: 'Arial',
        });
        slide.addText('sgouse14@gmail.com · +91 80739 47241', {
          x: 9.2,
          y: 7.0,
          w: 3.45,
          h: 0.28,
          fontSize: 9,
          align: 'right',
          color: '64748B',
          fontFace: 'Arial',
        });

        if (s.speakerNotes) {
          slide.addNotes(s.speakerNotes);
        }
      });

      await pres.writeFile({ fileName: 'Alvi_Group_Platform_Presentation.pptx' });
      notify('Downloaded Alvi_Group_Platform_Presentation.pptx successfully.');
    } catch (err) {
      notify(
        err instanceof Error
          ? `Could not export PowerPoint: ${err.message}`
          : 'Could not export PowerPoint file.'
      );
    } finally {
      setIsExportingPptx(false);
    }
  };

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const renderSlideContent = (slide: PresentationSlide, index: number, total: number, compact = false) => {
    const slideIcon =
      index === 0
        ? Compass
        : index === 2
        ? Building2
        : index === 3
        ? Calculator
        : index === 4
        ? Layers
        : index === 5
        ? Store
        : index === 6
        ? Sparkles
        : index === 7
        ? Home
        : ShieldCheck;
    const SlideIcon = slideIcon;

    return (
      <div
        className={`w-full bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between overflow-hidden ${
          compact ? 'p-4 text-xs' : 'p-6 sm:p-8 lg:p-10 min-h-[520px]'
        }`}
      >
        {/* Top Accent Strip & Slide Header */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-400 flex items-center justify-center shrink-0">
                <SlideIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-amber-400 tracking-wide">
                  {slide.kicker}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  Alvi Group Platform Deck
                </div>
              </div>
            </div>
            <div className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
              Slide {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </div>
          </div>

          {/* Headline & Subtitle */}
          <div className="space-y-2 max-w-4xl">
            <h2
              className={`font-bold text-white tracking-tight leading-tight ${
                slide.layout === 'cover'
                  ? 'text-2xl sm:text-3xl lg:text-4xl'
                  : 'text-xl sm:text-2xl lg:text-3xl'
              }`}
            >
              {slide.title}
            </h2>
            <p className="text-xs sm:text-sm lg:text-base text-slate-300 leading-relaxed">
              {slide.subtitle}
            </p>
          </div>
        </div>

        {/* Slide Body by Layout */}
        <div className="my-6 flex-1 flex flex-col justify-center space-y-5">
          {slide.stats && slide.stats.length > 0 && (
            <div
              className={`grid gap-3 ${
                slide.stats.length === 3
                  ? 'grid-cols-1 sm:grid-cols-3'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
              }`}
            >
              {slide.stats.map((st, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1"
                >
                  <div className="text-xs text-slate-400">{st.label}</div>
                  <div className="text-lg sm:text-xl font-bold text-amber-400 tabular-nums truncate">
                    {st.value}
                  </div>
                  {st.sublabel && (
                    <div className="text-[11px] text-slate-400 truncate">{st.sublabel}</div>
                  )}
                </div>
              ))}
            </div>
          )}

          {slide.layout === 'split' && slide.secondaryBullets ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-amber-300">
                  {slide.id.includes('portals') ? 'Realstate Media (1 Jan 2027) & Zero-Broker (2028)' : 'Industry Friction Points'}
                </h3>
                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-200">
                  {slide.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-xl bg-slate-950 border border-emerald-500/35 space-y-3">
                <h3 className="text-sm font-bold text-emerald-400">
                  {slide.secondaryTitle || 'Alvi Group Solution'}
                </h3>
                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-200">
                  {slide.secondaryBullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : slide.table ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm text-left">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-900/70 text-amber-300">
                        {slide.table.headers.map((h, i) => (
                          <th key={i} className="py-3 px-4 font-semibold whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {slide.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-slate-900/40">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-2.5 px-4 tabular-nums ${
                                cIdx === 0 ? 'font-semibold text-white' : 'text-slate-300'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                  {slide.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <ul className="space-y-3 text-xs sm:text-sm lg:text-base text-slate-200">
                {slide.bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-3 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-1 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Slide Footer */}
        <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>Alvi Group · Architecture, Cost Engineering &amp; Marketplace Platform</span>
          <span className="font-mono">sgouse14@gmail.com · +91 80739 47241</span>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Standalone Presentation Toolbar */}
      <header className="h-14 border-b border-slate-800 bg-slate-900/95 backdrop-blur px-4 lg:px-6 flex items-center justify-between gap-3 shrink-0 sticky top-0 z-30 print:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <button
            id="btn-presentation-back"
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Platform</span>
          </button>

          <div className="min-w-0 hidden sm:block">
            <div className="text-sm font-bold text-white truncate">
              Platform PowerPoint Presentation
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              {slides.length} slides · Live data synced from {activeProject?.name || 'workspace'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            id="btn-presentation-sync"
            type="button"
            onClick={handleResetSlides}
            title="Sync slides with live workspace numbers"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Sync Live Data</span>
          </button>

          <button
            id="btn-presentation-edit"
            type="button"
            onClick={() => setIsEditingSlide((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              isEditingSlide
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEditingSlide ? 'Done Editing' : 'Edit Slide'}</span>
          </button>

          <button
            id="btn-presentation-print"
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-slate-300" />
            <span className="hidden lg:inline">Print / PDF</span>
          </button>

          <button
            id="btn-presentation-present"
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 text-emerald-400" />
            <span>Present</span>
          </button>

          <button
            id="btn-presentation-download-pptx"
            type="button"
            onClick={handleExportPptx}
            disabled={isExportingPptx}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            {isExportingPptx ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Generating .pptx...</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                <span>Download PowerPoint (.pptx)</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {statusNotice && (
        <div className="max-w-7xl mx-auto w-full px-4 lg:px-6 pt-3 print:hidden">
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{statusNotice}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Studio Body: Left Slide Sorter + Center Slide Stage (+ Optional Editor) */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 print:hidden">
        {/* Left Slide Sorter Rail */}
        <aside className="lg:col-span-3 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">
              Slide Deck ({slides.length})
            </span>
            <button
              id="btn-presentation-add-slide"
              type="button"
              onClick={handleAddCustomSlide}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Slide</span>
            </button>
          </div>

          <div className="space-y-2 max-h-[68vh] overflow-y-auto pr-1">
            {slides.map((s, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <div
                  key={s.id}
                  className={`rounded-xl border transition-colors p-3 space-y-1 ${
                    isSelected
                      ? 'bg-slate-900 border-amber-400/70'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      className="text-left min-w-0 flex-1 space-y-0.5"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-mono">
                        <span className={isSelected ? 'text-amber-400 font-semibold' : 'text-slate-500'}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-slate-400 truncate">{s.kicker}</span>
                      </div>
                      <div className="text-xs font-semibold text-white line-clamp-2">
                        {s.title}
                      </div>
                    </button>

                    {s.isCustom && slides.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSlide(s.id)}
                        title="Remove custom slide"
                        className="p-1 rounded text-slate-500 hover:text-rose-400 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Interactive Slide Stage */}
        <section className="lg:col-span-9 space-y-4">
          {renderSlideContent(currentSlide, safeIndex, slides.length)}

          {/* Slide Navigation & Speaker Notes Controls */}
          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                disabled={safeIndex <= 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white font-medium"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
              <span className="text-slate-400 font-mono tabular-nums px-2">
                {safeIndex + 1} / {slides.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                disabled={safeIndex >= slides.length - 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white font-medium"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSpeakerNotes((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
              >
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                <span>{showSpeakerNotes ? 'Hide Speaker Notes' : 'Show Speaker Notes'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
              >
                <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Fullscreen</span>
              </button>
            </div>
          </div>

          {/* Speaker Notes Box */}
          {showSpeakerNotes && !isEditingSlide && (
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5 text-xs">
              <div className="font-semibold text-amber-400">Speaker Notes</div>
              <p className="text-slate-300 leading-relaxed">{currentSlide.speakerNotes}</p>
            </div>
          )}

          {/* Inline Slide Editor */}
          {isEditingSlide && (
            <div className="p-5 rounded-xl bg-slate-900 border border-amber-500/40 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-amber-300">
                  Edit Slide {safeIndex + 1} Content
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditingSlide(false)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                >
                  Close Editor
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Slide Kicker</label>
                  <input
                    type="text"
                    value={currentSlide.kicker}
                    onChange={(e) => updateCurrentSlide({ kicker: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">Slide Headline</label>
                  <input
                    type="text"
                    value={currentSlide.title}
                    onChange={(e) => updateCurrentSlide({ title: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={currentSlide.subtitle}
                  onChange={(e) => updateCurrentSlide({ subtitle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">
                  Key Points (one per line)
                </label>
                <textarea
                  rows={4}
                  value={currentSlide.bullets.join('\n')}
                  onChange={(e) =>
                    updateCurrentSlide({
                      bullets: e.target.value.split('\n').filter((line) => line.trim().length > 0),
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Speaker Notes</label>
                <textarea
                  rows={2}
                  value={currentSlide.speakerNotes}
                  onChange={(e) => updateCurrentSlide({ speakerNotes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Print-Only Full Multi-Slide Handout */}
      <div className="hidden print:block p-6 space-y-8 bg-white text-slate-900">
        {slides.map((s, idx) => (
          <div key={s.id} className="break-after-page">
            {renderSlideContent(s, idx, slides.length)}
          </div>
        ))}
      </div>

      {/* Fullscreen Presenter Overlay */}
      {isFullscreen && (
        <div
          id="presentation-fullscreen-overlay"
          className="fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between p-4 sm:p-8 overflow-y-auto print:hidden"
        >
          <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-3 pb-3 text-xs">
            <div className="flex items-center gap-3 text-slate-400 font-mono tabular-nums">
              <span className="text-amber-400 font-semibold">Presenter Mode</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatTimer(elapsedSeconds)}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Slide {safeIndex + 1} of {slides.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSpeakerNotes((v) => !v)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium"
              >
                {showSpeakerNotes ? 'Hide Notes' : 'Notes'}
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit (Esc)</span>
              </button>
            </div>
          </div>

          <div className="max-w-6xl mx-auto w-full flex-1 flex flex-col justify-center gap-4">
            {renderSlideContent(currentSlide, safeIndex, slides.length)}

            {showSpeakerNotes && (
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300">
                <strong className="text-amber-400 mr-2">Notes:</strong>
                {currentSlide.speakerNotes}
              </div>
            )}
          </div>

          <div className="max-w-6xl mx-auto w-full pt-4 flex items-center justify-between gap-3 text-xs">
            <button
              type="button"
              onClick={goPrev}
              disabled={safeIndex <= 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white font-medium"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-1.5 overflow-x-auto max-w-md py-1">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === safeIndex ? 'w-6 bg-amber-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={goNext}
              disabled={safeIndex >= slides.length - 1}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlatformPresentationView;
