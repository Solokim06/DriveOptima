import {
  useCallback,
  useMemo,
} from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  AnalyticsMetric,
  AnalyticsOverview,
  AnalyticsTimePoint,
  DeliveryPerformancePoint,
  FuelSavingsPoint,
  SafetyIncidentPoint,
} from "../AnalyticsPage";

export type AnalyticsPeriod =
  | "7d"
  | "30d"
  | "90d"
  | "12m";

export interface AnalyticsOrganization {
  id: string;
  name: string;
  slug?: string;
  status?: "active" | "suspended" | "pending";
}

export interface AnalyticsQueryFilters {
  period: AnalyticsPeriod;
  organizationId?: string;
  timezone?: string;
}

export interface AnalyticsApiResponse {
  overview: AnalyticsOverview;
  organizations?: AnalyticsOrganization[];
  generatedAt?: string;
  dataFreshness?: {
    status: "live" | "delayed" | "partial" | "unavailable";
    lastUpdatedAt?: string;
    delaySeconds?: number;
    message?: string;
  };
}

export interface AnalyticsExportRequest {
  format: "csv" | "json";
  period?: AnalyticsPeriod;
  organizationId?: string;
}

export interface AnalyticsExportResult {
  filename: string;
  format: "csv" | "json";
  downloadedAt: string;
}

interface ApiErrorBody {
  detail?: string;
  message?: string;
  code?: string;
}

export class AnalyticsApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(
    message: string,
    status: number,
    code?: string,
  ) {
    super(message);
    this.name = "AnalyticsApiError";
    this.status = status;
    this.code = code;
  }
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ??
  "http://localhost:8000"
).replace(/\/+$/, "");

const ANALYTICS_ENDPOINT =
  `${API_BASE_URL}/api/v1/analytics`;

const QUERY_ROOT = [
  "driveoptima",
  "analytics",
] as const;

const PERIOD_LABELS: Record<
  AnalyticsPeriod,
  string
> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  "12m": "Last 12 months",
};

const PERIOD_DAYS: Record<
  AnalyticsPeriod,
  number
> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  "12m": 365,
};

function getPeriodLabel(
  period: AnalyticsPeriod,
): string {
  return PERIOD_LABELS[period];
}

function getTimezone(): string {
  try {
    return Intl.DateTimeFormat()
      .resolvedOptions()
      .timeZone;
  } catch {
    return "UTC";
  }
}

function buildQueryString(
  filters: AnalyticsQueryFilters,
): string {
  const params = new URLSearchParams();

  params.set("period", filters.period);
  params.set(
    "timezone",
    filters.timezone ?? getTimezone(),
  );

  if (filters.organizationId) {
    params.set(
      "organization_id",
      filters.organizationId,
    );
  }

  return params.toString();
}

async function readErrorMessage(
  response: Response,
): Promise<{
  message: string;
  code?: string;
}> {
  const fallback =
    `Analytics request failed (${response.status}).`;

  try {
    const body = (
      await response.json()
    ) as ApiErrorBody;

    return {
      message:
        body.detail ??
        body.message ??
        fallback,
      code: body.code,
    };
  } catch {
    return { message: fallback };
  }
}

async function analyticsRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(
    `${ANALYTICS_ENDPOINT}${path}`,
    {
      ...options,
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...options.headers,
      },
    },
  );

  if (!response.ok) {
    const error = await readErrorMessage(response);

    throw new AnalyticsApiError(
      error.message,
      response.status,
      error.code,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function normalizeAnalyticsResponse(
  response: AnalyticsApiResponse,
): AnalyticsApiResponse {
  if (
    !response ||
    typeof response !== "object" ||
    !response.overview
  ) {
    throw new AnalyticsApiError(
      "The analytics service returned an invalid response.",
      502,
      "INVALID_ANALYTICS_RESPONSE",
    );
  }

  return response;
}

async function fetchAnalytics(
  filters: AnalyticsQueryFilters,
  signal?: AbortSignal,
): Promise<AnalyticsApiResponse> {
  const query = buildQueryString(filters);

  const response =
    await analyticsRequest<AnalyticsApiResponse>(
      `/overview?${query}`,
      { signal },
    );

  return normalizeAnalyticsResponse(response);
}

async function fetchOrganizations(
  signal?: AbortSignal,
): Promise<AnalyticsOrganization[]> {
  const response = await analyticsRequest<
    | AnalyticsOrganization[]
    | { items: AnalyticsOrganization[] }
  >(
    "/organizations",
    { signal },
  );

  const organizations = Array.isArray(response)
    ? response
    : response.items;

  if (!Array.isArray(organizations)) {
    throw new AnalyticsApiError(
      "The organization list returned an invalid response.",
      502,
      "INVALID_ORGANIZATION_RESPONSE",
    );
  }

  return organizations;
}

function sanitizeFilename(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100) || "analytics-report";
}

function extractFilename(
  contentDisposition: string | null,
  fallback: string,
): string {
  if (!contentDisposition) {
    return fallback;
  }

  const utf8Match = contentDisposition.match(
    /filename\*=UTF-8''([^;]+)/i,
  );

  if (utf8Match?.[1]) {
    try {
      return sanitizeFilename(
        decodeURIComponent(utf8Match[1]),
      );
    } catch {
      // Use the standard filename fallback.
    }
  }

  const standardMatch = contentDisposition.match(
    /filename="?([^";]+)"?/i,
  );

  return standardMatch?.[1]
    ? sanitizeFilename(standardMatch[1])
    : fallback;
}

async function downloadAnalyticsReport(
  request: AnalyticsExportRequest,
): Promise<AnalyticsExportResult> {
  const query = buildQueryString({
    period: request.period ?? "30d",
    organizationId: request.organizationId,
  });

  const response = await fetch(
    `${ANALYTICS_ENDPOINT}/export?${query}`,
    {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept:
          request.format === "csv"
            ? "text/csv"
            : "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        format: request.format,
      }),
    },
  );

  if (!response.ok) {
    const error = await readErrorMessage(response);

    throw new AnalyticsApiError(
      error.message,
      response.status,
      error.code,
    );
  }

  const blob = await response.blob();

  if (blob.size === 0) {
    throw new AnalyticsApiError(
      "The analytics service returned an empty report.",
      502,
      "EMPTY_EXPORT",
    );
  }

  const extension = request.format;
  const fallbackFilename =
    `driveoptima-analytics-${request.period ?? "30d"}-${new Date().toISOString().slice(0, 10)}.${extension}`;

  const filename = extractFilename(
    response.headers.get("Content-Disposition"),
    fallbackFilename,
  );

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  try {
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = "none";

    document.body.appendChild(anchor);
    anchor.click();

    return {
      filename,
      format: request.format,
      downloadedAt: new Date().toISOString(),
    };
  } finally {
    anchor.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1_000);
  }
}

export interface UseAnalyticsOptions {
  period: AnalyticsPeriod;
  organizationId?: string;
  enabled?: boolean;
  staleTime?: number;
}

export interface UseAnalyticsResult {
  overview: AnalyticsOverview | null;
  organizations: AnalyticsOrganization[];
  isLoading: boolean;
  isFetching: boolean;
  isExporting: boolean;
  error: Error | null;
  organizationsError: Error | null;
  canSelectOrganization: boolean;
  periodLabel: string;
  periodDays: number;
  lastUpdatedAt: string | null;
  dataFreshness: AnalyticsApiResponse["dataFreshness"] | null;
  exportResult: AnalyticsExportResult | null;
  refetch: () => Promise<unknown>;
  refetchOrganizations: () => Promise<unknown>;
  exportReport: (
    request?: Partial<AnalyticsExportRequest>,
  ) => Promise<AnalyticsExportResult>;
}

export function useAnalytics({
  period,
  organizationId,
  enabled = true,
  staleTime = 60_000,
}: UseAnalyticsOptions): UseAnalyticsResult {
  const queryClient = useQueryClient();

  const filters = useMemo<AnalyticsQueryFilters>(
    () => ({
      period,
      organizationId,
      timezone: getTimezone(),
    }),
    [period, organizationId],
  );

  const overviewQuery = useQuery({
    queryKey: [
      ...QUERY_ROOT,
      "overview",
      filters,
    ],
    queryFn: ({ signal }) =>
      fetchAnalytics(filters, signal),
    enabled,
    staleTime,
    refetchOnWindowFocus: true,
    retry: (failureCount, error) => {
      if (
        error instanceof AnalyticsApiError &&
        error.status >= 400 &&
        error.status < 500
      ) {
        return false;
      }

      return failureCount < 2;
    },
  });

  const organizationsQuery = useQuery({
    queryKey: [
      ...QUERY_ROOT,
      "organizations",
    ],
    queryFn: ({ signal }) =>
      fetchOrganizations(signal),
    enabled,
    staleTime: 5 * 60 * 1_000,
    retry: 1,
  });

  const exportMutation = useMutation({
    mutationFn: downloadAnalyticsReport,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [
          ...QUERY_ROOT,
          "exports",
        ],
      });
    },
  });

  const exportReport = useCallback(
    async (
      request: Partial<AnalyticsExportRequest> = {},
    ) => {
      return exportMutation.mutateAsync({
        format: request.format ?? "csv",
        period: request.period ?? period,
        organizationId:
          request.organizationId ?? organizationId,
      });
    },
    [
      exportMutation.mutateAsync,
      period,
      organizationId,
    ],
  );

  const overview =
    overviewQuery.data?.overview ?? null;

  const organizations =
    organizationsQuery.data ?? [];

  const lastUpdatedAt =
    overviewQuery.data?.dataFreshness
      ?.lastUpdatedAt ??
    overviewQuery.data?.generatedAt ??
    null;

  return {
    overview,
    organizations,
    isLoading: overviewQuery.isLoading,
    isFetching: overviewQuery.isFetching,
    isExporting: exportMutation.isPending,
    error:
      overviewQuery.error instanceof Error
        ? overviewQuery.error
        : null,
    organizationsError:
      organizationsQuery.error instanceof Error
        ? organizationsQuery.error
        : null,
    canSelectOrganization:
      organizations.length > 1,
    periodLabel: getPeriodLabel(period),
    periodDays: PERIOD_DAYS[period],
    lastUpdatedAt,
    dataFreshness:
      overviewQuery.data?.dataFreshness ?? null,
    exportResult: exportMutation.data ?? null,
    refetch: overviewQuery.refetch,
    refetchOrganizations:
      organizationsQuery.refetch,
    exportReport,
  };
}

export {
  getPeriodLabel,
  PERIOD_DAYS,
  QUERY_ROOT as ANALYTICS_QUERY_ROOT,
};
