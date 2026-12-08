import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  ExternalLink,
  Info,
  ShieldAlert,
  X,
} from "lucide-react";

export type NotificationSeverity =
  | "info"
  | "success"
  | "warning"
  | "critical";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  severity: NotificationSeverity;
  createdAt: string;
  readAt?: string | null;
  href?: string | null;
}

interface NotificationsBellButtonProps {
  notifications?: AppNotification[];
  isLoading?: boolean;
  error?: string | null;
  onMarkAsRead?: (notificationId: string) => void | Promise<void>;
  onMarkAllAsRead?: () => void | Promise<void>;
  onNotificationOpen?: (
    notification: AppNotification,
  ) => void | Promise<void>;
  onViewAll?: () => void;
  className?: string;
}

const severityIcons = {
  info: Info,
  success: Check,
  warning: ShieldAlert,
  critical: ShieldAlert,
};

function formatNotificationTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  const elapsed = Date.now() - date.getTime();

  if (elapsed < 0) {
    return date.toLocaleString();
  }

  const minutes = Math.floor(elapsed / 60_000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year:
      date.getFullYear() !== new Date().getFullYear()
        ? "numeric"
        : undefined,
  });
}

export function NotificationsBellButton({
  notifications = [],
  isLoading = false,
  error = null,
  onMarkAsRead,
  onMarkAllAsRead,
  onNotificationOpen,
  onViewAll,
  className = "",
}: NotificationsBellButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [busyNotificationIds, setBusyNotificationIds] = useState<
    Set<string>
  >(() => new Set());
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(
    (notification) => !notification.readAt,
  ).length;

  const displayCount =
    unreadCount > 99 ? "99+" : String(unreadCount);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) return;

      if (
        !panelRef.current?.contains(target) &&
        !triggerRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const markAsRead = async (notificationId: string) => {
    if (!onMarkAsRead || busyNotificationIds.has(notificationId)) {
      return;
    }

    setActionError(null);
    setBusyNotificationIds((current) => {
      const next = new Set(current);
      next.add(notificationId);
      return next;
    });

    try {
      await onMarkAsRead(notificationId);
    } catch {
      setActionError("Unable to update this notification.");
    } finally {
      setBusyNotificationIds((current) => {
        const next = new Set(current);
        next.delete(notificationId);
        return next;
      });
    }
  };

  const markAllAsRead = async () => {
    if (!onMarkAllAsRead || isMarkingAll || unreadCount === 0) {
      return;
    }

    setActionError(null);
    setIsMarkingAll(true);

    try {
      await onMarkAllAsRead();
    } catch {
      setActionError("Unable to mark notifications as read.");
    } finally {
      setIsMarkingAll(false);
    }
  };

  const openNotification = async (
    notification: AppNotification,
  ) => {
    setActionError(null);

    if (!notification.readAt && onMarkAsRead) {
      await markAsRead(notification.id);
    }

    if (onNotificationOpen) {
      try {
        await onNotificationOpen(notification);
      } catch {
        setActionError("Unable to open this notification.");
      }
    } else if (notification.href) {
      window.location.assign(notification.href);
    }
  };

  return (
    <div className={`notification-center ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        className="notification-trigger"
        onClick={() => setIsOpen((current) => !current)}
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        aria-expanded={isOpen}
        aria-controls={panelId}
      >
        <Bell size={19} aria-hidden="true" />

        {unreadCount > 0 && (
          <span className="notification-trigger__count">
            {displayCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          ref={panelRef}
          id={panelId}
          className="notification-panel"
          role="region"
          aria-label="Notifications"
        >
          <header className="notification-panel__header">
            <div>
              <h2>Notifications</h2>
              <p>
                {unreadCount > 0
                  ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
                  : "You're all caught up"}
              </p>
            </div>

            <div className="notification-panel__header-actions">
              {unreadCount > 0 && onMarkAllAsRead && (
                <button
                  type="button"
                  className="notification-text-button"
                  onClick={markAllAsRead}
                  disabled={isMarkingAll}
                >
                  <CheckCheck size={15} aria-hidden="true" />
                  <span>Mark all read</span>
                </button>
              )}

              <button
                type="button"
                className="notification-close"
                onClick={() => setIsOpen(false)}
                aria-label="Close notifications"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
          </header>

          {actionError && (
            <div className="notification-action-error" role="alert">
              {actionError}
            </div>
          )}

          <div className="notification-panel__list">
            {isLoading ? (
              <div
                className="notification-state"
                role="status"
                aria-live="polite"
              >
                <span className="notification-loader" />
                <p>Loading notifications...</p>
              </div>
            ) : error ? (
              <div className="notification-state notification-state--error">
                <ShieldAlert size={25} aria-hidden="true" />
                <h3>Notifications unavailable</h3>
                <p>{error}</p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="notification-state">
                <div className="notification-empty-icon">
                  <Bell size={23} aria-hidden="true" />
                </div>
                <h3>No notifications yet</h3>
                <p>
                  Operational alerts and account updates will appear
                  here when available.
                </p>
              </div>
            ) : (
              notifications.map((notification) => {
                const SeverityIcon =
                  severityIcons[notification.severity];

                const isBusy = busyNotificationIds.has(
                  notification.id,
                );

                return (
                  <article
                    key={notification.id}
                    className={[
                      "notification-item",
                      !notification.readAt
                        ? "notification-item--unread"
                        : "",
                      `notification-item--${notification.severity}`,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <div className="notification-item__icon">
                      <SeverityIcon size={17} aria-hidden="true" />
                    </div>

                    <button
                      type="button"
                      className="notification-item__content"
                      onClick={() => openNotification(notification)}
                      disabled={isBusy}
                    >
                      <span className="notification-item__title">
                        {notification.title}
                      </span>

                      <span className="notification-item__message">
                        {notification.message}
                      </span>

                      <span className="notification-item__time">
                        <Clock3 size={12} aria-hidden="true" />
                        {formatNotificationTime(
                          notification.createdAt,
                        )}
                      </span>
                    </button>

                    <div className="notification-item__actions">
                      {!notification.readAt && (
                        <span
                          className="notification-item__unread-dot"
                          aria-label="Unread"
                          title="Unread"
                        />
                      )}

                      {!notification.readAt && onMarkAsRead && (
                        <button
                          type="button"
                          className="notification-item__mark"
                          onClick={() =>
                            markAsRead(notification.id)
                          }
                          disabled={isBusy}
                          aria-label={`Mark ${notification.title} as read`}
                          title="Mark as read"
                        >
                          <Check size={15} aria-hidden="true" />
                        </button>
                      )}

                      {notification.href && (
                        <ExternalLink
                          size={13}
                          className="notification-item__external"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {onViewAll && (
            <footer className="notification-panel__footer">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onViewAll();
                }}
              >
                View all notifications
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </footer>
          )}
        </div>
      )}

      <style>{`
        .notification-center {
          position: relative;
          display: inline-flex;
        }

        .notification-trigger {
          position: relative;
          display: grid;
          width: 40px;
          height: 40px;
          place-items: center;
          border: 1px solid var(--color-border);
          border-radius: 0.7rem;
          background: var(--glass-background);
          color: var(--color-text-secondary);
          cursor: pointer;
          transition: all 160ms ease;
        }

        .notification-trigger:hover,
        .notification-trigger[aria-expanded="true"] {
          border-color: var(--color-border-strong);
          background: var(--color-surface-hover);
          color: var(--color-text);
        }

        .notification-trigger__count {
          position: absolute;
          top: -5px;
          right: -5px;
          display: grid;
          min-width: 18px;
          height: 18px;
          place-items: center;
          padding-inline: 4px;
          border: 2px solid var(--color-background);
          border-radius: 999px;
          background: var(--color-danger);
          color: white;
          font-size: 0.58rem;
          font-weight: 700;
          line-height: 1;
        }

        .notification-panel {
          position: absolute;
          z-index: var(--z-dropdown);
          top: calc(100% + 0.75rem);
          right: 0;
          display: flex;
          width: min(410px, calc(100vw - 2rem));
          max-height: min(590px, calc(100vh - 7rem));
          flex-direction: column;
          overflow: hidden;
          border: 1px solid var(--glass-border);
          border-radius: 1rem;
          background: var(--glass-background-strong);
          box-shadow: var(--shadow-lg);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
          animation: notification-panel-in 160ms ease-out;
        }

        @keyframes notification-panel-in {
          from {
            opacity: 0;
            transform: translateY(-5px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .notification-panel__header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          padding: 1rem 1.1rem;
          border-bottom: 1px solid var(--color-border);
        }

        .notification-panel__header h2 {
          margin: 0 0 0.2rem;
          font-size: 0.95rem;
        }

        .notification-panel__header p {
          margin: 0;
          color: var(--color-text-muted);
          font-size: 0.7rem;
        }

        .notification-panel__header-actions {
          display: flex;
          align-items: center;
          gap: 0.6rem;
        }

        .notification-text-button {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          padding: 0.4rem;
          border: 0;
          background: transparent;
          color: var(--color-primary);
          font-size: 0.68rem;
          font-weight: 600;
          cursor: pointer;
        }

        .notification-text-button:disabled {
          opacity: 0.5;
        }

        .notification-close {
          display: grid;
          width: 30px;
          height: 30px;
          place-items: center;
          border: 1px solid var(--color-border);
          border-radius: 0.5rem;
          background: var(--color-surface);
          color: var(--color-text-secondary);
          cursor: pointer;
        }

        .notification-panel__list {
          overflow-y: auto;
          overscroll-behavior: contain;
        }

        .notification-item {
          display: flex;
          align-items: flex-start;
          gap: 0.75rem;
          padding: 1rem 1.1rem;
          border-bottom: 1px solid var(--color-border);
          transition: background 140ms ease;
        }

        .notification-item:hover {
          background: var(--color-surface-hover);
        }

        .notification-item--unread {
          background: rgba(22, 139, 255, 0.045);
        }

        .notification-item__icon {
          display: grid;
          width: 34px;
          height: 34px;
          flex-shrink: 0;
          place-items: center;
          border: 1px solid var(--color-border);
          border-radius: 0.65rem;
          background: var(--color-surface);
          color: var(--color-info);
        }

        .notification-item--success .notification-item__icon {
          color: var(--color-success);
        }

        .notification-item--warning .notification-item__icon,
        .notification-item--critical .notification-item__icon {
          color: var(--color-warning);
        }

        .notification-item--critical .notification-item__icon {
          color: var(--color-danger);
        }

        .notification-item__content {
          display: flex;
          min-width: 0;
          flex: 1;
          flex-direction: column;
          gap: 0.3rem;
          padding: 0;
          border: 0;
          background: transparent;
          text-align: left;
          cursor: pointer;
        }

        .notification-item__title {
          color: var(--color-text);
          font-size: 0.78rem;
          font-weight: 650;
          line-height: 1.4;
        }

        .notification-item__message {
          display: -webkit-box;
          overflow: hidden;
          color: var(--color-text-secondary);
          font-size: 0.72rem;
          line-height: 1.55;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
        }

        .notification-item__time {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          margin-top: 0.2rem;
          color: var(--color-text-muted);
          font-size: 0.65rem;
        }

        .notification-item__actions {
          display: flex;
          align-items: center;
          gap: 0.45rem;
        }

        .notification-item__unread-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--color-primary);
        }

        .notification-item__mark {
          display: grid;
          width: 28px;
          height: 28px;
          place-items: center;
          border: 1px solid var(--color-border);
          border-radius: 0.5rem;
          background: var(--color-surface);
          color: var(--color-success);
          cursor: pointer;
        }

        .notification-item__external {
          color: var(--color-text-muted);
        }

        .notification-state {
          display: flex;
          min-height: 230px;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 2rem;
          text-align: center;
        }

        .notification-empty-icon {
          display: grid;
          width: 52px;
          height: 52px;
          margin-bottom: 1rem;
          place-items: center;
          border: 1px solid var(--color-border);
          border-radius: 1rem;
          background: var(--color-surface);
          color: var(--color-text-muted);
        }

        .notification-state h3 {
          margin-bottom: 0.4rem;
          font-size: 0.85rem;
        }

        .notification-state p {
          max-width: 270px;
          margin: 0;
          color: var(--color-text-muted);
          font-size: 0.72rem;
          line-height: 1.7;
        }

        .notification-state--error > svg {
          margin-bottom: 0.75rem;
          color: var(--color-danger);
        }

        .notification-loader {
          width: 26px;
          height: 26px;
          margin-bottom: 0.8rem;
          border: 2px solid var(--color-border);
          border-top-color: var(--color-primary);
          border-radius: 50%;
          animation: notification-spin 700ms linear infinite;
        }

        @keyframes notification-spin {
          to {
            transform: rotate(360deg);
          }
        }

        .notification-action-error {
          padding: 0.65rem 1rem;
          border-bottom: 1px solid var(--color-border);
          background: rgba(241, 107, 120, 0.08);
          color: var(--color-danger);
          font-size: 0.72rem;
        }

        .notification-panel__footer {
          padding: 0.75rem;
          border-top: 1px solid var(--color-border);
        }

        .notification-panel__footer button {
          display: flex;
          width: 100%;
          min-height: 38px;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          border: 0;
          border-radius: 0.55rem;
          background: var(--color-primary-soft);
          color: var(--color-primary);
          font-size: 0.73rem;
          font-weight: 600;
          cursor: pointer;
        }

        .notification-panel__footer button:hover {
          background: rgba(22, 139, 255, 0.2);
        }

        @media (max-width: 480px) {
          .notification-panel {
            position: fixed;
            top: calc(var(--navbar-height) + 0.5rem);
            right: 0.5rem;
            width: calc(100vw - 1rem);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .notification-panel,
          .notification-loader {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}

export default NotificationsBellButton;
