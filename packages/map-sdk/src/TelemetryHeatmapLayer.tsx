import { useEffect, useMemo } from "react";
import type {
  Feature,
  FeatureCollection,
  Point,
} from "geojson";
import type {
  ExpressionSpecification,
  HeatmapLayerSpecification,
  Map as MapLibreMap,
} from "maplibre-gl";

export type TelemetryMetric =
  | "vehicle_density"
  | "speed"
  | "temperature"
  | "fuel_consumption"
  | "engine_load"
  | "signal_strength"
  | "custom";

export interface TelemetryObservation {
  id: string;
  coordinate: {
    longitude: number;
    latitude: number;
  };
  metric: TelemetryMetric;
  value: number;
  recordedAt: string;
  vehicleId?: string;
  deviceId?: string;
  tenantId?: string;
  weight?: number;
}

export interface TelemetryHeatmapLayerProps {
  map: MapLibreMap;
  observations: TelemetryObservation[];
  metric?: TelemetryMetric;
  visible?: boolean;
  intensity?: number;
  radius?: number;
  opacity?: number;
  minZoom?: number;
  maxZoom?: number;
  timeRange?: {
    from?: string;
    to?: string;
  };
  colorStops?: Array<{
    value: number;
    color: string;
  }>;
  onObservationClick?: (
    observation: TelemetryObservation,
  ) => void;
}

const SOURCE_ID = "driveoptima-telemetry";
const LAYER_ID = "driveoptima-telemetry-heatmap";

const DEFAULT_COLOR_STOPS = [
  { value: 0, color: "rgba(37, 99, 235, 0)" },
  { value: 0.2, color: "#2563EB" },
  { value: 0.4, color: "#06B6D4" },
  { value: 0.6, color: "#22C55E" },
  { value: 0.8, color: "#F59E0B" },
  { value: 1, color: "#DC2626" },
];

function isValidObservation(
  observation: TelemetryObservation,
): boolean {
  const { longitude, latitude } = observation.coordinate;

  return (
    observation.id.trim().length > 0 &&
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    latitude >= -90 &&
    latitude <= 90 &&
    Number.isFinite(observation.value) &&
    Number.isFinite(observation.weight ?? 1) &&
    (observation.weight ?? 1) >= 0 &&
    Number.isFinite(Date.parse(observation.recordedAt))
  );
}

function isWithinTimeRange(
  observation: TelemetryObservation,
  timeRange?: TelemetryHeatmapLayerProps["timeRange"],
): boolean {
  if (!timeRange?.from && !timeRange?.to) {
    return true;
  }

  const recordedAt = Date.parse(observation.recordedAt);

  if (timeRange.from) {
    const from = Date.parse(timeRange.from);

    if (!Number.isFinite(from) || recordedAt < from) {
      return false;
    }
  }

  if (timeRange.to) {
    const to = Date.parse(timeRange.to);

    if (!Number.isFinite(to) || recordedAt > to) {
      return false;
    }
  }

  return true;
}

function normalizeValue(
  value: number,
  observations: TelemetryObservation[],
): number {
  if (observations.length === 0) {
    return 0;
  }

  const values = observations.map(
    (observation) => observation.value,
  );

  const min = Math.min(...values);
  const max = Math.max(...values);

  if (max === min) {
    return 0.5;
  }

  return Math.max(
    0,
    Math.min(1, (value - min) / (max - min)),
  );
}

function toFeatureCollection(
  observations: TelemetryObservation[],
): FeatureCollection<Point, Record<string, unknown>> {
  const validObservations = observations.filter(
    isValidObservation,
  );

  const features: Feature<
    Point,
    Record<string, unknown>
  >[] = validObservations.map((observation) => ({
    type: "Feature",
    id: observation.id,
    geometry: {
      type: "Point",
      coordinates: [
        observation.coordinate.longitude,
        observation.coordinate.latitude,
      ],
    },
    properties: {
      id: observation.id,
      metric: observation.metric,
      value: observation.value,
      normalizedValue: normalizeValue(
        observation.value,
        validObservations.filter(
          (item) => item.metric === observation.metric,
        ),
      ),
      weight: observation.weight ?? 1,
      recordedAt: observation.recordedAt,
      vehicleId: observation.vehicleId ?? "",
      deviceId: observation.deviceId ?? "",
      tenantId: observation.tenantId ?? "",
    },
  }));

  return {
    type: "FeatureCollection",
    features,
  };
}

function createColorExpression(
  colorStops: Array<{
    value: number;
    color: string;
  }>,
): ExpressionSpecification {
  const sortedStops = [...colorStops].sort(
    (a, b) => a.value - b.value,
  );

  if (
    sortedStops.length < 2 ||
    sortedStops.some(
      (stop) =>
        !Number.isFinite(stop.value) ||
        stop.value < 0 ||
        stop.value > 1 ||
        !/^#[0-9a-f]{3,8}$/i.test(stop.color) &&
          !/^rgba?\(/i.test(stop.color),
    )
  ) {
    throw new Error("Invalid telemetry heatmap color stops.");
  }

  return [
    "interpolate",
    ["linear"],
    ["heatmap-density"],
    ...sortedStops.flatMap((stop) => [
      stop.value,
      stop.color,
    ]),
  ] as ExpressionSpecification;
}

function installLayer(
  map: MapLibreMap,
  intensity: number,
  radius: number,
  opacity: number,
  minZoom: number,
  maxZoom: number,
  colorStops: Array<{
    value: number;
    color: string;
  }>,
): void {
  if (!map.getSource(SOURCE_ID)) {
    map.addSource(SOURCE_ID, {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    });
  }

  if (!map.getLayer(LAYER_ID)) {
    const layer: HeatmapLayerSpecification = {
      id: LAYER_ID,
      type: "heatmap",
      source: SOURCE_ID,
      minzoom: minZoom,
      maxzoom: maxZoom,
      paint: {
        "heatmap-weight": [
          "coalesce",
          ["get", "weight"],
          1,
        ],
        "heatmap-intensity": [
          "interpolate",
          ["linear"],
          ["zoom"],
          0,
          intensity * 0.5,
          9,
          intensity,
        ],
        "heatmap-radius": [
          "interpolate",
          ["linear"],
          ["zoom"],
          0,
          radius * 0.5,
          9,
          radius,
        ],
        "heatmap-opacity": [
          "interpolate",
          ["linear"],
          ["zoom"],
          Math.max(0, maxZoom - 2),
          opacity,
          maxZoom,
          0,
        ],
        "heatmap-color": createColorExpression(colorStops),
      },
    };

    map.addLayer(layer);
  }
}

function setVisibility(
  map: MapLibreMap,
  visible: boolean,
): void {
  if (map.getLayer(LAYER_ID)) {
    map.setLayoutProperty(
      LAYER_ID,
      "visibility",
      visible ? "visible" : "none",
    );
  }
}

export function TelemetryHeatmapLayer({
  map,
  observations,
  metric,
  visible = true,
  intensity = 1,
  radius = 30,
  opacity = 0.8,
  minZoom = 0,
  maxZoom = 18,
  timeRange,
  colorStops = DEFAULT_COLOR_STOPS,
  onObservationClick,
}: TelemetryHeatmapLayerProps): null {
  const filteredObservations = useMemo(
    () =>
      observations.filter(
        (observation) =>
          isValidObservation(observation) &&
          (!metric || observation.metric === metric) &&
          isWithinTimeRange(observation, timeRange),
      ),
    [
      observations,
      metric,
      timeRange?.from,
      timeRange?.to,
    ],
  );

  const featureCollection = useMemo(
    () => toFeatureCollection(filteredObservations),
    [filteredObservations],
  );

  useEffect(() => {
    if (!map) {
      return;
    }

    const updateLayer = () => {
      installLayer(
        map,
        intensity,
        radius,
        opacity,
        minZoom,
        maxZoom,
        colorStops,
      );

      const source = map.getSource(SOURCE_ID);

      if (source?.type === "geojson") {
        source.setData(featureCollection);
      }

      setVisibility(map, visible);
    };

    if (map.isStyleLoaded()) {
      updateLayer();
    } else {
      map.once("load", updateLayer);
    }

    return () => {
      map.off("load", updateLayer);
    };
  }, [
    map,
    featureCollection,
    intensity,
    radius,
    opacity,
    minZoom,
    maxZoom,
    colorStops,
    visible,
  ]);

  useEffect(() => {
    if (!map || !onObservationClick) {
      return;
    }

    const handleClick = (
      event: maplibregl.MapLayerMouseEvent,
    ) => {
      const feature = event.features?.[0];
      const observationId = feature?.id;

      if (observationId === undefined) {
        return;
      }

      const observation = filteredObservations.find(
        (item) => item.id === String(observationId),
      );

      if (observation) {
        onObservationClick(observation);
      }
    };

    const handleMouseEnter = () => {
      map.getCanvas().style.cursor = "pointer";
    };

    const handleMouseLeave = () => {
      map.getCanvas().style.cursor = "";
    };

    map.on("click", LAYER_ID, handleClick);
    map.on("mouseenter", LAYER_ID, handleMouseEnter);
    map.on("mouseleave", LAYER_ID, handleMouseLeave);

    return () => {
      map.off("click", LAYER_ID, handleClick);
      map.off("mouseenter", LAYER_ID, handleMouseEnter);
      map.off("mouseleave", LAYER_ID, handleMouseLeave);
    };
  }, [map, filteredObservations, onObservationClick]);

  return null;
}
