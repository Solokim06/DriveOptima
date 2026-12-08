import type {
  AuditMetadata,
  DataQuality,
  EntityId,
  GeoPoint,
  ISODateTime,
  JsonObject,
  Measurement,
  TenantId,
} from "./common";

export type SensorType =
  | "gps"
  | "accelerometer"
  | "gyroscope"
  | "magnetometer"
  | "temperature"
  | "humidity"
  | "pressure"
  | "fuel_level"
  | "battery_voltage"
  | "current"
  | "engine_rpm"
  | "speed"
  | "odometer"
  | "engine_hours"
  | "tire_pressure"
  | "tire_temperature"
  | "brake_wear"
  | "door"
  | "proximity"
  | "load_weight"
  | "vibration"
  | "air_quality"
  | "camera"
  | "microphone"
  | "custom";

export type SensorStatus =
  | "registered"
  | "active"
  | "inactive"
  | "maintenance"
  | "faulty"
  | "offline"
  | "decommissioned";

export type SensorConnectionType =
  | "wired"
  | "bluetooth"
  | "wifi"
  | "cellular"
  | "can_bus"
  | "obd_ii"
  | "lorawan"
  | "zigbee"
  | "other";

export type SensorFaultType =
  | "no_signal"
  | "out_of_range"
  | "stuck_value"
  | "drift"
  | "high_noise"
  | "intermittent"
  | "calibration_expired"
  | "communication_error"
  | "hardware_failure"
  | "power_failure"
  | "tampering"
  | "unknown";

export type SensorFaultSeverity =
  | "info"
  | "warning"
  | "major"
  | "critical";

export type SensorMeasurementQuality =
  | "valid"
  | "estimated"
  | "suspect"
  | "invalid"
  | "missing";

export interface SensorSpecification {
  type: SensorType;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;

  measurementUnit?: string;
  minimumValue?: number;
  maximumValue?: number;
  resolution?: number;
  accuracy?: number;

  samplingFrequencyHz?: number;
  supportedConnectionTypes: SensorConnectionType[];

  operatingTemperature?: {
    minimumCelsius?: number;
    maximumCelsius?: number;
  };

  ipRating?: string;
  firmwareVersion?: string;

  capabilities?: string[];
  metadata?: JsonObject;
}

export interface Sensor {
  id: EntityId;
  tenantId: TenantId;

  deviceId: EntityId;
  vehicleId?: EntityId;

  name: string;
  description?: string;

  specification: SensorSpecification;
  status: SensorStatus;

  connectionType: SensorConnectionType;

  installedAt?: ISODateTime;
  lastSeenAt?: ISODateTime;
  lastMeasurementAt?: ISODateTime;

  location?: GeoPoint;
  mountingPosition?: string;

  calibration?: SensorCalibration;
  health?: SensorHealth;

  tags: string[];
  metadata?: JsonObject;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface SensorRegistrationInput {
  deviceId: EntityId;
  vehicleId?: EntityId;

  name: string;
  description?: string;

  specification: SensorSpecification;
  connectionType: SensorConnectionType;

  mountingPosition?: string;
  tags?: string[];
  metadata?: JsonObject;
}

export interface SensorDevice {
  id: EntityId;
  tenantId: TenantId;

  externalDeviceId: string;
  name: string;

  manufacturer?: string;
  model?: string;
  hardwareVersion?: string;
  firmwareVersion?: string;

  connectionType: SensorConnectionType;
  status: SensorStatus;

  vehicleId?: EntityId;
  gatewayId?: EntityId;

  sensorIds: EntityId[];

  registeredAt: ISODateTime;
  lastSeenAt?: ISODateTime;

  batteryLevelPercentage?: number;
  signalStrengthDbm?: number;

  networkAddress?: string;
  metadata?: JsonObject;
}

export interface SensorCalibration {
  id: EntityId;
  sensorId: EntityId;
  tenantId: TenantId;

  calibrationDate: ISODateTime;
  nextCalibrationDueAt?: ISODateTime;

  calibratedBy: string;
  calibrationMethod: string;

  referenceStandard?: string;
  referenceValue?: number;
  measuredValue?: number;

  offset?: number;
  scaleFactor?: number;

  uncertainty?: number;
  uncertaintyUnit?: string;

  result: "passed" | "failed" | "conditional";
  certificateReference?: string;

  notes?: string;
}

export interface CreateSensorCalibrationInput {
  sensorId: EntityId;

  calibrationDate: ISODateTime;
  nextCalibrationDueAt?: ISODateTime;

  calibratedBy: string;
  calibrationMethod: string;

  referenceStandard?: string;
  referenceValue?: number;
  measuredValue?: number;

  offset?: number;
  scaleFactor?: number;

  uncertainty?: number;
  uncertaintyUnit?: string;

  result: SensorCalibration["result"];
  certificateReference?: string;
  notes?: string;
}

export interface SensorMeasurement {
  id: EntityId;
  tenantId: TenantId;

  sensorId: EntityId;
  deviceId: EntityId;

  vehicleId?: EntityId;
  tripId?: EntityId;

  type: SensorType;

  value: number;
  unit: string;

  measuredAt: ISODateTime;
  receivedAt: ISODateTime;
  processedAt?: ISODateTime;

  location?: GeoPoint;

  quality: SensorMeasurementQuality;
  dataQuality: DataQuality;

  isCalibrated: boolean;
  calibrationId?: EntityId;

  sequenceNumber?: number;
  packetId?: string;

  provenance?: {
    source: "sensor" | "gateway" | "vehicle_bus" | "manual" | "external";
    gatewayId?: EntityId;
    firmwareVersion?: string;
  };

  metadata?: JsonObject;
}

export interface SensorMeasurementBatch {
  batchId: EntityId;
  tenantId: TenantId;

  deviceId: EntityId;
  measurements: SensorMeasurementInput[];

  generatedAt: ISODateTime;
  receivedAt?: ISODateTime;

  sequenceStart?: number;
  sequenceEnd?: number;

  checksum?: string;
  signature?: string;
}

export interface SensorMeasurementInput {
  sensorId: EntityId;

  value: number;
  unit: string;

  measuredAt: ISODateTime;
  sequenceNumber?: number;

  location?: GeoPoint;
  quality?: SensorMeasurementQuality;

  metadata?: JsonObject;
}

export interface SensorHealth {
  sensorId: EntityId;

  status: "healthy" | "degraded" | "unhealthy" | "unknown";

  lastSuccessfulReadingAt?: ISODateTime;
  lastFaultAt?: ISODateTime;

  availabilityPercentage?: number;
  expectedSamplingIntervalSeconds?: number;
  actualSamplingIntervalSeconds?: number;

  batteryLevelPercentage?: number;
  signalStrengthDbm?: number;

  faultCountLast24Hours: number;
  evaluatedAt: ISODateTime;

  indicators: SensorHealthIndicator[];
}

export interface SensorHealthIndicator {
  code: string;
  status: "normal" | "warning" | "critical";

  value?: number;
  threshold?: number;
  unit?: string;

  description?: string;
}

export interface SensorFault {
  id: EntityId;
  tenantId: TenantId;

  sensorId: EntityId;
  deviceId: EntityId;

  vehicleId?: EntityId;

  type: SensorFaultType;
  severity: SensorFaultSeverity;

  status: "open" | "acknowledged" | "investigating" | "resolved" | "false_positive";

  title: string;
  description: string;

  detectedAt: ISODateTime;
  acknowledgedAt?: ISODateTime;
  acknowledgedBy?: EntityId;

  resolvedAt?: ISODateTime;
  resolvedBy?: EntityId;
  resolution?: string;

  affectedMeasurementIds?: EntityId[];

  diagnosticData?: JsonObject;
  metadata?: JsonObject;
}

export interface SensorFaultDetectionResult {
  sensorId: EntityId;
  evaluatedAt: ISODateTime;

  faults: Array<{
    type: SensorFaultType;
    severity: SensorFaultSeverity;
    confidence: number;

    detectedValue?: number;
    expectedRange?: {
      minimum?: number;
      maximum?: number;
    };

    explanation: string;
  }>;

  modelName?: string;
  modelVersion?: string;
}

export interface SensorThreshold {
  id: EntityId;
  tenantId: TenantId;

  sensorId?: EntityId;
  vehicleId?: EntityId;

  type: SensorType;

  name: string;
  unit: string;

  warningMinimum?: number;
  warningMaximum?: number;

  criticalMinimum?: number;
  criticalMaximum?: number;

  evaluationWindowSeconds?: number;
  minimumSamples?: number;

  enabled: boolean;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  createdBy?: EntityId;
}

export interface SensorThresholdViolation {
  id: EntityId;
  tenantId: TenantId;

  sensorId: EntityId;
  thresholdId: EntityId;

  measurementId?: EntityId;

  severity: "warning" | "critical";

  observedValue: number;
  expectedMinimum?: number;
  expectedMaximum?: number;
  unit: string;

  detectedAt: ISODateTime;
  resolvedAt?: ISODateTime;

  acknowledgedBy?: EntityId;
  acknowledgedAt?: ISODateTime;
}

export interface SensorMaintenanceRecord {
  id: EntityId;
  tenantId: TenantId;

  sensorId: EntityId;
  deviceId: EntityId;

  maintenanceType:
    | "inspection"
    | "cleaning"
    | "calibration"
    | "repair"
    | "replacement"
    | "firmware_update";

  status: "scheduled" | "in_progress" | "completed" | "cancelled";

  scheduledAt?: ISODateTime;
  startedAt?: ISODateTime;
  completedAt?: ISODateTime;

  performedBy?: EntityId;
  technicianName?: string;

  workDescription: string;
  findings?: string;
  partsUsed?: string[];

  resultingSensorStatus?: SensorStatus;
  calibrationId?: EntityId;

  cost?: {
    amount: number;
    currency: string;
  };

  metadata?: JsonObject;
}

export interface SensorTelemetryQuery {
  sensorIds?: EntityId[];
  deviceIds?: EntityId[];
  vehicleIds?: EntityId[];

  types?: SensorType[];
  quality?: SensorMeasurementQuality[];

  from: ISODateTime;
  to: ISODateTime;

  aggregation?: "raw" | "min" | "max" | "avg" | "sum" | "count" | "latest";
  intervalSeconds?: number;

  cursor?: string;
  limit?: number;
}

export interface SensorTelemetrySeries {
  sensorId: EntityId;
  type: SensorType;
  unit: string;

  measurements: Array<{
    timestamp: ISODateTime;
    value: number;
    quality: SensorMeasurementQuality;
    sampleCount?: number;
  }>;

  dataQuality: DataQuality;
  generatedAt: ISODateTime;
}

export interface SensorFleetSummary {
  tenantId: TenantId;
  vehicleId?: EntityId;

  totalSensors: number;
  activeSensors: number;
  inactiveSensors: number;
  offlineSensors: number;
  faultySensors: number;

  healthySensors: number;
  degradedSensors: number;

  openFaults: number;
  criticalFaults: number;

  calibrationOverdue: number;

  availabilityPercentage: number;
  evaluatedAt: ISODateTime;
}

export interface SensorCommand {
  id: EntityId;
  tenantId: TenantId;

  deviceId: EntityId;
  sensorId?: EntityId;

  command:
    | "reboot"
    | "calibrate"
    | "change_sampling_rate"
    | "update_firmware"
    | "enable"
    | "disable"
    | "diagnostics"
    | "custom";

  parameters?: JsonObject;

  status: "queued" | "sent" | "acknowledged" | "completed" | "failed" | "expired";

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

export interface SensorCommandInput {
  deviceId: EntityId;
  sensorId?: EntityId;

  command: SensorCommand["command"];
  parameters?: JsonObject;

  expiresAt?: ISODateTime;
}

export interface SensorEvent extends AuditMetadata {
  id: EntityId;
  tenantId: TenantId;

  sensorId: EntityId;
  deviceId: EntityId;

  eventType:
    | "registered"
    | "activated"
    | "deactivated"
    | "measurement_received"
    | "fault_detected"
    | "fault_resolved"
    | "calibration_completed"
    | "maintenance_completed"
    | "connection_lost"
    | "connection_restored";

  occurredAt: ISODateTime;

  description?: string;
  relatedEntityId?: EntityId;
  metadata?: JsonObject;
}

export interface SensorIngestionResult {
  batchId: EntityId;

  acceptedCount: number;
  rejectedCount: number;
  duplicateCount: number;

  acceptedMeasurementIds: EntityId[];

  rejected: Array<{
    sensorId: EntityId;
    sequenceNumber?: number;
    code: string;
    message: string;
  }>;

  receivedAt: ISODateTime;
  processingDurationMilliseconds?: number;
}

export interface SensorGateway {
  id: EntityId;
  tenantId: TenantId;

  externalGatewayId: string;
  name: string;

  manufacturer?: string;
  model?: string;
  firmwareVersion?: string;

  connectionType: SensorConnectionType;
  status: "online" | "offline" | "degraded" | "maintenance";

  vehicleId?: EntityId;
  sensorIds: EntityId[];

  lastSeenAt?: ISODateTime;
  registeredAt: ISODateTime;

  location?: GeoPoint;

  supportedProtocols: string[];
  metadata?: JsonObject;
}
