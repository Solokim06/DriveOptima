import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowDownUp,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Filter,
  Navigation,
  Route,
  Search,
  ShieldAlert,
  Truck,
  XCircle
} from "lucide-react";

export type AssignedRouteStatus =
  | "assigned"
  | "accepted"
  | "scheduled"
  | "in_progress"
  | "completed"
  | "delayed"
  | "cancelled"
  | "failed";

export type AssignedRoutePriority =
  | "low"
  | "normal"
  | "high"
  | "urgent";

export interface AssignedRouteStop {
  id: string;
  name: string;
  address?: string | null;
  sequence: number;
  status:
    | "pending"
    | "arrived"
    | "completed"
    | "skipped"
    | "failed";
  scheduledArrival?: string | null;
  actualArrival?: string | null;
  completedAt?: string | null;
}

export interface DriverAssignedRoute {
  id: string;
  routeNumber: string;
  name: string;

  status: AssignedRouteStatus;
  priority?: AssignedRoutePriority;

  origin: string;
  destination: string;

  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  actualStart?: string | null;
  actualEnd?: string | null;

  estimatedDistanceKm?: number | null;
  actualDistanceKm?: number | null;

  estimatedDurationMinutes?: number | null;
  actualDurationMinutes?: number | null;

  completedStops: number;
  totalStops: number;

  completedDeliveries?: number;
  totalDeliveries?: number;

  vehicleRegistration?: string | null;
  vehicleId?: string | null;

  shipmentReference?: string | null;

  assignedAt?: string | null;
  acceptedAt?: string | null;

  delayMinutes?: number | null;
  exceptionCount?: number;

  routeCompliancePercent?: number | null;
  fuelUsedLitres?: number | null;

  stops?: AssignedRouteStop[];

  notes?: string | null;
}

export interface DriverAssignedRoutesTableProps {
  routes: DriverAssignedRoute[];
  isLoading?: boolean;
  error?: string | null;

  onRefresh?: () => void;
  onRouteSelect?: (route: DriverAssignedRoute) => void;
  onViewAll?: () => void;

  compact?: boolean;
  pageSize?: number;
}

type RouteFilter =
  | "all"
  | "active"
  | "completed"
  | "delayed"
  | "upcoming";

type SortField =
  | "routeNumber"
  | "scheduledStart"
  | "status"
  | "distance"
  | "progress";

type SortDirection = "asc" | "desc";

const STATUS_CONFIG: Record<
  AssignedRouteStatus,
  {
    label: string;
    className: string;
    dotClassName: string;
  }
> = {
  assigned: {
    label: "Assigned",
    className: "bg-slate-100 text-slate-700",
    dotClassName: "bg-slate-400",
  },
  accepted: {
    label: "Accepted",
    className: "bg-indigo-50 text-indigo-700",
    dotClassName: "bg-indigo-500",
  },
  scheduled: {
    label: "Scheduled",
    className: "bg-sky-50 text-sky-700",
    dotClassName: "bg-sky-500",
  },
  in_progress: {
    label: "In progress",
    className: "bg-emerald-50 text-emerald-700",
    dotClassName: "bg-emerald-500",
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-50 text-emerald-700",
    dotClassName: "bg-emerald-500",
  },
  delayed: {
    label: "Delayed",
    className: "bg-amber-50 text-amber-700",
    dotClassName: "bg-amber-500",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-slate-100 text-slate-500",
    dotClassName: "bg-slate-400",
  },
  failed: {
    label: "Failed",
    className: "bg-rose-50 text-rose-700",
    dotClassName: "bg-rose-500",
  },
};

const PRIORITY_CONFIG: Record<
  AssignedRoutePriority,
  string
> = {
  low: "bg-slate-100 text-slate-600",
  normal: "bg-sky-50 text-sky-700",
  high: "bg-amber-50 text-amber-700",
  urgent: "bg-rose-50 text-rose-700",
};

function formatDate(value?: string | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatTime(value?: string | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatDateTime(value?: string | null): string {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not recorded";

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatDistance(value?: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";

  return `${value.toLocaleString(undefined, {
    maximumFractionDigits: 1,
  })} km`;
}

function formatDuration(value?: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";

  const hours = Math.floor(value / 60);
  const minutes = Math.round(value % 60);

  if (hours === 0) return `${minutes} min`;

  return `${hours}h ${minutes}m`;
}

function getProgress(route: DriverAssignedRoute): number {
  if (route.totalStops <= 0) {
    return route.status === "completed" ? 100 : 0;
  }

  return Math.min(
    100,
    Math.max(
      0,
      (route.completedStops / route.totalStops) * 100,
    ),
  );
}

function isActive(status: AssignedRouteStatus): boolean {
  return [
    "accepted",
    "assigned",
    "in_progress",
    "delayed",
  ].includes(status);
}

function isUpcoming(route: DriverAssignedRoute): boolean {
  return [
    "assigned",
    "accepted",
    "scheduled",
  ].includes(route.status);
}

function getDelayLabel(minutes?: number | null): string {
  if (minutes == null || minutes <= 0) return "On schedule";

  if (minutes < 60) return `${minutes} min late`;

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  return remaining > 0
    ? `${hours}h ${remaining}m late`
    : `${hours}h late`;
}

function sortRoutes(
  routes: DriverAssignedRoute[],
  field: SortField,
  direction: SortDirection,
): DriverAssignedRoute[] {
  return [...routes].sort((a, b) => {
    let comparison = 0;

    switch (field) {
      case "routeNumber":
        comparison = a.routeNumber.localeCompare(b.routeNumber);
        break;

      case "scheduledStart":
        comparison =
          new Date(a.scheduledStart || 0).getTime() -
          new Date(b.scheduledStart || 0).getTime();
        break;

      case "status":
        comparison = a.status.localeCompare(b.status);
        break;

      case "distance":
        comparison =
          (a.estimatedDistanceKm ?? -1) -
          (b.estimatedDistanceKm ?? -1);
        break;

      case "progress":
        comparison = getProgress(a) - getProgress(b);
        break;
    }

    return direction === "asc" ? comparison : -comparison;
  });
}

function StatusBadge({
  status,
}: {
  status: AssignedRouteStatus;
}) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${config.className}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${config.dotClassName}`}
      />
      {config.label}
    </span>
  );
}

function ProgressBar({
  value,
  status,
}: {
  value: number;
  status: AssignedRouteStatus;
}) {
  const fillClass =
    status === "failed"
      ? "bg-rose-500"
      : status === "delayed"
        ? "bg-amber-500"
        : "bg-emerald-500";

  return (
    <div className="min-w-[100px]">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[10px] text-slate-500">
          Route progress
        </span>
        <span className="text-[10px] font-semibold text-slate-700">
          {Math.round(value)}%
        </span>
      </div>

      <div
        className="h-1.5 overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Route completion"
      >
        <div
          className={`h-full rounded-full transition-all ${fillClass}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function SortButton({
  label,
  field,
  currentField,
  direction,
  onSort,
}: {
  label: string;
  field: SortField;
  currentField: SortField;
  direction: SortDirection;
  onSort: (field: SortField) => void;
}) {
  const active = currentField === field;

  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={`inline-flex items-center gap-1 text-left text-[10px] font-semibold uppercase tracking-wider transition ${
        active
          ? "text-slate-900"
          : "text-slate-400 hover:text-slate-700"
      }`}
    >
      {label}
      {active ? (
        direction === "asc" ? (
          <ArrowDown size={11} className="rotate-180" />
        ) : (
          <ArrowDown size={11} />
        )
      ) : (
        <ArrowDownUp size={11} />
      )}
    </button>
  );
}

function RouteStopsPreview({
  stops,
}: {
  stops: AssignedRouteStop[];
}) {
  const sortedStops = [...stops].sort(
    (a, b) => a.sequence - b.sequence,
  );

  return (
    <div className="space-y-0">
      {sortedStops.map((stop, index) => {
        const completed = stop.status === "completed";
        const failed = stop.status === "failed";

        return (
          <div key={stop.id} className="relative flex gap-3 pb-4 last:pb-0">
            {index !== sortedStops.length - 1 && (
              <div className="absolute bottom-0 left-[7px] top-4 w-px bg-slate-200" />
            )}

            <span
              className={`relative z-10 mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-white ${
                completed
                  ? "bg-emerald-500"
                  : failed
                    ? "bg-rose-500"
                    : "bg-slate-300"
              }`}
            />

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-800">
                  {stop.sequence}. {stop.name}
                </p>

                <span className="text-[10px] text-slate-400">
                  {stop.actualArrival
                    ? formatTime(stop.actualArrival)
                    : stop.scheduledArrival
                      ? `ETA ${formatTime(stop.scheduledArrival)}`
                      : "Time unavailable"}
                </span>
              </div>

              {stop.address && (
                <p className="mt-0.5 text-[10px] text-slate-500">
                  {stop.address}
                </p>
              )}

              <p
                className={`mt-1 text-[10px] ${
                  completed
                    ? "text-emerald-600"
                    : failed
                      ? "text-rose-600"
                      : "text-slate-400"
                }`}
              >
                {stop.status.replace(/_/g, " ")}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RouteDetails({
  route,
  onClose,
}: {
  route: DriverAssignedRoute;
  onClose: () => void;
}) {
  const progress = getProgress(route);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assigned-route-details-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-100 p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <Route size={19} />
            </div>

            <div>
              <h3
                id="assigned-route-details-title"
                className="text-sm font-semibold text-slate-950"
              >
                {route.routeNumber}
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                {route.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close route details"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <XCircle size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={route.status} />

            {route.priority && (
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                  PRIORITY_CONFIG[route.priority]
                }`}
              >
                {route.priority.toUpperCase()} PRIORITY
              </span>
            )}

            {route.exceptionCount != null &&
              route.exceptionCount > 0 && (
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold text-amber-700">
                  {route.exceptionCount} exception
                  {route.exceptionCount === 1 ? "" : "s"}
                </span>
              )}
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-800">
                Completion progress
              </span>
              <span className="text-sm font-semibold text-slate-950">
                {Math.round(progress)}%
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="mt-2 text-[10px] text-slate-500">
              {route.completedStops} of {route.totalStops} stops
              completed
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[10px] font-medium text-slate-400">
                Origin
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-800">
                {route.origin}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[10px] font-medium text-slate-400">
                Destination
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-800">
                {route.destination}
              </p>
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold text-slate-800">
              Route performance
            </h4>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                {
                  label: "Planned distance",
                  value: formatDistance(route.estimatedDistanceKm),
                },
                {
                  label: "Actual distance",
                  value: formatDistance(route.actualDistanceKm),
                },
                {
                  label: "Planned duration",
                  value: formatDuration(route.estimatedDurationMinutes),
                },
                {
                  label: "Actual duration",
                  value: formatDuration(route.actualDurationMinutes),
                },
                {
                  label: "Fuel consumed",
                  value:
                    route.fuelUsedLitres == null
                      ? "—"
                      : `${route.fuelUsedLitres.toLocaleString()} L`,
                },
                {
                  label: "Route compliance",
                  value:
                    route.routeCompliancePercent == null
                      ? "—"
                      : `${route.routeCompliancePercent}%`,
                },
              ].map((metric) => (
                <div
                  key={metric.label}
                  className="rounded-xl border border-slate-100 p-3"
                >
                  <p className="text-[10px] text-slate-400">
                    {metric.label}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {metric.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold text-slate-800">
              Schedule and execution
            </h4>

            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Scheduled start
                </span>
                <span className="text-xs font-medium text-slate-800">
                  {formatDateTime(route.scheduledStart)}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Actual start
                </span>
                <span className="text-xs font-medium text-slate-800">
                  {formatDateTime(route.actualStart)}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Scheduled end
                </span>
                <span className="text-xs font-medium text-slate-800">
                  {formatDateTime(route.scheduledEnd)}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Actual end
                </span>
                <span className="text-xs font-medium text-slate-800">
                  {formatDateTime(route.actualEnd)}
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="text-xs text-slate-500">
                  Vehicle
                </span>
                <span className="text-xs font-medium text-slate-800">
                  {route.vehicleRegistration || "Not assigned"}
                </span>
              </div>

              {route.shipmentReference && (
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Shipment reference
                  </span>
                  <span className="text-xs font-medium text-slate-800">
                    {route.shipmentReference}
                  </span>
                </div>
              )}
            </div>
          </div>

          {route.stops && route.stops.length > 0 && (
            <div>
              <h4 className="mb-3 text-xs font-semibold text-slate-800">
                Route stops
              </h4>

              <div className="rounded-xl border border-slate-200 p-4">
                <RouteStopsPreview stops={route.stops} />
              </div>
            </div>
          )}

          {route.notes && (
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Operational notes
              </p>
              <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-slate-600">
                {route.notes}
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 bg-slate-50/70 p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Close details
          </button>
        </div>
      </div>
    </div>
  );
}

function RouteCard({
  route,
  onSelect,
}: {
  route: DriverAssignedRoute;
  onSelect: (route: DriverAssignedRoute) => void;
}) {
  const progress = getProgress(route);

  return (
    <button
      type="button"
      onClick={() => onSelect(route)}
      className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-300 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
            <Truck size={16} />
          </div>

          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900">
              {route.routeNumber}
            </p>
            <p className="mt-1 truncate text-[11px] text-slate-500">
              {route.name}
            </p>
          </div>
        </div>

        <StatusBadge status={route.status} />
      </div>

      <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-600">
        <span className="truncate">{route.origin}</span>
        <ArrowRight
          size={12}
          className="shrink-0 text-slate-400"
        />
        <span className="truncate">{route.destination}</span>
      </div>

      <div className="mt-4">
        <ProgressBar
          value={progress}
          status={route.status}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[10px] text-slate-500">
        <span>{formatDistance(route.estimatedDistanceKm)}</span>
        <span>
          {route.completedStops}/{route.totalStops} stops
        </span>
        <span>{formatDate(route.scheduledStart)}</span>
      </div>
    </button>
  );
}

export default function DriverAssignedRoutesTable({
  routes,
  isLoading = false,
  error = null,
  onRefresh,
  onRouteSelect,
  onViewAll,
  compact = false,
  pageSize = 8,
}: DriverAssignedRoutesTableProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<RouteFilter>("all");
  const [sortField, setSortField] =
    useState<SortField>("scheduledStart");
  const [sortDirection, setSortDirection] =
    useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [selectedRoute, setSelectedRoute] =
    useState<DriverAssignedRoute | null>(null);

  const safePageSize = Math.max(1, pageSize);

  const summary = useMemo(() => {
    return {
      total: routes.length,
      active: routes.filter((route) =>
        isActive(route.status),
      ).length,
      completed: routes.filter(
        (route) => route.status === "completed",
      ).length,
      delayed: routes.filter(
        (route) => route.status === "delayed",
      ).length,
      exceptions: routes.reduce(
        (total, route) => total + (route.exceptionCount || 0),
        0,
      ),
    };
  }, [routes]);

  const filteredRoutes = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const filtered = routes.filter((route) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          route.routeNumber,
          route.name,
          route.origin,
          route.destination,
          route.vehicleRegistration || "",
          route.shipmentReference || "",
        ].some((value) =>
          value.toLowerCase().includes(normalizedSearch),
        );

      let matchesFilter = true;

      switch (filter) {
        case "active":
          matchesFilter = isActive(route.status);
          break;

        case "completed":
          matchesFilter = route.status === "completed";
          break;

        case "delayed":
          matchesFilter = route.status === "delayed";
          break;

        case "upcoming":
          matchesFilter = isUpcoming(route);
          break;
      }

      return matchesSearch && matchesFilter;
    });

    return sortRoutes(
      filtered,
      sortField,
      sortDirection,
    );
  }, [routes, search, filter, sortField, sortDirection]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRoutes.length / safePageSize),
  );

  const currentPage = Math.min(page, totalPages);

  const visibleRoutes = useMemo(() => {
    const start = (currentPage - 1) * safePageSize;

    return filteredRoutes.slice(
      start,
      start + safePageSize,
    );
  }, [filteredRoutes, currentPage, safePageSize]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((current) =>
        current === "asc" ? "desc" : "asc",
      );
    } else {
      setSortField(field);
      setSortDirection("asc");
    }

    setPage(1);
  };

  const selectRoute = (route: DriverAssignedRoute) => {
    if (onRouteSelect) {
      onRouteSelect(route);
    } else {
      setSelectedRoute(route);
    }
  };

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="flex items-center gap-2.5">
          <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
            <Route size={18} />
          </div>

          <div>
            <h2 className="text-base font-semibold text-slate-950">
              Assigned routes
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Route assignments, execution progress and operational
              performance.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Refresh
            </button>
          )}

          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              View all
              <ArrowRight size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Summary metrics */}
      {!compact && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-[10px] font-medium text-slate-500">
              Total routes
            </p>
            <p className="mt-2 text-xl font-semibold text-slate-950">
              {summary.total}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-[10px] font-medium text-slate-500">
              Active
            </p>
            <p className="mt-2 text-xl font-semibold text-sky-600">
              {summary.active}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-[10px] font-medium text-slate-500">
              Completed
            </p>
            <p className="mt-2 text-xl font-semibold text-emerald-600">
              {summary.completed}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-[10px] font-medium text-slate-500">
              Delayed
            </p>
            <p className="mt-2 text-xl font-semibold text-amber-600">
              {summary.delayed}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="text-[10px] font-medium text-slate-500">
              Exceptions
            </p>
            <p className="mt-2 text-xl font-semibold text-rose-600">
              {summary.exceptions}
            </p>
          </div>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4"
        >
          <AlertTriangle
            size={16}
            className="mt-0.5 shrink-0 text-rose-600"
          />
          <div>
            <p className="text-xs font-semibold text-rose-900">
              Unable to display assigned routes
            </p>
            <p className="mt-1 text-xs text-rose-700">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* Search and filter */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search route, location, vehicle or shipment..."
            aria-label="Search assigned routes"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={14} className="text-slate-400" />

          <select
            value={filter}
            onChange={(event) => {
              setFilter(event.target.value as RouteFilter);
              setPage(1);
            }}
            aria-label="Filter routes"
            className="h-10 min-w-[155px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-slate-400"
          >
            <option value="all">All routes</option>
            <option value="active">Active routes</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="delayed">Delayed</option>
          </select>
        </div>
      </div>

      {/* Loading */}
      {isLoading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Activity
            size={22}
            className="mx-auto animate-pulse text-slate-400"
          />
          <p className="mt-3 text-xs text-slate-500">
            Loading route assignments...
          </p>
        </div>
      ) : filteredRoutes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
            <Navigation size={22} />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-slate-800">
            {routes.length === 0
              ? "No assigned routes"
              : "No matching routes"}
          </h3>
          <p className="mt-2 text-xs text-slate-500">
            {routes.length === 0
              ? "Route assignments will appear here when they are assigned to this driver."
              : "Try changing the search query or route filter."}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead className="border-b border-slate-100 bg-slate-50/80">
                  <tr>
                    <th className="px-4 py-3">
                      <SortButton
                        label="Route"
                        field="routeNumber"
                        currentField={sortField}
                        direction={sortDirection}
                        onSort={handleSort}
                      />
                    </th>

                    <th className="px-4 py-3">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Journey
                      </span>
                    </th>

                    <th className="px-4 py-3">
                      <SortButton
                        label="Schedule"
                        field="scheduledStart"
                        currentField={sortField}
                        direction={sortDirection}
                        onSort={handleSort}
                      />
                    </th>

                    <th className="px-4 py-3">
                      <SortButton
                        label="Status"
                        field="status"
                        currentField={sortField}
                        direction={sortDirection}
                        onSort={handleSort}
                      />
                    </th>

                    <th className="px-4 py-3">
                      <SortButton
                        label="Distance"
                        field="distance"
                        currentField={sortField}
                        direction={sortDirection}
                        onSort={handleSort}
                      />
                    </th>

                    <th className="px-4 py-3">
                      <SortButton
                        label="Progress"
                        field="progress"
                        currentField={sortField}
                        direction={sortDirection}
                        onSort={handleSort}
                      />
                    </th>

                    <th className="px-4 py-3">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Exceptions
                      </span>
                    </th>

                    <th className="px-4 py-3">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Details
                      </span>
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {visibleRoutes.map((route) => {
                    const progress = getProgress(route);

                    return (
                      <tr
                        key={route.id}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-4 py-4">
                          <div className="flex items-start gap-2.5">
                            <div className="rounded-lg bg-slate-100 p-2 text-slate-500">
                              <Route size={15} />
                            </div>

                            <div>
                              <p className="text-xs font-semibold text-slate-900">
                                {route.routeNumber}
                              </p>
                              <p className="mt-1 max-w-[140px] truncate text-[10px] text-slate-500">
                                {route.name}
                              </p>

                              {route.vehicleRegistration && (
                                <p className="mt-1 text-[10px] text-slate-400">
                                  {route.vehicleRegistration}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <div className="max-w-[220px] space-y-1">
                            <p className="truncate text-xs font-medium text-slate-800">
                              {route.origin}
                            </p>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                              <ArrowDown size={11} />
                              <span className="truncate">
                                {route.destination}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <p className="text-xs font-medium text-slate-800">
                            {formatDate(route.scheduledStart)}
                          </p>
                          <p className="mt-1 text-[10px] text-slate-500">
                            {formatTime(route.scheduledStart)}
                            {route.scheduledEnd
                              ? ` – ${formatTime(route.scheduledEnd)}`
                              : ""}
                          </p>
                          {route.delayMinutes != null &&
                            route.delayMinutes > 0 && (
                              <p className="mt-1 text-[10px] font-medium text-amber-600">
                                {getDelayLabel(route.delayMinutes)}
                              </p>
                            )}
                        </td>

                        <td className="px-4 py-4">
                          <StatusBadge status={route.status} />
                        </td>

                        <td className="px-4 py-4">
                          <p className="text-xs font-medium text-slate-800">
                            {formatDistance(route.estimatedDistanceKm)}
                          </p>
                          {route.actualDistanceKm != null && (
                            <p className="mt-1 text-[10px] text-slate-400">
                              Actual {formatDistance(route.actualDistanceKm)}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <ProgressBar
                            value={progress}
                            status={route.status}
                          />
                          <p className="mt-1 text-[10px] text-slate-400">
                            {route.completedStops}/{route.totalStops} stops
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          {route.exceptionCount ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2 py-1.5 text-[10px] font-semibold text-amber-700">
                              <ShieldAlert size={12} />
                              {route.exceptionCount}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">
                              —
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <button
                            type="button"
                            onClick={() => selectRoute(route)}
                            aria-label={`View ${route.routeNumber} details`}
                            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-slate-300 hover:bg-white hover:text-slate-900"
                          >
                            <ExternalLink size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center">
              <p className="text-[10px] text-slate-500">
                Showing{" "}
                <span className="font-semibold text-slate-800">
                  {(currentPage - 1) * safePageSize + 1}
                </span>
                {" – "}
                <span className="font-semibold text-slate-800">
                  {Math.min(
                    currentPage * safePageSize,
                    filteredRoutes.length,
                  )}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-800">
                  {filteredRoutes.length}
                </span>{" "}
                routes
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={14} />
                </button>

                <span className="min-w-[70px] text-center text-[10px] font-medium text-slate-600">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setPage((current) =>
                      Math.min(totalPages, current + 1),
                    )
                  }
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile and tablet cards */}
          <div className="grid grid-cols-1 gap-3 lg:hidden">
            {visibleRoutes.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                onSelect={selectRoute}
              />
            ))}

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5">
              <span className="text-[10px] text-slate-500">
                Page {currentPage} of {totalPages}
              </span>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={14} />
                </button>

                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setPage((current) =>
                      Math.min(totalPages, current + 1),
                    )
                  }
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Selected route detail */}
      {selectedRoute && (
        <RouteDetails
          route={selectedRoute}
          onClose={() => setSelectedRoute(null)}
        />
      )}
    </section>
  );
}
