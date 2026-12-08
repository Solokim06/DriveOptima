import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Archive,
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  ExternalLink,
  Inbox,
  Loader2,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";

import {
  useNotificationsCenter,
  type NotificationRecord,
  type NotificationSeverity,
} from "../hooks/useNotificationsCenter";

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  onViewAll?: () => void;
  onNotificationSelect?: (notification: NotificationRecord) => void;
  onUnreadCountChange?: (count: number) => void;
  maxItems?: number;
  className?: string;
}

const SEVERITY_STYLES: Record<
  NotificationSeverity,
  {
    label: string;
    icon: typeof Bell;
    iconColor: string;
    dot: string;
    background: string;
  }
> = {
  critical: {
    label: "Critical",
    icon: ShieldAlert,
    iconColor: "text-red-600 dark:text-red-400",
    dot: "bg-red-600",
    background: "bg-red-50 dark:bg-red-500/10",
  },
  high: {
    label: "High",
    icon: AlertTriangle,
    iconColor: "text-orange-600 dark:text-orange-400",
    dot: "bg-orange-500",
    background: "bg-orange-50 dark:bg-orange-500/10",
  },
  medium: {
    label: "Medium",
    icon: AlertCircle,
    iconColor: "text-amber-600 dark:text-amber-400",
    dot: "bg-amber-500",
    background: "bg-amber-50 dark:bg-amber-500/10",
  },
  low: {
    label: "Low",
    icon: Bell,
    iconColor: "text-blue-600 dark:text-blue-400",
    dot: "bg-blue-500",
    background: "bg-blue-50 dark:bg-blue-500/10",
  },
  info: {
    label: "Information",
    icon: Activity,
    iconColor: "text-slate-500 dark:text-slate-400",
    dot: "bg-slate-400",
    background: "bg-slate-100 dark:bg-slate-800",
  },
};

function formatRelativeTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  const elapsed = Math.max(0, Date.now() - date.getTime());
  const minutes = Math.floor(elapsed / 60_000);
  const hours = Math.floor(elapsed / 3_600_000);
  const days = Math.floor(elapsed / 86_400_000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function formatCount(count: number): string {
  if (count > 99) return "99+";
  return String(count);
}

function DrawerNotification({
  notification,
  onSelect,
  onMarkRead,
  onAcknowledge,
}: {
  notification: NotificationRecord;
  onSelect: () => void;
  onMarkRead: () => void;
  onAcknowledge: () => void;
}) {
  const severity = SEVERITY_STYLES[notification.severity];
  const SeverityIcon = severity.icon;

  return (
    <article
      className={`relative border-b border-slate-100 px-4 py-4 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50 ${
        notification.status === "unread"
          ? "bg-blue-50/40 dark:bg-blue-500/[0.035]"
          : ""
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-start gap-3 text-left"
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${severity.background}`}
        >
          <SeverityIcon size={18} className={severity.iconColor} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-900 dark:text-white">
              {notification.title}
            </span>

            {notification.status === "unread" && (
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-blue-600"
                aria-label="Unread"
              />
            )}
          </span>

          <span className="mt-1 line-clamp-2 block text-xs leading-5 text-slate-500 dark:text-slate-400">
            {notification.message}
          </span>

          <span className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
            <span
              className={`h-1.5 w-1.5 rounded-full ${severity.dot}`}
            />
            {severity.label}
            <span>·</span>
            <time dateTime={notification.createdAt}>
              {formatRelativeTime(notification.createdAt)}
            </time>

            {notification.source && (
              <>
                <span>·</span>
                <span className="max-w-24 truncate">
                  {notification.source}
                </span>
              </>
            )}
          </span>
        </span>

        <ChevronRight
          size={15}
          className="mt-1 shrink-0 text-slate-400"
        />
      </button>

      <div className="ml-12 mt-2 flex flex-wrap items-center gap-2">
        {notification.status === "unread" && (
          <button
            type="button"
            onClick={onMarkRead}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-200 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            <Check size={12} />
            Mark read
          </button>
        )}

        {notification.requiresAcknowledgement &&
          notification.status !== "acknowledged" &&
          notification.status !== "resolved" &&
          notification.status !== "archived" &&
          notification.status !== "dismissed" && (
            <button
              type="button"
              onClick={onAcknowledge}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-blue-600 transition hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
            >
              <CheckCheck size={12} />
              Acknowledge
            </button>
          )}
      </div>
    </article>
  );
}

function DrawerEmptyState() {
  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center px-6 text-center">
      <div className="rounded-2xl bg-slate-100 p-4 dark:bg-slate-800">
        <Inbox size={30} className="text-slate-400" />
      </div>

      <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">
        You're all caught up
      </h3>

      <p className="mt-2 max-w-xs text-xs leading-5 text-slate-500 dark:text-slate-400">
        No recent notifications need your attention. New operational events
        will appear here when received.
      </p>
    </div>
  );
}

export default function NotificationsDrawer({
  open,
  onClose,
  onViewAll,
  onNotificationSelect,
  onUnreadCountChange,
  maxItems = 8,
  className = "",
}: NotificationsDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const {
    notifications,
    stats,
    isLoading,
    isRefreshing,
    error,
    isConnected,
    refresh,
    markAsRead,
    markAllAsRead,
    acknowledge,
    clearError,
  } = useNotificationsCenter({
    pageSize: maxItems,
    enableRealtime: true,
    enablePollingFallback: true,
  });

  const [actionError, setActionError] = useState<string | null>(null);

  const recentNotifications = useMemo(
    () =>
      notifications
        .filter(
          (notification) =>
            notification.status !== "archived" &&
            notification.status !== "dismissed",
        )
        .slice(0, maxItems),
    [notifications, maxItems],
  );

  useEffect(() => {
    onUnreadCountChange?.(stats.unread);
  }, [stats.unread, onUnreadCountChange]);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const frame = requestAnimationFrame(() => {
      const closeButton =
        drawerRef.current?.querySelector<HTMLButtonElement>(
          "[data-drawer-close]",
        );

      closeButton?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !drawerRef.current) return;

      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);

      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [open]);

  const handleSelect = async (notification: NotificationRecord) => {
    setActionError(null);

    try {
      if (notification.status === "unread") {
        await markAsRead(notification.id);
      }

      onNotificationSelect?.(notification);

      if (!onNotificationSelect && notification.action?.url) {
        window.location.assign(notification.action.url);
      }

      onClose();
    } catch (cause) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : "Unable to open this notification.",
      );
    }
  };

  const handleMarkRead = async (id: string) => {
    setActionError(null);

    try {
      await markAsRead(id);
    } catch (cause) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : "Unable to update notification.",
      );
    }
  };

  const handleAcknowledge = async (id: string) => {
    setActionError(null);

    try {
      await acknowledge(id);
    } catch (cause) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : "Unable to acknowledge notification.",
      );
    }
  };

  const handleMarkAllRead = async () => {
    setActionError(null);

    try {
      await markAllAsRead();
    } catch (cause) {
      setActionError(
        cause instanceof Error
          ? cause.message
          : "Unable to mark notifications as read.",
      );
    }
  };

  const handleViewAll = () => {
    onClose();

    if (onViewAll) {
      onViewAll();
      return;
    }

    window.location.assign("/notifications");
  };

  if (!open) return null;

  const hasUnread = stats.unread > 0;

  return (
    <div
      className={`fixed inset-0 z-[100] ${className}`}
      aria-label="Notifications drawer"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close notifications drawer"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-slate-950/45 backdrop-blur-[2px]"
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notifications-drawer-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-5 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-blue-100 p-2 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                <Bell size={19} />
              </span>

              <h2
                id="notifications-drawer-title"
                className="text-lg font-bold text-slate-950 dark:text-white"
              >
                Notifications
              </h2>

              {stats.unread > 0 && (
                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                  {formatCount(stats.unread)}
                </span>
              )}
            </div>

            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Your latest operational updates
            </p>

            <div className="mt-2 flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isConnected ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <span className="text-[10px] font-medium text-slate-400">
                {isConnected
                  ? "Live updates connected"
                  : "Live connection unavailable"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={isRefreshing}
              aria-label="Refresh notifications"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <RefreshCw
                size={16}
                className={isRefreshing ? "animate-spin" : ""}
              />
            </button>

            <button
              type="button"
              data-drawer-close
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X size={19} />
            </button>
          </div>
        </header>

        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Recent activity
            </span>
            <span className="text-[10px] text-slate-400">
              {recentNotifications.length} shown
            </span>
          </div>

          <button
            type="button"
            onClick={() => void handleMarkAllRead()}
            disabled={!hasUnread}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:text-blue-400"
          >
            <CheckCheck size={14} />
            Mark all read
          </button>
        </div>

        {(error || actionError) && (
          <div
            role="alert"
            className="mx-4 mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/30"
          >
            <AlertCircle
              size={15}
              className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs leading-5 text-red-700 dark:text-red-300">
                {actionError ?? error}
              </p>
              {error && (
                <button
                  type="button"
                  onClick={() => {
                    clearError();
                    void refresh();
                  }}
                  className="mt-1 text-xs font-semibold text-red-700 underline dark:text-red-300"
                >
                  Retry synchronization
                </button>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss error"
              onClick={() => setActionError(null)}
              className="text-red-500"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto">
          {isLoading && recentNotifications.length === 0 ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
                />
              ))}
              <div className="flex items-center justify-center gap-2 pt-3 text-xs text-slate-400">
                <Loader2 size={14} className="animate-spin" />
                Loading notifications...
              </div>
            </div>
          ) : recentNotifications.length === 0 ? (
            <DrawerEmptyState />
          ) : (
            <>
              {recentNotifications.map((notification) => (
                <DrawerNotification
                  key={notification.id}
                  notification={notification}
                  onSelect={() => void handleSelect(notification)}
                  onMarkRead={() =>
                    void handleMarkRead(notification.id)
                  }
                  onAcknowledge={() =>
                    void handleAcknowledge(notification.id)
                  }
                />
              ))}
            </>
          )}
        </div>

        <footer className="border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 size={13} />
              Notification center
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Archive size={13} />
              {stats.archived} archived
            </span>
          </div>

          <button
            type="button"
            onClick={handleViewAll}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            View all notifications
            <ExternalLink size={15} />
          </button>
        </footer>
      </aside>
    </div>
  );
}
