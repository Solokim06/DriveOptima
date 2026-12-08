import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  AppNotification,
} from "../components/shell/NotificationsBellButton";

export type NotificationFilter =
  | "all"
  | "unread"
  | "read";

export interface NotificationPage {
  items: AppNotification[];
  total: number;
  unreadCount: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
}

export interface NotificationQueryOptions {
  page?: number;
  pageSize?: number;
  filter?: NotificationFilter;
  enabled?: boolean;
  refetchInterval?: number | false;
}

interface NotificationApiResponse {
  items: AppNotification[];
  total: number;
  unreadCount: number;
  page: number;
  pageSize: number;
  hasNextPage?: boolean;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "");

export const NOTIFICATIONS_QUERY_KEY = [
  "notifications",
] as const;

export class NotificationApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "NotificationApiError";
  }
}

async function notificationRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (
    options.body &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    },
  );

  if (!response.ok) {
    let message = `Notification request failed (${response.status}).`;

    try {
      const payload = await response.json();

      message =
        payload.detail ||
        payload.message ||
        message;
    } catch {
      // Retain the generic HTTP error.
    }

    throw new NotificationApiError(
      message,
      response.status,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

async function fetchNotifications(
  page: number,
  pageSize: number,
  filter: NotificationFilter,
): Promise<NotificationPage> {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(pageSize),
    filter,
  });

  const response =
    await notificationRequest<NotificationApiResponse>(
      `/notifications?${params.toString()}`,
    );

  return {
    ...response,
    hasNextPage:
      response.hasNextPage ??
      page * pageSize < response.total,
  };
}

async function markNotificationRead(
  notificationId: string,
): Promise<void> {
  await notificationRequest<void>(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    {
      method: "PATCH",
    },
  );
}

async function markAllNotificationsRead(): Promise<void> {
  await notificationRequest<void>(
    "/notifications/read-all",
    {
      method: "POST",
    },
  );
}

async function deleteNotification(
  notificationId: string,
): Promise<void> {
  await notificationRequest<void>(
    `/notifications/${encodeURIComponent(notificationId)}`,
    {
      method: "DELETE",
    },
  );
}

export function useNotifications(
  options: NotificationQueryOptions = {},
) {
  const queryClient = useQueryClient();

  const {
    page = 1,
    pageSize = 20,
    filter = "all",
    enabled = true,
    refetchInterval = 60_000,
  } = options;

  const query = useQuery({
    queryKey: [
      ...NOTIFICATIONS_QUERY_KEY,
      { page, pageSize, filter },
    ],
    queryFn: () =>
      fetchNotifications(
        page,
        pageSize,
        filter,
      ),
    enabled,
    staleTime: 15_000,
    refetchInterval,
    refetchOnWindowFocus: true,
    retry: (failureCount, error) => {
      if (
        error instanceof NotificationApiError &&
        [401, 403, 404].includes(error.status)
      ) {
        return false;
      }

      return failureCount < 2;
    },
  });

  const invalidateNotifications = () =>
    queryClient.invalidateQueries({
      queryKey: NOTIFICATIONS_QUERY_KEY,
    });

  const markReadMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: invalidateNotifications,
  });

  const markAllReadMutation = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: invalidateNotifications,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteNotification,
    onSuccess: invalidateNotifications,
  });

  const notifications = query.data?.items ?? [];

  return {
    notifications,

    total: query.data?.total ?? 0,

    unreadCount:
      query.data?.unreadCount ?? 0,

    page: query.data?.page ?? page,

    pageSize:
      query.data?.pageSize ?? pageSize,

    hasNextPage:
      query.data?.hasNextPage ?? false,

    isLoading: query.isPending,

    isFetching: query.isFetching,

    isError: query.isError,

    error: query.error,

    markAsRead: markReadMutation.mutateAsync,

    markAllAsRead:
      markAllReadMutation.mutateAsync,

    deleteNotification:
      deleteMutation.mutateAsync,

    isMarkingAsRead:
      markReadMutation.isPending,

    isMarkingAllAsRead:
      markAllReadMutation.isPending,

    isDeleting:
      deleteMutation.isPending,

    refresh: query.refetch,

    invalidate: invalidateNotifications,
  };
}

export default useNotifications;
