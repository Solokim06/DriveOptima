import type {
  EntityId,
  ISODateTime,
  JsonObject,
  TenantId,
  URLString,
} from "./common";

export type NotificationChannel =
  | "in_app"
  | "email"
  | "sms"
  | "push"
  | "webhook"
  | "whatsapp";

export type NotificationCategory =
  | "system"
  | "security"
  | "fleet"
  | "vehicle"
  | "driver"
  | "maintenance"
  | "logistics"
  | "routing"
  | "telematics"
  | "safety"
  | "compliance"
  | "finance"
  | "analytics"
  | "ai_assistant"
  | "workflow"
  | "billing"
  | "integration"
  | "custom";

export type NotificationPriority =
  | "low"
  | "normal"
  | "high"
  | "urgent"
  | "critical";

export type NotificationStatus =
  | "draft"
  | "queued"
  | "scheduled"
  | "processing"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "cancelled"
  | "expired";

export type NotificationDeliveryStatus =
  | "pending"
  | "processing"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "bounced"
  | "suppressed"
  | "cancelled";

export type NotificationFrequency =
  | "immediate"
  | "hourly_digest"
  | "daily_digest"
  | "weekly_digest"
  | "disabled";

export type NotificationActionType =
  | "open_url"
  | "open_entity"
  | "acknowledge"
  | "approve"
  | "reject"
  | "dismiss"
  | "custom";

export interface NotificationAction {
  id: string;
  label: string;
  type: NotificationActionType;

  url?: URLString;
  entityType?: string;
  entityId?: EntityId;

  requiresConfirmation?: boolean;
  requiredPermission?: string;

  payload?: JsonObject;
}

export interface NotificationEntityReference {
  entityType: string;
  entityId: EntityId;
  displayName?: string;
  url?: URLString;
}

export interface Notification {
  id: EntityId;
  tenantId: TenantId;

  recipientUserId: EntityId;
  category: NotificationCategory;
  type: string;

  title: string;
  body: string;
  summary?: string;

  priority: NotificationPriority;
  status: NotificationStatus;

  channels: NotificationChannel[];

  entity?: NotificationEntityReference;
  actions?: NotificationAction[];

  source?: string;
  sourceEventId?: EntityId;
  correlationId?: string;

  createdAt: ISODateTime;
  scheduledAt?: ISODateTime;
  expiresAt?: ISODateTime;
  sentAt?: ISODateTime;
  deliveredAt?: ISODateTime;
  readAt?: ISODateTime;

  isRead: boolean;
  isArchived: boolean;
  requiresAcknowledgement: boolean;
  acknowledgedAt?: ISODateTime;
  acknowledgedBy?: EntityId;

  metadata?: JsonObject;
}

export interface CreateNotificationInput {
  recipientUserId: EntityId;
  category: NotificationCategory;
  type: string;

  title: string;
  body: string;
  summary?: string;

  priority?: NotificationPriority;
  channels?: NotificationChannel[];

  entity?: NotificationEntityReference;
  actions?: NotificationAction[];

  source?: string;
  sourceEventId?: EntityId;
  correlationId?: string;

  scheduledAt?: ISODateTime;
  expiresAt?: ISODateTime;

  requiresAcknowledgement?: boolean;
  metadata?: JsonObject;
}

export interface BulkNotificationInput {
  recipientUserIds: EntityId[];
  notification: Omit<CreateNotificationInput, "recipientUserId">;
  deduplicationKey?: string;
}

export interface NotificationDelivery {
  id: EntityId;
  notificationId: EntityId;
  tenantId: TenantId;

  recipientUserId: EntityId;
  channel: NotificationChannel;

  status: NotificationDeliveryStatus;

  provider?: string;
  providerMessageId?: string;

  queuedAt: ISODateTime;
  attemptedAt?: ISODateTime;
  sentAt?: ISODateTime;
  deliveredAt?: ISODateTime;
  readAt?: ISODateTime;

  attemptCount: number;
  maximumAttempts: number;
  nextRetryAt?: ISODateTime;

  failureCode?: string;
  failureMessage?: string;

  providerResponse?: JsonObject;
  metadata?: JsonObject;
}

export interface NotificationPreference {
  id: EntityId;
  tenantId: TenantId;
  userId: EntityId;

  category: NotificationCategory;
  enabled: boolean;

  channels: Partial<Record<NotificationChannel, boolean>>;
  frequency: NotificationFrequency;

  quietHours?: QuietHoursPreference;
  updatedAt: ISODateTime;
}

export interface QuietHoursPreference {
  enabled: boolean;
  startTime: string;
  endTime: string;
  timezone: string;

  allowUrgent: boolean;
  allowCritical: boolean;

  activeDays?: number[];
}

export interface UpdateNotificationPreferenceInput {
  category: NotificationCategory;
  enabled?: boolean;
  channels?: Partial<Record<NotificationChannel, boolean>>;
  frequency?: NotificationFrequency;
  quietHours?: QuietHoursPreference;
}

export interface NotificationChannelPreference {
  userId: EntityId;
  tenantId: TenantId;

  channel: NotificationChannel;
  enabled: boolean;

  verified: boolean;
  verifiedAt?: ISODateTime;

  destination?: string;
  maskedDestination?: string;

  updatedAt: ISODateTime;
}

export interface NotificationTemplate {
  id: EntityId;
  tenantId?: TenantId;

  key: string;
  name: string;
  description?: string;

  category: NotificationCategory;
  channels: NotificationChannel[];

  subjectTemplate?: string;
  titleTemplate: string;
  bodyTemplate: string;

  locale: string;
  variables: NotificationTemplateVariable[];

  enabled: boolean;
  version: number;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  createdBy?: EntityId;
}

export interface NotificationTemplateVariable {
  name: string;
  description?: string;
  required: boolean;
  dataType: "string" | "number" | "boolean" | "date" | "url";
  defaultValue?: string | number | boolean;
}

export interface NotificationSubscription {
  id: EntityId;
  tenantId: TenantId;
  userId: EntityId;

  eventTypes: string[];
  categories: NotificationCategory[];

  entityType?: string;
  entityIds?: EntityId[];

  channels: NotificationChannel[];
  enabled: boolean;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface NotificationDigest {
  id: EntityId;
  tenantId: TenantId;
  userId: EntityId;

  frequency: Exclude<NotificationFrequency, "immediate" | "disabled">;

  periodStart: ISODateTime;
  periodEnd: ISODateTime;

  notificationIds: EntityId[];
  notificationCount: number;

  status: "pending" | "generating" | "sent" | "failed";

  generatedAt?: ISODateTime;
  sentAt?: ISODateTime;
}

export interface NotificationEscalationPolicy {
  id: EntityId;
  tenantId: TenantId;

  name: string;
  description?: string;

  category: NotificationCategory;
  minimumPriority: NotificationPriority;

  initialDelaySeconds: number;
  escalationSteps: NotificationEscalationStep[];

  enabled: boolean;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface NotificationEscalationStep {
  order: number;
  delaySeconds: number;

  recipientType:
    | "user"
    | "role"
    | "manager"
    | "on_call"
    | "custom";

  recipientIds?: EntityId[];
  roleNames?: string[];

  channels: NotificationChannel[];
  priority?: NotificationPriority;
}

export interface NotificationAcknowledgement {
  id: EntityId;
  tenantId: TenantId;
  notificationId: EntityId;

  acknowledgedBy: EntityId;
  acknowledgedAt: ISODateTime;

  response?: string;
  metadata?: JsonObject;
}

export interface NotificationActionExecution {
  id: EntityId;
  tenantId: TenantId;
  notificationId: EntityId;

  actionId: string;
  actionType: NotificationActionType;

  executedBy: EntityId;
  executedAt: ISODateTime;

  status: "pending" | "completed" | "failed" | "rejected";
  resultReference?: EntityId;
  failureReason?: string;
}

export interface NotificationQuery {
  categories?: NotificationCategory[];
  priorities?: NotificationPriority[];
  statuses?: NotificationStatus[];

  channels?: NotificationChannel[];

  unreadOnly?: boolean;
  archivedOnly?: boolean;
  requiresAcknowledgement?: boolean;

  recipientUserId?: EntityId;
  entityId?: EntityId;

  createdAfter?: ISODateTime;
  createdBefore?: ISODateTime;

  search?: string;
  cursor?: string;
  limit?: number;
}

export interface NotificationSummary {
  total: number;
  unread: number;
  read: number;
  archived: number;
  pendingAcknowledgement: number;

  byCategory: Partial<Record<NotificationCategory, number>>;
  byPriority: Record<NotificationPriority, number>;
  byChannel: Partial<Record<NotificationChannel, number>>;

  calculatedAt: ISODateTime;
}

export interface NotificationDeliverySummary {
  total: number;
  pending: number;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
  bounced: number;
  suppressed: number;

  deliveryRate: number;
  failureRate: number;

  periodStart: ISODateTime;
  periodEnd: ISODateTime;
}

export interface NotificationProviderConfiguration {
  id: EntityId;
  tenantId?: TenantId;

  channel: NotificationChannel;
  provider: string;

  enabled: boolean;
  configurationReference: string;

  supportedLocales?: string[];
  rateLimitPerMinute?: number;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface NotificationWebhookEvent {
  id: EntityId;
  deliveryId: EntityId;
  provider: string;

  event:
    | "accepted"
    | "delivered"
    | "read"
    | "bounced"
    | "failed"
    | "complained"
    | "unsubscribed";

  occurredAt: ISODateTime;
  providerEventId?: string;

  signatureVerified: boolean;
  metadata?: JsonObject;
}

export interface NotificationRetentionPolicy {
  id: EntityId;
  tenantId: TenantId;

  retentionDays: number;
  archiveAfterDays?: number;

  preserveCritical: boolean;
  preserveUnacknowledged: boolean;

  enabled: boolean;
  updatedAt: ISODateTime;
}

export interface NotificationBulkResult {
  requested: number;
  created: number;
  skipped: number;
  failed: number;

  notificationIds: EntityId[];

  errors: Array<{
    recipientUserId: EntityId;
    code: string;
    message: string;
  }>;
}
