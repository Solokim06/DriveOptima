import { useMemo } from "react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipProps } from "recharts";
import type {
  SafetyIncidentPoint,
} from "../AnalyticsPage";

export interface SafetyIncidentTrendChartProps {
  data: SafetyIncidentPoint[];
  height?: number;
  showSeverityBreakdown?: boolean;
  compact?: boolean;
  incidentTarget?: number;
}

interface SafetyChartPoint
  extends SafetyIncidentPoint {
  normalizedDate: number;
  totalIncidents: number;
  previousPeriodTotal?: number;
}

interface SafetyTooltipPayload {
  payload: SafetyChartPoint;
}

function formatDate(
  value: string,
  compact = false,
): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    ...(compact ? {} : { day: "numeric" }),
  }).format(date);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 0,
  }).format(value);
}

function SafetyTooltip({
  active,
  payload,
}: TooltipProps<number, string>) {
  if (!active || !payload?.length) {
    return null;
  }

  const point = (
    payload[0] as SafetyTooltipPayload | undefined
  )?.payload;

  if (!point) return null;

  return (
    <div className="safety-chart-tooltip">
      <strong className="safety-chart-tooltip-date">
        {formatDate(point.date)}
      </strong>

      <div className="safety-chart-tooltip-row">
        <span>
          <i className="safety-chart-dot safety-dot-critical" />
          Critical
        </span>
        <strong>{formatNumber(point.critical)}</strong>
      </div>

      <div className="safety-chart-tooltip-row">
        <span>
          <i className="safety-chart-dot safety-dot-high" />
          High severity
        </span>
        <strong>{formatNumber(point.high)}</strong>
      </div>

      <div className="safety-chart-tooltip-row">
        <span>
          <i className="safety-chart-dot safety-dot-medium" />
          Medium severity
        </span>
        <strong>{formatNumber(point.medium)}</strong>
      </div>

      <div className="safety-chart-tooltip-row">
        <span>
          <i className="safety-chart-dot safety-dot-low" />
          Low severity
        </span>
        <strong>{formatNumber(point.low)}</strong>
      </div>

      <div className="safety-chart-tooltip-divider" />

      <div className="safety-chart-tooltip-total">
        <span>Total incidents</span>
        <strong>
          {formatNumber(point.totalIncidents)}
        </strong>
      </div>
    </div>
  );
}

function SafetyLegend() {
  return (
    <div className="safety-chart-legend">
      <span>
        <i className="safety-chart-dot safety-dot-critical" />
        Critical
      </span>
      <span>
        <i className="safety-chart-dot safety-dot-high" />
        High
      </span>
      <span>
        <i className="safety-chart-dot safety-dot-medium" />
        Medium
      </span>
      <span>
        <i className="safety-chart-dot safety-dot-low" />
        Low
      </span>
      <span>
        <i className="safety-chart-line-key" />
        Total incidents
      </span>
    </div>
  );
}

export default function SafetyIncidentTrendChart({
  data,
  height = 300,
  showSeverityBreakdown = true,
  compact = false,
  incidentTarget,
}: SafetyIncidentTrendChartProps) {
  const chartData = useMemo<SafetyChartPoint[]>(() => {
    return data
      .filter((point) => {
        return [
          point.critical,
          point.high,
          point.medium,
          point.low,
        ].every(
          (value) =>
            Number.isFinite(value) && value >= 0,
        );
      })
      .map((point) => ({
        ...point,
        normalizedDate: new Date(
          point.date,
        ).getTime(),
        totalIncidents:
          point.critical +
          point.high +
          point.medium +
          point.low,
      }))
      .filter((point) =>
        Number.isFinite(point.normalizedDate),
      )
      .sort(
        (left, right) =>
          left.normalizedDate - right.normalizedDate,
      );
  }, [data]);

  const totals = useMemo(() => {
    return chartData.reduce(
      (result, point) => ({
        critical: result.critical + point.critical,
        high: result.high + point.high,
        medium: result.medium + point.medium,
        low: result.low + point.low,
        total: result.total + point.totalIncidents,
      }),
      {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
        total: 0,
      },
    );
  }, [chartData]);

  const previousPeriodTotal = useMemo(() => {
    if (chartData.length < 2) {
      return null;
    }

    const midpoint = Math.floor(chartData.length / 2);

    return chartData
      .slice(0, midpoint)
      .reduce(
        (sum, point) => sum + point.totalIncidents,
        0,
      );
  }, [chartData]);

  const recentPeriodTotal = useMemo(() => {
    if (chartData.length < 2) {
      return null;
    }

    const midpoint = Math.floor(chartData.length / 2);

    return chartData
      .slice(midpoint)
      .reduce(
        (sum, point) => sum + point.totalIncidents,
        0,
      );
  }, [chartData]);

  const periodChange =
    previousPeriodTotal !== null &&
    recentPeriodTotal !== null &&
    previousPeriodTotal > 0
      ? ((recentPeriodTotal - previousPeriodTotal) /
          previousPeriodTotal) *
        100
      : null;

  const targetIsValid =
    typeof incidentTarget === "number" &&
    Number.isFinite(incidentTarget) &&
    incidentTarget >= 0;

  if (chartData.length === 0) {
    return (
      <div
        className="safety-chart-empty"
        role="status"
      >
        <div className="safety-chart-empty-icon">
          <span />
          <span />
          <span />
        </div>
        <strong>No safety incident records</strong>
        <p>
          Incident trends will appear when verified safety
          records are available for this reporting period.
        </p>
      </div>
    );
  }

  const chartDescription = [
    `Safety incident trend covering ${chartData.length} reporting points.`,
    `${totals.total} total incidents.`,
    `${totals.critical} critical incidents.`,
    `${totals.high} high severity incidents.`,
    `${totals.medium} medium severity incidents.`,
    `${totals.low} low severity incidents.`,
  ].join(" ");

  return (
    <section className="safety-incident-chart">
      <div className="safety-chart-summary">
        <div className="safety-chart-summary-primary">
          <span>Total recorded incidents</span>
          <strong>
            {formatNumber(totals.total)}
          </strong>

          {periodChange !== null && (
            <small
              className={
                periodChange > 0
                  ? "safety-change-unfavorable"
                  : periodChange < 0
                    ? "safety-change-favorable"
                    : "safety-change-neutral"
              }
            >
              {periodChange > 0 ? "+" : ""}
              {periodChange.toFixed(1)}%
              {" "}
              compared with the earlier reporting segment
            </small>
          )}
        </div>

        <div className="safety-chart-summary-secondary">
          <div>
            <span>Critical incidents</span>
            <strong className="safety-severity-critical">
              {formatNumber(totals.critical)}
            </strong>
          </div>

          <div>
            <span>High severity</span>
            <strong className="safety-severity-high">
              {formatNumber(totals.high)}
            </strong>
          </div>
        </div>
      </div>

      <div
        className="safety-chart-canvas"
        style={{ height }}
        role="img"
        aria-label={chartDescription}
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
        >
          <ComposedChart
            data={chartData}
            margin={{
              top: 15,
              right: compact ? 4 : 14,
              bottom: 4,
              left: 0,
            }}
          >
            <CartesianGrid
              stroke="#e8edf4"
              strokeDasharray="4 5"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              tickFormatter={(value: string) =>
                formatDate(value, compact)
              }
              tickLine={false}
              axisLine={false}
              minTickGap={compact ? 24 : 35}
              tick={{
                fill: "#8290a4",
                fontSize: 11,
              }}
            />

            <YAxis
              tickFormatter={formatNumber}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              width={compact ? 35 : 48}
              tick={{
                fill: "#8290a4",
                fontSize: 10,
              }}
            />

            <Tooltip
              content={<SafetyTooltip />}
              cursor={{
                stroke: "#aab6c5",
                strokeDasharray: "4 4",
              }}
            />

            {targetIsValid && (
              <ReferenceLine
                y={incidentTarget}
                stroke="#d18a42"
                strokeDasharray="5 5"
                label={{
                  value: "Incident threshold",
                  fill: "#a9753e",
                  fontSize: 10,
                  position: "insideTopRight",
                }}
              />
            )}

            <Line
              type="monotone"
              dataKey="critical"
              name="Critical"
              stroke="#b83245"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
              hide={!showSeverityBreakdown}
            />

            <Line
              type="monotone"
              dataKey="high"
              name="High severity"
              stroke="#e17b45"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
              hide={!showSeverityBreakdown}
            />

            <Line
              type="monotone"
              dataKey="medium"
              name="Medium severity"
              stroke="#d2a23b"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
              hide={!showSeverityBreakdown}
            />

            <Line
              type="monotone"
              dataKey="low"
              name="Low severity"
              stroke="#6a9b79"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
              hide={!showSeverityBreakdown}
            />

            <Line
              type="monotone"
              dataKey="totalIncidents"
              name="Total incidents"
              stroke="#344e70"
              strokeWidth={2.5}
              dot={false}
              activeDot={{
                r: 5,
                stroke: "#ffffff",
                strokeWidth: 2,
              }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="safety-chart-mobile-legend">
        <SafetyLegend />
      </div>

      <div className="safety-chart-severity-breakdown">
        <div>
          <span className="safety-chart-severity-marker safety-dot-critical" />
          <span>Critical</span>
          <strong>{formatNumber(totals.critical)}</strong>
        </div>

        <div>
          <span className="safety-chart-severity-marker safety-dot-high" />
          <span>High</span>
          <strong>{formatNumber(totals.high)}</strong>
        </div>

        <div>
          <span className="safety-chart-severity-marker safety-dot-medium" />
          <span>Medium</span>
          <strong>{formatNumber(totals.medium)}</strong>
        </div>

        <div>
          <span className="safety-chart-severity-marker safety-dot-low" />
          <span>Low</span>
          <strong>{formatNumber(totals.low)}</strong>
        </div>
      </div>
    </section>
  );
}
