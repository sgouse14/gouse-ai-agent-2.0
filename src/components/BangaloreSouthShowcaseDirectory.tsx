import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  MapPin,
  Phone,
  Search,
  CheckCircle2,
  HardHat,
  PenTool,
  Package,
  Sofa,
  Lamp,
  Star,
  MessageCircle,
  ExternalLink,
  Map as MapIcon,
  Navigation,
} from 'lucide-react';
import {
  SOUTH_INDIA_3000_CONTACTS,
  SOUTH_INDIA_REGION_LABELS,
  detectSouthIndiaRegion,
} from '../data/southIndiaDirectory';
import { INITIAL_PROFESSIONALS } from '../data/initialData';
import { PROJECT_MEDIA, AVATARS } from '../utils/mediaAssets';
import {
  BangaloreSouthGoogleMap,
  MapPartnerPin,
} from './BangaloreSouthGoogleMap';
import {
  LatLngPoint,
  buildGoogleMapsSearchUrl,
  resolveSouthIndiaCoords,
} from '../utils/southIndiaGeo';

export type DirectoryCategory =
  | 'all'
  | 'architect'
  | 'builder'
  | 'material_supplier'
  | 'interior_designer'
  | 'interior_supplier';

export interface CuratedPartner {
  id: string;
  name: string;
  leadName: string;
  category: Exclude<DirectoryCategory, 'all'>;
  categoryLabel: string;
  city: string;
  address: string;
  coords: LatLngPoint;
  regionGroup: 'bangalore' | 'karnataka' | 'tamil_nadu' | 'telangana' | 'andhra' | 'kerala';
  coverage: string;
  services: string;
  rateHint: string;
  rating: number;
  projectsCount: number;
  experienceYears: number;
  phone: string;
  secondaryPhone?: string;
  avatar: string;
  coverImage: string;
  featured?: boolean;
  feedSearchKey?: string;
}

export const CURATED_BLR_SOUTH_PARTNERS: CuratedPartner[] = [
  {
    id: 'curated-alvi-company',
    name: "ALVI's Architecture, Interior Designers & Construction Company",
    leadName: 'Ar. & Er. Alvi Design-Build Board',
    category: 'architect',
    categoryLabel: 'Architecture · Interiors · Construction',
    city: 'Yeshwanthpur Industrial Suburb, Mahalakshmi Layout, Bangalore',
    address:
      'House 30, 2nd Cross Rd, near Raksha Multi Speciality Hospital, JB Kaval, Yeshwanthpur Industrial Suburb, Mahalakshmi Layout, Bengaluru, Karnataka 560096',
    coords: { lat: 13.0159, lng: 77.5481 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore Metro, Mysore, Chennai, Hyderabad & Kochi',
    services:
      'Architectural Design & BIM, Bespoke Luxury Interiors, Modular Joinery, Turnkey Villa & Commercial Civil Construction (IS 456 / BOQ Fixed-Price)',
    rateHint: 'Design ₹115/sq.ft · Turnkey ₹2,190/sq.ft',
    rating: 4.9,
    projectsCount: 168,
    experienceYears: 18,
    phone: '+91 94489 49831',
    secondaryPhone: '+91 94803 16424',
    avatar: AVATARS.principal,
    coverImage: PROJECT_MEDIA.duskVillaCampaign,
    featured: true,
    feedSearchKey: 'ALVI',
  },
  {
    id: 'curated-mindspace-arch',
    name: 'Mindspace & Biome Ecological Architects',
    leadName: 'Ar. Sanjay Mohe & Partner Desk',
    category: 'architect',
    categoryLabel: 'Top Architect · Bangalore',
    city: 'Richmond Town & Jayamahal, Bangalore',
    address: '17/1, Residency Rd, Shanthala Nagar, Richmond Town, Bengaluru 560025',
    coords: { lat: 12.9659, lng: 77.6012 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Karnataka & South India',
    services:
      'Bioclimatic Villas, Co-Living & Institutional Campuses, BBMP Sanction Drawings, GFC Working Sets & Rainwater Architecture',
    rateHint: '₹125 / sq.ft Design',
    rating: 4.9,
    projectsCount: 140,
    experienceYears: 28,
    phone: '+91 80 2224 8192',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.builderProj2,
    featured: true,
    feedSearchKey: 'Architect',
  },
  {
    id: 'curated-coromandel-arch',
    name: 'Coromandel & Deccan Spatial Architects',
    leadName: 'Ar. Vikramaditya Sundaram',
    category: 'architect',
    categoryLabel: 'Top Architect · Chennai & Hyderabad',
    city: 'Anna Salai, Chennai & Jubilee Hills, Hyderabad',
    address: '412 Anna Salai, Teynampet, Chennai, Tamil Nadu 600018',
    coords: { lat: 13.0467, lng: 80.2512 },
    regionGroup: 'tamil_nadu',
    coverage: 'Chennai, Coimbatore, Hyderabad & Bangalore',
    services:
      'High-Rise Towers, Courtyard Residences, IGBC Platinum Masterplans & Parametric Facade Detailing',
    rateHint: '₹110 / sq.ft Design',
    rating: 4.8,
    projectsCount: 142,
    experienceYears: 20,
    phone: '+91 44 2815 6420',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.mantriTower,
    feedSearchKey: 'Coromandel',
  },
  {
    id: 'curated-shankar-builders',
    name: 'Shankar Builders & Southern Turnkey Infra',
    leadName: 'Er. Shankar Narayanan',
    category: 'builder',
    categoryLabel: 'Top Builder · Bangalore & Mysore',
    city: 'Bellandur ORR, Bangalore & VV Mohalla, Mysore',
    address: '88 Outer Ring Rd, Bellandur, Bengaluru, Karnataka 560103',
    coords: { lat: 12.9279, lng: 77.6762 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore Metro, Mysore & South Karnataka',
    services:
      'Turnkey Villa Construction, Automated Batching Plant RMC, Pre-Cast Concrete, G+4 Residential & Commercial EPC',
    rateHint: '₹2,120 / sq.ft Turnkey',
    rating: 4.9,
    projectsCount: 118,
    experienceYears: 19,
    phone: '+91 98455 67890',
    avatar: AVATARS.structuralEngineer,
    coverImage: PROJECT_MEDIA.builderProj1,
    featured: true,
    feedSearchKey: 'Shankar',
  },
  {
    id: 'curated-southern-skyline-epc',
    name: 'Southern Skyline Builders & Civil Erectors',
    leadName: 'Er. Mahendra Reddy',
    category: 'builder',
    categoryLabel: 'Top Builder · Hyderabad & Chennai',
    city: 'Madhapur, Hyderabad & Guindy, Chennai',
    address: 'Plot 64, Hi-Tech City Main Rd, Madhapur, Hyderabad 500081',
    coords: { lat: 17.4486, lng: 78.3908 },
    regionGroup: 'telangana',
    coverage: 'Telangana, Andhra Pradesh, Tamil Nadu & Bangalore',
    services:
      'Post-Tensioned Commercial Slabs, Aluminum Formwork Housing, Basement Shoring & Turnkey Institutional Contracts',
    rateHint: '₹2,050 / sq.ft Civil + EPC',
    rating: 4.8,
    projectsCount: 96,
    experienceYears: 17,
    phone: '+91 40 2311 8840',
    avatar: AVATARS.structuralEngineer,
    coverImage: PROJECT_MEDIA.builderProj3,
    feedSearchKey: 'Skyline',
  },
  {
    id: 'curated-alvi-interiors',
    name: "ALVI's Luxury Interiors & Bespoke Joinery Studio",
    leadName: 'ID. Farhan Alvi & Studio Team',
    category: 'interior_designer',
    categoryLabel: 'Top Interior Designer · Bangalore & South',
    city: 'Mahalakshmi Layout & Yeshwanthpur, Bangalore',
    address:
      'House 30, 2nd Cross Rd, near Raksha Multi Speciality Hospital, JB Kaval, Yeshwanthpur Industrial Suburb, Mahalakshmi Layout, Bengaluru, Karnataka 560096',
    coords: { lat: 13.0161, lng: 77.5484 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Hyderabad, Chennai & Kochi',
    services:
      'Fluted Oak Wall Cladding, Statuario Quartz Kitchens, Wardrobe Joinery, 2700K Magnetic Lighting & Acoustic False Ceilings',
    rateHint: '₹1,620 / sq.ft Turnkey Interiors',
    rating: 4.9,
    projectsCount: 134,
    experienceYears: 15,
    phone: '+91 94803 16424',
    secondaryPhone: '+91 94489 49831',
    avatar: AVATARS.principal,
    coverImage: PROJECT_MEDIA.luxuryInteriorLiving,
    featured: true,
    feedSearchKey: 'ALVI',
  },
  {
    id: 'curated-vastu-interiors',
    name: 'Studio Vastu & Malabar Interior Atelier',
    leadName: 'Ar. Ananya Nair',
    category: 'interior_designer',
    categoryLabel: 'Top Interior Designer · Bangalore & Kochi',
    city: 'Kakkanad, Kochi & Indiranagar, Bangalore',
    address: 'Infopark Expy, Kakkanad, Kochi, Kerala 682030',
    coords: { lat: 10.0159, lng: 76.3419 },
    regionGroup: 'kerala',
    coverage: 'Bangalore, Kochi, Trivandrum & Coimbatore',
    services:
      'Biophilic Teak Interiors, Courtyard Lighting, Cane & Travertine Custom Furniture, Modular Villa Fit-Outs',
    rateHint: '₹1,650 / sq.ft Fit-Out',
    rating: 4.8,
    projectsCount: 89,
    experienceYears: 12,
    phone: '+91 98801 44510',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.pgDining,
    feedSearchKey: 'Vastu',
  },
  {
    id: 'curated-southcity-steel',
    name: 'South City TMT Steel & UltraTech Cement Hub',
    leadName: 'Sri Nagaraj & Logistics Desk',
    category: 'material_supplier',
    categoryLabel: 'Top Material Supplier · Steel & Cement',
    city: 'Kalasipalyam & Peenya, Bangalore',
    address: 'Steel Market Complex, Kalasipalyam, Bengaluru 560002',
    coords: { lat: 12.9592, lng: 77.575 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Hosur, Chennai, Tumakuru & Mysore',
    services:
      'Tata Tiscon & JSW Neosteel Fe-550D TMT Rebars, Cut & Bend Bar Yards, UltraTech & ACC OPC 53 / PPC Cement, M25–M40 RMC',
    rateHint: '₹67/kg Steel · ₹365/bag Cement',
    rating: 4.9,
    projectsCount: 540,
    experienceYears: 26,
    phone: '+91 80 2670 4455',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.siteRccFraming,
    featured: true,
    feedSearchKey: 'South City',
  },
  {
    id: 'curated-panther-steel-peenya',
    name: 'Panther Steel & Rebar Logistics (Peenya Master Yard)',
    leadName: 'Er. Praveen Kulkarni',
    category: 'material_supplier',
    categoryLabel: 'Top Material Supplier · Fe-550D Steel',
    city: 'Peenya Industrial Area, Bangalore',
    address: 'Yard 4-A, Peenya 2nd Stage, Tumkur Rd, Bengaluru 560058',
    coords: { lat: 13.0285, lng: 77.5197 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Chennai, Hyderabad & Tumakuru',
    services:
      'Jindal Panther Fe-550D TMT Rebars, Panther CRS Coastal Steel, Ultrasonic Testing & Same-Day Crane Unloading',
    rateHint: '₹66.5/kg Steel · Direct Mill Rate',
    rating: 5.0,
    projectsCount: 780,
    experienceYears: 24,
    phone: '+91 80 2836 1200',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.builderProj3,
    feedSearchKey: 'Steel',
  },
  {
    id: 'curated-terracraft-materials',
    name: 'TerraCraft Eco-Materials & AAC Blocks Yard',
    leadName: 'Er. Ramesh Babu',
    category: 'material_supplier',
    categoryLabel: 'Top Material Supplier · Hyderabad, BLR & CBE',
    city: 'Nacharam, Hyderabad & Hoskote, Bangalore',
    address: 'Plot 14-B, IDA Nacharam Industrial Area, Hyderabad 500076',
    coords: { lat: 17.4326, lng: 78.5546 },
    regionGroup: 'telangana',
    coverage: 'Hyderabad, Bangalore, Coimbatore, Vijayawada & Vizag',
    services:
      'AAC Lightweight Blocks, Block Joint Adhesive, VSI Washed M-Sand, Terracotta Rainscreen Louvers & Limestone Plasters',
    rateHint: '₹3,950 / m³ AAC · ₹920 / ton M-Sand',
    rating: 4.9,
    projectsCount: 310,
    experienceYears: 13,
    phone: '+91 40 6789 0123',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.builderProj1,
    feedSearchKey: 'TerraCraft',
  },
  {
    id: 'curated-deccan-interior-ply-hub',
    name: 'Deccan Marine Ply, Veneer & Hettich Hardware Mart',
    leadName: 'Sri Harish Gowda',
    category: 'interior_supplier',
    categoryLabel: 'Top Interior Supplier · Boards & Hardware',
    city: 'Rajajinagar & Mysore Belt, Bangalore',
    address: 'Dr Rajkumar Rd, Industrial Town, Rajajinagar, Bengaluru 560010',
    coords: { lat: 12.9915, lng: 77.5528 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Mysore, Thrissur, Chennai & Hyderabad',
    services:
      'Century & Greenply IS:710 BWR Marine Plywood, HDHMR Boards, Burmese Teak & Walnut Veneers, Merino Laminates, Hettich & Blum Fittings',
    rateHint: '₹118/sq.ft BWR Ply · Wholesale Hardware',
    rating: 4.9,
    projectsCount: 425,
    experienceYears: 21,
    phone: '+91 98450 88712',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.modularQuartzKitchen,
    featured: true,
    feedSearchKey: 'Ply',
  },
  {
    id: 'curated-jigani-stone-lighting-sup',
    name: 'Deccan Quartz, Italian Marble & LumenCraft Interior Supply',
    leadName: 'Sri Vivek Kamath',
    category: 'interior_supplier',
    categoryLabel: 'Top Interior Supplier · Stone, Bath & Lighting',
    city: 'Jigani Granite Hub, Bangalore',
    address: 'Plot 29, KIADB Granite & Stone Belt, Jigani, Bengaluru 560105',
    coords: { lat: 12.7824, lng: 77.6416 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Chennai, Kochi, Hyderabad & Goa',
    services:
      'Bookmatched Statuario Quartz, Italian Travertine Slabs, Kohler & Jaquar Sanitaryware, 2700K Magnetic Track Lights & Toughened Glass',
    rateHint: '₹240/sq.ft Marble · Wholesale Lighting',
    rating: 4.8,
    projectsCount: 378,
    experienceYears: 16,
    phone: '+91 98862 55310',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.pgBathroom,
    featured: true,
    feedSearchKey: 'Stone',
  },
];

interface BangaloreSouthShowcaseDirectoryProps {
  initialSearchQuery?: string;
  onFilterFeedByPartner: (query: string) => void;
  onInquirePartner: (
    partnerName: string,
    location: string,
    rateHint: string,
    categoryLabel: string,
    partnerPhone?: string
  ) => void;
}

const normalizeDigits = (val: string) => val.replace(/\D/g, '');

export const BangaloreSouthShowcaseDirectory: React.FC<
  BangaloreSouthShowcaseDirectoryProps
> = ({ initialSearchQuery, onFilterFeedByPartner, onInquirePartner }) => {
  const [categoryFilter, setCategoryFilter] = useState<DirectoryCategory>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery || '');
  const [visibleLimit, setVisibleLimit] = useState(18);
  const [showGoogleMap, setShowGoogleMap] = useState(true);
  const [selectedPinId, setSelectedPinId] = useState<string | null>('curated-alvi-company');
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQuery(initialSearchQuery);
      setShowGoogleMap(true);
    }
  }, [initialSearchQuery]);

  const filteredCurated = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = normalizeDigits(q);
    return CURATED_BLR_SOUTH_PARTNERS.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (regionFilter !== 'all') {
        const matchDirect = p.regionGroup === regionFilter;
        const matchCoverage =
          regionFilter === 'bangalore'
            ? p.coverage.toLowerCase().includes('bangalore')
            : regionFilter === 'tamil_nadu'
            ? p.coverage.toLowerCase().includes('chennai') ||
              p.coverage.toLowerCase().includes('coimbatore')
            : regionFilter === 'telangana'
            ? p.coverage.toLowerCase().includes('hyderabad')
            : regionFilter === 'kerala'
            ? p.coverage.toLowerCase().includes('kochi')
            : regionFilter === 'karnataka'
            ? p.coverage.toLowerCase().includes('mysore') ||
              p.coverage.toLowerCase().includes('karnataka')
            : false;
        if (!matchDirect && !matchCoverage) return false;
      }
      if (!q) return true;
      const phoneMatch =
        qDigits.length >= 3 &&
        (normalizeDigits(p.phone).includes(qDigits) ||
          normalizeDigits(p.secondaryPhone || '').includes(qDigits));
      return (
        phoneMatch ||
        p.phone.toLowerCase().includes(q) ||
        (p.secondaryPhone || '').toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.leadName.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.services.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.coverage.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, regionFilter, searchQuery]);

  const regionalNetworkPartners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = normalizeDigits(q);
    // Exclude user's own personal profile (prof-01 / 8073947241) so only partner numbers show
    const combined = [...INITIAL_PROFESSIONALS, ...SOUTH_INDIA_3000_CONTACTS].filter(
      (prof) => prof.id !== 'prof-01' && !normalizeDigits(prof.phone).includes('8073947241')
    );

    return combined.filter((prof) => {
      const region = detectSouthIndiaRegion(prof.location);
      if (region === 'other') return false;
      if (regionFilter !== 'all' && region !== regionFilter) return false;

      const lowerServices = (prof.services + ' ' + prof.company).toLowerCase();
      const isInteriorDesign =
        prof.professionalType === 'architect' &&
        (lowerServices.includes('interior') || lowerServices.includes('millwork'));
      const isInteriorSupply =
        prof.professionalType === 'material_supplier' &&
        (lowerServices.includes('plywood') ||
          lowerServices.includes('veneer') ||
          lowerServices.includes('laminate') ||
          lowerServices.includes('quartz') ||
          lowerServices.includes('marble') ||
          lowerServices.includes('lighting') ||
          lowerServices.includes('sanitaryware') ||
          lowerServices.includes('bath') ||
          lowerServices.includes('paint') ||
          lowerServices.includes('glass'));

      if (categoryFilter === 'architect' && prof.professionalType !== 'architect') return false;
      if (categoryFilter === 'builder' && prof.professionalType !== 'builder') return false;
      if (categoryFilter === 'material_supplier' && prof.professionalType !== 'material_supplier') {
        return false;
      }
      if (
        categoryFilter === 'interior_designer' &&
        !isInteriorDesign &&
        !lowerServices.includes('fit-out')
      ) {
        return false;
      }
      if (categoryFilter === 'interior_supplier' && !isInteriorSupply) return false;

      if (!q) return true;
      const phoneMatch = qDigits.length >= 3 && normalizeDigits(prof.phone).includes(qDigits);
      return (
        phoneMatch ||
        prof.phone.toLowerCase().includes(q) ||
        prof.company.toLowerCase().includes(q) ||
        prof.name.toLowerCase().includes(q) ||
        prof.location.toLowerCase().includes(q) ||
        (prof.address || '').toLowerCase().includes(q) ||
        prof.services.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, regionFilter, searchQuery]);

  // Build pins for Google Map from both curated leaders and top filtered regional partners
  const mapPins: MapPartnerPin[] = useMemo(() => {
    const curatedPins: MapPartnerPin[] = filteredCurated.map((p) => ({
      id: p.id,
      name: p.name,
      categoryLabel: p.categoryLabel,
      categoryType: p.category,
      city: p.city,
      address: p.address,
      phone: p.phone,
      secondaryPhone: p.secondaryPhone,
      rateHint: p.rateHint,
      position: p.coords,
      featured: true,
    }));

    const regionalSlice = regionalNetworkPartners.slice(0, 24).map((prof, idx) => {
      const lowerServices = (prof.services + ' ' + prof.company).toLowerCase();
      const catType: MapPartnerPin['categoryType'] =
        prof.professionalType === 'architect'
          ? lowerServices.includes('interior')
            ? 'interior_designer'
            : 'architect'
          : prof.professionalType === 'builder'
          ? 'builder'
          : lowerServices.includes('plywood') ||
            lowerServices.includes('quartz') ||
            lowerServices.includes('marble') ||
            lowerServices.includes('lighting') ||
            lowerServices.includes('sanitaryware')
          ? 'interior_supplier'
          : 'material_supplier';

      const catLabel =
        catType === 'architect'
          ? 'Architect'
          : catType === 'builder'
          ? 'Builder & Civil'
          : catType === 'interior_designer'
          ? 'Interior Designer'
          : catType === 'interior_supplier'
          ? 'Interior Supplier'
          : 'Material Supplier';

      return {
        id: prof.id,
        name: prof.company,
        categoryLabel: `${catLabel} · ${prof.location}`,
        categoryType: catType,
        city: prof.location,
        address: prof.address || prof.location,
        phone: prof.phone,
        rateHint: `★ ${prof.rating} · ${prof.completedProjects} Projects`,
        position: resolveSouthIndiaCoords(prof.location, idx + 1),
        featured: false,
      };
    });

    return [...curatedPins, ...regionalSlice];
  }, [filteredCurated, regionalNetworkPartners]);

  const handleFocusOnGoogleMap = (pinId: string) => {
    setShowGoogleMap(true);
    setSelectedPinId(pinId);
    setTimeout(() => {
      mapContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const alviSpotlight = CURATED_BLR_SOUTH_PARTNERS[0];

  const categoryButtons: Array<{
    id: DirectoryCategory;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'all', label: 'All Top Partners', icon: Building2 },
    { id: 'architect', label: 'Top Architects', icon: PenTool },
    { id: 'builder', label: 'Top Builders', icon: HardHat },
    { id: 'material_supplier', label: 'Material Suppliers', icon: Package },
    { id: 'interior_designer', label: 'Interior Designers', icon: Sofa },
    { id: 'interior_supplier', label: 'Interior Suppliers', icon: Lamp },
  ];

  return (
    <div id="blr-south-partners-directory" className="space-y-6 text-slate-100">
      {/* Spotlight Card: ALVI's Architecture, Interior Designers & Construction Company */}
      <section className="rounded-2xl bg-slate-900 border border-amber-500/40 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[220px] bg-slate-950">
            <img
              src={alviSpotlight.coverImage}
              alt={alviSpotlight.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono text-amber-300 uppercase">
                  Featured Design-Build Partner · BLR &amp; South India
                </p>
                <p className="text-sm font-bold text-white">{alviSpotlight.city}</p>
              </div>
              <span className="text-xs font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                ★ {alviSpotlight.rating} ({alviSpotlight.projectsCount} Projects)
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-semibold text-amber-300">Flagship Partner Spotlight</span>
                <span aria-hidden="true">·</span>
                <span>{alviSpotlight.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{alviSpotlight.experienceYears} Years</span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                {alviSpotlight.name}
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {alviSpotlight.services}. Serving {alviSpotlight.coverage}.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block mb-1">Indicative Pricing</span>
                  <span className="font-semibold text-emerald-400 tabular-nums">
                    {alviSpotlight.rateHint}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">Office Address</span>
                  <span
                    className="font-medium text-slate-200 leading-snug block"
                    title={alviSpotlight.address}
                  >
                    {alviSpotlight.address}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block mb-1">Direct Office Numbers</span>
                  <div className="flex flex-col gap-1 font-semibold tabular-nums">
                    <a
                      href={`tel:${alviSpotlight.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200 hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5 shrink-0" />
                      <span>{alviSpotlight.phone}</span>
                    </a>
                    {alviSpotlight.secondaryPhone && (
                      <a
                        href={`tel:${alviSpotlight.secondaryPhone.replace(/\s+/g, '')}`}
                        className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>{alviSpotlight.secondaryPhone}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() =>
                  onInquirePartner(
                    alviSpotlight.name,
                    alviSpotlight.address,
                    alviSpotlight.rateHint,
                    alviSpotlight.categoryLabel,
                    alviSpotlight.phone
                  )
                }
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Inquire with ALVI&apos;s</span>
              </button>
              <button
                type="button"
                onClick={() => handleFocusOnGoogleMap(alviSpotlight.id)}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Pin on Google Map</span>
              </button>
              <a
                href={buildGoogleMapsSearchUrl(alviSpotlight.name, alviSpotlight.address)}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition"
              >
                <Navigation className="w-3.5 h-3.5 text-sky-400" />
                <span>Directions</span>
              </a>
              <button
                type="button"
                onClick={() => onFilterFeedByPartner('ALVI')}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>View Posts</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Toolbar: Live Search + Region Select + Google Map Toggle + Category Bar */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white">
              Bangalore &amp; South India Partner Directory
            </h3>
            <p className="text-xs text-slate-400 tabular-nums">
              {filteredCurated.length} featured leaders · {regionalNetworkPartners.length.toLocaleString()} verified partners with direct office numbers
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
            <div className="relative flex-1 min-w-[200px] sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="input-blr-south-search"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleLimit(18);
                }}
                placeholder="Search firm, ALVI's, city, phone, TMT, ply..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-lg pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by South India region"
              value={regionFilter}
              onChange={(e) => {
                setRegionFilter(e.target.value);
                setVisibleLimit(18);
              }}
              className="bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none"
            >
              {Object.entries(SOUTH_INDIA_REGION_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            <button
              id="btn-toggle-realstate-google-map"
              type="button"
              onClick={() => setShowGoogleMap((v) => !v)}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                showGoogleMap
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>{showGoogleMap ? 'Hide Map' : 'Google Map'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 border-t border-slate-800/80 pt-3">
          {categoryButtons.map((cb) => {
            const Icon = cb.icon;
            const active = categoryFilter === cb.id;
            return (
              <button
                key={cb.id}
                type="button"
                onClick={() => {
                  setCategoryFilter(cb.id);
                  setVisibleLimit(18);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cb.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Google Map synchronized with Live Search & Filters */}
      {showGoogleMap && (
        <div ref={mapContainerRef}>
          <BangaloreSouthGoogleMap
            pins={mapPins}
            selectedPinId={selectedPinId}
            onSelectPin={setSelectedPinId}
            regionFilter={regionFilter}
            onInquirePin={(pin) =>
              onInquirePartner(
                pin.name,
                pin.city,
                pin.rateHint || 'Direct Partner Quote',
                pin.categoryLabel,
                pin.phone
              )
            }
          />
        </div>
      )}

      {/* Curated Top Featured Firms & Suppliers */}
      {filteredCurated.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-white tabular-nums">
              Featured Bangalore &amp; South India Leaders ({filteredCurated.length})
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredCurated.map((partner) => (
              <article
                key={partner.id}
                className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-36 bg-slate-950 overflow-hidden">
                    <img
                      src={partner.coverImage}
                      alt={partner.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between gap-2">
                      <span className="text-[11px] font-semibold text-amber-300 truncate">
                        {partner.categoryLabel}
                      </span>
                      <span className="text-[11px] font-bold text-white inline-flex items-center gap-1 tabular-nums shrink-0">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span>{partner.rating}</span>
                      </span>
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-start gap-2.5">
                      <img
                        src={partner.avatar}
                        alt={partner.leadName}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <h5 className="text-sm font-bold text-white leading-snug">
                          {partner.name}
                        </h5>
                        <p className="text-[11px] text-slate-400 truncate flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-sky-400 shrink-0" />
                          <span>{partner.city}</span>
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                      {partner.services}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 tabular-nums gap-2">
                      <span className="text-emerald-400 font-semibold truncate">
                        {partner.rateHint}
                      </span>
                      <span className="shrink-0">{partner.projectsCount} delivered</span>
                    </div>

                    {/* Direct Business Number & Google Map Row */}
                    <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <a
                          href={`tel:${partner.phone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 font-semibold tabular-nums"
                        >
                          <Phone className="w-3.5 h-3.5 shrink-0" />
                          <span>{partner.phone}</span>
                        </a>
                        {partner.secondaryPhone && (
                          <a
                            href={`tel:${partner.secondaryPhone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-semibold tabular-nums"
                          >
                            <span>/ {partner.secondaryPhone}</span>
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleFocusOnGoogleMap(partner.id)}
                        className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-medium whitespace-nowrap shrink-0"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>Pin on Map</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/60 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onInquirePartner(
                        partner.name,
                        partner.city,
                        partner.rateHint,
                        partner.categoryLabel,
                        partner.phone
                      )
                    }
                    className="flex-1 py-1.5 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold whitespace-nowrap transition"
                  >
                    Inquire / Quote
                  </button>
                  <a
                    href={buildGoogleMapsSearchUrl(partner.name, partner.address)}
                    target="_blank"
                    rel="noreferrer"
                    className="py-1.5 px-2.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-emerald-400 text-emerald-300 text-xs font-semibold whitespace-nowrap transition"
                  >
                    Directions
                  </a>
                  {partner.feedSearchKey && (
                    <button
                      type="button"
                      onClick={() => onFilterFeedByPartner(partner.feedSearchKey!)}
                      className="py-1.5 px-2.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 text-amber-300 text-xs font-semibold whitespace-nowrap transition"
                    >
                      Posts
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Full Verified Bangalore & South India Network */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-white tabular-nums">
            Verified Regional Directory ({regionalNetworkPartners.length.toLocaleString()} Listed)
          </h4>
        </div>

        {regionalNetworkPartners.length === 0 ? (
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
            No regional partners match this filter. Try clearing your search or switching region.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {regionalNetworkPartners.slice(0, visibleLimit).map((prof, idx) => {
                const typeLabel =
                  prof.professionalType === 'architect'
                    ? 'Architect & Spatial'
                    : prof.professionalType === 'builder'
                    ? 'Turnkey Builder & Civil'
                    : 'Material & Interior Supply';

                return (
                  <div
                    key={prof.id}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-sky-400 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>{typeLabel}</span>
                        </span>
                        <span className="text-amber-300 font-semibold tabular-nums">
                          ★ {prof.rating} · {prof.completedProjects} proj
                        </span>
                      </div>

                      <h5 className="text-sm font-bold text-white truncate">{prof.company}</h5>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                        <span>{prof.address || prof.location}</span>
                      </p>
                      <p className="text-xs text-slate-300 line-clamp-2">{prof.services}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
                      <a
                        href={`tel:${prof.phone.replace(/\s+/g, '')}`}
                        className="text-emerald-300 hover:text-emerald-200 font-semibold inline-flex items-center gap-1 tabular-nums truncate"
                      >
                        <Phone className="w-3 h-3 shrink-0" />
                        <span>{prof.phone}</span>
                      </a>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {idx < 24 ? (
                          <button
                            type="button"
                            onClick={() => handleFocusOnGoogleMap(prof.id)}
                            className="px-2 py-1 rounded-md bg-slate-950 border border-slate-700 hover:border-emerald-400 text-emerald-300 font-medium whitespace-nowrap transition"
                          >
                            Map
                          </button>
                        ) : (
                          <a
                            href={buildGoogleMapsSearchUrl(prof.company, prof.address || prof.location)}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2 py-1 rounded-md bg-slate-950 border border-slate-700 hover:border-emerald-400 text-emerald-300 font-medium whitespace-nowrap transition"
                          >
                            Map
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onInquirePartner(
                              prof.company,
                              prof.location,
                              'Direct Partner Quote',
                              typeLabel,
                              prof.phone
                            )
                          }
                          className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-700 hover:border-sky-400 text-sky-300 font-semibold whitespace-nowrap transition"
                        >
                          Inquire
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {visibleLimit < regionalNetworkPartners.length && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((v) => v + 18)}
                  className="px-5 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 text-xs font-semibold text-amber-300 transition tabular-nums"
                >
                  Load More Partners ({regionalNetworkPartners.length - visibleLimit} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
};
