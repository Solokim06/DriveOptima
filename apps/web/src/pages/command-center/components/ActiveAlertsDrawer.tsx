import { useEffect, useMemo } from "react";
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  Bell,
  Check,
  CheckCircle2,
  Clock3,
  Info,
  Loader2,
  ShieldAlert,
  X,
} from "lucide-react";

export type OperationalAlertSeverity =
  | "info"
  | "warning"
  | "high"
  | "critical";

export type OperationalAlertStatus =
  | "open"
  | "acknowledged"
  | "resolved";

export interface OperationalAlert {
  id: string;
  title: string;
  description: string;
  severity: OperationalAlertSeverity;
  status?: OperationalAlertStatus;
  category?: string;
  vehicleId?: string | null;
  vehicleReference?: string | null;
  driverReference?: string | null;
  occurredAt: string;
  acknowledgedAt?: string | null;
  acknowledgedBy?: string | null;
  requiresAction?: boolean;
}

interface ActiveAlertsDrawerProps {
  open: boolean;
  alerts: OperationalAlert[];
  onClose: () => void;
  onAcknowledge: (alertId: string) => void | Promise<void>;
  isLoading?: boolean;
  acknowledgingAlertIds?: string[];
  canAcknowledge?: boolean;
}

const SEVERITY_CONFIGURATION: Record<
  OperationalAlertSeverity,
  {
    label: string;
    icon: typeof AlertTriangle;
    containerClass: string;
    iconClass: string;
  }
> = {
  info: {
    label: "Information",
    icon: Info,
    containerClass:
      "border-blue-200 bg-blue-50/70 dark:border-blue-900/50 dark:bg-blue-950/20",
    iconClass: "text-blue-600 dark:text-blue-400",
  },
  warning: {
    label: "Warning",
    icon: AlertCircle,
    containerClass:
      "border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/20",
    iconClass: "text-amber-600 dark:text-amber-400",
  },
  high: {
    label: "High priority",
    icon: AlertTriangle,
    containerClass:
      "border-orange-200 bg-orange-50/70 dark:border-orange-900/50 dark:bg-orange-950/20",
    iconClass: "text-orange-600 dark:text-orange-400",
  },
  critical: {
    label: "Critical",
    icon: AlertOctagon,
    containerClass:
      "border-red-200 bg-red-50/70 dark:border-red-900/50 dark:bg-red-950/20",
    iconClass: "text-red-600 dark:text-red-400",
  },
};

function formatAlertTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Time unavailable";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getAlertStatus(alert: OperationalAlert): OperationalAlertStatus {
  if (alert.status) {
    return alert.status;
  }

  return alert.acknowledgedAt ? "acknowledged" : "open";
}

export default function ActiveAlertsDrawer({
  open,
  alerts,
  onClose,
  onAcknowledge,
  isLoading = false,
  acknowledgingAlertIds = [],
  canAcknowledge = true,
}: ActiveAlertsDrawerProps) {
  const sortedAlerts = useMemo(
    () =>
      [...alerts].sort((a, b) => {
        const severityOrder: Record<OperationalAlertSeverity, number> = {
          critical: 0,
          high: 1,
          warning: 2,
          info: 3,
        };

        const severityDifference =
          severityOrder[a.severity] - severityOrder[b.severity];

        if (severityDifference !== 0) {
          return severityDifference;
        }

        return (
          new Date(b.occurredAt).getTime() -
          new Date(a.occurredAt).getTime()
        );
      }),
    [alerts],
  );

  const openCount = alerts.filter(
    (alert) => getAlertStatus(alert) === "open",
  ).length;

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Close alerts drawer"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-slate-950/40 backdrop-blur-[2px]"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="active-alerts-title"
        className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950"
      >
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-5 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <div className="rounded-xl bg-amber-50 p-2.5 dark:bg-amber-950/30">
              <Bell className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>

            <div className="min-w-0">
              <h2
                id="active-alerts-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                Operational alerts
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {openCount} unacknowledged · {alerts.length} total
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close operational alerts"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldAlert className="h-4 w-4" />
            Prioritized by severity and recency
          </div>

          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            Live feed
          </span>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {isLoading && alerts.length === 0 ? (
            <div
              className="space-y-3"
              role="status"
              aria-label="Loading operational alerts"
            >
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-36 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : sortedAlerts.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center text-center">
              <div className="rounded-2xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
                <CheckCircle2 className="h-9 w-9 text-emerald-600 dark:text-emerald-400" />
              </div>

              <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
                No operational alerts
              </h3>

              <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                The operations service has not returned any alerts for the
                current view.
              </p>
            </div>
          ) : (
            sortedAlerts.map((alert) => {
              const severity =
                SEVERITY_CONFIGURATION[alert.severity];

              const SeverityIcon = severity.icon;
              const alertStatus = getAlertStatus(alert);
              const isAcknowledged =
                alertStatus === "acknowledged";
              const isResolved = alertStatus === "resolved";
              const isAcknowledging =
                acknowledgingAlertIds.includes(alert.id);

              return (
                <article
                  key={alert.id}
                  className={`rounded-xl border p-4 ${severity.containerClass}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 rounded-lg bg-white/80 p-2 dark:bg-slate-900/70">
                      <SeverityIcon
                        className={`h-5 w-5 ${severity.iconClass}`}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                          {alert.title}
                        </h3>

                        <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
                          {severity.label}
                        </span>
                      </div>

                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {alert.description}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                        {alert.category && (
                          <span>
                            Category: {alert.category}
                          </span>
                        )}

                        {(alert.vehicleReference || alert.vehicleId) && (
                          <span>
                            Vehicle:{" "}
                            {alert.vehicleReference || alert.vehicleId}
                          </span>
                        )}

                        {alert.driverReference && (
                          <span>
                            Driver: {alert.driverReference}
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="h-3.5 w-3.5" />
                          {formatAlertTime(alert.occurredAt)}
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-slate-700/70">
                        <div className="flex items-center gap-2 text-xs">
                          {isResolved ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-4 w-4" />
                              Resolved
                            </span>
                          ) : isAcknowledged ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-4 w-4" />
                              Acknowledged
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
                              <AlertCircle className="h-4 w-4" />
                              Awaiting acknowledgement
                            </span>
                          )}
                        </div>

                        {alertStatus === "open" && canAcknowledge && (
                          <button
                            type="button"
                            onClick={() => void onAcknowledge(alert.id)}
                            disabled={isAcknowledging}
                            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                          >
                            {isAcknowledging ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            {isAcknowledging
                              ? "Acknowledging..."
                              : "Acknowledge"}
                          </button>
                        )}
                      </div>

                      {isAcknowledged && alert.acknowledgedAt && (
                        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                          Acknowledged{" "}
                          {formatAlertTime(alert.acknowledgedAt)}
                          {alert.acknowledgedBy
                            ? ` by ${alert.acknowledgedBy}`
                            : ""}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <footer className="border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-900/50">
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Acknowledgement records that an alert has been reviewed. It does
            not resolve the underlying event or replace the organization's
            operational response procedure.
          </p>
        </footer>
      </aside>
    </div>
  );
}
