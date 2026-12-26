export type Language = 'en' | 'tr' | 'es' | 'de';
export type PlantCategory = 'plant' | 'flower';
export type LightLevel = 'low' | 'bright_indirect' | 'direct_sun';
export type SoilCondition = 'dry' | 'slightly_moist' | 'wet';
export type Difficulty = 'easy' | 'moderate' | 'expert';
export type Severity = 'low' | 'medium' | 'high';
export type ToxicitySeverity = 'none' | 'mild' | 'moderate' | 'severe';
export type PlanId = 'yearly' | 'monthly' | 'weekly';
export type TabId = 'shelf' | 'care' | 'guide' | 'pro';
export type GateReason = 'shelf_limit' | 'pet_limit' | 'pet_mode' | 'rescue_guide' | 'ai_limit';

export type RoomSpotKey =
  | 'living_windowsill'
  | 'living_corner'
  | 'bedroom_nightstand'
  | 'bedroom_corner'
  | 'balcony'
  | 'office_desk'
  | 'bathroom_shelf';

export type PotColorHex =
  | '#C86D51' // Terracotta
  | '#F1EDE4' // Warm Ceramic
  | '#7FA88B' // Sage
  | '#D4A373' // Honey Clay
  | '#6A7A82' // Slate Blue
  | '#D9A5A0'; // Dusty Rose

export type VisualArchetype =
  | 'monstera'
  | 'snake'
  | 'trailing'
  | 'upright_leaf'
  | 'calathea'
  | 'palm'
  | 'succulent'
  | 'cactus'
  | 'fern'
  | 'peace_lily'
  | 'orchid'
  | 'rose'
  | 'tulip'
  | 'lavender'
  | 'hydrangea'
  | 'bloom_bush';

export type IssueKey =
  | 'overwatering'
  | 'underwatering'
  | 'sunburn'
  | 'fungal_spot'
  | 'spider_mites'
  | 'low_light_stress'
  | 'nutrient_deficiency';

export type LocalizedText = Record<Language, string>;

export interface AiCareProfile {
  category: PlantCategory;
  botanicalName: string;
  wateringDays: number;
  idealLight: LightLevel;
  idealSoil: SoilCondition;
  difficulty: Difficulty;
  humidity: 'low' | 'medium' | 'high';
  petSafeCats: boolean;
  petSafeDogs: boolean;
  toxicityNote: LocalizedText;
  careTip: LocalizedText;
}

export interface Species {
  id: string;
  category: PlantCategory;
  commonName: LocalizedText;
  botanicalName: string;
  visualArchetype: VisualArchetype;
  defaultPotColor: PotColorHex;
  bloomColor?: string;
  wateringDays: number;
  idealLight: LightLevel;
  idealSoil: SoilCondition;
  difficulty: Difficulty;
  humidity: 'low' | 'medium' | 'high';
  petSafeCats: boolean;
  petSafeDogs: boolean;
  toxicitySeverity: ToxicitySeverity;
  toxicityNote: LocalizedText;
  careTip: LocalizedText;
  searchTags: string[];
}

export interface WateringLogEntry {
  id: string;
  wateredAt: string;
  soilAtTime?: SoilCondition;
}

export interface RescueStep {
  id: string;
  title: LocalizedText;
  detail: LocalizedText;
  completed: boolean;
}

export interface DiagnosisResult {
  id: string;
  source: 'proxy' | 'gemini' | 'mock';
  photoUri?: string;
  identifiedSpeciesId?: string;
  identifiedName: string;
  botanicalName?: string;
  confidence?: number;
  issueKey: IssueKey;
  issueTitle: LocalizedText;
  urgency: Severity;
  summary: LocalizedText;
  soilInput: SoilCondition;
  lightInput: LightLevel;
  petSafe?: boolean;
  petSafeCats?: boolean;
  petSafeDogs?: boolean;
  toxicityNote?: LocalizedText;
  rescueSteps: RescueStep[];
  diagnosedAt: string;
  followUpDueAt?: string;
  followUpDone?: boolean;
  notificationId?: string;
}

export interface ShelfPlant {
  id: string;
  speciesId: string;
  customSpeciesName?: string;
  aiCareProfile?: AiCareProfile;
  photoUri?: string;
  nickname: string;
  roomSpot: RoomSpotKey;
  potColor: PotColorHex;
  currentSoil: SoilCondition;
  currentLight: LightLevel;
  wateringDays: number;
  lastWateredAt: string;
  wateringLog: WateringLogEntry[];
  addedAt: string;
  activeDiagnosis?: DiagnosisResult;
}

export type RiskTag =
  | 'root_rot'
  | 'leaf_scorch'
  | 'dehydration'
  | 'low_light'
  | 'overwater'
  | 'fungal_risk';

export interface SmartRecommendation {
  level: 'optimal' | 'caution' | 'danger';
  riskTags: RiskTag[];
  headlineKey: string;
  messageKey: string;
  adjustedNextWaterDays: number;
}

export interface SubscriptionPlan {
  id: PlanId;
  priceLabel: string;
  monthlyEquiv?: string;
  trialDays: number;
}

export interface SymptomGuideItem {
  id: string;
  issueKey: IssueKey;
  emoji: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  accentColor: string;
  causes: Record<Language, string[]>;
  quickCheck: LocalizedText;
}

export type ScanMode = 'diagnose' | 'identify';

export type AiErrorCode =
  | 'missing_proxy_url'
  | 'missing_image'
  | 'cancelled'
  | 'network'
  | 'timeout'
  | 'rate_limited'
  | 'payload_too_large'
  | 'unauthorized'
  | 'server_error'
  | 'http'
  | 'invalid_response';

export interface IdentifyResult {
  speciesId: string;
  speciesName: string;
  botanicalName?: string;
  category?: PlantCategory;
  source: 'proxy';
  confidence: number;
  careProfile?: AiCareProfile;
  hasIssue?: boolean;
  issueKey?: IssueKey;
  issueTitle?: LocalizedText;
  urgency?: Severity;
  healthSummary?: LocalizedText;
  rescueSteps?: RescueStep[];
}

export interface AiRejection {
  status: 'rejected';
  rejectionReason: string;
  confidence: number;
}

export interface AiError {
  status: 'error';
  errorCode: AiErrorCode;
  message?: string;
}

export type IdentifyResponse =
  | { status: 'ok'; result: IdentifyResult }
  | AiRejection
  | AiError;

export type DiagnoseResponse =
  | { status: 'ok'; result: DiagnosisResult }
  | AiRejection
  | AiError;

export interface ToastMessage {
  id: string;
  message: string;
  emoji?: string;
  tone?: 'default' | 'success' | 'warning';
}
