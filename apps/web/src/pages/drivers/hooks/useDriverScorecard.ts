import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  DriverScoreAlert,
  DriverScorePeriod,
  DriverScorecardData,
} from "../components/DriverScorecard";

export interface DriverScorecardApiResponse {
  data?: DriverScorecardData;
  scorecard?: DriverScorecardData;
  message?: string;
  error?: string;
}

export interface DriverScorecardFilters {
  period: DriverScorePeriod;
  includeHistory: boolean;
  includeAlerts: boolean;
}

export interface UseDriverScorecardOptions {
  driverId?: string;
  initialPeriod?: DriverScorePeriod;
  enabled?: boolean;
  autoRefresh?: boolean;
  refreshIntervalMs?: number;
  includeHistory?: boolean;
  includeAlerts?: boolean;
}

export interface UseDriverScorecardResult {
  data: DriverScorecardData | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  period: DriverScorePeriod;
  filters: DriverScorecardFilters;
  lastFetchedAt: string | null;
  isExporting: boolean;
  setPeriod: (period: DriverScorePeriod) => void;
  setFilters: (filters: Partial<DriverScorecardFilters>) => void;
  refresh: () => Promise<void>;
  exportScorecard: (format?: "csv" | "json") => Promise<void>;
  acknowledgeAlert: (alert: DriverScoreAlert) => Promise<void>;
}

const DEFAULT_REFRESH_INTERVAL = 60_000;

function getApiBaseUrl(): string {
  const configured = import.meta.env["VITE_API_BASE_URL"]?.trim();
  const normalized = configured
    ? configured.replace(/\/+$/, "")
    : "/api/v1";

  return normalized.endsWith("/api/v1")
    ? normalized
    : `${normalized}/api/v1`;
}

function buildEndpoint(driverId: string, filters: DriverScorecardFilters): string {
  const params = new URLSearchParams({
    period: filters.period,
    include_history: String(filters.includeHistory),
    include_alerts: String(filters.includeAlerts),
  });

  return `${getApiBaseUrl()}/drivers/${encodeURIComponent(driverId)}/scorecard?${params.toString()}`;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Unable to load the driver scorecard. Please try again.";
}

async function readApiError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as {
      detail?: string | Array<{ msg?: string }>;
      message?: string;
      error?: string;
    };

    if (typeof body.detail === "string") return body.detail;

    if (Array.isArray(body.detail)) {
      const messages = body.detail
        .map((item) => item.msg)
        .filter(Boolean);

      if (messages.length > 0) return messages.join(", ");
    }

    return (
      body.message ||
      body.error ||
      `Request failed with status ${response.status}`
    );
  } catch {
    return `Request failed with status ${response.status}`;
  }
}

function normalizeScorecard(
  payload: DriverScorecardApiResponse | DriverScorecardData,
): DriverScorecardData {
  const candidate =
    "data" in payload && payload.data
      ? payload.data
      : "scorecard" in payload && payload.scorecard
        ? payload.scorecard
        : payload;

  if (
    !candidate ||
    typeof candidate !== "object" ||
    !("driverId" in candidate) ||
    !("metrics" in candidate)
  ) {
    throw new Error("The scorecard API returned an invalid response.");
  }

  return candidate as DriverScorecardData;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

function escapeCsv(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function scorecardToCsv(data: DriverScorecardData): string {
  const rows: unknown[][] = [
    ["Driver Scorecard"],
    ["Driver ID", data.driverId],
    ["Driver Name", data.driverName || ""],
    ["Employee Number", data.employeeNumber || ""],
    ["Period", data.periodLabel || data.period],
    ["Overall Score", data.overallScore ?? ""],
    ["Previous Score", data.previousOverallScore ?? ""],
    ["Status", data.status],
    ["Trend", data.trend],
    ["Data Coverage (%)", data.dataCoveragePercent ?? ""],
    ["Benchmark Score", data.benchmarkScore ?? ""],
    ["Model Version", data.scoreModelVersion || ""],
    ["Generated At", data.generatedAt || ""],
    [],
    [
      "Category",
      "Label",
      "Score",
      "Weight",
      "Previous Score",
      "Trend",
      "Events",
      "Exposure Distance (km)",
      "Data Coverage (%)",
      "Benchmark",
      "Source",
    ],
    ...data.metrics.map((metric) => [
      metric.category,
      metric.label,
      metric.score ?? "",
      metric.weight,
      metric.previousScore ?? "",
      metric.trend || "",
      metric.eventCount ?? "",
      metric.exposureDistanceKm ?? "",
      metric.dataCoveragePercent ?? "",
      metric.benchmark ?? "",
      metric.source || "",
    ]),
  ];

  return rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n");
}

function normalizeFilename(value: string): string {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "driver";
}

export function useDriverScorecard({
  driverId,
  initialPeriod = "30d",
  enabled = true,
  autoRefresh = false,
  refreshIntervalMs = DEFAULT_REFRESH_INTERVAL,
  includeHistory = true,
  includeAlerts = true,
}: UseDriverScorecardOptions = {}): UseDriverScorecardResult {
  const [data, setData] = useState<DriverScorecardData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriodState] = useState<DriverScorePeriod>(initialPeriod);
  const [filters, setFiltersState] = useState<DriverScorecardFilters>({
    period: initialPeriod,
    includeHistory,
    includeAlerts,
  });
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const requestControllerRef = useRef<AbortController | null>(null);
  const requestSequenceRef = useRef(0);
  const mountedRef = useRef(true);
  const filtersRef = useRef(filters);
  const driverIdRef = useRef(driverId);
  const isFirstLoadRef = useRef(true);

  filtersRef.current = filters;
  driverIdRef.current = driverId;

  const setPeriod = useCallback((nextPeriod: DriverScorePeriod) => {
    setPeriodState(nextPeriod);
    setFiltersState((current) => ({
      ...current,
      period: nextPeriod,
    }));
  }, []);

  const setFilters = useCallback(
    (updates: Partial<DriverScorecardFilters>) => {
      setFiltersState((current) => {
        const next = { ...current, ...updates };

        if (updates.period) {
          setPeriodState(updates.period);
        }

        return next;
      });
    },
    [],
  );

  const refresh = useCallback(async () => {
    const currentDriverId = driverIdRef.current;
    const currentFilters = filtersRef.current;

    if (!enabled || !currentDriverId) {
      setData(null);
      setError(null);
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    requestControllerRef.current?.abort();

    const controller = new AbortController();
    requestControllerRef.current = controller;

    const requestSequence = ++requestSequenceRef.current;
    const isInitialRequest = isFirstLoadRef.current && !data;

    if (isInitialRequest) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    setError(null);

    try {
      const response = await fetch(
        buildEndpoint(currentDriverId, currentFilters),
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      const payload =
        (await response.json()) as
          | DriverScorecardApiResponse
          | DriverScorecardData;

      const scorecard = normalizeScorecard(payload);

      if (
        !mountedRef.current ||
        controller.signal.aborted ||
        requestSequence !== requestSequenceRef.current
      ) {
        return;
      }

      setData(scorecard);
      setLastFetchedAt(new Date().toISOString());
      setError(null);
      isFirstLoadRef.current = false;
    } catch (requestError) {
      if (
        controller.signal.aborted ||
        requestSequence !== requestSequenceRef.current
      ) {
        return;
      }

      if (mountedRef.current) {
        setError(getErrorMessage(requestError));
      }
    } finally {
      if (
        mountedRef.current &&
        requestSequence === requestSequenceRef.current
      ) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [enabled]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestSequenceRef.current += 1;
      requestControllerRef.current?.abort();
      requestControllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    isFirstLoadRef.current = true;
    setData(null);
    setError(null);
    setLastFetchedAt(null);
  }, [driverId]);

  useEffect(() => {
    if (!enabled || !driverId) {
      setData(null);
      setError(null);
      setIsLoading(false);
      setIsRefreshing(false);
      requestControllerRef.current?.abort();
      return;
    }

    void refresh();
    // refresh reads the current driver and filter values through refs.
  }, [driverId, enabled, filters, refresh]);

  useEffect(() => {
    if (
      !autoRefresh ||
      !enabled ||
      !driverId ||
      !Number.isFinite(refreshIntervalMs) ||
      refreshIntervalMs < 10_000
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    }, refreshIntervalMs);

    return () => window.clearInterval(interval);
  }, [autoRefresh, enabled, driverId, refreshIntervalMs, refresh]);

  const exportScorecard = useCallback(
    async (format: "csv" | "json" = "csv") => {
      if (!driverId) {
        throw new Error("A driver ID is required to export this scorecard.");
      }

      setIsExporting(true);

      try {
        const currentData = data;

        if (!currentData) {
          throw new Error("There is no scorecard data available to export.");
        }

        const filename = `${normalizeFilename(
          currentData.employeeNumber || currentData.driverId,
        )}-scorecard-${currentData.period}`;

        if (format === "json") {
          const blob = new Blob(
            [JSON.stringify(currentData, null, 2)],
            { type: "application/json;charset=utf-8" },
          );

          triggerDownload(blob, `${filename}.json`);
          return;
        }

        const csv = scorecardToCsv(currentData);
        const blob = new Blob(["\uFEFF", csv], {
          type: "text/csv;charset=utf-8",
        });

        triggerDownload(blob, `${filename}.csv`);
      } finally {
        setIsExporting(false);
      }
    },
    [data, driverId],
  );

  const acknowledgeAlert = useCallback(
    async (alert: DriverScoreAlert) => {
      if (!driverId) {
        throw new Error("A driver ID is required to acknowledge an alert.");
      }

      const response = await fetch(
        `${getApiBaseUrl()}/drivers/${encodeURIComponent(driverId)}/scorecard/alerts/${encodeURIComponent(alert.id)}/acknowledge`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            acknowledgedAt: new Date().toISOString(),
          }),
        },
      );

      if (!response.ok) {
        throw new Error(await readApiError(response));
      }

      if (!mountedRef.current) return;

      setData((current) => {
        if (!current) return current;

        return {
          ...current,
          alerts: (current.alerts ?? []).filter((item) => item.id !== alert.id),
        };
      });
    },
    [driverId],
  );

  const result = useMemo<UseDriverScorecardResult>(
    () => ({
      data,
      isLoading,
      isRefreshing,
      error,
      period,
      filters,
      lastFetchedAt,
      isExporting,
      setPeriod,
      setFilters,
      refresh,
      exportScorecard,
      acknowledgeAlert,
    }),
    [
      data,
      isLoading,
      isRefreshing,
      error,
      period,
      filters,
      lastFetchedAt,
      isExporting,
      setPeriod,
      setFilters,
      refresh,
      exportScorecard,
      acknowledgeAlert,
    ],
  );

  return result;
}

export default useDriverScorecard;
