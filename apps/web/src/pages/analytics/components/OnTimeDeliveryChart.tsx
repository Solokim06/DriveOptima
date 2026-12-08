import { useMemo } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipProps } from "recharts";
import type {
  DeliveryPerformancePoint,
} from "../AnalyticsPage";

export interface OnTimeDeliveryChartProps {
  data: DeliveryPerformancePoint[];
  height?: number;
  targetPercentage?: number;
  showTarget?: boolean;
  compact?: boolean;
}

interface DeliveryChartPoint
  extends DeliveryPerformancePoint {
  normalizedDate: number;
  totalDeliveries: number;
  onTimePercentage: number;
  latePercentage: number;
  earlyPercentage: number;
}

interface DeliveryTooltipPayload {
  payload: DeliveryChartPoint;
}

function formatPercentage(value: number): string {
  return `${value.toFixed(1)}%`;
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

function DeliveryTooltip({
  active,
  payload,
}: TooltipProps<number, string>) {
  if (!active || !payload?.length) {
    return null;
  }

  const point = (
    payload[0] as DeliveryTooltipPayload | undefined
  )?.payload;

  if (!point) return null;

  return (
    <div className="delivery-chart-tooltip">
      <strong className="delivery-chart-tooltip-date">
        {formatDate(point.date)}
      </strong>

      <div className="delivery-chart-tooltip-row">
        <span>
          <i className="delivery-chart-dot delivery-dot-on-time" />
          On time
        </span>
        <strong>{point.onTime}</strong>
      </div>

      <div className="delivery-chart-tooltip-row">
        <span>
          <i className="delivery-chart-dot delivery-dot-late" />
          Late
        </span>
        <strong>{point.late}</strong>
      </div>

      <div className="delivery-chart-tooltip-row">
        <span>
          <i className="delivery-chart-dot delivery-dot-early" />
          Early
        </span>
        <strong>{point.early}</strong>
      </div>

      <div className="delivery-chart-tooltip-divider" />

      <div className="delivery-chart-tooltip-row">
        <span>Total deliveries</span>
        <strong>{point.totalDeliveries}</strong>
      </div>

      <div className="delivery-chart-tooltip-row delivery-tooltip-rate">
        <span>On-time rate</span>
        <strong>
          {formatPercentage(point.onTimePercentage)}
        </strong>
      </div>
    </div>
  );
}

function DeliveryLegend() {
  return (
    <div className="delivery-chart-legend">
      <span>
        <i className="delivery-chart-dot delivery-dot-on-time" />
        On time
      </span>
      <span>
        <i className="delivery-chart-dot delivery-dot-late" />
        Late
      </span>
      <span>
        <i className="delivery-chart-dot delivery-dot-early" />
        Early
      </span>
      <span>
        <i className="delivery-chart-line-key" />
        On-time rate
      </span>
    </div>
  );
}

export default function OnTimeDeliveryChart({
  data,
  height = 300,
  targetPercentage,
  showTarget = true,
  compact = false,
}: OnTimeDeliveryChartProps) {
  const chartData = useMemo<DeliveryChartPoint[]>(() => {
    return data
      .filter((point) => {
        return (
          Number.isFinite(point.onTime) &&
          Number.isFinite(point.late) &&
          Number.isFinite(point.early) &&
          point.onTime >= 0 &&
          point.late >= 0 &&
          point.early >= 0
        );
      })
      .map((point) => {
        const totalDeliveries =
          point.onTime + point.late + point.early;

        return {
          ...point,
          normalizedDate: new Date(
            point.date,
          ).getTime(),
          totalDeliveries,
          onTimePercentage:
            totalDeliveries > 0
              ? (point.onTime / totalDeliveries) * 100
              : 0,
          latePercentage:
            totalDeliveries > 0
              ? (point.late / totalDeliveries) * 100
              : 0,
          earlyPercentage:
            totalDeliveries > 0
              ? (point.early / totalDeliveries) * 100
              : 0,
        };
      })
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
        onTime: result.onTime + point.onTime,
        late: result.late + point.late,
        early: result.early + point.early,
        total: result.total + point.totalDeliveries,
      }),
      {
        onTime: 0,
        late: 0,
        early: 0,
        total: 0,
      },
    );
  }, [chartData]);

  const overallRate =
    totals.total > 0
      ? (totals.onTime / totals.total) * 100
      : null;

  const targetIsValid =
    typeof targetPercentage === "number" &&
    Number.isFinite(targetPercentage) &&
    targetPercentage >= 0 &&
    targetPercentage <= 100;

  const targetMet =
    overallRate !== null &&
    targetIsValid &&
    overallRate >= targetPercentage;

  if (chartData.length === 0 || totals.total === 0) {
    return (
      <div
        className="delivery-chart-empty"
        role="status"
      >
        <div className="delivery-chart-empty-icon">
          <span />
          <span />
          <span />
        </div>
        <strong>No delivery performance records</strong>
        <p>
          Delivery performance will appear when the reporting
          period contains classified delivery outcomes.
        </p>
      </div>
    );
  }

  const chartDescription = [
    `Delivery performance across ${chartData.length} reporting periods.`,
    `${totals.onTime} on-time deliveries.`,
    `${totals.late} late deliveries.`,
    `${totals.early} early deliveries.`,
    `Overall on-time rate ${formatPercentage(overallRate ?? 0)}.`,
  ].join(" ");

  return (
    <section className="delivery-performance-chart">
      <div className="delivery-chart-summary">
        <div className="delivery-chart-summary-primary">
          <span>Overall on-time delivery rate</span>
          <strong>
            {formatPercentage(overallRate ?? 0)}
          </strong>

          {targetIsValid && (
            <small
              className={
                targetMet
                  ? "delivery-target-met"
                  : "delivery-target-missed"
              }
            >
              {targetMet
                ? "Meeting delivery target"
                : "Below delivery target"}
              {" · "}
              Target {formatPercentage(targetPercentage)}
            </small>
          )}
        </div>

        <div className="delivery-chart-summary-secondary">
          <div>
            <span>Total deliveries</span>
            <strong>
              {totals.total.toLocaleString()}
            </strong>
          </div>
          <div>
            <span>Late deliveries</span>
            <strong>
              {totals.late.toLocaleString()}
            </strong>
          </div>
        </div>
      </div>

      <div
        className="delivery-chart-canvas"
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
              top: 16,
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
              minTickGap={compact ? 24 : 34}
              tick={{
                fill: "#8290a4",
                fontSize: 11,
              }}
            />

            <YAxis
              yAxisId="deliveries"
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              width={compact ? 35 : 48}
              tick={{
                fill: "#8290a4",
                fontSize: 10,
              }}
            />

            <YAxis
              yAxisId="percentage"
              orientation="right"
              domain={[0, 100]}
              tickFormatter={(value: number) =>
                `${value}%`
              }
              tickLine={false}
              axisLine={false}
              width={compact ? 38 : 48}
              tick={{
                fill: "#8290a4",
                fontSize: 10,
              }}
            />

            <Tooltip
              content={<DeliveryTooltip />}
              cursor={{
                fill: "#edf3f9",
                opacity: 0.55,
              }}
            />

            <Bar
              yAxisId="deliveries"
              dataKey="onTime"
              name="On time"
              stackId="deliveries"
              fill="#159b77"
              maxBarSize={compact ? 22 : 34}
              radius={[0, 0, 0, 0]}
              isAnimationActive={false}
            />

            <Bar
              yAxisId="deliveries"
              dataKey="late"
              name="Late"
              stackId="deliveries"
              fill="#e17b58"
              maxBarSize={compact ? 22 : 34}
              isAnimationActive={false}
            />

            <Bar
              yAxisId="deliveries"
              dataKey="early"
              name="Early"
              stackId="deliveries"
              fill="#5796d1"
              maxBarSize={compact ? 22 : 34}
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            />

            <Line
              yAxisId="percentage"
              type="monotone"
              dataKey="onTimePercentage"
              name="On-time rate"
              stroke="#263f65"
              strokeWidth={2.5}
              dot={false}
              activeDot={{
                r: 5,
                stroke: "#ffffff",
                strokeWidth: 2,
              }}
              isAnimationActive={false}
            />

            {showTarget && targetIsValid && (
              <Line
                yAxisId="percentage"
                type="linear"
                dataKey={() => targetPercentage}
                name="Target"
                stroke="#a2adbb"
                strokeWidth={1.5}
                strokeDasharray="5 5"
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <div className="delivery-chart-mobile-legend">
        <DeliveryLegend />
      </div>

      <div className="delivery-chart-outcome-summary">
        <div>
          <span className="delivery-outcome-indicator delivery-dot-on-time" />
          <span>On time</span>
          <strong>
            {totals.onTime.toLocaleString()}
          </strong>
          <small>
            {formatPercentage(
              (totals.onTime / totals.total) * 100,
            )}
          </small>
        </div>

        <div>
          <span className="delivery-outcome-indicator delivery-dot-late" />
          <span>Late</span>
          <strong>
            {totals.late.toLocaleString()}
          </strong>
          <small>
            {formatPercentage(
              (totals.late / totals.total) * 100,
            )}
          </small>
        </div>

        <div>
          <span className="delivery-outcome-indicator delivery-dot-early" />
          <span>Early</span>
          <strong>
            {totals.early.toLocaleString()}
          </strong>
          <small>
            {formatPercentage(
              (totals.early / totals.total) * 100,
            )}
          </small>
        </div>
      </div>
    </section>
  );
}
