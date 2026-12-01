export type SpecialistType =
  | 'general'
  | 'design'
  | 'code'
  | 'documentation'
  | 'quantity'
  | 'sustainability'
  | 'structural'
  | 'interior';

export type ProfessionalType = 'architect' | 'builder' | 'material_supplier';

export type EnquiryStatus = 'open' | 'in_progress' | 'quoted' | 'accepted' | 'rejected' | 'completed';

export interface ProjectFile {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadDate: string;
  extractedText?: string;
}

export interface AnalysisReport {
  id: string;
  title: string;
  analysis: string;
  timestamp: string;
  focus: string;
  score?: number;
  grade?: string;
  standardsCited?: string[];
  keyMetrics?: Array<{ label: string; value: string; status: 'good' | 'warning' | 'info' }>;
  actionChecklist?: Array<{ id: string; text: string; completed: boolean; priority: 'high' | 'medium' | 'low' }>;
}

export type UserRole =
  | 'owner'
  | 'architect'
  | 'structural_engineer'
  | 'mep_engineer'
  | 'quantity_surveyor'
  | 'contractor'
  | 'client'
  | 'broker_agent'
  | 'property_owner'
  | 'tenant';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  company?: string;
  department?: string;
  phone?: string;
  licenseNumber?: string;
  isVerified?: boolean;
  createdAt?: string;
  lastLoginAt?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  department?: string;
  phone?: string;
}

export interface AuditEvent {
  id: string;
  projectId: string;
  actor: string;
  action: string;
  details: string;
  timestamp: string;
}

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED';

export interface SiteAuditObservation {
  id: string;
  category: 'structural' | 'rebar' | 'concrete' | 'masonry' | 'safety' | 'finishing' | 'interior' | 'mep';
  status: 'passed' | 'warning' | 'critical';
  title: string;
  description: string;
  isCodeStandard?: string;
  recommendation?: string;
}

export interface SitePhotoAnnotation {
  id: string;
  xPercent: number;
  yPercent: number;
  label: string;
  severity: 'info' | 'warning' | 'critical';
  trade?: string;
}

export interface SiteSnagItem {
  id: string;
  title: string;
  zoneFloor: string;
  trade: string;
  severity: 'low' | 'medium' | 'critical';
  status: 'open' | 'in_review' | 'resolved';
  codeRef?: string;
  note: string;
  createdAt: string;
  auditId?: string;
  imageUrl?: string;
}

export interface SiteAuditAgentVerdict {
  releaseDecision: 'APPROVE_RELEASE' | 'CONDITIONAL_RELEASE' | 'HOLD_WORK';
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
  holdReason?: string;
  rectificationDeadlineHours?: number;
  contractorDirective?: string;
  inspectedZones?: string[];
}

export interface SiteAuditAgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedPins?: SitePhotoAnnotation[];
  suggestedSnags?: Array<{
    title: string;
    trade: string;
    severity: 'low' | 'medium' | 'critical';
    codeRef?: string;
    note: string;
  }>;
  suggestedRfi?: {
    title: string;
    trade: FieldOperationItem['trade'];
    priority: FieldOperationItem['priority'];
    notes: string;
    costImpact: number;
    scheduleDays: number;
  };
  contractorNoticeDraft?: string;
}

export interface SiteAuditAgentAssistantResponse {
  reply: string;
  suggestedPins?: SitePhotoAnnotation[];
  suggestedSnags?: Array<{
    title: string;
    trade: string;
    severity: 'low' | 'medium' | 'critical';
    codeRef?: string;
    note: string;
  }>;
  suggestedRfi?: {
    title: string;
    trade: FieldOperationItem['trade'];
    priority: FieldOperationItem['priority'];
    notes: string;
    costImpact: number;
    scheduleDays: number;
  };
  contractorNoticeDraft?: string;
}

export interface SiteAuditResult {
  auditId: string;
  timestamp: string;
  projectName: string;
  stageName: string;
  completionPercentage: number;
  qualityScore: number;
  complianceGrade: string;
  summary: string;
  observations: SiteAuditObservation[];
  structuralIntegrityNotes: string[];
  safetyCompliance: {
    passed: string[];
    warnings: string[];
    ppeComplianceScore: number;
  };
  boqMilestoneRecommendations: {
    recommendedMilestone: string;
    action: string;
    suggestedReleasePercentage?: number;
    itemsToVerify: string[];
  };
  nextSteps: string[];
  rawAnalysis: string;
  filename?: string;
  imageUrl?: string;
  zoneFloor?: string;
  gpsCoordinates?: string;
  inspectorName?: string;
  engineerNotes?: string;
  annotations?: SitePhotoAnnotation[];
  agentVerdict?: SiteAuditAgentVerdict;
  agentEngine?: string;
}

export interface ProjectStatusUpdate {
  id: string;
  projectId: string;
  title: string;
  content: string;
  authorName: string;
  authorRole: string;
  authorAvatar?: string;
  date: string;
  category: 'structural' | 'civil' | 'mep' | 'finishes' | 'regulatory' | 'site_audit';
  progressPercentage?: number;
  mediaUrls?: string[];
  isInspectionVerified?: boolean;
}

export interface SharedDocument {
  id: string;
  projectId: string;
  title: string;
  fileName: string;
  fileSize: string;
  fileType: 'pdf' | 'dwg' | 'xlsx' | 'docx' | 'image';
  category: 'architectural_drawings' | 'structural_reports' | 'boq_financials' | 'permits_sanctions' | 'client_uploads' | 'site_audit';
  uploadedBy: string;
  uploadedAt: string;
  downloadUrl?: string;
  version: string;
  status: 'approved' | 'in_review' | 'final';
  isClientUpload?: boolean;
  notes?: string;
}

export interface ProjectMilestone {
  id: string;
  projectId: string;
  title: string;
  name?: string;
  description: string;
  targetDate: string;
  completedDate?: string;
  status: 'completed' | 'in_progress' | 'upcoming' | 'delayed';
  progressPercent: number;
  stageNumber: number;
  totalStages: number;
  escrowReleaseAmount?: number;
  amount?: number;
  escrowStatus?: 'released' | 'pending_verification' | 'escrow_locked';
  verifiedBy?: string;
  deliverables: string[];
  clientSignOffRequired?: boolean;
  isClientSignedOff?: boolean;
  isClientApproved?: boolean;
  clientSignedOffAt?: string;
}

export interface FieldOperationItem {
  id: string;
  code: string;
  type: 'rfi' | 'change_order' | 'snag';
  title: string;
  trade: 'Structural' | 'Civil & Masonry' | 'MEP' | 'Finishes' | 'Waterproofing' | 'Bylaws';
  priority: 'high' | 'medium' | 'low';
  status: 'open' | 'in_review' | 'approved' | 'resolved';
  assignee: string;
  costImpact: number;
  scheduleDays: number;
  dueDate: string;
  notes: string;
  syncedToBoq?: boolean;
  createdAt: string;
}

export interface ClientFinishSelection {
  categoryId: string;
  categoryName: string;
  tier: 'standard' | 'premium' | 'luxury';
  specTitle: string;
  allowanceAmount: number;
  selectedAmount: number;
  approvedByClient: boolean;
  approvedAt?: string;
  syncedToBoq?: boolean;
}

export interface Project {
  id: string;
  name: string;
  projectType: string;
  location: string;
  description: string;
  status: 'planning' | 'design_development' | 'documentation' | 'tender' | 'construction' | 'completed';
  builtUpAreaSqFt?: number;
  contingencyPercent?: number;
  floors?: BuildingFloor[];
  currency?: CurrencyCode;
  pgPropertyDetails?: PgPropertyDetails;
  files: ProjectFile[];
  analyses: AnalysisReport[];
  siteAudits?: SiteAuditResult[];
  fieldItems?: FieldOperationItem[];
  clientSelections?: ClientFinishSelection[];
  members: TeamMember[];
  auditLogs: AuditEvent[];
  createdAt: string;
  updatedAt?: string;
  clientId?: string;
  clientName?: string;
  clientEmail?: string;
  clientCompany?: string;
  assignedClientIds?: string[];
  milestones?: ProjectMilestone[];
  statusUpdates?: ProjectStatusUpdate[];
  sharedDocuments?: SharedDocument[];
}

export interface BuildingFloor {
  id: string;
  name: string;
  shortCode: string;
  levelIndex: number;
  elevation: string;
  areaSqFt: number;
  heightMeters?: number;
  description?: string;
}

export interface FloorWiseTotal {
  floorId: string;
  floorName: string;
  shortCode: string;
  levelIndex: number;
  elevation: string;
  areaSqFt: number;
  itemCount: number;
  subtotal: number;
  ratePerSqFt: number;
  percentageOfBuilding: number;
}

export interface BOQItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  rate: number;
  amount: number;
  notes: string;
  materialComponent?: number;
  laborComponent?: number;
  equipmentComponent?: number;
  overheadComponent?: number;
  stage?: 'Substructure' | 'Superstructure' | 'Finishes' | 'Services' | 'Handover';
  status?: 'estimated' | 'tendered' | 'approved' | 'in-progress';
  floorBreakdown?: Record<string, number>;
}

export interface BOQSummary {
  lineItemsCount: number;
  subtotal: number;
  contingencyPercent: number;
  contingencyAmount: number;
  estimatedTotal: number;
  categoryTotals: Record<string, number>;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ProfessionalProfile {
  id: string;
  professionalType: ProfessionalType;
  name: string;
  company: string;
  bio: string;
  services: string;
  location: string;
  address?: string;
  landmark?: string;
  googleMapsUrl?: string;
  mapEmbedUrl?: string;
  verified: boolean;
  rating: number;
  completedProjects: number;
  experienceYears: number;
  email: string;
  phone: string;
  whatsapp?: string;
  website?: string;
  sourceUrl?: string;
  sourceTitle?: string;
  isLiveSearch?: boolean;
  isMyPractice?: boolean;
  liveStatus?: 'online' | 'available' | 'in_consultation';
  leadTimeDays?: number;
  deliveryCoverage?: string;
}

export interface LiveMaterialPrice {
  id: string;
  name: string;
  category: string;
  brands: string[];
  unit: string;
  currentPrice: number;
  minPrice: number;
  maxPrice: number;
  changePercent: number;
  trend: 'up' | 'down' | 'stable';
  trendReason: string;
  location: string;
  updatedAt: string;
  marketNotes?: string;
  sources?: GroundingSource[];
}

export type AlertFrequency = 'daily' | 'weekly' | 'volatility';

export interface MaterialPriceAlertSubscription {
  enabled: boolean;
  frequency: AlertFrequency;
  channelEmail: boolean;
  channelInApp: boolean;
  recipientEmail: string;
  volatilityThresholdPercent: number;
  subscribedMaterialIds: string[];
  lastNotificationSentAt?: string;
}

export interface MaterialPriceAlertItem {
  id: string;
  materialId: string;
  materialName: string;
  category: string;
  oldPrice: number;
  newPrice: number;
  unit: string;
  changePercent: number;
  trend: 'up' | 'down' | 'stable';
  trendReason: string;
  timestamp: string;
  read: boolean;
}

export interface MarketplaceEnquiry {
  id: string;
  professionalId: string;
  professionalName?: string;
  professionalType?: ProfessionalType;
  company?: string;
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  projectTitle: string;
  message: string;
  budget?: string;
  status: EnquiryStatus;
  createdAt: string;
  routingStage?: 'connected_to_gouse' | 'passed_to_partner';
  coordinatorName?: string;
  coordinatorEmail?: string;
  coordinatorPhone?: string;
  passedToPartnerAt?: string;
  responseMessage?: string;
  quotedAmount?: string;
  estimatedDelivery?: string;
  respondedAt?: string;
  isLiveQuote?: boolean;
}

export interface MaterialComparisonItem {
  id: string;
  name: string;
  category: string;
  unit: string;
  estimatedRate: number;
  durabilityYears: number;
  embodiedCarbonKg: number;
  uValue: number;
  fireRating: string;
  pros: string[];
  cons: string[];
  bestUse: string;
  applicableFloors?: string[];
  floorNotes?: string;
}

export interface AgentAction {
  id: string;
  type: 'add_boq_item' | 'update_contingency' | 'update_area' | 'run_audit' | 'inspect_pricing';
  title: string;
  description: string;
  payload?: any;
  executed?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  specialist?: SpecialistType;
  language?: string;
  audioBase64?: string;
  agentThought?: string;
  agentToolsUsed?: string[];
  agentActions?: AgentAction[];
  aiEngine?: 'gemini' | 'hydrogen' | 'chatgpt' | 'hybrid';
  modelName?: string;
}

export type PgRoomType =
  | 'Single Private Room'
  | 'Double Sharing'
  | 'Triple Sharing'
  | 'Four Sharing'
  | '1BHK Suite / Floor'
  | '2BHK Family Flat'
  | 'Studio Apartment';

export type PgOccupancyStatus = 'Available' | 'Occupied' | 'Under Maintenance';

export interface PgHouseRoomUnit {
  id: string;
  roomNumber: string;
  floorName: string;
  roomType: PgRoomType;
  totalBeds: number;
  occupiedBeds: number;
  rentPerBedMonthly: number;
  securityDeposit: number;
  furnishing: 'Fully Furnished' | 'Semi Furnished' | 'Semi-Furnished' | 'Unfurnished';
  hasAttachedBath: boolean;
  hasBalcony: boolean;
  hasAirConditioning: boolean;
  notes?: string;
  imageUrl?: string;
}

export interface PgGalleryImage {
  id: string;
  title: string;
  category: 'Exterior' | 'Bedroom' | 'Dining & Lounge' | 'Washroom' | 'Terrace';
  imageUrl: string;
  caption: string;
}

export interface PgHouseAmenities {
  wifi: boolean;
  cctv: boolean;
  powerBackup: boolean;
  washingMachine: boolean;
  roWater: boolean;
  housekeeping: boolean;
  parking: boolean;
  solarWater: boolean;
  refrigerator: boolean;
  fingerprintAccess: boolean;
  messMeals: boolean;
  gymOrFitness: boolean;
}

export interface BangaloreLocalDetails {
  locality: string;
  zone: 'South Bangalore' | 'East Bangalore' | 'Central Bangalore' | 'Electronic City Hub' | 'North Bangalore';
  nammaMetroStation?: string;
  waterSupply: string;
  bescomPower: string;
  foodMenuNotes?: string;
  bbmpApprovalKhata?: string;
  nearbyTechParks?: string[];
}

export interface PgPropertyDetails {
  propertyName: string;
  propertyType: 'PG / Co-Living Facility' | 'Independent House / Rental Floors' | 'Hybrid PG & House' | 'Luxury Villa & Apartments';
  genderCategory: 'Coliving (Unisex)' | 'Gents PG' | 'Ladies PG' | 'Family & Working Professionals';
  targetAudience: string;
  foodIncluded: boolean;
  foodType: string;
  noticePeriodDays: number;
  gateClosingTime: string;
  contactPerson: string;
  contactPhone: string;
  depositMonths: number;
  amenities: PgHouseAmenities;
  images?: PgGalleryImage[];
  rooms: PgHouseRoomUnit[];
  bangaloreDetails?: BangaloreLocalDetails;
}

export interface SocialMediaItem {
  id: string;
  projectId?: string;
  type: 'photo' | 'video';
  title: string;
  caption: string;
  url: string;
  thumbnailUrl?: string;
  fileName?: string;
  fileSize?: string;
  dimensions?: string;
  aspectRatio: '16:9' | '9:16' | '1:1' | '4:5';
  duration?: string;
  platform: 'all' | 'instagram' | 'facebook' | 'youtube' | 'linkedin';
  category: '3d_walkthrough' | 'site_elevation' | 'drone_aerial' | 'interior_design' | 'floor_plan' | 'slab_casting' | 'handover' | 'client_past';
  uploadedAt: string;
  architectAttribution: string;
  tags: string[];
  likesCount?: number;
  viewsCount?: number;
  isFeatured?: boolean;
  clientName?: string;
  clientRole?: string;
  handoverYear?: string;
}

