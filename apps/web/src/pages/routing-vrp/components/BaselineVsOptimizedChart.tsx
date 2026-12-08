import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Clock3,
  DollarSign,
  Fuel,
  Leaf,
  RefreshCw,
  Route,
  ShieldCheck
} from "lucide-react";

type MetricKey =
  | "distanceKm"
  | "durationMinutes"
  | "cost"
  | "fuelLitres"
  | "emissionsKg"
  | "onTimeRate"
  | "safetyIncidents";

interface PerformanceMetrics {
  distanceKm?: number;
  durationMinutes?: number;
  cost?: number;
  fuelLitres?: number;
  emissionsKg?: number;
  onTimeRate?: number;
  safetyIncidents?: number;
}

interface PerformanceSnapshot {
  label?: string;
  baseline: PerformanceMetrics;
  optimized: PerformanceMetrics;
  currency?: string;
  distanceUnit?: string;
  fuelUnit?: string;
  emissionsUnit?: string;
  calculatedAt?: string;
  dataQuality?: "verified" | "estimated" | "mixed" | "unknown";
  notes?: string[];
}

interface ApiResponse<T> {
  data?: T;
  message?: string;
  error?: string;
}

interface BaselineVsOptimizedChartProps {
  optimizationJobId: string;
  apiBaseUrl?: string;
  currency?: string;
  className?: string;
  compact?: boolean;
  onRefresh?: () => void;
}

interface MetricDefinition {
  key: MetricKey;
  label: string;
  unit: string;
  icon: typeof Route;
  lowerIsBetter: boolean;
  format: (value: number, currency: string) => string;
}

const DEFAULT_API_BASE =
  import.meta.env["VITE_API_BASE_URL"]?.replace(/\/$/, "") || "/api/v1";

const METRICS: MetricDefinition[] = [
  {
    key: "distanceKm",
    label: "Total distance",
    unit: "km",
    icon: Route,
    lowerIsBetter: true,
    format: (value) => `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })} km`,
  },
  {
    key: "durationMinutes",
    label: "Total duration",
    unit: "min",
    icon: Clock3,
    lowerIsBetter: true,
    format: (value) => formatDuration(value),
  },
  {
    key: "cost",
    label: "Operating cost",
    unit: "",
    icon: DollarSign,
    lowerIsBetter: true,
    format: (value, currency) =>
      `${currency} ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
  },
  {
    key: "fuelLitres",
    label: "Fuel consumption",
    unit: "L",
    icon: Fuel,
    lowerIsBetter: true,
    format: (value) => `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })} L`,
  },
  {
    key: "emissionsKg",
    label: "Estimated emissions",
    unit: "kg CO₂e",
    icon: Leaf,
    lowerIsBetter: true,
    format: (value) => `${value.toLocaleString(undefined, { maximumFractionDigits: 1 })} kg`,
  },
  {
    key: "onTimeRate",
    label: "On-time performance",
    unit: "%",
    icon: Activity,
    lowerIsBetter: false,
    format: (value) => `${value.toFixed(1)}%`,
  },
  {
    key: "safetyIncidents",
    label: "Safety incidents",
    unit: "",
    icon: ShieldCheck,
    lowerIsBetter: true,
    format: (value) => value.toLocaleString(),
  },
];

function formatDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes < 0) return "—";

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = Math.round(minutes % 60);

  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours} hr`;

  return `${hours} hr ${remainingMinutes} min`;
}

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/$/, "");
}

function isFiniteMetric(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function validateSnapshot(value: unknown): value is PerformanceSnapshot {
  if (!value || typeof value !== "object") return false;

  const candidate = value as PerformanceSnapshot;

  return (
    Boolean(candidate.baseline) &&
    typeof candidate.baseline === "object" &&
    Boolean(candidate.optimized) &&
    typeof candidate.optimized === "object"
  );
}

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as ApiResponse<T>;

  if (!response.ok) {
    throw new Error(
      payload.message || payload.error || `Request failed (${response.status})`,
    );
  }

  if (payload.data === undefined) {
    throw new Error("The server returned an invalid performance report.");
  }

  return payload.data;
}

function calculateChange(
  baseline: number,
  optimized: number,
  lowerIsBetter: boolean,
): { percentage: number; improved: boolean | null; absolute: number } {
  const absolute = optimized - baseline;

  if (baseline === 0) {
    return {
      percentage: 0,
      improved: optimized === 0 ? null : lowerIsBetter ? false : true,
      absolute,
    };
  }

  const percentage = (absolute / Math.abs(baseline)) * 100;

  return {
    percentage,
    improved:
      absolute === 0
        ? null
        : lowerIsBetter
          ? absolute < 0
          : absolute > 0,
    absolute,
  };
}

function MetricComparison({
  definition,
  baseline,
  optimized,
  currency,
}: {
  definition: MetricDefinition;
  baseline: number | undefined;
  optimized: number | undefined;
  currency: string;
}) {
  const Icon = definition.icon;

  if (!isFiniteMetric(baseline) || !isFiniteMetric(optimized)) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 text-slate-500">
          <Icon className="h-4 w-4" />
          <span className="text-sm font-medium">{definition.label}</span>
        </div>
        <p className="mt-3 text-lg font-semibold text-slate-400">Unavailable</p>
        <p className="mt-1 text-xs text-slate-400">
          Metric not supplied by the optimization service.
        </p>
      </div>
    );
  }

  const change = calculateChange(
    baseline,
    optimized,
    definition.lowerIsBetter,
  );

  const improved = change.improved === true;
  const worsened = change.improved === false;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-slate-600">
          <Icon className="h-4 w-4 shrink-0" />
          <span className="truncate text-sm font-medium">
            {definition.label}
          </span>
        </div>

        {change.improved !== null && (
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${
              improved
                ? "bg-emerald-50 text-emerald-700"
                : worsened
                  ? "bg-red-50 text-red-700"
                  : "bg-slate-100 text-slate-600"
            }`}
          >
            {improved ? (
              <ArrowDownRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowUpRight className="h-3.5 w-3.5" />
            )}
            {Math.abs(change.percentage).toFixed(1)}%
          </span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <p className="text-xs text-slate-400">Baseline</p>
          <p className="mt-1 text-sm font-semibold text-slate-700">
            {definition.format(baseline, currency)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-400">Optimized</p>
          <p className="mt-1 text-sm font-semibold text-slate-950">
            {definition.format(optimized, currency)}
          </p>
        </div>
      </div>

      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-slate-400"
          style={{
            width: `${
              baseline === 0
                ? optimized === 0
                  ? 0
                  : 100
                : Math.min(100, (optimized / baseline) * 100)
            }%`,
          }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-slate-400">
        <span>Baseline reference</span>
        <span>Relative magnitude</span>
      </div>
    </div>
  );
}

function ComparisonBar({
  label,
  baseline,
  optimized,
  formatter,
}: {
  label: string;
  baseline: number | undefined;
  optimized: number | undefined;
  formatter: (value: number) => string;
}) {
  if (!isFiniteMetric(baseline) || !isFiniteMetric(optimized)) {
    return null;
  }

  const maximum = Math.max(baseline, optimized, 1);
  const baselineWidth = (baseline / maximum) * 100;
  const optimizedWidth = (optimized / maximum) * 100;

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-slate-700">{label}</p>
      <div className="space-y-1.5">
        <div className="flex items-center gap-3">
          <span className="w-20 shrink-0 text-xs text-slate-500">
            Baseline
          </span>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-slate-400"
              style={{ width: `${baselineWidth}%` }}
            />
          </div>
          <span className="w-24 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-700">
            {formatter(baseline)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="w-20 shrink-0 text-xs text-slate-500">
            Optimized
          </span>
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-600"
              style={{ width: `${optimizedWidth}%` }}
            />
          </div>
          <span className="w-24 shrink-0 text-right text-xs font-semibold tabular-nums text-slate-900">
            {formatter(optimized)}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function BaselineVsOptimizedChart({
  optimizationJobId,
  apiBaseUrl,
  currency,
  className = "",
  compact = false,
  onRefresh,
}: BaselineVsOptimizedChartProps) {
  const baseUrl = normalizeBaseUrl(apiBaseUrl || DEFAULT_API_BASE);

  const [snapshot, setSnapshot] = useState<PerformanceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const endpoint = useMemo(
    () =>
      `${baseUrl}/optimization/jobs/${encodeURIComponent(
        optimizationJobId,
      )}/comparison`,
    [baseUrl, optimizationJobId],
  );

  const loadComparison = useCallback(
    async (silent = false) => {
      if (!optimizationJobId) {
        setError("An optimization job ID is required.");
        setLoading(false);
        return;
      }

      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError(null);

      try {
        const response = await fetch(endpoint, {
          credentials: "include",
          headers: { Accept: "application/json" },
        });

        const data = await parseResponse<PerformanceSnapshot>(response);

        if (!validateSnapshot(data)) {
          throw new Error("The comparison response has an invalid structure.");
        }

        setSnapshot(data);
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load route performance comparison.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [endpoint, optimizationJobId],
  );

  useEffect(() => {
    void loadComparison();

    return () => {
      // No shared request state is retained between component instances.
    };
  }, [loadComparison]);

  const effectiveCurrency = currency || snapshot?.currency || "KES";

  const availableMetrics = useMemo(
    () =>
      METRICS.filter(
        (metric) =>
          isFiniteMetric(snapshot?.baseline[metric.key]) &&
          isFiniteMetric(snapshot?.optimized[metric.key]),
      ),
    [snapshot],
  );

  const improvements = useMemo(() => {
    if (!snapshot) return null;

    return METRICS.reduce(
      (result, metric) => {
        const baseline = snapshot.baseline[metric.key];
        const optimized = snapshot.optimized[metric.key];

        if (!isFiniteMetric(baseline) || !isFiniteMetric(optimized)) {
          return result;
        }

        const change = calculateChange(
          baseline,
          optimized,
          metric.lowerIsBetter,
        );

        if (change.improved === true) result.improved += 1;
        if (change.improved === false) result.worsened += 1;

        return result;
      },
      { improved: 0, worsened: 0 },
    );
  }, [snapshot]);

  if (loading) {
    return (
      <div className="flex min-h-52 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
        <div className="text-center">
          <RefreshCw className="mx-auto h-6 w-6 animate-spin text-blue-600" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            Loading performance comparison...
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Retrieving baseline and optimized route metrics.
          </p>
        </div>
      </div>
    );
  }

  if (error && !snapshot) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-5"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-red-900">
              Comparison unavailable
            </p>
            <p className="mt-1 text-sm text-red-800">{error}</p>
            <button
              type="button"
              onClick={() => void loadComparison()}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
        <BarChart3 className="mx-auto h-8 w-8 text-slate-400" />
        <p className="mt-3 text-sm font-semibold text-slate-800">
          No comparison data
        </p>
        <p className="mt-1 text-xs text-slate-500">
          The optimization service has not supplied a performance comparison.
        </p>
      </div>
    );
  }

  return (
    <div className={`space-y-5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Route performance overview
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {snapshot.label || "Baseline compared with optimized solution"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {snapshot.dataQuality && (
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                snapshot.dataQuality === "verified"
                  ? "bg-emerald-50 text-emerald-700"
                  : snapshot.dataQuality === "estimated"
                    ? "bg-amber-50 text-amber-700"
                    : "bg-slate-100 text-slate-600"
              }`}
            >
              {snapshot.dataQuality === "verified"
                ? "Verified data"
                : snapshot.dataQuality === "estimated"
                  ? "Estimated data"
                  : snapshot.dataQuality === "mixed"
                    ? "Mixed data"
                    : "Data quality unknown"}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              void loadComparison(true);
              onRefresh?.();
            }}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          Showing the last successfully retrieved comparison. Refresh warning:{" "}
          {error}
        </div>
      )}

      {improvements && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Metrics available</p>
            <p className="mt-1 text-2xl font-semibold text-slate-950">
              {availableMetrics.length}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs text-emerald-700">Improved metrics</p>
            <p className="mt-1 text-2xl font-semibold text-emerald-900">
              {improvements.improved}
            </p>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-xs text-red-700">Worsened metrics</p>
            <p className="mt-1 text-2xl font-semibold text-red-900">
              {improvements.worsened}
            </p>
          </div>
        </div>
      )}

      {availableMetrics.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
          <Activity className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            No comparable metrics supplied
          </p>
          <p className="mt-1 text-xs text-slate-500">
            The optimization service returned no valid baseline and optimized
            metric pairs.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {METRICS.map((metric) => (
              <MetricComparison
                key={metric.key}
                definition={metric}
                baseline={snapshot.baseline[metric.key]}
                optimized={snapshot.optimized[metric.key]}
                currency={effectiveCurrency}
              />
            ))}
          </div>

          {!compact && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="mb-5">
                <h3 className="text-sm font-semibold text-slate-900">
                  Relative performance visualization
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Bars compare each metric against its own baseline. They are
                  not a shared-unit chart.
                </p>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <ComparisonBar
                  label="Distance"
                  baseline={snapshot.baseline.distanceKm}
                  optimized={snapshot.optimized.distanceKm}
                  formatter={(value) => `${value.toFixed(1)} km`}
                />
                <ComparisonBar
                  label="Duration"
                  baseline={snapshot.baseline.durationMinutes}
                  optimized={snapshot.optimized.durationMinutes}
                  formatter={formatDuration}
                />
                <ComparisonBar
                  label="Operating cost"
                  baseline={snapshot.baseline.cost}
                  optimized={snapshot.optimized.cost}
                  formatter={(value) =>
                    `${effectiveCurrency} ${value.toLocaleString()}`
                  }
                />
                <ComparisonBar
                  label="Emissions"
                  baseline={snapshot.baseline.emissionsKg}
                  optimized={snapshot.optimized.emissionsKg}
                  formatter={(value) => `${value.toFixed(1)} kg`}
                />
              </div>
            </div>
          )}
        </>
      )}

      {snapshot.notes && snapshot.notes.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-800">
            Optimization notes
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
            {snapshot.notes.map((note, index) => (
              <li key={`${index}-${note}`}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {snapshot.calculatedAt && (
        <p className="text-right text-xs text-slate-400">
          Report generated:{" "}
          {new Date(snapshot.calculatedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}
