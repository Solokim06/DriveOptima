import {
  Activity,
  ArrowDown,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  MapPin,
  Navigation,
  Route,
  Truck,
  UserRound,
} from "lucide-react";

import type { CommandTrip } from "../hooks/useCommandCenterData";

interface LiveTripSummaryCardProps {
  trip: CommandTrip | null;
  onSelectTrip: (tripId: string | null) => void;
}

function formatDateTime(value?: string | null): string {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function formatDuration(start?: string | null): string {
  if (!start) {
    return "Not available";
  }

  const startTime = new Date(start).getTime();

  if (!Number.isFinite(startTime)) {
    return "Not available";
  }

  const elapsedMinutes = Math.max(
    0,
    Math.floor((Date.now() - startTime) / 60_000),
  );

  if (elapsedMinutes < 60) {
    return `${elapsedMinutes} min`;
  }

  const hours = Math.floor(elapsedMinutes / 60);
  const minutes = elapsedMinutes % 60;

  return minutes > 0
    ? `${hours} hr ${minutes} min`
    : `${hours} hr`;
}

function normalizeProgress(value?: number | null): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 100
  ) {
    return null;
  }

  return value;
}

function formatDistance(value?: number | null): string {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    return "Not available";
  }

  return `${value.toLocaleString(undefined, {
    maximumFractionDigits: 1,
  })} km`;
}

function getStatusLabel(status: string): string {
  return status.replaceAll("_", " ");
}

function getStatusClass(status: string): string {
  switch (status.toLowerCase()) {
    case "in_transit":
    case "active":
    case "in_progress":
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400";

    case "delayed":
    case "at_risk":
      return "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400";

    case "completed":
      return "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400";

    case "cancelled":
    case "failed":
      return "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400";

    default:
      return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
  }
}

export default function LiveTripSummaryCard({
  trip,
  onSelectTrip,
}: LiveTripSummaryCardProps) {
  if (!trip) {
    return (
      <section className="flex min-h-[300px] flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-50 p-2.5 dark:bg-indigo-950/40">
            <Route className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Live trip overview
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Current fleet movement
            </p>
          </div>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-900">
            <Truck className="h-8 w-8 text-slate-400" />
          </div>

          <h3 className="mt-4 font-semibold text-slate-800 dark:text-slate-200">
            No active trip selected
          </h3>

          <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            A trip will appear here when the operations service reports an
            active fleet movement.
          </p>
        </div>
      </section>
    );
  }

  const progress = normalizeProgress(trip.progressPercent);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-50 p-2.5 dark:bg-indigo-950/40">
            <Activity className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Live trip overview
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {trip.reference}
            </p>
          </div>
        </div>

        <span
          className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getStatusClass(
            trip.status,
          )}`}
        >
          {getStatusLabel(trip.status)}
        </span>
      </header>

      <div className="space-y-5 p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Route className="h-4 w-4" />
              Remaining distance
            </div>

            <p className="mt-2 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {formatDistance(trip.distanceRemainingKm)}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Clock3 className="h-4 w-4" />
              Elapsed time
            </div>

            <p className="mt-2 text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {formatDuration(trip.startedAt)}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Route progress
            </h3>

            <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
              {progress === null ? "Unavailable" : `${progress}%`}
            </span>
          </div>

          <div
            className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            role="progressbar"
            aria-label="Trip progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress ?? undefined}
            aria-valuetext={
              progress === null
                ? "Progress unavailable"
                : `${progress}% complete`
            }
          >
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{
                width: `${progress ?? 0}%`,
              }}
            />
          </div>

          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            {progress === null
              ? "The trip service has not supplied a valid progress value."
              : "Progress reported by the trip service."}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <div className="flex flex-col items-center pt-1">
              <span className="h-3 w-3 rounded-full border-[3px] border-emerald-500 bg-white dark:bg-slate-950" />
              <span className="my-1 h-10 w-px border-l border-dashed border-slate-300 dark:border-slate-600" />
              <span className="h-3 w-3 rounded-full bg-blue-600 ring-4 ring-blue-100 dark:ring-blue-950" />
            </div>

            <div className="min-w-0 flex-1 space-y-5">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Origin
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {trip.origin || "Origin unavailable"}
                </p>
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                  Destination
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {trip.destination || "Destination unavailable"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {trip.currentLocation && (
          <div className="flex items-start gap-2 rounded-lg bg-blue-50/70 p-3 dark:bg-blue-950/20">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                Last reported location
              </p>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                {trip.currentLocation}
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800">
            <div className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
              <Truck className="h-4 w-4 text-slate-600 dark:text-slate-300" />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Assigned vehicle
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                {trip.vehicleRegistration || "Not assigned"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800">
            <div className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800">
              <UserRound className="h-4 w-4 text-slate-600 dark:text-slate-300" />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Assigned driver
              </p>
              <p className="mt-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-200">
                {trip.driverName || "Not assigned"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              Expected arrival
            </p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              <CalendarClock className="h-3.5 w-3.5" />
              {formatDateTime(trip.expectedArrivalAt)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSelectTrip(trip.id)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
          >
            View trip details
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
