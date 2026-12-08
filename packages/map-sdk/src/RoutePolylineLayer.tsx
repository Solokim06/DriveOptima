import { useEffect, useMemo } from "react";
import type {
  Feature,
  FeatureCollection,
  LineString,
} from "geojson";
import type {
  ExpressionSpecification,
  LineLayerSpecification,
  Map as MapLibreMap,
  SymbolLayerSpecification,
} from "maplibre-gl";

export type RouteStatus =
  | "planned"
  | "active"
  | "completed"
  | "delayed"
  | "cancelled";

export interface RouteCoordinate {
  longitude: number;
  latitude: number;
}

export interface FleetRoute {
  id: string;
  name: string;
  coordinates: RouteCoordinate[];
  status: RouteStatus;
  vehicleId?: string;
  driverId?: string;
  distanceMeters?: number;
  estimatedDurationSeconds?: number;
  actualDurationSeconds?: number;
  progress?: number;
  tenantId?: string;
}

export interface RoutePolylineLayerProps {
  map: MapLibreMap;
  routes: FleetRoute[];
  visible?: boolean;
  selectedRouteId?: string | null;
  showDirectionArrows?: boolean;
  lineWidth?: number;
  selectedLineWidth?: number;
  onRouteClick?: (route: FleetRoute) => void;
  onRouteHover?: (route: FleetRoute | null) => void;
}

const SOURCE_ID = "driveoptima-routes";
const LINE_LAYER_ID = "driveoptima-routes-line";
const ARROW_LAYER_ID = "driveoptima-routes-arrows";

const ROUTE_COLORS: Record<RouteStatus, string> = {
  planned: "#64748B",
  active: "#2563EB",
  completed: "#16A34A",
  delayed: "#EA580C",
  cancelled: "#DC2626",
};

function isValidCoordinate(
  coordinate: RouteCoordinate,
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

function isValidRoute(route: FleetRoute): boolean {
  if (
    !route.id.trim() ||
    !route.name.trim() ||
    route.coordinates.length < 2 ||
    !route.coordinates.every(isValidCoordinate)
  ) {
    return false;
  }

  if (
    route.progress !== undefined &&
    (!Number.isFinite(route.progress) ||
      route.progress < 0 ||
      route.progress > 100)
  ) {
    return false;
  }

  if (
    route.distanceMeters !== undefined &&
    (!Number.isFinite(route.distanceMeters) ||
      route.distanceMeters < 0)
  ) {
    return false;
  }

  if (
    route.estimatedDurationSeconds !== undefined &&
    (!Number.isFinite(route.estimatedDurationSeconds) ||
      route.estimatedDurationSeconds < 0)
  ) {
    return false;
  }

  return true;
}

function toFeatureCollection(
  routes: FleetRoute[],
): FeatureCollection<LineString, Record<string, unknown>> {
  const features: Feature<
    LineString,
    Record<string, unknown>
  >[] = routes
    .filter(isValidRoute)
    .map((route) => ({
      type: "Feature",
      id: route.id,
      geometry: {
        type: "LineString",
        coordinates: route.coordinates.map(
          ({ longitude, latitude }) =>
            [longitude, latitude],
        ),
      },
      properties: {
        id: route.id,
        name: route.name,
        status: route.status,
        color: ROUTE_COLORS[route.status],
        vehicleId: route.vehicleId ?? "",
        driverId: route.driverId ?? "",
        distanceMeters: route.distanceMeters ?? 0,
        estimatedDurationSeconds:
          route.estimatedDurationSeconds ?? 0,
        actualDurationSeconds:
          route.actualDurationSeconds ?? 0,
        progress: route.progress ?? 0,
        tenantId: route.tenantId ?? "",
      },
    }));

  return {
    type: "FeatureCollection",
    features,
  };
}

const ROUTE_COLOR_EXPRESSION: ExpressionSpecification = [
  "coalesce",
  ["get", "color"],
  "#2563EB",
];

const ROUTE_WIDTH_EXPRESSION: ExpressionSpecification = [
  "case",
  ["boolean", ["feature-state", "selected"], false],
  7,
  4,
];

function installLayers(
  map: MapLibreMap,
  lineWidth: number,
  selectedLineWidth: number,
  showDirectionArrows: boolean,
): void {
  if (!map.getSource(SOURCE_ID)) {
    map.addSource(SOURCE_ID, {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
      promoteId: "id",
      lineMetrics: true,
    });
  }

  if (!map.getLayer(LINE_LAYER_ID)) {
    const lineLayer: LineLayerSpecification = {
      id: LINE_LAYER_ID,
      type: "line",
      source: SOURCE_ID,
      layout: {
        "line-cap": "round",
        "line-join": "round",
        visibility: "visible",
      },
      paint: {
        "line-color": ROUTE_COLOR_EXPRESSION,
        "line-width": [
          "case",
          ["boolean", ["feature-state", "selected"], false],
          selectedLineWidth,
          lineWidth,
        ],
        "line-opacity": [
          "case",
          ["==", ["get", "status"], "cancelled"],
          0.45,
          0.95,
        ],
        "line-dasharray": [
          "case",
          ["==", ["get", "status"], "planned"],
          ["literal", [2, 2]],
          ["literal", [1, 0]],
        ],
      },
    };

    map.addLayer(lineLayer);
  }

  if (showDirectionArrows && !map.getLayer(ARROW_LAYER_ID)) {
    const arrowLayer: SymbolLayerSpecification = {
      id: ARROW_LAYER_ID,
      type: "symbol",
      source: SOURCE_ID,
      layout: {
        "symbol-placement": "line",
        "symbol-spacing": 120,
        "text-field": "▶",
        "text-size": 11,
        "text-keep-upright": false,
        visibility: "visible",
      },
      paint: {
        "text-color": ROUTE_COLOR_EXPRESSION,
        "text-halo-color": "#FFFFFF",
        "text-halo-width": 1.5,
        "text-opacity": 0.9,
      },
    };

    map.addLayer(arrowLayer);
  }

  if (!showDirectionArrows && map.getLayer(ARROW_LAYER_ID)) {
    map.removeLayer(ARROW_LAYER_ID);
  }
}

function setVisibility(
  map: MapLibreMap,
  visible: boolean,
): void {
  for (const layerId of [LINE_LAYER_ID, ARROW_LAYER_ID]) {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(
        layerId,
        "visibility",
        visible ? "visible" : "none",
      );
    }
  }
}

export function RoutePolylineLayer({
  map,
  routes,
  visible = true,
  selectedRouteId = null,
  showDirectionArrows = true,
  lineWidth = 4,
  selectedLineWidth = 7,
  onRouteClick,
  onRouteHover,
}: RoutePolylineLayerProps): null {
  const featureCollection = useMemo(
    () => toFeatureCollection(routes),
    [routes],
  );

  useEffect(() => {
    if (!map) {
      return;
    }

    const updateLayer = () => {
      installLayers(
        map,
        lineWidth,
        selectedLineWidth,
        showDirectionArrows,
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
    visible,
    lineWidth,
    selectedLineWidth,
    showDirectionArrows,
  ]);

  useEffect(() => {
    if (!map || !map.isStyleLoaded()) {
      return;
    }

    if (!map.getLayer(LINE_LAYER_ID)) {
      return;
    }

    const validRoutes = routes.filter(isValidRoute);

    for (const route of validRoutes) {
      map.setFeatureState(
        {
          source: SOURCE_ID,
          id: route.id,
        },
        {
          selected: route.id === selectedRouteId,
        },
      );
    }
  }, [map, routes, selectedRouteId]);

  useEffect(() => {
    if (!map) {
      return;
    }

    const findRoute = (
      featureId: string | number | undefined,
    ): FleetRoute | undefined => {
      if (featureId === undefined) {
        return undefined;
      }

      return routes.find(
        (route) => route.id === String(featureId),
      );
    };

    const handleClick = (
      event: maplibregl.MapLayerMouseEvent,
    ) => {
      const feature = event.features?.[0];

      if (feature) {
        const route = findRoute(feature.id);

        if (route) {
          onRouteClick?.(route);
        }
      }
    };

    const handleMouseMove = (
      event: maplibregl.MapLayerMouseEvent,
    ) => {
      const feature = event.features?.[0];

      onRouteHover?.(
        feature ? findRoute(feature.id) ?? null : null,
      );
    };

    const handleMouseEnter = () => {
      map.getCanvas().style.cursor = "pointer";
    };

    const handleMouseLeave = () => {
      map.getCanvas().style.cursor = "";
      onRouteHover?.(null);
    };

    map.on("click", LINE_LAYER_ID, handleClick);
    map.on("mousemove", LINE_LAYER_ID, handleMouseMove);
    map.on("mouseenter", LINE_LAYER_ID, handleMouseEnter);
    map.on("mouseleave", LINE_LAYER_ID, handleMouseLeave);

    return () => {
      map.off("click", LINE_LAYER_ID, handleClick);
      map.off("mousemove", LINE_LAYER_ID, handleMouseMove);
      map.off("mouseenter", LINE_LAYER_ID, handleMouseEnter);
      map.off("mouseleave", LINE_LAYER_ID, handleMouseLeave);
    };
  }, [map, routes, onRouteClick, onRouteHover]);

  return null;
}
