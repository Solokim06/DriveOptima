import { useMemo, useState } from "react";
import {
  Activity,
  Battery,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock3,
  Fuel,
  Gauge,
  Search,
  Truck,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from "lucide-react";

import type { CommandVehicle } from "../hooks/useCommandCenterData";

interface VehicleStatusStripProps {
  vehicles: CommandVehicle[];
  selectedVehicleId: string | null;
  onSelectVehicle: (vehicleId: string | null) => void;
}

type VehicleStatusCategory =
  | "active"
  | "available"
  | "maintenance"
  | "offline"
  | "other";

function getVehicleCategory(status: string): VehicleStatusCategory {
  switch (status.toLowerCase()) {
    case "active":
    case "in_transit":
    case "on_trip":
    case "in_use":
      return "active";

    case "available":
    case "idle":
    case "ready":
      return "available";

    case "maintenance":
    case "under_maintenance":
    case "service":
      return "maintenance";

    case "offline":
    case "inactive":
    case "disconnected":
      return "offline";

    default:
      return "other";
  }
}

const STATUS_STYLES: Record<
  VehicleStatusCategory,
  {
    label: string;
    dot: string;
    badge: string;
    icon: typeof CheckCircle2;
  }
> = {
  active: {
    label: "Active",
    dot: "bg-emerald-500",
    badge:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
    icon: Activity,
  },
  available: {
    label: "Available",
    dot: "bg-blue-500",
    badge:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400",
    icon: CheckCircle2,
  },
  maintenance: {
    label: "Maintenance",
    dot: "bg-amber-500",
    badge:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
    icon: Wrench,
  },
  offline: {
    label: "Offline",
    dot: "bg-slate-400",
    badge:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    icon: WifiOff,
  },
  other: {
    label: "Other",
    dot: "bg-violet-500",
    badge:
      "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-400",
    icon: CircleAlert,
  },
};

function formatLastUpdate(value?: string | null): string {
  if (!value) {
    return "Update unavailable";
  }

  const timestamp = new Date(value).getTime();

  if (!Number.isFinite(timestamp)) {
    return "Update unavailable";
  }

  const difference = Math.max(0, Date.now() - timestamp);
  const minutes = Math.floor(difference / 60_000);

  if (minutes < 1) {
    return "Updated just now";
  }

  if (minutes < 60) {
    return `Updated ${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `Updated ${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  return `Updated ${days}d ago`;
}

function formatMetric(
  value?: number | null,
  suffix = "",
): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }

  return `${value.toLocaleString(undefined, {
    maximumFractionDigits: 1,
  })}${suffix}`;
}

export default function VehicleStatusStrip({
  vehicles,
  selectedVehicleId,
  onSelectVehicle,
}: VehicleStatusStripProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    VehicleStatusCategory | "all"
  >("all");

  const counts = useMemo(() => {
    const result: Record<VehicleStatusCategory, number> = {
      active: 0,
      available: 0,
      maintenance: 0,
      offline: 0,
      other: 0,
    };

    for (const vehicle of vehicles) {
      result[getVehicleCategory(vehicle.status)] += 1;
    }

    return result;
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return vehicles.filter((vehicle) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        [
          vehicle.registrationNumber,
          vehicle.make,
          vehicle.model,
          vehicle.driverName,
          vehicle.status,
        ]
          .filter(Boolean)
          .some((value) =>
            value!.toLowerCase().includes(normalizedSearch),
          );

      const matchesStatus =
        statusFilter === "all" ||
        getVehicleCategory(vehicle.status) === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [vehicles, search, statusFilter]);

  const statusFilters: Array<{
    value: VehicleStatusCategory | "all";
    label: string;
    count: number;
  }> = [
    { value: "all", label: "All vehicles", count: vehicles.length },
    { value: "active", label: "Active", count: counts.active },
    { value: "available", label: "Available", count: counts.available },
    {
      value: "maintenance",
      label: "Maintenance",
      count: counts.maintenance,
    },
    { value: "offline", label: "Offline", count: counts.offline },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-50 p-2.5 dark:bg-cyan-950/40">
            <Truck className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Fleet vehicle status
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Operational status reported by the fleet service
            </p>
          </div>
        </div>

        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {vehicles.length} vehicles
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-xs text-emerald-700 dark:text-emerald-400">
              Active
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
            {counts.active}
          </p>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 dark:border-blue-900/40 dark:bg-blue-950/20">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            <span className="text-xs text-blue-700 dark:text-blue-400">
              Available
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-blue-800 dark:text-blue-300">
            {counts.available}
          </p>
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-3 dark:border-amber-900/40 dark:bg-amber-950/20">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span className="text-xs text-amber-700 dark:text-amber-400">
              Maintenance
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-amber-800 dark:text-amber-300">
            {counts.maintenance}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-slate-400" />
            <span className="text-xs text-slate-600 dark:text-slate-400">
              Offline
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-slate-800 dark:text-slate-200">
            {counts.offline}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => setStatusFilter(filter.value)}
              aria-pressed={statusFilter === filter.value}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                statusFilter === filter.value
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
              }`}
            >
              {filter.label}
              <span className="ml-1.5 opacity-70">
                {filter.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search registration or driver..."
            aria-label="Search vehicles"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear vehicle search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {filteredVehicles.length === 0 ? (
        <div className="mt-5 flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 text-center dark:border-slate-800">
          <Truck className="h-7 w-7 text-slate-300 dark:text-slate-600" />

          <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-300">
            No matching vehicles
          </p>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Try another registration, driver, or status filter.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {filteredVehicles.map((vehicle) => {
            const category = getVehicleCategory(vehicle.status);
            const statusStyle = STATUS_STYLES[category];
            const StatusIcon = statusStyle.icon;
            const isSelected = vehicle.id === selectedVehicleId;

            return (
              <button
                key={vehicle.id}
                type="button"
                onClick={() => onSelectVehicle(vehicle.id)}
                aria-pressed={isSelected}
                className={`group rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  isSelected
                    ? "border-blue-400 bg-blue-50/50 shadow-sm dark:border-blue-700 dark:bg-blue-950/20"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-700"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-xl bg-slate-100 p-2.5 dark:bg-slate-800">
                      <Truck className="h-5 w-5 text-slate-600 dark:text-slate-300" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900 dark:text-white">
                        {vehicle.registrationNumber}
                      </p>

                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {[vehicle.make, vehicle.model]
                          .filter(Boolean)
                          .join(" ") || "Vehicle details unavailable"}
                      </p>
                    </div>
                  </div>

                  <ChevronRight
                    className={`h-4 w-4 shrink-0 transition ${
                      isSelected
                        ? "text-blue-600"
                        : "text-slate-300 group-hover:translate-x-0.5 group-hover:text-slate-500"
                    }`}
                  />
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${statusStyle.badge}`}
                  >
                    <StatusIcon className="h-3 w-3" />
                    {vehicle.status.replaceAll("_", " ")}
                  </span>

                  <span className="text-[10px] text-slate-400">
                    {formatLastUpdate(vehicle.lastPositionAt)}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <Gauge className="h-3 w-3" />
                      Speed
                    </div>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {formatMetric(vehicle.speedKph, " km/h")}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      {typeof vehicle.batteryLevelPercent === "number" ? (
                        <Battery className="h-3 w-3" />
                      ) : (
                        <Fuel className="h-3 w-3" />
                      )}
                      {typeof vehicle.batteryLevelPercent === "number"
                        ? "Battery"
                        : "Fuel"}
                    </div>

                    <p className="mt-1 text-sm font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {typeof vehicle.batteryLevelPercent === "number"
                        ? formatMetric(vehicle.batteryLevelPercent, "%")
                        : formatMetric(vehicle.fuelLevelPercent, "%")}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                  <span className="flex min-w-0 items-center gap-1.5 truncate text-slate-500 dark:text-slate-400">
                    <Wifi className="h-3.5 w-3.5 shrink-0" />
                    {vehicle.driverName || "No driver assigned"}
                  </span>

                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${statusStyle.dot}`}
                    title={statusStyle.label}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        <p className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <Clock3 className="h-3.5 w-3.5" />
          Position update timestamps are supplied by the fleet service.
        </p>

        {selectedVehicleId && (
          <button
            type="button"
            onClick={() => onSelectVehicle(null)}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            Clear selection
          </button>
        )}
      </div>
    </section>
  );
}
