import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Download,
  ExternalLink,
  FileText,
  Gauge,
  MapPin,
  Navigation,
  Package,
  Pause,
  Play,
  RefreshCw,
  Route as RouteIcon,
  ShieldCheck,
  Truck,
  UserRound,
  XCircle
} from "lucide-react";

type RouteStatus =
  | "draft"
  | "optimizing"
  | "planned"
  | "assigned"
  | "dispatched"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "failed";

type StopStatus =
  | "pending"
  | "en_route"
  | "arrived"
  | "in_progress"
  | "completed"
  | "failed"
  | "skipped";

type StopType = "pickup" | "delivery" | "service" | "depot";

interface RouteStop {
  id: string;
  sequence: number;
  name: string;
  address: string;
  type: StopType;
  status: StopStatus;
  plannedArrival?: string | null;
  actualArrival?: string | null;
  plannedDeparture?: string | null;
  actualDeparture?: string | null;
  serviceMinutes?: number | null;
  notes?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  contactName?: string | null;
  contactPhone?: string | null;
  reference?: string | null;
  exception?: string | null;
}

interface RouteMetric {
  distanceKm?: number | null;
  plannedDurationMinutes?: number | null;
  actualDurationMinutes?: number | null;
  estimatedCost?: number | null;
  actualCost?: number | null;
  estimatedFuelLitres?: number | null;
  actualFuelLitres?: number | null;
  estimatedEmissionsKg?: number | null;
  actualEmissionsKg?: number | null;
  onTimeRate?: number | null;
}

interface RouteVehicle {
  id: string;
  registration: string;
  make?: string | null;
  model?: string | null;
  type?: string | null;
  capacityLabel?: string | null;
}

interface RouteDriver {
  id: string;
  name: string;
  phone?: string | null;
  employeeNumber?: string | null;
}

interface RouteRecord {
  id: string;
  reference: string;
  name: string;
  status: RouteStatus;
  plannedDate: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  dispatchedAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  depotName?: string | null;
  destinationSummary?: string | null;
  driver?: RouteDriver | null;
  vehicle?: RouteVehicle | null;
  stops: RouteStop[];
  metrics?: RouteMetric | null;
  optimizationJobId?: string | null;
  notes?: string | null;
  version?: number;
}

interface RouteEvent {
  id: string;
  type: string;
  title: string;
  description?: string | null;
  timestamp: string;
  actor?: string | null;
  severity?: "info" | "warning" | "critical" | null;
}

interface RouteDetailResponse {
  data?: RouteRecord;
  route?: RouteRecord;
}

interface RouteEventsResponse {
  data?: RouteEvent[];
  events?: RouteEvent[];
}

interface RouteDetailPageProps {
  routeId?: string;
  apiBaseUrl?: string;
  onBack?: () => void;
  onEdit?: (route: RouteRecord) => void;
  onOpenOptimization?: (jobId: string) => void;
  onOpenDriver?: (driverId: string) => void;
  onOpenVehicle?: (vehicleId: string) => void;
  onOpenStop?: (stop: RouteStop) => void;
  onRefresh?: () => void;
  className?: string;
}

const STATUS_META: Record<
  RouteStatus,
  { label: string; className: string }
> = {
  draft: { label: "Draft", className: "bg-slate-100 text-slate-700" },
  optimizing: { label: "Optimizing", className: "bg-violet-100 text-violet-700" },
  planned: { label: "Planned", className: "bg-blue-100 text-blue-700" },
  assigned: { label: "Assigned", className: "bg-indigo-100 text-indigo-700" },
  dispatched: { label: "Dispatched", className: "bg-cyan-100 text-cyan-700" },
  in_progress: { label: "In progress", className: "bg-amber-100 text-amber-800" },
  completed: { label: "Completed", className: "bg-emerald-100 text-emerald-700" },
  cancelled: { label: "Cancelled", className: "bg-slate-200 text-slate-600" },
  failed: { label: "Failed", className: "bg-red-100 text-red-700" },
};

const STOP_STATUS_META: Record<
  StopStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending", className: "bg-slate-100 text-slate-600" },
  en_route: { label: "En route", className: "bg-blue-100 text-blue-700" },
  arrived: { label: "Arrived", className: "bg-cyan-100 text-cyan-700" },
  in_progress: { label: "In progress", className: "bg-amber-100 text-amber-800" },
  completed: { label: "Completed", className: "bg-emerald-100 text-emerald-700" },
  failed: { label: "Failed", className: "bg-red-100 text-red-700" },
  skipped: { label: "Skipped", className: "bg-slate-200 text-slate-600" },
};

const apiBase =
  import.meta.env["VITE_API_BASE_URL"]?.replace(/\/$/, "") || "/api/v1";

function formatDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDuration(minutes?: number | null) {
  if (minutes == null || !Number.isFinite(minutes)) return "—";
  const hours = Math.floor(minutes / 60);
  const remaining = Math.round(minutes % 60);
  return hours > 0 ? `${hours}h ${remaining}m` : `${remaining}m`;
}

function formatNumber(value?: number | null, digits = 1) {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: digits,
  }).format(value);
}

function formatCurrency(value?: number | null) {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "KES",
    maximumFractionDigits: 0,
  }).format(value);
}


async function parseApiResponse<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      payload?.detail ||
      payload?.message ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload as T;
}

function StatusBadge({ status }: { status: RouteStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.draft;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

function StopStatusBadge({ status }: { status: StopStatus }) {
  const meta = STOP_STATUS_META[status] ?? STOP_STATUS_META.pending;

  return (
    <span
      className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail?: string;
  icon: typeof RouteIcon;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <Icon className="h-4 w-4 text-slate-400" />
      </div>
      <p className="mt-3 text-xl font-semibold tracking-tight text-slate-900">
        {value}
      </p>
      {detail && (
        <p className="mt-1 text-[11px] text-slate-400">{detail}</p>
      )}
    </div>
  );
}

function RouteTimeline({ route }: { route: RouteRecord }) {
  const events = [
    { label: "Created", date: route.createdAt },
    { label: "Dispatched", date: route.dispatchedAt },
    { label: "Started", date: route.startedAt },
    { label: "Completed", date: route.completedAt },
  ].filter((event) => event.date);

  return (
    <div className="space-y-4">
      {events.length === 0 ? (
        <p className="text-xs text-slate-400">
          No lifecycle timestamps have been recorded.
        </p>
      ) : (
        events.map((event, index) => (
          <div key={event.label} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className="mt-1 h-2.5 w-2.5 rounded-full bg-blue-500" />
              {index !== events.length - 1 && (
                <span className="mt-1 h-8 w-px bg-slate-200" />
              )}
            </div>
            <div className="min-w-0 pb-2">
              <p className="text-xs font-semibold text-slate-800">
                {event.label}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {formatDate(event.date)}
              </p>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function StopCard({
  stop,
  onOpen,
}: {
  stop: RouteStop;
  onOpen?: ((stop: RouteStop) => void) | undefined;
}) {
  const typeLabel =
    stop.type.charAt(0).toUpperCase() + stop.type.slice(1);

  return (
    <button
      type="button"
      onClick={() => onOpen?.(stop)}
      disabled={!onOpen}
      className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-200 hover:bg-blue-50/30 disabled:cursor-default disabled:hover:border-slate-200 disabled:hover:bg-white"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
          {stop.sequence}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-slate-900">
              {stop.name}
            </p>
            <StopStatusBadge status={stop.status} />
          </div>

          <p className="mt-1 text-xs text-slate-500">{stop.address}</p>

          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Package className="h-3 w-3" />
              {typeLabel}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3 w-3" />
              Planned: {formatDate(stop.plannedArrival)}
            </span>
            {stop.actualArrival && (
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                Actual: {formatDate(stop.actualArrival)}
              </span>
            )}
          </div>

          {stop.exception && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
              <span className="font-semibold">Exception:</span> {stop.exception}
            </div>
          )}

          {stop.notes && (
            <p className="mt-2 text-xs leading-5 text-slate-500">
              {stop.notes}
            </p>
          )}
        </div>

        {onOpen && (
          <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
        )}
      </div>
    </button>
  );
}

export default function RouteDetailPage({
  routeId,
  apiBaseUrl = apiBase,
  onBack,
  onEdit,
  onOpenOptimization,
  onOpenDriver,
  onOpenVehicle,
  onOpenStop,
  onRefresh,
  className = "",
}: RouteDetailPageProps) {
  const [route, setRoute] = useState<RouteRecord | null>(null);
  const [events, setEvents] = useState<RouteEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "stops" | "timeline" | "activity"
  >("stops");

  const baseUrl = apiBaseUrl.replace(/\/$/, "");

  const loadRoute = useCallback(
    async (signal?: AbortSignal) => {
      if (!routeId) {
        setError("A route ID is required to display route details.");
        setLoading(false);
        return;
      }

      setError(null);

      try {
        const [routeResponse, eventsResponse] = await Promise.allSettled([
          fetch(`${baseUrl}/routes/${encodeURIComponent(routeId)}`, {
            method: "GET",
            credentials: "include",
            headers: { Accept: "application/json" },
            ...(signal ? { signal } : {}),
          }),
          fetch(
            `${baseUrl}/routes/${encodeURIComponent(routeId)}/events`,
            {
              method: "GET",
              credentials: "include",
              headers: { Accept: "application/json" },
              ...(signal ? { signal } : {}),
            },
          ),
        ]);

        if (signal?.aborted) return;

        if (routeResponse.status === "rejected") {
          throw routeResponse.reason;
        }

        const routePayload =
          await parseApiResponse<RouteDetailResponse>(routeResponse.value);

        const routeData = routePayload.data ?? routePayload.route;

        if (!routeData || typeof routeData.id !== "string") {
          throw new Error("The route service returned an invalid route record.");
        }

        setRoute(routeData);

        if (eventsResponse.status === "fulfilled") {
          try {
            const eventsPayload =
              await parseApiResponse<RouteEventsResponse>(
                eventsResponse.value,
              );
            setEvents(eventsPayload.data ?? eventsPayload.events ?? []);
          } catch {
            setEvents([]);
          }
        } else {
          setEvents([]);
        }
      } catch (cause) {
        if (!signal?.aborted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load route details.",
          );
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [baseUrl, routeId],
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    void loadRoute(controller.signal);
    return () => controller.abort();
  }, [loadRoute]);

  const refresh = () => {
    setRefreshing(true);
    const controller = new AbortController();
    void loadRoute(controller.signal);
    onRefresh?.();
  };

  const performAction = async (
    action: "dispatch" | "start" | "complete" | "cancel",
  ) => {
    if (!route) return;

    const confirmationMessages: Record<typeof action, string> = {
      dispatch: "Dispatch this route to operations?",
      start: "Mark this route as started?",
      complete: "Mark this route as completed?",
      cancel: "Cancel this route?",
    };

    if (!window.confirm(confirmationMessages[action])) return;

    setActionLoading(true);
    setActionError(null);

    try {
      const response = await fetch(
        `${baseUrl}/routes/${encodeURIComponent(route.id)}/${action}`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            expectedVersion: route.version,
          }),
        },
      );

      await parseApiResponse(response);
      await loadRoute();
    } catch (cause) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : `Unable to ${action} route.`,
      );
    } finally {
      setActionLoading(false);
    }
  };

  const downloadRouteReport = () => {
    if (!route) return;

    const rows = [
      ["Sequence", "Stop", "Address", "Type", "Status", "Planned arrival", "Actual arrival"],
      ...route.stops.map((stop) => [
        String(stop.sequence),
        stop.name,
        stop.address,
        stop.type,
        stop.status,
        stop.plannedArrival ?? "",
        stop.actualArrival ?? "",
      ]),
    ];

    const csv = rows
      .map((row) =>
        row
          .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\r\n");

    const blob = new Blob([`\uFEFF${csv}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${route.reference || route.id}-stops.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const stopSummary = useMemo(() => {
    if (!route) return { completed: 0, pending: 0, exceptions: 0 };

    return route.stops.reduce(
      (summary, stop) => {
        if (stop.status === "completed") summary.completed += 1;
        if (
          stop.status === "pending" ||
          stop.status === "en_route" ||
          stop.status === "arrived" ||
          stop.status === "in_progress"
        ) {
          summary.pending += 1;
        }
        if (stop.status === "failed" || stop.exception) {
          summary.exceptions += 1;
        }
        return summary;
      },
      { completed: 0, pending: 0, exceptions: 0 },
    );
  }, [route]);

  const canDispatch =
    route?.status === "planned" || route?.status === "assigned";
  const canStart = route?.status === "dispatched";
  const canComplete = route?.status === "in_progress";
  const canCancel = Boolean(
    route &&
      !["completed", "cancelled", "failed"].includes(route.status),
  );

  if (loading) {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="h-8 w-48 animate-pulse rounded-lg bg-slate-100" />
        <div className="h-36 animate-pulse rounded-xl bg-slate-100" />
        <div className="grid gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-28 animate-pulse rounded-xl bg-slate-100"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !route) {
    return (
      <div className={`rounded-xl border border-red-200 bg-white p-6 ${className}`}>
        <div className="flex items-center gap-2 text-sm font-semibold text-red-700">
          <AlertTriangle className="h-5 w-5" />
          Unable to load route
        </div>
        <p className="mt-2 text-sm text-slate-500">
          {error || "The requested route could not be found."}
        </p>
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Go back
            </button>
          )}
        </div>
      </div>
    );
  }

  const metrics = route.metrics;

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-semibold text-slate-900">
                {route.name || route.reference}
              </h1>
              <StatusBadge status={route.status} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {route.reference} · Planned {formatDate(route.plannedDate)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-50"
            aria-label="Refresh route"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={downloadRouteReport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export stops
          </button>

          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(route)}
              disabled={actionLoading || route.status === "completed"}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Edit route
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {actionError}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Route operations
            </p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">
              {route.depotName || "Depot not assigned"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {route.destinationSummary || `${route.stops.length} planned stops`}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {canDispatch && (
              <button
                type="button"
                onClick={() => void performAction("dispatch")}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                <Navigation className="h-3.5 w-3.5" />
                Dispatch
              </button>
            )}

            {canStart && (
              <button
                type="button"
                onClick={() => void performAction("start")}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5" />
                Start route
              </button>
            )}

            {canComplete && (
              <button
                type="button"
                onClick={() => void performAction("complete")}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Complete route
              </button>
            )}

            {canCancel && (
              <button
                type="button"
                onClick={() => void performAction("cancel")}
                disabled={actionLoading}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                <Pause className="h-3.5 w-3.5" />
                Cancel
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => route.driver && onOpenDriver?.(route.driver.id)}
            disabled={!route.driver || !onOpenDriver}
            className="flex items-center gap-3 rounded-lg p-2 text-left hover:bg-slate-50 disabled:cursor-default"
          >
            <span className="rounded-lg bg-slate-100 p-2.5 text-slate-600">
              <UserRound className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] text-slate-400">Assigned driver</span>
              <span className="block truncate text-sm font-semibold text-slate-800">
                {route.driver?.name || "Unassigned"}
              </span>
              <span className="block text-[11px] text-slate-500">
                {route.driver?.employeeNumber || route.driver?.phone || "No driver details"}
              </span>
            </span>
            {route.driver && onOpenDriver && (
              <ArrowRight className="ml-auto h-4 w-4 text-slate-400" />
            )}
          </button>

          <button
            type="button"
            onClick={() => route.vehicle && onOpenVehicle?.(route.vehicle.id)}
            disabled={!route.vehicle || !onOpenVehicle}
            className="flex items-center gap-3 rounded-lg p-2 text-left hover:bg-slate-50 disabled:cursor-default"
          >
            <span className="rounded-lg bg-slate-100 p-2.5 text-slate-600">
              <Truck className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] text-slate-400">Assigned vehicle</span>
              <span className="block truncate text-sm font-semibold text-slate-800">
                {route.vehicle?.registration || "Unassigned"}
              </span>
              <span className="block text-[11px] text-slate-500">
                {[route.vehicle?.make, route.vehicle?.model, route.vehicle?.capacityLabel]
                  .filter(Boolean)
                  .join(" · ") || "No vehicle details"}
              </span>
            </span>
            {route.vehicle && onOpenVehicle && (
              <ArrowRight className="ml-auto h-4 w-4 text-slate-400" />
            )}
          </button>
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Route distance"
          value={`${formatNumber(metrics?.distanceKm)} km`}
          detail="Planned distance"
          icon={RouteIcon}
        />
        <MetricCard
          label="Planned duration"
          value={formatDuration(metrics?.plannedDurationMinutes)}
          detail={
            metrics?.actualDurationMinutes != null
              ? `Actual: ${formatDuration(metrics.actualDurationMinutes)}`
              : "Actual duration not available"
          }
          icon={Clock3}
        />
        <MetricCard
          label="Estimated route cost"
          value={formatCurrency(metrics?.estimatedCost)}
          detail={
            metrics?.actualCost != null
              ? `Actual: ${formatCurrency(metrics.actualCost)}`
              : "Actual cost not available"
          }
          icon={Gauge}
        />
        <MetricCard
          label="Estimated emissions"
          value={`${formatNumber(metrics?.estimatedEmissionsKg)} kg`}
          detail={
            metrics?.actualEmissionsKg != null
              ? `Actual: ${formatNumber(metrics.actualEmissionsKg)} kg`
              : "Actual emissions not available"
          }
          icon={Activity}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Route execution
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {stopSummary.completed} completed · {stopSummary.pending} remaining · {stopSummary.exceptions} exceptions
              </p>
            </div>

            <div className="flex rounded-lg bg-slate-100 p-1">
              {(
                [
                  ["stops", "Stops"],
                  ["timeline", "Timeline"],
                  ["activity", "Activity"],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    activeTab === tab
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4">
            {activeTab === "stops" && (
              <div className="space-y-3">
                {route.stops.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 p-8 text-center">
                    <MapPin className="mx-auto h-6 w-6 text-slate-300" />
                    <p className="mt-2 text-sm font-medium text-slate-700">
                      No stops recorded
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Stops will appear here when they are added to the route.
                    </p>
                  </div>
                ) : (
                  [...route.stops]
                    .sort((a, b) => a.sequence - b.sequence)
                    .map((stop) => (
                      <StopCard
                        key={stop.id}
                        stop={stop}
                        onOpen={onOpenStop}
                      />
                    ))
                )}
              </div>
            )}

            {activeTab === "timeline" && (
              <div className="rounded-lg bg-slate-50 p-4">
                <RouteTimeline route={route} />
              </div>
            )}

            {activeTab === "activity" && (
              <div className="space-y-3">
                {events.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-6 text-center text-xs text-slate-400">
                    No route activity events are available.
                  </p>
                ) : (
                  events.map((event) => (
                    <div
                      key={event.id}
                      className="flex gap-3 rounded-lg border border-slate-100 p-3"
                    >
                      <span
                        className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                          event.severity === "critical"
                            ? "bg-red-500"
                            : event.severity === "warning"
                              ? "bg-amber-500"
                              : "bg-blue-500"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-slate-800">
                          {event.title}
                        </p>
                        {event.description && (
                          <p className="mt-1 text-xs leading-5 text-slate-500">
                            {event.description}
                          </p>
                        )}
                        <p className="mt-2 text-[10px] text-slate-400">
                          {formatDate(event.timestamp)}
                          {event.actor ? ` · ${event.actor}` : ""}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Route progress
            </h3>
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-500">Stops completed</span>
                <span className="font-semibold text-slate-800">
                  {stopSummary.completed}/{route.stops.length}
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{
                    width: `${
                      route.stops.length
                        ? (stopSummary.completed / route.stops.length) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <p className="mt-2 text-[10px] text-slate-400">
                Based on recorded stop completion events.
              </p>
            </div>

            {stopSummary.exceptions > 0 && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {stopSummary.exceptions} stop exception(s) require review.
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Route lifecycle
            </h3>
            <div className="mt-4">
              <RouteTimeline route={route} />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Optimization details
            </h3>
            {route.optimizationJobId ? (
              <>
                <p className="mt-2 break-all text-xs text-slate-500">
                  Job: {route.optimizationJobId}
                </p>
                {onOpenOptimization && (
                  <button
                    type="button"
                    onClick={() => onOpenOptimization(route.optimizationJobId!)}
                    className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    View optimization result
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </>
            ) : (
              <p className="mt-2 text-xs text-slate-400">
                No optimization job is linked to this route.
              </p>
            )}
          </section>

          {route.notes && (
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-900">
                  Route notes
                </h3>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-xs leading-5 text-slate-500">
                {route.notes}
              </p>
            </section>
          )}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Operational record
            </div>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              Route actions should be authorized and audited by the backend.
              Displayed status and timestamps reflect the route service
              response, not local assumptions.
            </p>
            {route.updatedAt && (
              <p className="mt-2 text-[10px] text-slate-400">
                Last updated: {formatDate(route.updatedAt)}
              </p>
            )}
            {route.version != null && (
              <p className="mt-1 text-[10px] text-slate-400">
                Record version: {route.version}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
