import {
  Activity,
  AlertTriangle,
  Clock3,
  Command,
  MapPin,
  RefreshCw,
  Route,
  ShieldCheck,
  Truck,
  Wifi,
  WifiOff,
} from "lucide-react";

import ActiveAlertsDrawer from "./components/ActiveAlertsDrawer";
import DispatchQuickBar from "./components/DispatchQuickBar";
import FleetMapPanel from "./components/FleetMapPanel";
import LiveTripSummaryCard from "./components/LiveTripSummaryCard";
import VehicleStatusStrip from "./components/VehicleStatusStrip";
import { useCommandCenterData } from "./hooks/useCommandCenterData";

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  iconClassName,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: typeof Truck;
  iconClassName: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>

        <div className={`rounded-xl bg-slate-100 p-3 dark:bg-slate-800 ${iconClassName}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </article>
  );
}

function LoadingPanel() {
  return (
    <div
      className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950"
      role="status"
      aria-label="Loading command center"
    >
      <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="mt-4 h-64 rounded-xl bg-slate-100 dark:bg-slate-800" />
    </div>
  );
}

export default function CommandCenterPage() {
  const {
    overview,
    vehicles,
    activeTrips,
    selectedTrip,
    selectedVehicleId,
    alerts,
    isLoading,
    isRefreshing,
    isOnline,
    error,
    isAlertsOpen,
    setIsAlertsOpen,
    refresh,
    selectVehicle,
    selectTrip,
    dispatchVehicle,
    acknowledgeAlert,
  } = useCommandCenterData();

  const unresolvedAlerts = alerts.filter(
    (alert) => !alert.acknowledgedAt,
  );

  const connectionLabel = isOnline
    ? "Connected to operations service"
    : "Connection unavailable";

  return (
    <main className="min-h-full space-y-6 pb-8">
      {/* Page heading */}
      <section className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-blue-50 p-3 dark:bg-blue-950/40">
            <Command className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Command Center
              </h1>

              <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300">
                Operations
              </span>
            </div>

            <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Monitor fleet activity, coordinate dispatch, and respond to
              operational events from one centralized workspace.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
              isOnline
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
            }`}
            title={connectionLabel}
          >
            {isOnline ? (
              <Wifi className="h-4 w-4" />
            ) : (
              <WifiOff className="h-4 w-4" />
            )}
            {isOnline ? "Service connected" : "Service disconnected"}
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => setIsAlertsOpen(true)}
            className="relative inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
          >
            <AlertTriangle className="h-4 w-4" />
            Active alerts

            {unresolvedAlerts.length > 0 && (
              <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                {unresolvedAlerts.length > 99
                  ? "99+"
                  : unresolvedAlerts.length}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* Data integrity notice */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/30 sm:flex-row sm:items-start"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              Command Center data could not be fully refreshed
            </p>
            <p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
              {error}
            </p>
            <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">
              Previously loaded information may be outdated. Do not treat it
              as current telemetry until the service reconnects.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            className="shrink-0 rounded-lg border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 dark:border-amber-800 dark:text-amber-200 dark:hover:bg-amber-950"
          >
            Retry
          </button>
        </div>
      )}

      {/* Operational metrics */}
      {isLoading && !overview ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
            />
          ))}
        </div>
      ) : overview ? (
        <section
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          aria-label="Fleet operational metrics"
        >
          <MetricCard
            label="Total vehicles"
            value={overview.totalVehicles}
            description="Vehicles registered in this fleet"
            icon={Truck}
            iconClassName="text-blue-600 dark:text-blue-400"
          />

          <MetricCard
            label="Vehicles active"
            value={overview.activeVehicles}
            description="Currently reported as operational"
            icon={Activity}
            iconClassName="text-emerald-600 dark:text-emerald-400"
          />

          <MetricCard
            label="Active trips"
            value={overview.activeTrips}
            description="Trips currently in progress"
            icon={Route}
            iconClassName="text-violet-600 dark:text-violet-400"
          />

          <MetricCard
            label="Open alerts"
            value={overview.openAlerts}
            description="Operational alerts requiring review"
            icon={AlertTriangle}
            iconClassName="text-amber-600 dark:text-amber-400"
          />
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center gap-3">
            <Activity className="h-5 w-5 text-slate-400" />
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Operational metrics unavailable
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Metrics will appear when the command service provides a valid
                response.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Dispatch controls */}
      <section aria-labelledby="dispatch-controls-heading">
        <div className="mb-3 flex items-center gap-2">
          <Route className="h-4 w-4 text-slate-500" />
          <h2
            id="dispatch-controls-heading"
            className="text-sm font-semibold text-slate-900 dark:text-white"
          >
            Dispatch operations
          </h2>
        </div>

        <DispatchQuickBar
          vehicles={vehicles}
          onDispatch={dispatchVehicle}
          disabled={!isOnline}
        />
      </section>

      {/* Fleet map */}
      <section aria-labelledby="fleet-map-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-slate-500" />
            <h2
              id="fleet-map-heading"
              className="text-sm font-semibold text-slate-900 dark:text-white"
            >
              Fleet live map
            </h2>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Vehicle positions depend on the latest available telemetry
          </p>
        </div>

        {isLoading && vehicles.length === 0 ? (
          <LoadingPanel />
        ) : (
          <FleetMapPanel
            vehicles={vehicles}
            activeTrips={activeTrips}
            selectedVehicleId={selectedVehicleId}
            onSelectVehicle={selectVehicle}
          />
        )}
      </section>

      {/* Live trip and alerts summary */}
      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.8fr)]">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Route className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Live trip overview
              </h2>
            </div>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              {activeTrips.length} active
            </span>
          </div>

          <LiveTripSummaryCard
            trip={selectedTrip ?? activeTrips[0] ?? null}
            onSelectTrip={selectTrip}
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Operational attention
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setIsAlertsOpen(true)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View all
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
            {unresolvedAlerts.length > 0 ? (
              <div className="space-y-3">
                {unresolvedAlerts.slice(0, 4).map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-start gap-3"
                  >
                    <div className="mt-0.5 rounded-lg bg-amber-50 p-2 dark:bg-amber-950/30">
                      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {alert.title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                        {alert.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex min-h-32 flex-col items-center justify-center text-center">
                <ShieldCheck className="h-8 w-8 text-emerald-500" />
                <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No unacknowledged alerts
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  No open alerts were returned by the operations service.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Vehicle status */}
      <section aria-labelledby="vehicle-status-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-slate-500" />
            <h2
              id="vehicle-status-heading"
              className="text-sm font-semibold text-slate-900 dark:text-white"
            >
              Fleet status
            </h2>
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400">
            {vehicles.length} vehicles returned
          </span>
        </div>

        <VehicleStatusStrip
          vehicles={vehicles}
          selectedVehicleId={selectedVehicleId}
          onSelectVehicle={selectVehicle}
        />
      </section>

      {/* Operational footer */}
      <footer className="flex flex-col gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="h-3.5 w-3.5" />
            Operational data is subject to reporting delay
          </span>

          <span className="inline-flex items-center gap-1.5">
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 text-amber-500" />
            )}
            {connectionLabel}
          </span>
        </div>

        <span>
          DriveOptima Command Center
        </span>
      </footer>

      <ActiveAlertsDrawer
        open={isAlertsOpen}
        alerts={alerts}
        onClose={() => setIsAlertsOpen(false)}
        onAcknowledge={acknowledgeAlert}
      />
    </main>
  );
}
