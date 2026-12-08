import type {
  Address,
  AuditMetadata,
  CurrencyCode,
  EntityId,
  ExternalReference,
  GeoPoint,
  ISODate,
  ISODateTime,
  JsonObject,
  Money,
  TenantId,
} from "./common";

export type VehicleType =
  | "car"
  | "van"
  | "pickup"
  | "light_truck"
  | "medium_truck"
  | "heavy_truck"
  | "tractor_unit"
  | "trailer"
  | "bus"
  | "minibus"
  | "motorcycle"
  | "scooter"
  | "special_purpose"
  | "construction_equipment"
  | "agricultural_equipment"
  | "other";

export type VehicleCategory =
  | "passenger"
  | "commercial"
  | "heavy_commercial"
  | "public_transport"
  | "two_wheeler"
  | "special_equipment"
  | "other";

export type VehicleStatus =
  | "active"
  | "available"
  | "assigned"
  | "in_transit"
  | "maintenance"
  | "inspection"
  | "out_of_service"
  | "reserved"
  | "retired"
  | "sold"
  | "stolen"
  | "decommissioned";

export type VehicleOwnershipType =
  | "owned"
  | "leased"
  | "rented"
  | "financed"
  | "contracted";

export type FuelType =
  | "petrol"
  | "diesel"
  | "electric"
  | "hybrid"
  | "plug_in_hybrid"
  | "hydrogen"
  | "lpg"
  | "cng"
  | "biofuel"
  | "other";

export type TransmissionType =
  | "manual"
  | "automatic"
  | "semi_automatic"
  | "cvt"
  | "direct_drive"
  | "other";

export type DriveType =
  | "fwd"
  | "rwd"
  | "awd"
  | "four_wheel_drive"
  | "other";

export type VehicleAssignmentStatus =
  | "scheduled"
  | "active"
  | "completed"
  | "cancelled"
  | "revoked";

export type VehicleDocumentType =
  | "registration"
  | "logbook"
  | "insurance"
  | "roadworthiness"
  | "inspection_certificate"
  | "operating_license"
  | "emissions_certificate"
  | "lease_agreement"
  | "purchase_invoice"
  | "customs_document"
  | "permit"
  | "other";

export type VehicleInspectionType =
  | "pre_trip"
  | "post_trip"
  | "routine"
  | "annual"
  | "regulatory"
  | "damage"
  | "safety"
  | "emissions"
  | "other";

export type VehicleInspectionStatus =
  | "scheduled"
  | "in_progress"
  | "passed"
  | "passed_with_advisories"
  | "failed"
  | "cancelled";

export type VehicleCondition =
  | "excellent"
  | "good"
  | "fair"
  | "poor"
  | "unsafe"
  | "unknown";

export type OdometerSource =
  | "telematics"
  | "vehicle_bus"
  | "manual"
  | "inspection"
  | "external_import";

export interface VehicleIdentification {
  vin?: string;
  registrationNumber: string;
  registrationCountry: string;
  registrationRegion?: string;
  fleetNumber?: string;
  chassisNumber?: string;
  engineNumber?: string;
  manufacturerSerialNumber?: string;
}

export interface VehicleSpecifications {
  manufacturer: string;
  model: string;
  modelYear: number;
  trim?: string;
  bodyType?: string;

  vehicleType: VehicleType;
  category: VehicleCategory;

  fuelType: FuelType;
  transmission?: TransmissionType;
  driveType?: DriveType;

  engineDisplacementCc?: number;
  enginePowerKw?: number;
  engineTorqueNm?: number;

  grossVehicleMassKg?: number;
  curbWeightKg?: number;
  payloadCapacityKg?: number;
  towingCapacityKg?: number;

  seatingCapacity?: number;
  doorCount?: number;
  axleCount?: number;
  wheelCount?: number;

  cargoVolumeCubicMeters?: number;
  cargoLengthMeters?: number;
  cargoWidthMeters?: number;
  cargoHeightMeters?: number;

  dimensions?: {
    lengthMm?: number;
    widthMm?: number;
    heightMm?: number;
    wheelbaseMm?: number;
    groundClearanceMm?: number;
  };

  emissionsStandard?: string;
  co2EmissionsGramsPerKm?: number;
  energyConsumption?: {
    value: number;
    unit: string;
  };

  batteryCapacityKwh?: number;
  electricRangeKm?: number;
  chargingConnectorTypes?: string[];

  color?: string;
  features?: string[];
  metadata?: JsonObject;
}

export interface VehicleOwnership {
  type: VehicleOwnershipType;
  ownerName?: string;
  lessorName?: string;
  contractReference?: string;

  acquisitionDate?: ISODate;
  acquisitionCost?: Money;
  currentBookValue?: Money;
  residualValue?: Money;

  leaseStartDate?: ISODate;
  leaseEndDate?: ISODate;
  monthlyLeaseCost?: Money;

  financeProvider?: string;
  financeReference?: string;
  financeEndDate?: ISODate;
}

export interface VehicleLocation {
  position: GeoPoint;
  headingDegrees?: number;
  speedKph?: number;

  recordedAt: ISODateTime;
  source: "gps" | "telematics" | "manual" | "external";

  isMoving?: boolean;
  geofenceIds?: EntityId[];
}

export interface Vehicle {
  id: EntityId;
  tenantId: TenantId;

  identification: VehicleIdentification;
  specifications: VehicleSpecifications;
  ownership: VehicleOwnership;

  status: VehicleStatus;
  condition: VehicleCondition;

  currentLocation?: VehicleLocation;
  currentDriverId?: EntityId;
  currentTripId?: EntityId;
  currentDepotId?: EntityId;

  odometer?: OdometerReading;
  engineHours?: number;

  acquisitionDate?: ISODate;
  inServiceDate?: ISODate;
  retirementDate?: ISODate;

  purchaseCost?: Money;
  operatingCostToDate?: Money;

  insuranceExpiryDate?: ISODate;
  registrationExpiryDate?: ISODate;
  inspectionDueDate?: ISODate;
  nextServiceDueDate?: ISODate;

  tags: string[];
  notes?: string;

  externalReferences?: ExternalReference[];
  metadata?: JsonObject;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  createdBy?: EntityId;
  updatedBy?: EntityId;
}

export interface CreateVehicleInput {
  identification: VehicleIdentification;
  specifications: VehicleSpecifications;
  ownership: VehicleOwnership;

  initialStatus?: VehicleStatus;
  condition?: VehicleCondition;

  depotId?: EntityId;
  acquisitionDate?: ISODate;
  inServiceDate?: ISODate;

  purchaseCost?: Money;
  tags?: string[];
  notes?: string;
  metadata?: JsonObject;
}

export interface UpdateVehicleInput {
  identification?: Partial<VehicleIdentification>;
  specifications?: Partial<VehicleSpecifications>;
  ownership?: Partial<VehicleOwnership>;

  condition?: VehicleCondition;
  depotId?: EntityId;
  tags?: string[];
  notes?: string;
  metadata?: JsonObject;
}

export interface VehicleStatusChange {
  vehicleId: EntityId;
  previousStatus: VehicleStatus;
  newStatus: VehicleStatus;

  changedAt: ISODateTime;
  changedBy?: EntityId;
  reason: string;

  relatedEntityId?: EntityId;
  relatedEntityType?: string;
}

export interface VehicleAssignment {
  id: EntityId;
  tenantId: TenantId;

  vehicleId: EntityId;
  driverId: EntityId;

  startAt: ISODateTime;
  endAt?: ISODateTime;

  status: VehicleAssignmentStatus;

  assignedBy: EntityId;
  assignedAt: ISODateTime;

  releasedBy?: EntityId;
  releasedAt?: ISODateTime;

  startingOdometer?: number;
  endingOdometer?: number;

  purpose?: string;
  notes?: string;
}

export interface CreateVehicleAssignmentInput {
  vehicleId: EntityId;
  driverId: EntityId;
  startAt: ISODateTime;
  endAt?: ISODateTime;
  purpose?: string;
  notes?: string;
}

export interface VehicleDocument {
  id: EntityId;
  tenantId: TenantId;
  vehicleId: EntityId;

  type: VehicleDocumentType;
  title: string;
  documentNumber?: string;

  issuer?: string;
  issuedAt?: ISODate;
  expiresAt?: ISODate;

  fileReferenceId?: EntityId;
  externalReference?: string;

  status: "valid" | "expiring" | "expired" | "revoked" | "pending";

  uploadedAt: ISODateTime;
  uploadedBy: EntityId;

  verifiedAt?: ISODateTime;
  verifiedBy?: EntityId;

  notes?: string;
  metadata?: JsonObject;
}

export interface VehicleInspectionItem {
  id: EntityId;
  category: string;
  description: string;

  result: "pass" | "fail" | "advisory" | "not_applicable";
  severity?: "low" | "medium" | "high" | "critical";

  notes?: string;
  evidenceReferenceIds?: EntityId[];
}

export interface VehicleInspection {
  id: EntityId;
  tenantId: TenantId;
  vehicleId: EntityId;

  type: VehicleInspectionType;
  status: VehicleInspectionStatus;

  scheduledAt?: ISODateTime;
  startedAt?: ISODateTime;
  completedAt?: ISODateTime;

  inspectorId?: EntityId;
  inspectorName?: string;

  odometerKm?: number;
  condition: VehicleCondition;

  items: VehicleInspectionItem[];

  findings?: string;
  correctiveActionRequired: boolean;
  correctiveActionIds?: EntityId[];

  certificateNumber?: string;
  nextInspectionDueDate?: ISODate;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface OdometerReading {
  id?: EntityId;
  vehicleId: EntityId;

  value: number;
  unit: "km" | "mi";

  recordedAt: ISODateTime;
  source: OdometerSource;

  driverId?: EntityId;
  tripId?: EntityId;
  deviceId?: EntityId;

  confidence?: number;
  isEstimated: boolean;
  anomalyDetected?: boolean;

  notes?: string;
}

export interface VehicleUtilization {
  vehicleId: EntityId;
  periodStart: ISODateTime;
  periodEnd: ISODateTime;

  availableHours: number;
  activeHours: number;
  idleHours: number;
  maintenanceHours: number;
  outOfServiceHours: number;

  utilizationPercentage: number;
  distanceKm: number;
  tripCount: number;

  dataCompleteness: number;
  calculatedAt: ISODateTime;
}

export interface VehicleOperatingCost {
  vehicleId: EntityId;
  periodStart: ISODateTime;
  periodEnd: ISODateTime;

  currency: CurrencyCode;

  fuelCost: number;
  energyCost: number;
  maintenanceCost: number;
  insuranceCost: number;
  leaseCost: number;
  tollCost: number;
  laborCost: number;
  otherCost: number;

  totalCost: number;
  distanceKm?: number;
  costPerKm?: number;

  calculatedAt: ISODateTime;
}

export interface Fleet {
  id: EntityId;
  tenantId: TenantId;

  name: string;
  code: string;
  description?: string;

  vehicleIds: EntityId[];
  managerIds: EntityId[];

  depotIds: EntityId[];
  region?: string;

  status: "active" | "inactive" | "archived";

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  createdBy?: EntityId;
  updatedBy?: EntityId;

  metadata?: JsonObject;
}

export interface CreateFleetInput {
  name: string;
  code: string;
  description?: string;
  managerIds?: EntityId[];
  depotIds?: EntityId[];
  region?: string;
  metadata?: JsonObject;
}

export interface UpdateFleetInput {
  name?: string;
  description?: string;
  managerIds?: EntityId[];
  depotIds?: EntityId[];
  region?: string;
  status?: Fleet["status"];
  metadata?: JsonObject;
}

export interface FleetDepot {
  id: EntityId;
  tenantId: TenantId;

  name: string;
  code: string;
  address: Address;
  location: GeoPoint;

  contact?: {
    name?: string;
    phone?: string;
    email?: string;
  };

  operatingHours?: Array<{
    dayOfWeek: number;
    opensAt: string;
    closesAt: string;
    closed: boolean;
  }>;

  capacity?: {
    vehicleSpaces?: number;
    chargingPorts?: number;
    maintenanceBays?: number;
    fuelStorageLiters?: number;
  };

  managerIds: EntityId[];
  status: "active" | "inactive" | "maintenance";

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface FleetSummary {
  tenantId: TenantId;
  fleetId?: EntityId;

  totalVehicles: number;
  activeVehicles: number;
  availableVehicles: number;
  assignedVehicles: number;
  inTransitVehicles: number;
  maintenanceVehicles: number;
  outOfServiceVehicles: number;
  retiredVehicles: number;

  utilizationPercentage: number;
  totalDistanceKm: number;
  totalOperatingCost?: Money;

  vehiclesWithExpiringDocuments: number;
  vehiclesOverdueForInspection: number;
  vehiclesOverdueForMaintenance: number;

  periodStart: ISODateTime;
  periodEnd: ISODateTime;
  calculatedAt: ISODateTime;
}

export interface VehicleLifecycleEvent extends AuditMetadata {
  id: EntityId;
  tenantId: TenantId;
  vehicleId: EntityId;

  eventType:
    | "created"
    | "registered"
    | "acquired"
    | "activated"
    | "assigned"
    | "unassigned"
    | "status_changed"
    | "inspection_completed"
    | "maintenance_started"
    | "maintenance_completed"
    | "ownership_changed"
    | "transferred"
    | "sold"
    | "retired"
    | "decommissioned";

  description: string;
  effectiveAt: ISODateTime;

  previousValue?: JsonObject;
  newValue?: JsonObject;

  relatedEntityId?: EntityId;
  relatedEntityType?: string;
  metadata?: JsonObject;
}

export interface VehicleSearchFilters {
  statuses?: VehicleStatus[];
  vehicleTypes?: VehicleType[];
  categories?: VehicleCategory[];
  fuelTypes?: FuelType[];

  manufacturer?: string;
  model?: string;
  modelYearFrom?: number;
  modelYearTo?: number;

  depotIds?: EntityId[];
  fleetIds?: EntityId[];
  driverIds?: EntityId[];

  ownershipTypes?: VehicleOwnershipType[];

  registrationCountry?: string;
  registrationNumber?: string;

  inspectionDueBefore?: ISODate;
  insuranceExpiryBefore?: ISODate;
  maintenanceDueBefore?: ISODate;

  tags?: string[];
  search?: string;
}

export interface VehicleSearchResult {
  items: Vehicle[];
  total: number;
  nextCursor?: string;
  previousCursor?: string;
}
