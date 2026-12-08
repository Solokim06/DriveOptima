import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  Gauge,
  Info,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
  Truck,
  XCircle,
} from "lucide-react";

export type DriverScoreCategory =
  | "safety"
  | "compliance"
  | "efficiency"
  | "service"
  | "reliability"
  | "vehicle_care";

export type DriverScoreTrend = "improving" | "declining" | "stable" | "insufficient_data";

export type DriverScoreStatus =
  | "excellent"
  | "good"
  | "watch"
  | "critical"
  | "insufficient_data";

export type DriverScorePeriod = "7d" | "30d" | "90d" | "12m";

export interface DriverScoreMetric {
  category: DriverScoreCategory;
  label: string;
  score: number | null;
  weight: number;
  previousScore?: number | null;
  trend?: DriverScoreTrend;
  eventCount?: number | null;
  exposureDistanceKm?: number | null;
  dataCoveragePercent?: number | null;
  description?: string;
  benchmark?: number | null;
  source?: string;
}

export interface DriverScoreHistoryPoint {
  period: string;
  score: number | null;
  recordedAt?: string;
}

export interface DriverScoreAlert {
  id: string;
  severity: "info" | "warning" | "critical";
  title: string;
  description: string;
  category?: DriverScoreCategory;
  occurredAt?: string;
  requiresAction?: boolean;
  actionLabel?: string;
}

export interface DriverScorecardData {
  safetyEvents?: number;
  onTimeRate?: number;
  assessmentCoverage?: number;
  driverId: string;
  driverName?: string;
  employeeNumber?: string;
  overallScore: number | null;
  previousOverallScore?: number | null;
  status: DriverScoreStatus;
  trend: DriverScoreTrend;
  period: DriverScorePeriod;
  periodLabel?: string;
  metrics: DriverScoreMetric[];
  history?: DriverScoreHistoryPoint[];
  alerts?: DriverScoreAlert[];
  totalDistanceKm?: number | null;
  totalTrips?: number | null;
  completedTrips?: number | null;
  safetyIncidents?: number | null;
  complianceIssues?: number | null;
  dataCoveragePercent?: number | null;
  benchmarkScore?: number | null;
  scoreModelVersion?: string;
  generatedAt?: string;
  lastUpdatedAt?: string;
  methodology?: string;
  limitations?: string[];
}

export interface DriverScorecardProps {
  data: DriverScorecardData | null;
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onPeriodChange?: (period: DriverScorePeriod) => void;
  onMetricSelect?: (metric: DriverScoreMetric) => void;
  onAlertAction?: (alert: DriverScoreAlert) => void;
  onExport?: () => void;
  compact?: boolean;
  showHistory?: boolean;
  showAlerts?: boolean;
}

const CATEGORY_CONFIG: Record<
  DriverScoreCategory,
  { label: string; description: string }
> = {
  safety: {
    label: "Safety",
    description: "Validated safety events, incidents, and risk indicators.",
  },
  compliance: {
    label: "Compliance",
    description: "Licence, training, policy, and regulatory compliance records.",
  },
  efficiency: {
    label: "Efficiency",
    description: "Fuel, energy, idling, and resource efficiency.",
  },
  service: {
    label: "Service",
    description: "Delivery quality, customer experience, and service outcomes.",
  },
  reliability: {
    label: "Reliability",
    description: "Schedule adherence, trip completion, and operational consistency.",
  },
  vehicle_care: {
    label: "Vehicle care",
    description: "Vehicle inspection, reporting, and responsible vehicle handling.",
  },
};

const STATUS_CONFIG: Record<
  DriverScoreStatus,
  { label: string; className: string; description: string }
> = {
  excellent: {
    label: "Excellent",
    className: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    description: "Strong performance against the configured scoring model.",
  },
  good: {
    label: "Good",
    className: "bg-blue-50 text-blue-700 ring-blue-200",
    description: "Performance is within the expected operating range.",
  },
  watch: {
    label: "Needs attention",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
    description: "One or more performance areas need review.",
  },
  critical: {
    label: "Critical review",
    className: "bg-rose-50 text-rose-700 ring-rose-200",
    description: "Significant indicators require prompt human review.",
  },
  insufficient_data: {
    label: "Insufficient data",
    className: "bg-slate-100 text-slate-600 ring-slate-200",
    description: "There is not enough validated data for a reliable score.",
  },
};

const PERIOD_OPTIONS: Array<{ value: DriverScorePeriod; label: string }> = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "12m", label: "12 months" },
];

function classNames(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

function clampScore(score: number): number {
  return Math.max(0, Math.min(100, score));
}

function formatScore(score: number | null | undefined): string {
  if (score === null || score === undefined || !Number.isFinite(score)) {
    return "—";
  }
  return `${Math.round(clampScore(score))}`;
}

function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "Not available";
  }
  return `${Math.round(value)}%`;
}

function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 1,
  }).format(value);
}

function formatDate(value?: string | null): string {
  if (!value) return "Not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getScoreColor(score: number | null): string {
  if (score === null || !Number.isFinite(score)) return "text-slate-400";
  if (score >= 85) return "text-emerald-600";
  if (score >= 70) return "text-blue-600";
  if (score >= 50) return "text-amber-600";
  return "text-rose-600";
}

function getScoreBarColor(score: number | null): string {
  if (score === null || !Number.isFinite(score)) return "bg-slate-300";
  if (score >= 85) return "bg-emerald-500";
  if (score >= 70) return "bg-blue-500";
  if (score >= 50) return "bg-amber-500";
  return "bg-rose-500";
}

function getCategoryIcon(category: DriverScoreCategory) {
  switch (category) {
    case "safety":
      return ShieldCheck;
    case "compliance":
      return CheckCircle2;
    case "efficiency":
      return Gauge;
    case "service":
      return Award;
    case "reliability":
      return Clock3;
    case "vehicle_care":
      return Truck;
    default:
      return Activity;
  }
}

function calculateDelta(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | null {
  if (
    current === null ||
    current === undefined ||
    previous === null ||
    previous === undefined ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous)
  ) {
    return null;
  }

  return current - previous;
}

function TrendIndicator({ trend }: { trend: DriverScoreTrend }) {
  if (trend === "insufficient_data") {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
        <Info className="h-3.5 w-3.5" />
        Not enough data
      </span>
    );
  }

  if (trend === "improving") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
        <TrendingUp className="h-3.5 w-3.5" />
        Improving
      </span>
    );
  }

  if (trend === "declining") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700">
        <TrendingDown className="h-3.5 w-3.5" />
        Declining
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
      <Activity className="h-3.5 w-3.5" />
      Stable
    </span>
  );
}

function ScoreGauge({
  score,
  status,
}: {
  score: number | null;
  status: DriverScoreStatus;
}) {
  const radius = 66;
  const circumference = 2 * Math.PI * radius;
  const safeScore =
    score !== null && Number.isFinite(score) ? clampScore(score) : 0;
  const dashOffset = circumference * (1 - safeScore / 100);

  return (
    <div className="relative flex h-48 w-48 items-center justify-center">
      <svg
        viewBox="0 0 160 160"
        className="h-full w-full -rotate-90"
        role="img"
        aria-label={
          score === null
            ? "Overall score unavailable"
            : `Overall score ${formatScore(score)} out of 100`
        }
      >
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="12"
          className="text-slate-100"
        />
        {score !== null && (
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className={getScoreColor(score)}
            style={{ transition: "stroke-dashoffset 700ms ease" }}
          />
        )}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={classNames("text-5xl font-bold tracking-tight", getScoreColor(score))}>
          {formatScore(score)}
        </span>
        <span className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">
          Out of 100
        </span>
        <span className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          {STATUS_CONFIG[status].label}
        </span>
      </div>
    </div>
  );
}

function MetricCard({
  metric,
  onSelect,
}: {
  metric: DriverScoreMetric;
  onSelect?: (metric: DriverScoreMetric) => void;
}) {
  const Icon = getCategoryIcon(metric.category);
  const delta = calculateDelta(metric.score, metric.previousScore);
  const isClickable = Boolean(onSelect);

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
          <Icon className="h-4 w-4" />
        </span>
        <span className="text-right text-xs text-slate-400">
          Weight {formatPercent(metric.weight)}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-slate-900">
            {metric.label || CATEGORY_CONFIG[metric.category].label}
          </h4>
          <p className="mt-1 text-xs text-slate-500">
            {CATEGORY_CONFIG[metric.category].label}
          </p>
        </div>
        <span className={classNames("text-2xl font-bold tabular-nums", getScoreColor(metric.score))}>
          {formatScore(metric.score)}
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={classNames("h-full rounded-full transition-all", getScoreBarColor(metric.score))}
          style={{
            width: `${metric.score === null ? 0 : clampScore(metric.score)}%`,
          }}
        />
      </div>

      <div className="mt-3 flex min-h-5 flex-wrap items-center justify-between gap-2">
        {metric.trend ? (
          <TrendIndicator trend={metric.trend} />
        ) : delta !== null ? (
          <span
            className={classNames(
              "inline-flex items-center gap-1 text-xs font-medium",
              delta > 0
                ? "text-emerald-700"
                : delta < 0
                  ? "text-rose-700"
                  : "text-slate-500",
            )}
          >
            {delta > 0 ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : delta < 0 ? (
              <ArrowDownRight className="h-3.5 w-3.5" />
            ) : null}
            {delta > 0 ? "+" : ""}
            {delta.toFixed(1)} pts
          </span>
        ) : (
          <span className="text-xs text-slate-400">No comparison</span>
        )}

        {metric.dataCoveragePercent !== undefined &&
          metric.dataCoveragePercent !== null && (
            <span className="text-[11px] text-slate-400">
              {formatPercent(metric.dataCoveragePercent)} coverage
            </span>
          )}
      </div>
    </>
  );

  if (isClickable) {
    return (
      <button
        type="button"
        onClick={() => onSelect?.(metric)}
        className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-200 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      {content}
    </div>
  );
}

function ScoreHistoryChart({
  history,
}: {
  history: DriverScoreHistoryPoint[];
}) {
  const validPoints = history.filter(
    (point) =>
      point.score !== null &&
      point.score !== undefined &&
      Number.isFinite(point.score),
  );

  if (validPoints.length < 2) {
    return (
      <div className="flex min-h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center">
        <BarChart3 className="h-7 w-7 text-slate-300" />
        <p className="mt-2 text-sm font-medium text-slate-600">
          Not enough history yet
        </p>
        <p className="mt-1 text-xs text-slate-400">
          At least two recorded score periods are required to show a trend.
        </p>
      </div>
    );
  }

  const width = 640;
  const height = 210;
  const padding = { top: 18, right: 22, bottom: 36, left: 34 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const points = validPoints.map((point, index) => ({
    ...point,
    x:
      padding.left +
      (index / Math.max(1, validPoints.length - 1)) * plotWidth,
    y:
      padding.top +
      (1 - clampScore(point.score as number) / 100) * plotHeight,
  }));

  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  const lastPoint = points[points.length - 1];
  const firstPoint = points[0];
  if (!lastPoint || !firstPoint) return path;
  const areaPath = `${path} L ${lastPoint.x} ${
    padding.top + plotHeight
  } L ${firstPoint.x} ${padding.top + plotHeight} Z`;

  return (
    <div className="w-full overflow-hidden">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Driver score history chart"
      >
        {[0, 25, 50, 75, 100].map((value) => {
          const y = padding.top + (1 - value / 100) * plotHeight;
          return (
            <g key={value}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="currentColor"
                strokeDasharray="3 5"
                className="text-slate-200"
              />
              <text
                x={padding.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="currentColor"
                className="text-slate-400"
              >
                {value}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="currentColor" className="text-blue-50" />
        <path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-blue-600"
        />

        {points.map((point, index) => (
          <g key={`${point.period}-${index}`}>
            <circle
              cx={point.x}
              cy={point.y}
              r="4.5"
              fill="currentColor"
              stroke="white"
              strokeWidth="2"
              className="text-blue-600"
            />
            <text
              x={point.x}
              y={height - 12}
              textAnchor="middle"
              fontSize="10"
              fill="currentColor"
              className="text-slate-500"
            >
              {point.period}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

function AlertCard({
  alert,
  onAction,
}: {
  alert: DriverScoreAlert;
  onAction?: ((alert: DriverScoreAlert) => void) | undefined;
}) {
  const styles = {
    info: "border-blue-200 bg-blue-50 text-blue-900",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    critical: "border-rose-200 bg-rose-50 text-rose-900",
  };

  const Icon =
    alert.severity === "critical"
      ? XCircle
      : alert.severity === "warning"
        ? AlertTriangle
        : Info;

  return (
    <div className={classNames("rounded-xl border p-4", styles[alert.severity])}>
      <div className="flex items-start gap-3">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-semibold">{alert.title}</h4>
            {alert.occurredAt && (
              <span className="text-[11px] opacity-70">
                {formatDate(alert.occurredAt)}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs leading-5 opacity-90">{alert.description}</p>
          {alert.category && (
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider opacity-70">
              {CATEGORY_CONFIG[alert.category].label}
            </p>
          )}
          {alert.requiresAction && onAction && (
            <button
              type="button"
              onClick={() => onAction(alert)}
              className="mt-3 rounded-lg border border-current/20 px-3 py-1.5 text-xs font-semibold transition hover:bg-white/50"
            >
              {alert.actionLabel || "Review alert"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricDetails({
  metric,
  onClose,
}: {
  metric: DriverScoreMetric;
  onClose: () => void;
}) {
  const Icon = getCategoryIcon(metric.category);
  const delta = calculateDelta(metric.score, metric.previousScore);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="driver-score-metric-title"
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-slate-100 p-3 text-slate-700">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Score category
              </p>
              <h3
                id="driver-score-metric-title"
                className="text-lg font-semibold text-slate-900"
              >
                {metric.label}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close metric details"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <XCircle className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Current score</p>
            <p className={classNames("mt-1 text-3xl font-bold", getScoreColor(metric.score))}>
              {formatScore(metric.score)}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Previous score</p>
            <p className="mt-1 text-3xl font-bold text-slate-700">
              {formatScore(metric.previousScore)}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <DetailRow label="Category" value={CATEGORY_CONFIG[metric.category].label} />
          <DetailRow label="Scoring weight" value={formatPercent(metric.weight)} />
          <DetailRow label="Change" value={delta === null ? "Not available" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)} points`} />
          <DetailRow label="Recorded events" value={formatNumber(metric.eventCount)} />
          <DetailRow label="Exposure distance" value={metric.exposureDistanceKm == null ? "Not available" : `${formatNumber(metric.exposureDistanceKm)} km`} />
          <DetailRow label="Data coverage" value={formatPercent(metric.dataCoveragePercent)} />
          <DetailRow label="Benchmark" value={formatScore(metric.benchmark)} />
          <DetailRow label="Data source" value={metric.source || "Not specified"} />
        </div>

        {metric.description && (
          <p className="mt-4 rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-900">
            {metric.description}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          Close details
        </button>
      </section>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2 last:border-0">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="break-all text-right text-xs font-semibold text-slate-800">
        {value}
      </span>
    </div>
  );
}

function calculateWeightedScore(metrics: DriverScoreMetric[]): number | null {
  const available = metrics.filter(
    (metric) =>
      metric.score !== null &&
      metric.score !== undefined &&
      Number.isFinite(metric.score) &&
      Number.isFinite(metric.weight) &&
      metric.weight > 0,
  );

  if (available.length === 0) return null;

  const totalWeight = available.reduce((sum, metric) => sum + metric.weight, 0);
  if (totalWeight <= 0) return null;

  return (
    available.reduce(
      (sum, metric) => sum + clampScore(metric.score as number) * metric.weight,
      0,
    ) / totalWeight
  );
}

export default function DriverScorecard({
  data,
  isLoading = false,
  error = null,
  onRefresh,
  onPeriodChange,
  onMetricSelect,
  onAlertAction,
  onExport,
  compact = false,
  showHistory = true,
  showAlerts = true,
}: DriverScorecardProps) {
  const [selectedMetric, setSelectedMetric] = useState<DriverScoreMetric | null>(null);
  const [showMethodology, setShowMethodology] = useState(false);

  const calculatedScore = useMemo(
    () => (data ? calculateWeightedScore(data.metrics) : null),
    [data],
  );

  if (isLoading && !data) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="animate-pulse">
          <div className="h-5 w-48 rounded bg-slate-100" />
          <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row">
            <div className="h-44 w-44 rounded-full bg-slate-100" />
            <div className="w-full flex-1 space-y-3">
              <div className="h-4 w-2/3 rounded bg-slate-100" />
              <div className="h-4 w-full rounded bg-slate-100" />
              <div className="h-4 w-4/5 rounded bg-slate-100" />
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: compact ? 2 : 6 }).map((_, index) => (
              <div key={index} className="h-36 rounded-xl bg-slate-100" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          <Gauge className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900">
          Driver scorecard unavailable
        </h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
          A scorecard will appear when validated driver performance data is available.
        </p>
        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        )}
      </section>
    );
  }

  const status = STATUS_CONFIG[data.status];
  const overallDelta = calculateDelta(
    data.overallScore,
    data.previousOverallScore,
  );
  const scoreDiscrepancy =
    data.overallScore !== null &&
    calculatedScore !== null &&
    Math.abs(data.overallScore - calculatedScore) > 2;

  return (
    <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-blue-50 p-2 text-blue-700">
              <Gauge className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Driver performance scorecard
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {data.periodLabel || "Performance overview"} · {data.driverName || "Driver"}
                {data.employeeNumber ? ` · ${data.employeeNumber}` : ""}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={data.period}
            onChange={(event) =>
              onPeriodChange?.(event.target.value as DriverScorePeriod)
            }
            aria-label="Scorecard period"
            disabled={!onPeriodChange}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-400 disabled:cursor-default"
          >
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {onExport && (
            <button
              type="button"
              onClick={onExport}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Export
            </button>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Refresh scorecard"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={classNames("h-4 w-4", isLoading && "animate-spin")} />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-5 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-6 lg:grid-cols-[220px_1fr]">
        <div className="flex flex-col items-center justify-center">
          <ScoreGauge score={data.overallScore} status={data.status} />
          <span
            className={classNames(
              "mt-1 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset",
              status.className,
            )}
          >
            {status.label}
          </span>
        </div>

        <div className="flex min-w-0 flex-col justify-center">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              Overall performance
            </h3>
            <span className="text-xs text-slate-400">0–100 scale</span>
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
            {status.description}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <SummaryMetric
              label="Previous score"
              value={formatScore(data.previousOverallScore)}
            />
            <SummaryMetric
              label="Score change"
              value={
                overallDelta === null
                  ? "—"
                  : `${overallDelta > 0 ? "+" : ""}${overallDelta.toFixed(1)}`
              }
              valueClass={
                overallDelta === null
                  ? ""
                  : overallDelta > 0
                    ? "text-emerald-700"
                    : overallDelta < 0
                      ? "text-rose-700"
                      : "text-slate-700"
              }
            />
            <SummaryMetric
              label="Benchmark"
              value={formatScore(data.benchmarkScore)}
            />
            <SummaryMetric
              label="Data coverage"
              value={formatPercent(data.dataCoveragePercent)}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-4">
            <TrendIndicator trend={data.trend} />
            <span className="text-xs text-slate-400">
              Updated {formatDate(data.lastUpdatedAt || data.generatedAt)}
            </span>
          </div>
        </div>
      </div>

      {scoreDiscrepancy && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            The reported overall score differs from the score recalculated from the
            displayed category weights. The reported score is retained; verify the
            scoring model, rounding, and excluded categories with the backend.
          </p>
        </div>
      )}

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Performance dimensions
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Select a category to inspect its evidence, weight, and data coverage.
            </p>
          </div>
          <span className="text-xs text-slate-400">
            {data.metrics.length} dimension(s)
          </span>
        </div>

        {data.metrics.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            No category scores have been supplied for this period.
          </div>
        ) : (
          <div
            className={classNames(
              "grid gap-3",
              compact ? "sm:grid-cols-2" : "sm:grid-cols-2 xl:grid-cols-3",
            )}
          >
            {data.metrics.map((metric) => (
              <MetricCard
                key={metric.category}
                metric={metric}
                onSelect={(selected) => {
                  setSelectedMetric(selected);
                  onMetricSelect?.(selected);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {!compact && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <OperationalMetric
            label="Distance covered"
            value={
              data.totalDistanceKm == null
                ? "—"
                : `${formatNumber(data.totalDistanceKm)} km`
            }
            icon={Truck}
          />
          <OperationalMetric
            label="Completed trips"
            value={
              data.completedTrips == null
                ? "—"
                : formatNumber(data.completedTrips)
            }
            icon={CheckCircle2}
          />
          <OperationalMetric
            label="Safety incidents"
            value={formatNumber(data.safetyIncidents)}
            icon={ShieldAlert}
          />
          <OperationalMetric
            label="Compliance issues"
            value={formatNumber(data.complianceIssues)}
            icon={Target}
          />
        </div>
      )}

      {showHistory && !compact && (
        <section className="rounded-xl border border-slate-200 p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Score history
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Historical scores supplied by the scoring service.
              </p>
            </div>
            <BarChart3 className="h-5 w-5 text-slate-400" />
          </div>
          <ScoreHistoryChart history={data.history || []} />
        </section>
      )}

      {showAlerts && data.alerts && data.alerts.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Performance alerts
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Indicators requiring operational review.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              {data.alerts.length} alert(s)
            </span>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {data.alerts.map((alert) => (
              <AlertCard
                key={alert.id}
                alert={alert}
                onAction={onAlertAction}
              />
            ))}
          </div>
        </section>
      )}

      {data.limitations && data.limitations.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <Info className="h-4 w-4" />
            Data limitations
          </div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-amber-800">
            {data.limitations.map((limitation, index) => (
              <li key={`${index}-${limitation}`}>{limitation}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
        <button
          type="button"
          onClick={() => setShowMethodology((current) => !current)}
          aria-expanded={showMethodology}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Info className="h-4 w-4" />
            Scoring methodology & interpretation
          </span>
          <ChevronDown
            className={classNames(
              "h-4 w-4 text-slate-500 transition",
              showMethodology && "rotate-180",
            )}
          />
        </button>

        {showMethodology && (
          <div className="mt-3 space-y-3 border-t border-slate-200 pt-3 text-xs leading-5 text-slate-600">
            <p>
              {data.methodology ||
                "The score is provided by the configured DriveOptima scoring service. Category weights, thresholds, data exclusions, and model version should be defined and auditable on the backend."}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <DetailRow
                label="Scoring model version"
                value={data.scoreModelVersion || "Not supplied"}
              />
              <DetailRow
                label="Generated at"
                value={formatDate(data.generatedAt)}
              />
              <DetailRow
                label="Total trips"
                value={formatNumber(data.totalTrips)}
              />
              <DetailRow
                label="Data coverage"
                value={formatPercent(data.dataCoveragePercent)}
              />
            </div>
            <p className="rounded-lg border border-slate-200 bg-white p-3">
              A performance score is a decision-support indicator, not a complete
              measure of a driver's ability or character. It must not independently
              determine employment, disciplinary action, insurance eligibility, or
              safety-critical authorization. Review source data, exposure, context,
              accommodations, and driver feedback with an authorized human reviewer.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>
          Driver reference: {data.driverId}
        </span>
        <span>
          {data.scoreModelVersion
            ? `Model ${data.scoreModelVersion}`
            : "Scoring model version not supplied"}
        </span>
      </div>

      {selectedMetric && (
        <MetricDetails
          metric={selectedMetric}
          onClose={() => setSelectedMetric(null)}
        />
      )}
    </section>
  );
}

function SummaryMetric({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className={classNames("mt-1 text-lg font-semibold tabular-nums text-slate-800", valueClass)}>
        {value}
      </p>
    </div>
  );
}

function OperationalMetric({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Truck;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <span className="rounded-lg bg-slate-100 p-2.5 text-slate-600">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs text-slate-500">{label}</p>
        <p className="mt-1 text-lg font-semibold text-slate-900">{value}</p>
      </div>
    </div>
  );
}
