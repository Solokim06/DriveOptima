import type {
  ConfidenceScore,
  EntityId,
  GeoPoint,
  ISODateTime,
  JsonObject,
  Money,
  TenantId,
  TimeRange,
} from "./common";

export type RouteStatus =
  | "draft"
  | "planned"
  | "optimized"
  | "approved"
  | "dispatched"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "failed";

export type StopType =
  | "depot"
  | "pickup"
  | "delivery"
  | "service"
  | "break"
  | "charging"
  | "fuel"
  | "inspection"
  | "waypoint"
  | "custom";

export type StopStatus =
  | "pending"
  | "approaching"
  | "arrived"
  | "in_progress"
  | "completed"
  | "skipped"
  | "failed"
  | "cancelled";

export type OptimizationObjective =
  | "minimize_distance"
  | "minimize_duration"
  | "minimize_cost"
  | "minimize_fuel"
  | "minimize_emissions"
  | "maximize_utilization"
  | "minimize_vehicles"
  | "balance_workload"
  | "maximize_service_level"
  | "multi_objective";

export type RoutingProfile =
  | "car"
  | "motorcycle"
  | "van"
  | "truck"
  | "heavy_truck"
  | "bus"
  | "bicycle"
  | "walking"
  | "electric_vehicle"
  | "custom";

export type SolverStatus =
  | "queued"
  | "preparing"
  | "solving"
  | "feasible"
  | "optimal"
  | "infeasible"
  | "timed_out"
  | "cancelled"
  | "failed";

export type ConstraintSeverity = "hard" | "soft";

export type ConstraintViolationType =
  | "capacity"
  | "time_window"
  | "vehicle_compatibility"
  | "driver_hours"
  | "maximum_distance"
  | "maximum_duration"
  | "break_requirement"
  | "depot_assignment"
  | "precedence"
  | "geofence"
  | "road_restriction"
  | "emissions"
  | "cost"
  | "other";

export interface RouteStopLocation {
  position: GeoPoint;
  address?: string;
  placeId?: string;
  locationReferenceId?: EntityId;
}

export interface RouteTimeWindow {
  earliestArrival: ISODateTime;
  latestArrival: ISODateTime;
  preferredArrival?: ISODateTime;
  serviceDurationSeconds: number;
}

export interface RouteLoad {
  weightKg?: number;
  volumeCubicMeters?: number;
  palletCount?: number;
  packageCount?: number;
  passengerCount?: number;
  compartments?: Record<string, number>;
  customDimensions?: Record<string, number>;
}

export interface RouteStop {
  id: EntityId;
  tenantId: TenantId;

  routeId?: EntityId;
  shipmentId?: EntityId;
  orderId?: EntityId;

  sequence: number;
  type: StopType;
  status: StopStatus;

  name: string;
  location: RouteStopLocation;

  timeWindows?: RouteTimeWindow[];
  plannedArrivalAt?: ISODateTime;
  plannedDepartureAt?: ISODateTime;
  actualArrivalAt?: ISODateTime;
  actualDepartureAt?: ISODateTime;

  serviceDurationSeconds: number;

  pickupLoad?: RouteLoad;
  deliveryLoad?: RouteLoad;

  requiredSkills?: string[];
  requiredEquipment?: string[];

  priority: number;
  mandatory: boolean;

  predecessorStopIds?: EntityId[];
  notes?: string;
  instructions?: string;

  metadata?: JsonObject;
}

export interface RouteVehicle {
  vehicleId: EntityId;
  driverId?: EntityId;
  depotId?: EntityId;

  routingProfile: RoutingProfile;

  capacity: RouteLoad;
  currentLoad?: RouteLoad;

  maximumDistanceKm?: number;
  maximumDurationSeconds?: number;

  shiftWindow?: TimeRange;

  requiredSkills?: string[];
  equipment?: string[];

  maximumStops?: number;
  maximumRoutesPerDay?: number;

  fuelType?: string;
  fuelConsumptionPerKm?: number;
  energyConsumptionKwhPerKm?: number;

  operatingCostPerKm?: Money;
  operatingCostPerHour?: Money;

  maximumEmissionsGramsPerKm?: number;

  availability: "available" | "assigned" | "unavailable";
}

export interface RouteDepot {
  id: EntityId;
  name: string;
  location: RouteStopLocation;

  openingWindows?: TimeRange[];

  vehicleIds?: EntityId[];
  maximumVehicleCapacity?: number;

  loadingDurationSeconds?: number;
  unloadingDurationSeconds?: number;

  metadata?: JsonObject;
}

export interface RouteConstraint {
  id: string;
  type: ConstraintViolationType;
  severity: ConstraintSeverity;

  enabled: boolean;
  description?: string;

  parameters: JsonObject;
  penaltyWeight?: number;
}

export interface RoutingObjectiveWeight {
  objective: OptimizationObjective;
  weight: number;
  direction: "minimize" | "maximize";
}

export interface RoutingOptimizationSettings {
  primaryObjective: OptimizationObjective;
  objectives?: RoutingObjectiveWeight[];

  maximumSolveTimeSeconds: number;
  optimalityGap?: number;

  allowPartialSolutions: boolean;
  allowUnassignedStops: boolean;
  balanceWorkload: boolean;

  preferExistingAssignments?: boolean;
  preserveLockedRoutes?: boolean;

  randomSeed?: number;
  solverName?: string;
  solverVersion?: string;

  constraints: RouteConstraint[];
}

export interface RoutePlan {
  id: EntityId;
  tenantId: TenantId;

  name: string;
  description?: string;

  status: RouteStatus;

  planningDate: string;
  timezone: string;

  depotIds: EntityId[];
  vehicleIds: EntityId[];
  driverIds: EntityId[];

  stops: RouteStop[];
  routes: OptimizedRoute[];

  optimizationSettings: RoutingOptimizationSettings;

  optimizationJobId?: EntityId;
  approvedBy?: EntityId;
  approvedAt?: ISODateTime;

  dispatchedAt?: ISODateTime;
  completedAt?: ISODateTime;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  createdBy: EntityId;

  version: number;
  metadata?: JsonObject;
}

export interface CreateRoutePlanInput {
  name: string;
  description?: string;

  planningDate: string;
  timezone: string;

  depotIds: EntityId[];
  vehicleIds: EntityId[];
  driverIds?: EntityId[];

  stopIds?: EntityId[];
  stops?: CreateRouteStopInput[];

  optimizationSettings: RoutingOptimizationSettings;
}

export interface CreateRouteStopInput {
  shipmentId?: EntityId;
  orderId?: EntityId;

  type: StopType;
  name: string;
  location: RouteStopLocation;

  timeWindows?: RouteTimeWindow[];
  serviceDurationSeconds: number;

  pickupLoad?: RouteLoad;
  deliveryLoad?: RouteLoad;

  requiredSkills?: string[];
  requiredEquipment?: string[];

  priority?: number;
  mandatory?: boolean;
  predecessorStopIds?: EntityId[];

  notes?: string;
  instructions?: string;
  metadata?: JsonObject;
}

export interface OptimizedRoute {
  id: EntityId;
  routePlanId: EntityId;

  vehicleId: EntityId;
  driverId?: EntityId;
  depotId?: EntityId;

  status: RouteStatus;

  stopIds: EntityId[];
  orderedStops: OptimizedRouteStop[];

  startLocation: RouteStopLocation;
  endLocation: RouteStopLocation;

  plannedStartAt: ISODateTime;
  plannedEndAt: ISODateTime;

  totalDistanceMeters: number;
  totalDurationSeconds: number;
  drivingDurationSeconds: number;
  serviceDurationSeconds: number;
  waitingDurationSeconds: number;

  totalLoad?: RouteLoad;

  estimatedFuelLiters?: number;
  estimatedEnergyKwh?: number;
  estimatedEmissionsKgCo2e?: number;

  estimatedOperatingCost?: Money;

  geometry?: RouteGeometry;

  optimizationScore?: number;
  confidence?: ConfidenceScore;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface OptimizedRouteStop {
  stopId: EntityId;
  sequence: number;

  arrivalAt: ISODateTime;
  departureAt: ISODateTime;

  travelDurationFromPreviousSeconds: number;
  travelDistanceFromPreviousMeters: number;

  waitingDurationSeconds: number;
  serviceDurationSeconds: number;

  loadAfterStop?: RouteLoad;

  withinTimeWindow: boolean;
  constraintViolations?: ConstraintViolation[];
}

export interface RouteGeometry {
  type: "LineString";
  coordinates: [number, number][];

  encodedPolyline?: string;
  distanceMeters: number;
  durationSeconds: number;

  provider?: string;
  profile?: RoutingProfile;
  calculatedAt: ISODateTime;
}

export interface RouteSegment {
  id: EntityId;

  routeId: EntityId;
  sequence: number;

  fromStopId: EntityId;
  toStopId: EntityId;

  distanceMeters: number;
  durationSeconds: number;

  geometry?: RouteGeometry;

  roadClass?: string;
  tollRoad: boolean;
  restrictedRoad: boolean;

  estimatedFuelLiters?: number;
  estimatedEmissionsKgCo2e?: number;

  trafficCondition?: "free_flow" | "moderate" | "heavy" | "unknown";
  trafficObservedAt?: ISODateTime;
}

export interface ConstraintViolation {
  id: EntityId;
  type: ConstraintViolationType;
  severity: ConstraintSeverity;

  description: string;

  routeId?: EntityId;
  vehicleId?: EntityId;
  stopId?: EntityId;

  expectedValue?: number;
  actualValue?: number;
  unit?: string;

  penalty?: number;
  detectedAt: ISODateTime;

  metadata?: JsonObject;
}

export interface UnassignedStop {
  stopId: EntityId;

  reason:
    | "no_compatible_vehicle"
    | "capacity_exceeded"
    | "time_window_infeasible"
    | "driver_unavailable"
    | "constraint_conflict"
    | "solver_limit"
    | "unknown";

  explanation: string;
  candidateVehicleIds?: EntityId[];
  violations?: ConstraintViolation[];
}

export interface OptimizationMetrics {
  objectiveValue?: number;
  bestBound?: number;
  optimalityGap?: number;

  totalDistanceMeters: number;
  totalDurationSeconds: number;
  totalOperatingCost?: Money;

  estimatedFuelLiters?: number;
  estimatedEnergyKwh?: number;
  estimatedEmissionsKgCo2e?: number;

  vehiclesUsed: number;
  vehiclesAvailable: number;

  assignedStops: number;
  unassignedStops: number;

  averageVehicleUtilizationPercentage?: number;
  workloadBalanceScore?: number;
}

export interface RouteOptimizationJob {
  id: EntityId;
  tenantId: TenantId;

  routePlanId: EntityId;
  status: SolverStatus;

  solverName: string;
  solverVersion?: string;

  submittedAt: ISODateTime;
  startedAt?: ISODateTime;
  completedAt?: ISODateTime;

  maximumSolveTimeSeconds: number;
  actualSolveTimeMilliseconds?: number;

  progressPercentage?: number;
  currentBestObjective?: number;
  bestBound?: number;

  errorCode?: string;
  errorMessage?: string;

  submittedBy: EntityId;
  correlationId?: string;

  metadata?: JsonObject;
}

export interface RouteOptimizationResult {
  jobId: EntityId;
  routePlanId: EntityId;

  status: SolverStatus;
  solutionFound: boolean;
  optimalityProven: boolean;

  routes: OptimizedRoute[];
  unassignedStops: UnassignedStop[];

  metrics: OptimizationMetrics;
  violations: ConstraintViolation[];

  solverStatistics?: {
    iterations?: number;
    searchNodes?: number;
    conflicts?: number;
    branches?: number;
    wallTimeMilliseconds?: number;
    memoryUsedBytes?: number;
  };

  completedAt: ISODateTime;
  warnings?: string[];
}

export interface RouteOptimizationRequest {
  routePlanId: EntityId;

  stops: RouteStop[];
  vehicles: RouteVehicle[];
  depots: RouteDepot[];

  settings: RoutingOptimizationSettings;

  trafficAware?: boolean;
  weatherAware?: boolean;
  liveTelematicsAware?: boolean;

  snapshotAt?: ISODateTime;
  idempotencyKey?: string;
}

export interface RouteExecutionUpdate {
  routeId: EntityId;
  stopId?: EntityId;

  status: RouteStatus | StopStatus;

  location?: GeoPoint;
  recordedAt: ISODateTime;

  odometerKm?: number;
  actualArrivalAt?: ISODateTime;
  actualDepartureAt?: ISODateTime;

  delaySeconds?: number;
  reason?: string;

  reportedBy?: EntityId;
  source: "driver_app" | "telematics" | "dispatcher" | "system";

  metadata?: JsonObject;
}

export interface RouteDeviation {
  id: EntityId;
  tenantId: TenantId;

  routeId: EntityId;
  vehicleId: EntityId;

  detectedAt: ISODateTime;

  type:
    | "off_route"
    | "missed_stop"
    | "unexpected_stop"
    | "excessive_delay"
    | "route_reversal"
    | "restricted_area"
    | "other";

  severity: "low" | "medium" | "high" | "critical";

  expectedLocation?: GeoPoint;
  actualLocation?: GeoPoint;

  deviationDistanceMeters?: number;
  deviationDurationSeconds?: number;

  resolvedAt?: ISODateTime;
  resolution?: string;

  metadata?: JsonObject;
}

export interface RouteReoptimizationRequest {
  routeId: EntityId;

  reason:
    | "traffic_change"
    | "vehicle_breakdown"
    | "driver_unavailable"
    | "new_stop"
    | "cancelled_stop"
    | "weather"
    | "customer_request"
    | "manual";

  affectedStopIds?: EntityId[];
  additionalStops?: CreateRouteStopInput[];

  currentLocation?: GeoPoint;
  currentLoad?: RouteLoad;

  preserveCompletedStops: boolean;
  preserveLockedAssignments: boolean;

  requestedAt: ISODateTime;
  requestedBy?: EntityId;
}

export interface RouteComparison {
  baselineRoutePlanId: EntityId;
  candidateRoutePlanId: EntityId;

  distanceDifferenceMeters: number;
  durationDifferenceSeconds: number;

  costDifference?: Money;
  emissionsDifferenceKgCo2e?: number;

  vehicleCountDifference: number;
  unassignedStopDifference: number;

  comparedAt: ISODateTime;
}

export interface RoutingProvider {
  id: EntityId;
  name: string;

  supportedProfiles: RoutingProfile[];
  supportedFeatures: Array<
    | "traffic"
    | "truck_restrictions"
    | "toll_avoidance"
    | "electric_vehicle"
    | "time_windows"
    | "matrix"
    | "geocoding"
  >;

  enabled: boolean;
  configurationReference?: string;

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface RoutePlanSummary {
  routePlanId: EntityId;
  tenantId: TenantId;

  status: RouteStatus;

  totalRoutes: number;
  totalStops: number;
  completedStops: number;
  pendingStops: number;
  unassignedStops: number;

  totalDistanceMeters: number;
  totalDurationSeconds: number;

  estimatedCost?: Money;
  estimatedEmissionsKgCo2e?: number;

  calculatedAt: ISODateTime;
}
