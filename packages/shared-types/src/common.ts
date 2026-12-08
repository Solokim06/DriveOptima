export type Brand<T, TBrand extends string> = T & {
  readonly __brand: TBrand;
};

export type EntityId = Brand<string, "EntityId">;
export type TenantId = Brand<string, "TenantId">;
export type UserId = Brand<string, "UserId">;
export type VehicleId = Brand<string, "VehicleId">;
export type DriverId = Brand<string, "DriverId">;
export type DeviceId = Brand<string, "DeviceId">;
export type TripId = Brand<string, "TripId">;
export type RouteId = Brand<string, "RouteId">;
export type ShipmentId = Brand<string, "ShipmentId">;
export type ISODateTime = Brand<string, "ISODateTime">;
export type ISODate = Brand<string, "ISODate">;
export type CurrencyCode = Brand<string, "CurrencyCode">;
export type CountryCode = Brand<string, "CountryCode">;
export type LocaleCode = Brand<string, "LocaleCode">;
export type TimeZone = Brand<string, "TimeZone">;
export type EmailAddress = Brand<string, "EmailAddress">;
export type URLString = Brand<string, "URLString">;
export type CorrelationId = Brand<string, "CorrelationId">;
export type IdempotencyKey = Brand<string, "IdempotencyKey">;

export type JsonPrimitive = string | number | boolean | null;

export type JsonValue =
  | JsonPrimitive
  | JsonObject
  | JsonValue[];

export interface JsonObject {
  [key: string]: JsonValue;
}

export type Nullable<T> = T | null;

export type Optional<T> = T | undefined;

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object
    ? T[P] extends readonly unknown[]
      ? T[P]
      : DeepPartial<T[P]>
    : T[P];
};

export type DeepReadonly<T> = {
  readonly [P in keyof T]: T[P] extends object
    ? DeepReadonly<T[P]>
    : T[P];
};

export type ValueOf<T> = T[keyof T];

export type NonEmptyArray<T> = readonly [T, ...T[]];

export type SortDirection = "asc" | "desc";

export type RecordStatus =
  | "active"
  | "inactive"
  | "archived"
  | "deleted";

export type DataQuality =
  | "verified"
  | "estimated"
  | "incomplete"
  | "delayed"
  | "unavailable"
  | "unknown";

export type Environment =
  | "development"
  | "test"
  | "staging"
  | "production";

export type GeographicCoordinate = {
  latitude: number;
  longitude: number;
};

export interface GeoPoint extends GeographicCoordinate {
  altitudeMeters?: number;
  accuracyMeters?: number;
}

export interface GeoBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface GeoPolygon {
  type: "Polygon";
  coordinates: number[][][];
}

export interface GeoMultiPolygon {
  type: "MultiPolygon";
  coordinates: number[][][][];
}

export interface GeoLineString {
  type: "LineString";
  coordinates: number[][];
}

export interface GeoFeature<TGeometry, TProperties extends JsonObject = JsonObject> {
  type: "Feature";
  id?: string | number;
  geometry: TGeometry;
  properties: TProperties;
}

export interface Address {
  line1?: string;
  line2?: string;
  locality?: string;
  district?: string;
  region?: string;
  postalCode?: string;
  countryCode: CountryCode;
  formattedAddress?: string;
  coordinates?: GeographicCoordinate;
  placeId?: string;
}

export interface ContactInformation {
  email?: EmailAddress;
  phone?: string;
  website?: URLString;
}

export interface Money {
  amount: number;
  currency: CurrencyCode;
}

export interface Measurement {
  value: number;
  unit: string;
}

export interface MeasurementRange {
  minimum?: Measurement;
  maximum?: Measurement;
}

export interface Percentage {
  value: number;
  basis: "fraction" | "percentage";
}

export interface TimeRange {
  start: ISODateTime;
  end: ISODateTime;
}

export interface DateRange {
  startDate: ISODate;
  endDate: ISODate;
}

export interface AuditMetadata {
  createdAt: ISODateTime;
  updatedAt: ISODateTime;

  createdBy?: EntityId;
  updatedBy?: EntityId;

  source?: string;
  correlationId?: CorrelationId;
  version?: number;
}

export interface SoftDeleteMetadata {
  deletedAt?: ISODateTime;
  deletedBy?: EntityId;
  deletionReason?: string;
}

export interface TenantScoped {
  tenantId: TenantId;
}

export interface EntityMetadata extends AuditMetadata, SoftDeleteMetadata {
  id: EntityId;
}

export interface VersionMetadata {
  version: number;
  previousVersion?: number;
  changeReason?: string;
}

export interface PaginationInput {
  page?: number;
  pageSize?: number;
  cursor?: string;
  limit?: number;
}

export interface PaginationMetadata {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CursorPaginationMetadata {
  nextCursor?: string;
  previousCursor?: string;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  limit: number;
}

export interface SortInput {
  field: string;
  direction: SortDirection;
}

export interface FilterInput {
  field: string;
  operator:
    | "eq"
    | "neq"
    | "gt"
    | "gte"
    | "lt"
    | "lte"
    | "in"
    | "not_in"
    | "contains"
    | "starts_with"
    | "ends_with"
    | "is_null"
    | "is_not_null";
  value?: JsonValue;
}

export interface QueryOptions {
  pagination?: PaginationInput;
  sort?: SortInput[];
  filters?: FilterInput[];
  search?: string;
}

export interface ApiErrorDetail {
  field?: string;
  code: string;
  message: string;
  rejectedValue?: JsonValue;
}

export interface ApiError {
  code: string;
  message: string;
  statusCode: number;
  details?: ApiErrorDetail[];
  correlationId?: CorrelationId;
  timestamp: ISODateTime;
  retryable: boolean;
  documentationUrl?: URLString;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message?: string;
  correlationId?: CorrelationId;
  timestamp: ISODateTime;
}

export interface ApiFailure {
  success: false;
  error: ApiError;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface PaginatedResponse<T> {
  items: T[];
  pagination: PaginationMetadata;
}

export interface CursorPaginatedResponse<T> {
  items: T[];
  pagination: CursorPaginationMetadata;
}

export interface BulkOperationResult<T = EntityId> {
  requested: number;
  succeeded: number;
  failed: number;
  successfulItems: T[];
  failures: BulkOperationFailure<T>[];
}

export interface BulkOperationFailure<T = EntityId> {
  item: T;
  code: string;
  message: string;
}

export interface HealthStatus {
  status: "healthy" | "degraded" | "unhealthy";
  service: string;
  version: string;
  environment: Environment;
  checkedAt: ISODateTime;
  dependencies?: DependencyHealth[];
}

export interface DependencyHealth {
  name: string;
  status: "healthy" | "degraded" | "unhealthy";
  latencyMilliseconds?: number;
  message?: string;
}

export interface ServiceMetadata {
  serviceName: string;
  serviceVersion: string;
  environment: Environment;
  region?: string;
  buildId?: string;
  commitSha?: string;
}

export interface EventEnvelope<TPayload extends JsonValue = JsonValue> {
  id: EntityId;
  type: string;
  version: number;

  occurredAt: ISODateTime;
  publishedAt?: ISODateTime;

  tenantId?: TenantId;
  actorId?: EntityId;

  correlationId: CorrelationId;
  causationId?: EntityId;
  idempotencyKey?: IdempotencyKey;

  source: string;
  payload: TPayload;
  metadata?: JsonObject;
}

export interface DomainEvent<TPayload extends JsonValue = JsonValue>
  extends EventEnvelope<TPayload> {
  aggregateId: EntityId;
  aggregateType: string;
  aggregateVersion: number;
}

export interface WebhookMetadata {
  eventId: EntityId;
  eventType: string;
  occurredAt: ISODateTime;
  deliveryId: EntityId;
  attempt: number;
}

export interface FileReference {
  id: EntityId;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
  checksum?: string;
  uploadedAt: ISODateTime;
  uploadedBy?: EntityId;
}

export interface ExternalReference {
  provider: string;
  externalId: string;
  externalUrl?: URLString;
  synchronizedAt?: ISODateTime;
}

export interface ConfidenceScore {
  value: number;
  scale: "0_to_1" | "0_to_100";
  calibrated?: boolean;
}

export interface Provenance {
  source:
    | "manual"
    | "sensor"
    | "telematics"
    | "external_api"
    | "machine_learning"
    | "system"
    | "import";

  sourceReference?: string;
  collectedAt?: ISODateTime;
  processedAt?: ISODateTime;

  quality?: DataQuality;
  confidence?: ConfidenceScore;

  modelName?: string;
  modelVersion?: string;
  metadata?: JsonObject;
}

export interface GeospatialMetadata {
  coordinateSystem: "EPSG:4326" | "EPSG:3857" | string;
  source?: string;
  accuracyMeters?: number;
  capturedAt?: ISODateTime;
}

export interface LocalizationSettings {
  locale: LocaleCode;
  timezone: TimeZone;
  currency: CurrencyCode;
  countryCode: CountryCode;
  measurementSystem: "metric" | "imperial";
  dateFormat?: string;
  timeFormat?: "12h" | "24h";
}

export interface FeatureFlag {
  key: string;
  enabled: boolean;
  description?: string;
  tenantId?: TenantId;
  environment?: Environment;
  rolloutPercentage?: number;
  expiresAt?: ISODateTime;
}

export interface RateLimitMetadata {
  limit: number;
  remaining: number;
  resetAt: ISODateTime;
  retryAfterSeconds?: number;
}

export interface IdempotencyMetadata {
  key: IdempotencyKey;
  status: "processing" | "completed" | "failed";
  createdAt: ISODateTime;
  expiresAt: ISODateTime;
  responseReference?: EntityId;
}

export interface ApprovalMetadata {
  required: boolean;
  status: "not_required" | "pending" | "approved" | "rejected" | "expired";
  requestedBy?: EntityId;
  requestedAt?: ISODateTime;
  decidedBy?: EntityId;
  decidedAt?: ISODateTime;
  reason?: string;
}

export interface HumanReviewMetadata {
  required: boolean;
  status: "pending" | "in_review" | "approved" | "rejected" | "deferred";
  assignedTo?: EntityId;
  reviewedBy?: EntityId;
  reviewedAt?: ISODateTime;
  comments?: string;
}

export interface LifecycleMetadata {
  status: RecordStatus;
  activatedAt?: ISODateTime;
  deactivatedAt?: ISODateTime;
  archivedAt?: ISODateTime;
}

export interface RetentionMetadata {
  retentionPolicyId?: EntityId;
  retainUntil?: ISODateTime;
  legalHold: boolean;
  legalHoldReference?: string;
}
