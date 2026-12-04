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
  SOUTH_INDIA_REGION_LABELS,
} from '../data/southIndiaDirectory';
import { PROJECT_MEDIA, AVATARS } from '../utils/mediaAssets';
import {
  BangaloreSouthGoogleMap,
  MapPartnerPin,
} from './BangaloreSouthGoogleMap';
import {
  LatLngPoint,
  buildGoogleMapsSearchUrl,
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
    id: 'curated-alvi-interiors',
    name: "ALVI's Luxury Interiors & Bespoke Joinery Studio",
    leadName: 'Alvi Interior Design Team',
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
    id: 'curated-mindspace-arch',
    name: 'Mindspace Architects',
    leadName: 'Ar. Sanjay Mohe',
    category: 'architect',
    categoryLabel: 'Top Architect · Bangalore',
    city: 'Sanjay Nagar, RMV 2nd Stage, Bangalore',
    address: 'No. 3, Kalpana Chawla Road, RMV 2nd Stage, Sanjay Nagar, Bengaluru, Karnataka 560094',
    coords: { lat: 13.0345, lng: 77.5772 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Karnataka & South India',
    services:
      'Bioclimatic Residences, Institutional Campuses, Daylight Wells, BBMP Sanction Drawings & GFC Working Sets',
    rateHint: 'COA Architectural Studio',
    rating: 4.9,
    projectsCount: 140,
    experienceYears: 28,
    phone: '+91 80 2351 5501',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.builderProj2,
    featured: true,
    feedSearchKey: 'Mindspace',
  },
  {
    id: 'curated-biome-arch',
    name: 'Biome Environmental Solutions',
    leadName: 'Ar. Chitra Vishwanath',
    category: 'architect',
    categoryLabel: 'Top Ecological Architect · Bangalore',
    city: 'Vidyaranyapura, BEL Layout, Bangalore',
    address: 'No. 15, 1st Floor, 1st Main, 1st Block, BEL Layout, Vidyaranyapura, Bengaluru, Karnataka 560097',
    coords: { lat: 13.0774, lng: 77.5594 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Karnataka, Kerala & Tamil Nadu',
    services:
      'Ecological Architecture, Rainwater Harvesting, Stabilized Mud-Block Residences & Net-Zero Water Planning',
    rateHint: 'Sustainable & Biophilic Design',
    rating: 5.0,
    projectsCount: 600,
    experienceYears: 30,
    phone: '+91 80 4167 2790',
    secondaryPhone: '+91 80 2364 4690',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.pgDining,
    featured: true,
    feedSearchKey: 'Biome',
  },
  {
    id: 'curated-cnt-arch',
    name: 'CnT Architects',
    leadName: 'Ar. Prem Chandavarkar',
    category: 'architect',
    categoryLabel: 'Top Architect · Bangalore',
    city: 'Vasanth Nagar, Palace Cross Rd, Bangalore',
    address: 'No. 7, Palace Cross Road, Chandavarkar Layout, Vasanth Nagar, Bengaluru, Karnataka 560020',
    coords: { lat: 12.9927, lng: 77.5867 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Karnataka & South India',
    services:
      'Civic, Cultural, Hospitality, IT Campuses & Bespoke Private Residences',
    rateHint: 'Heritage & Institutional Practice',
    rating: 4.9,
    projectsCount: 210,
    experienceYears: 50,
    phone: '+91 80 2334 1002',
    secondaryPhone: '+91 80 8080 3255',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.mantriTower,
    feedSearchKey: 'CnT',
  },
  {
    id: 'curated-cadence-arch',
    name: 'Cadence Architects',
    leadName: 'Ar. Smaran Mallesh & Narendra Pirgal',
    category: 'architect',
    categoryLabel: 'Top Architect · Basavanagudi, Bangalore',
    city: 'Shankarapuram, Basavanagudi, Bangalore',
    address: '1st Floor, K.K. Complex, No. 45, Shankar Mutt Road, Shankarapuram, Bengaluru, Karnataka 560004',
    coords: { lat: 12.9504, lng: 77.5707 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Mysore & South India',
    services:
      'Contemporary Villas, Parametric Facade Residences, Urban Commercial Spaces & Interior Architecture',
    rateHint: 'Contemporary Residences & Commercial',
    rating: 4.8,
    projectsCount: 125,
    experienceYears: 19,
    phone: '+91 96866 50274',
    secondaryPhone: '+91 80 2242 0007',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.duskVillaCampaign,
    feedSearchKey: 'Cadence',
  },
  {
    id: 'curated-stapati-arch',
    name: 'Stapati Architects (Kochi & Bangalore)',
    leadName: 'Ar. Tony Joseph',
    category: 'architect',
    categoryLabel: 'Top Architect · Kochi & Bangalore',
    city: 'Kochi, Kerala & Koramangala, Bangalore',
    address: '38/2534, Kumaranasan Junction, Kaloor-Kadavanthra Rd, Kochi 682017 · 159, 1st Block Koramangala, Bengaluru 560034',
    coords: { lat: 9.9746, lng: 76.2981 },
    regionGroup: 'kerala',
    coverage: 'Kochi, Bangalore, Trivandrum & South India',
    services:
      'Tropical Courtyard Residences, Luxury Resorts, Hospitality Masterplans & Timber-Concrete Craft Architecture',
    rateHint: 'Resort & Residential Architecture',
    rating: 4.9,
    projectsCount: 190,
    experienceYears: 34,
    phone: '+91 484 220 7409',
    secondaryPhone: '+91 80 2550 3796',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.bangaloreHouseExterior,
    feedSearchKey: 'Stapati',
  },
  {
    id: 'curated-architecturered-chennai',
    name: 'ArchitectureRED',
    leadName: 'Ar. Biju Kuriakose & Kishore Panikkar',
    category: 'architect',
    categoryLabel: 'Top Architect · Chennai',
    city: 'Besant Nagar, Adyar, Chennai',
    address: 'Villa B, Sai Anugraha, 27/1, Rukmani Road Extension, Besant Nagar, Chennai, Tamil Nadu 600090',
    coords: { lat: 13.0003, lng: 80.2667 },
    regionGroup: 'tamil_nadu',
    coverage: 'Chennai, Coimbatore, Puducherry & Bangalore',
    services:
      'Coastal Passive Solar Homes, Institutional Masterplans, Commercial Buildings & Urban Research Architecture',
    rateHint: 'Coastal & Urban Architecture',
    rating: 4.8,
    projectsCount: 95,
    experienceYears: 18,
    phone: '+91 44 4303 3669',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.builderProj2,
    feedSearchKey: 'ArchitectureRED',
  },
  {
    id: 'curated-na-architects-hyd',
    name: 'NA Architects (Niroop Associates)',
    leadName: 'Ar. Niroop Reddy',
    category: 'architect',
    categoryLabel: 'Top Architect · Hyderabad',
    city: 'Madhapur, Hyderabad',
    address: 'Plot No. 319/320, 6th Floor, East Avenue, Road No. 48, Madhapur, Hyderabad, Telangana 500081',
    coords: { lat: 17.4486, lng: 78.3908 },
    regionGroup: 'telangana',
    coverage: 'Hyderabad, Telangana, Andhra Pradesh & Bangalore',
    services:
      'Luxury Jubilee Hills Villas, Commercial Towers, Corporate Campuses & Contemporary Interior Architecture',
    rateHint: 'Villa & Commercial Design',
    rating: 4.9,
    projectsCount: 160,
    experienceYears: 20,
    phone: '+91 40 2311 6454',
    secondaryPhone: '+91 89784 56454',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.mantriTower,
    feedSearchKey: 'NA Architects',
  },
  {
    id: 'curated-prestige-group',
    name: 'Prestige Group (Prestige Estates Projects Ltd)',
    leadName: 'Corporate & Residential Desk',
    category: 'builder',
    categoryLabel: 'Top Builder · Bangalore & South India',
    city: 'Brunton Road, Bangalore',
    address: 'Prestige Falcon Tower, No. 19, Brunton Road, Bengaluru, Karnataka 560025',
    coords: { lat: 12.9718, lng: 77.6144 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Chennai, Hyderabad, Kochi & Mangalore',
    services:
      'Integrated Townships, Luxury Villa Enclaves, High-Rise Apartments, Commercial Tech Parks & Hospitality Developments',
    rateHint: 'Flagship South India Developer',
    rating: 4.8,
    projectsCount: 300,
    experienceYears: 38,
    phone: '+91 80 2559 1080',
    avatar: AVATARS.structuralEngineer,
    coverImage: PROJECT_MEDIA.mantriTower,
    featured: true,
    feedSearchKey: 'Prestige',
  },
  {
    id: 'curated-sobha-limited',
    name: 'Sobha Limited',
    leadName: 'Corporate & Engineering Desk',
    category: 'builder',
    categoryLabel: 'Top Builder · Bangalore & South India',
    city: 'Sarjapur Outer Ring Rd, Bellandur, Bangalore',
    address: 'Sarjapur - Marathahalli Outer Ring Road (ORR), Devarabisanahalli, Bellandur Post, Bengaluru, Karnataka 560103',
    coords: { lat: 12.9279, lng: 77.6762 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Kochi, Thrissur, Chennai, Coimbatore & Hyderabad',
    services:
      'Backward-Integrated Precision RCC Construction, Luxury Townships, Glazing & Metal Works, Concrete Products',
    rateHint: 'Precision German-Standard Build',
    rating: 4.9,
    projectsCount: 280,
    experienceYears: 29,
    phone: '+91 80 4932 0000',
    secondaryPhone: '1800 103 7070',
    avatar: AVATARS.structuralEngineer,
    coverImage: PROJECT_MEDIA.builderProj1,
    featured: true,
    feedSearchKey: 'Sobha',
  },
  {
    id: 'curated-brigade-group',
    name: 'Brigade Group (Brigade Enterprises Ltd)',
    leadName: 'WTC Headquarters Desk',
    category: 'builder',
    categoryLabel: 'Top Builder · Rajajinagar, Bangalore',
    city: 'World Trade Center, Malleswaram-Rajajinagar, Bangalore',
    address: '29th & 30th Floor, World Trade Center, Brigade Gateway Campus, 26/1 Dr. Rajkumar Road, Malleswaram-Rajajinagar, Bengaluru 560055',
    coords: { lat: 13.0124, lng: 77.5549 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Mysore, Chennai, Hyderabad & Kochi',
    services:
      'Residential Enclaves, Integrated Lifestyle Townships, Grade-A Commercial Offices & Retail Malls',
    rateHint: 'WTC Bangalore Developer',
    rating: 4.8,
    projectsCount: 275,
    experienceYears: 37,
    phone: '+91 80 4137 9200',
    secondaryPhone: '1800 102 9480',
    avatar: AVATARS.structuralEngineer,
    coverImage: PROJECT_MEDIA.builderProj3,
    featured: true,
    feedSearchKey: 'Brigade',
  },
  {
    id: 'curated-total-environment',
    name: 'Total Environment Building Systems',
    leadName: 'Whitefield Imagine Studio',
    category: 'builder',
    categoryLabel: 'Top Design-Builder · Whitefield, Bangalore',
    city: 'EPIP Zone, Whitefield, Bangalore',
    address: 'Total Environment IMAGINE, No. 78, ITPL Main Road, EPIP Zone, Whitefield, Bengaluru, Karnataka 560066',
    coords: { lat: 12.9794, lng: 77.7285 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore & South India',
    services:
      'Exposed Wire-Cut Brick & Form-Finish Concrete Villas, Earth-Sheltered Homes, Custom Woodwork & Smart Automation',
    rateHint: 'Custom Design-Led Homes',
    rating: 4.9,
    projectsCount: 48,
    experienceYears: 27,
    phone: '+91 80 4245 3000',
    secondaryPhone: '+91 99000 78000',
    avatar: AVATARS.structuralEngineer,
    coverImage: PROJECT_MEDIA.bangaloreHouseExterior,
    feedSearchKey: 'Total Environment',
  },
  {
    id: 'curated-puravankara',
    name: 'Puravankara Limited',
    leadName: 'Ulsoor Head Office Desk',
    category: 'builder',
    categoryLabel: 'Top Builder · Ulsoor, Bangalore',
    city: 'Ulsoor Road, Bangalore',
    address: '#130/1, Ulsoor Road, Bengaluru, Karnataka 560042',
    coords: { lat: 12.9765, lng: 77.6203 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Chennai, Kochi, Coimbatore & Hyderabad',
    services:
      'Luxury Residences, Provident Affordable Housing, Plotted Developments & Precast Mivan Construction',
    rateHint: 'South India Residential & Plots',
    rating: 4.7,
    projectsCount: 195,
    experienceYears: 49,
    phone: '+91 80 4455 5555',
    secondaryPhone: '+91 80 6772 4000',
    avatar: AVATARS.structuralEngineer,
    coverImage: PROJECT_MEDIA.builderProj2,
    feedSearchKey: 'Puravankara',
  },
  {
    id: 'curated-bricknbolt',
    name: 'Brick & Bolt (Turnkey Home Construction)',
    leadName: 'Ashok Nagar Engineering Desk',
    category: 'builder',
    categoryLabel: 'Turnkey Plot Builder · Bangalore & South',
    city: 'Ashok Nagar & Koramangala, Bangalore',
    address: 'Clayworks, 16/2, 2nd Floor, Sobha Alexander Plaza, Commissariat Rd, Ashok Nagar, Bengaluru, Karnataka 560025',
    coords: { lat: 12.9688, lng: 77.6064 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Mysore, Chennai & Hyderabad',
    services:
      'Tech-Enabled Custom House Construction, QASCON 470+ Quality Checks, Escrow Milestone Billing & Turnkey Villa Contracts',
    rateHint: '₹1,840 – ₹2,450 / sq.ft Turnkey',
    rating: 4.7,
    projectsCount: 4500,
    experienceYears: 7,
    phone: '+91 75052 05205',
    secondaryPhone: '+91 98452 24093',
    avatar: AVATARS.structuralEngineer,
    coverImage: PROJECT_MEDIA.siteRccFraming,
    feedSearchKey: 'Brick',
  },
  {
    id: 'curated-casagrand-chennai',
    name: 'Casagrand Premier Builder Limited',
    leadName: 'Chennai Corporate Desk',
    category: 'builder',
    categoryLabel: 'Top Builder · Chennai & Bangalore',
    city: 'Thiruvanmiyur, Chennai',
    address: '5th Floor, NPL Devi, New No. 111, L.B. Road, Thiruvanmiyur, Chennai, Tamil Nadu 600041',
    coords: { lat: 12.9866, lng: 80.2588 },
    regionGroup: 'tamil_nadu',
    coverage: 'Chennai, Coimbatore, Bangalore & Hyderabad',
    services:
      'Villa Communities, High-Rise Apartments, Commercial Parks & Turnkey Residential Developments',
    rateHint: 'Leading Chennai & South Builder',
    rating: 4.7,
    projectsCount: 160,
    experienceYears: 20,
    phone: '+91 44 4411 1111',
    secondaryPhone: '+91 99629 44444',
    avatar: AVATARS.structuralEngineer,
    coverImage: PROJECT_MEDIA.builderProj3,
    feedSearchKey: 'Casagrand',
  },
  {
    id: 'curated-aparna-hyd',
    name: 'Aparna Constructions and Estates Pvt Ltd',
    leadName: 'Banjara Hills Corporate Desk',
    category: 'builder',
    categoryLabel: 'Top Builder · Hyderabad & Bangalore',
    city: 'Banjara Hills, Hyderabad',
    address: '#802, Astral Heights, Road No. 1, Banjara Hills, Hyderabad, Telangana 500034',
    coords: { lat: 17.4193, lng: 78.4487 },
    regionGroup: 'telangana',
    coverage: 'Hyderabad, Telangana, Andhra Pradesh & Bangalore',
    services:
      'Gated Communities, Ready-Mix Concrete (Aparna RMC), UPVC Windows & Integrated Residential Townships',
    rateHint: 'Hyderabad Flagship Developer',
    rating: 4.8,
    projectsCount: 82,
    experienceYears: 28,
    phone: '+91 40 2335 2068',
    secondaryPhone: '+91 70953 33335',
    avatar: AVATARS.structuralEngineer,
    coverImage: PROJECT_MEDIA.mantriTower,
    feedSearchKey: 'Aparna',
  },
  {
    id: 'curated-dlife-interiors',
    name: "D'LIFE Home Interiors",
    leadName: 'HSR Layout & Kochi Studios',
    category: 'interior_designer',
    categoryLabel: 'Top Interior Designer · Bangalore & Kerala',
    city: 'HSR Layout, Bangalore & Edappally, Kochi',
    address: '760, 19th Main Road, Garden Layout, Sector 2, HSR Layout, Bengaluru, Karnataka 560102',
    coords: { lat: 12.9121, lng: 77.6446 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Kochi, Trivandrum, Chennai & Coimbatore',
    services:
      '100% Custom Factory-Made Modular Kitchens, Wardrobes, Living & Dining Interiors with 10-Year Warranty',
    rateHint: 'Custom Hardwood & BWR Modular',
    rating: 4.8,
    projectsCount: 11000,
    experienceYears: 20,
    phone: '+91 97447 56666',
    secondaryPhone: '+91 75598 41111',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.luxuryInteriorLiving,
    featured: true,
    feedSearchKey: 'DLIFE',
  },
  {
    id: 'curated-designcafe',
    name: 'DesignCafe Experience Centre',
    leadName: "St. Mark's Road Design Studio",
    category: 'interior_designer',
    categoryLabel: 'Top Interior Designer · Bangalore',
    city: "St. Mark's Road, Ashok Nagar, Bangalore",
    address: "39, St. Mark's Road, Above Koshy's Restaurant, Shanthala Nagar, Ashok Nagar, Bengaluru, Karnataka 560001",
    coords: { lat: 12.9718, lng: 77.6012 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Chennai, Hyderabad & Mysore',
    services:
      'Space-Saving Modular Interiors, Villa Fit-Outs, Architectural Lighting & 45-Day Delivery Guarantee',
    rateHint: 'Complete Home Interior Packages',
    rating: 4.7,
    projectsCount: 10000,
    experienceYears: 13,
    phone: '+91 80 6806 5000',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.modularQuartzKitchen,
    feedSearchKey: 'DesignCafe',
  },
  {
    id: 'curated-bonito-designs',
    name: 'Bonito Designs (HSR Experience Centre)',
    leadName: 'HSR Design Hub',
    category: 'interior_designer',
    categoryLabel: 'Top Interior Designer · Bangalore',
    city: 'HSR Layout Sector 7, Bangalore',
    address: 'Building No. 1182, 5th Main Road, 7th Sector, HSR Layout, Bengaluru, Karnataka 560102',
    coords: { lat: 12.9082, lng: 77.6378 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore & South India',
    services:
      'Full Home Bespoke Interiors, Designer Bedrooms, Quartz Kitchens, TV Units & Acoustic Panelling',
    rateHint: 'Bespoke Residential Interiors',
    rating: 4.7,
    projectsCount: 4500,
    experienceYears: 12,
    phone: '+91 80 6845 5090',
    secondaryPhone: '+91 80 6845 5000',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.luxuryInteriorLiving,
    feedSearchKey: 'Bonito',
  },
  {
    id: 'curated-homelane-hsr',
    name: 'HomeLane Experience Centre',
    leadName: 'HSR Layout & Indiranagar Hubs',
    category: 'interior_designer',
    categoryLabel: 'Top Interior Designer · Bangalore & South',
    city: 'HSR Layout Sector 2, Bangalore',
    address: '1147, 2nd Floor, Sri Ranga Complex, Garden Layout, Sector 2, HSR Layout, Bengaluru, Karnataka 560102',
    coords: { lat: 12.9114, lng: 77.6462 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Chennai, Hyderabad, Kochi & Coimbatore',
    services:
      '3D Spacecraft Modular Kitchens, Wardrobes, Crockery Units & Turnkey Home Interior Fit-Outs',
    rateHint: '45-Day Installation Guarantee',
    rating: 4.7,
    projectsCount: 40000,
    experienceYears: 10,
    phone: '1800 102 4663',
    avatar: AVATARS.seniorArchitect,
    coverImage: PROJECT_MEDIA.pgDining,
    feedSearchKey: 'HomeLane',
  },
  {
    id: 'curated-shankara-buildpro',
    name: 'Shankara BuildPro (Shankara Building Products Ltd)',
    leadName: 'Corporate & Retail Supply Desk',
    category: 'material_supplier',
    categoryLabel: 'Top Material & Interior Supplier · South India',
    city: 'Infantry Road & Indiranagar, Bangalore',
    address: 'G2, Farah Winsford, No. 133, Infantry Road, Bengaluru, Karnataka 560001',
    coords: { lat: 12.9799, lng: 77.5994 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Karnataka, Tamil Nadu, Telangana & Kerala',
    services:
      'TMT Steel, Cement, Structural Tubes, Sanitaryware, Tiles, CPVC Pipes, Electricals & Modular Hardware',
    rateHint: 'One-Stop Retail & Bulk Supply',
    rating: 4.8,
    projectsCount: 9500,
    experienceYears: 29,
    phone: '+91 99008 51111',
    secondaryPhone: '+91 80 4011 7777',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.siteRccFraming,
    featured: true,
    feedSearchKey: 'Shankara',
  },
  {
    id: 'curated-jsw-steel-blr',
    name: 'JSW Steel Limited (Bengaluru Branch)',
    leadName: 'Raheja Towers Steel Desk',
    category: 'material_supplier',
    categoryLabel: 'Top Material Supplier · Fe-550D TMT Steel',
    city: 'M.G. Road, Bangalore',
    address: 'U-607, 6th Floor, Raheja Towers, 26-27, M.G. Road, Bengaluru, Karnataka 560001',
    coords: { lat: 12.9746, lng: 77.6096 },
    regionGroup: 'bangalore',
    coverage: 'Karnataka, Tamil Nadu, Telangana, AP & Kerala',
    services:
      'JSW Neosteel Fe-550D Pure TMT Bars, Coated Roofing Sheets, Structural Steel & Cut-and-Bend Project Supply',
    rateHint: 'Direct JSW Mill Network',
    rating: 4.9,
    projectsCount: 12000,
    experienceYears: 30,
    phone: '+91 80 4244 8888',
    secondaryPhone: '1800 225 225',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.builderProj3,
    featured: true,
    feedSearchKey: 'JSW',
  },
  {
    id: 'curated-ultratech-cement-blr',
    name: 'UltraTech Cement & Concrete Building Solutions',
    leadName: 'Industry House Regional Office',
    category: 'material_supplier',
    categoryLabel: 'Top Material Supplier · Cement & RMC',
    city: 'Race Course Road, Bangalore',
    address: 'No. 45, 6th Floor, Industry House, Race Course Road, Fairfield Layout, Bengaluru, Karnataka 560002',
    coords: { lat: 12.9822, lng: 77.5812 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Karnataka & All South India',
    services:
      'UltraTech Super OPC 53 / Weather Plus Cement, Ready-Mix Concrete (RMC), Tile Adhesives & Waterproofing',
    rateHint: 'Official UltraTech Helpline',
    rating: 4.9,
    projectsCount: 15000,
    experienceYears: 40,
    phone: '1800 210 3311',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.builderProj1,
    feedSearchKey: 'UltraTech',
  },
  {
    id: 'curated-infra-market-blr',
    name: 'Infra.Market (Hella Infra Market Ltd)',
    leadName: 'M.G. Road Enterprise Supply',
    category: 'material_supplier',
    categoryLabel: 'Top Material & RMC Supplier · Bangalore',
    city: 'M.G. Road, Bangalore',
    address: 'Unit 203 & 204, 3rd Floor, No. 17, Du Parc Trinity, M.G. Road, Bengaluru, Karnataka 560001',
    coords: { lat: 12.9736, lng: 77.6147 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore (Peenya, Sarjapur, Yelahanka RMC) & South India',
    services:
      'Ready-Mix Concrete (RMC) Plants, AAC Blocks, TMT Steel, IVAS Tiles, Paints & Modular Kitchens',
    rateHint: 'Enterprise Bulk + Store Supply',
    rating: 4.7,
    projectsCount: 4200,
    experienceYears: 8,
    phone: '+91 96063 50000',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.siteRccFraming,
    feedSearchKey: 'Infra.Market',
  },
  {
    id: 'curated-hettich-blr',
    name: 'Hettich Experience Centre Bangalore',
    leadName: 'Cubbon Road Flagship Hub',
    category: 'interior_supplier',
    categoryLabel: 'Top Interior Supplier · Architectural Hardware',
    city: 'Cubbon Road, Shivaji Nagar, Bangalore',
    address: 'Ground Floor, Adventz Centre, 28 Cubbon Road, Shivaji Nagar, Bengaluru, Karnataka 560001',
    coords: { lat: 12.9788, lng: 77.6031 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Karnataka & South India',
    services:
      'German Soft-Close Hinges, InnoTech Drawer Channels, Sliding Wardrobe Systems & Architectural Fittings',
    rateHint: 'Authorized Flagship Display',
    rating: 4.9,
    projectsCount: 3800,
    experienceYears: 22,
    phone: '+91 86557 06938',
    secondaryPhone: '1800 209 2096',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.modularQuartzKitchen,
    featured: true,
    feedSearchKey: 'Hettich',
  },
  {
    id: 'curated-kajaria-indiranagar',
    name: 'Kajaria Eternity World (100ft Rd Indiranagar)',
    leadName: 'Indiranagar Tiles & Slabs Gallery',
    category: 'interior_supplier',
    categoryLabel: 'Top Interior Supplier · Tiles & Porcelain Slabs',
    city: '100 Feet Road, Indiranagar, Bangalore',
    address: '#656, 1st Floor, Hoysala Nagar, 100 Feet Main Road, Indiranagar, Bengaluru, Karnataka 560038',
    coords: { lat: 12.9784, lng: 77.6408 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Karnataka & South India',
    services:
      'GresBond Tile Adhesives, Eternity Large-Format Porcelain Slabs, Vitrified Tiles & Bathroom Wall Cladding',
    rateHint: 'Authorized Experience Showroom',
    rating: 4.8,
    projectsCount: 2900,
    experienceYears: 25,
    phone: '+91 80 3783 8049',
    secondaryPhone: '+91 80 4144 0019',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.pgBathroom,
    featured: true,
    feedSearchKey: 'Kajaria',
  },
  {
    id: 'curated-jaquar-world-blr',
    name: 'Jaquar World / Orientation Centre Bangalore',
    leadName: 'Tasker Town Sanitary & Lighting Hub',
    category: 'interior_supplier',
    categoryLabel: 'Top Interior Supplier · Bathware & Lighting',
    city: 'Tasker Town, Shivajinagar, Bangalore',
    address: 'No. 10, Veerapillai Street, Tasker Town, Shivajinagar, Bengaluru, Karnataka 560051',
    coords: { lat: 12.9826, lng: 77.6034 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore & South India',
    services:
      'Jaquar & Artize Luxury Sanitaryware, Concealed Diverters, Wellness Spas, LED Architectural Lighting',
    rateHint: 'Official Orientation Centre',
    rating: 4.9,
    projectsCount: 5200,
    experienceYears: 24,
    phone: '+91 80 4115 1317',
    secondaryPhone: '1800 121 6808',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.pgBathroom,
    feedSearchKey: 'Jaquar',
  },
  {
    id: 'curated-centuryply-blr',
    name: 'CenturyPly Support & Bangalore Dealer Network',
    leadName: 'Karnataka Plywood & Veneer Desk',
    category: 'interior_supplier',
    categoryLabel: 'Top Interior Supplier · BWR Marine Ply & Laminates',
    city: 'Richmond Rd & Yeshwanthpur Dealer Belt, Bangalore',
    address: 'Richmond Road & Seshadripuram Authorized Trade Hubs, Bengaluru, Karnataka 560025',
    coords: { lat: 12.9672, lng: 77.6038 },
    regionGroup: 'bangalore',
    coverage: 'Bangalore, Karnataka & South India',
    services:
      'Sainik 710 & ArchitectPly BWR Marine Plywood, CenturyLaminates, NatzuraWoods Veneers & CenturyDoors',
    rateHint: 'Official CenturyPly Customer Care',
    rating: 4.8,
    projectsCount: 6400,
    experienceYears: 35,
    phone: '1800 572 2122',
    secondaryPhone: '+91 33 3940 3950',
    avatar: AVATARS.qsDirector,
    coverImage: PROJECT_MEDIA.modularQuartzKitchen,
    feedSearchKey: 'CenturyPly',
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

  const mapPins: MapPartnerPin[] = useMemo(() => {
    return filteredCurated.map((p) => ({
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
  }, [filteredCurated]);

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
                <span>Google Maps</span>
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
              {filteredCurated.length} verified firms across Architects, Builders, Interiors &amp; Material Suppliers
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
                  setVisibleLimit(30);
                }}
                placeholder="Search ALVI's, Prestige, Mindspace, Kajaria, city, phone..."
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

      {/* Verified Top Firms & Suppliers */}
      {filteredCurated.length === 0 ? (
        <div className="rounded-xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
          No verified partners match this filter. Try clearing your search or switching region.
        </div>
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h4 className="text-sm font-bold text-white tabular-nums">
              Verified Leaders &amp; Suppliers ({filteredCurated.length})
            </h4>
            <span className="text-[11px] text-emerald-400 inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Direct verified business phone numbers &amp; locations</span>
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredCurated.slice(0, visibleLimit).map((partner) => (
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

                    <p className="text-[11px] text-slate-400 line-clamp-1" title={partner.address}>
                      {partner.address}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 tabular-nums gap-2">
                      <span className="text-emerald-400 font-semibold truncate">
                        {partner.rateHint}
                      </span>
                      <span className="shrink-0">{partner.projectsCount.toLocaleString()}+ delivered</span>
                    </div>

                    {/* Verified Direct Business Number & Google Map Row */}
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

                <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/60 flex items-center gap-1.5 flex-wrap">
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
                    Maps
                  </a>
                  {partner.feedSearchKey && (
                    <button
                      type="button"
                      onClick={() => onFilterFeedByPartner(partner.feedSearchKey!)}
                      className="py-1.5 px-2.5 rounded-lg bg-slate-900 border border-slate-700 hover:border-sky-400 text-sky-300 text-xs font-semibold whitespace-nowrap transition"
                    >
                      Posts
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          {visibleLimit < filteredCurated.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + 12)}
                className="px-5 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 text-xs font-semibold text-amber-300 transition tabular-nums"
              >
                Show All Verified Partners ({filteredCurated.length - visibleLimit} more)
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
