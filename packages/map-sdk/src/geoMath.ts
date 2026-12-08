import type {
  Feature,
  FeatureCollection,
  Geometry,
  LineString,
  MultiLineString,
  MultiPolygon,
  Point,
  Polygon,
  Position,
} from "geojson";

export interface GeoCoordinate {
  longitude: number;
  latitude: number;
}

export interface GeoBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface GeoDistanceResult {
  meters: number;
  kilometers: number;
  miles: number;
}

export interface GeoAreaResult {
  squareMeters: number;
  squareKilometers: number;
  hectares: number;
  acres: number;
}

export interface GeoCenterResult {
  coordinate: GeoCoordinate;
  bounds: GeoBounds;
}

export const EARTH_RADIUS_METERS = 6_371_008.8;
export const METERS_PER_KILOMETER = 1_000;
export const METERS_PER_MILE = 1_609.344;
export const METERS_PER_NAUTICAL_MILE = 1_852;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function toRadians(degrees: number): number {
  return degrees * DEG_TO_RAD;
}

function toDegrees(radians: number): number {
  return radians * RAD_TO_DEG;
}

function assertFinite(
  value: number,
  fieldName: string,
): void {
  if (!Number.isFinite(value)) {
    throw new RangeError(
      `${fieldName} must be a finite number.`,
    );
  }
}

export function isValidCoordinate(
  coordinate: GeoCoordinate,
): boolean {
  return (
    Number.isFinite(coordinate.longitude) &&
    Number.isFinite(coordinate.latitude) &&
    coordinate.longitude >= -180 &&
    coordinate.longitude <= 180 &&
    coordinate.latitude >= -90 &&
    coordinate.latitude <= 90
  );
}

export function assertValidCoordinate(
  coordinate: GeoCoordinate,
  fieldName = "coordinate",
): void {
  if (!isValidCoordinate(coordinate)) {
    throw new RangeError(
      `${fieldName} must contain a valid longitude and latitude.`,
    );
  }
}

export function normalizeLongitude(
  longitude: number,
): number {
  assertFinite(longitude, "longitude");

  const normalized =
    ((longitude + 180) % 360 + 360) % 360 - 180;

  return normalized === -180 && longitude > 0
    ? 180
    : normalized;
}

export function normalizeBearing(
  bearing: number,
): number {
  assertFinite(bearing, "bearing");

  return ((bearing % 360) + 360) % 360;
}

export function coordinateFromPosition(
  position: Position,
): GeoCoordinate {
  const longitude = position[0];
  const latitude = position[1];

  if (
    longitude === undefined ||
    latitude === undefined
  ) {
    throw new RangeError(
      "GeoJSON position must include longitude and latitude.",
    );
  }

  const coordinate = {
    longitude,
    latitude,
  };

  assertValidCoordinate(coordinate);

  return coordinate;
}

export function toPosition(
  coordinate: GeoCoordinate,
): Position {
  assertValidCoordinate(coordinate);

  return [
    coordinate.longitude,
    coordinate.latitude,
  ];
}

/**
 * Calculates the great-circle distance between two coordinates
 * using the Haversine formula.
 */
export function haversineDistance(
  origin: GeoCoordinate,
  destination: GeoCoordinate,
): GeoDistanceResult {
  assertValidCoordinate(origin, "origin");
  assertValidCoordinate(destination, "destination");

  const latitudeDifference = toRadians(
    destination.latitude - origin.latitude,
  );

  const longitudeDifference = toRadians(
    destination.longitude - origin.longitude,
  );

  const originLatitude = toRadians(origin.latitude);
  const destinationLatitude = toRadians(
    destination.latitude,
  );

  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(originLatitude) *
      Math.cos(destinationLatitude) *
      Math.sin(longitudeDifference / 2) ** 2;

  const boundedHaversine = Math.min(
    1,
    Math.max(0, haversine),
  );

  const centralAngle =
    2 *
    Math.atan2(
      Math.sqrt(boundedHaversine),
      Math.sqrt(1 - boundedHaversine),
    );

  const meters = EARTH_RADIUS_METERS * centralAngle;

  return {
    meters,
    kilometers: meters / METERS_PER_KILOMETER,
    miles: meters / METERS_PER_MILE,
  };
}

/**
 * Calculates the initial great-circle bearing from origin to destination.
 * The result is normalized to [0, 360).
 */
export function initialBearing(
  origin: GeoCoordinate,
  destination: GeoCoordinate,
): number {
  assertValidCoordinate(origin, "origin");
  assertValidCoordinate(destination, "destination");

  const originLatitude = toRadians(origin.latitude);
  const destinationLatitude = toRadians(
    destination.latitude,
  );

  const longitudeDifference = toRadians(
    destination.longitude - origin.longitude,
  );

  const y =
    Math.sin(longitudeDifference) *
    Math.cos(destinationLatitude);

  const x =
    Math.cos(originLatitude) *
      Math.sin(destinationLatitude) -
    Math.sin(originLatitude) *
      Math.cos(destinationLatitude) *
      Math.cos(longitudeDifference);

  if (Math.abs(x) < Number.EPSILON &&
      Math.abs(y) < Number.EPSILON) {
    return 0;
  }

  return normalizeBearing(
    toDegrees(Math.atan2(y, x)),
  );
}

/**
 * Calculates the final bearing at the destination.
 */
export function finalBearing(
  origin: GeoCoordinate,
  destination: GeoCoordinate,
): number {
  return normalizeBearing(
    initialBearing(destination, origin) + 180,
  );
}

/**
 * Returns the coordinate reached after travelling a distance
 * along a specified initial bearing.
 */
export function destinationPoint(
  origin: GeoCoordinate,
  distanceMeters: number,
  bearingDegrees: number,
): GeoCoordinate {
  assertValidCoordinate(origin, "origin");
  assertFinite(distanceMeters, "distanceMeters");
  assertFinite(bearingDegrees, "bearingDegrees");

  if (distanceMeters < 0) {
    throw new RangeError(
      "distanceMeters cannot be negative.",
    );
  }

  const angularDistance =
    distanceMeters / EARTH_RADIUS_METERS;

  const bearing = toRadians(
    normalizeBearing(bearingDegrees),
  );

  const originLatitude = toRadians(origin.latitude);
  const originLongitude = toRadians(origin.longitude);

  const destinationLatitude = Math.asin(
    Math.sin(originLatitude) *
      Math.cos(angularDistance) +
      Math.cos(originLatitude) *
        Math.sin(angularDistance) *
        Math.cos(bearing),
  );

  const destinationLongitude =
    originLongitude +
    Math.atan2(
      Math.sin(bearing) *
        Math.sin(angularDistance) *
        Math.cos(originLatitude),
      Math.cos(angularDistance) -
        Math.sin(originLatitude) *
          Math.sin(destinationLatitude),
    );

  return {
    longitude: normalizeLongitude(
      toDegrees(destinationLongitude),
    ),
    latitude: toDegrees(destinationLatitude),
  };
}

/**
 * Calculates a midpoint along the great-circle path.
 */
export function midpoint(
  first: GeoCoordinate,
  second: GeoCoordinate,
): GeoCoordinate {
  assertValidCoordinate(first, "first");
  assertValidCoordinate(second, "second");

  const latitude1 = toRadians(first.latitude);
  const longitude1 = toRadians(first.longitude);
  const latitude2 = toRadians(second.latitude);
  const longitude2 = toRadians(second.longitude);

  const deltaLongitude = longitude2 - longitude1;

  const bx =
    Math.cos(latitude2) *
    Math.cos(deltaLongitude);

  const by =
    Math.cos(latitude2) *
    Math.sin(deltaLongitude);

  const latitude = Math.atan2(
    Math.sin(latitude1) + Math.sin(latitude2),
    Math.sqrt(
      (Math.cos(latitude1) + bx) ** 2 + by ** 2,
    ),
  );

  const longitude =
    longitude1 + Math.atan2(by, Math.cos(latitude1) + bx);

  return {
    longitude: normalizeLongitude(toDegrees(longitude)),
    latitude: toDegrees(latitude),
  };
}

/**
 * Returns the shortest angular difference between two bearings.
 */
export function bearingDifference(
  firstBearing: number,
  secondBearing: number,
): number {
  assertFinite(firstBearing, "firstBearing");
  assertFinite(secondBearing, "secondBearing");

  const difference = Math.abs(
    normalizeBearing(firstBearing) -
      normalizeBearing(secondBearing),
  );

  return Math.min(difference, 360 - difference);
}

/**
 * Calculates the total great-circle length of a coordinate path.
 */
export function pathLength(
  coordinates: GeoCoordinate[],
): GeoDistanceResult {
  if (coordinates.length === 0) {
    return {
      meters: 0,
      kilometers: 0,
      miles: 0,
    };
  }

  coordinates.forEach((coordinate, index) => {
    assertValidCoordinate(
      coordinate,
      `coordinates[${index}]`,
    );
  });

  let meters = 0;

  for (let index = 1; index < coordinates.length; index += 1) {
    const previous = coordinates[index - 1];
    const current = coordinates[index];

    if (!previous || !current) {
      continue;
    }

    meters += haversineDistance(
      previous,
      current,
    ).meters;
  }

  return {
    meters,
    kilometers: meters / METERS_PER_KILOMETER,
    miles: meters / METERS_PER_MILE,
  };
}

/**
 * Calculates a route's length from a GeoJSON LineString.
 */
export function lineStringLength(
  line: LineString,
): GeoDistanceResult {
  return pathLength(
    line.coordinates.map(coordinateFromPosition),
  );
}

/**
 * Calculates the combined length of a GeoJSON MultiLineString.
 */
export function multiLineStringLength(
  line: MultiLineString,
): GeoDistanceResult {
  let meters = 0;

  for (const segment of line.coordinates) {
    meters += pathLength(
      segment.map(coordinateFromPosition),
    ).meters;
  }

  return {
    meters,
    kilometers: meters / METERS_PER_KILOMETER,
    miles: meters / METERS_PER_MILE,
  };
}

/**
 * Calculates a geometry's route length.
 * Polygon boundaries are intentionally excluded.
 */
export function geometryRouteLength(
  geometry: Geometry,
): GeoDistanceResult {
  switch (geometry.type) {
    case "LineString":
      return lineStringLength(geometry);

    case "MultiLineString":
      return multiLineStringLength(geometry);

    case "GeometryCollection": {
      const totalMeters = geometry.geometries.reduce(
        (total, child) =>
          total + geometryRouteLength(child).meters,
        0,
      );

      return {
        meters: totalMeters,
        kilometers: totalMeters / METERS_PER_KILOMETER,
        miles: totalMeters / METERS_PER_MILE,
      };
    }

    default:
      return {
        meters: 0,
        kilometers: 0,
        miles: 0,
      };
  }
}

/**
 * Calculates a bounding box for geographic coordinates.
 * This basic bounding box does not optimize for antimeridian wrapping.
 */
export function calculateBounds(
  coordinates: GeoCoordinate[],
): GeoBounds | null {
  if (coordinates.length === 0) {
    return null;
  }

  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;

  coordinates.forEach((coordinate, index) => {
    assertValidCoordinate(
      coordinate,
      `coordinates[${index}]`,
    );

    west = Math.min(west, coordinate.longitude);
    south = Math.min(south, coordinate.latitude);
    east = Math.max(east, coordinate.longitude);
    north = Math.max(north, coordinate.latitude);
  });

  return {
    west,
    south,
    east,
    north,
  };
}

/**
 * Returns the arithmetic center of a bounding box.
 * For antimeridian-crossing data, use a wrap-aware strategy.
 */
export function boundsCenter(
  bounds: GeoBounds,
): GeoCoordinate {
  validateBounds(bounds);

  return {
    longitude: (bounds.west + bounds.east) / 2,
    latitude: (bounds.south + bounds.north) / 2,
  };
}

export function validateBounds(
  bounds: GeoBounds,
): void {
  const valid =
    Number.isFinite(bounds.west) &&
    Number.isFinite(bounds.south) &&
    Number.isFinite(bounds.east) &&
    Number.isFinite(bounds.north) &&
    bounds.west >= -180 &&
    bounds.east <= 180 &&
    bounds.south >= -90 &&
    bounds.north <= 90 &&
    bounds.west <= bounds.east &&
    bounds.south <= bounds.north;

  if (!valid) {
    throw new RangeError(
      "Invalid geographic bounds.",
    );
  }
}

/**
 * Expands bounds by a distance in meters.
 * Longitude expansion is adjusted for latitude.
 */
export function expandBounds(
  bounds: GeoBounds,
  distanceMeters: number,
): GeoBounds {
  validateBounds(bounds);
  assertFinite(distanceMeters, "distanceMeters");

  if (distanceMeters < 0) {
    throw new RangeError(
      "distanceMeters cannot be negative.",
    );
  }

  const latitudeExpansion =
    toDegrees(distanceMeters / EARTH_RADIUS_METERS);

  const centerLatitude = Math.max(
    -89.999999,
    Math.min(
      89.999999,
      (bounds.south + bounds.north) / 2,
    ),
  );

  const longitudeExpansion =
    latitudeExpansion /
    Math.max(
      0.000001,
      Math.abs(Math.cos(toRadians(centerLatitude))),
    );

  return {
    west: Math.max(-180, bounds.west - longitudeExpansion),
    south: Math.max(-90, bounds.south - latitudeExpansion),
    east: Math.min(180, bounds.east + longitudeExpansion),
    north: Math.min(90, bounds.north + latitudeExpansion),
  };
}

/**
 * Tests whether a point lies inside a ring using ray casting.
 * The ring should be a closed GeoJSON linear ring.
 */
export function pointInRing(
  point: GeoCoordinate,
  ring: GeoCoordinate[],
): boolean {
  assertValidCoordinate(point, "point");

  if (ring.length < 4) {
    return false;
  }

  ring.forEach((coordinate, index) => {
    assertValidCoordinate(
      coordinate,
      `ring[${index}]`,
    );
  });

  let inside = false;

  for (
    let currentIndex = 0, previousIndex = ring.length - 1;
    currentIndex < ring.length;
    previousIndex = currentIndex++
  ) {
    const current = ring[currentIndex];
    const previous = ring[previousIndex];

    if (!current || !previous) {
      continue;
    }

    const crosses =
      current.latitude > point.latitude !==
        previous.latitude > point.latitude &&
      point.longitude <
        ((previous.longitude - current.longitude) *
          (point.latitude - current.latitude)) /
          (previous.latitude - current.latitude) +
          current.longitude;

    if (crosses) {
      inside = !inside;
    }
  }

  return inside;
}

/**
 * Tests whether a point lies inside a GeoJSON Polygon.
 * Polygon holes are excluded.
 */
export function pointInPolygon(
  point: GeoCoordinate,
  polygon: Polygon,
): boolean {
  const [outerRing, ...holes] = polygon.coordinates;

  if (!outerRing) {
    return false;
  }

  const outerCoordinates =
    outerRing.map(coordinateFromPosition);

  const insideOuter = pointInRing(
    point,
    outerCoordinates,
  );

  if (!insideOuter) {
    return false;
  }

  return !holes.some((hole) =>
    pointInRing(
      point,
      hole.map(coordinateFromPosition),
    ),
  );
}

/**
 * Tests whether a point lies inside a GeoJSON MultiPolygon.
 */
export function pointInMultiPolygon(
  point: GeoCoordinate,
  geometry: MultiPolygon,
): boolean {
  return geometry.coordinates.some((polygonCoordinates) =>
    pointInPolygon(point, {
      type: "Polygon",
      coordinates: polygonCoordinates,
    }),
  );
}

/**
 * Calculates a polygon's approximate spherical area.
 * The result is unsigned and uses the outer ring minus holes.
 */
export function polygonArea(
  polygon: Polygon,
): GeoAreaResult {
  const ringArea = (ring: Position[]): number => {
    if (ring.length < 4) {
      return 0;
    }

    let total = 0;

    for (
      let index = 0;
      index < ring.length - 1;
      index += 1
    ) {
      const current = ring[index];
      const next = ring[index + 1];

      if (!current || !next) {
        continue;
      }

      const longitudeDifference = toRadians(
        next[0] - current[0],
      );

      total +=
        longitudeDifference *
        (
          2 +
          Math.sin(toRadians(current[1])) +
          Math.sin(toRadians(next[1]))
        );
    }

    return (
      Math.abs(
        (total * EARTH_RADIUS_METERS ** 2) / 2,
      )
    );
  };

  const [outerRing, ...holes] = polygon.coordinates;

  if (!outerRing) {
    return {
      squareMeters: 0,
      squareKilometers: 0,
      hectares: 0,
      acres: 0,
    };
  }

  const outerArea = ringArea(outerRing);
  const holesArea = holes.reduce(
    (total, hole) => total + ringArea(hole),
    0,
  );

  const squareMeters = Math.max(
    0,
    outerArea - holesArea,
  );

  return {
    squareMeters,
    squareKilometers: squareMeters / 1_000_000,
    hectares: squareMeters / 10_000,
    acres: squareMeters / 4_046.8564224,
  };
}

/**
 * Returns the center and bounds of a collection of points.
 */
export function pointCollectionCenter(
  coordinates: GeoCoordinate[],
): GeoCenterResult | null {
  const bounds = calculateBounds(coordinates);

  if (!bounds) {
    return null;
  }

  return {
    coordinate: boundsCenter(bounds),
    bounds,
  };
}

/**
 * Returns a coordinate interpolated along a great-circle path.
 * fraction must be between 0 and 1.
 */
export function interpolateGreatCircle(
  origin: GeoCoordinate,
  destination: GeoCoordinate,
  fraction: number,
): GeoCoordinate {
  assertValidCoordinate(origin, "origin");
  assertValidCoordinate(destination, "destination");
  assertFinite(fraction, "fraction");

  if (fraction < 0 || fraction > 1) {
    throw new RangeError(
      "fraction must be between 0 and 1.",
    );
  }

  const distance = haversineDistance(
    origin,
    destination,
  ).meters;

  if (distance === 0) {
    return { ...origin };
  }

  return destinationPoint(
    origin,
    distance * fraction,
    initialBearing(origin, destination),
  );
}

/**
 * Converts a GeoJSON Point feature into a validated coordinate.
 */
export function pointFeatureCoordinate(
  feature: Feature<Point>,
): GeoCoordinate {
  return coordinateFromPosition(
    feature.geometry.coordinates,
  );
}

/**
 * Collects Point coordinates from a GeoJSON FeatureCollection.
 */
export function featureCollectionCoordinates(
  collection: FeatureCollection<Point>,
): GeoCoordinate[] {
  return collection.features.map((feature) =>
    pointFeatureCoordinate(feature),
  );
}
