import { useEffect, useMemo } from "react";
import type {
  Feature,
  FeatureCollection,
  Point,
} from "geojson";
import type {
  CircleLayerSpecification,
  Map as MapLibreMap,
  SymbolLayerSpecification,
} from "maplibre-gl";

export type StopType =
  | "pickup"
  | "delivery"
  | "depot"
  | "checkpoint"
  | "service"
  | "charging"
  | "rest";

export type StopStatus =
  | "pending"
  | "arrived"
  | "in_progress"
  | "completed"
  | "delayed"
  | "skipped"
  | "cancelled";

export type StopPriority = "low" | "normal" | "high" | "critical";

export interface StopCoordinate {
  longitude: number;
  latitude: number;
}

export interface FleetStop {
  id: string;
  name: string;
  coordinate: StopCoordinate;
  type: StopType;
  status: StopStatus;
  sequence?: number;
  priority?: StopPriority;
  routeId?: string;
  vehicleId?: string;
  scheduledArrival?: string;
  actualArrival?: string;
  serviceDurationSeconds?: number;
  address?: string;
  tenantId?: string;
  metadata?: Record<string, unknown>;
}

export interface StopPinsLayerProps {
  map: MapLibreMap;
  stops: FleetStop[];
  visible?: boolean;
  selectedStopId?: string | null;
  showLabels?: boolean;
  showSequenceNumbers?: boolean;
  onStopClick?: (stop: FleetStop) => void;
  onStopHover?: (stop: FleetStop | null) => void;
}

const SOURCE_ID = "driveoptima-stops";
const CIRCLE_LAYER_ID = "driveoptima-stops-circles";
const SYMBOL_LAYER_ID = "driveoptima-stops-symbols";

const STOP_COLORS: Record<StopStatus, string> = {
  pending: "#64748B",
  arrived: "#0EA5E9",
  in_progress: "#2563EB",
  completed: "#16A34A",
  delayed: "#EA580C",
  skipped: "#A855F7",
  cancelled: "#DC2626",
};

const STOP_SYMBOLS: Record<StopType, string> = {
  pickup: "P",
  delivery: "D",
  depot: "H",
  checkpoint: "C",
  service: "S",
  charging: "E",
  rest: "R",
};

function isValidCoordinate(
  coordinate: StopCoordinate,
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

function isValidStop(stop: FleetStop): boolean {
  return (
    stop.id.trim().length > 0 &&
    stop.name.trim().length > 0 &&
    isValidCoordinate(stop.coordinate) &&
    (stop.sequence === undefined ||
      (Number.isInteger(stop.sequence) && stop.sequence >= 0)) &&
    (stop.serviceDurationSeconds === undefined ||
      (Number.isFinite(stop.serviceDurationSeconds) &&
        stop.serviceDurationSeconds >= 0))
  );
}

function toFeatureCollection(
  stops: FleetStop[],
  showSequenceNumbers: boolean,
): FeatureCollection<Point, Record<string, unknown>> {
  const features: Feature<
    Point,
    Record<string, unknown>
  >[] = stops
    .filter(isValidStop)
    .map((stop) => ({
      type: "Feature",
      id: stop.id,
      geometry: {
        type: "Point",
        coordinates: [
          stop.coordinate.longitude,
          stop.coordinate.latitude,
        ],
      },
      properties: {
        id: stop.id,
        name: stop.name,
        type: stop.type,
        status: stop.status,
        color: STOP_COLORS[stop.status],
        symbol: showSequenceNumbers && stop.sequence !== undefined
          ? String(stop.sequence)
          : STOP_SYMBOLS[stop.type],
        sequence: stop.sequence ?? -1,
        priority: stop.priority ?? "normal",
        routeId: stop.routeId ?? "",
        vehicleId: stop.vehicleId ?? "",
        scheduledArrival: stop.scheduledArrival ?? "",
        actualArrival: stop.actualArrival ?? "",
        serviceDurationSeconds: stop.serviceDurationSeconds ?? 0,
        address: stop.address ?? "",
        tenantId: stop.tenantId ?? "",
      },
    }));

  return {
    type: "FeatureCollection",
    features,
  };
}

function installLayers(
  map: MapLibreMap,
  showLabels: boolean,
): void {
  if (!map.getSource(SOURCE_ID)) {
    map.addSource(SOURCE_ID, {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
      promoteId: "id",
    });
  }

  if (!map.getLayer(CIRCLE_LAYER_ID)) {
    const circleLayer: CircleLayerSpecification = {
      id: CIRCLE_LAYER_ID,
      type: "circle",
      source: SOURCE_ID,
      paint: {
        "circle-radius": [
          "case",
          ["boolean", ["feature-state", "selected"], false],
          12,
          9,
        ],
        "circle-color": [
          "coalesce",
          ["get", "color"],
          "#2563EB",
        ],
        "circle-stroke-color": "#FFFFFF",
        "circle-stroke-width": [
          "case",
          ["boolean", ["feature-state", "selected"], false],
          3,
          2,
        ],
        "circle-opacity": 0.98,
      },
    };

    map.addLayer(circleLayer);
  }

  if (!map.getLayer(SYMBOL_LAYER_ID)) {
    const symbolLayer: SymbolLayerSpecification = {
      id: SYMBOL_LAYER_ID,
      type: "symbol",
      source: SOURCE_ID,
      layout: {
        "text-field": showLabels
          ? ["get", "name"]
          : ["get", "symbol"],
        "text-size": showLabels ? 11 : 10,
        "text-font": ["Open Sans Bold"],
        "text-offset": [0, 1.7],
        "text-anchor": "top",
        "text-allow-overlap": false,
        "text-ignore-placement": false,
      },
      paint: {
        "text-color": "#0F172A",
        "text-halo-color": "#FFFFFF",
        "text-halo-width": 1.5,
        "text-halo-blur": 0.5,
      },
    };

    map.addLayer(symbolLayer);
  }
}

function setVisibility(
  map: MapLibreMap,
  visible: boolean,
): void {
  for (const layerId of [CIRCLE_LAYER_ID, SYMBOL_LAYER_ID]) {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(
        layerId,
        "visibility",
        visible ? "visible" : "none",
      );
    }
  }
}

export function StopPinsLayer({
  map,
  stops,
  visible = true,
  selectedStopId = null,
  showLabels = false,
  showSequenceNumbers = false,
  onStopClick,
  onStopHover,
}: StopPinsLayerProps): null {
  const featureCollection = useMemo(
    () => toFeatureCollection(stops, showSequenceNumbers),
    [stops, showSequenceNumbers],
  );

  useEffect(() => {
    if (!map) {
      return;
    }

    const updateLayer = () => {
      installLayers(map, showLabels);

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
  }, [map, featureCollection, visible, showLabels]);

  useEffect(() => {
    if (!map || !map.isStyleLoaded()) {
      return;
    }

    if (!map.getLayer(CIRCLE_LAYER_ID)) {
      return;
    }

    stops.filter(isValidStop).forEach((stop) => {
      map.setFeatureState(
        {
          source: SOURCE_ID,
          id: stop.id,
        },
        {
          selected: stop.id === selectedStopId,
        },
      );
    });
  }, [map, stops, selectedStopId]);

  useEffect(() => {
    if (!map) {
      return;
    }

    const findStop = (
      featureId: string | number | undefined,
    ): FleetStop | undefined => {
      if (featureId === undefined) {
        return undefined;
      }

      return stops.find(
        (stop) => stop.id === String(featureId),
      );
    };

    const handleClick = (
      event: maplibregl.MapLayerMouseEvent,
    ) => {
      const feature = event.features?.[0];

      if (feature) {
        const stop = findStop(feature.id);

        if (stop) {
          onStopClick?.(stop);
        }
      }
    };

    const handleMouseMove = (
      event: maplibregl.MapLayerMouseEvent,
    ) => {
      const feature = event.features?.[0];

      onStopHover?.(
        feature ? findStop(feature.id) ?? null : null,
      );
    };

    const handleMouseEnter = () => {
      map.getCanvas().style.cursor = "pointer";
    };

    const handleMouseLeave = () => {
      map.getCanvas().style.cursor = "";
      onStopHover?.(null);
    };

    map.on("click", CIRCLE_LAYER_ID, handleClick);
    map.on("mousemove", CIRCLE_LAYER_ID, handleMouseMove);
    map.on("mouseenter", CIRCLE_LAYER_ID, handleMouseEnter);
    map.on("mouseleave", CIRCLE_LAYER_ID, handleMouseLeave);

    return () => {
      map.off("click", CIRCLE_LAYER_ID, handleClick);
      map.off("mousemove", CIRCLE_LAYER_ID, handleMouseMove);
      map.off("mouseenter", CIRCLE_LAYER_ID, handleMouseEnter);
      map.off("mouseleave", CIRCLE_LAYER_ID, handleMouseLeave);
    };
  }, [map, stops, onStopClick, onStopHover]);

  return null;
}
