import type {
  AuditMetadata,
  EntityId,
  ISODateTime,
  JsonObject,
  TenantId,
} from "./common";

/**
 * Operational alert classification.
 */
export type AlertCategory =
  | "fleet"
  | "vehicle"
  | "driver"
  | "safety"
  | "maintenance"
  | "telematics"
  | "sensor"
  | "route"
  | "shipment"
  | "compliance"
  | "security"
  | "finance"
  | "environment"
  | "system"
  | "integration"
  | "custom";

/**
 * Severity represents operational impact, not notification urgency.
 */
export type AlertSeverity =
  | "informational"
  | "low"
  | "medium"
  | "high"
  | "critical"
  | "emergency";

/**
 * Alert lifecycle state.
 */
export type AlertStatus =
  | "open"
  | "acknowledged"
  | "investigating"
  | "mitigated"
  | "resolved"
  | "dismissed"
  | "suppressed";

/**
 * How an alert was produced.
 */
export type AlertOrigin =
  | "rule_engine"
  | "threshold"
  | "anomaly_detection"
  | "predictive_model"
  | "manual"
  | "external_integration"
  | "system_health"
  | "unknown";

/**
 * Target entity types that can be associated with an alert.
 */
export type AlertEntityType =
  | "vehicle"
  | "driver"
  | "device"
  | "sensor"
  | "route"
  | "shipment"
  | "depot"
  | "geofence"
  | "user"
  | "integration"
  | "service"
  | "other";

export interface AlertEntityReference {
  type: AlertEntityType;
  id: EntityId;
  name?: string;
  externalId?: string;
}

export interface AlertLocation {
  latitude: number;
  longitude: number;
  altitudeMeters?: number;
  accuracyMeters?: number;
  headingDegrees?: number;
  recordedAt?: ISODateTime;
}

export interface AlertThreshold {
  metric: string;
  operator:
    | "greater_than"
    | "greater_than_or_equal"
    | "less_than"
    | "less_than_or_equal"
    | "equal"
    | "not_equal"
    | "outside_range"
    | "inside_range";
  observedValue: number;
  thresholdValue?: number;
  lowerBound?: number;
  upperBound?: number;
  unit?: string;
}

export interface AlertEvidence {
  id: EntityId;
  type:
    | "telemetry"
    | "sensor_reading"
    | "diagnostic_code"
    | "location"
    | "image"
    | "document"
    | "event"
    | "model_prediction"
    | "external_reference";
  description?: string;
  source?: string;
  recordedAt: ISODateTime;
  value?: JsonObject;
  resourceUrl?: string;
}

export interface AlertAssignment {
  userId?: EntityId;
  teamId?: EntityId;
  assignedAt: ISODateTime;
  assignedBy?: EntityId;
  dueAt?: ISODateTime;
}

export interface AlertAcknowledgement {
  acknowledgedBy: EntityId;
  acknowledgedAt: ISODateTime;
  comment?: string;
}

export interface AlertResolution {
  resolvedBy: EntityId;
  resolvedAt: ISODateTime;
  resolutionCode?: string;
  resolutionNote?: string;
  rootCause?: string;
}

export interface AlertEscalation {
  level: number;
  escalatedAt: ISODateTime;
  escalatedBy?: EntityId;
  targetUserId?: EntityId;
  targetTeamId?: EntityId;
  reason?: string;
}

export interface AlertSuppression {
  reason: string;
  suppressedBy?: EntityId;
  suppressedAt: ISODateTime;
  expiresAt?: ISODateTime;
  ruleId?: EntityId;
}

export interface AlertSla {
  responseDueAt?: ISODateTime;
  resolutionDueAt?: ISODateTime;
  firstResponseAt?: ISODateTime;
  breached: boolean;
  breachedAt?: ISODateTime;
}

export interface Alert {
  id: EntityId;
  tenantId: TenantId;

  reference: string;
  title: string;
  description: string;

  category: AlertCategory;
  severity: AlertSeverity;
  status: AlertStatus;
  origin: AlertOrigin;

  sourceSystem?: string;
  sourceEventId?: string;
  ruleId?: EntityId;
  correlationId?: string;
  fingerprint?: string;

  entities: AlertEntityReference[];
  location?: AlertLocation;
  threshold?: AlertThreshold;

  evidence: AlertEvidence[];
  context?: JsonObject;

  assignment?: AlertAssignment;
  acknowledgement?: AlertAcknowledgement;
  resolution?: AlertResolution;
  escalationHistory: AlertEscalation[];
  suppression?: AlertSuppression;
  sla?: AlertSla;

  occurrenceCount: number;
  firstOccurredAt: ISODateTime;
  lastOccurredAt: ISODateTime;
  expiresAt?: ISODateTime;

  tags: string[];
  metadata?: JsonObject;

  audit: AuditMetadata;
}

export interface CreateAlertInput {
  title: string;
  description: string;
  category: AlertCategory;
  severity: AlertSeverity;
  origin: AlertOrigin;

  entities?: AlertEntityReference[];
  location?: AlertLocation;
  threshold?: AlertThreshold;
  evidence?: AlertEvidence[];

  sourceSystem?: string;
  sourceEventId?: string;
  ruleId?: EntityId;
  correlationId?: string;
  fingerprint?: string;

  context?: JsonObject;
  tags?: string[];
  metadata?: JsonObject;
}

export interface UpdateAlertInput {
  title?: string;
  description?: string;
  severity?: AlertSeverity;
  tags?: string[];
  context?: JsonObject;
  metadata?: JsonObject;
}

export interface AcknowledgeAlertInput {
  comment?: string;
}

export interface AssignAlertInput {
  userId?: EntityId;
  teamId?: EntityId;
  dueAt?: ISODateTime;
}

export interface ResolveAlertInput {
  resolutionCode?: string;
  resolutionNote?: string;
  rootCause?: string;
}

export interface EscalateAlertInput {
  targetUserId?: EntityId;
  targetTeamId?: EntityId;
  reason: string;
}

export interface SuppressAlertInput {
  reason: string;
  expiresAt?: ISODateTime;
  ruleId?: EntityId;
}

export interface AlertFilter {
  search?: string;
  categories?: AlertCategory[];
  severities?: AlertSeverity[];
  statuses?: AlertStatus[];
  origins?: AlertOrigin[];

  entityType?: AlertEntityType;
  entityId?: EntityId;

  assignedUserId?: EntityId;
  assignedTeamId?: EntityId;

  sourceSystem?: string;
  ruleId?: EntityId;
  correlationId?: string;

  occurredFrom?: ISODateTime;
  occurredTo?: ISODateTime;

  includeSuppressed?: boolean;
  includeResolved?: boolean;
}

export interface AlertListQuery extends AlertFilter {
  page?: number;
  pageSize?: number;
  sortBy?: "firstOccurredAt" | "lastOccurredAt" | "severity" | "status";
  sortDirection?: "asc" | "desc";
}

export interface AlertSummary {
  total: number;
  open: number;
  acknowledged: number;
  investigating: number;
  mitigated: number;
  resolved: number;
  dismissed: number;
  suppressed: number;
  bySeverity: Record<AlertSeverity, number>;
  byCategory: Partial<Record<AlertCategory, number>>;
  criticalUnresolved: number;
  slaBreaches: number;
  generatedAt: ISODateTime;
}

export interface AlertTransition {
  alertId: EntityId;
  previousStatus: AlertStatus;
  nextStatus: AlertStatus;
  changedBy: EntityId;
  changedAt: ISODateTime;
  reason?: string;
  metadata?: JsonObject;
}

export interface AlertRuleCondition {
  metric: string;
  operator: AlertThreshold["operator"];
  value?: number;
  lowerBound?: number;
  upperBound?: number;
  unit?: string;
  evaluationWindowSeconds?: number;
  minimumOccurrences?: number;
}

export interface AlertRule {
  id: EntityId;
  tenantId: TenantId;
  name: string;
  description?: string;

  enabled: boolean;
  category: AlertCategory;
  severity: AlertSeverity;

  conditions: AlertRuleCondition[];
  entityTypes: AlertEntityType[];

  evaluationIntervalSeconds: number;
  cooldownSeconds: number;

  notificationChannels: string[];
  escalationPolicyId?: EntityId;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  createdBy: EntityId;
  updatedBy?: EntityId;
}

export interface AlertRuleInput {
  name: string;
  description?: string;
  enabled?: boolean;
  category: AlertCategory;
  severity: AlertSeverity;
  conditions: AlertRuleCondition[];
  entityTypes: AlertEntityType[];
  evaluationIntervalSeconds: number;
  cooldownSeconds: number;
  notificationChannels?: string[];
  escalationPolicyId?: EntityId;
}

export interface AlertBulkActionResult {
  requested: number;
  succeeded: number;
  failed: number;
  failures: Array<{
    alertId: EntityId;
    code: string;
    message: string;
  }>;
}
