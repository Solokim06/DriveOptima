import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Clock3,
  Fuel,
  Leaf,
  Loader2,
  RefreshCw,
  Route,
  ShieldCheck,
  Trophy,
  Truck,
  Wallet,
  XCircle,
} from "lucide-react";

type MetricQuality = "verified" | "estimated" | "mixed" | "unknown";

interface RouteMetric {
  value: number | null;
  unit?: string;
  quality?: MetricQuality;
}

interface RouteSolution {
  id: string;
  name: string;
  description?: string;
  solver?: string;
  status?: "completed" | "feasible" | "infeasible" | "failed";
  objectiveScore?: number | null;
  distance?: RouteMetric;
  duration?: RouteMetric;
  cost?: RouteMetric;
  fuel?: RouteMetric;
  emissions?: RouteMetric;
  onTimeRate?: RouteMetric;
  safetyScore?: RouteMetric;
  vehicleCount?: number;
  stopCount?: number;
  constraintViolations?: number;
  warnings?: string[];
  isRecommended?: boolean;
  createdAt?: string;
}

interface RouteComparisonResponse {
  data?: {
    solutions?: RouteSolution[];
    baseline?: RouteSolution;
    recommendedSolutionId?: string | null;
    currency?: string;
    distanceUnit?: string;
    durationUnit?: string;
    generatedAt?: string;
  };
}

interface RouteComparisonCardsProps {
  optimizationJobId: string;
  apiBaseUrl?: string;
  currency?: string;
  selectedSolutionId?: string;
  onSelectSolution?: (solution: RouteSolution) => void;
  onRefresh?: () => void;
  className?: string;
  compact?: boolean;
}

interface MetricDefinition {
  key: keyof Pick<
    RouteSolution,
    | "distance"
    | "duration"
    | "cost"
    | "fuel"
    | "emissions"
    | "onTimeRate"
    | "safetyScore"
  >;
  label: string;
  icon: typeof Route;
  lowerIsBetter: boolean;
}

const METRICS: MetricDefinition[] = [
  { key: "distance", label: "Distance", icon: Route, lowerIsBetter: true },
  { key: "duration", label: "Duration", icon: Clock3, lowerIsBetter: true },
  { key: "cost", label: "Operating cost", icon: Wallet, lowerIsBetter: true },
  { key: "fuel", label: "Fuel consumption", icon: Fuel, lowerIsBetter: true },
  { key: "emissions", label: "Emissions", icon: Leaf, lowerIsBetter: true },
  { key: "onTimeRate", label: "On-time rate", icon: Truck, lowerIsBetter: false },
  { key: "safetyScore", label: "Safety score", icon: ShieldCheck, lowerIsBetter: false },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseMetric(value: unknown): RouteMetric | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return { value, quality: "unknown" };
  }

  if (!isRecord(value)) return undefined;

  const numericValue =
    typeof value.value === "number" && Number.isFinite(value.value)
      ? value.value
      : null;

  const quality = [
    "verified",
    "estimated",
    "mixed",
    "unknown",
  ].includes(String(value.quality))
    ? (value.quality as MetricQuality)
    : "unknown";

  return {
    value: numericValue,
    unit: typeof value.unit === "string" ? value.unit : undefined,
    quality,
  };
}

function parseSolution(value: unknown): RouteSolution | null {
  if (!isRecord(value) || typeof value.id !== "string") return null;

  const status = [
    "completed",
    "feasible",
    "infeasible",
    "failed",
  ].includes(String(value.status))
    ? (value.status as RouteSolution["status"])
    : undefined;

  const metricKeys = [
    "distance",
    "duration",
    "cost",
    "fuel",
    "emissions",
    "onTimeRate",
    "safetyScore",
  ] as const;

  const metrics: Partial<RouteSolution> = {};

  for (const key of metricKeys) {
    const metric = parseMetric(value[key]);
    if (metric) {
      Object.assign(metrics, { [key]: metric });
    }
  }

  return {
    id: value.id,
    name: typeof value.name === "string" ? value.name : "Unnamed solution",
    description:
      typeof value.description === "string" ? value.description : undefined,
    solver: typeof value.solver === "string" ? value.solver : undefined,
    status,
    objectiveScore:
      typeof value.objectiveScore === "number" &&
      Number.isFinite(value.objectiveScore)
        ? value.objectiveScore
        : null,
    ...metrics,
    vehicleCount:
      typeof value.vehicleCount === "number" ? value.vehicleCount : undefined,
    stopCount:
      typeof value.stopCount === "number" ? value.stopCount : undefined,
    constraintViolations:
      typeof value.constraintViolations === "number"
        ? value.constraintViolations
        : undefined,
    warnings: Array.isArray(value.warnings)
      ? value.warnings.filter(
          (warning): warning is string => typeof warning === "string",
        )
      : [],
    isRecommended: value.isRecommended === true,
    createdAt:
      typeof value.createdAt === "string" ? value.createdAt : undefined,
  };
}

function formatNumber(value: number, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits,
  }).format(value);
}

function formatMetric(
  metric: RouteMetric | undefined,
  key: MetricDefinition["key"],
  currency: string,
): string {
  if (!metric || metric.value === null) return "Not available";

  const value = metric.value;
  const unit = metric.unit;

  if (key === "cost") {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  }

  if (key === "onTimeRate" || key === "safetyScore") {
    return `${formatNumber(value)}${unit ?? "%"}`;
  }

  return `${formatNumber(value)}${unit ? ` ${unit}` : ""}`;
}

function getQualityLabel(quality?: MetricQuality): string {
  switch (quality) {
    case "verified":
      return "Verified";
    case "estimated":
      return "Estimated";
    case "mixed":
      return "Mixed";
    default:
      return "Quality unknown";
  }
}

function getStatusStyle(status?: RouteSolution["status"]) {
  switch (status) {
    case "completed":
      return "bg-emerald-50 text-emerald-700";
    case "feasible":
      return "bg-blue-50 text-blue-700";
    case "infeasible":
      return "bg-amber-50 text-amber-700";
    case "failed":
      return "bg-red-50 text-red-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function calculateImprovement(
  baseline: RouteMetric | undefined,
  candidate: RouteMetric | undefined,
  lowerIsBetter: boolean,
): number | null {
  if (
    !baseline ||
    !candidate ||
    baseline.value === null ||
    candidate.value === null ||
    baseline.value === 0
  ) {
    return null;
  }

  const raw =
    ((baseline.value - candidate.value) / Math.abs(baseline.value)) * 100;

  return lowerIsBetter ? raw : -raw;
}

export default function RouteComparisonCards({
  optimizationJobId,
  apiBaseUrl,
  currency = "KES",
  selectedSolutionId,
  onSelectSolution,
  onRefresh,
  className = "",
  compact = false,
}: RouteComparisonCardsProps) {
  const [solutions, setSolutions] = useState<RouteSolution[]>([]);
  const [baseline, setBaseline] = useState<RouteSolution | null>(null);
  const [recommendedSolutionId, setRecommendedSolutionId] = useState<
    string | null
  >(null);
  const [serverCurrency, setServerCurrency] = useState(currency);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const endpoint = useMemo(() => {
    const base = (
      apiBaseUrl ||
      import.meta.env.VITE_API_BASE_URL ||
      "/api/v1"
    ).replace(/\/$/, "");

    return `${base}/optimization/jobs/${encodeURIComponent(
      optimizationJobId,
    )}/comparison`;
  }, [apiBaseUrl, optimizationJobId]);

  const fetchComparison = useCallback(
    async (signal?: AbortSignal) => {
      if (!optimizationJobId) {
        setError("An optimization job ID is required.");
        setLoading(false);
        return;
      }

      try {
        setError(null);

        const response = await fetch(endpoint, {
          method: "GET",
          credentials: "include",
          headers: { Accept: "application/json" },
          signal,
        });

        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? "Comparison results are not available for this optimization job."
              : `Unable to load route comparisons (${response.status}).`,
          );
        }

        const payload = (await response.json()) as RouteComparisonResponse;
        const result = payload.data;

        if (!result || !Array.isArray(result.solutions)) {
          throw new Error("The server returned an invalid comparison response.");
        }

        const parsedSolutions = result.solutions
          .map(parseSolution)
          .filter((item): item is RouteSolution => item !== null);

        setSolutions(parsedSolutions);
        setBaseline(result.baseline ? parseSolution(result.baseline) : null);
        setRecommendedSolutionId(
          typeof result.recommendedSolutionId === "string"
            ? result.recommendedSolutionId
            : parsedSolutions.find((item) => item.isRecommended)?.id ?? null,
        );

        setServerCurrency(
          typeof result.currency === "string" ? result.currency : currency,
        );

        setGeneratedAt(
          typeof result.generatedAt === "string" ? result.generatedAt : null,
        );
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "An unexpected error occurred while loading comparisons.",
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [currency, endpoint, optimizationJobId],
  );

  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setRefreshing(false);
    setSolutions([]);
    setBaseline(null);

    void fetchComparison(controller.signal);

    return () => controller.abort();
  }, [fetchComparison]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    void fetchComparison();
    onRefresh?.();
  }, [fetchComparison, onRefresh]);

  const rankedSolutions = useMemo(() => {
    return [...solutions].sort((a, b) => {
      if (a.id === recommendedSolutionId) return -1;
      if (b.id === recommendedSolutionId) return 1;

      const aScore = a.objectiveScore;
      const bScore = b.objectiveScore;

      if (aScore === null || aScore === undefined) return 1;
      if (bScore === null || bScore === undefined) return -1;

      return aScore - bScore;
    });
  }, [recommendedSolutionId, solutions]);

  if (loading) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-2xl border border-slate-200 bg-white p-8">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          Loading optimization alternatives...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
        <div className="flex items-start gap-3">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-red-900">
              Unable to load route comparisons
            </h3>
            <p className="mt-1 text-sm text-red-800">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-red-800 shadow-sm hover:bg-red-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (rankedSolutions.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <Route className="mx-auto h-8 w-8 text-slate-300" />
        <h3 className="mt-3 text-sm font-semibold text-slate-800">
          No alternative solutions yet
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          Completed solver alternatives will appear here when the optimization
          service publishes comparison results.
        </p>
        <button
          type="button"
          onClick={refresh}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh results
        </button>
      </div>
    );
  }

  return (
    <section className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Optimization alternatives
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Compare solver-generated solutions before selecting a route plan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-600">
            {rankedSolutions.length} solution
            {rankedSolutions.length === 1 ? "" : "s"}
          </span>
          <button
            type="button"
            onClick={refresh}
            disabled={refreshing}
            aria-label="Refresh route comparisons"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
          </button>
        </div>
      </div>

      {baseline && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Baseline plan
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {baseline.name}
              </p>
            </div>
            <span className="rounded-full bg-slate-200 px-3 py-1 text-xs text-slate-700">
              Reference
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {METRICS.slice(0, 4).map((metric) => {
              const Icon = metric.icon;
              const value = baseline[metric.key] as RouteMetric | undefined;

              return (
                <div key={metric.key}>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Icon className="h-3.5 w-3.5" />
                    {metric.label}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-800">
                    {formatMetric(value, metric.key, serverCurrency)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div
        className={`grid gap-4 ${
          compact
            ? "grid-cols-1"
            : "grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3"
        }`}
      >
        {rankedSolutions.map((solution, index) => {
          const isRecommended =
            solution.id === recommendedSolutionId || solution.isRecommended;
          const isSelected = solution.id === selectedSolutionId;
          const isSelectable =
            solution.status === "completed" || solution.status === "feasible";

          return (
            <article
              key={solution.id}
              className={`relative overflow-hidden rounded-2xl border bg-white transition ${
                isSelected
                  ? "border-blue-500 ring-2 ring-blue-100"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              {isRecommended && (
                <div className="flex items-center gap-2 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-800">
                  <Trophy className="h-3.5 w-3.5" />
                  Recommended by optimization service
                </div>
              )}

              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="truncate text-sm font-semibold text-slate-900">
                        {solution.name}
                      </h4>
                      {index === 0 && !isRecommended && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          First result
                        </span>
                      )}
                    </div>
                    {solution.description && (
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        {solution.description}
                      </p>
                    )}
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${getStatusStyle(
                      solution.status,
                    )}`}
                  >
                    {solution.status ?? "Unknown"}
                  </span>
                </div>

                {solution.solver && (
                  <p className="mt-2 text-[11px] text-slate-400">
                    Solver: {solution.solver}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3">
                  {METRICS.map((metric) => {
                    const Icon = metric.icon;
                    const current = solution[metric.key] as
                      | RouteMetric
                      | undefined;

                    const base = baseline?.[metric.key] as
                      | RouteMetric
                      | undefined;

                    const improvement = calculateImprovement(
                      base,
                      current,
                      metric.lowerIsBetter,
                    );

                    const quality = current?.quality;

                    return (
                      <div
                        key={metric.key}
                        className="min-w-0 rounded-xl bg-slate-50 p-3"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{metric.label}</span>
                        </div>

                        <p className="mt-2 truncate text-sm font-semibold text-slate-900">
                          {formatMetric(current, metric.key, serverCurrency)}
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {improvement !== null && (
                            <span
                              className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${
                                improvement >= 0
                                  ? "text-emerald-700"
                                  : "text-red-600"
                              }`}
                            >
                              {improvement >= 0 ? (
                                <ArrowDownRight className="h-3 w-3" />
                              ) : (
                                <ArrowUpRight className="h-3 w-3" />
                              )}
                              {Math.abs(improvement).toFixed(1)}%
                            </span>
                          )}

                          {current && (
                            <span
                              className="truncate text-[9px] text-slate-400"
                              title={getQualityLabel(quality)}
                            >
                              {getQualityLabel(quality)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
                  <div>
                    <p className="text-[10px] text-slate-400">Vehicles</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {solution.vehicleCount ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Stops</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {solution.stopCount ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">
                      Constraint violations
                    </p>
                    <p
                      className={`mt-1 text-sm font-semibold ${
                        (solution.constraintViolations ?? 0) > 0
                          ? "text-amber-700"
                          : "text-emerald-700"
                      }`}
                    >
                      {solution.constraintViolations ?? "—"}
                    </p>
                  </div>
                </div>

                {solution.warnings && solution.warnings.length > 0 && (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Solver warnings
                    </div>
                    <ul className="mt-2 space-y-1">
                      {solution.warnings.slice(0, 3).map((warning, warningIndex) => (
                        <li
                          key={`${solution.id}-warning-${warningIndex}`}
                          className="text-[11px] leading-4 text-amber-800"
                        >
                          • {warning}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!isSelectable || !onSelectSolution}
                  onClick={() => onSelectSolution?.(solution)}
                  className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    isSelected
                      ? "bg-blue-700 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {isSelected ? (
                    <>
                      <Check className="h-4 w-4" />
                      Selected solution
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      Select this solution
                    </>
                  )}
                </button>

                {!isSelectable && (
                  <p className="mt-2 text-center text-[10px] text-slate-400">
                    This solution cannot be selected in its current state.
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {generatedAt && (
        <p className="text-right text-[10px] text-slate-400">
          Comparison generated: {new Date(generatedAt).toLocaleString()}
        </p>
      )}

      <p className="text-xs leading-5 text-slate-500">
        Percentage changes compare each alternative with the baseline when
        both values are available. Metric quality labels reflect the source
        metadata; estimated values should not be treated as verified
        operational outcomes.
      </p>
    </section>
  );
}
