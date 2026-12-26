export type NavPage =
  | 'command-centre'
  | 'video-investigator'
  | 'risk-intelligence'
  | 'risk-map'
  | 'ai-investigator'
  | 'intervention-planner'
  | 'investigation-history'
  | 'docs-help'
  | 'settings';

export type RiskSeverity = 'High' | 'Medium' | 'Low';

export type RoadUserType =
  | 'pedestrian'
  | 'bicycle'
  | 'motorcycle'
  | 'car'
  | 'bus'
  | 'truck';

export type ProcessingStageId =
  | 'uploaded'
  | 'validated'
  | 'frames_extracted'
  | 'users_detected'
  | 'objects_tracked'
  | 'interactions_evaluated'
  | 'report_generated';

export type StageStatus = 'pending' | 'active' | 'completed' | 'fallback' | 'failed';

export interface PipelineStageState {
  id: ProcessingStageId;
  label: string;
  status: StageStatus;
  detail: string;
  engine?: string;
}

export interface DetectedRoadUserCount {
  type: RoadUserType;
  count: number;
  notes?: string;
}

export interface ConflictEvent {
  id: string;
  timestampSec: number;
  interactionCategory: string;
  involvedUsers: RoadUserType[];
  severity: RiskSeverity;
  relativeDistanceNote: string;
  movementNote: string;
  estimatedTtcSec: number | null;
  abruptChangeObserved: boolean;
  repeatedPattern: boolean;
  observedEvidence: string;
  modelInterpretation: string;
  uncertaintyNote: string;
  frameIndex?: number;
}

export interface InvestigationLocation {
  label: string;
  latitude: number | null;
  longitude: number | null;
  isUnspecified: boolean;
  roadContext?: string;
}

export interface InvestigationRecord {
  id: string;
  filename: string;
  fileSizeBytes: number | null;
  durationSec: number | null;
  resolution: string | null;
  location: InvestigationLocation;
  investigationDate: string;
  createdAt: string;
  processingStatus: 'Completed' | 'Completed (Frame-Assist Fallback)' | 'Pending' | 'Failed';
  analysisMode: 'demo' | 'gemini_frame_assist' | 'metadata_only';
  isDemoData: boolean;
  detectedRoadUsersTotal: number;
  detectedByType: DetectedRoadUserCount[];
  conflictEvents: ConflictEvent[];
  overallSeverity: RiskSeverity;
  riskSummary: string;
  evidenceSummary: string;
  uncertaintySummary: string;
  additionalInfoNeeded: string[];
  pipelineStages: PipelineStageState[];
  thumbnailUrl?: string;
  sampleFrameUrls?: string[];
  analysisEngineNote: string;
}

export interface InterventionRecommendation {
  id: string;
  investigationId?: string;
  locationLabel: string;
  identifiedProblem: string;
  supportingEvidence: string;
  proposedIntervention: string;
  category:
    | 'Street Lighting'
    | 'Pedestrian Crossing Visibility'
    | 'Speed Management'
    | 'Road Signage'
    | 'Intersection Redesign'
    | 'Visibility Improvements'
    | 'Traffic-Calming Measures';
  expectedBenefit: string;
  priority: 'Immediate' | 'High' | 'Medium' | 'Long-term';
  status: 'Proposed' | 'Under Review' | 'Scheduled';
  isDemoData: boolean;
  aiAssisted: true;
}

export interface PipelineCapabilities {
  geminiConfigured: boolean;
  openCvAvailable: boolean;
  yoloWeightsAvailable: boolean;
  pythonAvailable: boolean;
  trackerAvailable: boolean;
  firebaseConfigured: boolean;
  recommendedMode: 'native_cv_yolo' | 'gemini_frame_assist' | 'metadata_validation_only';
  notes: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  referencedIds?: string[];
  error?: boolean;
}

export interface ActivityItem {
  id: string;
  action: string;
  target: string;
  timestamp: string;
  severity?: RiskSeverity;
  isDemoData?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  read: boolean;
  page?: NavPage;
}

export interface UserPreferences {
  analystName: string;
  organization: string;
  showDemoData: boolean;
  onboardingCompleted: boolean;
  ttcThresholdSec: number;
  defaultFrameSampleCount: number;
}
