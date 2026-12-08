import {
  useMemo,
  useState,
} from "react";
import {
  Activity,
  AlertTriangle,
  CircleHelp,
  Clock3,
  Gauge,
  Info,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";

export type DrivingBehaviorCategory =
  | "harsh_acceleration"
  | "harsh_braking"
  | "speeding"
  | "harsh_cornering"
  | "excessive_idling"
  | "distraction"
  | "seatbelt"
  | "fatigue";

export type BehaviorSeverity =
  | "low"
  | "moderate"
  | "high"
  | "critical";

export type BehaviorTrendDirection =
  | "improving"
  | "worsening"
  | "stable"
  | "insufficient_data";

export interface BehaviorMetric {
  category: DrivingBehaviorCategory;
  label: string;
  eventCount: number;
  previousEventCount?: number | null;
  severity: BehaviorSeverity;
  trend?: BehaviorTrendDirection;
  unit?: string;
  description?: string;
  recordedAt?: string | null;
  exposureDistanceKm?: number | null;
  ratePer1000Km?: number | null;
}

export interface BehaviorTimePoint {
  date: string;
  harshAcceleration?: number | null;
  harshBraking?: number | null;
  speeding?: number | null;
  harshCornering?: number | null;
  excessiveIdling?: number | null;
  distraction?: number | null;
  fatigue?: number | null;
}

export interface BehaviorBreakdownData {
  driverId: string;
  periodLabel?: string;
  comparisonPeriodLabel?: string;
  metrics: BehaviorMetric[];
  timeline?: BehaviorTimePoint[];
  totalEvents?: number | null;
  exposureDistanceKm?: number | null;
  dataCoveragePercent?: number | null;
  source?: string;
  generatedAt?: string;
}

export interface BehaviorBreakdownChartProps {
  data: BehaviorBreakdownData | null;
  isLoading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onMetricSelect?: (
    metric: BehaviorMetric,
  ) => void;
  onPeriodChange?: (
    period: BehaviorPeriod,
  ) => void;
  initialPeriod?: BehaviorPeriod;
  compact?: boolean;
}

export type BehaviorPeriod =
  | "7d"
  | "30d"
  | "90d"
  | "12m";

interface CategoryConfiguration {
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  background: string;
  border: string;
  icon: typeof Activity;
  timelineKey: keyof BehaviorTimePoint;
}

const CATEGORY_CONFIG: Record<
  DrivingBehaviorCategory,
  CategoryConfiguration
> = {
  harsh_acceleration: {
    label: "Harsh acceleration",
    shortLabel: "Acceleration",
    description: "Sudden acceleration events",
    color: "#6366f1",
    background: "bg-indigo-50",
    border: "border-indigo-100",
    icon: Zap,
    timelineKey: "harshAcceleration",
  },
  harsh_braking: {
    label: "Harsh braking",
    shortLabel: "Braking",
    description: "Sudden or excessive braking events",
    color: "#f59e0b",
    background: "bg-amber-50",
    border: "border-amber-100",
    icon: Activity,
    timelineKey: "harshBraking",
  },
  speeding: {
    label: "Speeding",
    shortLabel: "Speeding",
    description: "Recorded speed-limit exceedances",
    color: "#ef4444",
    background: "bg-rose-50",
    border: "border-rose-100",
    icon: Gauge,
    timelineKey: "speeding",
  },
  harsh_cornering: {
    label: "Harsh cornering",
    shortLabel: "Cornering",
    description: "High lateral-force cornering events",
    color: "#8b5cf6",
    background: "bg-violet-50",
    border: "border-violet-100",
    icon: TrendingUp,
    timelineKey: "harshCornering",
  },
  excessive_idling: {
    label: "Excessive idling",
    shortLabel: "Idling",
    description: "Engine-on stationary periods",
    color: "#0ea5e9",
    background: "bg-sky-50",
    border: "border-sky-100",
    icon: Clock3,
    timelineKey: "excessiveIdling",
  },
  distraction: {
    label: "Distraction",
    shortLabel: "Distraction",
    description: "Recorded distraction-related events",
    color: "#d946ef",
    background: "bg-fuchsia-50",
    border: "border-fuchsia-100",
    icon: AlertTriangle,
    timelineKey: "distraction",
  },
  seatbelt: {
    label: "Seatbelt",
    shortLabel: "Seatbelt",
    description: "Recorded seatbelt compliance events",
    color: "#14b8a6",
    background: "bg-teal-50",
    border: "border-teal-100",
    icon: ShieldAlert,
    timelineKey: "distraction",
  },
  fatigue: {
    label: "Fatigue",
    shortLabel: "Fatigue",
    description: "Fatigue-related operational indicators",
    color: "#64748b",
    background: "bg-slate-100",
    border: "border-slate-200",
    icon: Activity,
    timelineKey: "fatigue",
  },
};

const PERIOD_OPTIONS: {
  value: BehaviorPeriod;
  label: string;
}[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "90d", label: "90 days" },
  { value: "12m", label: "12 months" },
];

const SEVERITY_CONFIGURATION: Record<
  BehaviorSeverity,
  {
    label: string;
    className: string;
    indicator: string;
  }
> = {
  low: {
    label: "Low",
    className: "bg-emerald-50 text-emerald-700",
    indicator: "bg-emerald-500",
  },
  moderate: {
    label: "Moderate",
    className: "bg-amber-50 text-amber-700",
    indicator: "bg-amber-500",
  },
  high: {
    label: "High",
    className: "bg-orange-50 text-orange-700",
    indicator: "bg-orange-500",
  },
  critical: {
    label: "Critical",
    className: "bg-rose-50 text-rose-700",
    indicator: "bg-rose-500",
  },
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat().format(value);
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
  }).format(date);
}

function getChange(
  current: number,
  previous?: number | null,
): number | null {
  if (previous == null || !Number.isFinite(previous)) {
    return null;
  }

  if (previous === 0) {
    return current === 0 ? 0 : null;
  }

  return ((current - previous) / previous) * 100;
}

function getTrendLabel(
  metric: BehaviorMetric,
): string {
  if (metric.trend === "improving") {
    return "Improving";
  }

  if (metric.trend === "worsening") {
    return "Worsening";
  }

  if (metric.trend === "stable") {
    return "Stable";
  }

  if (metric.trend === "insufficient_data") {
    return "Insufficient data";
  }

  const change = getChange(
    metric.eventCount,
    metric.previousEventCount,
  );

  if (change == null) {
    return "No comparison";
  }

  if (change < -1) return "Improving";
  if (change > 1) return "Worsening";

  return "Stable";
}

function getTrendClass(
  metric: BehaviorMetric,
): string {
  const trend = getTrendLabel(metric);

  if (trend === "Improving") {
    return "text-emerald-600";
  }

  if (trend === "Worsening") {
    return "text-rose-600";
  }

  if (trend === "Stable") {
    return "text-slate-500";
  }

  return "text-slate-400";
}

function getSeverity(
  severity: BehaviorSeverity,
) {
  return (
    SEVERITY_CONFIGURATION[severity] ??
    SEVERITY_CONFIGURATION.moderate
  );
}

function getCategory(
  category: DrivingBehaviorCategory,
) {
  return CATEGORY_CONFIG[category];
}

function MetricCard({
  metric,
  onClick,
}: {
  metric: BehaviorMetric;
  onClick?: (() => void) | undefined;
}) {
  const config = getCategory(metric.category);
  const Icon = config.icon;
  const severity = getSeverity(metric.severity);
  const trend = getTrendLabel(metric);
  const change = getChange(
    metric.eventCount,
    metric.previousEventCount,
  );

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className={`rounded-xl p-2.5 ${config.background}`}>
          <Icon
            size={18}
            style={{ color: config.color }}
          />
        </div>

        <span
          className={`rounded-full px-2 py-1 text-[10px] font-semibold ${severity.className}`}
        >
          {severity.label}
        </span>
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium text-slate-500">
          {metric.label || config.label}
        </p>

        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight text-slate-950">
            {formatNumber(metric.eventCount)}
          </span>

          <span className="text-[11px] text-slate-400">
            {metric.unit || "events"}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold ${getTrendClass(
              metric,
            )}`}
          >
            {trend === "Improving" ? (
              <TrendingDown size={13} />
            ) : trend === "Worsening" ? (
              <TrendingUp size={13} />
            ) : null}

            {change == null
              ? trend
              : `${Math.abs(change).toFixed(1)}% ${
                  change < 0
                    ? "lower"
                    : change > 0
                      ? "higher"
                      : "unchanged"
                }`}
          </span>

          <span className="text-[10px] text-slate-400">
            vs previous period
          </span>
        </div>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-200"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      {content}
    </div>
  );
}

function TrendChart({
  timeline,
  selectedCategories,
}: {
  timeline: BehaviorTimePoint[];
  selectedCategories: DrivingBehaviorCategory[];
}) {
  const [hoveredPoint, setHoveredPoint] = useState<{
    index: number;
    category: DrivingBehaviorCategory;
  } | null>(null);

  const chartData = useMemo(() => {
    return timeline.map((point) => {
      const values = selectedCategories.map((category) => {
        const key = getCategory(category).timelineKey;
        const value = point[key];

        return typeof value === "number" &&
          Number.isFinite(value)
          ? value
          : 0;
      });

      return {
        date: point.date,
        values,
        total: values.reduce(
          (sum, value) => sum + value,
          0,
        ),
      };
    });
  }, [timeline, selectedCategories]);

  const maximum = Math.max(
    1,
    ...chartData.map((point) => point.total),
  );

  const chartWidth = 760;
  const chartHeight = 220;
  const leftPadding = 40;
  const rightPadding = 16;
  const topPadding = 20;
  const bottomPadding = 30;

  const plotWidth =
    chartWidth - leftPadding - rightPadding;

  const plotHeight =
    chartHeight - topPadding - bottomPadding;

  const pointX = (index: number) =>
    leftPadding +
    (chartData.length <= 1
      ? plotWidth / 2
      : (index / (chartData.length - 1)) * plotWidth);

  const pointY = (value: number) =>
    topPadding +
    plotHeight -
    (value / maximum) * plotHeight;

  const yTicks = Array.from(
    { length: 4 },
    (_, index) => Math.round((maximum / 3) * index),
  ).reverse();

  if (chartData.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50">
        <p className="text-sm text-slate-400">
          No trend observations are available for this period.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-auto min-w-[540px] w-full overflow-visible"
          role="img"
          aria-label="Driver behaviour event trend over time"
        >
          {yTicks.map((tick, index) => {
            const y = pointY(tick);

            return (
              <g key={`${tick}-${index}`}>
                <line
                  x1={leftPadding}
                  y1={y}
                  x2={chartWidth - rightPadding}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 5"
                />

                <text
                  x={leftPadding - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#94a3b8"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {selectedCategories.map((category, categoryIndex) => {
            const config = getCategory(category);

            const values = chartData.map(
              (point) => point.values[categoryIndex] ?? 0,
            );

            const path = values
              .map((value, index) => {
                const command = index === 0 ? "M" : "L";

                return `${command} ${pointX(index)} ${pointY(value)}`;
              })
              .join(" ");

            return (
              <g key={category}>
                <path
                  d={path}
                  fill="none"
                  stroke={config.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {values.map((value, index) => (
                  <g key={`${category}-${index}`}>
                    <circle
                      cx={pointX(index)}
                      cy={pointY(value)}
                      r={
                        hoveredPoint?.index === index &&
                        hoveredPoint.category === category
                          ? 6
                          : 3.5
                      }
                      fill={config.color}
                      stroke="white"
                      strokeWidth="2"
                      onMouseEnter={() =>
                        setHoveredPoint({
                          index,
                          category,
                        })
                      }
                      onMouseLeave={() =>
                        setHoveredPoint(null)
                      }
                    />
                  </g>
                ))}
              </g>
            );
          })}

          {chartData.map((point, index) => {
            const shouldShowLabel =
              index === 0 ||
              index === chartData.length - 1 ||
              index % Math.max(
                1,
                Math.ceil(chartData.length / 5),
              ) === 0;

            if (!shouldShowLabel) return null;

            return (
              <text
                key={`${point.date}-${index}`}
                x={pointX(index)}
                y={chartHeight - 8}
                textAnchor="middle"
                fontSize="10"
                fill="#94a3b8"
              >
                {formatDate(point.date)}
              </text>
            );
          })}
        </svg>
      </div>

      {hoveredPoint && (
        <div className="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm">
          <span className="font-semibold text-slate-800">
            {getCategory(hoveredPoint.category).label}
          </span>

          <span className="ml-2 text-slate-500">
            {chartData[hoveredPoint.index]?.values[
              selectedCategories.indexOf(hoveredPoint.category)
            ] ?? 0}{" "}
            events
          </span>

          <span className="ml-2 text-slate-400">
            {chartData[hoveredPoint.index]?.date}
          </span>
        </div>
      )}
    </div>
  );
}

function SeverityLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {(Object.entries(SEVERITY_CONFIGURATION) as [
        BehaviorSeverity,
        (typeof SEVERITY_CONFIGURATION)[BehaviorSeverity],
      ][]).map(([severity, configuration]) => (
        <span
          key={severity}
          className="inline-flex items-center gap-1.5 text-[10px] text-slate-500"
        >
          <span
            className={`h-2 w-2 rounded-full ${configuration.indicator}`}
          />
          {configuration.label}
        </span>
      ))}
    </div>
  );
}

function DataQualityNotice({
  coverage,
  source,
  generatedAt,
}: {
  coverage?: number | null;
  source?: string;
  generatedAt?: string;
}) {
  const hasCoverage =
    typeof coverage === "number" &&
    Number.isFinite(coverage);

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-2">
        <Info
          size={15}
          className="mt-0.5 shrink-0 text-slate-500"
        />

        <div>
          <p className="text-xs font-semibold text-slate-700">
            Data quality and provenance
          </p>

          <p className="mt-1 text-[11px] leading-5 text-slate-500">
            {source
              ? `Source: ${source}. `
              : "Source not specified. "}
            {generatedAt
              ? `Last generated: ${new Date(
                  generatedAt,
                ).toLocaleString()}.`
              : "Generation timestamp unavailable."}
          </p>
        </div>
      </div>

      {hasCoverage ? (
        <span
          className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
            coverage >= 90
              ? "bg-emerald-50 text-emerald-700"
              : coverage >= 70
                ? "bg-amber-50 text-amber-700"
                : "bg-rose-50 text-rose-700"
          }`}
        >
          {coverage.toFixed(0)}% data coverage
        </span>
      ) : (
        <span className="shrink-0 text-[10px] text-slate-400">
          Coverage not reported
        </span>
      )}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-36 rounded-2xl bg-slate-100"
          />
        ))}
      </div>

      <div className="h-72 rounded-2xl bg-slate-100" />
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-14 text-center">
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <Activity size={26} className="text-slate-400" />
      </div>

      <h3 className="mt-4 text-sm font-semibold text-slate-800">
        No behaviour observations available
      </h3>

      <p className="mt-2 max-w-md text-xs leading-5 text-slate-500">
        There are no recorded behaviour metrics for this driver and
        reporting period. Verify telematics connectivity, event
        ingestion and reporting permissions.
      </p>
    </div>
  );
}

export default function BehaviorBreakdownChart({
  data,
  isLoading = false,
  error = null,
  onRefresh,
  onMetricSelect,
  onPeriodChange,
  initialPeriod = "30d",
  compact = false,
}: BehaviorBreakdownChartProps) {
  const [period, setPeriod] =
    useState<BehaviorPeriod>(initialPeriod);

  const [selectedCategories, setSelectedCategories] =
    useState<DrivingBehaviorCategory[]>([
      "harsh_acceleration",
      "harsh_braking",
      "speeding",
    ]);

  const [showAllCategories, setShowAllCategories] =
    useState(false);

  const metrics = data?.metrics ?? [];

  const totalEvents =
    data?.totalEvents ??
    metrics.reduce(
      (sum, metric) => sum + metric.eventCount,
      0,
    );

  const criticalEvents = metrics
    .filter(
      (metric) => metric.severity === "critical",
    )
    .reduce(
      (sum, metric) => sum + metric.eventCount,
      0,
    );

  const worseningMetrics = metrics.filter(
    (metric) => getTrendLabel(metric) === "Worsening",
  ).length;

  const availableCategories = metrics
    .filter((metric) =>
      metric.category in CATEGORY_CONFIG,
    )
    .map((metric) => metric.category);

  const visibleMetrics = showAllCategories
    ? metrics
    : metrics.slice(0, 6);

  const timeline = data?.timeline ?? [];

  const hasObservations =
    metrics.length > 0 || timeline.length > 0;

  const toggleCategory = (
    category: DrivingBehaviorCategory,
  ) => {
    setSelectedCategories((current) =>
      current.includes(category)
        ? current.filter((item) => item !== category)
        : [...current, category],
    );
  };

  const handlePeriodChange = (
    nextPeriod: BehaviorPeriod,
  ) => {
    setPeriod(nextPeriod);
    onPeriodChange?.(nextPeriod);
  };

  if (isLoading) {
    return <LoadingState />;
  }

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <Activity size={18} />
            </div>

            <div>
              <h2 className="text-base font-semibold text-slate-950">
                Driving behaviour analytics
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Telematics-derived driving event analysis and trends.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() =>
                  handlePeriodChange(option.value)
                }
                aria-pressed={period === option.value}
                className={`rounded-lg px-3 py-2 text-[11px] font-semibold transition ${
                  period === option.value
                    ? "bg-slate-950 text-white shadow-sm"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              title="Refresh behaviour data"
              aria-label="Refresh behaviour data"
              className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-600 transition hover:bg-slate-50"
            >
              <Activity size={16} />
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4"
        >
          <AlertTriangle
            size={17}
            className="mt-0.5 shrink-0 text-rose-600"
          />

          <div>
            <p className="text-xs font-semibold text-rose-900">
              Behaviour analytics could not be loaded
            </p>
            <p className="mt-1 text-xs text-rose-700">
              {error}
            </p>
          </div>
        </div>
      )}

      {!data || !hasObservations ? (
        <EmptyState />
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleMetrics.map((metric) => (
              <MetricCard
                key={metric.category}
                metric={metric}
                onClick={
                  onMetricSelect
                    ? () => onMetricSelect(metric)
                    : undefined
                }
              />
            ))}
          </div>

          {metrics.length > 6 && (
            <button
              type="button"
              onClick={() =>
                setShowAllCategories((current) => !current)
              }
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              {showAllCategories
                ? "Show fewer categories"
                : `Show all ${metrics.length} categories`}
            </button>
          )}

          {/* Overview metrics */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Total recorded events
              </p>
              <p className="mt-2 text-2xl font-semibold text-slate-950">
                {formatNumber(totalEvents)}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {data.periodLabel || "Selected reporting period"}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Critical category events
              </p>
              <p className="mt-2 text-2xl font-semibold text-rose-600">
                {formatNumber(criticalEvents)}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                Based on supplied severity classifications
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">
                Categories worsening
              </p>
              <p className="mt-2 text-2xl font-semibold text-amber-600">
                {formatNumber(worseningMetrics)}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                Compared with the previous reporting period
              </p>
            </div>
          </div>

          {/* Trend analysis */}
          {!compact && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Behaviour event trends
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Recorded event frequency across the selected
                    reporting period.
                  </p>
                </div>

                <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600">
                  {data.comparisonPeriodLabel ||
                    "Historical comparison"}
                </span>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {availableCategories.map((category) => {
                  const config = getCategory(category);
                  const selected =
                    selectedCategories.includes(category);

                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => toggleCategory(category)}
                      aria-pressed={selected}
                      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[10px] font-semibold transition ${
                        selected
                          ? "border-slate-300 bg-white text-slate-800"
                          : "border-transparent bg-slate-50 text-slate-400"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{
                          backgroundColor: config.color,
                        }}
                      />
                      {config.shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5">
                {selectedCategories.length === 0 ? (
                  <div className="flex h-56 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-400">
                    Select at least one category to display its trend.
                  </div>
                ) : (
                  <TrendChart
                    timeline={timeline}
                    selectedCategories={selectedCategories.filter(
                      (category) =>
                        availableCategories.includes(category),
                    )}
                  />
                )}
              </div>

              <div className="mt-4 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                <SeverityLegend />

                <p className="text-[10px] text-slate-400">
                  Event counts are not normalized unless an exposure
                  denominator is supplied.
                </p>
              </div>
            </div>
          )}

          {/* Exposure and normalization */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-sky-50 p-2.5 text-sky-600">
                <Gauge size={18} />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-slate-900">
                  Exposure-adjusted interpretation
                </h3>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Compare behaviour events against driving exposure
                  where distance or another suitable denominator is
                  available. Raw counts alone can be misleading when
                  drivers cover different distances.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      Recorded exposure
                    </p>

                    <p className="mt-1 text-lg font-semibold text-slate-900">
                      {data.exposureDistanceKm == null
                        ? "Not reported"
                        : `${data.exposureDistanceKm.toLocaleString()} km`}
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      Data coverage
                    </p>

                    <p className="mt-1 text-lg font-semibold text-slate-900">
                      {data.dataCoveragePercent == null
                        ? "Not reported"
                        : `${data.dataCoveragePercent.toFixed(1)}%`}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Detailed breakdown */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-5 py-4">
              <h3 className="text-sm font-semibold text-slate-900">
                Detailed behaviour breakdown
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Category-level event counts, severity and historical
                comparison.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Behaviour
                    </th>
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Events
                    </th>
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Previous period
                    </th>
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Trend
                    </th>
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Severity
                    </th>
                    <th className="px-5 py-3 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Rate / 1,000 km
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {metrics.map((metric) => {
                    const config = getCategory(metric.category);
                    const Icon = config.icon;

                    return (
                      <tr
                        key={metric.category}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`rounded-lg p-2 ${config.background}`}
                            >
                              <Icon
                                size={15}
                                style={{
                                  color: config.color,
                                }}
                              />
                            </div>

                            <div>
                              <p className="text-xs font-semibold text-slate-800">
                                {metric.label || config.label}
                              </p>
                              <p className="mt-0.5 text-[10px] text-slate-400">
                                {metric.description ||
                                  config.description}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 text-xs font-semibold text-slate-800">
                          {formatNumber(metric.eventCount)}
                        </td>

                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {metric.previousEventCount == null
                            ? "—"
                            : formatNumber(
                                metric.previousEventCount,
                              )}
                        </td>

                        <td
                          className={`px-5 py-3.5 text-xs font-semibold ${getTrendClass(
                            metric,
                          )}`}
                        >
                          {getTrendLabel(metric)}
                        </td>

                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                              getSeverity(metric.severity).className
                            }`}
                          >
                            {getSeverity(metric.severity).label}
                          </span>
                        </td>

                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {metric.ratePer1000Km == null
                            ? "—"
                            : metric.ratePer1000Km.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interpretation and governance */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
            <div className="flex items-start gap-3">
              <CircleHelp
                size={17}
                className="mt-0.5 shrink-0 text-indigo-600"
              />

              <div>
                <p className="text-xs font-semibold text-indigo-950">
                  Responsible interpretation
                </p>

                <p className="mt-1 text-xs leading-5 text-indigo-800">
                  Behaviour indicators are operational observations,
                  not proof of misconduct or a complete measure of
                  driver competence. Review event context, sensor
                  quality, route conditions, exposure and driver
                  feedback before making employment, disciplinary or
                  safety decisions.
                </p>
              </div>
            </div>
          </div>

          <DataQualityNotice
            coverage={data.dataCoveragePercent}
            source={data.source}
            generatedAt={data.generatedAt}
          />
        </>
      )}
    </section>
  );
}
