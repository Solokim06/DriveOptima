import {
  useMemo,
  useState,
} from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  Fuel,
  Gauge,
  PackageCheck,
  RefreshCw,
  ShieldAlert,
  Truck,
  Wallet,
} from "lucide-react";

import FuelSavingsChart from "./components/FuelSavingsChart";
import OnTimeDeliveryChart from "./components/OnTimeDeliveryChart";
import ReportExportBar from "./components/ReportExportBar";
import SafetyIncidentTrendChart from "./components/SafetyIncidentTrendChart";
import {
  useAnalytics,
  type AnalyticsPeriod,
} from "./hooks/useAnalytics";

export interface AnalyticsMetric {
  id: string;
  label: string;
  value: number;
  formattedValue: string;
  changePercent?: number | null;
  comparisonLabel?: string;
  direction?: "higher_is_better" | "lower_is_better";
  description?: string;
}

export interface AnalyticsTimePoint {
  date: string;
  label: string;
  value: number;
}

export interface FuelSavingsPoint {
  date: string;
  label: string;
  actualSpend: number;
  baselineSpend: number;
  savings: number;
}

export interface DeliveryPerformancePoint {
  date: string;
  label: string;
  onTime: number;
  late: number;
  total: number;
}

export interface SafetyIncidentPoint {
  date: string;
  label: string;
  incidents: number;
  severity?: "low" | "medium" | "high" | "critical";
}

export interface AnalyticsOverview {
  metrics: AnalyticsMetric[];
  fuelSavings: FuelSavingsPoint[];
  deliveryPerformance: DeliveryPerformancePoint[];
  safetyIncidents: SafetyIncidentPoint[];
  generatedAt: string;
  currency: string;
  timezone: string;
  sourceStatus: "live" | "delayed" | "partial" | "unavailable";
  sourceDescription?: string;
}

type PeriodOption = {
  value: AnalyticsPeriod;
  label: string;
};

const PERIOD_OPTIONS: PeriodOption[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

const METRIC_PRESENTATION: Record<
  string,
  {
    icon: typeof Truck;
    accent: string;
    unit?: string;
  }
> = {
  active_vehicles: {
    icon: Truck,
    accent: "blue",
  },
  fuel_savings: {
    icon: Fuel,
    accent: "green",
  },
  on_time_delivery: {
    icon: PackageCheck,
    accent: "violet",
  },
  safety_incidents: {
    icon: ShieldAlert,
    accent: "amber",
  },
  operating_cost: {
    icon: Wallet,
    accent: "blue",
  },
  fleet_utilization: {
    icon: Gauge,
    accent: "green",
  },
};

function formatTimestamp(
  timestamp: string,
  timezone?: string,
): string {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
      ...(timezone ? { timeZone: timezone } : {}),
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

function MetricChange({
  change,
  direction = "higher_is_better",
}: {
  change?: number | null;
  direction?: AnalyticsMetric["direction"];
}) {
  if (change === undefined || change === null) {
    return (
      <span className="analytics-change analytics-change-neutral">
        No comparison
      </span>
    );
  }

  const positive = change >= 0;
  const favorable =
    direction === "lower_is_better"
      ? !positive
      : positive;

  const Icon = positive ? ArrowUpRight : ArrowDownRight;

  return (
    <span
      className={`analytics-change ${
        favorable
          ? "analytics-change-positive"
          : "analytics-change-negative"
      }`}
    >
      <Icon size={14} />
      {Math.abs(change).toFixed(1)}%
    </span>
  );
}

function MetricCard({
  metric,
}: {
  metric: AnalyticsMetric;
}) {
  const presentation =
    METRIC_PRESENTATION[metric.id] ?? {
      icon: Activity,
      accent: "blue",
    };

  const Icon = presentation.icon;

  return (
    <article
      className={`analytics-metric-card analytics-accent-${presentation.accent}`}
    >
      <div className="analytics-metric-top">
        <span className="analytics-metric-icon">
          <Icon size={19} />
        </span>

        <MetricChange
          change={metric.changePercent}
          direction={metric.direction}
        />
      </div>

      <div className="analytics-metric-value">
        {metric.formattedValue}
      </div>

      <div className="analytics-metric-label">
        {metric.label}
      </div>

      <div className="analytics-metric-footer">
        <span>
          {metric.comparisonLabel ?? "Compared with previous period"}
        </span>
        {metric.description && (
          <span className="analytics-metric-description">
            {metric.description}
          </span>
        )}
      </div>
    </article>
  );
}

function SourceStatus({
  status,
  description,
}: {
  status: AnalyticsOverview["sourceStatus"];
  description?: string;
}) {
  const labels = {
    live: "Live data",
    delayed: "Delayed data",
    partial: "Partial data",
    unavailable: "Data unavailable",
  } as const;

  return (
    <div
      className={`analytics-source-status analytics-source-${status}`}
      title={description ?? labels[status]}
    >
      <span className="analytics-source-dot" />
      {labels[status]}
    </div>
  );
}

function EmptyAnalyticsState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="analytics-empty-state">
      <div className="analytics-empty-icon">
        <Activity size={22} />
      </div>
      <strong>{title}</strong>
      <p>{description}</p>
    </div>
  );
}

function AnalyticsError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="analytics-error-state" role="alert">
      <div>
        <ShieldAlert size={21} />
        <strong>Analytics could not be loaded</strong>
        <p>{message}</p>
      </div>

      <button type="button" onClick={onRetry}>
        <RefreshCw size={15} />
        Retry
      </button>
    </div>
  );
}

export default function AnalyticsPage() {
  const [period, setPeriod] =
    useState<AnalyticsPeriod>("30d");

  const [organizationId, setOrganizationId] =
    useState<string>("");

  const {
    overview,
    isLoading,
    isFetching,
    error,
    refetch,
    organizations,
    canSelectOrganization,
    exportReport,
    isExporting,
  } = useAnalytics({
    period,
    organizationId: organizationId || undefined,
  });

  const selectedPeriod = useMemo(
    () =>
      PERIOD_OPTIONS.find(
        (option) => option.value === period,
      )?.label ?? "Last 30 days",
    [period],
  );

  const hasMetrics =
    Boolean(overview?.metrics.length);

  const handleRefresh = () => {
    void refetch();
  };

  const handleExport = (
    format: "csv" | "pdf" | "xlsx",
  ) => {
    void exportReport(format);
  };

  return (
    <main className="analytics-page">
      <header className="analytics-page-header">
        <div className="analytics-page-heading">
          <div className="analytics-eyebrow">
            <span />
            INTELLIGENCE & PERFORMANCE
          </div>

          <h1>Analytics & insights</h1>

          <p>
            Understand fleet performance, operating costs,
            delivery reliability and safety trends across
            your mobility network.
          </p>
        </div>

        <div className="analytics-header-actions">
          <button
            type="button"
            className="analytics-refresh-button"
            onClick={handleRefresh}
            disabled={isFetching}
            aria-label="Refresh analytics"
          >
            <RefreshCw
              size={16}
              className={
                isFetching ? "analytics-spinning" : ""
              }
            />
            <span>Refresh</span>
          </button>

          <ReportExportBar
            onExport={handleExport}
            isExporting={isExporting}
            disabled={!overview || !hasMetrics}
          />
        </div>
      </header>

      <section className="analytics-toolbar">
        <div className="analytics-toolbar-left">
          <div className="analytics-period-control">
            <CalendarDays size={17} />

            <select
              aria-label="Analytics reporting period"
              value={period}
              onChange={(event) =>
                setPeriod(
                  event.target.value as AnalyticsPeriod,
                )
              }
            >
              {PERIOD_OPTIONS.map((option) => (
                <option
                  value={option.value}
                  key={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>

            <ChevronDown
              size={14}
              className="analytics-select-chevron"
            />
          </div>

          {canSelectOrganization && (
            <div className="analytics-organization-control">
              <select
                aria-label="Filter by organization"
                value={organizationId}
                onChange={(event) =>
                  setOrganizationId(event.target.value)
                }
              >
                <option value="">All organizations</option>
                {organizations.map((organization) => (
                  <option
                    key={organization.id}
                    value={organization.id}
                  >
                    {organization.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={14}
                className="analytics-select-chevron"
              />
            </div>
          )}
        </div>

        <div className="analytics-toolbar-right">
          <SourceStatus
            status={
              overview?.sourceStatus ?? "unavailable"
            }
            description={overview?.sourceDescription}
          />

          <span className="analytics-period-label">
            {selectedPeriod}
          </span>
        </div>
      </section>

      {error && (
        <AnalyticsError
          message={
            error instanceof Error
              ? error.message
              : "An unexpected error occurred."
          }
          onRetry={handleRefresh}
        />
      )}

      {isLoading && !overview ? (
        <section
          className="analytics-metrics-grid"
          aria-label="Loading analytics"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              className="analytics-metric-skeleton"
              key={index}
            >
              <div />
              <div />
              <div />
            </div>
          ))}
        </section>
      ) : overview ? (
        <>
          <section className="analytics-overview-section">
            <div className="analytics-section-heading">
              <div>
                <span className="analytics-section-kicker">
                  PERFORMANCE OVERVIEW
                </span>
                <h2>Key performance indicators</h2>
                <p>
                  A consolidated view of your operation for
                  the selected reporting period.
                </p>
              </div>

              <div className="analytics-updated-at">
                <Clock3 size={14} />
                <span>
                  Updated{" "}
                  {formatTimestamp(
                    overview.generatedAt,
                    overview.timezone,
                  )}
                </span>
              </div>
            </div>

            {hasMetrics ? (
              <div className="analytics-metrics-grid">
                {overview.metrics.map((metric) => (
                  <MetricCard
                    metric={metric}
                    key={metric.id}
                  />
                ))}
              </div>
            ) : (
              <EmptyAnalyticsState
                title="No performance metrics available"
                description="Metrics will appear when verified operational data is available for this reporting period."
              />
            )}
          </section>

          <section className="analytics-charts-section">
            <div className="analytics-section-heading">
              <div>
                <span className="analytics-section-kicker">
                  OPERATIONAL PERFORMANCE
                </span>
                <h2>Performance trends</h2>
                <p>
                  Track cost efficiency, delivery execution
                  and fleet safety over time.
                </p>
              </div>
            </div>

            <div className="analytics-charts-grid">
              <div className="analytics-chart-panel analytics-chart-panel-wide">
                <div className="analytics-chart-panel-heading">
                  <div>
                    <span className="analytics-chart-icon analytics-chart-icon-green">
                      <Fuel size={18} />
                    </span>
                    <div>
                      <h3>Fuel savings</h3>
                      <p>
                        Actual fuel expenditure compared with
                        the configured baseline.
                      </p>
                    </div>
                  </div>
                </div>

                {overview.fuelSavings.length > 0 ? (
                  <FuelSavingsChart
                    data={overview.fuelSavings}
                    currency={overview.currency}
                  />
                ) : (
                  <EmptyAnalyticsState
                    title="Fuel savings data unavailable"
                    description="No verified fuel expenditure data was returned for this period."
                  />
                )}
              </div>

              <div className="analytics-chart-panel">
                <div className="analytics-chart-panel-heading">
                  <div>
                    <span className="analytics-chart-icon analytics-chart-icon-violet">
                      <PackageCheck size={18} />
                    </span>
                    <div>
                      <h3>On-time delivery</h3>
                      <p>
                        Delivery punctuality and late
                        shipment trends.
                      </p>
                    </div>
                  </div>
                </div>

                {overview.deliveryPerformance.length > 0 ? (
                  <OnTimeDeliveryChart
                    data={overview.deliveryPerformance}
                  />
                ) : (
                  <EmptyAnalyticsState
                    title="Delivery data unavailable"
                    description="Delivery performance will appear when shipment timestamps are available."
                  />
                )}
              </div>

              <div className="analytics-chart-panel">
                <div className="analytics-chart-panel-heading">
                  <div>
                    <span className="analytics-chart-icon analytics-chart-icon-amber">
                      <ShieldAlert size={18} />
                    </span>
                    <div>
                      <h3>Safety incident trends</h3>
                      <p>
                        Recorded incidents across the selected
                        reporting period.
                      </p>
                    </div>
                  </div>
                </div>

                {overview.safetyIncidents.length > 0 ? (
                  <SafetyIncidentTrendChart
                    data={overview.safetyIncidents}
                  />
                ) : (
                  <EmptyAnalyticsState
                    title="No safety trend data"
                    description="No verified safety incident records were returned for this period."
                  />
                )}
              </div>
            </div>
          </section>

          <section className="analytics-integrity-note">
            <div>
              <CheckCircle2 size={18} />
            </div>
            <p>
              <strong>Data integrity matters.</strong>{" "}
              Analytics are based on records returned by the
              connected operational services. Delayed,
              incomplete or unavailable sources are identified
              rather than replaced with estimated live figures.
            </p>
          </section>
        </>
      ) : (
        !error && (
          <EmptyAnalyticsState
            title="Analytics are not available yet"
            description="Once your organization has connected operational data sources, performance insights will appear here."
          />
        )
      )}

      <footer className="analytics-page-footer">
        <span>
          DriveOptima Intelligence
        </span>
        <span>
          Reporting timezone: {overview?.timezone ?? "Organization default"}
        </span>
      </footer>
    </main>
  );
}
