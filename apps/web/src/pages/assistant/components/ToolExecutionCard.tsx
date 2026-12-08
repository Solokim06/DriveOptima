import { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  Code2,
  ExternalLink,
  Eye,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
  Wrench,
  XCircle,
} from "lucide-react";
import type { AssistantToolExecution } from "../hooks/useAssistantChat";

export interface ToolExecutionCardProps {
  execution: AssistantToolExecution;
  compact?: boolean;
  initiallyExpanded?: boolean;
  onViewDetails?: (execution: AssistantToolExecution) => void;
}

type ExecutionStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "blocked"
  | "approval_required"
  | "cancelled";

interface StatusPresentation {
  label: string;
  className: string;
  icon: typeof CheckCircle2;
}

const STATUS_PRESENTATION: Record<
  ExecutionStatus,
  StatusPresentation
> = {
  pending: {
    label: "Queued",
    className: "is-pending",
    icon: Clock3,
  },
  running: {
    label: "Running",
    className: "is-running",
    icon: LoaderCircle,
  },
  completed: {
    label: "Completed",
    className: "is-completed",
    icon: CheckCircle2,
  },
  failed: {
    label: "Failed",
    className: "is-failed",
    icon: XCircle,
  },
  blocked: {
    label: "Blocked",
    className: "is-blocked",
    icon: LockKeyhole,
  },
  approval_required: {
    label: "Approval required",
    className: "is-approval-required",
    icon: ShieldCheck,
  },
  cancelled: {
    label: "Cancelled",
    className: "is-cancelled",
    icon: AlertCircle,
  },
};

const SENSITIVE_KEY_PATTERN =
  /(password|secret|token|api.?key|authorization|credential|private.?key|access.?key|refresh.?token)/i;

function normalizeStatus(
  status: string,
): ExecutionStatus {
  const normalized = status.toLowerCase().replace(/[\s-]+/g, "_");

  if (
    normalized === "pending" ||
    normalized === "queued"
  ) {
    return "pending";
  }

  if (
    normalized === "running" ||
    normalized === "in_progress"
  ) {
    return "running";
  }

  if (
    normalized === "completed" ||
    normalized === "success" ||
    normalized === "succeeded"
  ) {
    return "completed";
  }

  if (
    normalized === "failed" ||
    normalized === "error"
  ) {
    return "failed";
  }

  if (
    normalized === "blocked" ||
    normalized === "rejected"
  ) {
    return "blocked";
  }

  if (
    normalized === "approval_required" ||
    normalized === "awaiting_approval"
  ) {
    return "approval_required";
  }

  if (
    normalized === "cancelled" ||
    normalized === "canceled"
  ) {
    return "cancelled";
  }

  return "failed";
}

function formatDuration(
  durationMs?: number,
): string | null {
  if (
    typeof durationMs !== "number" ||
    !Number.isFinite(durationMs) ||
    durationMs < 0
  ) {
    return null;
  }

  if (durationMs < 1_000) {
    return `${Math.round(durationMs)} ms`;
  }

  return `${(durationMs / 1_000).toFixed(2)} s`;
}

function formatExecutionTime(
  value?: string,
): string | null {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

/**
 * Removes sensitive fields before displaying structured tool data.
 * This is presentation-layer protection only. The server must also
 * redact secrets before persisting or transmitting execution results.
 */
function redactSensitiveData(
  value: unknown,
  depth = 0,
): unknown {
  if (depth > 6) {
    return "[Maximum display depth reached]";
  }

  if (Array.isArray(value)) {
    return value
      .slice(0, 30)
      .map((item) =>
        redactSensitiveData(item, depth + 1),
      );
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(
      value as Record<string, unknown>,
    ).slice(0, 50);

    return Object.fromEntries(
      entries.map(([key, item]) => [
        key,
        SENSITIVE_KEY_PATTERN.test(key)
          ? "[REDACTED]"
          : redactSensitiveData(item, depth + 1),
      ]),
    );
  }

  if (typeof value === "string") {
    return value.length > 2_000
      ? `${value.slice(0, 2_000)}…`
      : value;
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean" ||
    value === null
  ) {
    return value;
  }

  return String(value);
}

function formatStructuredValue(
  value: unknown,
): string {
  const safeValue = redactSensitiveData(value);

  try {
    return JSON.stringify(safeValue, null, 2);
  } catch {
    return "Execution details are unavailable.";
  }
}

function getToolLabel(
  toolName: string,
): string {
  return toolName
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (character) =>
      character.toUpperCase(),
    );
}

export default function ToolExecutionCard({
  execution,
  compact = false,
  initiallyExpanded = false,
  onViewDetails,
}: ToolExecutionCardProps) {
  const [expanded, setExpanded] =
    useState(initiallyExpanded);

  const status = normalizeStatus(execution.status);

  const presentation =
    STATUS_PRESENTATION[status];

  const StatusIcon = presentation.icon;

  const duration = formatDuration(
    execution.durationMs,
  );

  const executionTime = formatExecutionTime(
    execution.startedAt,
  );

  const inputDetails = useMemo(
    () => formatStructuredValue(execution.input),
    [execution.input],
  );

  const outputDetails = useMemo(
    () => formatStructuredValue(execution.output),
    [execution.output],
  );

  const hasInput =
    execution.input !== undefined &&
    execution.input !== null;

  const hasOutput =
    execution.output !== undefined &&
    execution.output !== null;

  const hasDetails =
    hasInput ||
    hasOutput ||
    Boolean(execution.error) ||
    Boolean(execution.description);

  return (
    <article
      className={[
        "assistant-tool-execution",
        presentation.className,
        compact ? "is-compact" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={`${getToolLabel(execution.toolName)}: ${presentation.label}`}
    >
      <button
        type="button"
        className="assistant-tool-execution-header"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        disabled={!hasDetails && !onViewDetails}
      >
        <span className="assistant-tool-icon">
          <Wrench size={17} />
        </span>

        <span className="assistant-tool-main">
          <strong>
            {getToolLabel(execution.toolName)}
          </strong>

          <span className="assistant-tool-meta">
            {executionTime && (
              <span>{executionTime}</span>
            )}

            {duration && (
              <span>
                <Clock3 size={12} />
                {duration}
              </span>
            )}
          </span>
        </span>

        <span
          className={[
            "assistant-tool-status",
            presentation.className,
          ].join(" ")}
        >
          <StatusIcon
            size={13}
            className={
              status === "running"
                ? "assistant-tool-spinner"
                : ""
            }
          />
          {presentation.label}
        </span>

        {expanded ? (
          <ChevronUp size={16} />
        ) : (
          <ChevronDown size={16} />
        )}
      </button>

      {execution.description && (
        <p className="assistant-tool-description">
          {execution.description}
        </p>
      )}

      {status === "approval_required" && (
        <div className="assistant-tool-notice is-approval">
          <ShieldCheck size={15} />
          <span>
            This action requires explicit authorization
            before execution. It has not been approved
            by this status alone.
          </span>
        </div>
      )}

      {status === "blocked" && (
        <div className="assistant-tool-notice is-blocked">
          <LockKeyhole size={15} />
          <span>
            Execution was blocked by a security or
            permission control.
          </span>
        </div>
      )}

      {status === "failed" && execution.error && (
        <div className="assistant-tool-notice is-error">
          <AlertTriangle size={15} />
          <span>{execution.error}</span>
        </div>
      )}

      {expanded && (
        <div className="assistant-tool-execution-details">
          {hasInput && (
            <section className="assistant-tool-detail-section">
              <h4>
                <Code2 size={14} />
                Tool input
              </h4>

              <pre>
                <code>{inputDetails}</code>
              </pre>
            </section>
          )}

          {hasOutput && (
            <section className="assistant-tool-detail-section">
              <h4>
                <Eye size={14} />
                Execution result
              </h4>

              <pre>
                <code>{outputDetails}</code>
              </pre>
            </section>
          )}

          {execution.error && status !== "failed" && (
            <section className="assistant-tool-detail-section">
              <h4>
                <AlertCircle size={14} />
                Execution message
              </h4>

              <p className="assistant-tool-error-text">
                {execution.error}
              </p>
            </section>
          )}

          {onViewDetails && (
            <button
              type="button"
              className="assistant-tool-view-details"
              onClick={(event) => {
                event.stopPropagation();
                onViewDetails(execution);
              }}
            >
              View execution record
              <ExternalLink size={13} />
            </button>
          )}
        </div>
      )}
    </article>
  );
}
