import { useMemo } from "react";
import {
  AlertCircle,
  Crosshair,
  MapPin,
  Navigation,
  Radio,
  Truck,
} from "lucide-react";

import type {
  CommandTrip,
  CommandVehicle,
} from "../hooks/useCommandCenterData";

interface FleetMapPanelProps {
  vehicles: CommandVehicle[];
  activeTrips: CommandTrip[];
  selectedVehicleId: string | null;
  onSelectVehicle: (vehicleId: string | null) => void;
}

interface LocatedVehicle {
  vehicle: CommandVehicle;
  latitude: number;
  longitude: number;
  x: number;
  y: number;
}

function hasValidCoordinates(
  vehicle: CommandVehicle,
): vehicle is CommandVehicle & {
  latitude: number;
  longitude: number;
} {
  return (
    typeof vehicle.latitude === "number" &&
    Number.isFinite(vehicle.latitude) &&
    vehicle.latitude >= -90 &&
    vehicle.latitude <= 90 &&
    typeof vehicle.longitude === "number" &&
    Number.isFinite(vehicle.longitude) &&
    vehicle.longitude >= -180 &&
    vehicle.longitude <= 180
  );
}

function getVehicleStatusClass(status: string): string {
  switch (status.toLowerCase()) {
    case "active":
    case "in_transit":
    case "on_trip":
      return "bg-emerald-500";

    case "available":
    case "idle":
    case "ready":
      return "bg-blue-500";

    case "maintenance":
    case "under_maintenance":
      return "bg-amber-500";

    case "offline":
    case "inactive":
      return "bg-slate-400";

    default:
      return "bg-violet-500";
  }
}

function formatCoordinate(value: number): string {
  return value.toFixed(5);
}

function formatPositionTime(value?: string | null): string {
  if (!value) {
    return "Position time unavailable";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Position time unavailable";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function projectCoordinates(
  vehicles: Array<
    CommandVehicle & {
      latitude: number;
      longitude: number;
    }
  >,
): LocatedVehicle[] {
  if (vehicles.length === 0) {
    return [];
  }

  const latitudes = vehicles.map((vehicle) => vehicle.latitude);
  const longitudes = vehicles.map((vehicle) => vehicle.longitude);

  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);

  const latitudeRange = maxLatitude - minLatitude;
  const longitudeRange = maxLongitude - minLongitude;

  const padding = 12;
  const usableSpace = 100 - padding * 2;

  return vehicles.map((vehicle) => {
    const x =
      longitudeRange === 0
        ? 50
        : padding +
          ((vehicle.longitude - minLongitude) / longitudeRange) *
            usableSpace;

    const y =
      latitudeRange === 0
        ? 50
        : 100 -
          padding -
          ((vehicle.latitude - minLatitude) / latitudeRange) *
            usableSpace;

    return {
      vehicle,
      latitude: vehicle.latitude,
      longitude: vehicle.longitude,
      x,
      y,
    };
  });
}

export default function FleetMapPanel({
  vehicles,
  activeTrips,
  selectedVehicleId,
  onSelectVehicle,
}: FleetMapPanelProps) {
  const locatedVehicles = useMemo(
    () => projectCoordinates(vehicles.filter(hasValidCoordinates)),
    [vehicles],
  );

  const vehiclesWithoutLocation = useMemo(
    () => vehicles.filter((vehicle) => !hasValidCoordinates(vehicle)),
    [vehicles],
  );

  const selectedVehicle = vehicles.find(
    (vehicle) => vehicle.id === selectedVehicleId,
  );

  const selectedPosition = locatedVehicles.find(
    (item) => item.vehicle.id === selectedVehicleId,
  );

  const tripByVehicleId = useMemo(() => {
    const tripMap = new Map<string, CommandTrip>();

    for (const trip of activeTrips) {
      if (trip.vehicleId) {
        tripMap.set(trip.vehicleId, trip);
      }
    }

    return tripMap;
  }, [activeTrips]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-2.5 dark:bg-blue-950/40">
            <Navigation className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Fleet location overview
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              GPS positions reported by connected vehicles
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <Radio className="h-3.5 w-3.5 text-emerald-500" />
          {locatedVehicles.length} located
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 border-b border-slate-100 p-4 dark:border-slate-800 xl:border-b-0 xl:border-r">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Vehicle coordinate distribution
            </p>

            {selectedVehicle && (
              <button
                type="button"
                onClick={() => onSelectVehicle(null)}
                className="text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
              >
                Clear selection
              </button>
            )}
          </div>

          <div
            className="relative min-h-[340px] overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
            aria-label="Fleet GPS coordinate distribution plot"
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-70"
              aria-hidden="true"
              style={{
                backgroundImage:
                  "linear-gradient(to right, rgba(148,163,184,0.15) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.15) 1px, transparent 1px)",
                backgroundSize: "36px 36px",
              }}
            />

            {locatedVehicles.length === 0 ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                <div className="rounded-2xl bg-white p-4 shadow-sm dark:bg-slate-800">
                  <MapPin className="h-8 w-8 text-slate-400" />
                </div>

                <h3 className="mt-4 font-semibold text-slate-800 dark:text-slate-200">
                  No GPS positions available
                </h3>

                <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  Vehicle markers will appear when the fleet service supplies
                  valid latitude and longitude coordinates. No locations are
                  inferred or fabricated.
                </p>
              </div>
            ) : (
              <>
                <div className="absolute left-3 top-3 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1.5 text-[10px] font-medium text-slate-500 shadow-sm dark:border-slate-700 dark:bg-slate-950/90 dark:text-slate-400">
                  Coordinate plot · Not a geographic basemap
                </div>

                <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1.5 text-[10px] text-slate-500 shadow-sm dark:border-slate-700 dark:bg-slate-950/90 dark:text-slate-400">
                  <Crosshair className="h-3 w-3" />
                  Relative GPS distribution
                </div>

                {locatedVehicles.map((item) => {
                  const isSelected =
                    item.vehicle.id === selectedVehicleId;
                  const trip = tripByVehicleId.get(item.vehicle.id);

                  return (
                    <button
                      key={item.vehicle.id}
                      type="button"
                      onClick={() => onSelectVehicle(item.vehicle.id)}
                      title={`${item.vehicle.registrationNumber} — ${item.vehicle.status}`}
                      aria-label={`Select vehicle ${item.vehicle.registrationNumber}`}
                      aria-pressed={isSelected}
                      className={`group absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-lg p-1.5 transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        isSelected
                          ? "scale-110"
                          : "hover:scale-105"
                      }`}
                      style={{
                        left: `${item.x}%`,
                        top: `${item.y}%`,
                      }}
                    >
                      <span
                        className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-white shadow-lg transition dark:border-slate-900 ${
                          isSelected
                            ? "bg-blue-700 ring-4 ring-blue-500/20"
                            : getVehicleStatusClass(item.vehicle.status)
                        }`}
                      >
                        <Truck className="h-4 w-4" />

                        {trip && (
                          <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white bg-amber-400 dark:border-slate-900" />
                        )}
                      </span>

                      <span
                        className={`max-w-32 truncate rounded-md border px-2 py-1 text-[10px] font-semibold shadow-sm ${
                          isSelected
                            ? "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200"
                            : "border-slate-200 bg-white/95 text-slate-700 dark:border-slate-700 dark:bg-slate-950/95 dark:text-slate-200"
                        }`}
                      >
                        {item.vehicle.registrationNumber}
                      </span>
                    </button>
                  );
                })}
              </>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
            {[
              { label: "Active", className: "bg-emerald-500" },
              { label: "Available", className: "bg-blue-500" },
              { label: "Maintenance", className: "bg-amber-500" },
              { label: "Offline", className: "bg-slate-400" },
            ].map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400"
              >
                <span
                  className={`h-2 w-2 rounded-full ${item.className}`}
                />
                {item.label}
              </span>
            ))}
          </div>
        </div>

        <aside className="min-w-0 p-4">
          <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Vehicle details
          </h3>

          {selectedVehicle ? (
            <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <p className="font-semibold text-slate-900 dark:text-white">
                  {selectedVehicle.registrationNumber}
                </p>
              </div>

              {(selectedVehicle.make || selectedVehicle.model) && (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {[selectedVehicle.make, selectedVehicle.model]
                    .filter(Boolean)
                    .join(" ")}
                </p>
              )}

              <div className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    Status
                  </span>
                  <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">
                    {selectedVehicle.status.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">
                    Driver
                  </span>
                  <span className="text-right font-medium text-slate-800 dark:text-slate-200">
                    {selectedVehicle.driverName || "Not assigned"}
                  </span>
                </div>

                {selectedPosition ? (
                  <>
                    <div className="border-t border-blue-200/70 pt-3 dark:border-blue-800/50">
                      <p className="mb-2 font-semibold text-slate-700 dark:text-slate-300">
                        Reported coordinates
                      </p>

                      <p className="text-slate-600 dark:text-slate-400">
                        Lat: {formatCoordinate(selectedPosition.latitude)}
                      </p>
                      <p className="mt-1 text-slate-600 dark:text-slate-400">
                        Long: {formatCoordinate(selectedPosition.longitude)}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500 dark:text-slate-400">
                        Last position update
                      </p>
                      <p className="mt-1 font-medium text-slate-700 dark:text-slate-300">
                        {formatPositionTime(selectedVehicle.lastPositionAt)}
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="rounded-lg bg-white/80 p-3 text-slate-600 dark:bg-slate-900/80 dark:text-slate-400">
                    <AlertCircle className="mb-1 h-4 w-4" />
                    No valid GPS coordinates are available for this vehicle.
                  </div>
                )}

                {(() => {
                  const trip = tripByVehicleId.get(selectedVehicle.id);

                  return trip ? (
                    <div className="border-t border-blue-200/70 pt-3 dark:border-blue-800/50">
                      <p className="text-slate-500 dark:text-slate-400">
                        Active trip
                      </p>
                      <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">
                        {trip.reference}
                      </p>
                      <p className="mt-1 text-slate-500 dark:text-slate-400">
                        {trip.origin} → {trip.destination}
                      </p>
                    </div>
                  ) : null;
                })()}
              </div>
            </div>
          ) : (
            <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 text-center dark:border-slate-800">
              <MapPin className="h-7 w-7 text-slate-300 dark:text-slate-600" />
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">
                Select a vehicle
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Choose a vehicle marker or a vehicle in the fleet status strip
                to inspect its reported position.
              </p>
            </div>
          )}

          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Location coverage
              </h3>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {vehicles.length > 0
                  ? `${Math.round(
                      (locatedVehicles.length / vehicles.length) * 100,
                    )}%`
                  : "—"}
              </span>
            </div>

            <div
              className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
              role="progressbar"
              aria-label="Vehicles with valid GPS positions"
              aria-valuemin={0}
              aria-valuemax={vehicles.length}
              aria-valuenow={locatedVehicles.length}
            >
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{
                  width:
                    vehicles.length > 0
                      ? `${(locatedVehicles.length / vehicles.length) * 100}%`
                      : "0%",
                }}
              />
            </div>

            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              {locatedVehicles.length} of {vehicles.length} vehicles have
              valid coordinates.
            </p>
          </div>
        </aside>
      </div>

      {vehiclesWithoutLocation.length > 0 && (
        <div className="border-t border-slate-100 px-5 py-3 dark:border-slate-800">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />

            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {vehiclesWithoutLocation.length} vehicle
                {vehiclesWithoutLocation.length === 1 ? "" : "s"} without
                valid GPS coordinates
              </p>

              <div className="mt-2 flex flex-wrap gap-2">
                {vehiclesWithoutLocation.map((vehicle) => (
                  <button
                    key={vehicle.id}
                    type="button"
                    onClick={() => onSelectVehicle(vehicle.id)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-700 dark:hover:text-blue-300"
                  >
                    {vehicle.registrationNumber}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
