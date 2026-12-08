import type {
  EntityId,
  ISODateTime,
  JsonObject,
  TenantId,
} from "./common";

export type AnalyticsPeriod =
  | "realtime"
  | "hour"
  | "day"
  | "week"
  | "month"
  | "quarter"
  | "year"
  | "custom";

export type AnalyticsGranularity =
  | "minute"
  | "hour"
  | "day"
  | "week"
  | "month"
  | "quarter"
  | "year";

export type AnalyticsMetricCategory =
  | "fleet"
  | "vehicle"
  | "driver"
  | "utilization"
  | "maintenance"
  | "safety"
  | "logistics"
  | "routing"
  | "financial"
  | "environmental"
  | "energy"
  | "telematics"
  | "compliance"
  | "system";

export type AnalyticsMetricUnit =
  | "count"
  | "percentage"
  | "ratio"
  | "seconds"
  | "minutes"
  | "hours"
  | "days"
  | "meters"
  | "kilometers"
  | "miles"
  | "meters_per_second"
  | "kilometers_per_hour"
  | "liters"
  | "gallons"
  | "kilowatt_hours"
  | "kilograms"
  | "tonnes"
  | "currency"
  | "currency_per_kilometer"
  | "currency_per_hour"
  | "liters_per_100_kilometers"
  | "kilowatt_hours_per_100_kilometers"
  | "grams_co2_per_kilometer"
  | "score"
  | "other";

export type AnalyticsDataQuality =
  | "verified"
  | "estimated"
  | "incomplete"
  | "delayed"
  | "unavailable";

export type AnalyticsAggregation =
  | "sum"
  | "average"
  | "minimum"
  | "maximum"
  | "count"
  | "median"
  | "percentile"
  | "latest"
  | "weighted_average";

export interface AnalyticsDateRange {
  from: ISODateTime;
  to: ISODateTime;
  timezone: string;
}

export interface AnalyticsDimension {
  key: string;
  label: string;
  value: string | number | boolean | null;
}

export interface AnalyticsMetricDefinition {
  key: string;
  name: string;
  description?: string;
  category: AnalyticsMetricCategory;
  unit: AnalyticsMetricUnit;
  aggregation: AnalyticsAggregation;
  precision?: number;
  targetValue?: number;
  warningThreshold?: number;
  criticalThreshold?: number;
  higherIsBetter?: boolean;
  source?: string;
}

export interface AnalyticsDataPoint {
  timestamp: ISODateTime;
  value: number | null;
  quality: AnalyticsDataQuality;
  sampleCount?: number;
  dimensions?: Record<string, string | number | boolean | null>;
}

export interface AnalyticsTimeSeries {
  metric: AnalyticsMetricDefinition;
  period: AnalyticsPeriod;
  granularity: AnalyticsGranularity;
  range: AnalyticsDateRange;
  data: AnalyticsDataPoint[];
  generatedAt: ISODateTime;
  sourceWatermark?: ISODateTime;
}

export interface AnalyticsMetricValue {
  metricKey: string;
  value: number | null;
  previousValue?: number | null;
  change?: number | null;
  changePercentage?: number | null;
  unit: AnalyticsMetricUnit;
  quality: AnalyticsDataQuality;
  targetValue?: number;
  measuredAt: ISODateTime;
}

export type FleetUtilizationStatus =
  | "in_service"
  | "idle"
  | "maintenance"
  | "out_of_service"
  | "unknown";

export interface FleetUtilizationBreakdown {
  status: FleetUtilizationStatus;
  vehicleCount: number;
  percentage: number;
}

export interface FleetUtilizationAnalytics {
  totalVehicles: number;
  activeVehicles: number;
  availableVehicles: number;
  vehiclesInMaintenance: number;
  vehiclesOutOfService: number;
  utilizationPercentage: number;
  availabilityPercentage: number;
  breakdown: FleetUtilizationBreakdown[];
  range: AnalyticsDateRange;
  generatedAt: ISODateTime;
}

export interface VehiclePerformanceAnalytics {
  vehicleId: EntityId;
  registration: string;
  distanceKm: number;
  operatingHours: number;
  idleHours: number;
  fuelConsumedLiters?: number;
  energyConsumedKwh?: number;
  averageSpeedKph?: number;
  utilizationPercentage: number;
  maintenanceCost?: number;
  operatingCost?: number;
  incidentCount: number;
  dataQuality: AnalyticsDataQuality;
  range: AnalyticsDateRange;
}

export interface DriverPerformanceAnalytics {
  driverId: EntityId;
  driverName?: string;
  distanceKm: number;
  drivingHours: number;
  dutyHours: number;
  safetyScore?: number;
  harshAccelerationEvents: number;
  harshBrakingEvents: number;
  speedingEvents: number;
  idleHours: number;
  completedTrips: number;
  incidents: number;
  dataQuality: AnalyticsDataQuality;
  range: AnalyticsDateRange;
}

export interface MaintenanceAnalytics {
  totalWorkOrders: number;
  openWorkOrders: number;
  overdueWorkOrders: number;
  completedWorkOrders: number;
  averageRepairHours?: number;
  meanTimeBetweenFailuresHours?: number;
  meanTimeToRepairHours?: number;
  preventiveMaintenanceCompliance?: number;
  maintenanceCost?: number;
  unplannedDowntimeHours?: number;
  range: AnalyticsDateRange;
}

export interface LogisticsAnalytics {
  totalShipments: number;
  completedShipments: number;
  delayedShipments: number;
  cancelledShipments: number;
  onTimeDeliveryPercentage: number;
  averageDeliveryDurationHours?: number;
  averageLoadingTimeMinutes?: number;
  averageUnloadingTimeMinutes?: number;
  totalDistanceKm: number;
  capacityUtilizationPercentage?: number;
  range: AnalyticsDateRange;
}

export interface FinancialAnalytics {
  totalRevenue?: number;
  operatingCost?: number;
  fuelCost?: number;
  energyCost?: number;
  maintenanceCost?: number;
  laborCost?: number;
  insuranceCost?: number;
  otherCost?: number;
  currency: string;
  costPerKilometer?: number;
  costPerOperatingHour?: number;
  revenuePerVehicle?: number;
  operatingMarginPercentage?: number;
  range: AnalyticsDateRange;
}

export interface SustainabilityAnalytics {
  totalFuelLiters?: number;
  totalEnergyKwh?: number;
  estimatedCo2Kg?: number;
  verifiedCo2Kg?: number;
  co2IntensityGramsPerKm?: number;
  electricDistanceKm?: number;
  electricFleetPercentage?: number;
  renewableEnergyPercentage?: number;
  fuelEfficiencyLitersPer100Km?: number;
  energyEfficiencyKwhPer100Km?: number;
  calculationMethod?: string;
  emissionFactorVersion?: string;
  range: AnalyticsDateRange;
}

export type InsightImpact =
  | "positive"
  | "negative"
  | "neutral"
  | "unknown";

export type InsightConfidence =
  | "low"
  | "medium"
  | "high";

export interface AnalyticsInsight {
  id: EntityId;
  tenantId: TenantId;
  title: string;
  description: string;
  category: AnalyticsMetricCategory;
  impact: InsightImpact;
  confidence: InsightConfidence;
  metricKey?: string;
  observedValue?: number;
  expectedValue?: number;
  estimatedImpact?: {
    value: number;
    unit: AnalyticsMetricUnit;
    currency?: string;
  };
  recommendedAction?: string;
  evidence: string[];
  generatedAt: ISODateTime;
  validUntil?: ISODateTime;
  modelVersion?: string;
  metadata?: JsonObject;
}

export interface AnalyticsFilter {
  range?: AnalyticsDateRange;
  period?: AnalyticsPeriod;
  granularity?: AnalyticsGranularity;
  categories?: AnalyticsMetricCategory[];
  metricKeys?: string[];
  vehicleIds?: EntityId[];
  driverIds?: EntityId[];
  depotIds?: EntityId[];
  routeIds?: EntityId[];
  dimensions?: Record<string, string[]>;
  includeEstimated?: boolean;
}

export interface AnalyticsQuery extends AnalyticsFilter {
  timezone?: string;
  compareWithPreviousPeriod?: boolean;
  includeBreakdowns?: boolean;
  includeInsights?: boolean;
  limit?: number;
}

export type DashboardWidgetType =
  | "kpi"
  | "time_series"
  | "bar_chart"
  | "line_chart"
  | "area_chart"
  | "pie_chart"
  | "donut_chart"
  | "table"
  | "map"
  | "heatmap"
  | "gauge"
  | "ranking"
  | "insights"
  | "custom";

export interface DashboardWidgetLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
}

export interface DashboardWidget {
  id: EntityId;
  title: string;
  description?: string;
  type: DashboardWidgetType;
  metricKeys: string[];
  query?: AnalyticsQuery;
  layout: DashboardWidgetLayout;
  refreshIntervalSeconds?: number;
  configuration?: JsonObject;
  visible: boolean;
}

export interface AnalyticsDashboard {
  id: EntityId;
  tenantId: TenantId;
  name: string;
  description?: string;
  default: boolean;
  shared: boolean;
  ownerId: EntityId;
  widgets: DashboardWidget[];
  filters?: AnalyticsFilter;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface CreateDashboardInput {
  name: string;
  description?: string;
  shared?: boolean;
  widgets?: DashboardWidget[];
  filters?: AnalyticsFilter;
}

export interface UpdateDashboardInput {
  name?: string;
  description?: string;
  shared?: boolean;
  widgets?: DashboardWidget[];
  filters?: AnalyticsFilter;
}

export interface AnalyticsReport {
  id: EntityId;
  tenantId: TenantId;
  name: string;
  description?: string;
  format: "pdf" | "csv" | "xlsx" | "json";
  status: "queued" | "generating" | "completed" | "failed" | "expired";
  requestedBy: EntityId;
  requestedAt: ISODateTime;
  completedAt?: ISODateTime;
  expiresAt?: ISODateTime;
  downloadUrl?: string;
  errorCode?: string;
  errorMessage?: string;
  query: AnalyticsQuery;
  metadata?: JsonObject;
}

export interface CreateAnalyticsReportInput {
  name: string;
  description?: string;
  format: AnalyticsReport["format"];
  query: AnalyticsQuery;
}

export interface AnalyticsSummary {
  tenantId: TenantId;
  range: AnalyticsDateRange;
  metrics: AnalyticsMetricValue[];
  fleetUtilization?: FleetUtilizationAnalytics;
  maintenance?: MaintenanceAnalytics;
  logistics?: LogisticsAnalytics;
  financial?: FinancialAnalytics;
  sustainability?: SustainabilityAnalytics;
  insights: AnalyticsInsight[];
  generatedAt: ISODateTime;
  dataQuality: AnalyticsDataQuality;
}
