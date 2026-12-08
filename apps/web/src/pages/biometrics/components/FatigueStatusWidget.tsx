import {
  Activity,
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserRound,
} from "lucide-react";

export type FatigueRiskLevel =
  | "low"
  | "moderate"
  | "high"
  | "critical"
  | "unknown";

export type FatigueSignalSource =
  | "camera"
  | "telematics"
  | "manual"
  | "combined"
  | "unknown";

export interface FatigueStatus {
  id: string;
  driverReference: string;
  riskLevel: FatigueRiskLevel;
  observedAt: string;
  source: FatigueSignalSource;
  indicators?: string[];
  recommendation?: string;
  requiresAction: boolean;
  acknowledgedAt?: string | null;
  acknowledgedBy?: string | null;
}

export interface FatigueStatusWidgetProps {
  status: FatigueStatus | null;
  isLoading?: boolean;
  error?: string | null;
  canAcknowledge?: boolean;
  isAcknowledging?: boolean;
  onRefresh?: () => void;
  onAcknowledge?: (status: FatigueStatus) => void;
}

interface RiskConfiguration {
  label: string;
  description: string;
  icon: typeof Activity;
  className: string;
  iconClassName: string;
}

const RISK_CONFIGURATION: Record<FatigueRiskLevel, RiskConfiguration> = {
  low: {
    label: "Low risk signal",
    description:
      "No elevated fatigue risk signal was reported in the latest assessment.",
    icon: ShieldCheck,
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300",
    iconClassName: "text-emerald-600 dark:text-emerald-400",
  },
  moderate: {
    label: "Moderate risk signal",
    description:
      "An elevated fatigue risk signal was reported. Consider a safety check before continuing operations.",
    icon: AlertCircle,
    className:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300",
    iconClassName: "text-amber-600 dark:text-amber-400",
  },
  high: {
    label: "High risk signal",
    description:
      "A significant fatigue risk signal was reported. Follow your organization's driver safety escalation procedure.",
    icon: AlertTriangle,
    className:
      "border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900/60 dark:bg-orange-950/30 dark:text-orange-300",
    iconClassName: "text-orange-600 dark:text-orange-400",
  },
  critical: {
    label: "Critical risk signal",
    description:
      "An urgent safety risk signal was reported. Escalate through the designated safety process immediately.",
    icon: AlertOctagon,
    className:
      "border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300",
    iconClassName: "text-red-600 dark:text-red-400",
  },
  unknown: {
    label: "Status unavailable",
    description:
      "A reliable fatigue risk assessment is not currently available.",
    icon: Info,
    className:
      "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300",
    iconClassName: "text-slate-500 dark:text-slate-400",
  },
};

const SOURCE_LABELS: Record<FatigueSignalSource, string> = {
  camera: "Camera-based signal",
  telematics: "Telematics signal",
  manual: "Manual safety report",
  combined: "Combined signal sources",
  unknown: "Unspecified source",
};

function formatTimestamp(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Timestamp unavailable";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function LoadingState() {
  return (
    <div
      className="animate-pulse space-y-4"
      aria-label="Loading fatigue status"
      role="status"
    >
      <div className="h-5 w-40 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800" />
      <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-700" />
    </div>
  );
}

export default function FatigueStatusWidget({
  status,
  isLoading = false,
  error = null,
  canAcknowledge = false,
  isAcknowledging = false,
  onRefresh,
  onAcknowledge,
}: FatigueStatusWidgetProps) {
  if (isLoading && !status) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <LoadingState />
      </section>
    );
  }

  if (error && !status) {
    return (
      <section
        className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm dark:border-red-900/50 dark:bg-slate-950"
        aria-labelledby="fatigue-status-error"
      >
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-red-50 p-2 dark:bg-red-950/40">
            <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
          </div>

          <div className="min-w-0 flex-1">
            <h3
              id="fatigue-status-error"
              className="font-semibold text-slate-900 dark:text-white"
            >
              Unable to load fatigue status
            </h3>

            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {error}
            </p>

            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
              >
                <RefreshCw className="h-4 w-4" />
                Try again
              </button>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (!status) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800">
            <Activity className="h-5 w-5 text-slate-500" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Fatigue monitoring
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              No fatigue assessment is currently available for this driver.
              This does not indicate that the driver has been cleared for duty.
            </p>
          </div>
        </div>
      </section>
    );
  }

  const risk = RISK_CONFIGURATION[status.riskLevel];
  const RiskIcon = risk.icon;
  const isAcknowledged = Boolean(status.acknowledgedAt);
  const canConfirm =
    canAcknowledge &&
    status.requiresAction &&
    !isAcknowledged &&
    !isAcknowledging &&
    Boolean(onAcknowledge);

  return (
    <section
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950"
      aria-labelledby="fatigue-status-title"
      aria-busy={isLoading || isAcknowledging}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-slate-100 p-2 dark:bg-slate-800">
            <Activity className="h-5 w-5 text-slate-700 dark:text-slate-300" />
          </div>

          <div>
            <h3
              id="fatigue-status-title"
              className="font-semibold text-slate-900 dark:text-white"
            >
              Fatigue risk monitoring
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Operational safety indicators
            </p>
          </div>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            aria-label="Refresh fatigue status"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        )}
      </div>

      <div className="space-y-5 p-5">
        {error && (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
          >
            The latest refresh failed. The displayed information may be
            outdated. {error}
          </div>
        )}

        <div className={`rounded-xl border p-4 ${risk.className}`}>
          <div className="flex items-start gap-3">
            <RiskIcon
              className={`mt-0.5 h-6 w-6 shrink-0 ${risk.iconClassName}`}
              aria-hidden="true"
            />

            <div className="min-w-0">
              <p className="font-semibold">{risk.label}</p>
              <p className="mt-1 text-sm leading-relaxed opacity-90">
                {risk.description}
              </p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Driver reference
              </p>
              <p className="mt-1 break-words text-sm font-medium text-slate-800 dark:text-slate-200">
                {status.driverReference}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Observed
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                {formatTimestamp(status.observedAt)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 sm:col-span-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Signal source
              </p>
              <p className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                {SOURCE_LABELS[status.source]}
              </p>
            </div>
          </div>
        </div>

        {status.indicators && status.indicators.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Reported indicators
            </h4>

            <ul className="mt-2 space-y-2">
              {status.indicators.map((indicator, index) => (
                <li
                  key={`${status.id}-indicator-${index}`}
                  className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                  <span>{indicator}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {status.recommendation && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Recommended operational response
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {status.recommendation}
            </p>
          </div>
        )}

        {status.requiresAction && (
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2">
              {isAcknowledged ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              )}

              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {isAcknowledged
                    ? "Safety alert acknowledged"
                    : "Safety action required"}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {isAcknowledged
                    ? `Acknowledged ${formatTimestamp(status.acknowledgedAt!)}${
                        status.acknowledgedBy
                          ? ` by ${status.acknowledgedBy}`
                          : ""
                      }.`
                    : "Acknowledgement records that the alert was reviewed. It does not clear the driver for duty."}
                </p>
              </div>
            </div>

            {canConfirm && (
              <button
                type="button"
                onClick={() => onAcknowledge?.(status)}
                disabled={isAcknowledging}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
              >
                {isAcknowledging && (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                )}
                Acknowledge alert
              </button>
            )}
          </div>
        )}

        <div className="flex items-start gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Fatigue indicators are operational risk signals, not medical
            diagnoses or definitive proof of fitness or unfitness to drive.
            Apply approved safety procedures and human review. Thresholds,
            signal interpretation, and escalation rules must be configured
            and enforced by the organization's backend policies.
          </p>
        </div>
      </div>
    </section>
  );
}
