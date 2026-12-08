import {
  FormEvent,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  Info,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Webhook,
  X,
} from "lucide-react";

export type WebhookDeliveryMode =
  | "at_least_once"
  | "at_most_once";

export type WebhookEventCategory =
  | "fleet"
  | "drivers"
  | "logistics"
  | "telematics"
  | "maintenance"
  | "safety"
  | "finance"
  | "organizations"
  | "system";

export interface WebhookEventDefinition {
  id: string;
  name: string;
  description: string;
  category: WebhookEventCategory;
  deprecated?: boolean;
}

export interface WebhookConfiguration {
  id?: string;
  name: string;
  description?: string;
  endpointUrl: string;
  subscribedEvents: string[];
  isActive: boolean;
  deliveryMode: WebhookDeliveryMode;
  timeoutSeconds: number;
  maxAttempts: number;
  initialRetryDelaySeconds: number;
  maximumRetryDelaySeconds: number;
  signingSecret?: string;
  customHeaders?: Record<string, string>;
}

export interface WebhookFormModalProps {
  open: boolean;
  mode?: "create" | "edit";
  initialValue?: Partial<WebhookConfiguration>;
  availableEvents: WebhookEventDefinition[];
  isSubmitting?: boolean;
  error?: string | null;
  canManage?: boolean;
  onClose: () => void;
  onSubmit: (
    configuration: WebhookConfiguration,
  ) => Promise<void> | void;
  onTestEndpoint?: (
    endpointUrl: string,
  ) => Promise<void>;
}

interface FormErrors {
  name?: string;
  endpointUrl?: string;
  subscribedEvents?: string;
  timeoutSeconds?: string;
  maxAttempts?: string;
  initialRetryDelaySeconds?: string;
  maximumRetryDelaySeconds?: string;
  signingSecret?: string;
}

const DEFAULT_CONFIGURATION: WebhookConfiguration = {
  name: "",
  description: "",
  endpointUrl: "",
  subscribedEvents: [],
  isActive: true,
  deliveryMode: "at_least_once",
  timeoutSeconds: 15,
  maxAttempts: 8,
  initialRetryDelaySeconds: 5,
  maximumRetryDelaySeconds: 3600,
  signingSecret: "",
  customHeaders: {},
};

const CATEGORY_LABELS: Record<
  WebhookEventCategory,
  string
> = {
  fleet: "Fleet management",
  drivers: "Drivers and workforce",
  logistics: "Logistics and shipments",
  telematics: "Telematics and IoT",
  maintenance: "Maintenance",
  safety: "Safety and compliance",
  finance: "Finance and billing",
  organizations: "Organizations",
  system: "Platform events",
};

function isValidHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

function normalizeHeaderName(
  value: string,
): string {
  return value.trim().toLowerCase();
}

function validateHeaders(
  headers: Record<string, string>,
): string | undefined {
  const reservedHeaders = new Set([
    "authorization",
    "host",
    "content-length",
    "connection",
    "transfer-encoding",
    "cookie",
    "set-cookie",
    "x-webhook-signature",
    "x-webhook-timestamp",
    "x-webhook-id",
    "x-webhook-event",
  ]);

  for (const [name, value] of Object.entries(headers)) {
    const normalized = normalizeHeaderName(name);

    if (!/^[!#$%&'*+\-.^_`|~0-9a-z]+$/i.test(name)) {
      return `Invalid HTTP header name: ${name}`;
    }

    if (reservedHeaders.has(normalized)) {
      return `${name} is reserved and cannot be customized.`;
    }

    if (/[\r\n]/.test(value)) {
      return `Header "${name}" contains invalid line breaks.`;
    }

    if (value.length > 2048) {
      return `Header "${name}" exceeds the allowed length.`;
    }
  }

  return undefined;
}

function validateConfiguration(
  configuration: WebhookConfiguration,
): FormErrors {
  const errors: FormErrors = {};

  const name = configuration.name.trim();

  if (!name) {
    errors.name = "Webhook name is required.";
  } else if (name.length > 100) {
    errors.name =
      "Webhook name must not exceed 100 characters.";
  }

  if (!configuration.endpointUrl.trim()) {
    errors.endpointUrl = "Endpoint URL is required.";
  } else if (
    !isValidHttpsUrl(
      configuration.endpointUrl.trim(),
    )
  ) {
    errors.endpointUrl =
      "Enter a valid HTTPS endpoint without embedded credentials.";
  }

  if (configuration.subscribedEvents.length === 0) {
    errors.subscribedEvents =
      "Select at least one event.";
  }

  if (
    !Number.isInteger(configuration.timeoutSeconds) ||
    configuration.timeoutSeconds < 3 ||
    configuration.timeoutSeconds > 120
  ) {
    errors.timeoutSeconds =
      "Timeout must be between 3 and 120 seconds.";
  }

  if (
    !Number.isInteger(configuration.maxAttempts) ||
    configuration.maxAttempts < 1 ||
    configuration.maxAttempts > 25
  ) {
    errors.maxAttempts =
      "Maximum attempts must be between 1 and 25.";
  }

  if (
    !Number.isInteger(
      configuration.initialRetryDelaySeconds,
    ) ||
    configuration.initialRetryDelaySeconds < 1 ||
    configuration.initialRetryDelaySeconds > 3600
  ) {
    errors.initialRetryDelaySeconds =
      "Initial retry delay must be between 1 and 3,600 seconds.";
  }

  if (
    !Number.isInteger(
      configuration.maximumRetryDelaySeconds,
    ) ||
    configuration.maximumRetryDelaySeconds <
      configuration.initialRetryDelaySeconds ||
    configuration.maximumRetryDelaySeconds > 86_400
  ) {
    errors.maximumRetryDelaySeconds =
      "Maximum retry delay must be greater than or equal to the initial delay and no more than 86,400 seconds.";
  }

  const headerError = validateHeaders(
    configuration.customHeaders ?? {},
  );

  if (headerError) {
    errors.signingSecret = headerError;
  }

  return errors;
}

function buildInitialConfiguration(
  initialValue?: Partial<WebhookConfiguration>,
): WebhookConfiguration {
  return {
    ...DEFAULT_CONFIGURATION,
    ...initialValue,
    subscribedEvents:
      initialValue?.subscribedEvents
        ? [...initialValue.subscribedEvents]
        : [],
    customHeaders: {
      ...(initialValue?.customHeaders ?? {}),
    },
  };
}

export default function WebhookFormModal({
  open,
  mode = "create",
  initialValue,
  availableEvents,
  isSubmitting = false,
  error = null,
  canManage = true,
  onClose,
  onSubmit,
  onTestEndpoint,
}: WebhookFormModalProps) {
  const generatedId = useId();

  const [configuration, setConfiguration] =
    useState<WebhookConfiguration>(() =>
      buildInitialConfiguration(initialValue),
    );

  const [errors, setErrors] =
    useState<FormErrors>({});

  const [showSecret, setShowSecret] =
    useState(false);

  const [expandedCategories, setExpandedCategories] =
    useState<Set<WebhookEventCategory>>(
      () => new Set(["fleet", "logistics"]),
    );

  const [customHeaderName, setCustomHeaderName] =
    useState("");

  const [customHeaderValue, setCustomHeaderValue] =
    useState("");

  const [showAdvanced, setShowAdvanced] =
    useState(false);

  const [testing, setTesting] =
    useState(false);

  const [testMessage, setTestMessage] =
    useState<string | null>(null);

  const [localSubmitError, setLocalSubmitError] =
    useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    setConfiguration(
      buildInitialConfiguration(initialValue),
    );

    setErrors({});
    setShowSecret(false);
    setTestMessage(null);
    setLocalSubmitError(null);
    setShowAdvanced(false);
  }, [open, initialValue]);

  const groupedEvents = useMemo(() => {
    const groups = new Map<
      WebhookEventCategory,
      WebhookEventDefinition[]
    >();

    for (const event of availableEvents) {
      const existing =
        groups.get(event.category) ?? [];

      existing.push(event);
      groups.set(event.category, existing);
    }

    return Array.from(groups.entries());
  }, [availableEvents]);

  if (!open) {
    return null;
  }

  const updateField = <
    K extends keyof WebhookConfiguration,
  >(
    field: K,
    value: WebhookConfiguration[K],
  ) => {
    setConfiguration((current) => ({
      ...current,
      [field]: value,
    }));

    setErrors((current) => ({
      ...current,
      [field]: undefined,
    }));
  };

  const toggleEvent = (eventId: string) => {
    setConfiguration((current) => {
      const selected = new Set(
        current.subscribedEvents,
      );

      if (selected.has(eventId)) {
        selected.delete(eventId);
      } else {
        selected.add(eventId);
      }

      return {
        ...current,
        subscribedEvents: Array.from(selected),
      };
    });

    setErrors((current) => ({
      ...current,
      subscribedEvents: undefined,
    }));
  };

  const toggleCategory = (
    category: WebhookEventCategory,
  ) => {
    setExpandedCategories((current) => {
      const next = new Set(current);

      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }

      return next;
    });
  };

  const toggleCategoryEvents = (
    categoryEvents: WebhookEventDefinition[],
  ) => {
    const selectable = categoryEvents.filter(
      (event) => !event.deprecated,
    );

    const allSelected =
      selectable.length > 0 &&
      selectable.every((event) =>
        configuration.subscribedEvents.includes(
          event.id,
        ),
      );

    setConfiguration((current) => {
      const selected = new Set(
        current.subscribedEvents,
      );

      for (const event of selectable) {
        if (allSelected) {
          selected.delete(event.id);
        } else {
          selected.add(event.id);
        }
      }

      return {
        ...current,
        subscribedEvents: Array.from(selected),
      };
    });
  };

  const addCustomHeader = () => {
    const name = customHeaderName.trim();
    const value = customHeaderValue.trim();

    if (!name || !value) {
      setLocalSubmitError(
        "Both custom header name and value are required.",
      );
      return;
    }

    const nextHeaders = {
      ...(configuration.customHeaders ?? {}),
      [name]: value,
    };

    const headerError =
      validateHeaders(nextHeaders);

    if (headerError) {
      setLocalSubmitError(headerError);
      return;
    }

    if (
      Object.keys(nextHeaders).length > 20
    ) {
      setLocalSubmitError(
        "A maximum of 20 custom headers is allowed.",
      );
      return;
    }

    setConfiguration((current) => ({
      ...current,
      customHeaders: nextHeaders,
    }));

    setCustomHeaderName("");
    setCustomHeaderValue("");
    setLocalSubmitError(null);
  };

  const removeCustomHeader = (name: string) => {
    setConfiguration((current) => {
      const next = {
        ...(current.customHeaders ?? {}),
      };

      delete next[name];

      return {
        ...current,
        customHeaders: next,
      };
    });
  };

  const handleTestEndpoint = async () => {
    if (!onTestEndpoint || testing) return;

    const endpoint = configuration.endpointUrl.trim();

    if (!isValidHttpsUrl(endpoint)) {
      setErrors((current) => ({
        ...current,
        endpointUrl:
          "A valid HTTPS endpoint is required before testing.",
      }));
      return;
    }

    setTesting(true);
    setTestMessage(null);
    setLocalSubmitError(null);

    try {
      await onTestEndpoint(endpoint);
      setTestMessage(
        "Endpoint test request completed successfully.",
      );
    } catch (testError) {
      setLocalSubmitError(
        testError instanceof Error
          ? testError.message
          : "Endpoint test failed.",
      );
    } finally {
      setTesting(false);
    }
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!canManage || isSubmitting) return;

    setLocalSubmitError(null);
    setTestMessage(null);

    const normalized: WebhookConfiguration = {
      ...configuration,
      name: configuration.name.trim(),
      description:
        configuration.description?.trim() || undefined,
      endpointUrl:
        configuration.endpointUrl.trim(),
      subscribedEvents: Array.from(
        new Set(configuration.subscribedEvents),
      ),
      customHeaders: {
        ...(configuration.customHeaders ?? {}),
      },
    };

    const validationErrors =
      validateConfiguration(normalized);

    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    try {
      await onSubmit(normalized);
    } catch (submitError) {
      setLocalSubmitError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to save webhook configuration.",
      );
    }
  };

  const selectedCount =
    configuration.subscribedEvents.length;

  const canEditSecret =
    mode === "create" ||
    !initialValue?.signingSecret;

  return (
    <div
      className="webhook-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !isSubmitting &&
          !testing
        ) {
          onClose();
        }
      }}
    >
      <section
        className="webhook-form-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${generatedId}-title`}
      >
        <header className="webhook-modal-header">
          <div className="webhook-modal-heading-icon">
            <Webhook size={21} />
          </div>

          <div>
            <span>DEVELOPER INTEGRATIONS</span>
            <h2 id={`${generatedId}-title`}>
              {mode === "create"
                ? "Create webhook"
                : "Edit webhook"}
            </h2>
            <p>
              Configure a secure event destination for
              external integrations.
            </p>
          </div>

          <button
            type="button"
            aria-label="Close webhook form"
            onClick={onClose}
            disabled={isSubmitting || testing}
          >
            <X size={20} />
          </button>
        </header>

        <form
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="webhook-modal-body">
            {(error || localSubmitError) && (
              <div
                className="webhook-form-error"
                role="alert"
              >
                <AlertCircle size={17} />
                <span>
                  {localSubmitError || error}
                </span>
              </div>
            )}

            {testMessage && (
              <div
                className="webhook-form-success"
                role="status"
              >
                <Check size={17} />
                {testMessage}
              </div>
            )}

            <section className="webhook-form-section">
              <div className="webhook-section-heading">
                <div>
                  <h3>Endpoint details</h3>
                  <p>
                    Identify the destination that will
                    receive webhook events.
                  </p>
                </div>
              </div>

              <div className="webhook-form-grid">
                <label
                  className="webhook-field webhook-field-full"
                  htmlFor={`${generatedId}-name`}
                >
                  <span>
                    Webhook name <i>*</i>
                  </span>

                  <input
                    id={`${generatedId}-name`}
                    type="text"
                    maxLength={100}
                    value={configuration.name}
                    placeholder="e.g. Fleet operations integration"
                    disabled={!canManage || isSubmitting}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    aria-invalid={Boolean(errors.name)}
                  />

                  {errors.name && (
                    <small className="webhook-field-error">
                      {errors.name}
                    </small>
                  )}
                </label>

                <label
                  className="webhook-field webhook-field-full"
                  htmlFor={`${generatedId}-description`}
                >
                  <span>Description</span>

                  <textarea
                    id={`${generatedId}-description`}
                    rows={2}
                    maxLength={500}
                    value={configuration.description ?? ""}
                    placeholder="Describe what this integration does..."
                    disabled={!canManage || isSubmitting}
                    onChange={(event) =>
                      updateField(
                        "description",
                        event.target.value,
                      )
                    }
                  />

                  <small>
                    {(configuration.description ?? "").length}/500
                    characters
                  </small>
                </label>

                <label
                  className="webhook-field webhook-field-full"
                  htmlFor={`${generatedId}-endpoint`}
                >
                  <span>
                    HTTPS endpoint URL <i>*</i>
                  </span>

                  <div className="webhook-input-with-icon">
                    <Globe size={16} />

                    <input
                      id={`${generatedId}-endpoint`}
                      type="url"
                      autoComplete="url"
                      value={configuration.endpointUrl}
                      placeholder="https://api.example.com/webhooks/driveoptima"
                      disabled={!canManage || isSubmitting}
                      onChange={(event) =>
                        updateField(
                          "endpointUrl",
                          event.target.value,
                        )
                      }
                      aria-invalid={Boolean(
                        errors.endpointUrl,
                      )}
                    />
                  </div>

                  {errors.endpointUrl && (
                    <small className="webhook-field-error">
                      {errors.endpointUrl}
                    </small>
                  )}

                  <small>
                    HTTPS is required. Private, loopback,
                    link-local and internal destinations must
                    also be blocked by server-side SSRF controls.
                  </small>
                </label>
              </div>

              <div className="webhook-active-toggle">
                <span>
                  <strong>Enable webhook</strong>
                  <small>
                    When disabled, new delivery attempts
                    will not be scheduled.
                  </small>
                </span>

                <input
                  type="checkbox"
                  checked={configuration.isActive}
                  disabled={!canManage || isSubmitting}
                  onChange={(event) =>
                    updateField(
                      "isActive",
                      event.target.checked,
                    )
                  }
                  aria-label="Enable webhook"
                />
              </div>
            </section>

            <section className="webhook-form-section">
              <div className="webhook-section-heading">
                <div>
                  <h3>Event subscriptions</h3>
                  <p>
                    Select the events that should trigger
                    outbound deliveries.
                  </p>
                </div>

                <span className="webhook-selected-count">
                  {selectedCount} selected
                </span>
              </div>

              {errors.subscribedEvents && (
                <div className="webhook-inline-error">
                  <AlertCircle size={15} />
                  {errors.subscribedEvents}
                </div>
              )}

              <div className="webhook-event-groups">
                {groupedEvents.map(
                  ([category, events]) => {
                    const selectable = events.filter(
                      (event) => !event.deprecated,
                    );

                    const selectedInCategory =
                      selectable.filter((event) =>
                        configuration.subscribedEvents.includes(
                          event.id,
                        ),
                      ).length;

                    const expanded =
                      expandedCategories.has(category);

                    return (
                      <section
                        className="webhook-event-category"
                        key={category}
                      >
                        <header>
                          <button
                            type="button"
                            className="webhook-category-expand"
                            onClick={() =>
                              toggleCategory(category)
                            }
                            aria-expanded={expanded}
                          >
                            {expanded ? (
                              <ChevronDown size={16} />
                            ) : (
                              <ChevronDown
                                size={16}
                                className="webhook-chevron-collapsed"
                              />
                            )}

                            <strong>
                              {CATEGORY_LABELS[category]}
                            </strong>

                            <small>
                              {selectedInCategory}/
                              {selectable.length}
                            </small>
                          </button>

                          <button
                            type="button"
                            className="webhook-select-category"
                            onClick={() =>
                              toggleCategoryEvents(events)
                            }
                            disabled={
                              !canManage ||
                              isSubmitting ||
                              selectable.length === 0
                            }
                          >
                            {selectedInCategory ===
                            selectable.length
                              ? "Clear"
                              : "Select all"}
                          </button>
                        </header>

                        {expanded && (
                          <div className="webhook-event-list">
                            {events.map((event) => (
                              <label
                                className={`webhook-event-option ${
                                  event.deprecated
                                    ? "webhook-event-deprecated"
                                    : ""
                                }`}
                                key={event.id}
                              >
                                <input
                                  type="checkbox"
                                  checked={configuration.subscribedEvents.includes(
                                    event.id,
                                  )}
                                  disabled={
                                    !canManage ||
                                    isSubmitting ||
                                    Boolean(event.deprecated)
                                  }
                                  onChange={() =>
                                    toggleEvent(event.id)
                                  }
                                />

                                <span>
                                  <strong>
                                    {event.name}
                                  </strong>
                                  <small>
                                    {event.description}
                                  </small>
                                  {event.deprecated && (
                                    <em>Deprecated</em>
                                  )}
                                </span>
                              </label>
                            ))}
                          </div>
                        )}
                      </section>
                    );
                  },
                )}
              </div>
            </section>

            <section className="webhook-form-section">
              <div className="webhook-section-heading">
                <div>
                  <h3>Delivery security</h3>
                  <p>
                    Configure payload signing and delivery
                    behavior.
                  </p>
                </div>
              </div>

              <div className="webhook-security-card">
                <div className="webhook-security-card-icon">
                  <LockKeyhole size={19} />
                </div>

                <div className="webhook-security-card-content">
                  <strong>Webhook signing secret</strong>

                  <p>
                    Use a unique secret to verify webhook
                    signatures. Secrets must be stored and
                    rotated securely by the server.
                  </p>

                  <label
                    className="webhook-field"
                    htmlFor={`${generatedId}-secret`}
                  >
                    <span>
                      {mode === "edit"
                        ? "Replace signing secret"
                        : "Signing secret"}
                    </span>

                    <div className="webhook-secret-input">
                      <input
                        id={`${generatedId}-secret`}
                        type={showSecret ? "text" : "password"}
                        autoComplete="new-password"
                        value={
                          configuration.signingSecret ?? ""
                        }
                        placeholder={
                          mode === "edit"
                            ? "Leave blank to keep the existing secret"
                            : "Enter a securely generated secret"
                        }
                        disabled={
                          !canManage ||
                          isSubmitting ||
                          !canEditSecret
                        }
                        onChange={(event) =>
                          updateField(
                            "signingSecret",
                            event.target.value,
                          )
                        }
                      />

                      <button
                        type="button"
                        aria-label={
                          showSecret
                            ? "Hide signing secret"
                            : "Show signing secret"
                        }
                        onClick={() =>
                          setShowSecret((value) => !value)
                        }
                      >
                        {showSecret ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>

                    {errors.signingSecret && (
                      <small className="webhook-field-error">
                        {errors.signingSecret}
                      </small>
                    )}
                  </label>

                  <small className="webhook-security-hint">
                    <ShieldCheck size={13} />
                    Never expose signing secrets in logs,
                    URLs, analytics or client-side storage.
                  </small>
                </div>
              </div>

              <div className="webhook-form-grid">
                <label
                  className="webhook-field"
                  htmlFor={`${generatedId}-delivery-mode`}
                >
                  <span>Delivery guarantee</span>

                  <select
                    id={`${generatedId}-delivery-mode`}
                    value={configuration.deliveryMode}
                    disabled={!canManage || isSubmitting}
                    onChange={(event) =>
                      updateField(
                        "deliveryMode",
                        event.target.value as WebhookDeliveryMode,
                      )
                    }
                  >
                    <option value="at_least_once">
                      At least once
                    </option>
                    <option value="at_most_once">
                      At most once
                    </option>
                  </select>

                  <small>
                    At-least-once delivery can produce
                    duplicates. Consumers should be idempotent.
                  </small>
                </label>

                <label
                  className="webhook-field"
                  htmlFor={`${generatedId}-timeout`}
                >
                  <span>Request timeout (seconds)</span>

                  <input
                    id={`${generatedId}-timeout`}
                    type="number"
                    min={3}
                    max={120}
                    step={1}
                    value={configuration.timeoutSeconds}
                    disabled={!canManage || isSubmitting}
                    onChange={(event) =>
                      updateField(
                        "timeoutSeconds",
                        Number(event.target.value),
                      )
                    }
                  />

                  {errors.timeoutSeconds && (
                    <small className="webhook-field-error">
                      {errors.timeoutSeconds}
                    </small>
                  )}
                </label>
              </div>

              <button
                type="button"
                className="webhook-advanced-toggle"
                aria-expanded={showAdvanced}
                onClick={() =>
                  setShowAdvanced((value) => !value)
                }
              >
                Advanced delivery settings
                <ChevronDown
                  size={16}
                  className={
                    showAdvanced
                      ? "webhook-chevron-open"
                      : ""
                  }
                />
              </button>

              {showAdvanced && (
                <div className="webhook-advanced-panel">
                  <div className="webhook-form-grid">
                    <label
                      className="webhook-field"
                      htmlFor={`${generatedId}-attempts`}
                    >
                      <span>Maximum delivery attempts</span>

                      <input
                        id={`${generatedId}-attempts`}
                        type="number"
                        min={1}
                        max={25}
                        step={1}
                        value={configuration.maxAttempts}
                        disabled={!canManage || isSubmitting}
                        onChange={(event) =>
                          updateField(
                            "maxAttempts",
                            Number(event.target.value),
                          )
                        }
                      />

                      {errors.maxAttempts && (
                        <small className="webhook-field-error">
                          {errors.maxAttempts}
                        </small>
                      )}
                    </label>

                    <label
                      className="webhook-field"
                      htmlFor={`${generatedId}-initial-retry`}
                    >
                      <span>
                        Initial retry delay (seconds)
                      </span>

                      <input
                        id={`${generatedId}-initial-retry`}
                        type="number"
                        min={1}
                        max={3600}
                        step={1}
                        value={
                          configuration.initialRetryDelaySeconds
                        }
                        disabled={!canManage || isSubmitting}
                        onChange={(event) =>
                          updateField(
                            "initialRetryDelaySeconds",
                            Number(event.target.value),
                          )
                        }
                      />

                      {errors.initialRetryDelaySeconds && (
                        <small className="webhook-field-error">
                          {errors.initialRetryDelaySeconds}
                        </small>
                      )}
                    </label>

                    <label
                      className="webhook-field"
                      htmlFor={`${generatedId}-maximum-retry`}
                    >
                      <span>
                        Maximum retry delay (seconds)
                      </span>

                      <input
                        id={`${generatedId}-maximum-retry`}
                        type="number"
                        min={1}
                        max={86400}
                        step={1}
                        value={
                          configuration.maximumRetryDelaySeconds
                        }
                        disabled={!canManage || isSubmitting}
                        onChange={(event) =>
                          updateField(
                            "maximumRetryDelaySeconds",
                            Number(event.target.value),
                          )
                        }
                      />

                      {errors.maximumRetryDelaySeconds && (
                        <small className="webhook-field-error">
                          {errors.maximumRetryDelaySeconds}
                        </small>
                      )}
                    </label>
                  </div>

                  <div className="webhook-custom-headers">
                    <div>
                      <strong>Custom HTTP headers</strong>
                      <small>
                        Optional integration-specific headers.
                        Do not use this for credentials.
                      </small>
                    </div>

                    <div className="webhook-header-input-row">
                      <input
                        type="text"
                        value={customHeaderName}
                        placeholder="Header name"
                        disabled={!canManage || isSubmitting}
                        onChange={(event) =>
                          setCustomHeaderName(event.target.value)
                        }
                        aria-label="Custom header name"
                      />

                      <input
                        type="text"
                        value={customHeaderValue}
                        placeholder="Header value"
                        disabled={!canManage || isSubmitting}
                        onChange={(event) =>
                          setCustomHeaderValue(event.target.value)
                        }
                        aria-label="Custom header value"
                      />

                      <button
                        type="button"
                        onClick={addCustomHeader}
                        disabled={!canManage || isSubmitting}
                      >
                        Add
                      </button>
                    </div>

                    {Object.entries(
                      configuration.customHeaders ?? {},
                    ).map(([name, value]) => (
                      <div
                        className="webhook-custom-header-item"
                        key={name}
                      >
                        <span>
                          <strong>{name}</strong>
                          <small>
                            {value.length > 24
                              ? `${value.slice(0, 24)}…`
                              : value}
                          </small>
                        </span>

                        <button
                          type="button"
                          aria-label={`Remove header ${name}`}
                          disabled={!canManage || isSubmitting}
                          onClick={() =>
                            removeCustomHeader(name)
                          }
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <div className="webhook-form-notice">
              <Info size={17} />
              <p>
                Webhook endpoints must be validated against
                private and reserved IP ranges on the server,
                including after DNS resolution and redirects.
                Sign payloads, use delivery IDs, enforce
                replay protection and maintain delivery logs.
              </p>
            </div>
          </div>

          <footer className="webhook-modal-footer">
            <div className="webhook-footer-left">
              {onTestEndpoint && (
                <button
                  type="button"
                  className="webhook-test-button"
                  onClick={() =>
                    void handleTestEndpoint()
                  }
                  disabled={
                    !canManage ||
                    testing ||
                    isSubmitting
                  }
                >
                  {testing ? (
                    <LoaderCircle
                      size={16}
                      className="webhook-spinner"
                    />
                  ) : (
                    <RefreshCw size={16} />
                  )}
                  Test endpoint
                </button>
              )}
            </div>

            <div className="webhook-footer-actions">
              <button
                type="button"
                className="webhook-cancel-button"
                onClick={onClose}
                disabled={isSubmitting || testing}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="webhook-submit-button"
                disabled={
                  !canManage ||
                  isSubmitting ||
                  testing
                }
              >
                {isSubmitting ? (
                  <LoaderCircle
                    size={16}
                    className="webhook-spinner"
                  />
                ) : (
                  <Check size={16} />
                )}

                {isSubmitting
                  ? "Saving..."
                  : mode === "create"
                    ? "Create webhook"
                    : "Save changes"}
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>
  );
}
