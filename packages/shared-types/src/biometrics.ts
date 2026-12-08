import type {
  EntityId,
  ISODateTime,
  JsonObject,
  TenantId,
} from "./common";

export type BiometricModality =
  | "face"
  | "voice"
  | "fingerprint"
  | "iris"
  | "palm"
  | "gait"
  | "behavioral";

export type BiometricPurpose =
  | "identity_verification"
  | "driver_authentication"
  | "liveness_detection"
  | "driver_monitoring"
  | "fatigue_detection"
  | "safety_compliance"
  | "access_control";

export type BiometricRecordStatus =
  | "pending"
  | "active"
  | "suspended"
  | "revoked"
  | "expired"
  | "deleted";

export type BiometricVerificationStatus =
  | "pending"
  | "processing"
  | "verified"
  | "rejected"
  | "inconclusive"
  | "expired"
  | "cancelled";

export type LivenessStatus =
  | "not_checked"
  | "pending"
  | "passed"
  | "failed"
  | "inconclusive";

export type DriverAttentionState =
  | "attentive"
  | "distracted"
  | "drowsy"
  | "eyes_closed"
  | "looking_away"
  | "unknown";

export type DriverRiskLevel =
  | "low"
  | "moderate"
  | "high"
  | "critical"
  | "unknown";

export type BiometricConsentStatus =
  | "pending"
  | "granted"
  | "denied"
  | "withdrawn"
  | "expired";

export type BiometricDataCategory =
  | "raw_capture"
  | "derived_feature"
  | "template"
  | "verification_result"
  | "behavioral_signal";

export interface BiometricConsent {
  id: EntityId;
  tenantId: TenantId;
  subjectId: EntityId;

  purpose: BiometricPurpose;
  modalities: BiometricModality[];
  status: BiometricConsentStatus;

  noticeVersion: string;
  consentTextHash?: string;

  grantedAt?: ISODateTime;
  withdrawnAt?: ISODateTime;
  expiresAt?: ISODateTime;

  collectedBy?: EntityId;
  collectionMethod: "web" | "mobile" | "in_person" | "api";

  jurisdiction?: string;
  legalBasis?: string;
  retentionPolicyId?: EntityId;

  evidenceReference?: string;
  metadata?: JsonObject;
}

export interface GrantBiometricConsentInput {
  subjectId: EntityId;
  purpose: BiometricPurpose;
  modalities: BiometricModality[];
  noticeVersion: string;
  collectionMethod: BiometricConsent["collectionMethod"];
  expiresAt?: ISODateTime;
  jurisdiction?: string;
  legalBasis?: string;
}

export interface WithdrawBiometricConsentInput {
  consentId: EntityId;
  reason?: string;
}

export interface BiometricDataPolicy {
  id: EntityId;
  tenantId: TenantId;

  purpose: BiometricPurpose;
  permittedModalities: BiometricModality[];

  rawCaptureRetentionDays: number;
  templateRetentionDays: number;
  derivedDataRetentionDays: number;

  allowRawCaptureStorage: boolean;
  allowTemplateStorage: boolean;
  requireExplicitConsent: boolean;
  requireEncryption: boolean;

  allowCrossBorderTransfer: boolean;
  allowedRegions?: string[];

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  updatedBy?: EntityId;
}

export interface BiometricCaptureMetadata {
  captureId: EntityId;
  modality: BiometricModality;

  capturedAt: ISODateTime;
  deviceId?: EntityId;
  cameraId?: string;
  sensorId?: string;

  captureEnvironment?: "controlled" | "vehicle" | "outdoor" | "unknown";
  imageWidth?: number;
  imageHeight?: number;
  sampleRateHz?: number;
  durationMilliseconds?: number;

  qualityScore?: number;
  qualityFactors?: Record<string, number>;

  encryptedObjectReference?: string;
  contentHash?: string;

  metadata?: JsonObject;
}

export interface BiometricTemplate {
  id: EntityId;
  tenantId: TenantId;
  subjectId: EntityId;

  modality: BiometricModality;
  status: BiometricRecordStatus;

  algorithm: string;
  algorithmVersion: string;
  templateVersion: number;

  encryptedTemplateReference: string;
  templateHash?: string;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  expiresAt?: ISODateTime;
  revokedAt?: ISODateTime;

  consentId: EntityId;
  retentionPolicyId?: EntityId;
}

export interface LivenessAssessment {
  status: LivenessStatus;
  score?: number;

  method:
    | "passive"
    | "active_challenge"
    | "multimodal"
    | "sensor_based"
    | "unknown";

  challengeType?: string;
  checks: LivenessCheck[];

  assessedAt: ISODateTime;
  modelVersion?: string;
  explanationCode?: string;
}

export interface LivenessCheck {
  name: string;
  passed: boolean;
  score?: number;
  threshold?: number;
  explanationCode?: string;
}

export interface BiometricVerification {
  id: EntityId;
  tenantId: TenantId;
  subjectId: EntityId;

  modality: BiometricModality;
  purpose: BiometricPurpose;
  status: BiometricVerificationStatus;

  captureId: EntityId;
  templateId?: EntityId;

  similarityScore?: number;
  decisionThreshold?: number;
  liveness?: LivenessAssessment;

  modelName?: string;
  modelVersion?: string;

  startedAt: ISODateTime;
  completedAt?: ISODateTime;
  expiresAt?: ISODateTime;

  failureCode?: string;
  reviewRequired: boolean;
  reviewedBy?: EntityId;
  reviewedAt?: ISODateTime;

  consentId: EntityId;
  metadata?: JsonObject;
}

export interface CreateBiometricVerificationInput {
  subjectId: EntityId;
  modality: BiometricModality;
  purpose: BiometricPurpose;
  captureId: EntityId;
  consentId: EntityId;
  templateId?: EntityId;
  requireLiveness?: boolean;
}

export interface BiometricVerificationDecision {
  verificationId: EntityId;
  status: BiometricVerificationStatus;
  accepted: boolean;
  confidence?: number;
  reasonCode?: string;
  decidedAt: ISODateTime;
}

export interface DriverAttentionObservation {
  id: EntityId;
  tenantId: TenantId;
  driverId: EntityId;
  vehicleId?: EntityId;
  tripId?: EntityId;

  observedAt: ISODateTime;
  attentionState: DriverAttentionState;

  gazeDirection?: {
    horizontalDegrees?: number;
    verticalDegrees?: number;
  };

  eyeClosureDurationMilliseconds?: number;
  blinkRatePerMinute?: number;
  headPose?: {
    yawDegrees?: number;
    pitchDegrees?: number;
    rollDegrees?: number;
  };

  confidence?: number;
  modelVersion?: string;
  captureDeviceId?: EntityId;

  source: "camera" | "wearable" | "sensor" | "manual";
  dataQuality?: "high" | "medium" | "low" | "unavailable";
}

export interface DriverFatigueAssessment {
  id: EntityId;
  tenantId: TenantId;
  driverId: EntityId;
  vehicleId?: EntityId;
  tripId?: EntityId;

  assessedAt: ISODateTime;
  riskLevel: DriverRiskLevel;
  riskScore: number;

  indicators: FatigueIndicator[];
  observationWindowSeconds: number;

  modelName?: string;
  modelVersion?: string;

  recommendedAction:
    | "none"
    | "monitor"
    | "issue_warning"
    | "recommend_break"
    | "request_safe_stop"
    | "escalate";

  confidence?: number;
  humanReviewed: boolean;
  reviewedBy?: EntityId;
  reviewedAt?: ISODateTime;
}

export interface FatigueIndicator {
  type:
    | "eye_closure"
    | "blink_pattern"
    | "yawning"
    | "head_nodding"
    | "gaze_instability"
    | "steering_pattern"
    | "driving_duration"
    | "other";

  severity: "low" | "moderate" | "high";
  value?: number;
  unit?: string;
  observedAt: ISODateTime;
  confidence?: number;
}

export interface DriverBehaviorObservation {
  id: EntityId;
  tenantId: TenantId;
  driverId: EntityId;
  vehicleId?: EntityId;
  tripId?: EntityId;

  observedAt: ISODateTime;

  behavior:
    | "phone_use"
    | "smoking"
    | "seatbelt_violation"
    | "distracted_driving"
    | "unsafe_posture"
    | "unauthorized_driver"
    | "other";

  severity: "low" | "moderate" | "high" | "critical";
  confidence?: number;

  evidenceReference?: string;
  source: "camera" | "sensor" | "telematics" | "manual";

  modelVersion?: string;
  reviewed: boolean;
  reviewedBy?: EntityId;
  reviewedAt?: ISODateTime;
}

export interface BiometricRiskAssessment {
  id: EntityId;
  tenantId: TenantId;
  subjectId: EntityId;

  purpose: BiometricPurpose;
  riskLevel: DriverRiskLevel;
  riskScore: number;

  factors: Array<{
    code: string;
    weight: number;
    value?: number;
    description?: string;
  }>;

  assessedAt: ISODateTime;
  modelVersion?: string;

  requiresHumanReview: boolean;
  reviewerId?: EntityId;
  reviewedAt?: ISODateTime;
  outcome?: "approved" | "rejected" | "deferred";
}

export interface BiometricAccessAuditEvent {
  id: EntityId;
  tenantId: TenantId;

  subjectId?: EntityId;
  actorId?: EntityId;

  action:
    | "capture_created"
    | "template_created"
    | "template_accessed"
    | "verification_requested"
    | "verification_completed"
    | "consent_granted"
    | "consent_withdrawn"
    | "data_exported"
    | "data_deleted"
    | "policy_changed"
    | "unauthorized_access";

  dataCategory?: BiometricDataCategory;
  purpose?: BiometricPurpose;

  occurredAt: ISODateTime;
  success: boolean;

  sourceIp?: string;
  correlationId?: string;
  reasonCode?: string;
  metadata?: JsonObject;
}

export interface BiometricDeletionRequest {
  id: EntityId;
  tenantId: TenantId;
  subjectId: EntityId;

  requestedBy: EntityId;
  requestedAt: ISODateTime;

  reason?: string;
  status: "pending" | "processing" | "completed" | "rejected";

  affectedRecordCount?: number;
  completedAt?: ISODateTime;
  rejectionReason?: string;

  legalHoldApplied: boolean;
  legalHoldReference?: string;
}

export interface BiometricDataExportRequest {
  subjectId: EntityId;
  categories: BiometricDataCategory[];
  requestedAt: ISODateTime;
  requestedBy: EntityId;
  format: "json" | "csv" | "encrypted_archive";
  includeDerivedFeatures: boolean;
}

export interface BiometricProcessingResult {
  id: EntityId;
  tenantId: TenantId;
  subjectId: EntityId;

  processingType:
    | "face_detection"
    | "face_recognition"
    | "liveness_detection"
    | "attention_detection"
    | "fatigue_detection"
    | "behavior_classification";

  status: "queued" | "processing" | "completed" | "failed";

  inputCaptureIds: EntityId[];
  outputReference?: string;

  startedAt: ISODateTime;
  completedAt?: ISODateTime;

  modelVersion?: string;
  processingDurationMilliseconds?: number;

  errorCode?: string;
  errorMessage?: string;
}

export interface BiometricModelMetadata {
  name: string;
  version: string;
  modality: BiometricModality;
  purpose: BiometricPurpose;

  provider?: string;
  artifactHash?: string;

  supportedInputFormats: string[];
  minimumConfidence?: number;

  evaluationMetrics?: Record<string, number>;
  deployedAt?: ISODateTime;
  retiredAt?: ISODateTime;
}

export interface BiometricSystemHealth {
  status: "healthy" | "degraded" | "unavailable";
  activeModels: number;
  queuedJobs: number;
  failedJobsLastHour: number;
  averageProcessingMilliseconds?: number;
  observedAt: ISODateTime;
}
