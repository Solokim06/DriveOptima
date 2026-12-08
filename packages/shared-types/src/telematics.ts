import type {
  DataQuality,
  EntityId,
  GeoPoint,
  ISODateTime,
  JsonObject,
  TenantId,
} from "./common";

export type TelematicsDeviceStatus =
  | "registered"
  | "online"
  | "offline"
  | "degraded"
  | "maintenance"
  | "decommissioned";

export type TelematicsProtocol =
  | "mqtt"
  | "mqtts"
  | "http"
  | "https"
  | "websocket"
  | "websocket_secure"
  | "tcp"
  | "udp"
  | "can_bus"
  | "obd_ii"
  | "custom";

export type TelemetrySource =
  | "gps"
  | "telematics_device"
  | "vehicle_ecu"
  | "can_bus"
  | "obd_ii"
  | "mobile_app"
  | "edge_gateway"
  | "external_provider"
  | "manual";

export type TripStatus =
  | "planned"
  | "scheduled"
  | "in_progress"
  | "paused"
  | "completed"
  | "cancelled"
  | "interrupted";

export type IgnitionStatus =
  | "on"
  | "off"
  | "unknown";

export type GeofenceEventType =
  | "enter"
  | "exit"
  | "dwell"
  | "speed_violation"
  | "unauthorized_access";

export type ConnectivityStatus =
  | "connected"
  | "disconnected"
  | "intermittent"
  | "unknown";

export interface TelematicsDevice {
  id: EntityId;
  tenantId: TenantId;

  externalDeviceId: string;
  name: string;

  manufacturer?: string;
  model?: string;

  serialNumber?: string;
  imei?: string;
  iccid?: string;

  firmwareVersion?: string;
  hardwareVersion?: string;

  vehicleId?: EntityId;
  gatewayId?: EntityId;

  protocol: TelematicsProtocol;
  status: TelematicsDeviceStatus;

  registeredAt: ISODateTime;
  installedAt?: ISODateTime;
  lastSeenAt?: ISODateTime;

  connectivity?: DeviceConnectivity;

  capabilities: string[];
  metadata?: JsonObject;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface DeviceConnectivity {
  status: ConnectivityStatus;

  networkType?: "2g" | "3g" | "4g" | "5g" | "wifi" | "satellite" | "wired";
  signalStrengthDbm?: number;

  ipAddress?: string;
  carrier?: string;

  lastConnectedAt?: ISODateTime;
  lastDisconnectedAt?: ISODateTime;

  disconnectionCount24h?: number;
  averageLatencyMilliseconds?: number;
}

export interface VehiclePosition {
  id: EntityId;
  tenantId: TenantId;

  vehicleId: EntityId;
  deviceId?: EntityId;

  position: GeoPoint;

  altitudeMeters?: number;
  headingDegrees?: number;
  speedKph: number;

  accuracyMeters?: number;

  ignition: IgnitionStatus;
  odometerKm?: number;
  engineHours?: number;

  recordedAt: ISODateTime;
  receivedAt: ISODateTime;

  source: TelemetrySource;
  quality: DataQuality;

  sequenceNumber?: number;
  tripId?: EntityId;

  metadata?: JsonObject;
}

export interface VehiclePositionUpdate {
  vehicleId: EntityId;
  deviceId?: EntityId;

  position: GeoPoint;

  altitudeMeters?: number;
  headingDegrees?: number;
  speedKph: number;

  accuracyMeters?: number;

  ignition?: IgnitionStatus;
  odometerKm?: number;
  engineHours?: number;

  recordedAt: ISODateTime;
  sequenceNumber?: number;

  source: TelemetrySource;
  metadata?: JsonObject;
}

export interface VehicleTelemetrySnapshot {
  vehicleId: EntityId;
  tenantId: TenantId;

  position?: VehiclePosition;

  speedKph?: number;
  headingDegrees?: number;

  ignition: IgnitionStatus;
  engineRunning: boolean;

  odometerKm?: number;
  engineHours?: number;

  fuelLevelPercentage?: number;
  batteryVoltage?: number;

  coolantTemperatureCelsius?: number;
  engineRpm?: number;

  tirePressureKpa?: Record<string, number>;

  diagnosticTroubleCodes: string[];

  recordedAt: ISODateTime;
  receivedAt: ISODateTime;

  dataQuality: DataQuality;
  source: TelemetrySource;
}

export interface VehicleTelemetryEvent {
  id: EntityId;
  tenantId: TenantId;

  vehicleId: EntityId;
  deviceId?: EntityId;
  tripId?: EntityId;

  eventType:
    | "position_updated"
    | "ignition_on"
    | "ignition_off"
    | "speeding"
    | "harsh_acceleration"
    | "harsh_braking"
    | "harsh_cornering"
    | "idling"
    | "geofence_entered"
    | "geofence_exited"
    | "engine_fault"
    | "device_disconnected"
    | "device_reconnected"
    | "tampering_detected"
    | "custom";

  severity: "info" | "warning" | "major" | "critical";

  occurredAt: ISODateTime;
  receivedAt: ISODateTime;

  position?: GeoPoint;

  description?: string;
  measurementValue?: number;
  measurementUnit?: string;

  relatedEntityId?: EntityId;
  metadata?: JsonObject;
}

export interface VehicleTrip {
  id: EntityId;
  tenantId: TenantId;

  vehicleId: EntityId;
  driverId?: EntityId;

  routeId?: EntityId;
  routePlanId?: EntityId;
  shipmentIds?: EntityId[];

  status: TripStatus;

  plannedStartAt?: ISODateTime;
  plannedEndAt?: ISODateTime;

  actualStartAt?: ISODateTime;
  actualEndAt?: ISODateTime;

  startPosition?: GeoPoint;
  endPosition?: GeoPoint;

  startOdometerKm?: number;
  endOdometerKm?: number;

  distanceKm?: number;
  durationSeconds?: number;
  drivingDurationSeconds?: number;
  idleDurationSeconds?: number;

  averageSpeedKph?: number;
  maximumSpeedKph?: number;

  fuelConsumedLiters?: number;
  energyConsumedKwh?: number;

  estimatedEmissionsKgCo2e?: number;
  actualEmissionsKgCo2e?: number;

  stopCount: number;
  geofenceEventCount: number;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;

  metadata?: JsonObject;
}

export interface StartTripInput {
  vehicleId: EntityId;
  driverId?: EntityId;

  routeId?: EntityId;
  routePlanId?: EntityId;
  shipmentIds?: EntityId[];

  startPosition?: GeoPoint;
  startOdometerKm?: number;

  startedAt?: ISODateTime;
}

export interface EndTripInput {
  tripId: EntityId;

  endPosition?: GeoPoint;
  endOdometerKm?: number;

  endedAt?: ISODateTime;

  completionNotes?: string;
}

export interface TripTrackPoint {
  position: GeoPoint;

  altitudeMeters?: number;
  speedKph: number;
  headingDegrees?: number;

  recordedAt: ISODateTime;

  ignition?: IgnitionStatus;
  odometerKm?: number;

  quality: DataQuality;
}

export interface TripTrack {
  tripId: EntityId;
  vehicleId: EntityId;

  points: TripTrackPoint[];

  totalPoints: number;
  distanceKm: number;

  startedAt: ISODateTime;
  endedAt?: ISODateTime;

  dataQuality: DataQuality;
  generatedAt: ISODateTime;
}

export interface EngineDiagnostic {
  id: EntityId;
  tenantId: TenantId;

  vehicleId: EntityId;
  deviceId?: EntityId;

  troubleCode: string;
  codeSystem?: "SAE_J2012" | "ISO_14229" | "manufacturer_specific";

  description: string;

  category:
    | "powertrain"
    | "chassis"
    | "body"
    | "network"
    | "battery"
    | "emissions"
    | "other";

  severity: "info" | "warning" | "major" | "critical";

  status: "active" | "pending" | "confirmed" | "cleared";

  firstDetectedAt: ISODateTime;
  lastDetectedAt: ISODateTime;
  clearedAt?: ISODateTime;

  freezeFrame?: JsonObject;
  recommendedAction?: string;

  metadata?: JsonObject;
}

export interface OBDParameter {
  pid: string;
  name: string;

  value: number;
  unit: string;

  recordedAt: ISODateTime;

  minimumExpected?: number;
  maximumExpected?: number;

  quality: DataQuality;
}

export interface VehicleDiagnosticsSnapshot {
  vehicleId: EntityId;
  tenantId: TenantId;

  deviceId?: EntityId;

  recordedAt: ISODateTime;

  engineRpm?: number;
  vehicleSpeedKph?: number;

  coolantTemperatureCelsius?: number;
  intakeAirTemperatureCelsius?: number;

  throttlePositionPercentage?: number;
  engineLoadPercentage?: number;

  fuelLevelPercentage?: number;
  fuelPressureKpa?: number;

  batteryVoltage?: number;
  odometerKm?: number;

  diagnosticTroubleCodes: EngineDiagnostic[];

  parameters: OBDParameter[];

  dataQuality: DataQuality;
}

export interface Geofence {
  id: EntityId;
  tenantId: TenantId;

  name: string;
  description?: string;

  geometry: {
    type: "Polygon" | "MultiPolygon";
    coordinates: number[][][] | number[][][][];
  };

  category:
    | "depot"
    | "customer_site"
    | "restricted_area"
    | "service_area"
    | "charging_station"
    | "warehouse"
    | "custom";

  enabled: boolean;

  monitoredVehicleIds?: EntityId[];
  monitoredDriverIds?: EntityId[];

  alertOnEntry: boolean;
  alertOnExit: boolean;

  dwellThresholdSeconds?: number;
  speedLimitKph?: number;

  activeSchedule?: {
    timezone: string;
    daysOfWeek: number[];
    startTime: string;
    endTime: string;
  };

  createdAt: ISODateTime;
  updatedAt: ISODateTime;

  createdBy: EntityId;
  metadata?: JsonObject;
}

export interface GeofenceEvent {
  id: EntityId;
  tenantId: TenantId;

  geofenceId: EntityId;
  vehicleId: EntityId;

  driverId?: EntityId;
  tripId?: EntityId;

  eventType: GeofenceEventType;

  position: GeoPoint;
  occurredAt: ISODateTime;
  receivedAt: ISODateTime;

  speedKph?: number;
  dwellDurationSeconds?: number;

  source: TelemetrySource;
  quality: DataQuality;

  metadata?: JsonObject;
}

export interface GeofenceEvaluation {
  geofenceId: EntityId;
  vehicleId: EntityId;

  inside: boolean;
  distanceToBoundaryMeters?: number;

  evaluatedAt: ISODateTime;

  transition?: "entered" | "exited" | "unchanged";
  eventId?: EntityId;
}

export interface TelematicsAlert {
  id: EntityId;
  tenantId: TenantId;

  vehicleId: EntityId;
  deviceId?: EntityId;
  tripId?: EntityId;

  type:
    | "speeding"
    | "excessive_idling"
    | "harsh_driving"
    | "geofence_violation"
    | "device_offline"
    | "tampering"
    | "engine_fault"
    | "low_battery"
    | "unexpected_movement"
    | "data_quality"
    | "other";

  severity: "low" | "medium" | "high" | "critical";

  status: "open" | "acknowledged" | "resolved" | "dismissed";

  title: string;
  description: string;

  detectedAt: ISODateTime;
  acknowledgedAt?: ISODateTime;
  acknowledgedBy?: EntityId;

  resolvedAt?: ISODateTime;
  resolvedBy?: EntityId;

  position?: GeoPoint;

  observedValue?: number;
  expectedValue?: number;
  unit?: string;

  sourceEventId?: EntityId;
  metadata?: JsonObject;
}

export interface TelematicsIngestionBatch {
  id: EntityId;
  tenantId: TenantId;

  deviceId: EntityId;
  vehicleId?: EntityId;

  source: TelemetrySource;

  positions?: VehiclePositionUpdate[];
  events?: VehicleTelemetryEvent[];
  diagnostics?: VehicleDiagnosticsSnapshot[];

  generatedAt: ISODateTime;
  receivedAt?: ISODateTime;

  sequenceStart?: number;
  sequenceEnd?: number;

  checksum?: string;
  signature?: string;
}

export interface TelematicsIngestionResult {
  batchId: EntityId;

  acceptedCount: number;
  rejectedCount: number;
  duplicateCount: number;

  acceptedEventIds: EntityId[];

  rejected: Array<{
    recordIndex: number;
    code: string;
    message: string;
  }>;

  receivedAt: ISODateTime;
  processedAt?: ISODateTime;

  processingDurationMilliseconds?: number;
}

export interface TelematicsDeviceCommand {
  id: EntityId;
  tenantId: TenantId;

  deviceId: EntityId;
  vehicleId?: EntityId;

  command:
    | "request_position"
    | "request_diagnostics"
    | "set_reporting_interval"
    | "reboot"
    | "update_firmware"
    | "enable"
    | "disable"
    | "custom";

  parameters?: JsonObject;

  status:
    | "queued"
    | "sent"
    | "acknowledged"
    | "completed"
    | "failed"
    | "expired";

  requestedBy: EntityId;
  requestedAt: ISODateTime;

  sentAt?: ISODateTime;
  acknowledgedAt?: ISODateTime;
  completedAt?: ISODateTime;
  expiresAt?: ISODateTime;

  result?: JsonObject;
  failureCode?: string;
  failureMessage?: string;
}

export interface TelematicsDeviceHealth {
  deviceId: EntityId;
  tenantId: TenantId;

  status: "healthy" | "degraded" | "unhealthy" | "unknown";

  connectivity: DeviceConnectivity;

  lastPositionAt?: ISODateTime;
  lastTelemetryAt?: ISODateTime;

  uptimePercentage24h?: number;
  packetLossPercentage24h?: number;

  batteryLevelPercentage?: number;

  evaluatedAt: ISODateTime;

  issues: Array<{
    code: string;
    severity: "info" | "warning" | "critical";
    description: string;
  }>;
}

export interface TelematicsQuery {
  vehicleIds?: EntityId[];
  deviceIds?: EntityId[];

  from: ISODateTime;
  to: ISODateTime;

  sources?: TelemetrySource[];

  includePositions?: boolean;
  includeEvents?: boolean;
  includeDiagnostics?: boolean;

  minimumQuality?: DataQuality;

  cursor?: string;
  limit?: number;
}

export interface LiveFleetSnapshot {
  tenantId: TenantId;

  generatedAt: ISODateTime;

  totalVehicles: number;
  movingVehicles: number;
  idleVehicles: number;
  parkedVehicles: number;
  offlineVehicles: number;
  unknownStatusVehicles: number;

  vehicles: VehicleTelemetrySnapshot[];

  dataFreshnessSeconds: number;
  staleVehicleCount: number;
}

export interface TelematicsRetentionPolicy {
  id: EntityId;
  tenantId: TenantId;

  positionRetentionDays: number;
  eventRetentionDays: number;
  diagnosticRetentionDays: number;

  aggregateBeforeDeletion: boolean;
  aggregationIntervalSeconds?: number;

  enabled: boolean;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface TelematicsProvider {
  id: EntityId;
  tenantId?: TenantId;

  name: string;
  providerCode: string;

  supportedProtocols: TelematicsProtocol[];
  supportedDeviceModels?: string[];

  enabled: boolean;

  configurationReference?: string;
  credentialReference?: string;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
