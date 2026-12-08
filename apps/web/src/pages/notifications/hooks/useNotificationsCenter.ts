import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type NotificationCategory =
  | "fleet"
  | "vehicle"
  | "driver"
  | "safety"
  | "maintenance"
  | "compliance"
  | "dispatch"
  | "logistics"
  | "shipment"
  | "route"
  | "telematics"
  | "finance"
  | "system"
  | "security"
  | "integration"
  | "subscription"
  | "other";

export type NotificationSeverity =
  | "critical"
  | "high"
  | "medium"
  | "low"
  | "info";

export type NotificationStatus =
  | "unread"
  | "read"
  | "acknowledged"
  | "resolved"
  | "archived"
  | "dismissed";

export type NotificationBulkAction =
  | "read"
  | "acknowledge"
  | "archive"
  | "dismiss";

export interface NotificationAction {
  label: string;
  url?: string;
  type?: string;
  requiresConfirmation?: boolean;
}

export interface NotificationResource {
  type: string;
  id: string;
  label?: string;
  url?: string;
}

export interface NotificationRecord {
  id: string;
  tenantId?: string;
  tenantName?: string;

  title: string;
  message: string;
  description?: string | null;

  category: NotificationCategory;
  severity: NotificationSeverity;
  status: NotificationStatus;

  priority?: boolean;
  requiresAcknowledgement?: boolean;
  resolvable?: boolean;

  source?: string | null;
  sourceId?: string | null;

  createdAt: string;
  updatedAt?: string | null;
  readAt?: string | null;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
  archivedAt?: string | null;
  dismissedAt?: string | null;
  expiresAt?: string | null;

  resource?: NotificationResource | null;
  action?: NotificationAction | null;

  correlationId?: string | null;
  eventReference?: string | null;
  assignedTo?: string | null;

  metadata?: Record<string, unknown>;
}

export interface NotificationFilters {
  search: string;
  categories: NotificationCategory[];
  severities: NotificationSeverity[];
  statuses: NotificationStatus[];
  sources: string[];
  dateFrom: string | null;
  dateTo: string | null;
  priorityOnly: boolean;
}

export interface NotificationStats {
  total: number;
  unread: number;
  critical: number;
  acknowledged: number;
  archived: number;
  resolved: number;
  dismissed: number;
  high: number;
  updatedAt?: string | null;
}

export interface NotificationPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface NotificationsApiResponse {
  data?: NotificationRecord[];
  notifications?: NotificationRecord[];
  items?: NotificationRecord[];
  stats?: Partial<NotificationStats>;
  pagination?: Partial<NotificationPagination>;
  total?: number;
  message?: string;
}

export interface UseNotificationsCenterOptions {
  pageSize?: number;
  enabled?: boolean;
  enableRealtime?: boolean;
  enablePollingFallback?: boolean;
  pollingIntervalMs?: number;
  reconnectIntervalMs?: number;
  initialFilters?: Partial<NotificationFilters>;
}

export interface UseNotificationsCenterResult {
  notifications: NotificationRecord[];
  stats: NotificationStats;
  filters: NotificationFilters;

  pagination: NotificationPagination;
  page: number;
  hasMore: boolean;

  isLoading: boolean;
  isRefreshing: boolean;
  isConnected: boolean;
  error: string | null;

  setFilters: (filters: Partial<NotificationFilters>) => void;
  setPage: (page: number) => void;

  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;

  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  acknowledge: (id: string) => Promise<void>;
  resolve: (id: string) => Promise<void>;
  archive: (id: string) => Promise<void>;
  dismiss: (id: string) => Promise<void>;

  bulkUpdate: (
    ids: string[],
    action: NotificationBulkAction,
  ) => Promise<void>;

  clearError: () => void;
}

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const DEFAULT_PAGE_SIZE = 20;
const DEFAULT_POLLING_INTERVAL = 30_000;
const DEFAULT_RECONNECT_INTERVAL = 5_000;

const EMPTY_STATS: NotificationStats = {
  total: 0,
  unread: 0,
  critical: 0,
  acknowledged: 0,
  archived: 0,
  resolved: 0,
  dismissed: 0,
  high: 0,
};

const EMPTY_FILTERS: NotificationFilters = {
  search: "",
  categories: [],
  severities: [],
  statuses: [],
  sources: [],
  dateFrom: null,
  dateTo: null,
  priorityOnly: false,
};

const VALID_CATEGORIES = new Set<NotificationCategory>([
  "fleet",
  "vehicle",
  "driver",
  "safety",
  "maintenance",
  "compliance",
  "dispatch",
  "logistics",
  "shipment",
  "route",
  "telematics",
  "finance",
  "system",
  "security",
  "integration",
  "subscription",
  "other",
]);

const VALID_SEVERITIES = new Set<NotificationSeverity>([
  "critical",
  "high",
  "medium",
  "low",
  "info",
]);

const VALID_STATUSES = new Set<NotificationStatus>([
  "unread",
  "read",
  "acknowledged",
  "resolved",
  "archived",
  "dismissed",
]);

function getApiBaseUrl(): string {
  const configured = import.meta.env["VITE_API_BASE_URL"]?.trim();

  if (!configured) {
    return "/api/v1";
  }

  return configured.replace(/\/+$/, "");
}

function getNotificationsApiUrl(): string {
  const configured = import.meta.env["VITE_NOTIFICATIONS_API_BASE_URL"]?.trim();

  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  return `${getApiBaseUrl()}/notifications`;
}

function getWebSocketUrl(): string | null {
  const configured = import.meta.env["VITE_NOTIFICATIONS_WS_URL"]?.trim();

  if (configured) {
    return configured;
  }

  const apiBase = getApiBaseUrl();

  if (/^https?:\/\//i.test(apiBase)) {
    const url = new URL(apiBase);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.pathname = `${url.pathname.replace(/\/+$/, "")}/notifications/ws`;
    url.search = "";
    url.hash = "";
    return url.toString();
  }

  if (typeof window === "undefined") {
    return null;
  }

  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";

  return `${protocol}//${window.location.host}${apiBase}/notifications/ws`;
}

/* -------------------------------------------------------------------------- */
/* Response helpers                                                           */
/* -------------------------------------------------------------------------- */

class NotificationApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "NotificationApiError";
    this.status = status;
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";

  let payload: unknown = null;

  if (contentType.includes("application/json")) {
    payload = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => "");
    payload = text ? { message: text } : null;
  }

  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "message" in payload &&
      typeof payload.message === "string"
        ? payload.message
        : `Notification request failed (${response.status}).`;

    throw new NotificationApiError(message, response.status);
  }

  return payload as T;
}

async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${getNotificationsApiUrl()}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });

  return parseResponse<T>(response);
}

function isNotificationRecord(value: unknown): value is NotificationRecord {
  if (!value || typeof value !== "object") {
    return false;
  }

  const record = value as Partial<NotificationRecord>;

  return (
    typeof record.id === "string" &&
    typeof record.title === "string" &&
    typeof record.message === "string" &&
    typeof record.createdAt === "string" &&
    typeof record.category === "string" &&
    VALID_CATEGORIES.has(record.category as NotificationCategory) &&
    typeof record.severity === "string" &&
    VALID_SEVERITIES.has(record.severity as NotificationSeverity) &&
    typeof record.status === "string" &&
    VALID_STATUSES.has(record.status as NotificationStatus)
  );
}

function extractRecords(
  response: NotificationsApiResponse,
): NotificationRecord[] {
  const records =
    response.data ?? response.notifications ?? response.items ?? [];

  if (!Array.isArray(records)) {
    return [];
  }

  return records.filter(isNotificationRecord);
}

function mergeNotifications(
  existing: NotificationRecord[],
  incoming: NotificationRecord[],
): NotificationRecord[] {
  const byId = new Map<string, NotificationRecord>();

  for (const notification of existing) {
    byId.set(notification.id, notification);
  }

  for (const notification of incoming) {
    byId.set(notification.id, notification);
  }

  return Array.from(byId.values()).sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime(),
  );
}

function calculateStats(
  notifications: NotificationRecord[],
  serverStats?: Partial<NotificationStats>,
): NotificationStats {
  const calculated: NotificationStats = {
    total: notifications.length,
    unread: notifications.filter((item) => item.status === "unread").length,
    critical: notifications.filter(
      (item) =>
        item.severity === "critical" &&
        item.status !== "archived" &&
        item.status !== "dismissed",
    ).length,
    acknowledged: notifications.filter(
      (item) => item.status === "acknowledged",
    ).length,
    archived: notifications.filter(
      (item) => item.status === "archived",
    ).length,
    resolved: notifications.filter(
      (item) => item.status === "resolved",
    ).length,
    dismissed: notifications.filter(
      (item) => item.status === "dismissed",
    ).length,
    high: notifications.filter(
      (item) =>
        item.severity === "high" &&
        item.status !== "archived" &&
        item.status !== "dismissed",
    ).length,
  };

  if (!serverStats) {
    return calculated;
  }

  return {
    ...calculated,
    ...serverStats,
  };
}

function serializeFilters(filters: NotificationFilters): string {
  const params = new URLSearchParams();

  if (filters.search.trim()) {
    params.set("search", filters.search.trim());
  }

  if (filters.categories.length) {
    params.set("categories", filters.categories.join(","));
  }

  if (filters.severities.length) {
    params.set("severities", filters.severities.join(","));
  }

  if (filters.statuses.length) {
    params.set("statuses", filters.statuses.join(","));
  }

  if (filters.sources.length) {
    params.set("sources", filters.sources.join(","));
  }

  if (filters.dateFrom) {
    params.set("date_from", filters.dateFrom);
  }

  if (filters.dateTo) {
    params.set("date_to", filters.dateTo);
  }

  if (filters.priorityOnly) {
    params.set("priority_only", "true");
  }

  return params.toString();
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected notification service error occurred.";
}

function applyStatus(
  notification: NotificationRecord,
  status: NotificationStatus,
): NotificationRecord {
  const now = new Date().toISOString();

  return {
    ...notification,
    status,
    updatedAt: now,
    ...(status === "read" ? { readAt: now } : {}),
    ...(status === "acknowledged"
      ? { acknowledgedAt: now, readAt: notification.readAt ?? now }
      : {}),
    ...(status === "resolved" ? { resolvedAt: now } : {}),
    ...(status === "archived" ? { archivedAt: now } : {}),
    ...(status === "dismissed" ? { dismissedAt: now } : {}),
  };
}

/* -------------------------------------------------------------------------- */
/* Hook                                                                       */
/* -------------------------------------------------------------------------- */

export function useNotificationsCenter(
  options: UseNotificationsCenterOptions = {},
): UseNotificationsCenterResult {
  const {
    pageSize = DEFAULT_PAGE_SIZE,
    enabled = true,
    enableRealtime = true,
    enablePollingFallback = true,
    pollingIntervalMs = DEFAULT_POLLING_INTERVAL,
    reconnectIntervalMs = DEFAULT_RECONNECT_INTERVAL,
    initialFilters,
  } = options;

  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [stats, setStats] = useState<NotificationStats>(EMPTY_STATS);
  const [filters, setFiltersState] = useState<NotificationFilters>({
    ...EMPTY_FILTERS,
    ...initialFilters,
  });

  const [page, setPageState] = useState(0);
  const [pagination, setPagination] = useState<NotificationPagination>({
    page: 0,
    pageSize,
    total: 0,
    totalPages: 0,
    hasMore: false,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mountedRef = useRef(false);
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const requestControllerRef = useRef<AbortController | null>(null);
  const requestSequenceRef = useRef(0);
  const pageRef = useRef(page);
  const filtersRef = useRef(filters);
  const notificationsRef = useRef(notifications);
  const hasLoadedRef = useRef(false);
  const appendNextPageRef = useRef(false);
  const refreshRef = useRef<() => Promise<void>>(async () => undefined);

  pageRef.current = page;
  filtersRef.current = filters;
  notificationsRef.current = notifications;

  /* ------------------------------------------------------------------------ */
  /* Filter and page controls                                                 */
  /* ------------------------------------------------------------------------ */

  const setFilters = useCallback(
    (nextFilters: Partial<NotificationFilters>) => {
      setFiltersState((current) => ({
        ...current,
        ...nextFilters,
      }));

      setPageState(0);
      appendNextPageRef.current = false;
    },
    [],
  );

  const setPage = useCallback((nextPage: number) => {
    const safePage = Math.max(0, Math.floor(nextPage));

    appendNextPageRef.current = false;
    setPageState(safePage);
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Data loading                                                             */
  /* ------------------------------------------------------------------------ */

  const fetchPage = useCallback(
    async (requestedPage: number, append: boolean) => {
      if (!enabled) return;

      requestControllerRef.current?.abort();

      const controller = new AbortController();
      requestControllerRef.current = controller;

      const requestSequence = ++requestSequenceRef.current;

      if (!hasLoadedRef.current) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      setError(null);

      try {
        const query = new URLSearchParams({
          page: String(requestedPage),
          page_size: String(pageSize),
        });

        const filterQuery = serializeFilters(filtersRef.current);

        if (filterQuery) {
          new URLSearchParams(filterQuery).forEach((value, key) => {
            query.set(key, value);
          });
        }

        const response = await fetch(
          `${getNotificationsApiUrl()}?${query.toString()}`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
            signal: controller.signal,
          },
        );

        const payload =
          await parseResponse<NotificationsApiResponse>(response);

        if (
          !mountedRef.current ||
          requestSequence !== requestSequenceRef.current
        ) {
          return;
        }

        const incoming = extractRecords(payload);

        setNotifications((current) =>
          append
            ? mergeNotifications(current, incoming)
            : incoming,
        );

        setStats((current) =>
          calculateStats(
            incoming,
            payload.stats ?? (append ? current : undefined),
          ),
        );

        const total =
          payload.pagination?.total ??
          payload.total ??
          payload.pagination?.totalPages ??
          incoming.length;

        const totalPages =
          payload.pagination?.totalPages ??
          Math.ceil(total / pageSize);

        const nextHasMore =
          payload.pagination?.hasMore ??
          requestedPage + 1 < totalPages;

        setPagination({
          page: requestedPage,
          pageSize: payload.pagination?.pageSize ?? pageSize,
          total,
          totalPages,
          hasMore: nextHasMore,
        });

        hasLoadedRef.current = true;
      } catch (cause) {
        if (
          cause instanceof Error &&
          cause.name === "AbortError"
        ) {
          return;
        }

        if (
          mountedRef.current &&
          requestSequence === requestSequenceRef.current
        ) {
          setError(getErrorMessage(cause));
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
    },
    [enabled, pageSize],
  );

  const refresh = useCallback(async () => {
    if (!enabled) return;

    appendNextPageRef.current = false;
    setPageState(0);

    await fetchPage(0, false);
  }, [enabled, fetchPage]);

  const loadMore = useCallback(async () => {
    if (!enabled || !pagination.hasMore || isRefreshing) {
      return;
    }

    const nextPage = pageRef.current + 1;

    appendNextPageRef.current = true;
    setPageState(nextPage);

    await fetchPage(nextPage, true);
  }, [enabled, fetchPage, pagination.hasMore, isRefreshing]);

  refreshRef.current = refresh;

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      requestControllerRef.current?.abort();

      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }

      socketRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }

    const shouldAppend = appendNextPageRef.current;
    appendNextPageRef.current = false;

    void fetchPage(page, shouldAppend);
  }, [enabled, page, filters, fetchPage]);

  /* ------------------------------------------------------------------------ */
  /* Optimistic notification lifecycle                                       */
  /* ------------------------------------------------------------------------ */

  const updateNotification = useCallback(
    async (
      id: string,
      nextStatus: NotificationStatus,
      endpoint: string,
    ) => {
      if (!enabled) return;

      const previous = notificationsRef.current.find(
        (notification) => notification.id === id,
      );

      if (!previous) return;

      setError(null);

      setNotifications((current) =>
        current.map((notification) =>
          notification.id === id
            ? applyStatus(notification, nextStatus)
            : notification,
        ),
      );

      try {
        await apiRequest(endpoint, {
          method: "PATCH",
          body: JSON.stringify({
            status: nextStatus,
          }),
        });
      } catch (cause) {
        setNotifications((current) =>
          current.map((notification) =>
            notification.id === id ? previous : notification,
          ),
        );

        setError(getErrorMessage(cause));
        throw cause;
      }
    },
    [enabled],
  );

  const markAsRead = useCallback(
    async (id: string) => {
      await updateNotification(
        id,
        "read",
        `/${encodeURIComponent(id)}/read`,
      );
    },
    [updateNotification],
  );

  const acknowledge = useCallback(
    async (id: string) => {
      await updateNotification(
        id,
        "acknowledged",
        `/${encodeURIComponent(id)}/acknowledge`,
      );
    },
    [updateNotification],
  );

  const resolve = useCallback(
    async (id: string) => {
      await updateNotification(
        id,
        "resolved",
        `/${encodeURIComponent(id)}/resolve`,
      );
    },
    [updateNotification],
  );

  const archive = useCallback(
    async (id: string) => {
      await updateNotification(
        id,
        "archived",
        `/${encodeURIComponent(id)}/archive`,
      );
    },
    [updateNotification],
  );

  const dismiss = useCallback(
    async (id: string) => {
      await updateNotification(
        id,
        "dismissed",
        `/${encodeURIComponent(id)}/dismiss`,
      );
    },
    [updateNotification],
  );

  const markAllAsRead = useCallback(async () => {
    if (!enabled || stats.unread === 0) return;

    const previous = notificationsRef.current;

    setNotifications((current) =>
      current.map((notification) =>
        notification.status === "unread"
          ? applyStatus(notification, "read")
          : notification,
      ),
    );

    try {
      await apiRequest("/read-all", {
        method: "POST",
      });
    } catch (cause) {
      setNotifications(previous);
      setError(getErrorMessage(cause));
      throw cause;
    }
  }, [enabled, stats.unread]);

  /* ------------------------------------------------------------------------ */
  /* Bulk operations                                                          */
  /* ------------------------------------------------------------------------ */

  const bulkUpdate = useCallback(
    async (ids: string[], action: NotificationBulkAction) => {
      if (!enabled || ids.length === 0) return;

      const uniqueIds = Array.from(new Set(ids));
      const previous = notificationsRef.current;

      const statusMap: Record<
        NotificationBulkAction,
        NotificationStatus
      > = {
        read: "read",
        acknowledge: "acknowledged",
        archive: "archived",
        dismiss: "dismissed",
      };

      const nextStatus = statusMap[action];

      setNotifications((current) =>
        current.map((notification) =>
          uniqueIds.includes(notification.id)
            ? applyStatus(notification, nextStatus)
            : notification,
        ),
      );

      setError(null);

      try {
        await apiRequest("/bulk", {
          method: "POST",
          body: JSON.stringify({
            ids: uniqueIds,
            action,
          }),
        });
      } catch (cause) {
        setNotifications(previous);
        setError(getErrorMessage(cause));
        throw cause;
      }
    },
    [enabled],
  );

  /* ------------------------------------------------------------------------ */
  /* Real-time WebSocket connection                                           */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!enabled || !enableRealtime) {
      setIsConnected(false);
      return;
    }

    const url = getWebSocketUrl();

    if (!url || typeof WebSocket === "undefined") {
      setIsConnected(false);
      return;
    }

    let disposed = false;

    const connect = () => {
      if (disposed || document.visibilityState === "hidden") {
        return;
      }

      let socket: WebSocket;

      try {
        socket = new WebSocket(url);
      } catch {
        setIsConnected(false);
        scheduleReconnect();
        return;
      }

      socketRef.current = socket;

      socket.onopen = () => {
        if (disposed) {
          socket.close();
          return;
        }

        reconnectAttemptsRef.current = 0;
        setIsConnected(true);
      };

      socket.onmessage = (event) => {
        if (disposed) return;

        try {
          const payload = JSON.parse(
            String(event.data),
          ) as {
            type?: string;
            event?: string;
            data?: unknown;
            notification?: unknown;
            id?: string;
          };

          const eventType = payload.type ?? payload.event ?? "";
          const rawNotification =
            payload.notification ?? payload.data ?? payload;

          if (
            eventType === "notification.deleted" ||
            eventType === "notification.dismissed"
          ) {
            const deletedId =
              payload.id ??
              (rawNotification &&
              typeof rawNotification === "object" &&
              "id" in rawNotification &&
              typeof rawNotification.id === "string"
                ? rawNotification.id
                : null);

            if (deletedId) {
              setNotifications((current) =>
                current.filter((item) => item.id !== deletedId),
              );
            }

            return;
          }

          if (isNotificationRecord(rawNotification)) {
            setNotifications((current) =>
              mergeNotifications(current, [rawNotification]),
            );

            setStats((current) => ({
              ...current,
              updatedAt: new Date().toISOString(),
            }));

            return;
          }

          if (
            eventType === "notifications.updated" ||
            eventType === "notifications.refresh"
          ) {
            void refreshRef.current();
          }
        } catch {
          // Ignore malformed or unsupported real-time messages.
        }
      };

      socket.onerror = () => {
        setIsConnected(false);
      };

      socket.onclose = () => {
        if (socketRef.current === socket) {
          socketRef.current = null;
        }

        setIsConnected(false);

        if (!disposed) {
          scheduleReconnect();
        }
      };
    };

    function scheduleReconnect() {
      if (disposed || reconnectTimerRef.current) {
        return;
      }

      const attempt = reconnectAttemptsRef.current++;
      const delay = Math.min(
        reconnectIntervalMs * Math.pow(2, Math.min(attempt, 5)),
        60_000,
      );

      reconnectTimerRef.current = setTimeout(() => {
        reconnectTimerRef.current = null;
        connect();
      }, delay);
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        if (
          !socketRef.current ||
          socketRef.current.readyState === WebSocket.CLOSED
        ) {
          if (reconnectTimerRef.current) {
            clearTimeout(reconnectTimerRef.current);
            reconnectTimerRef.current = null;
          }

          connect();
        }

        void refreshRef.current();
      }
    };

    connect();

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange,
    );

    return () => {
      disposed = true;

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );

      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }

      socketRef.current?.close();
      socketRef.current = null;
      setIsConnected(false);
    };
  }, [enabled, enableRealtime, reconnectIntervalMs]);

  /* ------------------------------------------------------------------------ */
  /* Polling fallback                                                         */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (
      !enabled ||
      !enablePollingFallback ||
      pollingIntervalMs <= 0
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshRef.current();
      }
    }, pollingIntervalMs);

    return () => window.clearInterval(interval);
  }, [enabled, enablePollingFallback, pollingIntervalMs]);

  /* ------------------------------------------------------------------------ */
  /* Derived values                                                           */
  /* ------------------------------------------------------------------------ */

  const derivedStats = useMemo(
    () => calculateStats(notifications, stats),
    [notifications, stats],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    notifications,
    stats: derivedStats,
    filters,

    pagination,
    page,
    hasMore: pagination.hasMore,

    isLoading,
    isRefreshing,
    isConnected,
    error,

    setFilters,
    setPage,

    refresh,
    loadMore,

    markAsRead,
    markAllAsRead,
    acknowledge,
    resolve,
    archive,
    dismiss,

    bulkUpdate,

    clearError,
  };
}

export default useNotificationsCenter;
