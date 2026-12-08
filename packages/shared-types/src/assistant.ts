import type {
  EntityId,
  ISODateTime,
  JsonObject,
  TenantId,
} from "./common";

export type AssistantRole =
  | "system"
  | "developer"
  | "user"
  | "assistant"
  | "tool";

export type AssistantMessageStatus =
  | "pending"
  | "streaming"
  | "completed"
  | "failed"
  | "cancelled"
  | "requires_approval";

export type AssistantConversationStatus =
  | "active"
  | "archived"
  | "closed"
  | "deleted";

export type AssistantCapability =
  | "fleet_insights"
  | "route_optimization"
  | "vehicle_diagnostics"
  | "driver_performance"
  | "maintenance_planning"
  | "shipment_tracking"
  | "telematics_analysis"
  | "financial_analysis"
  | "sustainability_analysis"
  | "report_generation"
  | "workflow_automation"
  | "knowledge_search";

export type AssistantContentType =
  | "text"
  | "markdown"
  | "json"
  | "image_reference"
  | "file_reference"
  | "tool_result"
  | "structured_data";

export interface AssistantAttachment {
  id: EntityId;
  name: string;
  mimeType: string;
  sizeBytes: number;
  resourceId?: EntityId;
  resourceUrl?: string;
  checksum?: string;
  uploadedAt: ISODateTime;
}

export interface AssistantMessageContent {
  type: AssistantContentType;
  text?: string;
  data?: JsonObject;
  attachmentId?: EntityId;
}

export interface AssistantTokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cachedInputTokens?: number;
  reasoningTokens?: number;
}

export interface AssistantMessage {
  id: EntityId;
  conversationId: EntityId;
  role: AssistantRole;
  status: AssistantMessageStatus;

  content: AssistantMessageContent[];
  attachments?: AssistantAttachment[];

  toolCallIds?: EntityId[];
  toolResultFor?: EntityId;

  model?: string;
  modelVersion?: string;
  usage?: AssistantTokenUsage;

  parentMessageId?: EntityId;
  errorCode?: string;
  errorMessage?: string;

  createdAt: ISODateTime;
  completedAt?: ISODateTime;
  metadata?: JsonObject;
}

export interface AssistantConversation {
  id: EntityId;
  tenantId: TenantId;
  userId: EntityId;

  title: string;
  status: AssistantConversationStatus;

  messagesCount: number;
  lastMessageAt?: ISODateTime;

  capabilities: AssistantCapability[];
  context?: AssistantContext;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  archivedAt?: ISODateTime;
  metadata?: JsonObject;
}

export interface AssistantContext {
  tenantId: TenantId;
  userId: EntityId;

  activeVehicleId?: EntityId;
  activeDriverId?: EntityId;
  activeRouteId?: EntityId;
  activeShipmentId?: EntityId;
  activeDepotId?: EntityId;

  timezone?: string;
  locale?: string;
  preferredCurrency?: string;

  resourceReferences?: AssistantResourceReference[];
  metadata?: JsonObject;
}

export interface AssistantResourceReference {
  type:
    | "vehicle"
    | "driver"
    | "route"
    | "shipment"
    | "depot"
    | "work_order"
    | "alert"
    | "report"
    | "document"
    | "other";
  id: EntityId;
  label?: string;
}

export interface CreateAssistantConversationInput {
  title?: string;
  capabilities?: AssistantCapability[];
  context?: Partial<AssistantContext>;
}

export interface SendAssistantMessageInput {
  conversationId: EntityId;
  content: string;
  attachments?: EntityId[];
  context?: Partial<AssistantContext>;
  parentMessageId?: EntityId;
  idempotencyKey?: string;
}

export interface AssistantToolDefinition {
  id: string;
  name: string;
  description: string;
  category:
    | "read"
    | "analysis"
    | "write"
    | "external"
    | "administrative";

  inputSchema: JsonObject;
  requiredPermissions: string[];

  requiresApproval: boolean;
  enabled: boolean;
  timeoutSeconds: number;
  maxRetries?: number;
}

export type AssistantToolCallStatus =
  | "pending"
  | "validated"
  | "awaiting_approval"
  | "approved"
  | "running"
  | "completed"
  | "failed"
  | "rejected"
  | "cancelled"
  | "timed_out";

export interface AssistantToolCall {
  id: EntityId;
  conversationId: EntityId;
  messageId: EntityId;

  toolId: string;
  toolName: string;
  arguments: JsonObject;

  status: AssistantToolCallStatus;
  requestedAt: ISODateTime;
  startedAt?: ISODateTime;
  completedAt?: ISODateTime;

  requestedBy: EntityId;
  approvalId?: EntityId;
  result?: JsonObject;

  errorCode?: string;
  errorMessage?: string;
  durationMs?: number;
  metadata?: JsonObject;
}

export interface AssistantToolResult {
  toolCallId: EntityId;
  success: boolean;
  data?: JsonObject;
  errorCode?: string;
  errorMessage?: string;
  completedAt: ISODateTime;
}

export type AssistantApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "expired"
  | "cancelled";

export interface AssistantApprovalRequest {
  id: EntityId;
  tenantId: TenantId;
  conversationId: EntityId;
  toolCallId: EntityId;

  requestedBy: EntityId;
  approverIds: EntityId[];

  action: string;
  description: string;
  impact: string;
  riskLevel: "low" | "medium" | "high" | "critical";

  status: AssistantApprovalStatus;

  requestedAt: ISODateTime;
  expiresAt: ISODateTime;
  decidedAt?: ISODateTime;
  decidedBy?: EntityId;
  decisionComment?: string;

  actionPreview?: JsonObject;
}

export interface AssistantApprovalDecisionInput {
  decision: "approve" | "reject";
  comment?: string;
}

export type AssistantCitationType =
  | "document"
  | "database_record"
  | "analytics"
  | "telemetry"
  | "external_source"
  | "knowledge_base";

export interface AssistantCitation {
  id: EntityId;
  type: AssistantCitationType;
  title: string;
  resourceId?: EntityId;
  source?: string;
  excerpt?: string;
  url?: string;
  retrievedAt: ISODateTime;
  confidence?: number;
}

export interface AssistantRecommendation {
  id: EntityId;
  title: string;
  description: string;

  category: AssistantCapability;
  priority: "low" | "medium" | "high" | "critical";

  estimatedImpact?: {
    metric: string;
    value: number;
    unit: string;
    currency?: string;
  };

  rationale: string;
  evidence: AssistantCitation[];

  actionRequired: boolean;
  proposedAction?: JsonObject;
  approvalRequired: boolean;

  confidence?: number;
  generatedAt: ISODateTime;
  expiresAt?: ISODateTime;
}

export type AssistantSafetyCategory =
  | "authorization"
  | "privacy"
  | "prompt_injection"
  | "unsafe_action"
  | "sensitive_data"
  | "untrusted_source"
  | "policy_violation"
  | "rate_limit"
  | "other";

export interface AssistantSafetyDecision {
  allowed: boolean;
  category?: AssistantSafetyCategory;
  reason?: string;
  requiresHumanReview: boolean;
  redactedFields?: string[];
  evaluatedAt: ISODateTime;
  policyVersion: string;
}

export interface AssistantModelConfiguration {
  provider: string;
  model: string;
  version?: string;
  temperature?: number;
  maxOutputTokens?: number;
  timeoutSeconds: number;
  enabled: boolean;
}

export interface AssistantModelUsage {
  provider: string;
  model: string;
  usage: AssistantTokenUsage;
  estimatedCost?: number;
  currency?: string;
  measuredAt: ISODateTime;
}

export type AssistantStreamEventType =
  | "message_started"
  | "content_delta"
  | "content_completed"
  | "tool_call_started"
  | "tool_call_completed"
  | "approval_required"
  | "citation_added"
  | "usage_updated"
  | "message_completed"
  | "message_failed"
  | "message_cancelled";

export interface AssistantStreamEvent {
  id: EntityId;
  conversationId: EntityId;
  messageId: EntityId;
  sequence: number;

  type: AssistantStreamEventType;
  timestamp: ISODateTime;

  contentDelta?: string;
  toolCall?: AssistantToolCall;
  citation?: AssistantCitation;
  usage?: AssistantTokenUsage;
  approval?: AssistantApprovalRequest;

  errorCode?: string;
  errorMessage?: string;
  metadata?: JsonObject;
}

export interface AssistantConversationFilter {
  status?: AssistantConversationStatus[];
  userId?: EntityId;
  capability?: AssistantCapability;
  search?: string;
  createdFrom?: ISODateTime;
  createdTo?: ISODateTime;
}

export interface AssistantConversationQuery
  extends AssistantConversationFilter {
  page?: number;
  pageSize?: number;
  sortBy?: "createdAt" | "updatedAt" | "lastMessageAt";
  sortDirection?: "asc" | "desc";
}

export interface AssistantFeedbackInput {
  messageId: EntityId;
  rating: "positive" | "negative";
  reason?: string;
  comment?: string;
}

export interface AssistantFeedback {
  id: EntityId;
  tenantId: TenantId;
  userId: EntityId;
  messageId: EntityId;
  rating: "positive" | "negative";
  reason?: string;
  comment?: string;
  createdAt: ISODateTime;
}

export interface AssistantUsageSummary {
  tenantId: TenantId;
  period: {
    from: ISODateTime;
    to: ISODateTime;
  };

  conversationCount: number;
  messageCount: number;
  toolCallCount: number;
  successfulToolCalls: number;
  failedToolCalls: number;

  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;

  estimatedCost?: number;
  currency?: string;

  generatedAt: ISODateTime;
}
