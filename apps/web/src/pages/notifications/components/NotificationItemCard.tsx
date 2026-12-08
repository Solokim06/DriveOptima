import type { LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  Archive,
  ArrowUpRight,
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Clock3,
  ExternalLink,
  Info,
  ShieldCheck,
  Trash2,
  Truck,
  UserRound,
  Wrench
} from "lucide-react";

import type {
  NotificationCategory,
  NotificationRecord,
  NotificationSeverity,
  NotificationStatus,
} from "../hooks/useNotificationsCenter";

interface NotificationItemCardProps {
  notification: NotificationRecord;
  selected?: boolean;
  onSelect?: () => void;
  onMarkRead?: () => void;
  onAcknowledge?: () => void;
  onResolve?: () => void;
  onArchive?: () => void;
  onDismiss?: () => void;
  onAction?: () => void;
  compact?: boolean;
}

const SEVERITY_CONFIG: Record<
  NotificationSeverity,
  {
    label: string;
    icon: LucideIcon;
    container: string;
    iconColor: string;
    indicator: string;
    badge: string;
  }
> = {
  critical: {
    label: "Critical",
    icon: AlertOctagon,
    container: "border-l-red-600",
    iconColor: "text-red-600 dark:text-red-400",
    indicator: "bg-red-600",
    badge: "bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/20",
  },
  high: {
    label: "High",
    icon: AlertTriangle,
    container: "border-l-orange-500",
    iconColor: "text-orange-600 dark:text-orange-400",
    indicator: "bg-orange-500",
    badge: "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-500/10 dark:text-orange-300 dark:ring-orange-500/20",
  },
  medium: {
    label: "Medium",
    icon: AlertCircle,
    container: "border-l-amber-500",
    iconColor: "text-amber-600 dark:text-amber-400",
    indicator: "bg-amber-500",
    badge: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
  },
  low: {
    label: "Low",
    icon: Info,
    container: "border-l-blue-500",
    iconColor: "text-blue-600 dark:text-blue-400",
    indicator: "bg-blue-500",
    badge: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/20",
  },
  info: {
    label: "Information",
    icon: Info,
    container: "border-l-slate-400",
    iconColor: "text-slate-500 dark:text-slate-400",
    indicator: "bg-slate-400",
    badge: "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
  },
};

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  fleet: "Fleet",
  vehicle: "Vehicle",
  driver: "Driver",
  safety: "Safety",
  maintenance: "Maintenance",
  compliance: "Compliance",
  dispatch: "Dispatch",
  logistics: "Logistics",
  shipment: "Shipment",
  route: "Route",
  telematics: "Telematics",
  finance: "Finance",
  system: "System",
  security: "Security",
  integration: "Integration",
  subscription: "Subscription",
  other: "Other",
};

const STATUS_CONFIG: Record<
  NotificationStatus,
  { label: string; className: string }
> = {
  unread: {
    label: "Unread",
    className:
      "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
  },
  read: {
    label: "Read",
    className:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  },
  acknowledged: {
    label: "Acknowledged",
    className:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300",
  },
  resolved: {
    label: "Resolved",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  },
  archived: {
    label: "Archived",
    className:
      "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
  },
  dismissed: {
    label: "Dismissed",
    className:
      "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
  },
};

const RESOURCE_ICONS: Record<string, LucideIcon> = {
  vehicle: Truck,
  driver: UserRound,
  maintenance: Wrench,
  trip: Activity,
  route: ArrowUpRight,
  shipment: Truck,
  incident: ShieldCheck,
  compliance: ShieldCheck,
};

function formatRelativeTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  const difference = Date.now() - date.getTime();
  const absolute = Math.abs(difference);
  const minutes = Math.floor(absolute / 60_000);
  const hours = Math.floor(absolute / 3_600_000);
  const days = Math.floor(absolute / 86_400_000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: date.getFullYear() !== new Date().getFullYear()
      ? "numeric"
      : undefined,
  });
}

function formatExactTime(value?: string | null): string {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid timestamp";
  }

  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "medium",
  });
}

function getResourceLabel(
  type?: string | null,
  id?: string | null,
): string | null {
  if (!type || !id) return null;

  const label = type.charAt(0).toUpperCase() + type.slice(1);

  return `${label} · ${id}`;
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value?: string | null | undefined;
}) {
  if (!value) return null;

  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
      <span className="text-xs font-medium text-slate-400">{label}</span>
      <span className="break-all text-xs font-medium text-slate-700 sm:max-w-[70%] sm:text-right dark:text-slate-300">
        {value}
      </span>
    </div>
  );
}

function ActionButton({
  label,
  icon: Icon,
  onClick,
  tone = "neutral",
  disabled = false,
}: {
  label: string;
  icon: LucideIcon;
  onClick?: (() => void) | undefined;
  tone?: "neutral" | "primary" | "success" | "danger";
  disabled?: boolean;
}) {
  const tones = {
    neutral:
      "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800",
    primary:
      "border-blue-600 bg-blue-600 text-white hover:bg-blue-700",
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300",
    danger:
      "border-red-200 bg-white text-red-600 hover:bg-red-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/30",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]}`}
    >
      <Icon size={13} />
      {label}
    </button>
  );
}

export default function NotificationItemCard({
  notification,
  selected = false,
  onSelect,
  onMarkRead,
  onAcknowledge,
  onResolve,
  onArchive,
  onDismiss,
  onAction,
  compact = false,
}: NotificationItemCardProps) {
  const [expanded, setExpanded] = useState(false);

  const severity = SEVERITY_CONFIG[notification.severity];
  const status = STATUS_CONFIG[notification.status];
  const SeverityIcon = severity.icon;

  const ResourceIcon = notification.resource?.type
    ? RESOURCE_ICONS[notification.resource.type] ?? Bell
    : Bell;

  const resourceLabel = getResourceLabel(
    notification.resource?.type,
    notification.resource?.id,
  );

  const isTerminal =
    notification.status === "resolved" ||
    notification.status === "archived" ||
    notification.status === "dismissed";

  const showAction = Boolean(
    notification.action?.label || notification.resource,
  );

  const availableActions = useMemo(() => {
    const actions: Array<{
      key: string;
      label: string;
      icon: LucideIcon;
      tone: "neutral" | "primary" | "success" | "danger";
      callback?: () => void;
    }> = [];

    if (notification.status === "unread" && onMarkRead) {
      actions.push({
        key: "read",
        label: "Mark read",
        icon: Check,
        tone: "neutral",
        callback: onMarkRead,
      });
    }

    if (
      notification.status !== "acknowledged" &&
      notification.status !== "resolved" &&
      notification.status !== "archived" &&
      notification.status !== "dismissed" &&
      notification.requiresAcknowledgement &&
      onAcknowledge
    ) {
      actions.push({
        key: "acknowledge",
        label: "Acknowledge",
        icon: CheckCheck,
        tone: "success",
        callback: onAcknowledge,
      });
    }

    if (
      notification.status !== "resolved" &&
      notification.status !== "archived" &&
      notification.status !== "dismissed" &&
      notification.resolvable &&
      onResolve
    ) {
      actions.push({
        key: "resolve",
        label: "Resolve",
        icon: ShieldCheck,
        tone: "success",
        callback: onResolve,
      });
    }

    if (
      notification.status !== "archived" &&
      notification.status !== "dismissed" &&
      onArchive
    ) {
      actions.push({
        key: "archive",
        label: "Archive",
        icon: Archive,
        tone: "neutral",
        callback: onArchive,
      });
    }

    if (notification.status !== "dismissed" && onDismiss) {
      actions.push({
        key: "dismiss",
        label: "Dismiss",
        icon: Trash2,
        tone: "danger",
        callback: onDismiss,
      });
    }

    return actions;
  }, [
    notification,
    onMarkRead,
    onAcknowledge,
    onResolve,
    onArchive,
    onDismiss,
  ]);

  return (
    <article
      className={`group relative overflow-hidden rounded-2xl border border-l-4 bg-white shadow-sm transition hover:shadow-md dark:bg-slate-900 ${
        severity.container
      } ${
        selected
          ? "border-blue-300 ring-2 ring-blue-500/15 dark:border-blue-800"
          : "border-slate-200/80 dark:border-slate-800"
      } ${
        notification.status === "unread"
          ? "bg-blue-50/20 dark:bg-blue-500/[0.025]"
          : ""
      }`}
      aria-label={`${severity.label} notification: ${notification.title}`}
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          {onSelect && (
            <div className="pt-1">
              <input
                type="checkbox"
                checked={selected}
                onChange={onSelect}
                aria-label={`Select notification: ${notification.title}`}
                className="h-4 w-4 cursor-pointer rounded border-slate-300 text-blue-600 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-950"
              />
            </div>
          )}

          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              notification.severity === "critical"
                ? "bg-red-50 dark:bg-red-500/10"
                : notification.severity === "high"
                  ? "bg-orange-50 dark:bg-orange-500/10"
                  : notification.severity === "medium"
                    ? "bg-amber-50 dark:bg-amber-500/10"
                    : "bg-slate-100 dark:bg-slate-800"
            }`}
          >
            <SeverityIcon size={20} className={severity.iconColor} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ${severity.badge}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${severity.indicator}`}
                />
                {severity.label}
              </span>

              <span
                className={`rounded-full px-2 py-1 text-[10px] font-semibold ${status.className}`}
              >
                {status.label}
              </span>

              {notification.priority && (
                <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
                  Priority
                </span>
              )}

              {notification.status === "unread" && (
                <span
                  className="h-2 w-2 rounded-full bg-blue-600"
                  title="Unread notification"
                />
              )}
            </div>

            <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h3
                  className={`text-sm leading-6 ${
                    notification.status === "unread"
                      ? "font-bold text-slate-950 dark:text-white"
                      : "font-semibold text-slate-800 dark:text-slate-100"
                  }`}
                >
                  {notification.title}
                </h3>

                <p
                  className={`mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600 dark:text-slate-400 ${
                    compact && !expanded ? "line-clamp-2" : ""
                  }`}
                >
                  {notification.message}
                </p>
              </div>

              <time
                dateTime={notification.createdAt}
                title={formatExactTime(notification.createdAt)}
                className="shrink-0 whitespace-nowrap text-xs font-medium text-slate-400"
              >
                {formatRelativeTime(notification.createdAt)}
              </time>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Activity size={13} />
                {CATEGORY_LABELS[notification.category]}
              </span>

              {notification.source && (
                <span className="inline-flex items-center gap-1.5">
                  <Bell size={13} />
                  {notification.source}
                </span>
              )}

              {resourceLabel && (
                <span className="inline-flex items-center gap-1.5">
                  <ResourceIcon size={13} />
                  {resourceLabel}
                </span>
              )}

              {notification.tenantName && (
                <span className="inline-flex items-center gap-1.5">
                  <UserRound size={13} />
                  {notification.tenantName}
                </span>
              )}

              {notification.expiresAt && (
                <span
                  className="inline-flex items-center gap-1.5"
                  title={formatExactTime(notification.expiresAt)}
                >
                  <Clock3 size={13} />
                  Expires {formatRelativeTime(notification.expiresAt)}
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                {showAction && (
                  <button
                    type="button"
                    onClick={onAction}
                    disabled={!onAction}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {notification.action?.label ?? "View details"}
                    <ExternalLink size={13} />
                  </button>
                )}

                {notification.requiresAcknowledgement &&
                  notification.status !== "acknowledged" &&
                  notification.status !== "resolved" && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                      <AlertCircle size={13} />
                      Acknowledgement required
                    </span>
                  )}

                {isTerminal && notification.resolvedAt && (
                  <span
                    className="text-[11px] text-slate-400"
                    title={formatExactTime(notification.resolvedAt)}
                  >
                    Resolved {formatRelativeTime(notification.resolvedAt)}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {availableActions.slice(0, compact ? 2 : 4).map((action) => (
                  <ActionButton
                    key={action.key}
                    label={action.label}
                    icon={action.icon}
                    tone={action.tone}
                    onClick={action.callback}
                  />
                ))}

                {availableActions.length > (compact ? 2 : 4) && (
                  <button
                    type="button"
                    onClick={() => setExpanded((value) => !value)}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    More
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setExpanded((value) => !value)}
                  aria-expanded={expanded}
                  aria-label={expanded ? "Collapse details" : "Expand details"}
                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  {expanded ? (
                    <ChevronUp size={16} />
                  ) : (
                    <ChevronDown size={16} />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        {expanded && (
          <div className="ml-0 mt-4 space-y-3 rounded-xl bg-slate-50 p-4 sm:ml-14 dark:bg-slate-950/70">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Notification details
              </h4>

              <span className="text-[10px] font-medium text-slate-400">
                ID: {notification.id}
              </span>
            </div>

            <div className="space-y-2.5">
              <DetailRow
                label="Created"
                value={formatExactTime(notification.createdAt)}
              />
              <DetailRow
                label="Read"
                value={formatExactTime(notification.readAt)}
              />
              <DetailRow
                label="Acknowledged"
                value={formatExactTime(notification.acknowledgedAt)}
              />
              <DetailRow
                label="Resolved"
                value={formatExactTime(notification.resolvedAt)}
              />
              <DetailRow
                label="Source"
                value={notification.source}
              />
              <DetailRow
                label="Category"
                value={CATEGORY_LABELS[notification.category]}
              />
              <DetailRow
                label="Severity"
                value={SEVERITY_CONFIG[notification.severity].label}
              />
              <DetailRow
                label="Resource"
                value={resourceLabel}
              />
              <DetailRow
                label="Correlation ID"
                value={notification.correlationId}
              />
              <DetailRow
                label="Event reference"
                value={notification.eventReference}
              />
              <DetailRow
                label="Assigned to"
                value={notification.assignedTo}
              />
              <DetailRow
                label="Expires at"
                value={
                  notification.expiresAt
                    ? formatExactTime(notification.expiresAt)
                    : undefined
                }
              />
            </div>

            {notification.description && (
              <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Additional context
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">
                  {notification.description}
                </p>
              </div>
            )}

            {notification.metadata &&
              Object.keys(notification.metadata).length > 0 && (
                <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
                  <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Event metadata
                  </p>

                  <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {Object.entries(notification.metadata).map(
                      ([key, value]) => (
                        <div
                          key={key}
                          className="rounded-lg border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900"
                        >
                          <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            {key}
                          </dt>
                          <dd className="mt-1 break-all text-xs text-slate-700 dark:text-slate-300">
                            {typeof value === "object"
                              ? JSON.stringify(value)
                              : String(value ?? "—")}
                          </dd>
                        </div>
                      ),
                    )}
                  </dl>
                </div>
              )}

            {notification.action?.url && (
              <div className="flex items-center gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <ExternalLink
                  size={14}
                  className="text-slate-400"
                />
                <span className="break-all text-xs text-slate-500 dark:text-slate-400">
                  Destination: {notification.action.url}
                </span>
              </div>
            )}

            {availableActions.length > 0 && (
              <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                {availableActions.map((action) => (
                  <ActionButton
                    key={action.key}
                    label={action.label}
                    icon={action.icon}
                    tone={action.tone}
                    onClick={action.callback}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
