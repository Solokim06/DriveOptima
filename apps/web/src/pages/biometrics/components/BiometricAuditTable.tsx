import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock3,
  FileSearch,
  Fingerprint,
  ShieldAlert,
  UserRound,
  XCircle,
} from "lucide-react";

export type BiometricAuditStatus =
  | "success"
  | "failed"
  | "pending_review"
  | "cancelled";

export type BiometricAuditEventType =
  | "identity_verification"
  | "liveness_check"
  | "consent_granted"
  | "consent_withdrawn"
  | "manual_review"
  | "access_denied"
  | string;

export interface BiometricAuditRow {
  id: string;
  eventType: BiometricAuditEventType;
  status: BiometricAuditStatus;
  subjectReference: string;
  actorName: string;
  occurredAt: string;
  reference?: string;
  source?: string;
  reviewStatus?: "not_required" | "pending" | "approved" | "rejected";
}

interface BiometricAuditTableProps {
  rows: BiometricAuditRow[];
  isLoading: boolean;
  emptyMessage?: string;
}

const EVENT_LABELS: Record<string, string> = {
  identity_verification: "Identity verification",
  liveness_check: "Liveness check",
  consent_granted: "Consent granted",
  consent_withdrawn: "Consent withdrawn",
  manual_review: "Manual review",
  access_denied: "Access denied",
};

const STATUS_CONFIG: Record<
  BiometricAuditStatus,
  {
    label: string;
    className: string;
    Icon: typeof CheckCircle2;
  }
> = {
  success: {
    label: "Successful",
    className:
      "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/40 dark:text-emerald-400 dark:ring-emerald-500/20",
    Icon: CheckCircle2,
  },
  failed: {
    label: "Failed",
    className:
      "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950/40 dark:text-red-400 dark:ring-red-500/20",
    Icon: XCircle,
  },
  pending_review: {
    label: "Pending review",
    className:
      "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-950/40 dark:text-amber-400 dark:ring-amber-500/20",
    Icon: Clock3,
  },
  cancelled: {
    label: "Cancelled",
    className:
      "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-600/30",
    Icon: AlertCircle,
  },
};

function formatDateTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getEventLabel(eventType: string): string {
  return EVENT_LABELS[eventType] ?? eventType.replaceAll("_", " ");
}

function StatusBadge({ status }: { status: BiometricAuditStatus }) {
  const config = STATUS_CONFIG[status];
  const Icon = config.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${config.className}`}
    >
      <Icon size={13} aria-hidden="true" />
      {config.label}
    </span>
  );
}

function ReviewIndicator({
  status,
}: {
  status: BiometricAuditRow["reviewStatus"];
}) {
  if (!status || status === "not_required") {
    return <span className="text-xs text-slate-400">Not required</span>;
  }

  const labels = {
    pending: "Awaiting review",
    approved: "Approved",
    rejected: "Rejected",
    not_required: "Not required",
  };

  const styles = {
    pending:
      "text-amber-700 dark:text-amber-400",
    approved:
      "text-emerald-700 dark:text-emerald-400",
    rejected:
      "text-red-700 dark:text-red-400",
    not_required:
      "text-slate-400",
  };

  return (
    <span className={`text-xs font-medium ${styles[status]}`}>
      {labels[status]}
    </span>
  );
}

function LoadingRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, index) => (
        <tr
          key={`biometric-loading-${index}`}
          className="animate-pulse border-b border-slate-100 last:border-0 dark:border-slate-800"
        >
          {Array.from({ length: 6 }).map((__, cellIndex) => (
            <td key={cellIndex} className="px-5 py-5">
              <div className="h-4 w-full max-w-32 rounded bg-slate-200 dark:bg-slate-700" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <tr>
      <td colSpan={6} className="px-5 py-16 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
          <FileSearch size={23} aria-hidden="true" />
        </div>
        <p className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-200">
          No audit records found
        </p>
        <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
          {message}
        </p>
      </td>
    </tr>
  );
}

export default function BiometricAuditTable({
  rows,
  isLoading,
  emptyMessage = "There are no audit events to display.",
}: BiometricAuditTableProps) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[1050px] border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60">
            <th
              scope="col"
              className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Event
            </th>
            <th
              scope="col"
              className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Subject
            </th>
            <th
              scope="col"
              className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Initiated by
            </th>
            <th
              scope="col"
              className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Outcome
            </th>
            <th
              scope="col"
              className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Review
            </th>
            <th
              scope="col"
              className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Date and time
            </th>
          </tr>
        </thead>

        <tbody>
          {isLoading ? (
            <LoadingRows />
          ) : rows.length === 0 ? (
            <EmptyState message={emptyMessage} />
          ) : (
            rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/70 dark:border-slate-800 dark:hover:bg-slate-800/30"
              >
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                      {row.eventType === "liveness_check" ? (
                        <Activity size={17} aria-hidden="true" />
                      ) : row.eventType === "access_denied" ? (
                        <ShieldAlert size={17} aria-hidden="true" />
                      ) : row.eventType.startsWith("consent_") ? (
                        <Fingerprint size={17} aria-hidden="true" />
                      ) : (
                        <Fingerprint size={17} aria-hidden="true" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <p className="text-sm font-semibold capitalize text-slate-800 dark:text-slate-200">
                        {getEventLabel(row.eventType)}
                      </p>
                      {row.reference && (
                        <p className="mt-1 max-w-48 truncate font-mono text-xs text-slate-400">
                          Ref: {row.reference}
                        </p>
                      )}
                    </div>
                  </div>
                </td>

                <td className="px-5 py-4">
                  <div className="max-w-48">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                      {row.subjectReference || "Unspecified"}
                    </p>
                    {row.source && (
                      <p className="mt-1 truncate text-xs text-slate-400">
                        {row.source}
                      </p>
                    )}
                  </div>
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      <UserRound size={15} aria-hidden="true" />
                    </span>
                    <span className="max-w-40 truncate text-sm text-slate-700 dark:text-slate-300">
                      {row.actorName || "System"}
                    </span>
                  </div>
                </td>

                <td className="px-5 py-4">
                  <StatusBadge status={row.status} />
                </td>

                <td className="px-5 py-4">
                  <ReviewIndicator status={row.reviewStatus} />
                </td>

                <td className="px-5 py-4">
                  <time
                    dateTime={row.occurredAt}
                    className="whitespace-nowrap text-sm text-slate-600 dark:text-slate-400"
                  >
                    {formatDateTime(row.occurredAt)}
                  </time>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="flex items-center gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-400 dark:border-slate-800">
        <ShieldAlert size={14} aria-hidden="true" />
        This table contains audit metadata only. Biometric source captures and
        reusable templates are intentionally excluded.
      </div>
    </div>
  );
}
