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

export type VehicleStatus =
  | "moving"
  | "idle"
  | "stopped"
  | "maintenance"
  | "offline"
  | "dispatched"
  | "delayed"
  | "unknown";

export interface VehiclePosition {
  longitude: number;
  latitude: number;
}

export interface FleetVehicleMarker {
  id: string;
  registration: string;
  position: VehiclePosition;
  heading?: number;
  speedKph?: number;
  status: VehicleStatus;
  recordedAt: string;
  vehicleType?: string;
  driverId?: string;
  driverName?: string;
  routeId?: string;
  batteryLevel?: number;
  fuelLevel?: number;
  tenantId?: string;
}

export interface VehicleMarkersLayerProps {
  map: MapLibreMap;
  vehicles: FleetVehicleMarker[];
  visible?: boolean;
  selectedVehicleId?: string | null;
  showLabels?: boolean;
  showDirection?: boolean;
  cluster?: boolean;
  clusterRadius?: number;
  clusterMaxZoom?: number;
  staleAfterSeconds?: number;
  onVehicleClick?: (vehicle: FleetVehicleMarker) => void;
  onVehicleHover?: (
    vehicle: FleetVehicleMarker | null,
  ) => void;
}

const SOURCE_ID = "driveoptima-vehicles";
const CIRCLE_LAYER_ID = "driveoptima-vehicles-circles";
const SYMBOL_LAYER_ID = "driveoptima-vehicles-symbols";
const CLUSTER_LAYER_ID = "driveoptima-vehicles-clusters";
const CLUSTER_COUNT_LAYER_ID = "driveoptima-vehicles-cluster-count";

const VEHICLE_COLORS: Record<VehicleStatus, string> = {
  moving: "#16A34A",
  idle: "#0EA5E9",
  stopped: "#64748B",
  maintenance: "#D97706",
  offline: "#DC2626",
  dispatched: "#2563EB",
  delayed: "#EA580C",
  unknown: "#94A3B8",
};

function isValidPosition(
  position: VehiclePosition,
): boolean {
  return (
    Number.isFinite(position.longitude) &&
    Number.isFinite(position.latitude) &&
    position.longitude >= -180 &&
    position.longitude <= 180 &&
    position.latitude >= -90 &&
    position.latitude <= 90
  );
}

function isValidVehicle(
  vehicle: FleetVehicleMarker,
): boolean {
  return (
    vehicle.id.trim().length > 0 &&
    vehicle.registration.trim().length > 0 &&
    isValidPosition(vehicle.position) &&
    (vehicle.heading === undefined ||
      (Number.isFinite(vehicle.heading) &&
        vehicle.heading >= 0 &&
        vehicle.heading <= 360)) &&
    (vehicle.speedKph === undefined ||
      (Number.isFinite(vehicle.speedKph) &&
        vehicle.speedKph >= 0)) &&
    Number.isFinite(Date.parse(vehicle.recordedAt)) &&
    (vehicle.batteryLevel === undefined ||
      (Number.isFinite(vehicle.batteryLevel) &&
        vehicle.batteryLevel >= 0 &&
        vehicle.batteryLevel <= 100)) &&
    (vehicle.fuelLevel === undefined ||
      (Number.isFinite(vehicle.fuelLevel) &&
        vehicle.fuelLevel >= 0 &&
        vehicle.fuelLevel <= 100))
  );
}

function toFeatureCollection(
  vehicles: FleetVehicleMarker[],
  showLabels: boolean,
  staleAfterSeconds: number,
): FeatureCollection<Point, Record<string, unknown>> {
  const now = Date.now();

  const features: Feature<
    Point,
    Record<string, unknown>
  >[] = vehicles
    .filter(isValidVehicle)
    .map((vehicle) => {
      const recordedAt = Date.parse(vehicle.recordedAt);
      const ageSeconds = Math.max(
        0,
        (now - recordedAt) / 1000,
      );

      const isStale = ageSeconds > staleAfterSeconds;

      return {
        type: "Feature",
        id: vehicle.id,
        geometry: {
          type: "Point",
          coordinates: [
            vehicle.position.longitude,
            vehicle.position.latitude,
          ],
        },
        properties: {
          id: vehicle.id,
          registration: vehicle.registration,
          status: vehicle.status,
          color: isStale
            ? VEHICLE_COLORS.offline
            : VEHICLE_COLORS[vehicle.status],
          heading: vehicle.heading ?? 0,
          speedKph: vehicle.speedKph ?? 0,
          recordedAt: vehicle.recordedAt,
          ageSeconds,
          isStale,
          label: showLabels
            ? vehicle.registration
            : "",
          vehicleType: vehicle.vehicleType ?? "",
          driverId: vehicle.driverId ?? "",
          driverName: vehicle.driverName ?? "",
          routeId: vehicle.routeId ?? "",
          batteryLevel: vehicle.batteryLevel ?? -1,
          fuelLevel: vehicle.fuelLevel ?? -1,
          tenantId: vehicle.tenantId ?? "",
        },
      };
    });

  return {
    type: "FeatureCollection",
    features,
  };
}

function installLayers(
  map: MapLibreMap,
  showDirection: boolean,
  cluster: boolean,
  clusterRadius: number,
  clusterMaxZoom: number,
): void {
  if (!map.getSource(SOURCE_ID)) {
    map.addSource(SOURCE_ID, {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
      cluster,
      clusterRadius,
      clusterMaxZoom,
      promoteId: "id",
    });
  }

  if (!map.getLayer(CLUSTER_LAYER_ID)) {
    const clusterLayer: CircleLayerSpecification = {
      id: CLUSTER_LAYER_ID,
      type: "circle",
      source: SOURCE_ID,
      filter: ["has", "point_count"],
      paint: {
        "circle-color": [
          "step",
          ["get", "point_count"],
          "#2563EB",
          10,
          "#0EA5E9",
          30,
          "#D97706",
          75,
          "#DC2626",
        ],
        "circle-radius": [
          "step",
          ["get", "point_count"],
          17,
          10,
          21,
          30,
          26,
          75,
          32,
        ],
        "circle-stroke-width": 2,
        "circle-stroke-color": "#FFFFFF",
        "circle-opacity": 0.92,
      },
    };

    map.addLayer(clusterLayer);
  }

  if (!map.getLayer(CLUSTER_COUNT_LAYER_ID)) {
    const clusterCountLayer: SymbolLayerSpecification = {
      id: CLUSTER_COUNT_LAYER_ID,
      type: "symbol",
      source: SOURCE_ID,
      filter: ["has", "point_count"],
      layout: {
        "text-field": ["get", "point_count_abbreviated"],
        "text-font": ["Open Sans Bold"],
        "text-size": 12,
      },
      paint: {
        "text-color": "#FFFFFF",
      },
    };

    map.addLayer(clusterCountLayer);
  }

  if (!map.getLayer(CIRCLE_LAYER_ID)) {
    const vehicleCircleLayer: CircleLayerSpecification = {
      id: CIRCLE_LAYER_ID,
      type: "circle",
      source: SOURCE_ID,
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-radius": [
          "case",
          ["boolean", ["feature-state", "selected"], false],
          10,
          7,
        ],
        "circle-color": [
          "coalesce",
          ["get", "color"],
          "#2563EB",
        ],
        "circle-stroke-color": "#FFFFFF",
        "circle-stroke-width": 2,
        "circle-opacity": 0.98,
      },
    };

    map.addLayer(vehicleCircleLayer);
  }

  if (!map.getLayer(SYMBOL_LAYER_ID)) {
    const symbolLayer: SymbolLayerSpecification = {
      id: SYMBOL_LAYER_ID,
      type: "symbol",
      source: SOURCE_ID,
      filter: ["!", ["has", "point_count"]],
      layout: {
        "icon-image": "car-15",
        "icon-size": 1.1,
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "icon-rotate": showDirection
          ? ["get", "heading"]
          : 0,
        "icon-rotation-alignment": "map",
        "text-field": ["get", "label"],
        "text-size": 10,
        "text-offset": [0, 1.8],
        "text-anchor": "top",
        "text-optional": true,
      },
      paint: {
        "text-color": "#0F172A",
        "text-halo-color": "#FFFFFF",
        "text-halo-width": 1.5,
      },
    };

    map.addLayer(symbolLayer);
  }
}

function setVisibility(
  map: MapLibreMap,
  visible: boolean,
): void {
  const layers = [
    CLUSTER_LAYER_ID,
    CLUSTER_COUNT_LAYER_ID,
    CIRCLE_LAYER_ID,
    SYMBOL_LAYER_ID,
  ];

  layers.forEach((layerId) => {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(
        layerId,
        "visibility",
        visible ? "visible" : "none",
      );
    }
  });
}

export function VehicleMarkersLayer({
  map,
  vehicles,
  visible = true,
  selectedVehicleId = null,
  showLabels = true,
  showDirection = true,
  cluster = true,
  clusterRadius = 50,
  clusterMaxZoom = 14,
  staleAfterSeconds = 120,
  onVehicleClick,
  onVehicleHover,
}: VehicleMarkersLayerProps): null {
  const featureCollection = useMemo(
    () =>
      toFeatureCollection(
        vehicles,
        showLabels,
        staleAfterSeconds,
      ),
    [vehicles, showLabels, staleAfterSeconds],
  );

  useEffect(() => {
    if (!map) {
      return;
    }

    const updateLayer = () => {
      installLayers(
        map,
        showDirection,
        cluster,
        clusterRadius,
        clusterMaxZoom,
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
    showDirection,
    cluster,
    clusterRadius,
    clusterMaxZoom,
  ]);

  useEffect(() => {
    if (!map || !map.isStyleLoaded()) {
      return;
    }

    if (!map.getLayer(CIRCLE_LAYER_ID)) {
      return;
    }

    vehicles.filter(isValidVehicle).forEach((vehicle) => {
      map.setFeatureState(
        {
          source: SOURCE_ID,
          id: vehicle.id,
        },
        {
          selected: vehicle.id === selectedVehicleId,
        },
      );
    });
  }, [map, vehicles, selectedVehicleId]);

  useEffect(() => {
    if (!map) {
      return;
    }

    const findVehicle = (
      featureId: string | number | undefined,
    ): FleetVehicleMarker | undefined => {
      if (featureId === undefined) {
        return undefined;
      }

      return vehicles.find(
        (vehicle) => vehicle.id === String(featureId),
      );
    };

    const handleClick = (
      event: maplibregl.MapLayerMouseEvent,
    ) => {
      const feature = event.features?.[0];

      if (!feature) {
        return;
      }

      if (feature.properties?.cluster_id !== undefined) {
        const source = map.getSource(SOURCE_ID);

        if (source?.type === "geojson") {
          const clusterId = Number(
            feature.properties.cluster_id,
          );

          source.getClusterExpansionZoom(
            clusterId,
            (error, zoom) => {
              if (error || zoom === undefined) {
                return;
              }

              const coordinates = feature.geometry;

              if (coordinates.type === "Point") {
                map.easeTo({
                  center: coordinates.coordinates as [
                    number,
                    number,
                  ],
                  zoom,
                });
              }
            },
          );
        }

        return;
      }

      const vehicle = findVehicle(feature.id);

      if (vehicle) {
        onVehicleClick?.(vehicle);
      }
    };

    const handleMouseMove = (
      event: maplibregl.MapLayerMouseEvent,
    ) => {
      const feature = event.features?.[0];

      onVehicleHover?.(
        feature && feature.properties?.cluster_id === undefined
          ? findVehicle(feature.id) ?? null
          : null,
      );
    };

    const handleMouseEnter = () => {
      map.getCanvas().style.cursor = "pointer";
    };

    const handleMouseLeave = () => {
      map.getCanvas().style.cursor = "";
      onVehicleHover?.(null);
    };

    map.on("click", CIRCLE_LAYER_ID, handleClick);
    map.on("mousemove", CIRCLE_LAYER_ID, handleMouseMove);
    map.on("mouseenter", CIRCLE_LAYER_ID, handleMouseEnter);
    map.on("mouseleave", CIRCLE_LAYER_ID, handleMouseLeave);

    map.on("click", CLUSTER_LAYER_ID, handleClick);
    map.on("mouseenter", CLUSTER_LAYER_ID, handleMouseEnter);
    map.on("mouseleave", CLUSTER_LAYER_ID, handleMouseLeave);

    return () => {
      map.off("click", CIRCLE_LAYER_ID, handleClick);
      map.off("mousemove", CIRCLE_LAYER_ID, handleMouseMove);
      map.off("mouseenter", CIRCLE_LAYER_ID, handleMouseEnter);
      map.off("mouseleave", CIRCLE_LAYER_ID, handleMouseLeave);

      map.off("click", CLUSTER_LAYER_ID, handleClick);
      map.off("mouseenter", CLUSTER_LAYER_ID, handleMouseEnter);
      map.off("mouseleave", CLUSTER_LAYER_ID, handleMouseLeave);
    };
  }, [
    map,
    vehicles,
    onVehicleClick,
    onVehicleHover,
  ]);

  return null;
}
