// Map canvas
export {
  MapCanvas,
} from "./MapCanvas";

export type {
  MapCanvasHandle,
  MapCanvasProps,
  MapTheme,
  MapViewport,
} from "./MapCanvas";

// Geofence visualization
export {
  GeofenceLayer,
} from "./GeofenceLayer";

export type {
  Geofence,
  GeofenceLayerProps,
  GeofenceStatus,
} from "./GeofenceLayer";

// Route visualization
export {
  RoutePolylineLayer,
} from "./RoutePolylineLayer";

export type {
  FleetRoute,
  RouteCoordinate,
  RoutePolylineLayerProps,
  RouteStatus,
} from "./RoutePolylineLayer";

// Stop markers
export {
  StopPinsLayer,
} from "./StopPinsLayer";

export type {
  RouteStop,
  StopPinsLayerProps,
  StopStatus,
  StopType,
} from "./StopPinsLayer";

// Telemetry heatmap
export {
  TelemetryHeatmapLayer,
} from "./TelemetryHeatmapLayer";

export type {
  TelemetryHeatmapLayerProps,
  TelemetryMetric,
  TelemetryObservation,
} from "./TelemetryHeatmapLayer";

// Vehicle markers
export {
  VehicleMarkersLayer,
} from "./VehicleMarkersLayer";

export type {
  FleetVehicleMarker,
  VehicleMarkersLayerProps,
  VehiclePosition,
  VehicleStatus,
} from "./VehicleMarkersLayer";

// Geographic calculations
export {
  EARTH_RADIUS_METERS,
  METERS_PER_KILOMETER,
  METERS_PER_MILE,
  METERS_PER_NAUTICAL_MILE,
  assertValidCoordinate,
  bearingDifference,
  boundsCenter,
  calculateBounds,
  coordinateFromPosition,
  destinationPoint,
  expandBounds,
  featureCollectionCoordinates,
  finalBearing,
  geometryRouteLength,
  haversineDistance,
  initialBearing,
  interpolateGreatCircle,
  isValidCoordinate,
  lineStringLength,
  midpoint,
  multiLineStringLength,
  normalizeBearing,
  normalizeLongitude,
  pathLength,
  pointCollectionCenter,
  pointFeatureCoordinate,
  pointInMultiPolygon,
  pointInPolygon,
  pointInRing,
  polygonArea,
  toPosition,
  validateBounds,
} from "./geoMath";

export type {
  GeoAreaResult,
  GeoBounds,
  GeoCenterResult,
  GeoCoordinate,
  GeoDistanceResult,
} from "./geoMath";
