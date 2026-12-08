import { useEffect, useMemo } from "react";
import type {
  Feature,
  FeatureCollection,
  Geometry,
  MultiPolygon,
  Polygon,
  Position,
} from "geojson";
import type {
  FillLayerSpecification,
  LineLayerSpecification,
  Map as MapLibreMap,
} from "maplibre-gl";

export type GeofenceStatus =
  | "active"
  | "inactive"
  | "warning"
  | "restricted";

export interface Geofence {
  id: string;
  name: string;
  geometry: Polygon | MultiPolygon;
  status: GeofenceStatus;
  description?: string;
  tenantId?: string;
  metadata?: Record<string, unknown>;
}

export interface GeofenceLayerProps {
  map: MapLibreMap;
  geofences: Geofence[];
  visible?: boolean;
  fillOpacity?: number;
  lineWidth?: number;
  onGeofenceClick?: (geofence: Geofence) => void;
  onGeofenceHover?: (geofence: Geofence | null) => void;
}

const SOURCE_ID = "driveoptima-geofences";
const FILL_LAYER_ID = "driveoptima-geofences-fill";
const LINE_LAYER_ID = "driveoptima-geofences-outline";

const STATUS_COLORS: Record<GeofenceStatus, string> = {
  active: "#16A34A",
  inactive: "#64748B",
  warning: "#D97706",
  restricted: "#DC2626",
};

function isValidPosition(position: Position): boolean {
  const [longitude, latitude] = position;

  return (
    typeof longitude === "number" &&
    typeof latitude === "number" &&
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    latitude >= -90 &&
    latitude <= 90
  );
}

function isValidRing(ring: Position[]): boolean {
  if (ring.length < 4 || !ring.every(isValidPosition)) {
    return false;
  }

  const first = ring[0];
  const last = ring[ring.length - 1];

  return (
    first !== undefined &&
    last !== undefined &&
    first[0] === last[0] &&
    first[1] === last[1]
  );
}

function isValidPolygon(polygon: Polygon): boolean {
  return (
    polygon.coordinates.length > 0 &&
    polygon.coordinates.every(isValidRing)
  );
}

function isValidGeometry(
  geometry: Polygon | MultiPolygon,
): boolean {
  if (geometry.type === "Polygon") {
    return isValidPolygon(geometry);
  }

  return (
    geometry.coordinates.length > 0 &&
    geometry.coordinates.every((polygon) =>
      isValidPolygon({
        type: "Polygon",
        coordinates: polygon,
      }),
    )
  );
}

function toFeatureCollection(
  geofences: Geofence[],
): FeatureCollection<Geometry, Record<string, unknown>> {
  const features: Feature<
    Geometry,
    Record<string, unknown>
  >[] = geofences
    .filter((geofence) => isValidGeometry(geofence.geometry))
    .map((geofence) => ({
      type: "Feature",
      id: geofence.id,
      geometry: geofence.geometry,
      properties: {
        id: geofence.id,
        name: geofence.name,
        status: geofence.status,
        color: STATUS_COLORS[geofence.status],
        description: geofence.description ?? "",
        tenantId: geofence.tenantId ?? "",
        metadata: geofence.metadata ?? {},
      },
    }));

  return {
    type: "FeatureCollection",
    features,
  };
}

function setLayerVisibility(
  map: MapLibreMap,
  visible: boolean,
): void {
  for (const layerId of [FILL_LAYER_ID, LINE_LAYER_ID]) {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(
        layerId,
        "visibility",
        visible ? "visible" : "none",
      );
    }
  }
}

function installLayers(
  map: MapLibreMap,
  fillOpacity: number,
  lineWidth: number,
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

  if (!map.getLayer(FILL_LAYER_ID)) {
    const fillLayer: FillLayerSpecification = {
      id: FILL_LAYER_ID,
      type: "fill",
      source: SOURCE_ID,
      paint: {
        "fill-color": [
          "coalesce",
          ["get", "color"],
          "#2563EB",
        ],
        "fill-opacity": fillOpacity,
        "fill-antialias": true,
      },
    };

    map.addLayer(fillLayer);
  }

  if (!map.getLayer(LINE_LAYER_ID)) {
    const lineLayer: LineLayerSpecification = {
      id: LINE_LAYER_ID,
      type: "line",
      source: SOURCE_ID,
      paint: {
        "line-color": [
          "coalesce",
          ["get", "color"],
          "#2563EB",
        ],
        "line-width": lineWidth,
        "line-opacity": 0.95,
      },
    };

    map.addLayer(lineLayer);
  }
}

export function GeofenceLayer({
  map,
  geofences,
  visible = true,
  fillOpacity = 0.16,
  lineWidth = 2,
  onGeofenceClick,
  onGeofenceHover,
}: GeofenceLayerProps): null {
  const featureCollection = useMemo(
    () => toFeatureCollection(geofences),
    [geofences],
  );

  useEffect(() => {
    if (!map || map.getStyle() === undefined) {
      return;
    }

    const updateLayer = () => {
      installLayers(map, fillOpacity, lineWidth);

      const source = map.getSource(SOURCE_ID);

      if (source && source.type === "geojson") {
        source.setData(featureCollection);
      }

      setLayerVisibility(map, visible);
    };

    if (map.isStyleLoaded()) {
      updateLayer();
    } else {
      map.once("load", updateLayer);
    }

    return () => {
      map.off("load", updateLayer);
    };
  }, [map, featureCollection, fillOpacity, lineWidth, visible]);

  useEffect(() => {
    if (!map) {
      return;
    }

    const findGeofence = (
      featureId: string | number | undefined,
    ): Geofence | undefined => {
      if (featureId === undefined) {
        return undefined;
      }

      return geofences.find(
        (geofence) => geofence.id === String(featureId),
      );
    };

    const handleClick = (
      event: maplibregl.MapLayerMouseEvent,
    ) => {
      const feature = event.features?.[0];

      if (!feature) {
        return;
      }

      const geofence = findGeofence(feature.id);

      if (geofence) {
        onGeofenceClick?.(geofence);
      }
    };

    const handleMouseMove = (
      event: maplibregl.MapLayerMouseEvent,
    ) => {
      const feature = event.features?.[0];

      if (!feature) {
        onGeofenceHover?.(null);
        return;
      }

      onGeofenceHover?.(findGeofence(feature.id) ?? null);
    };

    const handleMouseLeave = () => {
      onGeofenceHover?.(null);
      map.getCanvas().style.cursor = "";
    };

    const handlePointerMove = () => {
      map.getCanvas().style.cursor = "pointer";
    };

    map.on("click", FILL_LAYER_ID, handleClick);
    map.on("mousemove", FILL_LAYER_ID, handleMouseMove);
    map.on("mouseenter", FILL_LAYER_ID, handlePointerMove);
    map.on("mouseleave", FILL_LAYER_ID, handleMouseLeave);

    return () => {
      map.off("click", FILL_LAYER_ID, handleClick);
      map.off("mousemove", FILL_LAYER_ID, handleMouseMove);
      map.off("mouseenter", FILL_LAYER_ID, handlePointerMove);
      map.off("mouseleave", FILL_LAYER_ID, handleMouseLeave);
    };
  }, [
    map,
    geofences,
    onGeofenceClick,
    onGeofenceHover,
  ]);

  return null;
}
