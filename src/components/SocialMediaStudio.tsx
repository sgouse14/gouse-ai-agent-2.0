import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Project, SocialMediaItem } from '../types';
import { SocialVirtualTourAndCampaigns } from './SocialVirtualTourAndCampaigns';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Send,
  MapPin,
  MoreHorizontal,
  Plus,
  Search,
  Grid3X3,
  LayoutList,
  Film,
  Compass,
  FileText,
  Check,
  CheckCircle2,
  Copy,
  Phone,
  Mail,
  X,
  ChevronLeft,
  ChevronRight,
  UploadCloud,
  Image as ImageIcon,
  Play,
  ThumbsUp,
  Building2,
  Trash2,
  SlidersHorizontal,
  HardHat,
  Package,
  PenTool,
  Home,
  UserCheck,
  Sofa,
  Sparkles,
  Lock,
  Clock,
  Lamp,
  Globe,
  Map as MapIcon,
  Navigation,
  Scale,
  Calculator,
  TrendingUp,
  Calendar,
  Eye,
  ArrowUpDown,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AdLead,
  LeadStatus,
  INITIAL_AD_LEADS,
} from './SocialAdManager';
import { RealEstateMediaAgentPanel } from './RealEstateMediaAgentPanel';
import { UpcomingMediaAndAdsView } from './UpcomingMediaAndAdsView';
import { RealstateMediaLaunchView } from './RealstateMediaLaunchView';
import { BangaloreSouthShowcaseDirectory } from './BangaloreSouthShowcaseDirectory';
import { REALSTATE_SYNC_EVENT } from '../utils/realstateMediaStore';
import { useAuth, isFreeProfile } from '../context/AuthContext';
import {
  buildGoogleMapsSearchUrl,
  formatPhoneToWhatsAppDigits,
} from '../utils/southIndiaGeo';

// Local bundled high-resolution architectural, construction, real estate & material assets
import villaExteriorImg from '../assets/images/bangalore_house_exterior_1790170528532.jpg';
import apartmentTowerImg from '../assets/images/mantri_premero_tower_1790170972037.jpg';
import pgHouseExteriorImg from '../assets/images/pg_house_exterior_1790170202558.jpg';
import pgBedroomSuiteImg from '../assets/images/pg_bedroom_suite_1790170216460.jpg';
import courtyardDiningImg from '../assets/images/pg_dining_lounge_1790170229065.jpg';
import modernBathImg from '../assets/images/pg_modern_bathroom_1790170240349.jpg';
import pgTerraceImg from '../assets/images/bangalore_pg_terrace_1790170513465.jpg';
import villaElevationImg from '../assets/images/bangalore_builder_proj2_1790170907606.jpg';
import siteFramingImg from '../assets/images/bangalore_builder_proj1_1790170892084.jpg';
import columnGridImg from '../assets/images/bangalore_builder_proj3_1790170920758.jpg';
import rccFramingImg from '../assets/images/site_rcc_framing_1795248636506.jpg';
import luxuryInteriorLivingImg from '../assets/images/luxury_interior_living_1795604953541.jpg';
import modularQuartzKitchenImg from '../assets/images/modular_quartz_kitchen_1795604953880.jpg';
import duskVillaCampaignImg from '../assets/images/dusk_villa_campaign_1795604954947.jpg';

import realEstateAvatarImg from '../assets/images/avatar_principal_architect_1795248637118.jpg';
import architectAvatarImg from '../assets/images/avatar_senior_architect_1795248636683.jpg';
import builderAvatarImg from '../assets/images/avatar_structural_engineer_1795248637200.jpg';
import supplierAvatarImg from '../assets/images/avatar_qs_director_1795248637002.jpg';

export type PosterRole =
  | 'real_estate'
  | 'architect'
  | 'interior_designer'
  | 'interior_supplier'
  | 'builder'
  | 'material_supplier'
  | 'client';

export type RoleFilter = 'all' | PosterRole;

export type RegionFilter = 'all' | 'bangalore' | 'karnataka' | 'tamil_nadu' | 'telangana' | 'kerala';

export type RealEstateCategory =
  | 'all'
  | 'for_sale'
  | 'for_rent'
  | 'pg_coliving'
  | 'land_plots'
  | 'architectural_design'
  | 'interior_fitout'
  | 'interior_supply'
  | 'turnkey_build'
  | 'materials_supply'
  | 'client_post';

export interface PostComment {
  id: string;
  author: string;
  text: string;
  timeAgo: string;
}

export interface RealEstateSocialPost extends SocialMediaItem {
  posterRole: PosterRole;
  posterName: string;
  posterHandle: string;
  posterAvatar: string;
  posterPhone: string;
  propertyCategory: Exclude<RealEstateCategory, 'all'>;
  listingStatus: string;
  priceLabel: string;
  location: string;
  areaSpec: string;
  bhkOrType: string;
  facing: string;
  possessionStatus: string;
  postedAgo: string;
  liked: boolean;
  saved: boolean;
  sharesCount: number;
  isReel?: boolean;
  galleryUrls?: string[];
  comments: PostComment[];
  hashtags: string[];
}

export interface PropertyStoryHighlight {
  id: string;
  role: PosterRole;
  label: string;
  posterHandle: string;
  location: string;
  priceTag: string;
  headline: string;
  subline: string;
  phone: string;
  imageUrl: string;
  category: Exclude<RealEstateCategory, 'all'>;
  postedAgo: string;
}

const STORAGE_KEY = 'realstate_media_social_v5';
const LEGACY_STORAGE_KEY = 'realstate_media_social_v4';
const LEADS_STORAGE_KEY = 'realstate_media_leads_v2';

export const ROLE_DIRECTORY: Record<
  PosterRole,
  {
    label: string;
    shortLabel: string;
    defaultName: string;
    defaultHandle: string;
    defaultPhone: string;
    avatar: string;
    accentText: string;
    defaultCategory: Exclude<RealEstateCategory, 'all'>;
    defaultStatus: string;
    placeholderRate: string;
  }
> = {
  real_estate: {
    label: 'Real Estate',
    shortLabel: 'Real Estate',
    defaultName: 'Prestige Group (Prestige Estates Projects Ltd)',
    defaultHandle: 'prestige_group_blr',
    defaultPhone: '+91 80 2559 1080',
    avatar: realEstateAvatarImg,
    accentText: 'text-amber-300',
    defaultCategory: 'for_sale',
    defaultStatus: 'For Sale',
    placeholderRate: '₹2.85 Cr',
  },
  architect: {
    label: 'Architect',
    shortLabel: 'Architect',
    defaultName: "ALVI's Architecture, Interior Designers & Construction Company",
    defaultHandle: 'alvi_arch_interiors_co',
    defaultPhone: '+91 94489 49831',
    avatar: architectAvatarImg,
    accentText: 'text-sky-400',
    defaultCategory: 'architectural_design',
    defaultStatus: 'Architectural Portfolio',
    placeholderRate: '₹115 / sq.ft Design',
  },
  interior_designer: {
    label: 'Interior Designer',
    shortLabel: 'Interiors',
    defaultName: "ALVI's Luxury Interiors & Bespoke Joinery Studio",
    defaultHandle: 'alvi_luxury_interiors',
    defaultPhone: '+91 94803 16424',
    avatar: architectAvatarImg,
    accentText: 'text-fuchsia-300',
    defaultCategory: 'interior_fitout',
    defaultStatus: 'Turnkey Interiors',
    placeholderRate: '₹1,620 / sq.ft Fit-Out',
  },
  interior_supplier: {
    label: 'Interior Supplier',
    shortLabel: 'Interior Supplier',
    defaultName: 'Kajaria Eternity World (100ft Rd Indiranagar)',
    defaultHandle: 'kajaria_indiranagar_blr',
    defaultPhone: '+91 80 3783 8049',
    avatar: supplierAvatarImg,
    accentText: 'text-cyan-300',
    defaultCategory: 'interior_supply',
    defaultStatus: 'Interior Materials & Hardware',
    placeholderRate: '₹185 / sq.ft Slabs',
  },
  builder: {
    label: 'Builder',
    shortLabel: 'Builder',
    defaultName: 'Sobha Limited',
    defaultHandle: 'sobha_limited_blr',
    defaultPhone: '+91 80 4932 0000',
    avatar: builderAvatarImg,
    accentText: 'text-emerald-400',
    defaultCategory: 'turnkey_build',
    defaultStatus: 'Turnkey Execution',
    placeholderRate: '₹2,120 / sq.ft Turnkey',
  },
  material_supplier: {
    label: 'Material Supplier',
    shortLabel: 'Material Supplier',
    defaultName: 'Shankara BuildPro (Infantry Rd, Bengaluru)',
    defaultHandle: 'shankara_buildpro_south',
    defaultPhone: '+91 99008 51111',
    avatar: supplierAvatarImg,
    accentText: 'text-rose-400',
    defaultCategory: 'materials_supply',
    defaultStatus: 'Material Supply',
    placeholderRate: '₹67/kg TMT · ₹365/bag Cement',
  },
  client: {
    label: 'Client',
    shortLabel: 'Client',
    defaultName: 'Turnkey Homeowner Showcase (Brick & Bolt)',
    defaultHandle: 'bricknbolt_home_stories',
    defaultPhone: '+91 75052 05205',
    avatar: realEstateAvatarImg,
    accentText: 'text-violet-400',
    defaultCategory: 'client_post',
    defaultStatus: 'Client Post',
    placeholderRate: 'Budget ₹1.40 Cr',
  },
};

export const STORY_HIGHLIGHTS: PropertyStoryHighlight[] = [
  {
    id: 'story-alvi-designbuild',
    role: 'architect',
    label: "ALVI's Arch",
    posterHandle: "ALVI's Architecture, Interior Designers & Construction Company",
    location: 'Yeshwanthpur Industrial Suburb, Mahalakshmi Layout, Bengaluru 560096',
    priceTag: '₹115 / sq.ft',
    headline: "ALVI's Architecture, Interior Designers & Construction Co.",
    subline:
      'House 30, 2nd Cross Rd, near Raksha Multi Speciality Hospital, JB Kaval · +91 94489 49831 / +91 94803 16424',
    phone: '+91 94489 49831',
    imageUrl: duskVillaCampaignImg,
    category: 'architectural_design',
    postedAgo: '25m ago',
  },
  {
    id: 'story-alvi-interiors',
    role: 'interior_designer',
    label: "ALVI's Interiors",
    posterHandle: "ALVI's Luxury Interiors",
    location: 'Mahalakshmi Layout & Yeshwanthpur, Bengaluru 560096',
    priceTag: '₹1,620 / sq.ft',
    headline: "ALVI's Luxury Interiors & Bespoke Joinery Studio",
    subline: 'Interior Design · Custom Modular Joinery · 45-Day Turnkey Delivery · +91 94803 16424',
    phone: '+91 94803 16424',
    imageUrl: luxuryInteriorLivingImg,
    category: 'interior_fitout',
    postedAgo: '45m ago',
  },
  {
    id: 'story-int-sup-kajaria',
    role: 'interior_supplier',
    label: 'Kajaria 100ft',
    posterHandle: 'Kajaria Eternity World',
    location: '#656, 100 Feet Main Road, Indiranagar, Bengaluru 560038',
    priceTag: 'Porcelain Slabs',
    headline: 'Kajaria Eternity World · Indiranagar Experience Showroom',
    subline: 'Interior Supplier · Large-Format Porcelain Slabs, Vitrified Tiles & Adhesives',
    phone: '+91 80 3783 8049',
    imageUrl: modernBathImg,
    category: 'interior_supply',
    postedAgo: '1h ago',
  },
  {
    id: 'story-re-prestige',
    role: 'real_estate',
    label: 'Prestige Group',
    posterHandle: 'Prestige Group',
    location: 'Prestige Falcon Tower, 19 Brunton Rd, Bengaluru 560025',
    priceTag: '₹2.85 Cr+',
    headline: 'Prestige Estates · Luxury Villas & High-Rise Residences',
    subline: 'Real Estate · Bangalore, Chennai, Hyderabad & Kochi · Verified Head Office',
    phone: '+91 80 2559 1080',
    imageUrl: villaExteriorImg,
    category: 'for_sale',
    postedAgo: '1h ago',
  },
  {
    id: 'story-int-dlife',
    role: 'interior_designer',
    label: "D'LIFE HSR",
    posterHandle: "D'LIFE Home Interiors",
    location: '760, 19th Main Rd, Sector 2, HSR Layout, Bengaluru 560102',
    priceTag: 'Custom Modular',
    headline: "D'LIFE Home Interiors · HSR Layout & Kochi Studios",
    subline: 'Interior Designer · 100% Custom BWR Ply Kitchens & Wardrobes · 10-Yr Warranty',
    phone: '+91 97447 56666',
    imageUrl: modularQuartzKitchenImg,
    category: 'interior_fitout',
    postedAgo: '2h ago',
  },
  {
    id: 'story-re-totalenv',
    role: 'real_estate',
    label: 'Total Env',
    posterHandle: 'Total Environment Building Systems',
    location: 'No. 78, ITPL Main Rd, EPIP Zone, Whitefield, Bengaluru 560066',
    priceTag: '₹3.90 Cr+',
    headline: 'Total Environment IMAGINE · Earth-Sheltered Courtyard Homes',
    subline: 'Real Estate & Design-Build · Exposed Wire-Cut Brick & Terraced Gardens',
    phone: '+91 80 4245 3000',
    imageUrl: duskVillaCampaignImg,
    category: 'for_sale',
    postedAgo: '2h ago',
  },
  {
    id: 'story-arch-mindspace',
    role: 'architect',
    label: 'Mindspace',
    posterHandle: 'Mindspace Architects',
    location: 'No. 3, Kalpana Chawla Rd, RMV 2nd Stage, Sanjay Nagar, Bengaluru 560094',
    priceTag: 'COA Studio',
    headline: 'Mindspace Architects (Ar. Sanjay Mohe) · Sanjay Nagar',
    subline: 'Architect · Bioclimatic Courtyards, Daylight Wells & Institutional Design',
    phone: '+91 80 2351 5501',
    imageUrl: villaElevationImg,
    category: 'architectural_design',
    postedAgo: '3h ago',
  },
  {
    id: 'story-builder-sobha',
    role: 'builder',
    label: 'Sobha Ltd',
    posterHandle: 'Sobha Limited',
    location: 'Sarjapur-Marathahalli ORR, Devarabisanahalli, Bellandur, Bengaluru 560103',
    priceTag: 'Turnkey + RCC',
    headline: 'Sobha Limited · Precision RCC & Luxury Townships',
    subline: 'Builder · Backward-Integrated Concrete, Glazing & Metal Works',
    phone: '+91 80 4932 0000',
    imageUrl: siteFramingImg,
    category: 'turnkey_build',
    postedAgo: '5h ago',
  },
  {
    id: 'story-supplier-shankara',
    role: 'material_supplier',
    label: 'Shankara',
    posterHandle: 'Shankara BuildPro',
    location: 'G2, Farah Winsford, No. 133, Infantry Road, Bengaluru 560001',
    priceTag: 'Bulk & Retail',
    headline: 'Shankara BuildPro · Steel, Cement, Tiles & Sanitaryware',
    subline: 'Material Supplier · Bengaluru & South India Wholesale Trade Hubs',
    phone: '+91 99008 51111',
    imageUrl: columnGridImg,
    category: 'materials_supply',
    postedAgo: '6h ago',
  },
  {
    id: 'story-re-brigade',
    role: 'real_estate',
    label: 'Brigade WTC',
    posterHandle: 'Brigade Group',
    location: 'World Trade Center, Brigade Gateway, Rajajinagar, Bengaluru 560055',
    priceTag: '₹2.10 Cr+',
    headline: 'Brigade Enterprises · Integrated Residential & WTC Offices',
    subline: 'Real Estate & Builder · Bangalore, Mysore, Chennai, Hyderabad & Kochi',
    phone: '+91 80 4137 9200',
    imageUrl: apartmentTowerImg,
    category: 'for_sale',
    postedAgo: '8h ago',
  },
  {
    id: 'story-supplier-jsw',
    role: 'material_supplier',
    label: 'JSW Steel',
    posterHandle: 'JSW Steel Limited',
    location: 'U-607, Raheja Towers, 26-27 M.G. Road, Bengaluru 560001',
    priceTag: 'Fe-550D TMT',
    headline: 'JSW Steel Limited · Neosteel Fe-550D Pure TMT Bars',
    subline: 'Material Supplier · Bengaluru Regional Branch · Direct Mill Dispatch',
    phone: '+91 80 4244 8888',
    imageUrl: rccFramingImg,
    category: 'materials_supply',
    postedAgo: '10h ago',
  },
  {
    id: 'story-int-sup-hettich',
    role: 'interior_supplier',
    label: 'Hettich BLR',
    posterHandle: 'Hettich Experience Centre',
    location: 'Adventz Centre, 28 Cubbon Road, Shivaji Nagar, Bengaluru 560001',
    priceTag: 'German Fittings',
    headline: 'Hettich Experience Centre · Architectural Hardware',
    subline: 'Interior Supplier · Soft-Close Hinges, InnoTech Drawers & Sliding Systems',
    phone: '+91 86557 06938',
    imageUrl: pgTerraceImg,
    category: 'interior_supply',
    postedAgo: '12h ago',
  },
];

export const INITIAL_REAL_ESTATE_POSTS: RealEstateSocialPost[] = [
  {
    id: 'eco-alvi-arch-build-south',
    type: 'photo',
    posterRole: 'architect',
    posterName: "ALVI's Architecture, Interior Designers & Construction Company",
    posterHandle: 'alvi_arch_interiors_co',
    posterAvatar: realEstateAvatarImg,
    posterPhone: '+91 94489 49831',
    title: "ALVI's Design-Build Flagship: Courtyard Villa & Commercial Turnkey",
    caption:
      "Featured showcase by ALVI's Architecture, Interior Designers & Construction Company (House 30, 2nd Cross Rd, near Raksha Multi Speciality Hospital, JB Kaval, Yeshwanthpur Industrial Suburb, Mahalakshmi Layout, Bengaluru 560096 · Direct: +91 94489 49831 / +91 94803 16424). Complete end-to-end COA architectural design, BIM coordination, luxury interiors, and fixed-BOQ IS 456 turnkey construction.",
    url: villaElevationImg,
    thumbnailUrl: villaElevationImg,
    galleryUrls: [villaElevationImg, duskVillaCampaignImg, luxuryInteriorLivingImg],
    aspectRatio: '4:5',
    platform: 'all',
    category: 'site_elevation',
    propertyCategory: 'architectural_design',
    listingStatus: 'Architecture · Interiors · Build',
    priceLabel: '₹115/sq.ft Design · ₹2,190/sq.ft Build',
    location:
      'House 30, 2nd Cross Rd, near Raksha Multi Speciality Hospital, JB Kaval, Yeshwanthpur Industrial Suburb, Mahalakshmi Layout, Bengaluru 560096',
    areaSpec: '4,600 sq.ft Design-Build',
    bhkOrType: 'Full Design-Build Turnkey',
    facing: 'North-East Corner Plot',
    possessionStatus: 'Accepting BLR & South India Slots',
    postedAgo: '25 mins ago',
    uploadedAt: '2026-12-03',
    architectAttribution: "ALVI's Architecture, Interior Designers & Construction Company",
    tags: ['ALVIsArchitecture', 'BangaloreArchitects', 'SouthIndiaTurnkey'],
    hashtags: ['#ALVIsCompany', '#BangaloreArchitects', '#SouthIndiaBuilders', '#TurnkeyDesignBuild'],
    likesCount: 642,
    viewsCount: 9120,
    liked: true,
    saved: true,
    sharesCount: 94,
    isFeatured: true,
    comments: [
      {
        id: 'c-alvi-1',
        author: 'bricknbolt_home_stories',
        text: "Top architectural detailing by ALVI's team — seamless transition from GFC drawings to interior joinery.",
        timeAgo: '14m',
      },
    ],
  },
  {
    id: 'eco-alvi-luxury-interiors',
    type: 'photo',
    posterRole: 'interior_designer',
    posterName: "ALVI's Architecture, Interior Designers & Construction Company",
    posterHandle: 'alvi_interiors_blr',
    posterAvatar: architectAvatarImg,
    posterPhone: '+91 94803 16424',
    title: "ALVI's Interior Division: Fluted Walnut Living & Statuario Island",
    caption:
      "Bespoke residential & commercial interior execution by ALVI's Interior Designers (Mahalakshmi Layout & Yeshwanthpur Industrial Suburb, Bengaluru 560096 · Direct: +91 94803 16424 / +91 94489 49831) serving Bangalore, Hyderabad & Chennai. Precision CNC modular cabinetry, Italian travertine cladding, warm 2700K lighting, and 45-day handover guarantee.",
    url: luxuryInteriorLivingImg,
    thumbnailUrl: luxuryInteriorLivingImg,
    galleryUrls: [luxuryInteriorLivingImg, modularQuartzKitchenImg],
    aspectRatio: '4:5',
    platform: 'all',
    category: 'interior_design',
    propertyCategory: 'interior_fitout',
    listingStatus: 'Luxury Interiors & Joinery',
    priceLabel: '₹1,620 / sq.ft Turnkey Fit-Out',
    location: 'Yeshwanthpur Industrial Suburb, Mahalakshmi Layout, Bengaluru 560096',
    areaSpec: '3,200 sq.ft Interior Suite',
    bhkOrType: 'Bespoke Villa & Penthouse Interiors',
    facing: 'BWP Marine Ply + Quartz',
    possessionStatus: '45-Day Delivery SLA',
    postedAgo: '45 mins ago',
    uploadedAt: '2026-12-03',
    architectAttribution: "ALVI's Interior Designers",
    tags: ['ALVIsInteriors', 'BangaloreInteriors', 'SouthIndiaDesign'],
    hashtags: ['#ALVIsInteriors', '#LuxuryInteriorsBLR', '#ModularKitchen', '#SouthIndiaInteriors'],
    likesCount: 498,
    viewsCount: 6840,
    liked: true,
    saved: true,
    sharesCount: 71,
    isFeatured: true,
    comments: [],
  },
  {
    id: 'eco-south-interior-sup-ply',
    type: 'photo',
    posterRole: 'interior_supplier',
    posterName: 'Hettich Experience Centre Bangalore',
    posterHandle: 'hettich_cubbon_blr',
    posterAvatar: supplierAvatarImg,
    posterPhone: '+91 86557 06938',
    title: 'Hettich Experience Centre: German Soft-Close Hardware & Sliding Systems',
    caption:
      'Verified flagship architectural hardware hub at Adventz Centre, 28 Cubbon Road, Shivaji Nagar, Bengaluru 560001 (Toll-Free: 1800 209 2096 · Direct: +91 86557 06938). Live displays of InnoTech Atira drawers, Sensys concealed hinges, and WingLine wardrobe mechanisms for architects & interior designers.',
    url: modularQuartzKitchenImg,
    thumbnailUrl: modularQuartzKitchenImg,
    galleryUrls: [modularQuartzKitchenImg, modernBathImg],
    aspectRatio: '1:1',
    platform: 'all',
    category: 'interior_design',
    propertyCategory: 'interior_supply',
    listingStatus: 'Top Interior Supplier',
    priceLabel: 'Verified Showroom · Cubbon Rd',
    location: 'Adventz Centre, 28 Cubbon Road, Shivaji Nagar, Bengaluru 560001',
    areaSpec: 'Cubbon Rd Flagship Hub',
    bhkOrType: 'German Architectural Hardware',
    facing: 'Architect & Interior Spec Desk',
    possessionStatus: 'Open Mon–Sat',
    postedAgo: '1 hr ago',
    uploadedAt: '2026-12-03',
    architectAttribution: 'Hettich India Official Centre',
    tags: ['HettichBangalore', 'InteriorSuppliers', 'ModularHardware'],
    hashtags: ['#HettichIndia', '#ArchitecturalHardware', '#CubbonRoad', '#InteriorSuppliers'],
    likesCount: 364,
    viewsCount: 4890,
    liked: false,
    saved: true,
    sharesCount: 59,
    isFeatured: true,
    comments: [],
  },
  {
    id: 'eco-south-builder-shankar',
    type: 'photo',
    posterRole: 'builder',
    posterName: 'Sobha Limited',
    posterHandle: 'sobha_limited_blr',
    posterAvatar: builderAvatarImg,
    posterPhone: '+91 80 4932 0000',
    title: 'Sobha Limited: Backward-Integrated Precision RCC & Luxury Townships',
    caption:
      'Headquartered at Sarjapur-Marathahalli Outer Ring Road, Devarabisanahalli, Bellandur, Bengaluru 560103 (+91 80 4932 0000 · Toll-Free: 1800 103 7070). Executing precision luxury apartments, villas, concrete products, and architectural glazing across Bangalore, Kochi, Thrissur, Chennai & Hyderabad.',
    url: siteFramingImg,
    thumbnailUrl: siteFramingImg,
    aspectRatio: '16:9',
    platform: 'all',
    category: 'slab_casting',
    propertyCategory: 'turnkey_build',
    listingStatus: 'Top South India Builder',
    priceLabel: 'Precision RCC & Luxury Builds',
    location: 'Sarjapur - Marathahalli Outer Ring Rd, Bellandur, Bengaluru 560103',
    areaSpec: 'Bellandur HQ & Regional Hubs',
    bhkOrType: 'Luxury Residences & Engineering',
    facing: 'Backward-Integrated Quality',
    possessionStatus: 'Verified Corporate HQ',
    postedAgo: '2 hrs ago',
    uploadedAt: '2026-12-03',
    architectAttribution: 'Sobha Limited Corporate Desk',
    tags: ['SobhaLimited', 'BangaloreBuilders', 'SouthIndiaRealEstate'],
    hashtags: ['#SobhaLimited', '#BangaloreBuilders', '#LuxuryTownships', '#BellandurORR'],
    likesCount: 388,
    viewsCount: 5140,
    liked: true,
    saved: false,
    sharesCount: 52,
    comments: [],
  },
  {
    id: 'eco-south-material-southcity',
    type: 'photo',
    posterRole: 'material_supplier',
    posterName: 'Shankara BuildPro (Shankara Building Products Ltd)',
    posterHandle: 'shankara_buildpro_south',
    posterAvatar: supplierAvatarImg,
    posterPhone: '+91 99008 51111',
    title: 'Shankara BuildPro: One-Stop Steel, Cement, Tiles & Sanitaryware Supply',
    caption:
      'Corporate office at G2, Farah Winsford, No. 133, Infantry Road, Bengaluru 560001 (+91 99008 51111 / +91 80 4011 7777). Serving contractors, builders, and homeowners across Bangalore, Mysore, Chennai, Hyderabad & Kochi with TMT bars, cement, structural tubes, CPVC pipes & bathware.',
    url: rccFramingImg,
    thumbnailUrl: rccFramingImg,
    aspectRatio: '16:9',
    platform: 'all',
    category: 'slab_casting',
    propertyCategory: 'materials_supply',
    listingStatus: 'Top Material Supplier',
    priceLabel: 'Wholesale & Retail Supply',
    location: 'G2, Farah Winsford, No. 133, Infantry Road, Bengaluru 560001',
    areaSpec: 'South India Fulfilment Hubs',
    bhkOrType: 'TMT Steel · Cement · Sanitary · Pipes',
    facing: 'Multi-City South India Stock',
    possessionStatus: 'Verified Branch Desk',
    postedAgo: '2 hrs ago',
    uploadedAt: '2026-12-03',
    architectAttribution: 'Shankara BuildPro',
    tags: ['ShankaraBuildPro', 'MaterialSuppliersBLR', 'SouthIndiaSupply'],
    hashtags: ['#ShankaraBuildPro', '#InfantryRoad', '#MaterialSupplier', '#BangaloreBuilders'],
    likesCount: 412,
    viewsCount: 5620,
    liked: false,
    saved: true,
    sharesCount: 68,
    comments: [],
  },
  {
    id: 'eco-south-arch-coromandel',
    type: 'photo',
    posterRole: 'architect',
    posterName: 'ArchitectureRED (Chennai)',
    posterHandle: 'architecturered_chennai',
    posterAvatar: architectAvatarImg,
    posterPhone: '+91 44 4303 3669',
    title: 'ArchitectureRED Chennai: Passive Solar Coastal Residences & Campuses',
    caption:
      'Award-winning practice at Villa B, Sai Anugraha, 27/1 Rukmani Road Extension, Besant Nagar, Chennai 600090 (+91 44 4303 3669). Designing climate-responsive residential villas, institutional campuses, and sustainable urban buildings across Tamil Nadu, Kerala & Karnataka.',
    url: apartmentTowerImg,
    thumbnailUrl: apartmentTowerImg,
    aspectRatio: '4:5',
    platform: 'all',
    category: '3d_walkthrough',
    propertyCategory: 'architectural_design',
    listingStatus: 'Chennai Top Architect',
    priceLabel: 'COA Practice · Besant Nagar',
    location: '27/1, Rukmani Road Extension, Besant Nagar, Chennai 600090',
    areaSpec: 'Coastal & Institutional Design',
    bhkOrType: 'Passive Solar Architecture',
    facing: 'Coastal & Tropical Climate Spec',
    possessionStatus: 'Verified Studio',
    postedAgo: '3 hrs ago',
    uploadedAt: '2026-12-02',
    architectAttribution: 'ArchitectureRED Chennai',
    tags: ['ArchitectureRED', 'ChennaiArchitects', 'SustainableDesign'],
    hashtags: ['#ArchitectureRED', '#ChennaiArchitects', '#BesantNagar', '#PassiveSolar'],
    likesCount: 334,
    viewsCount: 4410,
    liked: false,
    saved: false,
    sharesCount: 45,
    comments: [],
  },
  {
    id: 'eco-re-dusk-cantilever',
    type: 'photo',
    posterRole: 'real_estate',
    posterName: 'Total Environment Building Systems',
    posterHandle: 'total_environment_imagine',
    posterAvatar: realEstateAvatarImg,
    posterPhone: '+91 80 4245 3000',
    title: 'Total Environment IMAGINE: Whitefield Exposed Brick & Garden Homes',
    caption:
      'Visit Total Environment IMAGINE at No. 78, ITPL Main Road, EPIP Zone, Whitefield, Bengaluru 560066 (+91 80 4245 3000 / +91 99000 78000). Handcrafted cantilevered terrace gardens, wire-cut brick masonry, bespoke woodwork, and nature-integrated residences across Bangalore.',
    url: duskVillaCampaignImg,
    thumbnailUrl: duskVillaCampaignImg,
    galleryUrls: [duskVillaCampaignImg, luxuryInteriorLivingImg, modularQuartzKitchenImg],
    aspectRatio: '16:9',
    platform: 'all',
    category: 'handover',
    propertyCategory: 'for_sale',
    listingStatus: 'Design-Led Residences',
    priceLabel: '₹3.90 Cr+ Enclaves',
    location: 'No. 78, ITPL Main Road, EPIP Zone, Whitefield, Bengaluru 560066',
    areaSpec: '3,200 – 5,100 sq.ft',
    bhkOrType: 'Custom Terrace & Courtyard Homes',
    facing: 'EPIP Zone Whitefield HQ',
    possessionStatus: 'Imagine Studio Open',
    postedAgo: '1 hr ago',
    uploadedAt: '2026-11-25',
    architectAttribution: 'Total Environment Building Systems',
    tags: ['TotalEnvironment', 'WhitefieldHomes', 'BengaluruEstates'],
    hashtags: ['#TotalEnvironment', '#WhitefieldEPIP', '#BengaluruLuxury', '#CourtyardHomes'],
    likesCount: 512,
    viewsCount: 7420,
    liked: true,
    saved: true,
    sharesCount: 74,
    isFeatured: true,
    comments: [
      {
        id: 'c-001',
        author: 'mindspace_architects_blr',
        text: 'Iconic landscaped terraces and exposed wire-cut brick craftsmanship across Whitefield.',
        timeAgo: '32m',
      },
    ],
  },
  {
    id: 'eco-int-living-oak',
    type: 'photo',
    posterRole: 'interior_designer',
    posterName: "D'LIFE Home Interiors",
    posterHandle: 'dlife_home_interiors',
    posterAvatar: architectAvatarImg,
    posterPhone: '+91 97447 56666',
    title: "D'LIFE Home Interiors: Custom BWR Modular Kitchens & Living Suites",
    caption:
      "HSR Layout Experience Centre at 760, 19th Main Road, Sector 2, HSR Layout, Bengaluru 560102 (+91 97447 56666 / +91 75598 41111). Over 11,000+ custom residential interiors completed across Bangalore, Kochi, Trivandrum, Chennai & Coimbatore with 10-year factory warranty.",
    url: luxuryInteriorLivingImg,
    thumbnailUrl: luxuryInteriorLivingImg,
    galleryUrls: [luxuryInteriorLivingImg, modularQuartzKitchenImg],
    aspectRatio: '4:5',
    platform: 'instagram',
    category: 'interior_design',
    propertyCategory: 'interior_fitout',
    listingStatus: 'Interior Showcase',
    priceLabel: '100% Custom Factory Joinery',
    location: '760, 19th Main Road, Sector 2, HSR Layout, Bengaluru 560102',
    areaSpec: 'HSR Layout & Kochi Showrooms',
    bhkOrType: 'BWR Modular Kitchen & Wardrobes',
    facing: '10-Year Warranty',
    possessionStatus: 'Verified Experience Centre',
    postedAgo: '2 hrs ago',
    uploadedAt: '2026-11-25',
    architectAttribution: "D'LIFE Home Interiors",
    tags: ['DLIFEInteriors', 'HSRLayout', 'SouthIndiaInteriors'],
    hashtags: ['#DLIFEInteriors', '#BengaluruInteriors', '#HSRLayout', '#CustomModular'],
    likesCount: 386,
    viewsCount: 5180,
    liked: false,
    saved: true,
    sharesCount: 58,
    isFeatured: true,
    comments: [],
  },
  {
    id: 'eco-int-modular-kitchen',
    type: 'photo',
    posterRole: 'interior_designer',
    posterName: 'DesignCafe Experience Centre',
    posterHandle: 'designcafe_stmarks_blr',
    posterAvatar: architectAvatarImg,
    posterPhone: '+91 80 6806 5000',
    title: "DesignCafe St. Mark's Road: Space-Saving Modular Kitchens & Villas",
    caption:
      "Visit DesignCafe Experience Centre at 39, St. Mark's Road, Shanthala Nagar, Ashok Nagar, Bengaluru 560001 (+91 80 6806 5000). Award-winning residential interior solutions with 20% extra space-saving cabinetry, 3D visualization, and 45-day installation commitment.",
    url: modularQuartzKitchenImg,
    thumbnailUrl: modularQuartzKitchenImg,
    aspectRatio: '1:1',
    platform: 'all',
    category: 'interior_design',
    propertyCategory: 'interior_fitout',
    listingStatus: 'Experience Centre',
    priceLabel: 'Space-Saving Interior Packages',
    location: "39, St. Mark's Road, Shanthala Nagar, Ashok Nagar, Bengaluru 560001",
    areaSpec: 'Modular Kitchens + Full Home',
    bhkOrType: 'BWP Marine Ply + Quartz',
    facing: '45-Day Installation SLA',
    possessionStatus: 'Open Daily',
    postedAgo: '3 hrs ago',
    uploadedAt: '2026-11-24',
    architectAttribution: 'DesignCafe Bengaluru',
    tags: ['DesignCafe', 'ModularKitchen', 'StMarksRoad'],
    hashtags: ['#DesignCafe', '#ModularKitchen', '#BangaloreInteriors', '#SpaceSavingDesign'],
    likesCount: 319,
    viewsCount: 4310,
    liked: false,
    saved: false,
    sharesCount: 49,
    isReel: true,
    duration: '00:36',
    comments: [],
  },
  {
    id: 'eco-re-whitefield-villa',
    type: 'photo',
    posterRole: 'real_estate',
    posterName: 'Prestige Group (Prestige Estates Projects Ltd)',
    posterHandle: 'prestige_group_blr',
    posterAvatar: realEstateAvatarImg,
    posterPhone: '+91 80 2559 1080',
    title: 'Prestige Group: Brunton Road HQ · Luxury Villa & Apartment Townships',
    caption:
      'Corporate headquarters at Prestige Falcon Tower, No. 19, Brunton Road, Bengaluru 560025 (+91 80 2559 1080). South India’s premier real estate developer across Whitefield, Sarjapur, Devanahalli, Chennai, Hyderabad & Kochi for gated villas, apartments & tech parks.',
    url: villaExteriorImg,
    thumbnailUrl: villaExteriorImg,
    aspectRatio: '4:5',
    platform: 'all',
    category: 'handover',
    propertyCategory: 'for_sale',
    listingStatus: 'For Sale · Townships',
    priceLabel: '₹2.85 Cr+ Residences',
    location: 'Prestige Falcon Tower, No. 19, Brunton Road, Bengaluru 560025',
    areaSpec: 'Villas & Integrated Townships',
    bhkOrType: '3 & 4 BHK Villas / Skylines',
    facing: 'RERA Registered Projects',
    possessionStatus: 'Verified Corporate HQ',
    postedAgo: '2 hrs ago',
    uploadedAt: '2026-11-21',
    architectAttribution: 'Prestige Estates Projects Ltd',
    tags: ['PrestigeGroup', 'BengaluruRealEstate', 'WhitefieldVillas'],
    hashtags: ['#PrestigeGroup', '#BengaluruRealEstate', '#BruntonRoad', '#SouthIndiaRealEstate'],
    likesCount: 342,
    viewsCount: 4820,
    liked: false,
    saved: true,
    sharesCount: 47,
    isFeatured: true,
    comments: [],
  },
  {
    id: 'eco-arch-sadashivanagar',
    type: 'photo',
    posterRole: 'architect',
    posterName: 'Mindspace Architects',
    posterHandle: 'mindspace_architects_blr',
    posterAvatar: architectAvatarImg,
    posterPhone: '+91 80 2351 5501',
    title: 'Mindspace Architects (Ar. Sanjay Mohe) · Sanjay Nagar Studio',
    caption:
      'Renowned architectural studio at No. 3, Kalpana Chawla Road, RMV 2nd Stage, Sanjay Nagar, Bengaluru 560094 (+91 80 2351 5501). Celebrated across India for naturally lit courtyard residences, passive cooling, and serene institutional architecture.',
    url: villaElevationImg,
    thumbnailUrl: villaElevationImg,
    aspectRatio: '4:5',
    platform: 'instagram',
    category: 'site_elevation',
    propertyCategory: 'architectural_design',
    listingStatus: 'COA Architecture Studio',
    priceLabel: 'Bespoke Residential & Campus',
    location: 'No. 3, Kalpana Chawla Road, RMV 2nd Stage, Sanjay Nagar, Bengaluru 560094',
    areaSpec: 'Sanjay Nagar Flagship Studio',
    bhkOrType: 'COA Architectural Practice',
    facing: 'Daylight & Passive Cooling',
    possessionStatus: 'Verified Office',
    postedAgo: '3 hrs ago',
    uploadedAt: '2026-11-21',
    architectAttribution: 'Mindspace Architects',
    tags: ['MindspaceArchitects', 'SanjayMohe', 'BangaloreArchitects'],
    hashtags: ['#MindspaceArchitects', '#BengaluruArchitects', '#SanjayNagar', '#DaylightDesign'],
    likesCount: 418,
    viewsCount: 5940,
    liked: true,
    saved: true,
    sharesCount: 61,
    isReel: true,
    duration: '00:48',
    comments: [],
  },
  {
    id: 'eco-builder-sarjapur',
    type: 'photo',
    posterRole: 'builder',
    posterName: 'Brick & Bolt (Turnkey Home Construction)',
    posterHandle: 'bricknbolt_blr',
    posterAvatar: builderAvatarImg,
    posterPhone: '+91 75052 05205',
    title: 'Brick & Bolt: Custom 30x40 & 40x60 Turnkey Home Construction',
    caption:
      'Bengaluru studio at 16/2, 2nd Floor, Sobha Alexander Plaza, Commissariat Road, Ashok Nagar, Bengaluru 560025 (+91 75052 05205 / +91 98452 24093). Tech-enabled residential turnkey builds with QASCON 470+ quality checks and stage-linked escrow payments.',
    url: siteFramingImg,
    thumbnailUrl: siteFramingImg,
    aspectRatio: '16:9',
    platform: 'facebook',
    category: 'slab_casting',
    propertyCategory: 'turnkey_build',
    listingStatus: 'Turnkey Plot Builder',
    priceLabel: '₹1,840 – ₹2,450 / sq.ft',
    location: '16/2, Sobha Alexander Plaza, Commissariat Rd, Ashok Nagar, Bengaluru 560025',
    areaSpec: '30x40 · 40x60 · Custom Plots',
    bhkOrType: 'G+2 / G+3 Turnkey Build',
    facing: 'Escrow Milestone Billing',
    possessionStatus: 'Active BLR, Mysore & Chennai',
    postedAgo: '5 hrs ago',
    uploadedAt: '2026-11-21',
    architectAttribution: 'Brick & Bolt Engineering',
    tags: ['BrickAndBolt', 'TurnkeyBuilder', 'BangaloreConstruction'],
    hashtags: ['#BrickAndBolt', '#TurnkeyBuilders', '#PlotConstruction', '#AshokNagar'],
    likesCount: 274,
    viewsCount: 3680,
    liked: false,
    saved: false,
    sharesCount: 29,
    comments: [],
  },
  {
    id: 'eco-sup-marble-bath',
    type: 'photo',
    posterRole: 'interior_supplier',
    posterName: 'Kajaria Eternity World (100ft Rd Indiranagar)',
    posterHandle: 'kajaria_indiranagar_blr',
    posterAvatar: supplierAvatarImg,
    posterPhone: '+91 80 3783 8049',
    title: 'Kajaria Eternity World · Large-Format Porcelain Slabs & Bath Surfaces',
    caption:
      'Experience gallery at #656, 1st Floor, Hoysala Nagar, 100 Feet Main Road, Indiranagar, Bengaluru 560038 (+91 80 3783 8049 / +91 80 4144 0019). Full range of glazed vitrified slabs, Italian-look marble tiles, outdoor pavers, and GresBond adhesives.',
    url: modernBathImg,
    thumbnailUrl: modernBathImg,
    aspectRatio: '1:1',
    platform: 'all',
    category: 'interior_design',
    propertyCategory: 'interior_supply',
    listingStatus: 'Verified Experience Showroom',
    priceLabel: 'Tiles, Slabs & Adhesives',
    location: '#656, 100 Feet Main Road, Indiranagar, Bengaluru 560038',
    areaSpec: '100ft Rd Indiranagar Gallery',
    bhkOrType: 'Porcelain Slabs · Wall & Floor Tiles',
    facing: 'Retail & Project Supply',
    possessionStatus: 'Showroom Open',
    postedAgo: '6 hrs ago',
    uploadedAt: '2026-11-21',
    architectAttribution: 'Kajaria Ceramics Limited',
    tags: ['KajariaEternity', 'Indiranagar100ft', 'InteriorSupply'],
    hashtags: ['#KajariaEternity', '#Indiranagar', '#PorcelainSlabs', '#InteriorSuppliers'],
    likesCount: 309,
    viewsCount: 4120,
    liked: false,
    saved: false,
    sharesCount: 52,
    comments: [],
  },
  {
    id: 'eco-re-indiranagar-tower',
    type: 'photo',
    posterRole: 'real_estate',
    posterName: 'Brigade Group (Brigade Enterprises Ltd)',
    posterHandle: 'brigade_group_wtc',
    posterAvatar: realEstateAvatarImg,
    posterPhone: '+91 80 4137 9200',
    title: 'Brigade Group · World Trade Center Campus, Bengaluru Townships',
    caption:
      'Headquartered at World Trade Center, Brigade Gateway Campus, Dr. Rajkumar Road, Malleswaram-Rajajinagar, Bengaluru 560055 (+91 80 4137 9200 · Toll-Free: 1800 102 9480). Landmark residential enclaves, Grade-A workspaces, and plotted communities across South India.',
    url: apartmentTowerImg,
    thumbnailUrl: apartmentTowerImg,
    aspectRatio: '4:5',
    platform: 'facebook',
    category: '3d_walkthrough',
    propertyCategory: 'for_sale',
    listingStatus: 'For Sale · Residences & Offices',
    priceLabel: '₹2.10 Cr+ Enclaves',
    location: 'World Trade Center, Brigade Gateway, Rajajinagar, Bengaluru 560055',
    areaSpec: 'BLR, Mysore, Chennai & Kochi',
    bhkOrType: 'Apartments, Villas & Offices',
    facing: 'IGBC Certified Campuses',
    possessionStatus: 'Verified Corporate HQ',
    postedAgo: '9 hrs ago',
    uploadedAt: '2026-11-20',
    architectAttribution: 'Brigade Enterprises Ltd',
    tags: ['BrigadeGroup', 'WTCBangalore', 'SouthIndiaRealEstate'],
    hashtags: ['#BrigadeGroup', '#BrigadeGateway', '#BengaluruHomes', '#SouthIndiaDeveloper'],
    likesCount: 419,
    viewsCount: 6250,
    liked: true,
    saved: false,
    sharesCount: 64,
    isFeatured: true,
    comments: [],
  },
  {
    id: 'eco-arch-courtyard-dining',
    type: 'photo',
    posterRole: 'architect',
    posterName: 'Biome Environmental Solutions',
    posterHandle: 'biome_solutions_blr',
    posterAvatar: architectAvatarImg,
    posterPhone: '+91 80 4167 2790',
    title: 'Biome Environmental Solutions: Ecological Courtyard & Mud-Block Homes',
    caption:
      'Ecological architecture office at No. 15, 1st Floor, 1st Main, 1st Block, BEL Layout, Vidyaranyapura, Bengaluru 560097 (+91 80 4167 2790 / +91 80 2364 4690). Pioneers in rainwater harvesting, CSEB earth-block masonry, and passive cooling architecture.',
    url: courtyardDiningImg,
    thumbnailUrl: courtyardDiningImg,
    aspectRatio: '16:9',
    platform: 'all',
    category: 'interior_design',
    propertyCategory: 'architectural_design',
    listingStatus: 'Ecological Architecture',
    priceLabel: 'Earth & Biophilic Design',
    location: 'No. 15, 1st Main, BEL Layout, Vidyaranyapura, Bengaluru 560097',
    areaSpec: '600+ Ecological Structures',
    bhkOrType: 'Sustainable Residence Design',
    facing: 'Rainwater & CSEB Earth Spec',
    possessionStatus: 'Verified Practice',
    postedAgo: '1 day ago',
    uploadedAt: '2026-11-20',
    architectAttribution: 'Biome Environmental Solutions',
    tags: ['BiomeSolutions', 'EcologicalArchitecture', 'Vidyaranyapura'],
    hashtags: ['#BiomeSolutions', '#EcologicalDesign', '#BengaluruArchitects', '#SustainableHomes'],
    likesCount: 256,
    viewsCount: 3420,
    liked: false,
    saved: false,
    sharesCount: 34,
    comments: [],
  },
  {
    id: 'eco-sup-steel-rmc',
    type: 'photo',
    posterRole: 'material_supplier',
    posterName: 'JSW Steel Limited (Bengaluru Branch)',
    posterHandle: 'jsw_steel_bengaluru',
    posterAvatar: supplierAvatarImg,
    posterPhone: '+91 80 4244 8888',
    title: 'JSW Steel Bengaluru: Neosteel Fe-550D TMT Rebars & Structural Steel',
    caption:
      'Bengaluru regional branch at U-607, 6th Floor, Raheja Towers, 26-27 M.G. Road, Bengaluru 560001 (+91 80 4244 8888 · Toll-Free: 1800 225 225). Pure virgin-ore Fe-550D seismic-grade reinforcement bars, colour-coated sheets & structural steel.',
    url: rccFramingImg,
    thumbnailUrl: rccFramingImg,
    aspectRatio: '16:9',
    platform: 'facebook',
    category: 'slab_casting',
    propertyCategory: 'materials_supply',
    listingStatus: 'Structural Supply',
    priceLabel: 'JSW Neosteel Fe-550D',
    location: 'U-607, Raheja Towers, 26-27 M.G. Road, Bengaluru 560001',
    areaSpec: 'Regional Mill Supply Desk',
    bhkOrType: 'Fe-550D TMT + Coated Sheets',
    facing: 'BIS IS:1786 Certified',
    possessionStatus: 'Official Branch Office',
    postedAgo: '1 day ago',
    uploadedAt: '2026-11-19',
    architectAttribution: 'JSW Steel Limited',
    tags: ['JSWSteel', 'Fe550DTMT', 'MaterialSupplier'],
    hashtags: ['#JSWNeosteel', '#Fe550D', '#MaterialSupplier', '#MGRoadBangalore'],
    likesCount: 192,
    viewsCount: 2740,
    liked: false,
    saved: false,
    sharesCount: 41,
    comments: [],
  },
  {
    id: 'eco-builder-column-grid',
    type: 'photo',
    posterRole: 'builder',
    posterName: 'Casagrand Premier Builder Limited',
    posterHandle: 'casagrand_south',
    posterAvatar: builderAvatarImg,
    posterPhone: '+91 44 4411 1111',
    title: 'Casagrand Premier Builder: Chennai, Coimbatore, Hyderabad & Bengaluru',
    caption:
      'Corporate office at 5th Floor, NPL Devi, New No. 111, L.B. Road, Thiruvanmiyur, Chennai 600041 (+91 44 4411 1111 / +91 99629 44444). South India residential communities, villas, and high-rise RCC developments across Tamil Nadu, Karnataka & Telangana.',
    url: columnGridImg,
    thumbnailUrl: columnGridImg,
    aspectRatio: '1:1',
    platform: 'instagram',
    category: 'slab_casting',
    propertyCategory: 'turnkey_build',
    listingStatus: 'South India Builder',
    priceLabel: 'Villas & High-Rise Builds',
    location: 'No. 111, L.B. Road, Thiruvanmiyur, Chennai 600041',
    areaSpec: 'Chennai · Bengaluru · Hyderabad',
    bhkOrType: 'Villa Enclaves & Towers',
    facing: 'RERA Approved Communities',
    possessionStatus: 'Verified Corporate HQ',
    postedAgo: '2 days ago',
    uploadedAt: '2026-11-18',
    architectAttribution: 'Casagrand Premier Builder Ltd',
    tags: ['Casagrand', 'ChennaiBuilders', 'SouthIndiaConstruction'],
    hashtags: ['#Casagrand', '#ChennaiRealEstate', '#BangaloreBuilders', '#SouthIndiaHomes'],
    likesCount: 184,
    viewsCount: 2390,
    liked: false,
    saved: false,
    sharesCount: 23,
    isReel: true,
    duration: '00:52',
    comments: [],
  },
  {
    id: 'eco-re-hsr-pg',
    type: 'photo',
    posterRole: 'real_estate',
    posterName: 'Puravankara Limited',
    posterHandle: 'puravankara_ulsoor',
    posterAvatar: realEstateAvatarImg,
    posterPhone: '+91 80 4455 5555',
    title: 'Puravankara & Provident: Bengaluru, Kochi, Chennai & Hyderabad Homes',
    caption:
      'Headquarters at #130/1, Ulsoor Road, Bengaluru 560042 (+91 80 4455 5555 / +91 80 6772 4000). Luxury Purva residences, Provident homes, and Purva Land plotted developments across South India.',
    url: pgBedroomSuiteImg,
    thumbnailUrl: pgBedroomSuiteImg,
    aspectRatio: '1:1',
    platform: 'instagram',
    category: 'interior_design',
    propertyCategory: 'land_plots',
    listingStatus: 'Apartments & Plotted Land',
    priceLabel: 'Homes & Plotted Enclaves',
    location: '#130/1, Ulsoor Road, Bengaluru 560042',
    areaSpec: 'South India Portfolio',
    bhkOrType: '2/3 BHK & Residential Plots',
    facing: 'RERA Approved',
    possessionStatus: 'Verified Head Office',
    postedAgo: '3 days ago',
    uploadedAt: '2026-11-17',
    architectAttribution: 'Puravankara Limited',
    tags: ['Puravankara', 'UlsoorRoad', 'BengaluruRealEstate'],
    hashtags: ['#Puravankara', '#BengaluruHomes', '#SouthIndiaPlots', '#Ulsoor'],
    likesCount: 218,
    viewsCount: 3190,
    liked: false,
    saved: false,
    sharesCount: 31,
    isReel: true,
    duration: '00:42',
    comments: [],
  },
  {
    id: 'eco-client-handover',
    type: 'photo',
    posterRole: 'client',
    posterName: "ALVI's Client Handover Desk",
    posterHandle: 'alvi_client_handovers',
    posterAvatar: realEstateAvatarImg,
    posterPhone: '+91 94489 49831',
    title: "Verified Client Handover: Mahalakshmi Layout & Yeshwanthpur Terrace Duplex",
    caption:
      "Completed homeowner handover coordinated through ALVI's Architecture, Interior Designers & Construction Company (Yeshwanthpur Industrial Suburb, Mahalakshmi Layout, Bengaluru 560096 · Direct: +91 94489 49831 / +91 94803 16424). Architectural design, BOQ civil execution, and interior joinery under one roof.",
    url: pgTerraceImg,
    thumbnailUrl: pgTerraceImg,
    aspectRatio: '4:5',
    platform: 'all',
    category: 'client_post' as any,
    propertyCategory: 'client_post',
    listingStatus: 'Client Handover Story',
    priceLabel: '₹115 Design · ₹2,190/sq.ft Build',
    location:
      'House 30, 2nd Cross Rd, Yeshwanthpur Industrial Suburb, Mahalakshmi Layout, Bengaluru 560096',
    areaSpec: '30x40 G+2 Duplex Handover',
    bhkOrType: 'Homeowner Design-Build Story',
    facing: 'East Facing',
    possessionStatus: 'Handed Over',
    postedAgo: '4 hrs ago',
    uploadedAt: '2026-11-21',
    architectAttribution: "ALVI's Architecture, Interior Designers & Construction Company",
    tags: ['ClientHandover', 'ALVIsCompany', 'TurnkeySuccess'],
    hashtags: ['#ClientShowcase', '#ALVIsArchitecture', '#DreamHomeBLR', '#RealstateMedia'],
    likesCount: 294,
    viewsCount: 3820,
    liked: true,
    saved: false,
    sharesCount: 38,
    comments: [],
  },
];

// Exported for backward compatibility with any external imports
export const INITIAL_SOCIAL_MEDIA_ITEMS: SocialMediaItem[] = INITIAL_REAL_ESTATE_POSTS;

type PlatformMode =
  | 'instagram'
  | 'facebook'
  | 'dual'
  | 'virtual_tour'
  | 'brochure'
  | 'directory'
  | 'ads_2028';
type IgSubView = 'feed' | 'grid' | 'reels';
type FeedSortBy = 'featured' | 'likes' | 'views' | 'price_asc' | 'price_desc';

interface SocialMediaStudioProps {
  activeProject: Project;
  onOpenWorkflowEngine?: () => void;
}

const formatCompact = (n: number): string => {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
};

const parsePriceToInr = (priceLabel: string): number | null => {
  const lower = (priceLabel || '').toLowerCase().replace(/,/g, '');
  const match = lower.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const val = parseFloat(match[1]);
  if (!Number.isFinite(val)) return null;
  if (lower.includes('cr')) return val * 10_000_000;
  if (/\bl\b|lakh|lac/.test(lower)) return val * 100_000;
  return val;
};

const estimateTotalPropertyInr = (priceLabel: string, areaSpec: string): number => {
  const lower = (priceLabel || '').toLowerCase().replace(/,/g, '');
  const parsed = parsePriceToInr(priceLabel);
  if (!parsed) return 12_500_000;
  if (lower.includes('/ sq') || lower.includes('/sqft') || lower.includes('per sq')) {
    const areaMatch = (areaSpec || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    const sqft = areaMatch ? parseFloat(areaMatch[1]) : 2400;
    const total = parsed * (sqft >= 300 ? sqft : 2400);
    return Math.max(2_500_000, Math.round(total));
  }
  if (lower.includes('/ mo')) {
    // Convert monthly rent into implied asset valuation (~3.5% yield) for reference
    return Math.max(4_500_000, Math.round((parsed * 12) / 0.035));
  }
  return parsed >= 500_000 ? Math.round(parsed) : 12_500_000;
};

const formatInrCompact = (amount: number): string => {
  if (amount >= 10_000_000) return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  if (amount >= 100_000) return `₹${(amount / 100_000).toFixed(2)} L`;
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
};

const LEGACY_FAKE_DIGITS = new Set([
  '8073947241',
  '918073947241',
  '8040923110',
  '918040923110',
  '8040923115',
  '918040923115',
  '8040923118',
  '918040923118',
  '8040923120',
  '918040923120',
  '9845088712',
  '919845088712',
  '9845567890',
  '919845567890',
  '8026704455',
  '918026704455',
  '4428156420',
  '914428156420',
  '9880144510',
  '919880144510',
  '8022248192',
  '918022248192',
  '9845722104',
  '919845722104',
  '9886255310',
  '919886255310',
  '8023533878',
  '918023533878',
  '8028361200',
  '918028361200',
  '9900164528',
  '919900164528',
  '9886033194',
  '919886033194',
]);

const sanitizePartnerPhoneOnPost = (post: RealEstateSocialPost): RealEstateSocialPost => {
  const defaultMatch = INITIAL_REAL_ESTATE_POSTS.find((d) => d.id === post.id);
  if (defaultMatch) {
    return {
      ...post,
      posterName: defaultMatch.posterName,
      posterHandle: defaultMatch.posterHandle,
      posterPhone: defaultMatch.posterPhone,
      location: defaultMatch.location,
      architectAttribution: defaultMatch.architectAttribution,
    };
  }

  const rawDigits = (post.posterPhone || '').replace(/\D/g, '');
  const hasPersonalBranding =
    /gouse/i.test(post.posterName || '') ||
    /gouse/i.test(post.posterHandle || '') ||
    /gouse/i.test(post.architectAttribution || '') ||
    (post.hashtags || []).some((h) => /gouse/i.test(h)) ||
    (post.comments || []).some((c) => /gouse/i.test(c.author || ''));

  let nextPost: RealEstateSocialPost = post;

  if (hasPersonalBranding) {
    nextPost = {
      ...nextPost,
      posterName: /gouse/i.test(nextPost.posterName || '')
        ? ROLE_DIRECTORY[nextPost.posterRole]?.defaultName || 'Prestige Group'
        : nextPost.posterName,
      posterHandle: /gouse/i.test(nextPost.posterHandle || '')
        ? ROLE_DIRECTORY[nextPost.posterRole]?.defaultHandle || 'prestige_group_blr'
        : nextPost.posterHandle,
      architectAttribution: /gouse/i.test(nextPost.architectAttribution || '')
        ? 'Realstate Media Verified'
        : nextPost.architectAttribution,
      hashtags: (nextPost.hashtags || []).filter((h) => !/gouse/i.test(h)),
      comments: (nextPost.comments || []).map((c) => ({
        ...c,
        author: /gouse/i.test(c.author) ? 'alvi_arch_interiors_co' : c.author,
      })),
    };
  }

  if (!nextPost.posterPhone || LEGACY_FAKE_DIGITS.has(rawDigits)) {
    nextPost = {
      ...nextPost,
      posterPhone: ROLE_DIRECTORY[nextPost.posterRole]?.defaultPhone || '+91 94489 49831',
    };
  }
  return nextPost;
};

export const SocialMediaStudio: React.FC<SocialMediaStudioProps> = ({
  activeProject,
}) => {
  const { user } = useAuth();
  const isOwnerUser = isFreeProfile(user);
  const [isPreLaunchStudioOpen, setIsPreLaunchStudioOpen] = useState(false);

  const [posts, setPosts] = useState<RealEstateSocialPost[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validDefaultIds = new Set(INITIAL_REAL_ESTATE_POSTS.map((p) => p.id));
          const customOrValid = parsed.filter(
            (p: RealEstateSocialPost) =>
              p.id.startsWith('eco-user-') ||
              p.id.startsWith('eco-modal-') ||
              p.id.startsWith('eco-agent-') ||
              validDefaultIds.has(p.id)
          );
          const existingIds = new Set(customOrValid.map((p: RealEstateSocialPost) => p.id));
          const missingDefaults = INITIAL_REAL_ESTATE_POSTS.filter((p) => !existingIds.has(p.id));
          return [...missingDefaults, ...customOrValid].map(sanitizePartnerPhoneOnPost);
        }
      }
      const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw);
        if (Array.isArray(legacyParsed)) {
          const customLegacy = legacyParsed
            .filter(
              (p: RealEstateSocialPost) =>
                p.id?.startsWith('eco-user-') ||
                p.id?.startsWith('eco-modal-') ||
                p.id?.startsWith('eco-agent-')
            )
            .map(sanitizePartnerPhoneOnPost);
          if (customLegacy.length > 0) {
            return [...customLegacy, ...INITIAL_REAL_ESTATE_POSTS];
          }
        }
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_REAL_ESTATE_POSTS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
      window.dispatchEvent(new CustomEvent(REALSTATE_SYNC_EVENT));
    } catch {
      // ignore storage quota errors
    }
  }, [posts]);

  const [leads, setLeads] = useState<AdLead[]>(() => {
    try {
      const raw = localStorage.getItem(LEADS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_AD_LEADS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(LEADS_STORAGE_KEY, JSON.stringify(leads));
      window.dispatchEvent(new CustomEvent(REALSTATE_SYNC_EVENT));
    } catch {
      // ignore
    }
  }, [leads]);

  useEffect(() => {
    const syncExternal = () => {
      try {
        const rawPosts = localStorage.getItem(STORAGE_KEY);
        if (rawPosts) {
          const parsed = JSON.parse(rawPosts);
          if (Array.isArray(parsed)) {
            const sanitized = parsed.map(sanitizePartnerPhoneOnPost);
            setPosts((prev) =>
              JSON.stringify(prev) === JSON.stringify(sanitized) ? prev : sanitized
            );
          }
        }
        const rawLeads = localStorage.getItem(LEADS_STORAGE_KEY);
        if (rawLeads) {
          const parsedLeads = JSON.parse(rawLeads);
          if (Array.isArray(parsedLeads)) {
            setLeads((prev) =>
              JSON.stringify(prev) === JSON.stringify(parsedLeads) ? prev : parsedLeads
            );
          }
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener(REALSTATE_SYNC_EVENT, syncExternal);
    return () => window.removeEventListener(REALSTATE_SYNC_EVENT, syncExternal);
  }, []);

  // Active account role (who the user is posting as) + feed filters
  const [activePosterRole, setActivePosterRole] = useState<PosterRole>('real_estate');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<RealEstateCategory>('all');
  const [platformMode, setPlatformMode] = useState<PlatformMode>('instagram');
  const [igSubView, setIgSubView] = useState<IgSubView>('feed');
  const [onlySaved, setOnlySaved] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<FeedSortBy>('featured');

  // Side-by-side Comparison Matrix (up to 3 showcases)
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  // Direct Post Lead Inquiry & Inquiries Inbox Modal State
  const [isInquiriesOpen, setIsInquiriesOpen] = useState(false);
  const [inquiryPost, setInquiryPost] = useState<RealEstateSocialPost | null>(null);
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquiryNote, setInquiryNote] = useState('');
  const [visitSlot, setVisitSlot] = useState('Weekend Morning (10 AM – 1 PM)');
  const [visitDate, setVisitDate] = useState(() =>
    new Date(Date.now() + 86_400_000 * 2).toISOString().slice(0, 10)
  );
  const [inquirySentBanner, setInquirySentBanner] = useState(false);

  // Carousel slide tracking per post
  const [slideIndices, setSlideIndices] = useState<Record<string, number>>({});

  // Dual preview selector
  const [dualPostId, setDualPostId] = useState<string>(INITIAL_REAL_ESTATE_POSTS[0].id);

  // Story Viewer modal
  const [activeStoryIdx, setActiveStoryIdx] = useState<number | null>(null);

  // Full Post Detail / Comments + EMI Estimator Modal
  const [detailPostId, setDetailPostId] = useState<string | null>(null);
  const [detailModalTab, setDetailModalTab] = useState<'overview' | 'calculator'>('overview');
  const [emiPriceInr, setEmiPriceInr] = useState<number>(15_000_000);
  const [emiDownPct, setEmiDownPct] = useState<number>(20);
  const [emiRate, setEmiRate] = useState<number>(8.65);
  const [emiYears, setEmiYears] = useState<number>(20);

  // Upload / Post Project Modal & On-demand AI Assistant Drawer
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [showAiAgentPanel, setShowAiAgentPanel] = useState(false);

  // Inline comment drafts & toggles
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Facebook quick inline composer state
  const [fbDraftText, setFbDraftText] = useState('');
  const [fbDraftTitle, setFbDraftTitle] = useState('');
  const [fbDraftPrice, setFbDraftPrice] = useState(ROLE_DIRECTORY.real_estate.placeholderRate);
  const [fbDraftLocation, setFbDraftLocation] = useState(
    activeProject.location || 'Whitefield, Bengaluru'
  );
  const [fbDraftPhone, setFbDraftPhone] = useState(ROLE_DIRECTORY.real_estate.defaultPhone);
  const [fbDraftCategory, setFbDraftCategory] = useState<Exclude<RealEstateCategory, 'all'>>(
    'for_sale'
  );
  const [fbDraftImageUrl, setFbDraftImageUrl] = useState<string>(duskVillaCampaignImg);
  const [fbShowAttachBar, setFbShowAttachBar] = useState(false);
  const [isDraftingFbAi, setIsDraftingFbAi] = useState(false);

  // Directory Google Map & Search pre-seed when jumping from any feed card
  const [directorySearchSeed, setDirectorySearchSeed] = useState('');

  // Modal New Project Post state
  const [modalRole, setModalRole] = useState<PosterRole>('real_estate');
  const [newCompanyName, setNewCompanyName] = useState(ROLE_DIRECTORY.real_estate.defaultName);
  const [newTitle, setNewTitle] = useState('');
  const [newCaption, setNewCaption] = useState('');
  const [newPrice, setNewPrice] = useState(ROLE_DIRECTORY.real_estate.placeholderRate);
  const [newPhone, setNewPhone] = useState(ROLE_DIRECTORY.real_estate.defaultPhone);
  const [newLocation, setNewLocation] = useState('Whitefield, Bengaluru');
  const [newAreaSpec, setNewAreaSpec] = useState('2,400 sq.ft');
  const [newSpecType, setNewSpecType] = useState('4 BHK Villa / Project');
  const [newCategory, setNewCategory] = useState<Exclude<RealEstateCategory, 'all'>>('for_sale');
  const [newMediaType, setNewMediaType] = useState<'photo' | 'video'>('photo');
  const [newMediaUrl, setNewMediaUrl] = useState<string>(duskVillaCampaignImg);
  const [newGalleryUrls, setNewGalleryUrls] = useState<string[]>([duskVillaCampaignImg]);
  const [newHashtags, setNewHashtags] = useState<string[]>([]);
  const [isDraftingModalAi, setIsDraftingModalAi] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const fbFileInputRef = useRef<HTMLInputElement>(null);

  const handleSelectActiveRole = (role: PosterRole) => {
    setActivePosterRole(role);
    setModalRole(role);
    const meta = ROLE_DIRECTORY[role];
    setNewCompanyName(meta.defaultName);
    setNewPrice(meta.placeholderRate);
    setNewPhone(meta.defaultPhone);
    setNewCategory(meta.defaultCategory);
    setFbDraftCategory(meta.defaultCategory);
    setFbDraftPrice(meta.placeholderRate);
    setFbDraftPhone(meta.defaultPhone);
    if (role === 'architect') {
      setNewSpecType('Concept + BIM + GFC');
      setFbDraftImageUrl(villaElevationImg);
      setNewMediaUrl(villaElevationImg);
      setNewGalleryUrls([villaElevationImg]);
    } else if (role === 'interior_designer') {
      setNewSpecType('Turnkey Interior + Modular Millwork');
      setFbDraftImageUrl(luxuryInteriorLivingImg);
      setNewMediaUrl(luxuryInteriorLivingImg);
      setNewGalleryUrls([luxuryInteriorLivingImg, modularQuartzKitchenImg]);
    } else if (role === 'interior_supplier') {
      setNewSpecType('BWR Marine Ply · Quartz · Hardware · Lighting');
      setFbDraftImageUrl(modularQuartzKitchenImg);
      setNewMediaUrl(modularQuartzKitchenImg);
      setNewGalleryUrls([modularQuartzKitchenImg, modernBathImg]);
    } else if (role === 'builder') {
      setNewSpecType('Turnkey G+2 / Civil Contract');
      setFbDraftImageUrl(siteFramingImg);
      setNewMediaUrl(siteFramingImg);
      setNewGalleryUrls([siteFramingImg]);
    } else if (role === 'material_supplier') {
      setNewSpecType('Bulk Material Supply');
      setFbDraftImageUrl(modernBathImg);
      setNewMediaUrl(modernBathImg);
      setNewGalleryUrls([modernBathImg]);
    } else if (role === 'client') {
      setNewSpecType('Homeowner Showcase / Plot Requirement');
      setFbDraftImageUrl(pgTerraceImg);
      setNewMediaUrl(pgTerraceImg);
      setNewGalleryUrls([pgTerraceImg]);
    } else {
      setNewSpecType('4 BHK Villa / Plot');
      setFbDraftImageUrl(duskVillaCampaignImg);
      setNewMediaUrl(duskVillaCampaignImg);
      setNewGalleryUrls([duskVillaCampaignImg]);
    }
  };

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    const list = posts.filter((post) => {
      if (onlySaved && !post.saved) return false;
      if (roleFilter !== 'all' && post.posterRole !== roleFilter) return false;
      if (categoryFilter !== 'all' && post.propertyCategory !== categoryFilter) return false;
      if (regionFilter !== 'all') {
        const loc = (post.location || '').toLowerCase();
        if (
          regionFilter === 'bangalore' &&
          !loc.includes('bangalore') &&
          !loc.includes('bengaluru') &&
          !loc.includes('whitefield') &&
          !loc.includes('indiranagar') &&
          !loc.includes('sarjapur') &&
          !loc.includes('hsr') &&
          !loc.includes('jigani') &&
          !loc.includes('peenya') &&
          !loc.includes('devanahalli') &&
          !loc.includes('sadashivanagar') &&
          !loc.includes('koramangala') &&
          !loc.includes('bellandur') &&
          !loc.includes('electronic city') &&
          !loc.includes('yeshwanthpur') &&
          !loc.includes('mahalakshmi') &&
          !loc.includes('560096')
        ) {
          return false;
        }
        if (
          regionFilter === 'tamil_nadu' &&
          !loc.includes('chennai') &&
          !loc.includes('tamil nadu') &&
          !loc.includes('coimbatore') &&
          !loc.includes('madurai')
        ) {
          return false;
        }
        if (
          regionFilter === 'telangana' &&
          !loc.includes('hyderabad') &&
          !loc.includes('telangana')
        ) {
          return false;
        }
        if (
          regionFilter === 'karnataka' &&
          !loc.includes('mysore') &&
          !loc.includes('mangalore') &&
          !loc.includes('hubli') &&
          !loc.includes('karnataka')
        ) {
          return false;
        }
        if (
          regionFilter === 'kerala' &&
          !loc.includes('kochi') &&
          !loc.includes('kerala') &&
          !loc.includes('trivandrum')
        ) {
          return false;
        }
      }
      if (
        platformMode === 'instagram' &&
        igSubView === 'reels' &&
        !post.isReel &&
        post.type !== 'video'
      ) {
        return false;
      }
      if (!q) return true;
      const phoneMatch =
        qDigits.length >= 3 && (post.posterPhone || '').replace(/\D/g, '').includes(qDigits);
      return (
        phoneMatch ||
        (post.posterPhone || '').toLowerCase().includes(q) ||
        post.title.toLowerCase().includes(q) ||
        post.posterName.toLowerCase().includes(q) ||
        post.posterHandle.toLowerCase().includes(q) ||
        post.location.toLowerCase().includes(q) ||
        post.priceLabel.toLowerCase().includes(q) ||
        post.caption.toLowerCase().includes(q) ||
        post.bhkOrType.toLowerCase().includes(q) ||
        post.hashtags.join(' ').toLowerCase().includes(q)
      );
    });

    if (sortBy === 'featured') return list;
    return [...list].sort((a, b) => {
      if (sortBy === 'likes') return (b.likesCount || 0) - (a.likesCount || 0);
      if (sortBy === 'views') return (b.viewsCount || 0) - (a.viewsCount || 0);
      const pa = parsePriceToInr(a.priceLabel);
      const pb = parsePriceToInr(b.priceLabel);
      if (pa === null && pb === null) return 0;
      if (pa === null) return 1;
      if (pb === null) return -1;
      return sortBy === 'price_asc' ? pa - pb : pb - pa;
    });
  }, [posts, roleFilter, regionFilter, categoryFilter, onlySaved, searchQuery, platformMode, igSubView, sortBy]);

  const savedPosts = useMemo(() => posts.filter((p) => p.saved), [posts]);

  const feedSummaryStats = useMemo(() => {
    let totalLikes = 0;
    let totalViews = 0;
    for (const p of filteredPosts) {
      totalLikes += p.likesCount || 0;
      totalViews += p.viewsCount || 0;
    }
    return { totalLikes, totalViews };
  }, [filteredPosts]);

  const comparePosts = useMemo(
    () =>
      compareIds
        .map((id) => posts.find((p) => p.id === id))
        .filter((p): p is RealEstateSocialPost => Boolean(p)),
    [compareIds, posts]
  );

  const toggleCompare = (postId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(postId)) return prev.filter((id) => id !== postId);
      if (prev.length >= 3) return [...prev.slice(1), postId];
      return [...prev, postId];
    });
  };

  const roleCounts = useMemo(() => {
    return {
      all: posts.length,
      real_estate: posts.filter((p) => p.posterRole === 'real_estate').length,
      architect: posts.filter((p) => p.posterRole === 'architect').length,
      interior_designer: posts.filter((p) => p.posterRole === 'interior_designer').length,
      interior_supplier: posts.filter((p) => p.posterRole === 'interior_supplier').length,
      builder: posts.filter((p) => p.posterRole === 'builder').length,
      material_supplier: posts.filter((p) => p.posterRole === 'material_supplier').length,
      client: posts.filter((p) => p.posterRole === 'client').length,
    };
  }, [posts]);

  const dualSelectedPost = useMemo(
    () => posts.find((p) => p.id === dualPostId) || filteredPosts[0] || posts[0],
    [posts, dualPostId, filteredPosts]
  );

  const detailPost = useMemo(
    () => (detailPostId ? posts.find((p) => p.id === detailPostId) || null : null),
    [posts, detailPostId]
  );

  useEffect(() => {
    if (!detailPost) return;
    setDetailModalTab('overview');
    setEmiPriceInr(estimateTotalPropertyInr(detailPost.priceLabel, detailPost.areaSpec));
  }, [detailPostId]);

  const emiMetrics = useMemo(() => {
    const downPayment = Math.round(emiPriceInr * (emiDownPct / 100));
    const principal = Math.max(0, emiPriceInr - downPayment);
    const monthlyRate = emiRate / 12 / 100;
    const months = Math.max(12, emiYears * 12);
    const emi =
      monthlyRate > 0
        ? (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
          (Math.pow(1 + monthlyRate, months) - 1)
        : principal / months;
    const totalPayable = emi * months;
    const totalInterest = Math.max(0, totalPayable - principal);
    const stampDutyEst = Math.round(emiPriceInr * 0.066); // Karnataka ~5.6% stamp + 1% reg
    const fiveYearValue = Math.round(emiPriceInr * Math.pow(1.085, 5));
    const monthlyRentalEst = Math.round((emiPriceInr * 0.034) / 12);
    return {
      downPayment,
      principal,
      emi: Math.round(emi),
      totalInterest: Math.round(totalInterest),
      stampDutyEst,
      fiveYearValue,
      monthlyRentalEst,
    };
  }, [emiPriceInr, emiDownPct, emiRate, emiYears]);

  // Engagement Handlers
  const toggleLike = (id: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextLiked = !p.liked;
        return {
          ...p,
          liked: nextLiked,
          likesCount: Math.max(0, (p.likesCount || 0) + (nextLiked ? 1 : -1)),
        };
      })
    );
  };

  const toggleSave = (id: string) => {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, saved: !p.saved } : p)));
  };

  const handleShare = (post: RealEstateSocialPost) => {
    const roleLabel = ROLE_DIRECTORY[post.posterRole].label;
    const text = `[${roleLabel}] ${post.title} — ${post.priceLabel} (${post.location}, ${post.areaSpec})\nPosted by ${post.posterName}\n${post.caption}\n${post.hashtags.join(' ')}\nContact: ${post.posterPhone}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setPosts((prev) =>
      prev.map((p) => (p.id === post.id ? { ...p, sharesCount: p.sharesCount + 1 } : p))
    );
    setCopiedId(post.id);
    setTimeout(() => setCopiedId((cur) => (cur === post.id ? null : cur)), 2000);
  };

  const handleAddComment = (postId: string) => {
    const draft = (commentDrafts[postId] || '').trim();
    if (!draft) return;
    const authorHandle = ROLE_DIRECTORY[activePosterRole].defaultHandle;
    const newComment: PostComment = {
      id: `cmt-${Date.now()}`,
      author: authorHandle,
      text: draft,
      timeAgo: 'Just now',
    };
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p))
    );
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    setExpandedComments((prev) => ({ ...prev, [postId]: true }));
  };

  const handleDeleteCustomPost = (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
    if (detailPostId === id) setDetailPostId(null);
  };

  const handleQuickFbFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFbDraftImageUrl(reader.result);
        setFbShowAttachBar(true);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleOpenPostInquiry = (post: RealEstateSocialPost) => {
    setInquiryPost(post);
    setInquirySentBanner(false);
    setVisitSlot(
      post.posterRole === 'material_supplier' || post.posterRole === 'interior_supplier'
        ? 'BOQ & Rate Card Quote Only'
        : 'Weekend Morning (10 AM – 1 PM)'
    );
    setInquiryNote(`Interested in "${post.title}" (${post.priceLabel}) at ${post.location}`);
  };

  const handleSubmitPostInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquiryPost || !inquiryName.trim() || !inquiryPhone.trim()) return;
    const scheduleTag = visitDate ? `${visitSlot} on ${visitDate}` : visitSlot;
    const baseNote = inquiryNote.trim() || `Requested details for ${inquiryPost.title}`;
    const newLead: AdLead = {
      id: `lead-post-${Date.now()}`,
      campaignName: inquiryPost.title,
      sourceChannel: `Organic Post (${ROLE_DIRECTORY[inquiryPost.posterRole].shortLabel})`,
      leadName: inquiryName.trim(),
      phone: inquiryPhone.trim(),
      requirement: `${baseNote} · Slot: ${scheduleTag}`,
      city: inquiryPost.location,
      budgetHint: inquiryPost.priceLabel,
      status: visitSlot.includes('Quote') ? 'new' : 'visit_booked',
      createdAt: 'Just now',
    };
    setLeads((prev) => [newLead, ...prev]);
    setInquirySentBanner(true);
    setTimeout(() => {
      setInquiryPost(null);
      setInquiryName('');
      setInquiryPhone('');
      setInquiryNote('');
      setInquirySentBanner(false);
    }, 1200);
  };

  const handleAiDraftModalPost = async () => {
    setIsDraftingModalAi(true);
    try {
      const resp = await fetch('/api/media/generate-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: modalRole,
          companyName: newCompanyName,
          title: newTitle,
          priceLabel: newPrice,
          location: newLocation,
          areaSpec: newAreaSpec,
          category: newCategory,
          projectContext: activeProject.description || activeProject.name,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.title && !newTitle.trim()) setNewTitle(data.title);
        if (data.caption) setNewCaption(data.caption);
        if (Array.isArray(data.hashtags)) setNewHashtags(data.hashtags);
      }
    } catch {
      // ignore network issue
    } finally {
      setIsDraftingModalAi(false);
    }
  };

  const handleAiDraftFbPost = async () => {
    setIsDraftingFbAi(true);
    setFbShowAttachBar(true);
    try {
      const roleMeta = ROLE_DIRECTORY[activePosterRole];
      const resp = await fetch('/api/media/generate-post', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: activePosterRole,
          companyName: roleMeta.defaultName,
          title: fbDraftTitle || `${roleMeta.shortLabel} Showcase in ${fbDraftLocation}`,
          priceLabel: fbDraftPrice,
          location: fbDraftLocation,
          areaSpec: activeProject.builtUpAreaSqFt ? `${activeProject.builtUpAreaSqFt} sq.ft` : '2,800 sq.ft',
          category: fbDraftCategory,
          projectContext: activeProject.name,
          platform: 'facebook',
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        if (data.title && !fbDraftTitle.trim()) setFbDraftTitle(data.title);
        if (data.caption) setFbDraftText(data.caption);
      }
    } catch {
      // ignore
    } finally {
      setIsDraftingFbAi(false);
    }
  };

  const handleQuickFbPublish = (e: React.FormEvent) => {
    e.preventDefault();
    const body = fbDraftText.trim();
    if (!body) return;

    const roleMeta = ROLE_DIRECTORY[activePosterRole];
    const statusMap: Record<Exclude<RealEstateCategory, 'all'>, string> = {
      for_sale: 'For Sale',
      for_rent: 'For Rent',
      pg_coliving: 'PG & Co-Living',
      land_plots: 'Land & Plots',
      architectural_design: 'Architecture Project',
      interior_fitout: 'Interior Showcase',
      interior_supply: 'Interior Supply',
      turnkey_build: 'Builder Site Log',
      materials_supply: 'Material Supply',
      client_post: 'Client Post',
    };

    const newPost: RealEstateSocialPost = {
      id: `eco-user-${Date.now()}`,
      projectId: activeProject.id,
      type: 'photo',
      posterRole: activePosterRole,
      posterName: roleMeta.defaultName,
      posterHandle: roleMeta.defaultHandle,
      posterAvatar: roleMeta.avatar,
      posterPhone: fbDraftPhone.trim() || roleMeta.defaultPhone,
      title:
        fbDraftTitle.trim() ||
        `${roleMeta.shortLabel} Update · ${fbDraftLocation.split(',')[0] || 'Bengaluru'}`,
      caption: body,
      url: fbDraftImageUrl || duskVillaCampaignImg,
      thumbnailUrl: fbDraftImageUrl || duskVillaCampaignImg,
      aspectRatio: '16:9',
      platform: 'all',
      category: fbDraftCategory === 'interior_fitout' ? 'interior_design' : 'handover',
      propertyCategory: fbDraftCategory,
      listingStatus: statusMap[fbDraftCategory],
      priceLabel: fbDraftPrice.trim() || roleMeta.placeholderRate,
      location: fbDraftLocation.trim() || 'Bengaluru',
      areaSpec: 'Verified Project',
      bhkOrType: roleMeta.label,
      facing: 'Bengaluru Region',
      possessionStatus: 'Active Post',
      postedAgo: 'Just now',
      uploadedAt: new Date().toISOString().slice(0, 10),
      architectAttribution: roleMeta.defaultName,
      tags: ['BengaluruConstruction', roleMeta.shortLabel.replace(/\s+/g, '')],
      hashtags: [
        '#BengaluruProjects',
        `#${roleMeta.shortLabel.replace(/\s+/g, '')}`,
        '#RealstateMedia',
      ],
      likesCount: 1,
      viewsCount: 15,
      liked: true,
      saved: false,
      sharesCount: 0,
      comments: [],
    };

    setPosts((prev) => [newPost, ...prev]);
    setFbDraftText('');
    setFbDraftTitle('');
    setFbShowAttachBar(false);
    setDualPostId(newPost.id);
  };

  const handleModalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    setNewMediaType(isVideo ? 'video' : 'photo');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewMediaUrl(reader.result);
        setNewGalleryUrls([reader.result]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateModalPost = (e: React.FormEvent) => {
    e.preventDefault();
    const roleMeta = ROLE_DIRECTORY[modalRole];
    const companyName = newCompanyName.trim() || roleMeta.defaultName;
    const handle = companyName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 24) || roleMeta.defaultHandle;

    const statusMap: Record<Exclude<RealEstateCategory, 'all'>, string> = {
      for_sale: 'For Sale',
      for_rent: 'For Rent',
      pg_coliving: 'PG & Co-Living',
      land_plots: 'Land & Plots',
      architectural_design: 'Architecture Project',
      interior_fitout: 'Interior Showcase',
      interior_supply: 'Interior Supply',
      turnkey_build: 'Builder Site Log',
      materials_supply: 'Material Supply',
      client_post: 'Client Post',
    };

    const title = newTitle.trim() || `${roleMeta.shortLabel} Project — ${newLocation}`;
    const caption =
      newCaption.trim() ||
      `Published by ${companyName} (${roleMeta.label}) in ${newLocation}. ${newSpecType} · ${newAreaSpec} · ${newPrice}. Reach out directly for drawings, quotes, or site inspection.`;

    const primaryUrl = newGalleryUrls[0] || newMediaUrl || duskVillaCampaignImg;
    const created: RealEstateSocialPost = {
      id: `eco-modal-${Date.now()}`,
      projectId: activeProject.id,
      type: newMediaType,
      posterRole: modalRole,
      posterName: companyName,
      posterHandle: handle,
      posterAvatar: roleMeta.avatar,
      posterPhone: newPhone.trim() || roleMeta.defaultPhone,
      title,
      caption,
      url: primaryUrl,
      thumbnailUrl: newMediaType === 'photo' ? primaryUrl : duskVillaCampaignImg,
      galleryUrls: newMediaType === 'photo' && newGalleryUrls.length > 1 ? newGalleryUrls : undefined,
      aspectRatio: newMediaType === 'video' ? '9:16' : '4:5',
      platform: 'all',
      category:
        newMediaType === 'video'
          ? '3d_walkthrough'
          : newCategory === 'interior_fitout'
          ? 'interior_design'
          : 'handover',
      propertyCategory: newCategory,
      listingStatus: statusMap[newCategory],
      priceLabel: newPrice.trim() || roleMeta.placeholderRate,
      location: newLocation.trim() || 'Bengaluru',
      areaSpec: newAreaSpec.trim() || '2,400 sq.ft',
      bhkOrType: newSpecType.trim() || roleMeta.label,
      facing: 'Verified Listing',
      possessionStatus: 'Active Now',
      postedAgo: 'Just now',
      uploadedAt: new Date().toISOString().slice(0, 10),
      architectAttribution: companyName,
      tags: [roleMeta.shortLabel.replace(/\s+/g, ''), 'BengaluruProjects'],
      hashtags:
        newHashtags.length > 0
          ? newHashtags
          : [
              `#${roleMeta.shortLabel.replace(/\s+/g, '')}`,
              '#BengaluruRealEstate',
              '#ArchitectureAndBuild',
            ],
      likesCount: 1,
      viewsCount: 18,
      liked: true,
      saved: false,
      sharesCount: 0,
      isReel: newMediaType === 'video',
      duration: newMediaType === 'video' ? '00:45' : undefined,
      comments: [],
    };

    setPosts((prev) => [created, ...prev]);
    setDualPostId(created.id);
    setNewTitle('');
    setNewCaption('');
    setNewHashtags([]);
    setIsComposerOpen(false);
  };

  const whatsappInquiryUrl = (post: RealEstateSocialPost, includeSchedule = false) => {
    const roleLabel = ROLE_DIRECTORY[post.posterRole].label;
    const schedulePart = includeSchedule
      ? ` Preferred slot: ${visitSlot}${visitDate ? ` (${visitDate})` : ''}.`
      : '';
    const msg = encodeURIComponent(
      `Hello ${post.posterName} (${roleLabel}), I saw "${post.title}" (${post.priceLabel}, ${post.location}) on Realstate Media and would like project details.${schedulePart}`
    );
    const digits = formatPhoneToWhatsAppDigits(
      post.posterPhone || ROLE_DIRECTORY[post.posterRole].defaultPhone
    );
    return `https://wa.me/${digits}?text=${msg}`;
  };

  const handleOpenPostOnDirectoryMap = (post: RealEstateSocialPost) => {
    const seed = post.posterName.split(' ')[0] || post.location.split(',')[0] || '';
    setDirectorySearchSeed(seed);
    setPlatformMode('directory');
  };

  const renderMediaFrame = (
    post: RealEstateSocialPost,
    aspectClass: string,
    overlayPrice = true
  ) => {
    const slides = post.galleryUrls && post.galleryUrls.length > 1 ? post.galleryUrls : [post.url];
    const activeSlide = Math.min(slideIndices[post.id] || 0, slides.length - 1);
    const activeUrl = slides[activeSlide] || post.url;

    return (
      <div className={`relative w-full ${aspectClass} bg-slate-900 overflow-hidden select-none`}>
        {post.type === 'video' ? (
          <video
            src={post.url}
            poster={post.thumbnailUrl || duskVillaCampaignImg}
            controls
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <img
            src={activeUrl}
            alt={post.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        )}

        {slides.length > 1 && post.type !== 'video' && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={(e) => {
                e.stopPropagation();
                setSlideIndices((prev) => ({
                  ...prev,
                  [post.id]: (activeSlide - 1 + slides.length) % slides.length,
                }));
              }}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white flex items-center justify-center border border-white/20 z-10"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={(e) => {
                e.stopPropagation();
                setSlideIndices((prev) => ({
                  ...prev,
                  [post.id]: (activeSlide + 1) % slides.length,
                }));
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white flex items-center justify-center border border-white/20 z-10"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-slate-950/80 text-[11px] font-medium text-white tabular-nums z-10">
              {activeSlide + 1}/{slides.length}
            </div>
          </>
        )}

        {overlayPrice && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent flex items-end justify-between px-4 pb-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-200 truncate">
                {ROLE_DIRECTORY[post.posterRole].shortLabel} · {post.bhkOrType} · {post.areaSpec}
              </p>
            </div>
            <span className="text-sm font-bold text-white tabular-nums shrink-0 ml-3">
              {post.priceLabel}
            </span>
          </div>
        )}
      </div>
    );
  };

  // Reusable Instagram Card
  const renderInstagramCard = (post: RealEstateSocialPost, compact = false) => {
    const roleMeta = ROLE_DIRECTORY[post.posterRole];
    const showAllComments = !!expandedComments[post.id];
    const visibleComments = showAllComments ? post.comments : post.comments.slice(-2);

    return (
      <article
        key={`ig-${post.id}`}
        className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden flex flex-col"
      >
        {/* IG Card Header */}
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-full p-[2px] bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600 shrink-0">
              <img
                src={post.posterAvatar || roleMeta.avatar}
                alt={post.posterName}
                referrerPolicy="no-referrer"
                className="w-full h-full rounded-full object-cover border-2 border-slate-950"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-semibold text-white truncate">
                  {post.posterHandle}
                </span>
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className={`text-[11px] font-semibold ${roleMeta.accentText} shrink-0`}>
                  · {roleMeta.shortLabel}
                </span>
                <span className="text-xs text-slate-500 shrink-0">· {post.postedAgo}</span>
              </div>
              <p className="text-xs text-slate-400 truncate flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                <span className="truncate">
                  {post.location} · {post.listingStatus}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenPostOnDirectoryMap(post)}
              title="Pin firm & region on Google Map"
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 px-2 py-1 rounded-lg hover:bg-slate-800 transition flex items-center gap-1 whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Map</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenPostInquiry(post)}
              className="text-xs font-semibold text-sky-400 hover:text-sky-300 px-2.5 py-1 rounded-lg hover:bg-slate-800 transition whitespace-nowrap"
            >
              Inquire
            </button>
            {post.id.startsWith('eco-user-') || post.id.startsWith('eco-modal-') ? (
              <button
                type="button"
                onClick={() => handleDeleteCustomPost(post.id)}
                title="Remove post"
                className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDetailPostId(post.id)}
                title="Open project details"
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Media Area */}
        <div className="group cursor-pointer" onClick={() => setDetailPostId(post.id)}>
          {renderMediaFrame(post, compact ? 'aspect-square' : 'aspect-[4/5]', true)}
        </div>

        {/* IG Action Bar */}
        <div className="px-4 pt-3 pb-2 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => toggleLike(post.id)}
              aria-label="Like post"
              className="flex items-center gap-1.5 text-slate-200 hover:text-rose-400 transition"
            >
              <Heart
                className={`w-5 h-5 transition-transform active:scale-125 ${
                  post.liked ? 'fill-rose-500 text-rose-500' : 'text-slate-200'
                }`}
              />
              <span className="text-xs font-semibold tabular-nums">
                {(post.likesCount || 0).toLocaleString()}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
              }
              aria-label="Toggle comments"
              className="flex items-center gap-1.5 text-slate-200 hover:text-sky-400 transition"
            >
              <MessageCircle className="w-5 h-5" />
              <span className="text-xs font-semibold tabular-nums">{post.comments.length}</span>
            </button>

            <button
              type="button"
              onClick={() => handleShare(post)}
              aria-label="Copy and share project"
              className="flex items-center gap-1.5 text-slate-200 hover:text-emerald-400 transition"
            >
              {copiedId === post.id ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span className="text-xs font-medium text-emerald-400">Copied</span>
                </>
              ) : (
                <Send className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => toggleCompare(post.id)}
              aria-label="Compare showcase"
              title={
                compareIds.includes(post.id)
                  ? 'Remove from compare matrix'
                  : 'Add to side-by-side compare (up to 3)'
              }
              className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 border transition ${
                compareIds.includes(post.id)
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{compareIds.includes(post.id) ? 'Comparing' : 'Compare'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleSave(post.id)}
              aria-label="Save project"
              className="text-slate-300 hover:text-amber-400 transition"
            >
              <Bookmark
                className={`w-5 h-5 ${post.saved ? 'fill-amber-400 text-amber-400' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Caption & Specs */}
        <div className="px-4 pb-3 space-y-1.5 text-sm">
          <div className="flex items-baseline justify-between gap-2 border-b border-slate-800/80 pb-2">
            <h4 className="font-semibold text-white text-sm leading-snug">{post.title}</h4>
            <span className="text-xs font-semibold text-amber-300 tabular-nums whitespace-nowrap shrink-0">
              {post.priceLabel}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5 pb-1 border-b border-slate-800/60">
            <a
              href={`tel:${post.posterPhone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200 tabular-nums"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{post.posterPhone}</span>
            </a>
            <a
              href={buildGoogleMapsSearchUrl(post.posterName, post.location)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300"
            >
              <Navigation className="w-3 h-3" />
              <span>Google Maps</span>
            </a>
          </div>

          <p className="text-slate-300 text-[13px] leading-relaxed">
            <span className="font-semibold text-white mr-1.5">{post.posterHandle}</span>
            {post.caption}
          </p>

          <p className="text-xs text-sky-400/90 leading-relaxed">
            {post.hashtags.join(' ')}
          </p>

          {post.comments.length > 2 && !showAllComments && (
            <button
              type="button"
              onClick={() => setExpandedComments((prev) => ({ ...prev, [post.id]: true }))}
              className="text-xs text-slate-400 hover:text-slate-200 transition pt-0.5"
            >
              View all {post.comments.length} comments
            </button>
          )}

          {visibleComments.length > 0 && (
            <div className="space-y-1 pt-1">
              {visibleComments.map((c) => (
                <div
                  key={c.id}
                  className="text-xs text-slate-300 flex items-baseline justify-between gap-2"
                >
                  <p className="leading-snug">
                    <span className="font-semibold text-white mr-1.5">{c.author}</span>
                    {c.text}
                  </p>
                  <span className="text-[11px] text-slate-500 shrink-0">{c.timeAgo}</span>
                </div>
              ))}
            </div>
          )}

          {/* Add Comment */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAddComment(post.id);
            }}
            className="flex items-center gap-2 pt-2 border-t border-slate-800/80 mt-2"
          >
            <input
              type="text"
              value={commentDrafts[post.id] || ''}
              onChange={(e) =>
                setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
              }
              placeholder="Ask about BOQ rates, drawings, supply MOQ, or visit..."
              className="flex-1 bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none py-1"
            />
            <button
              type="submit"
              disabled={!(commentDrafts[post.id] || '').trim()}
              className="text-xs font-semibold text-sky-400 hover:text-sky-300 disabled:text-slate-600 transition whitespace-nowrap"
            >
              Post
            </button>
          </form>
        </div>
      </article>
    );
  };

  // Reusable Facebook Page Feed Card
  const renderFacebookCard = (post: RealEstateSocialPost) => {
    const roleMeta = ROLE_DIRECTORY[post.posterRole];
    const showComments = !!expandedComments[post.id] || post.comments.length > 0;

    return (
      <article
        key={`fb-${post.id}`}
        className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden"
      >
        {/* FB Header */}
        <div className="px-4 pt-4 pb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={post.posterAvatar || roleMeta.avatar}
              alt={post.posterName}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-semibold text-white">{post.posterName}</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1877F2] shrink-0" />
                <span className={`text-xs font-semibold ${roleMeta.accentText}`}>
                  · {roleMeta.label}
                </span>
              </div>
              <p className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                <span>{post.postedAgo}</span>
                <span>·</span>
                <span className="text-slate-300">{post.location}</span>
                <span>·</span>
                <span className="text-sky-400 font-medium">{post.listingStatus}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => toggleSave(post.id)}
              title={post.saved ? 'Remove from saved' : 'Save project'}
              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition"
            >
              <Bookmark className={`w-4 h-4 ${post.saved ? 'fill-amber-400 text-amber-400' : ''}`} />
            </button>
            {(post.id.startsWith('eco-user-') || post.id.startsWith('eco-modal-')) && (
              <button
                type="button"
                onClick={() => handleDeleteCustomPost(post.id)}
                title="Delete post"
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* FB Headline & Spec Line */}
        <div className="px-4 pb-3 space-y-2">
          <div className="flex items-baseline justify-between gap-3 flex-wrap">
            <h4 className="text-base font-semibold text-white">{post.title}</h4>
            <span className="text-base font-bold text-emerald-400 tabular-nums">
              {post.priceLabel}
            </span>
          </div>
          <p className="text-xs text-slate-300 font-medium">
            {post.bhkOrType} · {post.areaSpec} · {post.facing} · {post.possessionStatus}
          </p>
          <p className="text-sm text-slate-300 leading-relaxed">{post.caption}</p>
        </div>

        {/* Full-bleed Media */}
        <div
          className="group cursor-pointer border-y border-slate-800"
          onClick={() => setDetailPostId(post.id)}
        >
          {renderMediaFrame(post, 'aspect-[16/10]', false)}
        </div>

        {/* Marketplace / Vendor CTA Bar inside FB Post */}
        <div className="px-4 py-2.5 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">
              {roleMeta.label} · {post.location}
            </p>
            <p className="text-xs font-semibold text-white truncate">
              {post.bhkOrType} · {post.priceLabel}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <a
              href={`tel:${post.posterPhone.replace(/\s+/g, '')}`}
              className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-emerald-500/60 text-xs font-semibold text-emerald-300 flex items-center gap-1.5 transition whitespace-nowrap tabular-nums"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call {post.posterPhone}</span>
            </a>
            <button
              type="button"
              onClick={() => handleOpenPostOnDirectoryMap(post)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-sky-500/60 text-xs font-medium text-sky-300 flex items-center gap-1 transition whitespace-nowrap"
              title="View on Realstate Media Google Map"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Map</span>
            </button>
            <a
              href={buildGoogleMapsSearchUrl(post.posterName, post.location)}
              target="_blank"
              rel="noreferrer"
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-300 flex items-center gap-1 transition whitespace-nowrap"
              title="Open directions in Google Maps"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Google Maps</span>
            </a>
            <button
              type="button"
              onClick={() => toggleCompare(post.id)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 transition whitespace-nowrap ${
                compareIds.includes(post.id)
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'border-slate-700 hover:border-slate-500 text-slate-300'
              }`}
              title="Compare side-by-side (up to 3)"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>{compareIds.includes(post.id) ? 'Added' : 'Compare'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenPostInquiry(post)}
              className="px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-semibold transition whitespace-nowrap"
            >
              {post.posterRole === 'material_supplier' || post.posterRole === 'interior_supplier'
                ? 'Request Quote'
                : post.posterRole === 'architect' || post.posterRole === 'interior_designer'
                ? 'Book Consult'
                : post.posterRole === 'builder'
                ? 'Request BOQ'
                : 'Schedule Visit'}
            </button>
          </div>
        </div>

        {/* FB Engagement Metrics */}
        <div className="px-4 py-2 flex items-center justify-between text-xs text-slate-400 border-b border-slate-800/80 tabular-nums">
          <div className="flex items-center gap-1.5">
            <ThumbsUp className="w-3.5 h-3.5 text-[#1877F2]" />
            <span>{(post.likesCount || 0).toLocaleString()} reactions</span>
          </div>
          <div className="flex items-center gap-3">
            <span>{post.comments.length} comments</span>
            <span>{post.sharesCount} shares</span>
          </div>
        </div>

        {/* FB Action Row */}
        <div className="grid grid-cols-3 divide-x divide-slate-800/70 border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => toggleLike(post.id)}
            className={`py-2.5 flex items-center justify-center gap-2 text-xs font-semibold transition hover:bg-slate-800/60 ${
              post.liked ? 'text-[#1877F2]' : 'text-slate-300'
            }`}
          >
            <ThumbsUp className={`w-4 h-4 ${post.liked ? 'fill-[#1877F2]' : ''}`} />
            <span>{post.liked ? 'Liked' : 'Like'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setExpandedComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
            }
            className="py-2.5 flex items-center justify-center gap-2 text-xs font-semibold text-slate-300 hover:bg-slate-800/60 transition"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Comment</span>
          </button>

          <button
            type="button"
            onClick={() => handleShare(post)}
            className="py-2.5 flex items-center justify-center gap-2 text-xs font-semibold text-slate-300 hover:bg-slate-800/60 transition"
          >
            {copiedId === post.id ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-400">Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>

        {/* FB Comments */}
        {showComments && (
          <div className="px-4 py-3 bg-slate-950/40 space-y-2.5">
            {post.comments.map((c) => (
              <div key={c.id} className="flex items-start gap-2.5">
                <img
                  src={architectAvatarImg}
                  alt={c.author}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover border border-slate-700 shrink-0 mt-0.5"
                />
                <div className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{c.author}</span>
                    <span className="text-[11px] text-slate-500">{c.timeAgo}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{c.text}</p>
                </div>
              </div>
            ))}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddComment(post.id);
              }}
              className="flex items-center gap-2 pt-1"
            >
              <img
                src={ROLE_DIRECTORY[activePosterRole].avatar}
                alt="Active User"
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover border border-slate-700 shrink-0"
              />
              <input
                type="text"
                value={commentDrafts[post.id] || ''}
                onChange={(e) =>
                  setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                }
                placeholder={`Comment as ${ROLE_DIRECTORY[activePosterRole].defaultName}...`}
                className="flex-1 bg-slate-900 border border-slate-800 focus:border-[#1877F2] rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!(commentDrafts[post.id] || '').trim()}
                className="px-3 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166fe5] disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition whitespace-nowrap"
              >
                Reply
              </button>
            </form>
          </div>
        )}
      </article>
    );
  };

  const roleTabs: { id: RoleFilter; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'all', label: `All Ecosystem (${roleCounts.all})`, icon: Building2 },
    { id: 'real_estate', label: `Real Estate (${roleCounts.real_estate})`, icon: Home },
    { id: 'architect', label: `Architects (${roleCounts.architect})`, icon: PenTool },
    { id: 'interior_designer', label: `Interiors (${roleCounts.interior_designer})`, icon: Sofa },
    {
      id: 'interior_supplier',
      label: `Interior Suppliers (${roleCounts.interior_supplier})`,
      icon: Lamp,
    },
    { id: 'builder', label: `Builders (${roleCounts.builder})`, icon: HardHat },
    {
      id: 'material_supplier',
      label: `Material Suppliers (${roleCounts.material_supplier})`,
      icon: Package,
    },
    { id: 'client', label: `Clients (${roleCounts.client})`, icon: UserCheck },
  ];

  const regionTabs: { id: RegionFilter; label: string }[] = [
    { id: 'all', label: 'All Bangalore & South' },
    { id: 'bangalore', label: 'Bangalore Metro' },
    { id: 'tamil_nadu', label: 'Chennai / TN' },
    { id: 'telangana', label: 'Hyderabad / TS' },
    { id: 'karnataka', label: 'Mysore / Karnataka' },
    { id: 'kerala', label: 'Kochi / Kerala' },
  ];

  const categoryTabs: { id: RealEstateCategory; label: string }[] = [
    { id: 'all', label: 'All Work' },
    { id: 'for_sale', label: 'For Sale' },
    { id: 'for_rent', label: 'Rent & PG' },
    { id: 'architectural_design', label: 'Architecture & 3D' },
    { id: 'interior_fitout', label: 'Interiors & Modular' },
    { id: 'interior_supply', label: 'Interior Suppliers' },
    { id: 'turnkey_build', label: 'Builder Turnkey' },
    { id: 'materials_supply', label: 'Material Suppliers' },
    { id: 'client_post', label: 'Client Stories & Requests' },
  ];

  const activeAccount = ROLE_DIRECTORY[activePosterRole];
  const isFeedMode =
    platformMode === 'instagram' || platformMode === 'facebook' || platformMode === 'dual';
  const isTourOrBrochureMode =
    platformMode === 'virtual_tour' || platformMode === 'brochure';
  const hasActiveFilters =
    roleFilter !== 'all' ||
    regionFilter !== 'all' ||
    categoryFilter !== 'all' ||
    onlySaved ||
    searchQuery.trim().length > 0;

  const feedLayoutControl = (
    <div className="flex items-center justify-between gap-3 flex-wrap bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5">
      <div className="flex items-center gap-1.5 overflow-x-auto">
        <span className="text-xs font-medium text-slate-400 mr-1 whitespace-nowrap shrink-0">
          Layout:
        </span>
        {[
          {
            id: 'ig-feed',
            label: 'Feed',
            active: platformMode === 'instagram' && igSubView === 'feed',
            onClick: () => {
              setPlatformMode('instagram');
              setIgSubView('feed');
            },
          },
          {
            id: 'ig-grid',
            label: 'Grid',
            active: platformMode === 'instagram' && igSubView === 'grid',
            onClick: () => {
              setPlatformMode('instagram');
              setIgSubView('grid');
            },
          },
          {
            id: 'ig-reels',
            label: 'Reels',
            active: platformMode === 'instagram' && igSubView === 'reels',
            onClick: () => {
              setPlatformMode('instagram');
              setIgSubView('reels');
            },
          },
          {
            id: 'fb-page',
            label: 'Facebook View',
            active: platformMode === 'facebook',
            onClick: () => setPlatformMode('facebook'),
          },
          {
            id: 'dual-view',
            label: 'Dual Split',
            active: platformMode === 'dual',
            onClick: () => setPlatformMode('dual'),
          },
        ].map((view) => (
          <button
            key={view.id}
            type="button"
            onClick={view.onClick}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              view.active
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            {view.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="hidden sm:flex items-center gap-3 text-xs text-slate-400 tabular-nums border-r border-slate-800 pr-3">
          <span className="inline-flex items-center gap-1" title="Total filtered views">
            <Eye className="w-3.5 h-3.5 text-sky-400" />
            {formatCompact(feedSummaryStats.totalViews)} views
          </span>
          <span className="inline-flex items-center gap-1" title="Total filtered likes">
            <Heart className="w-3.5 h-3.5 text-rose-400" />
            {formatCompact(feedSummaryStats.totalLikes)} likes
          </span>
        </div>

        <label className="inline-flex items-center gap-1.5 text-xs text-slate-300">
          <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
          <select
            aria-label="Sort showcases"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as FeedSortBy)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs font-medium text-white focus:outline-none focus:border-sky-500"
          >
            <option value="featured">Sort: Featured</option>
            <option value="likes">Most Liked</option>
            <option value="views">Most Viewed</option>
            <option value="price_asc">Rate / Budget: Low → High</option>
            <option value="price_desc">Rate / Budget: High → Low</option>
          </select>
        </label>

        {comparePosts.length > 0 && (
          <button
            type="button"
            onClick={() => setIsCompareOpen(true)}
            className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap tabular-nums"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Compare ({comparePosts.length}/3)</span>
          </button>
        )}

        <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
          {filteredPosts.length} of {posts.length} showcases
        </span>
      </div>
    </div>
  );

  if (!isPreLaunchStudioOpen || !isOwnerUser) {
    return (
      <RealstateMediaLaunchView
        activeProject={activeProject}
        isOwnerUser={isOwnerUser}
        onEnterPreLaunchPreview={() => setIsPreLaunchStudioOpen(true)}
      />
    );
  }

  return (
    <div className="space-y-5 text-slate-100">
      {/* Owner Pre-Launch Banner */}
      <div className="rounded-xl bg-slate-900 border border-amber-500/35 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-200">
          <Clock className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong className="text-amber-300">Owner Pre-Launch Preview</strong> · Realstate Media public launch is scheduled for{' '}
            <strong className="text-white">1 Jan 2027</strong> (Paid Ads Scheduled Launch{' '}
            <strong className="text-white">2028</strong>)
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsPreLaunchStudioOpen(false)}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-colors whitespace-nowrap"
        >
          Back to Launch Schedule
        </button>
      </div>

      {/* Compact Executive Workspace Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-400 font-medium truncate">
              Realstate Media · {activeProject.name}
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight mt-0.5">
              Realstate Media
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Verified architectural showcases, Bangalore &amp; South India partners with Google Map, and direct business inquiries.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => setShowAiAgentPanel((v) => !v)}
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                showAiAgentPanel
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Assistant</span>
            </button>

            <button
              id="btn-realstate-inquiries"
              type="button"
              onClick={() => setIsInquiriesOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-emerald-500/50 text-emerald-300 font-semibold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 tabular-nums"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Inquiries ({leads.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalRole(activePosterRole);
                setIsComposerOpen(true);
              }}
              className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Post Project</span>
            </button>
          </div>
        </div>

        {/* Clean 4-Tab Primary Workspace Navigation */}
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800 flex-wrap">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => {
                if (!isFeedMode) setPlatformMode('instagram');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 border ${
                isFeedMode
                  ? 'bg-slate-800 border-slate-600 text-white'
                  : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Project Feed</span>
            </button>

            <button
              type="button"
              onClick={() => setPlatformMode('directory')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 border ${
                platformMode === 'directory'
                  ? 'bg-slate-800 border-slate-600 text-white'
                  : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Partners &amp; Google Map</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isTourOrBrochureMode) setPlatformMode('virtual_tour');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 border ${
                isTourOrBrochureMode
                  ? 'bg-slate-800 border-slate-600 text-white'
                  : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>360° Tour &amp; Lookbook</span>
            </button>

            <button
              id="btn-realstate-upcoming-ads-2028"
              type="button"
              onClick={() => setPlatformMode('ads_2028')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 border ${
                platformMode === 'ads_2028'
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-amber-500/10 border-amber-500/35 text-amber-300 hover:bg-amber-500/20'
              }`}
              title="Paid Ads Section is not available now — Scheduled Launch 2028"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Ads (Scheduled Launch 2028)</span>
            </button>
          </div>

          {isTourOrBrochureMode && (
            <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-1">
              <button
                type="button"
                onClick={() => setPlatformMode('virtual_tour')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                  platformMode === 'virtual_tour'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                360° Tour
              </button>
              <button
                type="button"
                onClick={() => setPlatformMode('brochure')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap ${
                  platformMode === 'brochure'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                PDF Lookbook
              </button>
            </div>
          )}
        </div>

        {/* Unified Single-Row Search & Filter Bar (Feed Views Only) */}
        {isFeedMode && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ALVI's, firms, cities, marble, TMT, or phone..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-lg pl-8 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by industry role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
              className="bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none"
            >
              {roleTabs.map((rt) => (
                <option key={rt.id} value={rt.id} className="bg-slate-900">
                  {rt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by region"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value as RegionFilter)}
              className="bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none"
            >
              {regionTabs.map((rg) => (
                <option key={rg.id} value={rg.id} className="bg-slate-900">
                  {rg.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by work category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as RealEstateCategory)}
              className="bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-lg px-3 py-2 text-xs font-medium text-slate-200 focus:outline-none"
            >
              {categoryTabs.map((cat) => (
                <option key={cat.id} value={cat.id} className="bg-slate-900">
                  {cat.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlySaved((v) => !v)}
              className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
                onlySaved
                  ? 'bg-amber-500/15 border-amber-500/60 text-amber-300'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${onlySaved ? 'fill-amber-400 text-amber-400' : ''}`}
              />
              <span>Saved ({savedPosts.length})</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDirectorySearchSeed(searchQuery);
                setPlatformMode('directory');
              }}
              className="px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 text-xs font-semibold text-emerald-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
              title="Open Bangalore & South India Partners on Google Map"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Map View</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setRoleFilter('all');
                  setRegionFilter('all');
                  setCategoryFilter('all');
                  setOnlySaved(false);
                  setSearchQuery('');
                }}
                className="px-2.5 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white transition whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>
        )}
      </div>

      {/* On-Demand Real Estate & Media AI Agent Studio */}
      {showAiAgentPanel && (
        <RealEstateMediaAgentPanel
          activeProject={activeProject}
          contextSection={platformMode === 'ads_2028' ? 'ads_2028' : 'media'}
          onOpenSection={(tab) => setPlatformMode(tab)}
        />
      )}

      {/* ===================================================================== */}
      {/* VIEW 1: PROJECT SHOWCASE FEED (CARDS / GRID / REELS)                   */}
      {/* ===================================================================== */}
      {platformMode === 'instagram' && (
        <div className="space-y-4">
          {feedLayoutControl}

          {/* Clean Featured Story Highlights Strip */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-300">
                Featured Highlights
              </span>
              <span className="text-xs text-slate-500">Tap any highlight for quick details</span>
            </div>
            <div className="flex items-center gap-4 overflow-x-auto pb-1">
              {STORY_HIGHLIGHTS.map((story, index) => (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setActiveStoryIdx(index)}
                  className="flex flex-col items-center gap-1.5 group shrink-0 w-24 focus:outline-none"
                >
                  <div className="w-14 h-14 rounded-full p-[2px] bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600 group-hover:scale-105 transition-transform">
                    <img
                      src={story.imageUrl}
                      alt={story.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover border-2 border-slate-950"
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-200 group-hover:text-white truncate w-full text-center">
                    {story.label}
                  </span>
                  <span
                    className={`text-[10px] font-medium ${ROLE_DIRECTORY[story.role].accentText} -mt-1`}
                  >
                    {ROLE_DIRECTORY[story.role].shortLabel}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* IG Sub-View Content */}
          {filteredPosts.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-white">No projects match this filter</p>
              <p className="text-xs text-slate-400">
                Switch back to All Ecosystem or post a new project using the button above.
              </p>
            </div>
          ) : igSubView === 'feed' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {filteredPosts.map((post) => renderInstagramCard(post, false))}
            </div>
          ) : igSubView === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
              {filteredPosts.map((post) => {
                const roleMeta = ROLE_DIRECTORY[post.posterRole];
                return (
                  <button
                    key={`grid-${post.id}`}
                    type="button"
                    onClick={() => setDetailPostId(post.id)}
                    className="group relative aspect-square bg-slate-900 border border-slate-800 overflow-hidden rounded-lg text-left focus:outline-none"
                  >
                    <img
                      src={post.thumbnailUrl || post.url}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {(post.isReel || post.type === 'video') && (
                      <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-slate-950/75 flex items-center justify-center text-white">
                        <Play className="w-3.5 h-3.5 fill-white" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent flex flex-col justify-end p-3">
                      <span className={`text-[11px] font-semibold ${roleMeta.accentText}`}>
                        {roleMeta.label} · {post.posterHandle}
                      </span>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <span className="text-xs font-bold text-white tabular-nums">
                          {post.priceLabel}
                        </span>
                        <div className="flex items-center gap-2.5 text-xs text-slate-200 tabular-nums">
                          <span className="flex items-center gap-1">
                            <Heart className="w-3.5 h-3.5 fill-white" />
                            {post.likesCount || 0}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircle className="w-3.5 h-3.5" />
                            {post.comments.length}
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-300 truncate mt-0.5">
                        {post.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredPosts.map((post) => {
                const roleMeta = ROLE_DIRECTORY[post.posterRole];
                return (
                  <div
                    key={`reel-${post.id}`}
                    className="group relative aspect-[9/16] max-h-[540px] w-full bg-slate-900 border border-slate-800 rounded-xl overflow-hidden flex flex-col justify-end"
                  >
                    <img
                      src={post.thumbnailUrl || post.url}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      onClick={() => setDetailPostId(post.id)}
                      className="absolute inset-0 w-full h-full object-cover cursor-pointer group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />

                    <div className="relative z-10 p-4 flex items-end justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className={`text-xs font-semibold ${roleMeta.accentText} tabular-nums`}>
                          {roleMeta.label} · {post.priceLabel}
                        </p>
                        <h4 className="text-sm font-bold text-white leading-snug line-clamp-2">
                          {post.title}
                        </h4>
                        <p className="text-xs text-slate-300 truncate">
                          {post.posterName} · {post.location}
                        </p>
                      </div>

                      <div className="flex flex-col items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleLike(post.id)}
                          className="flex flex-col items-center gap-0.5 text-white"
                        >
                          <Heart
                            className={`w-6 h-6 ${
                              post.liked ? 'fill-rose-500 text-rose-500' : ''
                            }`}
                          />
                          <span className="text-[11px] font-semibold tabular-nums">
                            {formatCompact(post.likesCount || 0)}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDetailPostId(post.id)}
                          className="flex flex-col items-center gap-0.5 text-white"
                        >
                          <MessageCircle className="w-6 h-6" />
                          <span className="text-[11px] font-semibold tabular-nums">
                            {post.comments.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleSave(post.id)}
                          className="flex flex-col items-center gap-0.5 text-white"
                        >
                          <Bookmark
                            className={`w-5 h-5 ${
                              post.saved ? 'fill-amber-400 text-amber-400' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2: FACEBOOK INDUSTRY PAGE & MARKETPLACE FEED MODEL                */}
      {/* ===================================================================== */}
      {platformMode === 'facebook' && (
        <div className="space-y-4">
          {feedLayoutControl}
          {/* Facebook Cover & Page Banner */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="relative h-44 sm:h-56 w-full bg-slate-950">
              <img
                src={villaExteriorImg}
                alt="Realstate Media Community"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="flex items-end gap-3.5">
                  <img
                    src={activeAccount.avatar}
                    alt={activeAccount.defaultName}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-4 border-slate-900 shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h2 className="text-lg sm:text-xl font-bold text-white">
                        {activeAccount.defaultName}
                      </h2>
                      <CheckCircle2 className="w-4 h-4 text-[#1877F2] shrink-0" />
                      <span className={`text-xs font-semibold ${activeAccount.accentText}`}>
                        · {activeAccount.label}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Real Estate · Architects · Turnkey Builders · Material Suppliers Hub · Bengaluru
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <a
                    href={`tel:${activeAccount.defaultPhone.replace(/\s+/g, '')}`}
                    className="px-3.5 py-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-white flex items-center gap-1.5 transition whitespace-nowrap tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{activeAccount.defaultPhone}</span>
                  </a>
                  <a
                    href={`https://wa.me/${formatPhoneToWhatsAppDigits(
                      activeAccount.defaultPhone
                    )}?text=${encodeURIComponent(
                      `Hello ${activeAccount.defaultName}, I would like to connect regarding your ${activeAccount.label} portfolio in Bangalore & South India.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-lg bg-[#1877F2] hover:bg-[#166fe5] text-white text-xs font-semibold transition whitespace-nowrap"
                  >
                    Message {activeAccount.shortLabel}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* 2-Column Facebook Desktop Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
            {/* Left Main FB Feed + Multi-Role Inline Composer */}
            <div className="space-y-5 min-w-0">
              <form
                onSubmit={handleQuickFbPublish}
                className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3"
              >
                {/* Role Pills Row inside Composer */}
                <div className="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-slate-800/80">
                  <span className="text-xs font-semibold text-slate-400">
                    Create Post As:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(['real_estate', 'architect', 'interior_designer', 'interior_supplier', 'builder', 'material_supplier', 'client'] as PosterRole[]).map(
                      (r) => {
                        const selected = activePosterRole === r;
                        return (
                          <button
                            key={`fb-role-${r}`}
                            type="button"
                            onClick={() => handleSelectActiveRole(r)}
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition ${
                              selected
                                ? 'bg-[#1877F2] text-white'
                                : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                            }`}
                          >
                            {ROLE_DIRECTORY[r].shortLabel}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <img
                    src={activeAccount.avatar}
                    alt={activeAccount.defaultName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
                  />
                  <div className="flex-1 space-y-2">
                    {fbShowAttachBar && (
                      <input
                        type="text"
                        value={fbDraftTitle}
                        onChange={(e) => setFbDraftTitle(e.target.value)}
                        placeholder={`Project headline (e.g. ${
                          activePosterRole === 'architect'
                            ? 'Modern 40x60 Villa 3D Elevation & GFC Plan'
                            : activePosterRole === 'interior_designer'
                            ? 'Fluted Oak Living & Statuario Quartz Kitchen'
                            : activePosterRole === 'interior_supplier'
                            ? 'BWR Marine Ply, Veneer & Hettich Hardware Wholesale'
                            : activePosterRole === 'builder'
                            ? 'G+2 Turnkey RCC Slab Casting Complete'
                            : activePosterRole === 'material_supplier'
                            ? 'Italian Marble & Fe-550D TMT Ready Stock'
                            : activePosterRole === 'client'
                            ? 'Our Completed 30x40 Home or Looking for Architect & Builder'
                            : 'Whitefield 3 BHK Ready Villa Open House'
                        })`}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-[#1877F2] rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none"
                      />
                    )}
                    <textarea
                      rows={2}
                      value={fbDraftText}
                      onChange={(e) => {
                        setFbDraftText(e.target.value);
                        if (!fbShowAttachBar && e.target.value.length > 0) setFbShowAttachBar(true);
                      }}
                      placeholder={`Post as ${activeAccount.defaultName} (${activeAccount.label}) — share project photos, rates, build requirements, or reviews...`}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-[#1877F2] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none resize-none"
                    />
                  </div>
                </div>

                {fbShowAttachBar && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
                    <select
                      value={fbDraftCategory}
                      onChange={(e) =>
                        setFbDraftCategory(e.target.value as Exclude<RealEstateCategory, 'all'>)
                      }
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                    >
                      <option value="for_sale">For Sale (Property)</option>
                      <option value="for_rent">For Rent</option>
                      <option value="pg_coliving">PG &amp; Co-Living</option>
                      <option value="land_plots">Land &amp; Plots</option>
                      <option value="architectural_design">Architecture &amp; 3D</option>
                      <option value="interior_fitout">Interiors &amp; Modular</option>
                      <option value="interior_supply">Interior Supply (Ply / Lighting)</option>
                      <option value="turnkey_build">Builder Site / Turnkey</option>
                      <option value="materials_supply">Materials Supply</option>
                      <option value="client_post">Client Story / Requirement</option>
                    </select>
                    <input
                      type="text"
                      value={fbDraftPrice}
                      onChange={(e) => setFbDraftPrice(e.target.value)}
                      placeholder="Price / Rate"
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={fbDraftLocation}
                      onChange={(e) => setFbDraftLocation(e.target.value)}
                      placeholder="Location (Bangalore / South)"
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                    />
                    <input
                      type="text"
                      value={fbDraftPhone}
                      onChange={(e) => setFbDraftPhone(e.target.value)}
                      placeholder="Business Phone (+91 ...)"
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                    />
                    <select
                      value={fbDraftImageUrl}
                      onChange={(e) => setFbDraftImageUrl(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                    >
                      <option value={duskVillaCampaignImg}>Photo: Dusk Cantilever Villa</option>
                      <option value={luxuryInteriorLivingImg}>Photo: Fluted Oak Living</option>
                      <option value={modularQuartzKitchenImg}>Photo: Quartz Island Kitchen</option>
                      <option value={villaExteriorImg}>Photo: Whitefield Villa</option>
                      <option value={villaElevationImg}>Photo: Architect 3D Facade</option>
                      <option value={siteFramingImg}>Photo: Builder Site RCC</option>
                      <option value={modernBathImg}>Photo: Stone &amp; Bath Supply</option>
                      <option value={rccFramingImg}>Photo: TMT Steel &amp; Slab</option>
                      <option value={apartmentTowerImg}>Photo: 3BHK Tower</option>
                      <option value={pgBedroomSuiteImg}>Photo: Executive PG Suite</option>
                      <option value={courtyardDiningImg}>Photo: Interior Courtyard</option>
                    </select>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-800 flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setFbShowAttachBar((v) => !v)}
                      className="px-3 py-1.5 rounded-lg hover:bg-slate-800 text-xs font-medium text-slate-300 flex items-center gap-1.5 transition"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                      <span>Project Specs</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAiDraftFbPost}
                      disabled={isDraftingFbAi}
                      className="px-3 py-1.5 rounded-lg hover:bg-slate-800 text-xs font-medium text-amber-300 flex items-center gap-1.5 transition disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isDraftingFbAi ? 'Drafting...' : 'AI Draft Copy'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fbFileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg hover:bg-slate-800 text-xs font-medium text-slate-300 flex items-center gap-1.5 transition"
                    >
                      <UploadCloud className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Upload Photo</span>
                    </button>
                    <input
                      ref={fbFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleQuickFbFile}
                      className="hidden"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!fbDraftText.trim()}
                    className="px-4 py-1.5 rounded-lg bg-[#1877F2] hover:bg-[#166fe5] disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold transition whitespace-nowrap"
                  >
                    Publish as {activeAccount.shortLabel}
                  </button>
                </div>
              </form>

              {filteredPosts.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">
                  <p className="text-sm font-semibold text-white">No projects match this filter</p>
                </div>
              ) : (
                filteredPosts.map((post) => renderFacebookCard(post))
              )}
            </div>

            {/* Right Sticky Sidebar: Partner Directory + Saved + Contact */}
            <aside className="space-y-5 lg:sticky lg:top-6">
              {/* Industry Contributors Directory */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Verified Ecosystem Posters</h3>
                  <span className="text-xs text-slate-400">Filter feed</span>
                </div>
                <div className="divide-y divide-slate-800">
                  {(['real_estate', 'architect', 'interior_designer', 'interior_supplier', 'builder', 'material_supplier', 'client'] as PosterRole[]).map(
                    (roleKey) => {
                      const info = ROLE_DIRECTORY[roleKey];
                      const count = roleCounts[roleKey];
                      const active = roleFilter === roleKey;
                      return (
                        <button
                          key={`dir-${roleKey}`}
                          type="button"
                          onClick={() => setRoleFilter(active ? 'all' : roleKey)}
                          className={`w-full py-2.5 flex items-center gap-3 text-left rounded-lg px-2 transition ${
                            active ? 'bg-slate-800/80' : 'hover:bg-slate-800/40'
                          }`}
                        >
                          <img
                            src={info.avatar}
                            alt={info.defaultName}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-700"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-white truncate">
                              {info.defaultName}
                            </p>
                            <p className={`text-[11px] font-medium ${info.accentText}`}>
                              {info.label} · {count} posts
                            </p>
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Saved Projects */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Saved Shortlist</h3>
                  <span className="text-xs text-amber-300 tabular-nums">{savedPosts.length} saved</span>
                </div>
                {savedPosts.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    Bookmark properties, architectural elevations, builder sites, or material quotes to pin them here.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {savedPosts.map((sp) => (
                      <button
                        key={`saved-${sp.id}`}
                        type="button"
                        onClick={() => setDetailPostId(sp.id)}
                        className="w-full flex items-center justify-between gap-2 text-left py-1.5 px-2 rounded-lg bg-slate-950/70 hover:bg-slate-800 transition"
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-slate-200 truncate">{sp.title}</p>
                          <p className="text-[10px] text-slate-500">
                            {ROLE_DIRECTORY[sp.posterRole].shortLabel}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-emerald-400 tabular-nums shrink-0">
                          {sp.priceLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Direct Partner Line & Google Maps Jump */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-white">
                  Partner Direct Line ({activeAccount.shortLabel})
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Every listing displays the firm&apos;s or supplier&apos;s own verified business phone across Bangalore &amp; South India.
                </p>
                <div className="space-y-2 text-xs text-slate-300">
                  <a
                    href={`tel:${activeAccount.defaultPhone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2 text-emerald-300 font-semibold hover:underline tabular-nums"
                  >
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{activeAccount.defaultPhone}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setPlatformMode('directory')}
                    className="w-full py-2 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <MapIcon className="w-3.5 h-3.5" />
                    <span>Open Google Map &amp; Top Partners</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 3: DUAL INSTAGRAM + FACEBOOK SPLIT PREVIEW                        */}
      {/* ===================================================================== */}
      {platformMode === 'dual' && dualSelectedPost && (
        <div className="space-y-4">
          {feedLayoutControl}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-semibold text-slate-400 px-2 whitespace-nowrap shrink-0">
              Preview Project:
            </span>
            {filteredPosts.map((item) => {
              const selected = item.id === dualSelectedPost.id;
              return (
                <button
                  key={`dual-pick-${item.id}`}
                  type="button"
                  onClick={() => setDualPostId(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition whitespace-nowrap shrink-0 border ${
                    selected
                      ? 'bg-slate-800 border-amber-400/60 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  [{ROLE_DIRECTORY[item.posterRole].shortLabel}] {item.title.slice(0, 26)} ({item.priceLabel})
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-rose-400">
                  Instagram Project Card (4:5 / 1:1)
                </span>
                <button
                  type="button"
                  onClick={() => handleShare(dualSelectedPost)}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedId === dualSelectedPost.id ? 'Caption Copied' : 'Copy IG Caption'}</span>
                </button>
              </div>
              {renderInstagramCard(dualSelectedPost, true)}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#1877F2]">
                  Facebook Page &amp; Marketplace Card (16:10)
                </span>
                <span className="text-xs text-slate-400">Synced Live Likes &amp; Comments</span>
              </div>
              {renderFacebookCard(dualSelectedPost)}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 4: SUB-TOOLS (360 VIRTUAL TOUR / LOOKBOOK / ADS)                  */}
      {/* ===================================================================== */}
      {platformMode === 'directory' && (
        <BangaloreSouthShowcaseDirectory
          initialSearchQuery={directorySearchSeed}
          onFilterFeedByPartner={(query) => {
            setRoleFilter('all');
            setRegionFilter('all');
            setCategoryFilter('all');
            setSearchQuery(query);
            setPlatformMode('instagram');
          }}
          onInquirePartner={(
            partnerName,
            partnerLocation,
            rateHint,
            categoryLabel,
            partnerPhone
          ) => {
            const matchedRole: PosterRole = categoryLabel
              .toLowerCase()
              .includes('interior supplier')
              ? 'interior_supplier'
              : categoryLabel.toLowerCase().includes('interior')
              ? 'interior_designer'
              : categoryLabel.toLowerCase().includes('builder')
              ? 'builder'
              : categoryLabel.toLowerCase().includes('material')
              ? 'material_supplier'
              : 'architect';

            setInquiryPost({
              ...posts[0],
              id: `dir-partner-${Date.now()}`,
              posterName: partnerName,
              posterPhone: partnerPhone || ROLE_DIRECTORY[matchedRole].defaultPhone,
              title: `${partnerName} (${categoryLabel})`,
              location: partnerLocation,
              priceLabel: rateHint,
              posterRole: matchedRole,
            });
            setInquirySentBanner(false);
            setInquiryNote(
              `Requesting quote / consultation from ${partnerName} (${partnerLocation}) · ${rateHint}`
            );
          }}
        />
      )}
      {platformMode === 'virtual_tour' && (
        <SocialVirtualTourAndCampaigns
          activeProject={activeProject}
          mode="virtual_tour"
          onSwitchSubMode={(next) => setPlatformMode(next)}
        />
      )}
      {platformMode === 'brochure' && (
        <SocialVirtualTourAndCampaigns
          activeProject={activeProject}
          mode="brochure"
          onSwitchSubMode={(next) => setPlatformMode(next)}
        />
      )}
      {platformMode === 'ads_2028' && (
        <UpcomingMediaAndAdsView
          activeProject={activeProject}
          onOpenMediaFeed={() => setPlatformMode('instagram')}
        />
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: INSTAGRAM STORY VIEWER                                        */}
      {/* ===================================================================== */}
      {activeStoryIdx !== null && STORY_HIGHLIGHTS[activeStoryIdx] && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/95 flex items-center justify-center p-4"
          onClick={() => setActiveStoryIdx(null)}
        >
          <div
            className="relative w-full max-w-sm aspect-[9/16] max-h-[88vh] bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={STORY_HIGHLIGHTS[activeStoryIdx].imageUrl}
              alt={STORY_HIGHLIGHTS[activeStoryIdx].headline}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/80 via-transparent to-slate-950/95" />

            <div className="relative z-10 p-4 space-y-3">
              <div className="flex gap-1">
                {STORY_HIGHLIGHTS.map((s, idx) => (
                  <div
                    key={s.id}
                    className={`h-1 flex-1 rounded-full ${
                      idx <= activeStoryIdx ? 'bg-white' : 'bg-white/30'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img
                    src={ROLE_DIRECTORY[STORY_HIGHLIGHTS[activeStoryIdx].role].avatar}
                    alt={STORY_HIGHLIGHTS[activeStoryIdx].posterHandle}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-white/40"
                  />
                  <div>
                    <p className="text-xs font-semibold text-white">
                      {STORY_HIGHLIGHTS[activeStoryIdx].posterHandle}
                    </p>
                    <p className="text-[11px] text-slate-300">
                      {ROLE_DIRECTORY[STORY_HIGHLIGHTS[activeStoryIdx].role].label} ·{' '}
                      {STORY_HIGHLIGHTS[activeStoryIdx].postedAgo}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveStoryIdx(null)}
                  className="p-1.5 rounded-lg bg-slate-950/60 text-white hover:bg-slate-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between px-2">
              <button
                type="button"
                onClick={() =>
                  setActiveStoryIdx((prev) =>
                    prev === null
                      ? null
                      : (prev - 1 + STORY_HIGHLIGHTS.length) % STORY_HIGHLIGHTS.length
                  )
                }
                className="w-9 h-9 rounded-full bg-slate-950/65 hover:bg-slate-900 text-white flex items-center justify-center"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveStoryIdx((prev) =>
                    prev === null ? null : (prev + 1) % STORY_HIGHLIGHTS.length
                  )
                }
                className="w-9 h-9 rounded-full bg-slate-950/65 hover:bg-slate-900 text-white flex items-center justify-center"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="relative z-10 p-5 space-y-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  {STORY_HIGHLIGHTS[activeStoryIdx].location}
                </span>
                <span className="text-base font-bold text-amber-300 tabular-nums">
                  {STORY_HIGHLIGHTS[activeStoryIdx].priceTag}
                </span>
              </div>
              <h3 className="text-base font-bold text-white leading-snug">
                {STORY_HIGHLIGHTS[activeStoryIdx].headline}
              </h3>
              <p className="text-xs text-slate-300">
                {STORY_HIGHLIGHTS[activeStoryIdx].subline}
              </p>
              <div className="flex items-center justify-between gap-2 text-xs">
                <a
                  href={`tel:${STORY_HIGHLIGHTS[activeStoryIdx].phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 hover:underline tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{STORY_HIGHLIGHTS[activeStoryIdx].phone}</span>
                </a>
                <a
                  href={buildGoogleMapsSearchUrl(
                    STORY_HIGHLIGHTS[activeStoryIdx].posterHandle,
                    STORY_HIGHLIGHTS[activeStoryIdx].location
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sky-300 hover:underline"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Maps</span>
                </a>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setRoleFilter(STORY_HIGHLIGHTS[activeStoryIdx].role);
                    setActiveStoryIdx(null);
                  }}
                  className="flex-1 py-2 rounded-lg bg-slate-900/90 border border-slate-700 text-xs font-semibold text-white hover:bg-slate-800 transition"
                >
                  View {ROLE_DIRECTORY[STORY_HIGHLIGHTS[activeStoryIdx].role].shortLabel} Posts
                </button>
                <a
                  href={`https://wa.me/${formatPhoneToWhatsAppDigits(
                    STORY_HIGHLIGHTS[activeStoryIdx].phone
                  )}?text=${encodeURIComponent(
                    `Hello, I saw your "${STORY_HIGHLIGHTS[activeStoryIdx].headline}" story (${STORY_HIGHLIGHTS[activeStoryIdx].priceTag}) and want details.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold text-center transition"
                >
                  Inquire Now
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: PROJECT LIGHTBOX & COMMENTS DETAIL VIEW                       */}
      {/* ===================================================================== */}
      {detailPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setDetailPostId(null)}
        >
          <div
            className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-[1.15fr_1fr] max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const detailSlides =
                detailPost.galleryUrls && detailPost.galleryUrls.length > 1
                  ? detailPost.galleryUrls
                  : [detailPost.url];
              const activeDetailIdx = Math.min(
                slideIndices[detailPost.id] || 0,
                detailSlides.length - 1
              );
              const activeDetailUrl = detailSlides[activeDetailIdx] || detailPost.url;

              return (
                <div className="bg-slate-950 flex flex-col justify-between min-h-[280px] max-h-[55vh] md:max-h-[90vh]">
                  <div className="relative flex-1 flex items-center justify-center overflow-hidden min-h-[220px]">
                    {detailPost.type === 'video' ? (
                      <video
                        src={detailPost.url}
                        poster={detailPost.thumbnailUrl || villaExteriorImg}
                        controls
                        autoPlay
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <img
                        src={activeDetailUrl}
                        alt={detailPost.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    )}

                    {detailSlides.length > 1 && detailPost.type !== 'video' && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous photo"
                          onClick={() =>
                            setSlideIndices((prev) => ({
                              ...prev,
                              [detailPost.id]:
                                (activeDetailIdx - 1 + detailSlides.length) % detailSlides.length,
                            }))
                          }
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950/80 hover:bg-slate-900 text-white flex items-center justify-center border border-white/20"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next photo"
                          onClick={() =>
                            setSlideIndices((prev) => ({
                              ...prev,
                              [detailPost.id]: (activeDetailIdx + 1) % detailSlides.length,
                            }))
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950/80 hover:bg-slate-900 text-white flex items-center justify-center border border-white/20"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>

                  {detailSlides.length > 1 && detailPost.type !== 'video' && (
                    <div className="px-3 py-2.5 border-t border-slate-800/80 bg-slate-950 flex items-center gap-2 overflow-x-auto">
                      {detailSlides.map((slideUrl, idx) => (
                        <button
                          key={`detail-thumb-${detailPost.id}-${idx}`}
                          type="button"
                          onClick={() =>
                            setSlideIndices((prev) => ({ ...prev, [detailPost.id]: idx }))
                          }
                          className={`w-14 h-10 rounded-md overflow-hidden border shrink-0 transition ${
                            idx === activeDetailIdx
                              ? 'border-sky-400 ring-1 ring-sky-400'
                              : 'border-slate-800 opacity-65 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={slideUrl}
                            alt={`${detailPost.title} view ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="flex flex-col border-t md:border-t-0 md:border-l border-slate-800 max-h-[90vh]">
              <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={detailPost.posterAvatar}
                    alt={detailPost.posterName}
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full object-cover border border-slate-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">
                      {detailPost.posterName} · {ROLE_DIRECTORY[detailPost.posterRole].label}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {detailPost.location} ·{' '}
                      <a
                        href={`tel:${detailPost.posterPhone.replace(/\s+/g, '')}`}
                        className="text-emerald-300 font-semibold hover:underline tabular-nums"
                      >
                        {detailPost.posterPhone}
                      </a>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailPostId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Detail Modal Sub-Tab Bar */}
              <div className="px-4 py-2 border-b border-slate-800 bg-slate-950/60 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDetailModalTab('overview')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    detailModalTab === 'overview'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Specs &amp; Comments ({detailPost.comments.length})
                </button>
                <button
                  type="button"
                  onClick={() => setDetailModalTab('calculator')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    detailModalTab === 'calculator'
                      ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>EMI, Stamp Duty &amp; ROI</span>
                </button>
              </div>

              <div className="p-4 overflow-y-auto flex-1 space-y-4">
                {detailModalTab === 'overview' ? (
                  <>
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-base font-bold text-white">{detailPost.title}</h3>
                        <span className="text-base font-bold text-amber-300 tabular-nums shrink-0">
                          {detailPost.priceLabel}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 mt-3 p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                        <div>
                          <span className="text-slate-500 block">Scope / Config</span>
                          <span className="text-slate-200 font-medium">{detailPost.bhkOrType}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Scale / Quantity</span>
                          <span className="text-slate-200 font-medium tabular-nums">
                            {detailPost.areaSpec}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Specification</span>
                          <span className="text-slate-200 font-medium">{detailPost.facing}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Status</span>
                          <span className="text-slate-200 font-medium">
                            {detailPost.possessionStatus}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{detailPost.caption}</p>
                    <p className="text-xs text-sky-400">{detailPost.hashtags.join(' ')}</p>

                    <div className="pt-2 border-t border-slate-800 space-y-2.5">
                      <p className="text-xs font-semibold text-slate-400">
                        Comments ({detailPost.comments.length})
                      </p>
                      {detailPost.comments.length === 0 ? (
                        <p className="text-xs text-slate-500">No comments yet. Ask a question below.</p>
                      ) : (
                        detailPost.comments.map((c) => (
                          <div key={c.id} className="text-xs text-slate-300 flex justify-between gap-2">
                            <p>
                              <span className="font-semibold text-white mr-1.5">{c.author}</span>
                              {c.text}
                            </p>
                            <span className="text-slate-500 shrink-0">{c.timeAgo}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                ) : (
                  <div className="space-y-4">
                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-slate-400">
                            Estimated Total Project / Property Outlay
                          </p>
                          <p className="text-lg font-bold text-white tabular-nums">
                            {formatInrCompact(emiPriceInr)}
                          </p>
                        </div>
                        <span className="text-[11px] text-amber-300 font-medium tabular-nums">
                          Listing: {detailPost.priceLabel}
                        </span>
                      </div>

                      <input
                        type="range"
                        min={2_000_000}
                        max={120_000_000}
                        step={250_000}
                        value={Math.min(120_000_000, Math.max(2_000_000, emiPriceInr))}
                        onChange={(e) => setEmiPriceInr(Number(e.target.value))}
                        className="w-full accent-sky-400"
                      />

                      <div className="grid grid-cols-3 gap-2.5 text-xs">
                        <div>
                          <div className="flex justify-between text-slate-400 mb-1">
                            <span>Down</span>
                            <span className="text-white font-semibold tabular-nums">{emiDownPct}%</span>
                          </div>
                          <input
                            type="range"
                            min={10}
                            max={60}
                            step={5}
                            value={emiDownPct}
                            onChange={(e) => setEmiDownPct(Number(e.target.value))}
                            className="w-full accent-emerald-400"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-slate-400 mb-1">
                            <span>Rate</span>
                            <span className="text-white font-semibold tabular-nums">{emiRate}%</span>
                          </div>
                          <input
                            type="range"
                            min={7.5}
                            max={12}
                            step={0.15}
                            value={emiRate}
                            onChange={(e) => setEmiRate(Number(e.target.value))}
                            className="w-full accent-sky-400"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-slate-400 mb-1">
                            <span>Tenure</span>
                            <span className="text-white font-semibold tabular-nums">{emiYears} yrs</span>
                          </div>
                          <input
                            type="range"
                            min={5}
                            max={30}
                            step={1}
                            value={emiYears}
                            onChange={(e) => setEmiYears(Number(e.target.value))}
                            className="w-full accent-amber-400"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                        <span className="text-slate-400 block">Monthly EMI</span>
                        <span className="text-base font-bold text-emerald-400 tabular-nums">
                          ₹{emiMetrics.emi.toLocaleString('en-IN')}/mo
                        </span>
                        <span className="text-[11px] text-slate-500 block mt-0.5 tabular-nums">
                          Loan: {formatInrCompact(emiMetrics.principal)}
                        </span>
                      </div>
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                        <span className="text-slate-400 block">Est. Stamp Duty &amp; Reg</span>
                        <span className="text-base font-bold text-amber-300 tabular-nums">
                          {formatInrCompact(emiMetrics.stampDutyEst)}
                        </span>
                        <span className="text-[11px] text-slate-500 block mt-0.5">
                          ~6.6% Karnataka benchmark
                        </span>
                      </div>
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                        <span className="text-slate-400 flex items-center gap-1">
                          <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
                          <span>5-Yr Projected Value</span>
                        </span>
                        <span className="text-base font-bold text-sky-300 tabular-nums">
                          {formatInrCompact(emiMetrics.fiveYearValue)}
                        </span>
                        <span className="text-[11px] text-slate-500 block mt-0.5">
                          At 8.5% South India corridor CAGR
                        </span>
                      </div>
                      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
                        <span className="text-slate-400 block">Est. Monthly Rental</span>
                        <span className="text-base font-bold text-white tabular-nums">
                          ₹{emiMetrics.monthlyRentalEst.toLocaleString('en-IN')}/mo
                        </span>
                        <span className="text-[11px] text-slate-500 block mt-0.5 tabular-nums">
                          Total Interest: {formatInrCompact(emiMetrics.totalInterest)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-slate-800 space-y-3 bg-slate-950/60">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleLike(detailPost.id)}
                      className="flex items-center gap-1.5 text-xs font-semibold text-white"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          detailPost.liked ? 'fill-rose-500 text-rose-500' : ''
                        }`}
                      />
                      <span className="tabular-nums">{detailPost.likesCount || 0}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShare(detailPost)}
                      className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>{copiedId === detailPost.id ? 'Copied' : 'Share'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompare(detailPost.id)}
                      className={`flex items-center gap-1 text-xs font-medium ${
                        compareIds.includes(detailPost.id)
                          ? 'text-emerald-300'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Scale className="w-4 h-4" />
                      <span>{compareIds.includes(detailPost.id) ? 'Comparing' : 'Compare'}</span>
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={buildGoogleMapsSearchUrl(detailPost.posterName, detailPost.location)}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-sky-500/60 text-xs font-medium text-sky-300 flex items-center gap-1 transition"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Maps</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setDetailPostId(null);
                        handleOpenPostInquiry(detailPost);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition"
                    >
                      Send Inquiry
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAddComment(detailPost.id);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={commentDrafts[detailPost.id] || ''}
                    onChange={(e) =>
                      setCommentDrafts((prev) => ({
                        ...prev,
                        [detailPost.id]: e.target.value,
                      }))
                    }
                    placeholder="Add comment or inquiry..."
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold"
                  >
                    Post
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: POST YOUR PROJECT (REAL ESTATE / ARCHITECT / BUILDER / SUPP)  */}
      {/* ===================================================================== */}
      {isComposerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setIsComposerOpen(false)}
        >
          <form
            onSubmit={handleCreateModalPost}
            className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Publish Project or Partner Listing
                </h3>
                <p className="text-xs text-slate-400">
                  Choose your role and include your direct business phone number.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setModalRole('architect');
                    setNewCompanyName(ROLE_DIRECTORY.architect.defaultName);
                    setNewPhone(ROLE_DIRECTORY.architect.defaultPhone);
                    setNewTitle(`${activeProject.name} — ${activeProject.projectType}`);
                    setNewLocation(activeProject.location || 'Bengaluru');
                    setNewAreaSpec(
                      activeProject.builtUpAreaSqFt
                        ? `${activeProject.builtUpAreaSqFt.toLocaleString()} sq.ft`
                        : '3,200 sq.ft'
                    );
                    setNewSpecType(activeProject.projectType || 'Architectural Project');
                    setNewCategory('architectural_design');
                    setNewCaption(
                      activeProject.description ||
                        `Active showcase for ${activeProject.name} in ${activeProject.location}. Reach out for drawings, BOQ consultation, or site visit.`
                    );
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 hover:border-amber-400 text-[11px] font-semibold text-amber-300 transition whitespace-nowrap"
                >
                  Use Active Project
                </button>
                <button
                  type="button"
                  onClick={() => setIsComposerOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Role Selector */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  I am posting as
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['real_estate', 'architect', 'interior_designer', 'interior_supplier', 'builder', 'material_supplier', 'client'] as PosterRole[]).map(
                    (r) => {
                      const selected = modalRole === r;
                      const info = ROLE_DIRECTORY[r];
                      return (
                        <button
                          key={`modal-role-${r}`}
                          type="button"
                          onClick={() => {
                            setModalRole(r);
                            setNewCompanyName(info.defaultName);
                            setNewPhone(info.defaultPhone);
                            setNewPrice(info.placeholderRate);
                            setNewCategory(info.defaultCategory);
                          }}
                          className={`py-2 px-2 rounded-lg border text-xs font-semibold transition text-center ${
                            selected
                              ? 'bg-sky-500/15 border-sky-400 text-white'
                              : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {info.label}
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Quick Starter Templates */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">Templates:</span>
                {[
                  {
                    label: 'Dusk Villa Launch',
                    role: 'real_estate' as PosterRole,
                    cat: 'for_sale' as Exclude<RealEstateCategory, 'all'>,
                    title: 'Cantilevered Dusk Villa — Private Walkthrough',
                    price: '₹4.25 Cr',
                    area: '4,850 sq.ft',
                    img: duskVillaCampaignImg,
                  },
                  {
                    label: 'Interior & Kitchen',
                    role: 'interior_designer' as PosterRole,
                    cat: 'interior_fitout' as Exclude<RealEstateCategory, 'all'>,
                    title: 'Fluted Oak Living & Statuario Quartz Kitchen',
                    price: '₹1,650 / sq.ft',
                    area: '2,650 sq.ft',
                    img: luxuryInteriorLivingImg,
                  },
                  {
                    label: 'Turnkey Slab Log',
                    role: 'builder' as PosterRole,
                    cat: 'turnkey_build' as Exclude<RealEstateCategory, 'all'>,
                    title: 'G+3 RCC Framing & M25 Concrete Milestone',
                    price: '₹2,150 / sq.ft',
                    area: '4,100 sq.ft',
                    img: siteFramingImg,
                  },
                  {
                    label: 'Material Lot',
                    role: 'material_supplier' as PosterRole,
                    cat: 'materials_supply' as Exclude<RealEstateCategory, 'all'>,
                    title: 'Italian Travertine & Fe-550D Direct Depot Lot',
                    price: '₹240 / sq.ft',
                    area: '10,000 sq.ft Stock',
                    img: modernBathImg,
                  },
                ].map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setModalRole(tpl.role);
                      setNewCompanyName(ROLE_DIRECTORY[tpl.role].defaultName);
                      setNewCategory(tpl.cat);
                      setNewTitle(tpl.title);
                      setNewPrice(tpl.price);
                      setNewAreaSpec(tpl.area);
                      setNewMediaType('photo');
                      setNewMediaUrl(tpl.img);
                      setNewGalleryUrls(
                        tpl.img === luxuryInteriorLivingImg
                          ? [luxuryInteriorLivingImg, modularQuartzKitchenImg]
                          : [tpl.img]
                      );
                    }}
                    className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 hover:border-amber-500/50 text-[11px] text-slate-300 hover:text-amber-300 whitespace-nowrap shrink-0 transition"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {modalRole === 'client' ? 'Your Name / Plot Owner' : 'Studio / Company / Supplier Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newCompanyName}
                    onChange={(e) => setNewCompanyName(e.target.value)}
                    placeholder="e.g. Apex Design & Construction Co."
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Project / Requirement / Product Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={
                      modalRole === 'material_supplier'
                        ? 'e.g. Italian Travertine & Fe-550D Steel Lot'
                        : modalRole === 'architect'
                        ? 'e.g. 40x60 Contemporary Villa 3D & GFC'
                        : modalRole === 'interior_designer'
                        ? 'e.g. Fluted Oak Living & Modular Kitchen'
                        : modalRole === 'builder'
                        ? 'e.g. Sarjapur G+2 Turnkey Handover'
                        : modalRole === 'client'
                        ? 'e.g. Need Architect & Builder for 30x40 Plot'
                        : 'e.g. Whitefield 4 BHK Corner Villa'
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) =>
                      setNewCategory(e.target.value as Exclude<RealEstateCategory, 'all'>)
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value="for_sale">For Sale</option>
                    <option value="for_rent">For Rent</option>
                    <option value="pg_coliving">PG &amp; Co-Living</option>
                    <option value="land_plots">Land &amp; Plots</option>
                    <option value="architectural_design">Architecture &amp; 3D</option>
                    <option value="interior_fitout">Interiors &amp; Modular</option>
                    <option value="interior_supply">Interior Suppliers</option>
                    <option value="turnkey_build">Builder Turnkey</option>
                    <option value="materials_supply">Materials Supply</option>
                    <option value="client_post">Client Story / Request</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Price / Rate
                  </label>
                  <input
                    type="text"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Area / MOQ Spec
                  </label>
                  <input
                    type="text"
                    value={newAreaSpec}
                    onChange={(e) => setNewAreaSpec(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Business / Partner Direct Phone *
                </label>
                <input
                  type="text"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 94489 49831"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-300">
                    Project Description &amp; Technical Highlights
                  </label>
                  <button
                    type="button"
                    onClick={handleAiDraftModalPost}
                    disabled={isDraftingModalAi}
                    className="text-xs font-semibold text-amber-300 hover:text-amber-200 flex items-center gap-1 disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isDraftingModalAi ? 'Writing Caption...' : 'AI Draft Caption & Tags'}</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={newCaption}
                  onChange={(e) => setNewCaption(e.target.value)}
                  placeholder="Share plot size, design concept, structural grade, material brand, or open house availability..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-slate-300">
                    Project Photos (Click multiple to build carousel · {newGalleryUrls.length} selected)
                  </label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-semibold text-sky-400 hover:text-sky-300 flex items-center gap-1"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Upload from Device</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={handleModalFileChange}
                    className="hidden"
                  />
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[
                    { label: 'Dusk Villa', url: duskVillaCampaignImg },
                    { label: 'Oak Living', url: luxuryInteriorLivingImg },
                    { label: 'Quartz Kitchen', url: modularQuartzKitchenImg },
                    { label: '3D Facade', url: villaElevationImg },
                    { label: 'RCC Site', url: siteFramingImg },
                    { label: 'Stone & Bath', url: modernBathImg },
                  ].map((preset) => {
                    const isPicked = newGalleryUrls.includes(preset.url);
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setNewMediaType('photo');
                          setNewMediaUrl(preset.url);
                          setNewGalleryUrls((prev) => {
                            if (prev.includes(preset.url)) {
                              return prev.length > 1 ? prev.filter((u) => u !== preset.url) : prev;
                            }
                            return [...prev, preset.url];
                          });
                        }}
                        className={`rounded-lg overflow-hidden border text-left transition ${
                          isPicked
                            ? 'border-sky-400 ring-1 ring-sky-400'
                            : 'border-slate-800 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-14 object-cover"
                        />
                        <span className="block px-1.5 py-1 text-[10px] text-slate-300 bg-slate-950 truncate">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-800 bg-slate-950/60 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold"
              >
                Publish as {ROLE_DIRECTORY[modalRole].label}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: IN-APP POST LEAD INQUIRY MODAL                               */}
      {/* ===================================================================== */}
      {inquiryPost && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setInquiryPost(null)}
        >
          <form
            onSubmit={handleSubmitPostInquiry}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-sky-400">
                  Direct Inquiry · {ROLE_DIRECTORY[inquiryPost.posterRole].label}
                </p>
                <h3 className="text-sm font-bold text-white truncate">{inquiryPost.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setInquiryPost(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              {inquirySentBanner ? (
                <div className="py-6 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-sm font-semibold text-white">Inquiry Logged to Lead Inbox</p>
                  <p className="text-xs text-slate-400">
                    Your inquiry is saved under Realstate Media Inquiries for {inquiryPost.posterName}.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={inquiryName}
                      onChange={(e) => setInquiryName(e.target.value)}
                      placeholder="e.g. Prakash Verma"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Phone / WhatsApp *</label>
                    <input
                      type="text"
                      required
                      value={inquiryPhone}
                      onChange={(e) => setInquiryPhone(e.target.value)}
                      placeholder="+91 94489 49831"
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-sky-400" />
                          <span>Preferred Date</span>
                        </span>
                      </label>
                      <input
                        type="date"
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-sky-500 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-300 mb-1">Consultation / Visit Slot</label>
                      <select
                        value={visitSlot}
                        onChange={(e) => setVisitSlot(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                      >
                        <option value="Weekend Morning (10 AM – 1 PM)">Weekend Morning (10 AM – 1 PM)</option>
                        <option value="Weekday Afternoon (2 PM – 5 PM)">Weekday Afternoon (2 PM – 5 PM)</option>
                        <option value="Evening Site Slot (5 PM – 7 PM)">Evening Site Slot (5 PM – 7 PM)</option>
                        <option value="360° Live Video Walkthrough">360° Live Video Walkthrough</option>
                        <option value="BOQ & Rate Card Quote Only">BOQ &amp; Rate Card Quote Only</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Requirement / Notes</label>
                    <textarea
                      rows={2}
                      value={inquiryNote}
                      onChange={(e) => setInquiryNote(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <a
                      href={whatsappInquiryUrl(inquiryPost, true)}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-emerald-500 text-xs font-semibold text-emerald-300 whitespace-nowrap"
                    >
                      WhatsApp Direct
                    </a>
                    <button
                      type="submit"
                      className="flex-1 py-2 px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold"
                    >
                      Book &amp; Send Inquiry
                    </button>
                  </div>
                </>
              )}
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 5: ORGANIC REALSTATE MEDIA DIRECT INQUIRIES INBOX               */}
      {/* ===================================================================== */}
      {isInquiriesOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setIsInquiriesOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>REALSTATE MEDIA · DIRECT INQUIRIES</span>
                </p>
                <h3 className="text-base font-bold text-white">
                  Direct Showcase Inquiries ({leads.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsInquiriesOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 max-h-[70vh] overflow-y-auto space-y-3">
              {leads.length === 0 ? (
                <div className="rounded-lg bg-slate-950 border border-slate-800 p-6 text-center text-xs text-slate-400">
                  No direct showcase inquiries yet. Click &quot;Inquire&quot; or &quot;Schedule Visit&quot; on any post to capture buyer inquiries.
                </div>
              ) : (
                leads.map((lead) => (
                  <div
                    key={lead.id}
                    className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-white">{lead.leadName}</span>
                        <span className="text-xs text-sky-400 font-medium">{lead.phone}</span>
                        <span className="text-[11px] text-slate-500">· {lead.createdAt}</span>
                      </div>
                      <p className="text-xs text-amber-300 font-medium truncate">
                        {lead.campaignName} ({lead.budgetHint})
                      </p>
                      <p className="text-xs text-slate-300">{lead.requirement}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={lead.status}
                        onChange={(e) => {
                          const nextStatus = e.target.value as LeadStatus;
                          setLeads((prev) =>
                            prev.map((l) => (l.id === lead.id ? { ...l, status: nextStatus } : l))
                          );
                        }}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="visit_booked">Visit Booked</option>
                        <option value="quoted">Quoted</option>
                        <option value="closed">Closed</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setLeads((prev) => prev.filter((l) => l.id !== lead.id))
                        }
                        title="Delete inquiry"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* FLOATING COMPARE DOCK (UP TO 3 SHOWCASES)                             */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {comparePosts.length > 0 && !isCompareOpen && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-xl px-4 py-2.5 shadow-2xl flex items-center justify-between gap-3 flex-wrap"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Scale className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {comparePosts.map((cp) => (
                  <div
                    key={`dock-${cp.id}`}
                    className="flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-200 max-w-[165px]"
                  >
                    <img
                      src={cp.thumbnailUrl || cp.url}
                      alt={cp.title}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded object-cover shrink-0"
                    />
                    <span className="truncate">{cp.title}</span>
                    <button
                      type="button"
                      onClick={() => toggleCompare(cp.id)}
                      aria-label={`Remove ${cp.title} from compare`}
                      className="text-slate-500 hover:text-rose-400 shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-auto">
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-xs text-slate-400 hover:text-white px-2 py-1"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setIsCompareOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold transition whitespace-nowrap tabular-nums"
              >
                Compare ({comparePosts.length}/3)
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* MODAL 6: SIDE-BY-SIDE PROPERTY & PARTNER COMPARISON MATRIX            */}
      {/* ===================================================================== */}
      {isCompareOpen && comparePosts.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setIsCompareOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5" />
                  <span>REALSTATE MEDIA · SIDE-BY-SIDE COMPARE MATRIX</span>
                </p>
                <h3 className="text-base font-bold text-white">
                  Comparing {comparePosts.length} Showcases
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCompareIds([]);
                    setIsCompareOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 hover:text-white"
                >
                  Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setIsCompareOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="overflow-auto p-5">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="py-3 pr-4 text-slate-400 font-semibold w-40 align-top">
                      Parameter
                    </th>
                    {comparePosts.map((cp) => (
                      <th key={`cmp-head-${cp.id}`} className="py-3 px-3 min-w-[220px] align-top">
                        <div className="space-y-2">
                          <div className="relative aspect-[16/10] rounded-lg overflow-hidden border border-slate-800 bg-slate-950">
                            <img
                              src={cp.thumbnailUrl || cp.url}
                              alt={cp.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                toggleCompare(cp.id);
                                if (comparePosts.length <= 1) setIsCompareOpen(false);
                              }}
                              aria-label="Remove item"
                              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-950/85 text-slate-300 hover:text-rose-400 flex items-center justify-center border border-slate-700"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-sm font-bold text-white leading-snug">{cp.title}</p>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-400 font-medium">Partner / Firm</td>
                    {comparePosts.map((cp) => (
                      <td key={`cmp-firm-${cp.id}`} className="py-2.5 px-3 text-slate-200 font-semibold">
                        {cp.posterName}
                        <span className={`block text-[11px] font-medium ${ROLE_DIRECTORY[cp.posterRole].accentText}`}>
                          {ROLE_DIRECTORY[cp.posterRole].label}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-400 font-medium">Rate / Budget</td>
                    {comparePosts.map((cp) => (
                      <td key={`cmp-price-${cp.id}`} className="py-2.5 px-3 text-amber-300 font-bold text-sm tabular-nums">
                        {cp.priceLabel}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-400 font-medium">Area / Scale</td>
                    {comparePosts.map((cp) => (
                      <td key={`cmp-area-${cp.id}`} className="py-2.5 px-3 text-slate-200 tabular-nums">
                        {cp.areaSpec}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-400 font-medium">Scope / Config</td>
                    {comparePosts.map((cp) => (
                      <td key={`cmp-bhk-${cp.id}`} className="py-2.5 px-3 text-slate-200">
                        {cp.bhkOrType}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-400 font-medium">Location</td>
                    {comparePosts.map((cp) => (
                      <td key={`cmp-loc-${cp.id}`} className="py-2.5 px-3 text-slate-300">
                        {cp.location}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-400 font-medium">Specification</td>
                    {comparePosts.map((cp) => (
                      <td key={`cmp-spec-${cp.id}`} className="py-2.5 px-3 text-slate-300">
                        {cp.facing}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-400 font-medium">Readiness</td>
                    {comparePosts.map((cp) => (
                      <td key={`cmp-status-${cp.id}`} className="py-2.5 px-3 text-slate-300">
                        {cp.possessionStatus}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-400 font-medium">Reach &amp; Likes</td>
                    {comparePosts.map((cp) => (
                      <td key={`cmp-reach-${cp.id}`} className="py-2.5 px-3 text-slate-300 tabular-nums">
                        {(cp.viewsCount || 0).toLocaleString()} views · {(cp.likesCount || 0).toLocaleString()} likes
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-400 font-medium">Direct Phone</td>
                    {comparePosts.map((cp) => (
                      <td key={`cmp-phone-${cp.id}`} className="py-2.5 px-3 tabular-nums">
                        <a
                          href={`tel:${cp.posterPhone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1 text-emerald-300 font-semibold hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{cp.posterPhone}</span>
                        </a>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-400 font-medium">Quick Actions</td>
                    {comparePosts.map((cp) => (
                      <td key={`cmp-act-${cp.id}`} className="py-3 px-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCompareOpen(false);
                              handleOpenPostOnDirectoryMap(cp);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-sky-500 text-sky-300 font-medium inline-flex items-center gap-1"
                          >
                            <MapIcon className="w-3.5 h-3.5" />
                            <span>Map</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsCompareOpen(false);
                              handleOpenPostInquiry(cp);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold"
                          >
                            Inquire
                          </button>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
