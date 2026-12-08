import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  BiometricAuditRow,
  BiometricAuditStatus,
} from "../components/BiometricAuditTable";

import type {
  VerificationChallenge,
} from "../components/VerificationChallengeCard";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "");

const BIOMETRICS_ENDPOINT = `${API_BASE_URL}/biometrics`;

export interface BiometricLogFilters {
  search: string;
  status: string;
  eventType: string;
  from: string;
  to: string;
  page: number;
}

export interface BiometricLogSummary {
  totalEvents: number;
  successfulVerifications: number;
  failedVerifications: number;
  pendingReviews: number;
}

export interface BiometricPagination {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
}

export type VerificationPurpose =
  | "driver_onboarding"
  | "driver_identity_check"
  | "high_risk_action"
  | "account_recovery";

export type VerificationSessionStatus =
  | "pending"
  | "challenge_required"
  | "in_progress"
  | "processing"
  | "verified"
  | "failed"
  | "expired"
  | "cancelled";

export interface ActiveVerification {
  sessionId: string;
  subjectReference: string;
  purpose: VerificationPurpose;
  status: VerificationSessionStatus;
  expiresAt: string;
  challenge: VerificationChallenge;
}

export interface VerificationResult {
  status: "verified" | "failed" | "pending_review" | "expired";
  message: string;
  reference?: string;
  completedAt?: string;
}

interface BiometricPermissions {
  canViewLogs: boolean;
  canExportLogs: boolean;
  canInitiateVerification: boolean;
}

interface ApiErrorPayload {
  detail?: string;
  message?: string;
  error?: string;
}

interface AuditLogsResponse {
  items?: BiometricAuditRow[];
  logs?: BiometricAuditRow[];
  summary?: BiometricLogSummary;
  pagination?: Partial<BiometricPagination>;
  permissions?: Partial<BiometricPermissions>;
  total?: number;
  page?: number;
  pageSize?: number;
  totalPages?: number;
}

interface VerificationStartResponse {
  session?: ActiveVerification;
  data?: ActiveVerification;
  sessionId?: string;
  subjectReference?: string;
  purpose?: VerificationPurpose;
  status?: VerificationSessionStatus;
  expiresAt?: string;
  challenge?: VerificationChallenge;
}

interface VerificationSubmitResponse {
  result?: VerificationResult;
  data?: VerificationResult;
  status?: VerificationResult["status"];
  message?: string;
  reference?: string;
  completedAt?: string;
  session?: ActiveVerification;
}

const DEFAULT_FILTERS: BiometricLogFilters = {
  search: "",
  status: "all",
  eventType: "all",
  from: "",
  to: "",
  page: 1,
};

const DEFAULT_SUMMARY: BiometricLogSummary = {
  totalEvents: 0,
  successfulVerifications: 0,
  failedVerifications: 0,
  pendingReviews: 0,
};

const DEFAULT_PAGINATION: BiometricPagination = {
  currentPage: 1,
  totalPages: 1,
  totalItems: 0,
  pageSize: 20,
};

function getErrorMessage(
  payload: ApiErrorPayload | null,
  fallback: string,
): string {
  if (typeof payload?.detail === "string") {
    return payload.detail;
  }

  if (typeof payload?.message === "string") {
    return payload.message;
  }

  if (typeof payload?.error === "string") {
    return payload.error;
  }

  return fallback;
}

async function parseErrorResponse(
  response: Response,
  fallback: string,
): Promise<Error> {
  let payload: ApiErrorPayload | null = null;

  try {
    payload = (await response.json()) as ApiErrorPayload;
  } catch {
    // The server may return an empty or non-JSON error response.
  }

  return new Error(
    getErrorMessage(
      payload,
      `${fallback} (HTTP ${response.status})`,
    ),
  );
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  headers.set("Accept", "application/json");

  let response: Response;

  try {
    response = await fetch(`${BIOMETRICS_ENDPOINT}${path}`, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }

    throw new Error(
      "Unable to reach the biometrics service. Check your connection and try again.",
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(
      response,
      "The biometrics request failed.",
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function buildAuditQuery(filters: BiometricLogFilters): string {
  const params = new URLSearchParams();

  if (filters.search.trim()) {
    params.set("search", filters.search.trim());
  }

  if (filters.status !== "all") {
    params.set("status", filters.status);
  }

  if (filters.eventType !== "all") {
    params.set("event_type", filters.eventType);
  }

  if (filters.from) {
    params.set("from", filters.from);
  }

  if (filters.to) {
    params.set("to", filters.to);
  }

  params.set("page", String(Math.max(1, filters.page)));
  params.set("page_size", String(DEFAULT_PAGINATION.pageSize));

  return params.toString();
}

function normalizeActiveVerification(
  response: VerificationStartResponse,
): ActiveVerification {
  const session = response.session ?? response.data ?? response;

  if (
    !session.sessionId ||
    !session.subjectReference ||
    !session.status ||
    !session.expiresAt ||
    !session.challenge
  ) {
    throw new Error(
      "The verification service returned an incomplete session.",
    );
  }

  return {
    sessionId: session.sessionId,
    subjectReference: session.subjectReference,
    purpose: session.purpose ?? "driver_identity_check",
    status: session.status,
    expiresAt: session.expiresAt,
    challenge: session.challenge,
  };
}

function normalizeVerificationResult(
  response: VerificationSubmitResponse,
): VerificationResult {
  const result = response.result ?? response.data ?? response;

  if (!result.status || !result.message) {
    throw new Error(
      "The verification service returned an incomplete result.",
    );
  }

  return {
    status: result.status,
    message: result.message,
    reference: result.reference,
    completedAt: result.completedAt,
  };
}

function normalizeAuditResponse(
  response: AuditLogsResponse,
): {
  logs: BiometricAuditRow[];
  summary: BiometricLogSummary;
  pagination: BiometricPagination;
} {
  const logs = response.items ?? response.logs ?? [];

  return {
    logs,
    summary: {
      totalEvents:
        response.summary?.totalEvents ?? response.total ?? 0,
      successfulVerifications:
        response.summary?.successfulVerifications ?? 0,
      failedVerifications:
        response.summary?.failedVerifications ?? 0,
      pendingReviews:
        response.summary?.pendingReviews ?? 0,
    },
    pagination: {
      currentPage:
        response.pagination?.currentPage ?? response.page ?? 1,
      totalPages:
        response.pagination?.totalPages ?? response.totalPages ?? 1,
      totalItems:
        response.pagination?.totalItems ?? response.total ?? logs.length,
      pageSize:
        response.pagination?.pageSize ??
        response.pageSize ??
        DEFAULT_PAGINATION.pageSize,
    },
  };
}

export function useBiometricsFlow() {
  const [logs, setLogs] = useState<BiometricAuditRow[]>([]);
  const [summary, setSummary] =
    useState<BiometricLogSummary>(DEFAULT_SUMMARY);
  const [pagination, setPagination] =
    useState<BiometricPagination>(DEFAULT_PAGINATION);

  const [filters, setFilters] =
    useState<BiometricLogFilters>(DEFAULT_FILTERS);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [canViewLogs, setCanViewLogs] = useState(false);
  const [canExportLogs, setCanExportLogs] = useState(false);
  const [canInitiateVerification, setCanInitiateVerification] =
    useState(false);

  const [activeVerification, setActiveVerification] =
    useState<ActiveVerification | null>(null);

  const [verificationResult, setVerificationResult] =
    useState<VerificationResult | null>(null);

  const [isStartingVerification, setIsStartingVerification] =
    useState(false);

  const [isSubmittingLiveness, setIsSubmittingLiveness] =
    useState(false);

  const [isCancellingVerification, setIsCancellingVerification] =
    useState(false);

  const [isExporting, setIsExporting] = useState(false);

  const requestControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const applyPermissions = useCallback(
    (permissions?: Partial<BiometricPermissions>) => {
      setCanViewLogs(permissions?.canViewLogs === true);
      setCanExportLogs(permissions?.canExportLogs === true);
      setCanInitiateVerification(
        permissions?.canInitiateVerification === true,
      );
    },
    [],
  );

  const refresh = useCallback(async () => {
    requestControllerRef.current?.abort();

    const controller = new AbortController();
    requestControllerRef.current = controller;

    setIsLoading(true);
    setError(null);

    try {
      const permissionsResponse = await apiRequest<{
        permissions?: Partial<BiometricPermissions>;
      }>(
        "/permissions",
        {
          method: "GET",
          signal: controller.signal,
        },
      );

      if (!mountedRef.current) {
        return;
      }

      const permissions = permissionsResponse.permissions;
      applyPermissions(permissions);

      if (permissions?.canViewLogs !== true) {
        setLogs([]);
        setSummary(DEFAULT_SUMMARY);
        setPagination(DEFAULT_PAGINATION);
        return;
      }

      const query = buildAuditQuery(filters);

      const response = await apiRequest<AuditLogsResponse>(
        `/audit-logs?${query}`,
        {
          method: "GET",
          signal: controller.signal,
        },
      );

      if (!mountedRef.current) {
        return;
      }

      const normalized = normalizeAuditResponse(response);

      setLogs(normalized.logs);
      setSummary(normalized.summary);
      setPagination(normalized.pagination);

      if (response.permissions) {
        applyPermissions(response.permissions);
      }
    } catch (requestError) {
      if (
        requestError instanceof Error &&
        requestError.name === "AbortError"
      ) {
        return;
      }

      if (mountedRef.current) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load biometric audit logs.",
        );
      }
    } finally {
      if (mountedRef.current && !controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [filters, applyPermissions]);

  useEffect(() => {
    mountedRef.current = true;

    void refresh();

    return () => {
      mountedRef.current = false;
      requestControllerRef.current?.abort();
    };
  }, [refresh]);

  const startVerification = useCallback(
    async ({
      subjectReference,
      purpose,
      consentPolicyVersion,
    }: {
      subjectReference: string;
      purpose: VerificationPurpose;
      consentPolicyVersion: string;
    }) => {
      if (!canInitiateVerification) {
        throw new Error(
          "Your account does not have permission to initiate biometric verification.",
        );
      }

      if (!subjectReference.trim()) {
        throw new Error("A valid subject reference is required.");
      }

      if (!consentPolicyVersion.trim()) {
        throw new Error("A consent policy version is required.");
      }

      setIsStartingVerification(true);
      setError(null);
      setVerificationResult(null);
      setActiveVerification(null);

      try {
        const response =
          await apiRequest<VerificationStartResponse>(
            "/verifications",
            {
              method: "POST",
              body: JSON.stringify({
                subject_reference: subjectReference.trim(),
                purpose,
                consent_policy_version: consentPolicyVersion,
              }),
            },
          );

        const session = normalizeActiveVerification(response);

        setActiveVerification(session);

        return session;
      } catch (requestError) {
        const message =
          requestError instanceof Error
            ? requestError.message
            : "Unable to start biometric verification.";

        setError(message);
        throw new Error(message);
      } finally {
        setIsStartingVerification(false);
      }
    },
    [canInitiateVerification],
  );

  const submitLivenessResult = useCallback(
    async ({
      sessionId,
      captureToken,
    }: {
      sessionId: string;
      captureToken: string;
    }) => {
      if (!sessionId.trim()) {
        throw new Error("A valid verification session is required.");
      }

      if (!captureToken.trim()) {
        throw new Error("A valid camera capture is required.");
      }

      if (!activeVerification ||
          activeVerification.sessionId !== sessionId) {
        throw new Error(
          "The verification session is no longer active.",
        );
      }

      setIsSubmittingLiveness(true);
      setError(null);
      setVerificationResult(null);

      try {
        const response =
          await apiRequest<VerificationSubmitResponse>(
            `/verifications/${encodeURIComponent(sessionId)}/liveness`,
            {
              method: "POST",
              body: JSON.stringify({
                capture_token: captureToken,
              }),
            },
          );

        if (response.session) {
          setActiveVerification(response.session);
        }

        const result = normalizeVerificationResult(response);

        setVerificationResult(result);

        if (
          result.status === "verified" ||
          result.status === "failed" ||
          result.status === "expired"
        ) {
          setActiveVerification(null);
        }

        return result;
      } catch (requestError) {
        const message =
          requestError instanceof Error
            ? requestError.message
            : "Unable to submit the verification capture.";

        setError(message);
        throw new Error(message);
      } finally {
        setIsSubmittingLiveness(false);
      }
    },
    [activeVerification],
  );

  const cancelVerification = useCallback(async () => {
    if (!activeVerification) {
      return;
    }

    const sessionId = activeVerification.sessionId;

    setIsCancellingVerification(true);
    setError(null);

    try {
      await apiRequest<void>(
        `/verifications/${encodeURIComponent(sessionId)}`,
        {
          method: "DELETE",
        },
      );

      setActiveVerification(null);
      setVerificationResult(null);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Unable to cancel the verification session.";

      setError(message);
      throw new Error(message);
    } finally {
      setIsCancellingVerification(false);
    }
  }, [activeVerification]);

  const clearVerificationResult = useCallback(() => {
    setVerificationResult(null);
  }, []);

  const exportLogs = useCallback(async () => {
    if (!canExportLogs) {
      throw new Error(
        "Your account does not have permission to export biometric audit logs.",
      );
    }

    setIsExporting(true);
    setError(null);

    try {
      const query = buildAuditQuery({
        ...filters,
        page: 1,
      });

      const headers = new Headers();
      headers.set("Accept", "text/csv");

      const response = await fetch(
        `${BIOMETRICS_ENDPOINT}/audit-logs/export?${query}`,
        {
          method: "GET",
          credentials: "include",
          headers,
        },
      );

      if (!response.ok) {
        throw await parseErrorResponse(
          response,
          "Unable to export biometric audit logs.",
        );
      }

      const blob = await response.blob();

      if (blob.size === 0) {
        throw new Error("The audit export returned an empty file.");
      }

      const contentDisposition =
        response.headers.get("Content-Disposition");

      const filenameMatch = contentDisposition?.match(
        /filename="?([^";]+)"?/i,
      );

      const filename =
        filenameMatch?.[1] ??
        `biometric-audit-${new Date()
          .toISOString()
          .slice(0, 10)}.csv`;

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");

      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.style.display = "none";

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      URL.revokeObjectURL(objectUrl);
    } catch (requestError) {
      const message =
        requestError instanceof Error
          ? requestError.message
          : "Unable to export biometric audit logs.";

      setError(message);
      throw new Error(message);
    } finally {
      setIsExporting(false);
    }
  }, [canExportLogs, filters]);

  const updateFilters = useCallback(
    (updates: Partial<BiometricLogFilters>) => {
      setFilters((current) => ({
        ...current,
        ...updates,
        page:
          updates.page ??
          (Object.keys(updates).some((key) => key !== "page")
            ? 1
            : current.page),
      }));
    },
    [],
  );

  return {
    logs,
    summary,
    filters,
    pagination,
    isLoading,
    error,

    canViewLogs,
    canExportLogs,
    canInitiateVerification,

    activeVerification,
    verificationResult,

    isStartingVerification,
    isSubmittingLiveness,
    isCancellingVerification,
    isExporting,

    setFilters: updateFilters,
    refresh,
    exportLogs,

    startVerification,
    submitLivenessResult,
    cancelVerification,
    clearVerificationResult,
  };
}
