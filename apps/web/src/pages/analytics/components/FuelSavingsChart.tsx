import {
  useMemo,
  useState,
} from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TooltipProps } from "recharts";
import type {
  FuelSavingsPoint,
} from "../AnalyticsPage";

export interface FuelSavingsChartProps {
  data: FuelSavingsPoint[];
  currency: string;
  height?: number;
  showLegend?: boolean;
  compact?: boolean;
}

interface ChartPoint extends FuelSavingsPoint {
  normalizedDate: number;
  savingsPercent: number;
}

interface FuelTooltipPayload {
  actualSpend: number;
  baselineSpend: number;
  savings: number;
  savingsPercent: number;
  date: string;
  label: string;
}

function createCurrencyFormatter(
  currency: string,
  compact = false,
) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 1 : 2,
    });
  } catch {
    return new Intl.NumberFormat(undefined, {
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 1 : 2,
    });
  }
}

function formatDateLabel(
  value: string,
  compact: boolean,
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

function FuelTooltip({
  active,
  payload,
  currency,
}: TooltipProps<number, string> & {
  currency: string;
}) {
  if (
    !active ||
    !payload ||
    payload.length === 0
  ) {
    return null;
  }

  const point = payload[0]
    ?.payload as FuelTooltipPayload | undefined;

  if (!point) return null;

  const formatter = createCurrencyFormatter(currency);

  return (
    <div className="fuel-chart-tooltip">
      <div className="fuel-chart-tooltip-date">
        {formatDateLabel(point.date, false)}
      </div>

      <div className="fuel-chart-tooltip-row">
        <span>
          <i className="fuel-chart-dot fuel-chart-dot-actual" />
          Actual expenditure
        </span>
        <strong>
          {formatter.format(point.actualSpend)}
        </strong>
      </div>

      <div className="fuel-chart-tooltip-row">
        <span>
          <i className="fuel-chart-dot fuel-chart-dot-baseline" />
          Baseline expenditure
        </span>
        <strong>
          {formatter.format(point.baselineSpend)}
        </strong>
      </div>

      <div className="fuel-chart-tooltip-divider" />

      <div className="fuel-chart-tooltip-row fuel-chart-tooltip-savings">
        <span>Calculated savings</span>
        <strong>
          {formatter.format(point.savings)}
        </strong>
      </div>

      <small>
        {point.savingsPercent.toFixed(1)}% against baseline
      </small>
    </div>
  );
}

function LegendContent() {
  return (
    <div className="fuel-chart-legend">
      <span>
        <i className="fuel-chart-dot fuel-chart-dot-actual" />
        Actual spend
      </span>
      <span>
        <i className="fuel-chart-dot fuel-chart-dot-baseline" />
        Baseline
      </span>
      <span>
        <i className="fuel-chart-dot fuel-chart-dot-savings" />
        Savings
      </span>
    </div>
  );
}

export default function FuelSavingsChart({
  data,
  currency,
  height = 300,
  showLegend = true,
  compact = false,
}: FuelSavingsChartProps) {
  const [activePoint, setActivePoint] =
    useState<number | null>(null);

  const chartData = useMemo<ChartPoint[]>(() => {
    return data
      .filter((point) => {
        return (
          Number.isFinite(point.actualSpend) &&
          Number.isFinite(point.baselineSpend) &&
          Number.isFinite(point.savings) &&
          point.actualSpend >= 0 &&
          point.baselineSpend >= 0
        );
      })
      .map((point) => {
        const savings =
          point.baselineSpend - point.actualSpend;

        return {
          ...point,
          savings,
          savingsPercent:
            point.baselineSpend > 0
              ? (savings / point.baselineSpend) * 100
              : 0,
          normalizedDate: new Date(
            point.date,
          ).getTime(),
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
        actual: result.actual + point.actualSpend,
        baseline: result.baseline + point.baselineSpend,
        savings: result.savings + point.savings,
      }),
      {
        actual: 0,
        baseline: 0,
        savings: 0,
      },
    );
  }, [chartData]);

  const formatter = useMemo(
    () => createCurrencyFormatter(currency, true),
    [currency],
  );

  const fullFormatter = useMemo(
    () => createCurrencyFormatter(currency),
    [currency],
  );

  const savingsPercentage =
    totals.baseline > 0
      ? (totals.savings / totals.baseline) * 100
      : null;

  const averageActual =
    chartData.length > 0
      ? totals.actual / chartData.length
      : 0;

  const averageBaseline =
    chartData.length > 0
      ? totals.baseline / chartData.length
      : 0;

  if (chartData.length === 0) {
    return (
      <div
        className="fuel-chart-empty"
        role="status"
      >
        <div>
          <span className="fuel-chart-empty-icon">
            <span />
            <span />
            <span />
          </span>
          <strong>No fuel expenditure records</strong>
          <p>
            The chart requires verified actual fuel
            expenditure and a comparable baseline.
          </p>
        </div>
      </div>
    );
  }

  const chartDescription = [
    `Fuel expenditure chart containing ${chartData.length} reporting points.`,
    `Total actual expenditure: ${fullFormatter.format(totals.actual)}.`,
    `Total baseline expenditure: ${fullFormatter.format(totals.baseline)}.`,
    `Calculated savings: ${fullFormatter.format(totals.savings)}.`,
  ].join(" ");

  return (
    <div className="fuel-savings-chart">
      <div className="fuel-chart-summary">
        <div className="fuel-chart-summary-primary">
          <span>Total calculated savings</span>
          <strong>
            {fullFormatter.format(totals.savings)}
          </strong>
          <small>
            {savingsPercentage === null
              ? "Baseline unavailable"
              : `${savingsPercentage.toFixed(1)}% against baseline`}
          </small>
        </div>

        <div className="fuel-chart-summary-secondary">
          <div>
            <span>Actual expenditure</span>
            <strong>
              {fullFormatter.format(totals.actual)}
            </strong>
          </div>
          <div>
            <span>Baseline expenditure</span>
            <strong>
              {fullFormatter.format(totals.baseline)}
            </strong>
          </div>
        </div>
      </div>

      <div
        className="fuel-chart-canvas"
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
              top: 14,
              right: compact ? 4 : 16,
              bottom: 4,
              left: 0,
            }}
            onMouseMove={(state) => {
              if (
                typeof state.activeTooltipIndex ===
                "number"
              ) {
                setActivePoint(
                  state.activeTooltipIndex,
                );
              }
            }}
            onMouseLeave={() => setActivePoint(null)}
          >
            <defs>
              <linearGradient
                id="fuelSavingsActualGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#2387d8"
                  stopOpacity={0.2}
                />
                <stop
                  offset="95%"
                  stopColor="#2387d8"
                  stopOpacity={0.015}
                />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#e8edf4"
              strokeDasharray="4 5"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              tickFormatter={(value: string) =>
                formatDateLabel(value, compact)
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
              tickFormatter={(value: number) =>
                formatter.format(value)
              }
              tickLine={false}
              axisLine={false}
              width={compact ? 54 : 76}
              tick={{
                fill: "#8290a4",
                fontSize: 10,
              }}
            />

            <Tooltip
              content={
                <FuelTooltip currency={currency} />
              }
              cursor={{
                stroke: "#9eacbd",
                strokeDasharray: "4 4",
              }}
            />

            {showLegend && (
              <Legend
                content={<LegendContent />}
                verticalAlign="top"
                align="right"
              />
            )}

            <Area
              type="monotone"
              dataKey="actualSpend"
              name="Actual expenditure"
              stroke="#2387d8"
              strokeWidth={2.5}
              fill="url(#fuelSavingsActualGradient)"
              activeDot={{
                r: 5,
                strokeWidth: 2,
                stroke: "#ffffff",
              }}
              isAnimationActive={false}
            />

            <Line
              type="monotone"
              dataKey="baselineSpend"
              name="Baseline expenditure"
              stroke="#9ba8b8"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              activeDot={{
                r: 4,
                strokeWidth: 2,
                stroke: "#ffffff",
              }}
              isAnimationActive={false}
            />

            <Line
              type="monotone"
              dataKey="savings"
              name="Savings"
              stroke="#17a477"
              strokeWidth={2}
              dot={false}
              activeDot={{
                r: 4,
                strokeWidth: 2,
                stroke: "#ffffff",
              }}
              isAnimationActive={false}
              hide={compact}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {showLegend && (
        <div className="fuel-chart-mobile-legend">
          <LegendContent />
        </div>
      )}

      <div className="fuel-chart-statistics">
        <div>
          <span>Average actual spend</span>
          <strong>
            {fullFormatter.format(averageActual)}
          </strong>
        </div>

        <div>
          <span>Average baseline</span>
          <strong>
            {fullFormatter.format(averageBaseline)}
          </strong>
        </div>

        <div>
          <span>Reporting points</span>
          <strong>{chartData.length}</strong>
        </div>
      </div>

      {activePoint !== null &&
        chartData[activePoint] && (
          <span className="fuel-chart-screen-reader">
            Selected reporting point:{" "}
            {chartData[activePoint].label}.
          </span>
        )}
    </div>
  );
}
