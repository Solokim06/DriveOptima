import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Activity,
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  MoreHorizontal,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Webhook,
  X,
} from "lucide-react";

export type ApiKeyStatus =
  | "active"
  | "expired"
  | "revoked";

export type WebhookStatus =
  | "active"
  | "paused"
  | "failing"
  | "disabled";

export type WebhookDeliveryStatus =
  | "delivered"
  | "failed"
  | "pending";

export interface ApiKeyRecord {
  id: string;
  name: string;
  keyPrefix: string;
  environment: "production" | "sandbox" | "development";
  status: ApiKeyStatus;
  scopes: string[];
  createdAt: string;
  lastUsedAt?: string | null;
  expiresAt?: string | null;
  createdBy: string;
}

export interface WebhookRecord {
  id: string;
  name: string;
  endpointUrl: string;
  status: WebhookStatus;
  subscribedEvents: string[];
  createdAt: string;
  lastDeliveryAt?: string | null;
  lastDeliveryStatus?: WebhookDeliveryStatus;
  successRate?: number;
  secretVersion?: number;
}

export interface WebhookDeliveryRecord {
  id: string;
  webhookId: string;
  eventType: string;
  status: WebhookDeliveryStatus;
  attemptedAt: string;
  responseCode?: number;
  durationMs?: number;
  attemptNumber: number;
}

export interface ApiKeyCreatePayload {
  name: string;
  environment: ApiKeyRecord["environment"];
  scopes: string[];
  expiresAt?: string;
}

export interface WebhookCreatePayload {
  name: string;
  endpointUrl: string;
  subscribedEvents: string[];
}

export interface ApiKeyCreateResponse {
  key: ApiKeyRecord;
  secret: string;
}

export interface WebhookCreateResponse {
  webhook: WebhookRecord;
  signingSecret?: string;
}

export interface ApiKeysAndWebhooksPageProps {
  apiKeys?: ApiKeyRecord[];
  webhooks?: WebhookRecord[];
  deliveries?: WebhookDeliveryRecord[];
  isLoading?: boolean;
  error?: string | null;
  canManageApiKeys?: boolean;
  canManageWebhooks?: boolean;
  onCreateApiKey?: (
    payload: ApiKeyCreatePayload,
  ) => Promise<ApiKeyCreateResponse>;
  onRevokeApiKey?: (
    keyId: string,
  ) => Promise<void>;
  onDeleteApiKey?: (
    keyId: string,
  ) => Promise<void>;
  onCreateWebhook?: (
    payload: WebhookCreatePayload,
  ) => Promise<WebhookCreateResponse>;
  onUpdateWebhook?: (
    webhookId: string,
    payload: Partial<WebhookCreatePayload> & {
      status?: WebhookStatus;
    },
  ) => Promise<void>;
  onDeleteWebhook?: (
    webhookId: string,
  ) => Promise<void>;
  onRetryDelivery?: (
    deliveryId: string,
  ) => Promise<void>;
  onRefresh?: () => Promise<void> | void;
}

type ActiveTab = "api-keys" | "webhooks" | "deliveries";

type Feedback = {
  type: "success" | "error";
  message: string;
};

const DEFAULT_SCOPES = [
  "fleet:read",
  "fleet:write",
  "drivers:read",
  "drivers:write",
  "logistics:read",
  "logistics:write",
  "telemetry:read",
  "analytics:read",
  "webhooks:manage",
];

const WEBHOOK_EVENTS = [
  "vehicle.created",
  "vehicle.updated",
  "vehicle.status_changed",
  "driver.created",
  "driver.updated",
  "driver.status_changed",
  "trip.created",
  "trip.started",
  "trip.completed",
  "trip.cancelled",
  "shipment.created",
  "shipment.dispatched",
  "shipment.delivered",
  "maintenance.alert_created",
  "safety.incident_reported",
  "telemetry.alert_triggered",
];

const ENVIRONMENT_LABELS = {
  production: "Production",
  sandbox: "Sandbox",
  development: "Development",
} as const;

function formatDate(
  value?: string | null,
): string {
  if (!value) {
    return "Never";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat(
    undefined,
    {
      dateStyle: "medium",
      timeStyle: "short",
    },
  ).format(date);
}

function getRelativeTime(
  value?: string | null,
): string {
  if (!value) {
    return "Never used";
  }

  const timestamp = new Date(value).getTime();

  if (Number.isNaN(timestamp)) {
    return "Unknown";
  }

  const difference =
    Date.now() - timestamp;

  if (difference < 0) {
    return "Scheduled";
  }

  const minutes = Math.floor(
    difference / 60_000,
  );

  if (minutes < 1) {
    return "Just now";
  }

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);

  if (days < 30) {
    return `${days}d ago`;
  }

  return formatDate(value);
}

function formatPercentage(
  value?: number,
): string {
  if (
    value === undefined ||
    !Number.isFinite(value)
  ) {
    return "—";
  }

  return `${Math.max(
    0,
    Math.min(100, value),
  ).toFixed(1)}%`;
}

function StatusBadge({
  status,
}: {
  status:
    | ApiKeyStatus
    | WebhookStatus
    | WebhookDeliveryStatus;
}) {
  const labels: Record<string, string> = {
    active: "Active",
    expired: "Expired",
    revoked: "Revoked",
    paused: "Paused",
    failing: "Failing",
    disabled: "Disabled",
    delivered: "Delivered",
    failed: "Failed",
    pending: "Pending",
  };

  const icons: Record<
    string,
    typeof CheckCircle2
  > = {
    active: CheckCircle2,
    expired: Clock3,
    revoked: ShieldAlert,
    paused: Clock3,
    failing: AlertCircle,
    disabled: X,
    delivered: CheckCircle2,
    failed: AlertCircle,
    pending: LoaderCircle,
  };

  const Icon = icons[status] ?? Activity;

  return (
    <span
      className={`admin-status-badge admin-status-${status}`}
    >
      <Icon
        size={13}
        aria-hidden="true"
      />

      {labels[status] ?? status}
    </span>
  );
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: typeof KeyRound;
}) {
  return (
    <article className="admin-security-metric">
      <div className="admin-security-metric-top">
        <span>{label}</span>

        <span className="admin-security-metric-icon">
          <Icon size={19} />
        </span>
      </div>

      <strong>{value}</strong>

      <small>{description}</small>
    </article>
  );
}

function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="admin-empty-state">
      <span>
        <Webhook size={25} />
      </span>

      <h3>{title}</h3>

      <p>{description}</p>

      {action}
    </div>
  );
}

function FeedbackBanner({
  feedback,
  onDismiss,
}: {
  feedback: Feedback | null;
  onDismiss: () => void;
}) {
  if (!feedback) {
    return null;
  }

  const Icon =
    feedback.type === "success"
      ? CheckCircle2
      : AlertCircle;

  return (
    <div
      className={`admin-feedback admin-feedback-${feedback.type}`}
      role={
        feedback.type === "error"
          ? "alert"
          : "status"
      }
    >
      <Icon size={17} />
      <span>{feedback.message}</span>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
      >
        <X size={16} />
      </button>
    </div>
  );
}

function CreateApiKeyModal({
  isOpen,
  isSaving,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (
    payload: ApiKeyCreatePayload,
  ) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [environment, setEnvironment] =
    useState<ApiKeyCreatePayload["environment"]>(
      "sandbox",
    );
  const [scopes, setScopes] = useState<string[]>([
    "fleet:read",
    "drivers:read",
  ]);
  const [expiresAt, setExpiresAt] =
    useState("");

  useEffect(() => {
    if (!isOpen) {
      setName("");
      setEnvironment("sandbox");
      setScopes([
        "fleet:read",
        "drivers:read",
      ]);
      setExpiresAt("");
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const toggleScope = (scope: string) => {
    setScopes((current) =>
      current.includes(scope)
        ? current.filter(
            (item) => item !== scope,
          )
        : [...current, scope],
    );
  };

  const handleSubmit = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    if (!name.trim() || scopes.length === 0) {
      return;
    }

    await onSubmit({
      name: name.trim(),
      environment,
      scopes,
      ...(expiresAt
        ? { expiresAt }
        : {}),
    });
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !isSaving
        ) {
          onClose();
        }
      }}
    >
      <section
        className="admin-modal admin-api-key-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-api-key-title"
      >
        <header className="admin-modal-header">
          <div>
            <span className="admin-modal-icon">
              <KeyRound size={20} />
            </span>

            <div>
              <h2 id="create-api-key-title">
                Create API key
              </h2>

              <p>
                Generate a scoped credential for an
                authorized integration.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close dialog"
          >
            <X size={19} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="admin-form-field">
            <label htmlFor="api-key-name">
              Key name
            </label>

            <input
              id="api-key-name"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              placeholder="e.g. ERP integration"
              maxLength={80}
              required
              autoFocus
            />
          </div>

          <div className="admin-form-field">
            <label htmlFor="api-key-environment">
              Environment
            </label>

            <select
              id="api-key-environment"
              value={environment}
              onChange={(event) =>
                setEnvironment(
                  event.target.value as
                    ApiKeyCreatePayload["environment"],
                )
              }
            >
              <option value="sandbox">
                Sandbox
              </option>

              <option value="development">
                Development
              </option>

              <option value="production">
                Production
              </option>
            </select>
          </div>

          <div className="admin-form-field">
            <label htmlFor="api-key-expiry">
              Expiration date
            </label>

            <input
              id="api-key-expiry"
              type="date"
              value={expiresAt}
              min={new Date()
                .toISOString()
                .slice(0, 10)}
              onChange={(event) =>
                setExpiresAt(event.target.value)
              }
            />

            <small>
              Choose an expiration date or leave
              blank if your organization permits
              non-expiring keys.
            </small>
          </div>

          <fieldset className="admin-scope-fieldset">
            <legend>
              Permissions and scopes
            </legend>

            <p>
              Grant only the permissions required
              by this integration.
            </p>

            <div className="admin-scope-grid">
              {DEFAULT_SCOPES.map((scope) => (
                <label
                  key={scope}
                  className="admin-scope-option"
                >
                  <input
                    type="checkbox"
                    checked={scopes.includes(scope)}
                    onChange={() =>
                      toggleScope(scope)
                    }
                  />

                  <span>{scope}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="admin-security-notice">
            <LockKeyhole size={17} />

            <span>
              The generated secret is displayed only
              once. Store it securely; it cannot be
              retrieved later.
            </span>
          </div>

          <footer className="admin-modal-actions">
            <button
              type="button"
              className="admin-secondary-button"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="admin-primary-button"
              disabled={
                isSaving ||
                !name.trim() ||
                scopes.length === 0
              }
            >
              {isSaving ? (
                <LoaderCircle
                  size={16}
                  className="admin-spin"
                />
              ) : (
                <Plus size={16} />
              )}

              Create API key
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function CreateWebhookModal({
  isOpen,
  isSaving,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (
    payload: WebhookCreatePayload,
  ) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [endpointUrl, setEndpointUrl] =
    useState("");
  const [events, setEvents] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) {
      setName("");
      setEndpointUrl("");
      setEvents([]);
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const toggleEvent = (eventName: string) => {
    setEvents((current) =>
      current.includes(eventName)
        ? current.filter(
            (item) => item !== eventName,
          )
        : [...current, eventName],
    );
  };

  const handleSubmit = async (
    event: React.FormEvent,
  ) => {
    event.preventDefault();

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(endpointUrl);
    } catch {
      return;
    }

    if (
      !name.trim() ||
      events.length === 0 ||
      parsedUrl.protocol !== "https:"
    ) {
      return;
    }

    await onSubmit({
      name: name.trim(),
      endpointUrl: parsedUrl.toString(),
      subscribedEvents: events,
    });
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !isSaving
        ) {
          onClose();
        }
      }}
    >
      <section
        className="admin-modal admin-webhook-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-webhook-title"
      >
        <header className="admin-modal-header">
          <div>
            <span className="admin-modal-icon">
              <Webhook size={20} />
            </span>

            <div>
              <h2 id="create-webhook-title">
                Register webhook
              </h2>

              <p>
                Subscribe a secure endpoint to
                DriveOptima events.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close dialog"
          >
            <X size={19} />
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="admin-form-field">
            <label htmlFor="webhook-name">
              Endpoint name
            </label>

            <input
              id="webhook-name"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
              placeholder="e.g. Logistics event receiver"
              maxLength={80}
              required
            />
          </div>

          <div className="admin-form-field">
            <label htmlFor="webhook-url">
              HTTPS endpoint URL
            </label>

            <input
              id="webhook-url"
              type="url"
              value={endpointUrl}
              onChange={(event) =>
                setEndpointUrl(event.target.value)
              }
              placeholder="https://api.example.com/webhooks"
              required
            />

            <small>
              Public HTTPS endpoints are required.
              The server must independently validate
              endpoint destinations and prevent
              server-side request forgery.
            </small>
          </div>

          <fieldset className="admin-scope-fieldset">
            <legend>Event subscriptions</legend>

            <p>
              Select the events this endpoint should
              receive.
            </p>

            <div className="admin-webhook-event-list">
              {WEBHOOK_EVENTS.map((eventName) => (
                <label
                  key={eventName}
                  className="admin-scope-option"
                >
                  <input
                    type="checkbox"
                    checked={events.includes(eventName)}
                    onChange={() =>
                      toggleEvent(eventName)
                    }
                  />

                  <span>{eventName}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="admin-security-notice">
            <ShieldCheck size={17} />

            <span>
              Webhook deliveries should be verified
              using a server-generated signature,
              timestamp and replay-protection policy.
            </span>
          </div>

          <footer className="admin-modal-actions">
            <button
              type="button"
              className="admin-secondary-button"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="admin-primary-button"
              disabled={
                isSaving ||
                !name.trim() ||
                !endpointUrl.trim() ||
                events.length === 0
              }
            >
              {isSaving ? (
                <LoaderCircle
                  size={16}
                  className="admin-spin"
                />
              ) : (
                <Plus size={16} />
              )}

              Register webhook
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function OneTimeSecretModal({
  secret,
  title,
  onClose,
}: {
  secret: string | null;
  title: string;
  onClose: () => void;
}) {
  const [visible, setVisible] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setVisible(true);
    setCopied(false);
  }, [secret]);

  if (!secret) {
    return null;
  }

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="admin-modal-backdrop">
      <section
        className="admin-modal admin-secret-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="one-time-secret-title"
      >
        <header className="admin-modal-header">
          <div>
            <span className="admin-modal-icon">
              <LockKeyhole size={20} />
            </span>

            <div>
              <h2 id="one-time-secret-title">
                {title}
              </h2>

              <p>
                Save this credential before closing.
              </p>
            </div>
          </div>
        </header>

        <div className="admin-one-time-warning">
          <AlertCircle size={19} />

          <span>
            This secret will not be displayed again.
            Store it in an approved secrets manager.
          </span>
        </div>

        <div className="admin-secret-value">
          <code>
            {visible
              ? secret
              : "•".repeat(
                  Math.min(secret.length, 48),
                )}
          </code>

          <button
            type="button"
            onClick={() =>
              setVisible((current) => !current)
            }
            aria-label={
              visible
                ? "Hide secret"
                : "Reveal secret"
            }
          >
            {visible ? (
              <EyeOff size={17} />
            ) : (
              <Eye size={17} />
            )}
          </button>
        </div>

        <div className="admin-modal-actions">
          <button
            type="button"
            className="admin-secondary-button"
            onClick={() => void copySecret()}
          >
            {copied ? (
              <Check size={16} />
            ) : (
              <Copy size={16} />
            )}

            {copied ? "Copied" : "Copy secret"}
          </button>

          <button
            type="button"
            className="admin-primary-button"
            onClick={onClose}
          >
            I have saved it
          </button>
        </div>
      </section>
    </div>
  );
}

function ConfirmationModal({
  title,
  description,
  confirmLabel,
  isLoading,
  onConfirm,
  onCancel,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  isLoading: boolean;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}) {
  return (
    <div className="admin-modal-backdrop">
      <section
        className="admin-modal admin-confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="admin-confirm-title"
      >
        <span className="admin-confirm-icon">
          <ShieldAlert size={23} />
        </span>

        <h2 id="admin-confirm-title">
          {title}
        </h2>

        <p>{description}</p>

        <div className="admin-modal-actions">
          <button
            type="button"
            className="admin-secondary-button"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </button>

          <button
            type="button"
            className="admin-danger-button"
            onClick={() => void onConfirm()}
            disabled={isLoading}
          >
            {isLoading ? (
              <LoaderCircle
                size={16}
                className="admin-spin"
              />
            ) : (
              <Trash2 size={16} />
            )}

            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function ApiKeysAndWebhooksPage({
  apiKeys = [],
  webhooks = [],
  deliveries = [],
  isLoading = false,
  error = null,
  canManageApiKeys = false,
  canManageWebhooks = false,
  onCreateApiKey,
  onRevokeApiKey,
  onDeleteApiKey,
  onCreateWebhook,
  onUpdateWebhook,
  onDeleteWebhook,
  onRetryDelivery,
  onRefresh,
}: ApiKeysAndWebhooksPageProps) {
  const [activeTab, setActiveTab] =
    useState<ActiveTab>("api-keys");

  const [searchQuery, setSearchQuery] =
    useState("");

  const [environmentFilter, setEnvironmentFilter] =
    useState("all");

  const [statusFilter, setStatusFilter] =
    useState("all");

  const [createKeyOpen, setCreateKeyOpen] =
    useState(false);

  const [createWebhookOpen, setCreateWebhookOpen] =
    useState(false);

  const [saving, setSaving] = useState(false);

  const [feedback, setFeedback] =
    useState<Feedback | null>(null);

  const [oneTimeSecret, setOneTimeSecret] =
    useState<{
      title: string;
      secret: string;
    } | null>(null);

  const [confirmation, setConfirmation] =
    useState<{
      title: string;
      description: string;
      confirmLabel: string;
      action: () => Promise<void>;
    } | null>(null);

  const [selectedDelivery, setSelectedDelivery] =
    useState<WebhookDeliveryRecord | null>(null);

  const [page, setPage] = useState(1);

  const pageSize = 8;

  const activeApiKeys = useMemo(
    () =>
      apiKeys.filter(
        (key) => key.status === "active",
      ),
    [apiKeys],
  );

  const activeWebhooks = useMemo(
    () =>
      webhooks.filter(
        (webhook) =>
          webhook.status === "active",
      ),
    [webhooks],
  );

  const failedDeliveries = useMemo(
    () =>
      deliveries.filter(
        (delivery) =>
          delivery.status === "failed",
      ),
    [deliveries],
  );

  const filteredApiKeys = useMemo(() => {
    const normalized =
      searchQuery.trim().toLowerCase();

    return apiKeys.filter((key) => {
      const matchesSearch =
        !normalized ||
        key.name.toLowerCase().includes(normalized) ||
        key.keyPrefix.toLowerCase().includes(normalized) ||
        key.createdBy.toLowerCase().includes(normalized);

      const matchesEnvironment =
        environmentFilter === "all" ||
        key.environment === environmentFilter;

      const matchesStatus =
        statusFilter === "all" ||
        key.status === statusFilter;

      return (
        matchesSearch &&
        matchesEnvironment &&
        matchesStatus
      );
    });
  }, [
    apiKeys,
    searchQuery,
    environmentFilter,
    statusFilter,
  ]);

  const filteredWebhooks = useMemo(() => {
    const normalized =
      searchQuery.trim().toLowerCase();

    return webhooks.filter((webhook) => {
      const matchesSearch =
        !normalized ||
        webhook.name.toLowerCase().includes(normalized) ||
        webhook.endpointUrl.toLowerCase().includes(normalized);

      const matchesStatus =
        statusFilter === "all" ||
        webhook.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [webhooks, searchQuery, statusFilter]);

  const filteredDeliveries = useMemo(() => {
    const normalized =
      searchQuery.trim().toLowerCase();

    return deliveries.filter((delivery) => {
      const matchesSearch =
        !normalized ||
        delivery.eventType.toLowerCase().includes(normalized) ||
        delivery.id.toLowerCase().includes(normalized);

      const matchesStatus =
        statusFilter === "all" ||
        delivery.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [deliveries, searchQuery, statusFilter]);

  const currentRecords =
    activeTab === "api-keys"
      ? filteredApiKeys
      : activeTab === "webhooks"
        ? filteredWebhooks
        : filteredDeliveries;

  const totalPages = Math.max(
    1,
    Math.ceil(
      currentRecords.length / pageSize,
    ),
  );

  const visibleRecords = currentRecords.slice(
    (page - 1) * pageSize,
    page * pageSize,
  );

  useEffect(() => {
    setPage(1);
  }, [
    activeTab,
    searchQuery,
    environmentFilter,
    statusFilter,
  ]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const runAction = useCallback(
    async (
      action: () => Promise<void>,
      successMessage: string,
    ) => {
      setSaving(true);
      setFeedback(null);

      try {
        await action();

        setFeedback({
          type: "success",
          message: successMessage,
        });

        setConfirmation(null);

        await onRefresh?.();
      } catch (actionError) {
        setFeedback({
          type: "error",
          message:
            actionError instanceof Error
              ? actionError.message
              : "The requested operation failed.",
        });
      } finally {
        setSaving(false);
      }
    },
    [onRefresh],
  );

  const handleCreateApiKey = async (
    payload: ApiKeyCreatePayload,
  ) => {
    if (!onCreateApiKey) {
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const result =
        await onCreateApiKey(payload);

      setCreateKeyOpen(false);

      setOneTimeSecret({
        title: "Your new API secret",
        secret: result.secret,
      });

      setFeedback({
        type: "success",
        message: "API key created successfully.",
      });

      await onRefresh?.();
    } catch (actionError) {
      setFeedback({
        type: "error",
        message:
          actionError instanceof Error
            ? actionError.message
            : "Unable to create API key.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateWebhook = async (
    payload: WebhookCreatePayload,
  ) => {
    if (!onCreateWebhook) {
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const result =
        await onCreateWebhook(payload);

      setCreateWebhookOpen(false);

      if (result.signingSecret) {
        setOneTimeSecret({
          title: "Webhook signing secret",
          secret: result.signingSecret,
        });
      }

      setFeedback({
        type: "success",
        message: "Webhook registered successfully.",
      });

      await onRefresh?.();
    } catch (actionError) {
      setFeedback({
        type: "error",
        message:
          actionError instanceof Error
            ? actionError.message
            : "Unable to register webhook.",
      });
    } finally {
      setSaving(false);
    }
  };

  const requestConfirmation = (
    title: string,
    description: string,
    confirmLabel: string,
    action: () => Promise<void>,
  ) => {
    setConfirmation({
      title,
      description,
      confirmLabel,
      action,
    });
  };

  const revokeKey = (key: ApiKeyRecord) => {
    requestConfirmation(
      "Revoke API key?",
      `The credential "${key.name}" will no longer authorize API requests. Integrations using it may stop working.`,
      "Revoke key",
      async () => {
        if (!onRevokeApiKey) {
          throw new Error(
            "API key revocation is not configured.",
          );
        }

        await onRevokeApiKey(key.id);
      },
    );
  };

  const deleteKey = (key: ApiKeyRecord) => {
    requestConfirmation(
      "Delete API key?",
      `Remove "${key.name}" from the credential inventory. This action cannot be undone.`,
      "Delete key",
      async () => {
        if (!onDeleteApiKey) {
          throw new Error(
            "API key deletion is not configured.",
          );
        }

        await onDeleteApiKey(key.id);
      },
    );
  };

  const deleteWebhook = (webhook: WebhookRecord) => {
    requestConfirmation(
      "Delete webhook?",
      `The endpoint "${webhook.name}" will stop receiving subscribed events.`,
      "Delete webhook",
      async () => {
        if (!onDeleteWebhook) {
          throw new Error(
            "Webhook deletion is not configured.",
          );
        }

        await onDeleteWebhook(webhook.id);
      },
    );
  };

  const toggleWebhook = async (
    webhook: WebhookRecord,
  ) => {
    if (!onUpdateWebhook) {
      return;
    }

    await runAction(
      () =>
        onUpdateWebhook(webhook.id, {
          status:
            webhook.status === "paused"
              ? "active"
              : "paused",
        }),
      webhook.status === "paused"
        ? "Webhook resumed."
        : "Webhook paused.",
    );
  };

  const retryDelivery = async (
    delivery: WebhookDeliveryRecord,
  ) => {
    if (!onRetryDelivery) {
      return;
    }

    await runAction(
      () => onRetryDelivery(delivery.id),
      "Delivery retry requested.",
    );
  };

  const renderApiKeyRows = () => {
    if (visibleRecords.length === 0) {
      return (
        <EmptyState
          title="No API keys found"
          description="Create a scoped API credential or adjust your filters."
          action={
            canManageApiKeys &&
            onCreateApiKey ? (
              <button
                type="button"
                className="admin-primary-button"
                onClick={() =>
                  setCreateKeyOpen(true)
                }
              >
                <Plus size={16} />
                Create API key
              </button>
            ) : undefined
          }
        />
      );
    }

    return (
      <div className="admin-table-scroll">
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Credential</th>
              <th>Environment</th>
              <th>Permissions</th>
              <th>Last used</th>
              <th>Expiration</th>
              <th>Status</th>
              <th>
                <span className="sr-only">
                  Actions
                </span>
              </th>
            </tr>
          </thead>

          <tbody>
            {(visibleRecords as ApiKeyRecord[]).map(
              (key) => (
                <tr key={key.id}>
                  <td>
                    <div className="admin-credential-cell">
                      <span className="admin-table-icon">
                        <KeyRound size={17} />
                      </span>

                      <span>
                        <strong>{key.name}</strong>
                        <small>
                          {key.keyPrefix}••••••••
                        </small>
                      </span>
                    </div>
                  </td>

                  <td>
                    <span
                      className={`admin-environment admin-environment-${key.environment}`}
                    >
                      {ENVIRONMENT_LABELS[
                        key.environment
                      ]}
                    </span>
                  </td>

                  <td>
                    <div className="admin-scope-summary">
                      {key.scopes
                        .slice(0, 2)
                        .map((scope) => (
                          <span key={scope}>
                            {scope}
                          </span>
                        ))}

                      {key.scopes.length > 2 && (
                        <span>
                          +{key.scopes.length - 2}
                        </span>
                      )}
                    </div>
                  </td>

                  <td>
                    <span className="admin-date-cell">
                      {getRelativeTime(key.lastUsedAt)}
                    </span>
                  </td>

                  <td>
                    {formatDate(key.expiresAt)}
                  </td>

                  <td>
                    <StatusBadge
                      status={key.status}
                    />
                  </td>

                  <td>
                    <div className="admin-row-actions">
                      {key.status === "active" &&
                        canManageApiKeys &&
                        onRevokeApiKey && (
                          <button
                            type="button"
                            className="admin-icon-action"
                            title="Revoke API key"
                            aria-label={`Revoke ${key.name}`}
                            onClick={() =>
                              revokeKey(key)
                            }
                          >
                            <ShieldAlert size={16} />
                          </button>
                        )}

                      {canManageApiKeys &&
                        onDeleteApiKey && (
                          <button
                            type="button"
                            className="admin-icon-action admin-icon-danger"
                            title="Delete API key"
                            aria-label={`Delete ${key.name}`}
                            onClick={() =>
                              deleteKey(key)
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    );
  };

  const renderWebhookRows = () => {
    if (visibleRecords.length === 0) {
      return (
        <EmptyState
          title="No webhook endpoints found"
          description="Register an HTTPS endpoint to receive operational events."
          action={
            canManageWebhooks &&
            onCreateWebhook ? (
              <button
                type="button"
                className="admin-primary-button"
                onClick={() =>
                  setCreateWebhookOpen(true)
                }
              >
                <Plus size={16} />
                Register webhook
              </button>
            ) : undefined
          }
        />
      );
    }

    return (
      <div className="admin-table-scroll">
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Endpoint</th>
              <th>Subscriptions</th>
              <th>Delivery success</th>
              <th>Last delivery</th>
              <th>Status</th>
              <th>
                <span className="sr-only">
                  Actions
                </span>
              </th>
            </tr>
          </thead>

          <tbody>
            {(visibleRecords as WebhookRecord[]).map(
              (webhook) => (
                <tr key={webhook.id}>
                  <td>
                    <div className="admin-credential-cell">
                      <span className="admin-table-icon">
                        <Webhook size={17} />
                      </span>

                      <span>
                        <strong>
                          {webhook.name}
                        </strong>

                        <small className="admin-endpoint-url">
                          {webhook.endpointUrl}
                        </small>
                      </span>
                    </div>
                  </td>

                  <td>
                    <span className="admin-subscription-count">
                      {webhook.subscribedEvents.length}
                      {" "}events
                    </span>
                  </td>

                  <td>
                    {formatPercentage(
                      webhook.successRate,
                    )}
                  </td>

                  <td>
                    <div className="admin-last-delivery">
                      <span>
                        {getRelativeTime(
                          webhook.lastDeliveryAt,
                        )}
                      </span>

                      {webhook.lastDeliveryStatus && (
                        <StatusBadge
                          status={
                            webhook.lastDeliveryStatus
                          }
                        />
                      )}
                    </div>
                  </td>

                  <td>
                    <StatusBadge
                      status={webhook.status}
                    />
                  </td>

                  <td>
                    <div className="admin-row-actions">
                      {canManageWebhooks &&
                        onUpdateWebhook && (
                          <button
                            type="button"
                            className="admin-icon-action"
                            title={
                              webhook.status === "paused"
                                ? "Resume webhook"
                                : "Pause webhook"
                            }
                            aria-label={
                              webhook.status === "paused"
                                ? `Resume ${webhook.name}`
                                : `Pause ${webhook.name}`
                            }
                            onClick={() =>
                              void toggleWebhook(webhook)
                            }
                            disabled={
                              webhook.status === "disabled"
                            }
                          >
                            {webhook.status === "paused" ? (
                              <Activity size={16} />
                            ) : (
                              <Clock3 size={16} />
                            )}
                          </button>
                        )}

                      <button
                        type="button"
                        className="admin-icon-action"
                        title="View endpoint details"
                        aria-label={`View ${webhook.name} details`}
                        onClick={() =>
                          setSelectedDelivery(null)
                        }
                      >
                        <ExternalLink size={16} />
                      </button>

                      {canManageWebhooks &&
                        onDeleteWebhook && (
                          <button
                            type="button"
                            className="admin-icon-action admin-icon-danger"
                            title="Delete webhook"
                            aria-label={`Delete ${webhook.name}`}
                            onClick={() =>
                              deleteWebhook(webhook)
                            }
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                    </div>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
    );
  };

  const renderDeliveryRows = () => {
    if (visibleRecords.length === 0) {
      return (
        <EmptyState
          title="No delivery attempts found"
          description="Webhook delivery attempts will appear here when events are dispatched."
        />
      );
    }

    return (
      <div className="admin-table-scroll">
        <table className="admin-data-table">
          <thead>
            <tr>
              <th>Event</th>
              <th>Webhook</th>
              <th>Attempted</th>
              <th>HTTP response</th>
              <th>Duration</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {(visibleRecords as WebhookDeliveryRecord[]).map(
              (delivery) => {
                const webhook = webhooks.find(
                  (item) =>
                    item.id === delivery.webhookId,
                );

                return (
                  <tr key={delivery.id}>
                    <td>
                      <strong className="admin-event-name">
                        {delivery.eventType}
                      </strong>
                    </td>

                    <td>
                      {webhook?.name ?? "Unknown endpoint"}
                    </td>

                    <td>
                      {formatDate(
                        delivery.attemptedAt,
                      )}
                    </td>

                    <td>
                      {delivery.responseCode ?? "—"}
                    </td>

                    <td>
                      {delivery.durationMs !== undefined
                        ? `${delivery.durationMs} ms`
                        : "—"}
                    </td>

                    <td>
                      <StatusBadge
                        status={delivery.status}
                      />
                    </td>

                    <td>
                      {delivery.status === "failed" &&
                        canManageWebhooks &&
                        onRetryDelivery && (
                          <button
                            type="button"
                            className="admin-text-action"
                            onClick={() =>
                              void retryDelivery(delivery)
                            }
                          >
                            <RotateCcw size={14} />
                            Retry
                          </button>
                        )}

                      {delivery.status !== "failed" && (
                        <button
                          type="button"
                          className="admin-icon-action"
                          aria-label="View delivery details"
                          onClick={() =>
                            setSelectedDelivery(delivery)
                          }
                        >
                          <Eye size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              },
            )}
          </tbody>
        </table>
      </div>
    );
  };

  const activeCount =
    activeTab === "api-keys"
      ? activeApiKeys.length
      : activeTab === "webhooks"
        ? activeWebhooks.length
        : deliveries.length;

  return (
    <div className="admin-page admin-api-webhooks-page">
      <header className="admin-page-header">
        <div>
          <div className="admin-breadcrumb">
            <span>Administration</span>
            <ChevronRight size={14} />
            <span>Developer access</span>
          </div>

          <h1>API keys and webhooks</h1>

          <p>
            Manage integration credentials, event
            subscriptions and webhook delivery
            operations across your organization.
          </p>
        </div>

        <div className="admin-page-header-actions">
          <button
            type="button"
            className="admin-secondary-button"
            onClick={() => void onRefresh?.()}
            disabled={isLoading}
          >
            <RefreshCw
              size={16}
              className={
                isLoading
                  ? "admin-spin"
                  : undefined
              }
            />

            Refresh
          </button>

          {activeTab === "api-keys" &&
            canManageApiKeys &&
            onCreateApiKey && (
              <button
                type="button"
                className="admin-primary-button"
                onClick={() =>
                  setCreateKeyOpen(true)
                }
              >
                <Plus size={17} />
                Create API key
              </button>
            )}

          {activeTab === "webhooks" &&
            canManageWebhooks &&
            onCreateWebhook && (
              <button
                type="button"
                className="admin-primary-button"
                onClick={() =>
                  setCreateWebhookOpen(true)
                }
              >
                <Plus size={17} />
                Register webhook
              </button>
            )}
        </div>
      </header>

      <FeedbackBanner
        feedback={feedback}
        onDismiss={() => setFeedback(null)}
      />

      {error && (
        <div
          className="admin-feedback admin-feedback-error"
          role="alert"
        >
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      <section className="admin-security-metrics">
        <MetricCard
          label="Active API keys"
          value={activeApiKeys.length}
          description={`${apiKeys.length} total credentials`}
          icon={KeyRound}
        />

        <MetricCard
          label="Active webhooks"
          value={activeWebhooks.length}
          description={`${webhooks.length} registered endpoints`}
          icon={Webhook}
        />

        <MetricCard
          label="Failed deliveries"
          value={failedDeliveries.length}
          description="Recorded failed attempts"
          icon={AlertCircle}
        />

        <MetricCard
          label="Delivery attempts"
          value={deliveries.length}
          description="Available delivery records"
          icon={Activity}
        />
      </section>

      <section className="admin-security-guidance">
        <div className="admin-guidance-icon">
          <ShieldCheck size={20} />
        </div>

        <div>
          <strong>
            Protect your integration credentials
          </strong>

          <p>
            Use least-privilege scopes, rotate
            credentials regularly, store secrets in
            an approved vault and verify webhook
            signatures before processing events.
          </p>
        </div>

        <span className="admin-guidance-label">
          SECURITY PRACTICE
        </span>
      </section>

      <section className="admin-data-panel">
        <div className="admin-data-panel-header">
          <div className="admin-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={
                activeTab === "api-keys"
              }
              className={
                activeTab === "api-keys"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setActiveTab("api-keys")
              }
            >
              <KeyRound size={16} />
              API keys
              <span>{apiKeys.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={
                activeTab === "webhooks"
              }
              className={
                activeTab === "webhooks"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setActiveTab("webhooks")
              }
            >
              <Webhook size={16} />
              Webhooks
              <span>{webhooks.length}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={
                activeTab === "deliveries"
              }
              className={
                activeTab === "deliveries"
                  ? "active"
                  : ""
              }
              onClick={() =>
                setActiveTab("deliveries")
              }
            >
              <Activity size={16} />
              Deliveries
              <span>{deliveries.length}</span>
            </button>
          </div>

          <div className="admin-data-toolbar">
            <label
              className="admin-search-field"
              htmlFor="admin-integration-search"
            >
              <Search size={16} />

              <input
                id="admin-integration-search"
                value={searchQuery}
                onChange={(event) =>
                  setSearchQuery(
                    event.target.value,
                  )
                }
                placeholder="Search integrations..."
              />
            </label>

            {activeTab === "api-keys" && (
              <select
                value={environmentFilter}
                onChange={(event) =>
                  setEnvironmentFilter(
                    event.target.value,
                  )
                }
                aria-label="Filter by environment"
              >
                <option value="all">
                  All environments
                </option>

                <option value="production">
                  Production
                </option>

                <option value="sandbox">
                  Sandbox
                </option>

                <option value="development">
                  Development
                </option>
              </select>
            )}

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
              aria-label="Filter by status"
            >
              <option value="all">
                All statuses
              </option>

              {activeTab === "api-keys" ? (
                <>
                  <option value="active">
                    Active
                  </option>

                  <option value="expired">
                    Expired
                  </option>

                  <option value="revoked">
                    Revoked
                  </option>
                </>
              ) : activeTab === "webhooks" ? (
                <>
                  <option value="active">
                    Active
                  </option>

                  <option value="paused">
                    Paused
                  </option>

                  <option value="failing">
                    Failing
                  </option>

                  <option value="disabled">
                    Disabled
                  </option>
                </>
              ) : (
                <>
                  <option value="delivered">
                    Delivered
                  </option>

                  <option value="failed">
                    Failed
                  </option>

                  <option value="pending">
                    Pending
                  </option>
                </>
              )}
            </select>
          </div>
        </div>

        {isLoading ? (
          <div className="admin-loading-state">
            <LoaderCircle
              size={25}
              className="admin-spin"
            />

            <span>
              Loading integration records...
            </span>
          </div>
        ) : (
          <>
            {activeTab === "api-keys" &&
              renderApiKeyRows()}

            {activeTab === "webhooks" &&
              renderWebhookRows()}

            {activeTab === "deliveries" &&
              renderDeliveryRows()}
          </>
        )}

        <footer className="admin-table-footer">
          <span>
            Showing{" "}
            {currentRecords.length === 0
              ? 0
              : (page - 1) * pageSize + 1}
            {" "}–{" "}
            {Math.min(
              page * pageSize,
              currentRecords.length,
            )}
            {" "}of {currentRecords.length}
            {" "}{activeTab.replace("-", " ")}
          </span>

          <div className="admin-pagination">
            <button
              type="button"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() =>
                setPage((current) =>
                  Math.max(1, current - 1),
                )
              }
            >
              <ChevronLeft size={17} />
            </button>

            <span>
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              aria-label="Next page"
              disabled={page >= totalPages}
              onClick={() =>
                setPage((current) =>
                  Math.min(
                    totalPages,
                    current + 1,
                  ),
                )
              }
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </footer>
      </section>

      <section className="admin-api-documentation">
        <div>
          <span className="admin-documentation-icon">
            <CircleHelp size={20} />
          </span>

          <div>
            <h3>Integration implementation guidance</h3>

            <p>
              Review authentication, request signing,
              rate limits, retries, idempotency and
              event delivery contracts before
              connecting external systems.
            </p>
          </div>
        </div>

        <a
          href="/docs/api/openapi-overview"
          target="_blank"
          rel="noreferrer"
        >
          API documentation
          <ExternalLink size={15} />
        </a>
      </section>

      <CreateApiKeyModal
        isOpen={createKeyOpen}
        isSaving={saving}
        onClose={() => setCreateKeyOpen(false)}
        onSubmit={handleCreateApiKey}
      />

      <CreateWebhookModal
        isOpen={createWebhookOpen}
        isSaving={saving}
        onClose={() =>
          setCreateWebhookOpen(false)
        }
        onSubmit={handleCreateWebhook}
      />

      <OneTimeSecretModal
        secret={oneTimeSecret?.secret ?? null}
        title={
          oneTimeSecret?.title ??
          "New integration secret"
        }
        onClose={() => setOneTimeSecret(null)}
      />

      {confirmation && (
        <ConfirmationModal
          title={confirmation.title}
          description={confirmation.description}
          confirmLabel={
            confirmation.confirmLabel
          }
          isLoading={saving}
          onCancel={() =>
            setConfirmation(null)
          }
          onConfirm={() =>
            runAction(
              confirmation.action,
              "The requested change was completed.",
            )
          }
        />
      )}

      {selectedDelivery && (
        <div className="admin-modal-backdrop">
          <section
            className="admin-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delivery-details-title"
          >
            <header className="admin-modal-header">
              <div>
                <h2 id="delivery-details-title">
                  Delivery details
                </h2>

                <p>
                  Recorded webhook delivery attempt
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedDelivery(null)
                }
                aria-label="Close delivery details"
              >
                <X size={19} />
              </button>
            </header>

            <dl className="admin-delivery-details">
              <div>
                <dt>Delivery ID</dt>
                <dd>{selectedDelivery.id}</dd>
              </div>

              <div>
                <dt>Event</dt>
                <dd>
                  {selectedDelivery.eventType}
                </dd>
              </div>

              <div>
                <dt>Attempt</dt>
                <dd>
                  {selectedDelivery.attemptNumber}
                </dd>
              </div>

              <div>
                <dt>Attempted at</dt>
                <dd>
                  {formatDate(
                    selectedDelivery.attemptedAt,
                  )}
                </dd>
              </div>

              <div>
                <dt>Response code</dt>
                <dd>
                  {selectedDelivery.responseCode ?? "—"}
                </dd>
              </div>

              <div>
                <dt>Duration</dt>
                <dd>
                  {selectedDelivery.durationMs !== undefined
                    ? `${selectedDelivery.durationMs} ms`
                    : "—"}
                </dd>
              </div>

              <div>
                <dt>Status</dt>
                <dd>
                  <StatusBadge
                    status={selectedDelivery.status}
                  />
                </dd>
              </div>
            </dl>

            <footer className="admin-modal-actions">
              {selectedDelivery.status === "failed" &&
                canManageWebhooks &&
                onRetryDelivery && (
                  <button
                    type="button"
                    className="admin-primary-button"
                    onClick={() => {
                      const delivery =
                        selectedDelivery;

                      setSelectedDelivery(null);
                      void retryDelivery(delivery);
                    }}
                  >
                    <RotateCcw size={16} />
                    Retry delivery
                  </button>
                )}

              <button
                type="button"
                className="admin-secondary-button"
                onClick={() =>
                  setSelectedDelivery(null)
                }
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
