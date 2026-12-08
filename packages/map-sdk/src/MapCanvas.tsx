import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import maplibregl from "maplibre-gl";
import type {
  Map as MapLibreMap,
  MapOptions,
  StyleSpecification,
} from "maplibre-gl";

export interface MapCoordinate {
  longitude: number;
  latitude: number;
}

export interface MapViewport {
  center: MapCoordinate;
  zoom: number;
  bearing?: number;
  pitch?: number;
}

export type MapTheme = "light" | "dark" | "satellite";

export interface MapCanvasProps {
  initialViewport?: MapViewport;
  viewport?: MapViewport;
  theme?: MapTheme;
  styleUrl?: string;
  accessToken?: string;
  minZoom?: number;
  maxZoom?: number;
  interactive?: boolean;
  showNavigationControl?: boolean;
  showScaleControl?: boolean;
  showFullscreenControl?: boolean;
  attributionControl?: boolean;
  className?: string;
  mapClassName?: string;
  onMapLoad?: (map: MapLibreMap) => void;
  onViewportChange?: (viewport: MapViewport) => void;
  onMapError?: (error: Error) => void;
  onMapClick?: (coordinate: MapCoordinate) => void;
}

export interface MapCanvasHandle {
  getMap: () => MapLibreMap | null;
  flyTo: (
    viewport: MapViewport,
    duration?: number,
  ) => void;
  fitBounds: (
    coordinates: MapCoordinate[],
    padding?: number,
  ) => void;
  resize: () => void;
}

const DEFAULT_VIEWPORT: MapViewport = {
  center: {
    longitude: 36.8219,
    latitude: -1.2921,
  },
  zoom: 5,
  bearing: 0,
  pitch: 0,
};

const DEFAULT_STYLES: Record<MapTheme, string> = {
  light: "https://tiles.openfreemap.org/styles/liberty",
  dark: "https://tiles.openfreemap.org/styles/dark",
  satellite: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
};

function isValidCoordinate(
  coordinate: MapCoordinate,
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

function isValidViewport(viewport: MapViewport): boolean {
  return (
    isValidCoordinate(viewport.center) &&
    Number.isFinite(viewport.zoom) &&
    viewport.zoom >= 0 &&
    viewport.zoom <= 24 &&
    (viewport.bearing === undefined ||
      Number.isFinite(viewport.bearing)) &&
    (viewport.pitch === undefined ||
      (Number.isFinite(viewport.pitch) &&
        viewport.pitch >= 0 &&
        viewport.pitch <= 85))
  );
}

function toMapViewport(
  map: MapLibreMap,
): MapViewport {
  const center = map.getCenter();

  return {
    center: {
      longitude: center.lng,
      latitude: center.lat,
    },
    zoom: map.getZoom(),
    bearing: map.getBearing(),
    pitch: map.getPitch(),
  };
}

function getStyle(
  theme: MapTheme,
  styleUrl?: string,
): string | StyleSpecification {
  return styleUrl ?? DEFAULT_STYLES[theme];
}

export const MapCanvas = forwardRef<
  MapCanvasHandle,
  MapCanvasProps
>(function MapCanvas(
  {
    initialViewport = DEFAULT_VIEWPORT,
    viewport,
    theme = "light",
    styleUrl,
    accessToken,
    minZoom = 2,
    maxZoom = 20,
    interactive = true,
    showNavigationControl = true,
    showScaleControl = true,
    showFullscreenControl = false,
    attributionControl = true,
    className = "",
    mapClassName = "",
    onMapLoad,
    onViewportChange,
    onMapError,
    onMapClick,
  },
  forwardedRef,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const callbacksRef = useRef({
    onMapLoad,
    onViewportChange,
    onMapError,
    onMapClick,
  });

  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    callbacksRef.current = {
      onMapLoad,
      onViewportChange,
      onMapError,
      onMapClick,
    };
  }, [
    onMapLoad,
    onViewportChange,
    onMapError,
    onMapClick,
  ]);

  const flyTo = useCallback(
    (nextViewport: MapViewport, duration = 1200) => {
      const map = mapRef.current;

      if (!map || !isValidViewport(nextViewport)) {
        return;
      }

      map.flyTo({
        center: [
          nextViewport.center.longitude,
          nextViewport.center.latitude,
        ],
        zoom: nextViewport.zoom,
        bearing: nextViewport.bearing ?? 0,
        pitch: nextViewport.pitch ?? 0,
        duration,
        essential: true,
      });
    },
    [],
  );

  const fitBounds = useCallback(
    (
      coordinates: MapCoordinate[],
      padding = 64,
    ) => {
      const map = mapRef.current;

      if (!map || coordinates.length === 0) {
        return;
      }

      const validCoordinates = coordinates.filter(
        isValidCoordinate,
      );

      if (validCoordinates.length === 0) {
        return;
      }

      const bounds = new maplibregl.LngLatBounds();

      validCoordinates.forEach((coordinate) => {
        bounds.extend([
          coordinate.longitude,
          coordinate.latitude,
        ]);
      });

      map.fitBounds(bounds, {
        padding,
        maxZoom: 15,
        duration: 800,
      });
    },
    [],
  );

  const resize = useCallback(() => {
    mapRef.current?.resize();
  }, []);

  useImperativeHandle(
    forwardedRef,
    () => ({
      getMap: () => mapRef.current,
      flyTo,
      fitBounds,
      resize,
    }),
    [flyTo, fitBounds, resize],
  );

  useEffect(() => {
    const container = containerRef.current;

    if (!container || mapRef.current) {
      return;
    }

    if (!isValidViewport(initialViewport)) {
      const error = new Error(
        "MapCanvas received an invalid initial viewport.",
      );

      setMapError(error.message);
      callbacksRef.current.onMapError?.(error);
      return;
    }

    const options: MapOptions = {
      container,
      style: getStyle(theme, styleUrl),
      center: [
        initialViewport.center.longitude,
        initialViewport.center.latitude,
      ],
      zoom: initialViewport.zoom,
      bearing: initialViewport.bearing ?? 0,
      pitch: initialViewport.pitch ?? 0,
      minZoom,
      maxZoom,
      interactive,
      attributionControl,
      renderWorldCopies: true,
      failIfMajorPerformanceCaveat: false,
      ...(accessToken ? { accessToken } : {}),
    };

    let map: MapLibreMap;

    try {
      map = new maplibregl.Map(options);
    } catch (cause) {
      const error =
        cause instanceof Error
          ? cause
          : new Error("Unable to initialize the map.");

      setMapError(error.message);
      callbacksRef.current.onMapError?.(error);
      return;
    }

    mapRef.current = map;

    const handleLoad = () => {
      setMapReady(true);
      setMapError(null);

      if (showNavigationControl) {
        map.addControl(
          new maplibregl.NavigationControl({
            visualizePitch: true,
          }),
          "top-right",
        );
      }

      if (showScaleControl) {
        map.addControl(
          new maplibregl.ScaleControl({
            maxWidth: 120,
            unit: "metric",
          }),
          "bottom-left",
        );
      }

      if (showFullscreenControl) {
        map.addControl(
          new maplibregl.FullscreenControl(),
          "top-right",
        );
      }

      callbacksRef.current.onMapLoad?.(map);
    };

    const handleMoveEnd = () => {
      callbacksRef.current.onViewportChange?.(
        toMapViewport(map),
      );
    };

    const handleClick = (
      event: maplibregl.MapMouseEvent,
    ) => {
      callbacksRef.current.onMapClick?.({
        longitude: event.lngLat.lng,
        latitude: event.lngLat.lat,
      });
    };

    const handleError = (
      event: maplibregl.ErrorEvent,
    ) => {
      const error =
        event.error instanceof Error
          ? event.error
          : new Error("A map rendering error occurred.");

      setMapError(error.message);
      callbacksRef.current.onMapError?.(error);
    };

    map.on("load", handleLoad);
    map.on("moveend", handleMoveEnd);
    map.on("click", handleClick);
    map.on("error", handleError);

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });

    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();

      map.off("load", handleLoad);
      map.off("moveend", handleMoveEnd);
      map.off("click", handleClick);
      map.off("error", handleError);

      map.remove();

      if (mapRef.current === map) {
        mapRef.current = null;
      }

      setMapReady(false);
    };
  }, [
    initialViewport,
    theme,
    styleUrl,
    accessToken,
    minZoom,
    maxZoom,
    interactive,
    showNavigationControl,
    showScaleControl,
    showFullscreenControl,
    attributionControl,
  ]);

  useEffect(() => {
    if (!mapReady || !viewport || !isValidViewport(viewport)) {
      return;
    }

    const map = mapRef.current;

    if (!map) {
      return;
    }

    const currentCenter = map.getCenter();

    const unchanged =
      Math.abs(
        currentCenter.lng - viewport.center.longitude,
      ) < 0.000001 &&
      Math.abs(
        currentCenter.lat - viewport.center.latitude,
      ) < 0.000001 &&
      Math.abs(map.getZoom() - viewport.zoom) < 0.001 &&
      Math.abs(
        map.getBearing() - (viewport.bearing ?? 0),
      ) < 0.01 &&
      Math.abs(
        map.getPitch() - (viewport.pitch ?? 0),
      ) < 0.01;

    if (!unchanged) {
      map.jumpTo({
        center: [
          viewport.center.longitude,
          viewport.center.latitude,
        ],
        zoom: viewport.zoom,
        bearing: viewport.bearing ?? 0,
        pitch: viewport.pitch ?? 0,
      });
    }
  }, [mapReady, viewport]);

  return (
    <div
      className={`relative isolate h-full min-h-[320px] w-full overflow-hidden rounded-xl bg-slate-100 ${className}`}
      data-driveoptima-map="true"
      data-map-ready={mapReady}
    >
      <div
        ref={containerRef}
        className={`absolute inset-0 h-full w-full ${mapClassName}`}
        aria-label="Interactive DriveOptima fleet map"
        role="application"
      />

      {mapError && (
        <div
          className="absolute inset-x-3 top-3 z-20 rounded-lg border border-red-200 bg-white/95 px-4 py-3 text-sm text-red-700 shadow-lg backdrop-blur"
          role="alert"
        >
          <p className="font-semibold">
            Map unavailable
          </p>
          <p className="mt-1 break-words">
            {mapError}
          </p>
        </div>
      )}

      {!mapReady && !mapError && (
        <div
          className="absolute inset-0 z-10 flex items-center justify-center bg-slate-100/90 backdrop-blur-sm"
          aria-live="polite"
        >
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
            <span
              className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600"
              aria-hidden="true"
            />
            <span className="text-sm font-medium text-slate-600">
              Loading fleet map...
            </span>
          </div>
        </div>
      )}
    </div>
  );
});

MapCanvas.displayName = "MapCanvas";
