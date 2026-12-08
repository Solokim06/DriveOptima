import type {
  CurrencyCode,
  EntityId,
  ISODateTime,
  JsonObject,
  LocaleCode,
  TenantId,
  TimeZone,
} from "./common";

export type SettingsScope =
  | "platform"
  | "tenant"
  | "user"
  | "fleet"
  | "vehicle"
  | "integration";

export type SettingsCategory =
  | "general"
  | "localization"
  | "appearance"
  | "fleet"
  | "operations"
  | "routing"
  | "telematics"
  | "notifications"
  | "security"
  | "privacy"
  | "compliance"
  | "integrations"
  | "billing"
  | "analytics"
  | "ai"
  | "mobile"
  | "accessibility"
  | "advanced";

export type ThemeMode = "light" | "dark" | "system";

export type MeasurementSystem = "metric" | "imperial";

export type DateFormat =
  | "YYYY-MM-DD"
  | "DD/MM/YYYY"
  | "MM/DD/YYYY"
  | "DD-MM-YYYY"
  | "custom";

export type TimeFormat = "12h" | "24h";

export interface GeneralSettings {
  organizationName?: string;
  organizationLogoUrl?: string;
  organizationWebsite?: string;
  supportEmail?: string;

  defaultLanguage: LocaleCode;
  defaultTimezone: TimeZone;
  defaultCurrency: CurrencyCode;

  measurementSystem: MeasurementSystem;
  dateFormat: DateFormat;
  timeFormat: TimeFormat;

  weekStartsOn: 0 | 1 | 6;
}

export interface AppearanceSettings {
  theme: ThemeMode;

  accentColor?: string;
  density: "comfortable" | "compact" | "spacious";

  sidebarCollapsed: boolean;
  animationsEnabled: boolean;

  mapStyle:
    | "streets"
    | "light"
    | "dark"
    | "satellite"
    | "terrain";

  dashboardLayout: "grid" | "list";
  highContrast: boolean;
  reducedMotion: boolean;
}

export interface LocalizationSettings {
  locale: LocaleCode;
  timezone: TimeZone;
  currency: CurrencyCode;

  measurementSystem: MeasurementSystem;
  dateFormat: DateFormat;
  timeFormat: TimeFormat;

  numberFormat?: string;
  firstDayOfWeek: 0 | 1 | 6;
}

export interface FleetSettings {
  defaultVehicleStatus: string;

  requireVehicleAssignment: boolean;
  requireDriverAssignment: boolean;

  allowMultipleDriversPerVehicle: boolean;
  allowMultipleVehiclesPerDriver: boolean;

  enforceVehicleCapacity: boolean;
  enforceVehicleAvailability: boolean;

  vehicleIdentifierField:
    | "registrationNumber"
    | "fleetNumber"
    | "vin";

  defaultOdometerUnit: "km" | "mi";

  documentExpiryWarningDays: number;
  inspectionWarningDays: number;
  maintenanceWarningDays: number;

  allowUnregisteredVehicles: boolean;
}

export interface OperationsSettings {
  defaultPlanningHorizonDays: number;

  requireDispatchApproval: boolean;
  requireRouteApproval: boolean;

  allowEmergencyDispatch: boolean;
  requireTripClosure: boolean;

  defaultBreakDurationMinutes: number;
  defaultShiftDurationHours: number;

  maximumDriverWorkingHoursPerDay?: number;
  maximumDriverWorkingHoursPerWeek?: number;

  enforceDriverHours: boolean;
  enforceRestPeriods: boolean;

  operatingDays: number[];
}

export interface RoutingSettings {
  defaultOptimizationObjective:
    | "minimize_distance"
    | "minimize_duration"
    | "minimize_cost"
    | "minimize_emissions"
    | "maximize_utilization"
    | "multi_objective";

  defaultRoutingProfile: string;

  avoidTolls: boolean;
  avoidHighways: boolean;
  avoidUnpavedRoads: boolean;

  trafficAwareRouting: boolean;
  weatherAwareRouting: boolean;

  allowPartialSolutions: boolean;
  allowUnassignedStops: boolean;

  maximumOptimizationTimeSeconds: number;
  defaultStopServiceDurationSeconds: number;

  routeDeviationThresholdMeters: number;
  routeDeviationThresholdSeconds: number;
}

export interface TelematicsSettings {
  telemetryRetentionDays: number;

  expectedGpsReportingIntervalSeconds: number;
  deviceOfflineThresholdSeconds: number;

  requireDeviceAuthentication: boolean;
  requireMessageSigning: boolean;

  acceptOutOfOrderMeasurements: boolean;
  deduplicateTelemetry: boolean;

  maximumClockDriftSeconds: number;
  supportedProtocols: string[];
}

export interface SecuritySettings {
  enforceMfa: boolean;
  allowPasswordAuthentication: boolean;
  allowSocialLogin: boolean;
  allowSso: boolean;

  minimumPasswordLength: number;
  requirePasswordUppercase: boolean;
  requirePasswordLowercase: boolean;
  requirePasswordNumber: boolean;
  requirePasswordSymbol: boolean;

  passwordExpirationDays?: number;
  passwordHistoryCount: number;

  sessionTimeoutMinutes: number;
  maximumConcurrentSessions?: number;

  maximumLoginAttempts: number;
  accountLockoutDurationMinutes: number;

  allowApiTokens: boolean;
  apiTokenMaximumLifetimeDays?: number;

  allowedIpRanges?: string[];
  allowedAuthenticationMethods?: string[];

  updatedAt: ISODateTime;
  updatedBy?: EntityId;
}

export interface PrivacySettings {
  biometricProcessingEnabled: boolean;
  requireExplicitBiometricConsent: boolean;

  allowAnalyticsTracking: boolean;
  allowUsageTelemetry: boolean;

  allowDataExport: boolean;
  allowAutomatedDataDeletion: boolean;

  defaultDataRetentionDays: number;
  anonymizeAnalyticsData: boolean;

  allowCrossBorderProcessing: boolean;
  permittedProcessingRegions?: string[];
}

export interface AccessibilitySettings {
  screenReaderOptimized: boolean;
  keyboardNavigationEnabled: boolean;

  highContrast: boolean;
  reducedMotion: boolean;

  fontScale: number;
  colorBlindFriendlyPalette: boolean;

  captionsEnabled: boolean;
}

export interface MobileSettings {
  offlineModeEnabled: boolean;
  backgroundLocationEnabled: boolean;

  locationUpdateIntervalSeconds: number;
  maximumOfflineStorageMb: number;

  syncOnWifiOnly: boolean;
  syncOnMobileData: boolean;

  requireDeviceBiometrics: boolean;
  allowLocalNotifications: boolean;
}

export interface AnalyticsSettings {
  defaultReportingPeriod:
    | "today"
    | "last_7_days"
    | "last_30_days"
    | "last_90_days"
    | "custom";

  defaultDashboardId?: EntityId;

  showEstimatedMetrics: boolean;
  showIncompleteData: boolean;

  anonymizeDriverAnalytics: boolean;

  refreshIntervalSeconds: number;
  defaultExportFormat: "csv" | "xlsx" | "pdf" | "json";
}

export interface AiSettings {
  enabled: boolean;

  allowedCapabilities: string[];

  requireHumanApprovalForActions: boolean;
  allowAutonomousRecommendations: boolean;
  allowAutonomousExecution: boolean;

  requireCitations: boolean;
  maximumContextItems: number;

  dataSharingAllowed: boolean;
  externalModelProvidersAllowed: boolean;

  modelSelectionPolicy:
    | "platform_managed"
    | "tenant_managed"
    | "restricted";

  updatedAt: ISODateTime;
  updatedBy?: EntityId;
}

export interface TenantSettings {
  id: EntityId;
  tenantId: TenantId;

  general: GeneralSettings;
  appearance?: AppearanceSettings;
  localization: LocalizationSettings;

  fleet: FleetSettings;
  operations: OperationsSettings;
  routing: RoutingSettings;
  telematics: TelematicsSettings;

  security: SecuritySettings;
  privacy: PrivacySettings;

  accessibility?: AccessibilitySettings;
  mobile?: MobileSettings;
  analytics?: AnalyticsSettings;
  ai?: AiSettings;

  custom?: JsonObject;

  version: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  updatedBy?: EntityId;
}

export interface UserSettings {
  id: EntityId;
  tenantId?: TenantId;
  userId: EntityId;

  appearance?: AppearanceSettings;
  localization?: Partial<LocalizationSettings>;
  accessibility?: Partial<AccessibilitySettings>;
  mobile?: Partial<MobileSettings>;
  analytics?: Partial<AnalyticsSettings>;

  dashboardPreferences?: DashboardPreferences;
  mapPreferences?: MapPreferences;
  tablePreferences?: TablePreferences;

  custom?: JsonObject;

  version: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface DashboardPreferences {
  defaultDashboardId?: EntityId;
  pinnedWidgetIds: EntityId[];
  hiddenWidgetIds: EntityId[];

  refreshIntervalSeconds: number;
  layout: "grid" | "list";

  widgetSizes?: Record<string, "small" | "medium" | "large" | "wide">;
}

export interface MapPreferences {
  defaultZoom: number;
  defaultCenter?: {
    latitude: number;
    longitude: number;
  };

  mapStyle: AppearanceSettings["mapStyle"];

  showTraffic: boolean;
  showGeofences: boolean;
  showVehicleLabels: boolean;
  showStopLabels: boolean;

  clusterMarkers: boolean;
  followSelectedVehicle: boolean;
}

export interface TablePreferences {
  pageSize: number;
  pageSizeOptions: number[];

  density: "comfortable" | "compact" | "spacious";

  visibleColumns: string[];
  columnOrder: string[];

  sortField?: string;
  sortDirection?: "asc" | "desc";
}

export interface UpdateSettingsInput<T> {
  values: Partial<T>;
  expectedVersion?: number;
  reason?: string;
}

export interface SettingsRecord {
  id: EntityId;
  tenantId?: TenantId;
  userId?: EntityId;

  scope: SettingsScope;
  category: SettingsCategory;

  key: string;
  value: JsonObject;

  encrypted: boolean;
  version: number;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  updatedBy?: EntityId;
}

export interface FeatureFlagSetting {
  id: EntityId;
  tenantId?: TenantId;

  key: string;
  description?: string;

  enabled: boolean;
  rolloutPercentage: number;

  enabledForUserIds?: EntityId[];
  disabledForUserIds?: EntityId[];

  environments: Array<
    "development" | "test" | "staging" | "production"
  >;

  startsAt?: ISODateTime;
  expiresAt?: ISODateTime;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  updatedBy?: EntityId;
}

export interface IntegrationSettings {
  id: EntityId;
  tenantId: TenantId;

  provider: string;
  integrationType:
    | "telematics"
    | "mapping"
    | "payments"
    | "accounting"
    | "identity"
    | "messaging"
    | "storage"
    | "analytics"
    | "other";

  enabled: boolean;

  configurationReference?: string;
  credentialReference?: string;

  synchronizationEnabled: boolean;
  synchronizationIntervalSeconds?: number;

  lastSynchronizedAt?: ISODateTime;
  lastSynchronizationStatus?: "success" | "failed" | "partial";

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface SettingsAuditEvent {
  id: EntityId;
  tenantId?: TenantId;
  userId?: EntityId;

  scope: SettingsScope;
  category: SettingsCategory;

  action: "created" | "updated" | "deleted" | "reset";

  settingKey: string;

  previousValueHash?: string;
  newValueHash?: string;

  changedAt: ISODateTime;
  changedBy?: EntityId;

  reason?: string;
  correlationId?: string;
  metadata?: JsonObject;
}

export interface SettingsValidationResult {
  valid: boolean;

  errors: Array<{
    field: string;
    code: string;
    message: string;
  }>;

  warnings: Array<{
    field: string;
    code: string;
    message: string;
  }>;
}

export interface SettingsExport {
  tenantId?: TenantId;
  userId?: EntityId;

  exportedAt: ISODateTime;
  exportedBy: EntityId;

  categories: SettingsCategory[];
  settings: SettingsRecord[];

  formatVersion: number;
}

export interface SettingsResetInput {
  scope: SettingsScope;
  category?: SettingsCategory;

  tenantId?: TenantId;
  userId?: EntityId;

  confirmationRequired: boolean;
  reason: string;
}

export interface SettingsChangeRequest {
  id: EntityId;
  tenantId?: TenantId;

  requestedBy: EntityId;
  requestedAt: ISODateTime;

  scope: SettingsScope;
  category: SettingsCategory;

  proposedValues: JsonObject;
  expectedVersion?: number;

  status: "pending" | "approved" | "rejected" | "applied" | "cancelled";

  requiresApproval: boolean;
  approvedBy?: EntityId;
  approvedAt?: ISODateTime;

  rejectionReason?: string;
  appliedAt?: ISODateTime;
}
