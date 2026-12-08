import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  Activity,
  AlertTriangle,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  Filter,
  History,
  Loader2,
  MessageSquare,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Target,
  User,
  UserCheck,
  X,
} from "lucide-react";

export type CoachingSessionStatus =
  | "draft"
  | "scheduled"
  | "in_progress"
  | "awaiting_acknowledgement"
  | "completed"
  | "cancelled";

export type CoachingPriority =
  | "low"
  | "normal"
  | "high"
  | "urgent";

export type CoachingCategory =
  | "safe_driving"
  | "speed_management"
  | "harsh_braking"
  | "fuel_efficiency"
  | "route_compliance"
  | "fatigue_management"
  | "customer_service"
  | "vehicle_care"
  | "regulatory_compliance"
  | "general";

export type CoachingActionStatus =
  | "not_started"
  | "in_progress"
  | "completed"
  | "blocked"
  | "cancelled";

export interface CoachingActionItem {
  id: string;
  title: string;
  description?: string | null;
  dueDate?: string | null;
  status: CoachingActionStatus;
  completedAt?: string | null;
  completionNote?: string | null;
  assignedTo?: string | null;
}

export interface CoachingNote {
  id: string;
  driverId: string;
  title: string;
  category: CoachingCategory;
  status: CoachingSessionStatus;
  priority: CoachingPriority;

  observation: string;
  discussion?: string | null;
  agreedActions?: string | null;
  outcome?: string | null;

  coachName: string;
  coachId?: string | null;

  scheduledAt?: string | null;
  completedAt?: string | null;
  followUpDate?: string | null;

  createdAt: string;
  updatedAt?: string | null;

  driverAcknowledgedAt?: string | null;
  driverAcknowledgementNote?: string | null;

  actions: CoachingActionItem[];
  tags?: string[];
}

export interface CoachingNotesPanelProps {
  driverId: string;
  driverName?: string | undefined;

  canCreate?: boolean;
  canEdit?: boolean;
  canAcknowledge?: boolean;

  isReadOnly?: boolean;

  onSessionCreated?: (session: CoachingNote) => void;
  onSessionUpdated?: (session: CoachingNote) => void;
}

type CoachingFilter =
  | "all"
  | "open"
  | "scheduled"
  | "completed"
  | "follow_up_required";

const API_BASE = (
  import.meta.env["VITE_API_BASE_URL"] as string | undefined
)?.replace(/\/+$/, "") || "/api/v1";

const CATEGORY_OPTIONS: {
  value: CoachingCategory;
  label: string;
}[] = [
  { value: "safe_driving", label: "Safe driving" },
  { value: "speed_management", label: "Speed management" },
  { value: "harsh_braking", label: "Braking behaviour" },
  { value: "fuel_efficiency", label: "Fuel efficiency" },
  { value: "route_compliance", label: "Route compliance" },
  { value: "fatigue_management", label: "Fatigue management" },
  { value: "customer_service", label: "Customer service" },
  { value: "vehicle_care", label: "Vehicle care" },
  { value: "regulatory_compliance", label: "Regulatory compliance" },
  { value: "general", label: "General development" },
];

const PRIORITY_OPTIONS: {
  value: CoachingPriority;
  label: string;
}[] = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

interface CoachingFormState {
  title: string;
  category: CoachingCategory;
  priority: CoachingPriority;
  observation: string;
  discussion: string;
  agreedActions: string;
  followUpDate: string;
  scheduledAt: string;
  actionItems: {
    title: string;
    description: string;
    dueDate: string;
  }[];
}

const EMPTY_FORM: CoachingFormState = {
  title: "",
  category: "safe_driving",
  priority: "normal",
  observation: "",
  discussion: "",
  agreedActions: "",
  followUpDate: "",
  scheduledAt: "",
  actionItems: [],
};

function formatDate(value?: string | null): string {
  if (!value) return "Not scheduled";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value?: string | null): string {
  if (!value) return "Not recorded";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getCategoryLabel(category: CoachingCategory): string {
  return (
    CATEGORY_OPTIONS.find((option) => option.value === category)
      ?.label || category.replace(/_/g, " ")
  );
}

function getStatusLabel(status: CoachingSessionStatus): string {
  const labels: Record<CoachingSessionStatus, string> = {
    draft: "Draft",
    scheduled: "Scheduled",
    in_progress: "In progress",
    awaiting_acknowledgement: "Awaiting acknowledgement",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return labels[status];
}

function getStatusClass(status: CoachingSessionStatus): string {
  const classes: Record<CoachingSessionStatus, string> = {
    draft: "bg-slate-100 text-slate-600",
    scheduled: "bg-indigo-50 text-indigo-700",
    in_progress: "bg-sky-50 text-sky-700",
    awaiting_acknowledgement: "bg-amber-50 text-amber-700",
    completed: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-rose-50 text-rose-700",
  };

  return classes[status];
}

function getPriorityClass(priority: CoachingPriority): string {
  const classes: Record<CoachingPriority, string> = {
    low: "bg-slate-100 text-slate-600",
    normal: "bg-sky-50 text-sky-700",
    high: "bg-amber-50 text-amber-700",
    urgent: "bg-rose-50 text-rose-700",
  };

  return classes[priority];
}

function getActionStatusLabel(
  status: CoachingActionStatus,
): string {
  const labels: Record<CoachingActionStatus, string> = {
    not_started: "Not started",
    in_progress: "In progress",
    completed: "Completed",
    blocked: "Blocked",
    cancelled: "Cancelled",
  };

  return labels[status];
}

function normalizeCoachingNotes(
  payload: unknown,
): CoachingNote[] {
  if (Array.isArray(payload)) {
    return payload as CoachingNote[];
  }

  if (
    payload &&
    typeof payload === "object" &&
    "items" in payload &&
    Array.isArray((payload as { items: unknown }).items)
  ) {
    return (payload as { items: CoachingNote[] }).items;
  }

  return [];
}

async function requestJson<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(
    `${API_BASE}/drivers/${encodeURIComponent(
      (endpoint.split("/")[0] ?? ""),
    )}`,
    {
      ...options,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(options.body
          ? { "Content-Type": "application/json" }
          : {}),
        ...options.headers,
      },
    },
  );

  const contentType = response.headers.get("content-type") || "";

  const payload: unknown = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const errorPayload = payload as {
      detail?: string;
      message?: string;
    } | null;

    throw new Error(
      errorPayload?.detail ||
        errorPayload?.message ||
        `Request failed (${response.status}).`,
    );
  }

  if (
    payload &&
    typeof payload === "object" &&
    "data" in payload
  ) {
    return (payload as { data: T }).data;
  }

  return payload as T;
}

function useCoachingNotes(driverId: string) {
  const [notes, setNotes] = useState<CoachingNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNotes = useCallback(
    async (silent = false) => {
      if (!driverId) {
        setNotes([]);
        setIsLoading(false);
        return;
      }

      silent ? setIsRefreshing(true) : setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `${API_BASE}/drivers/${encodeURIComponent(
            driverId,
          )}/coaching-notes`,
          {
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
          },
        );

        const contentType =
          response.headers.get("content-type") || "";

        const payload: unknown = contentType.includes(
          "application/json",
        )
          ? await response.json()
          : null;

        if (!response.ok) {
          const apiError = payload as {
            detail?: string;
            message?: string;
          } | null;

          throw new Error(
            apiError?.detail ||
              apiError?.message ||
              `Unable to load coaching notes (${response.status}).`,
          );
        }

        const envelope = payload as {
          data?: unknown;
        } | null;

        setNotes(
          normalizeCoachingNotes(
            envelope && "data" in envelope
              ? envelope.data
              : payload,
          ),
        );
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Unable to load coaching records.",
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [driverId],
  );

  useEffect(() => {
    void fetchNotes();

    return () => {
      // No background polling is used by this panel.
    };
  }, [fetchNotes]);

  const createNote = useCallback(
    async (
      form: CoachingFormState,
    ): Promise<CoachingNote> => {
      const response = await fetch(
        `${API_BASE}/drivers/${encodeURIComponent(
          driverId,
        )}/coaching-notes`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: form.title.trim(),
            category: form.category,
            priority: form.priority,
            observation: form.observation.trim(),
            discussion: form.discussion.trim() || null,
            agreedActions: form.agreedActions.trim() || null,
            followUpDate: form.followUpDate || null,
            scheduledAt: form.scheduledAt || null,
            actions: form.actionItems
              .filter((item) => item.title.trim())
              .map((item) => ({
                title: item.title.trim(),
                description: item.description.trim() || null,
                dueDate: item.dueDate || null,
                status: "not_started",
              })),
          }),
        },
      );

      const payload: unknown =
        response.headers
          .get("content-type")
          ?.includes("application/json")
          ? await response.json()
          : null;

      if (!response.ok) {
        const apiError = payload as {
          detail?: string;
          message?: string;
        } | null;

        throw new Error(
          apiError?.detail ||
            apiError?.message ||
            "Unable to create the coaching session.",
        );
      }

      const result =
        payload &&
        typeof payload === "object" &&
        "data" in payload
          ? (payload as { data: CoachingNote }).data
          : (payload as CoachingNote);

      setNotes((current) => [result, ...current]);

      return result;
    },
    [driverId],
  );

  const acknowledgeNote = useCallback(
    async (
      noteId: string,
      acknowledgementNote: string,
    ) => {
      const response = await fetch(
        `${API_BASE}/drivers/${encodeURIComponent(
          driverId,
        )}/coaching-notes/${encodeURIComponent(
          noteId,
        )}/acknowledge`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            acknowledgementNote:
              acknowledgementNote.trim() || null,
          }),
        },
      );

      const payload: unknown =
        response.headers
          .get("content-type")
          ?.includes("application/json")
          ? await response.json()
          : null;

      if (!response.ok) {
        const apiError = payload as {
          detail?: string;
          message?: string;
        } | null;

        throw new Error(
          apiError?.detail ||
            apiError?.message ||
            "Unable to acknowledge this coaching session.",
        );
      }

      const result =
        payload &&
        typeof payload === "object" &&
        "data" in payload
          ? (payload as { data: CoachingNote }).data
          : (payload as CoachingNote);

      setNotes((current) =>
        current.map((note) =>
          note.id === noteId ? result : note,
        ),
      );

      return result;
    },
    [driverId],
  );

  const updateAction = useCallback(
    async (
      noteId: string,
      actionId: string,
      status: CoachingActionStatus,
      completionNote?: string,
    ) => {
      const response = await fetch(
        `${API_BASE}/drivers/${encodeURIComponent(
          driverId,
        )}/coaching-notes/${encodeURIComponent(
          noteId,
        )}/actions/${encodeURIComponent(actionId)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status,
            completionNote: completionNote || null,
          }),
        },
      );

      const payload: unknown =
        response.headers
          .get("content-type")
          ?.includes("application/json")
          ? await response.json()
          : null;

      if (!response.ok) {
        const apiError = payload as {
          detail?: string;
          message?: string;
        } | null;

        throw new Error(
          apiError?.detail ||
            apiError?.message ||
            "Unable to update the coaching action.",
        );
      }

      const result =
        payload &&
        typeof payload === "object" &&
        "data" in payload
          ? (payload as { data: CoachingNote }).data
          : (payload as CoachingNote);

      setNotes((current) =>
        current.map((note) =>
          note.id === noteId ? result : note,
        ),
      );

      return result;
    },
    [driverId],
  );

  return {
    notes,
    isLoading,
    isRefreshing,
    error,
    refresh: fetchNotes,
    createNote,
    acknowledgeNote,
    updateAction,
  };
}

function CoachingComposer({
  driverName,
  onClose,
  onSubmit,
  isSaving,
}: {
  driverName?: string | undefined;
  onClose: () => void;
  onSubmit: (
    form: CoachingFormState,
  ) => Promise<void>;
  isSaving: boolean;
}) {
  const [form, setForm] =
    useState<CoachingFormState>(EMPTY_FORM);

  const [validationError, setValidationError] =
    useState<string | null>(null);

  const updateField = <K extends keyof CoachingFormState>(
    field: K,
    value: CoachingFormState[K],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const addActionItem = () => {
    setForm((current) => ({
      ...current,
      actionItems: [
        ...current.actionItems,
        {
          title: "",
          description: "",
          dueDate: "",
        },
      ],
    }));
  };

  const updateActionItem = (
    index: number,
    field: "title" | "description" | "dueDate",
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      actionItems: current.actionItems.map(
        (item, itemIndex) =>
          itemIndex === index
            ? { ...item, [field]: value }
            : item,
      ),
    }));
  };

  const removeActionItem = (index: number) => {
    setForm((current) => ({
      ...current,
      actionItems: current.actionItems.filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    }));
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setValidationError(null);

    if (!form.title.trim()) {
      setValidationError(
        "Enter a title for this coaching session.",
      );
      return;
    }

    if (!form.observation.trim()) {
      setValidationError(
        "Describe the observation or performance concern.",
      );
      return;
    }

    try {
      await onSubmit(form);
    } catch (submitError) {
      setValidationError(
        submitError instanceof Error
          ? submitError.message
          : "Unable to save the coaching session.",
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="coaching-composer-title"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
          <div>
            <h2
              id="coaching-composer-title"
              className="text-base font-semibold text-slate-950"
            >
              Create coaching session
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {driverName
                ? `Prepare a development plan for ${driverName}.`
                : "Create a structured driver development record."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close coaching form"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="coaching-title"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Session title *
              </label>

              <input
                id="coaching-title"
                value={form.title}
                onChange={(event) =>
                  updateField("title", event.target.value)
                }
                maxLength={160}
                required
                placeholder="e.g. Defensive driving improvement"
                className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="coaching-category"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Coaching category
              </label>

              <select
                id="coaching-category"
                value={form.category}
                onChange={(event) =>
                  updateField(
                    "category",
                    event.target.value as CoachingCategory,
                  )
                }
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-slate-400"
              >
                {CATEGORY_OPTIONS.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="coaching-priority"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Priority
              </label>

              <select
                id="coaching-priority"
                value={form.priority}
                onChange={(event) =>
                  updateField(
                    "priority",
                    event.target.value as CoachingPriority,
                  )
                }
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-slate-400"
              >
                {PRIORITY_OPTIONS.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="coaching-observation"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Observation and context *
            </label>

            <textarea
              id="coaching-observation"
              value={form.observation}
              onChange={(event) =>
                updateField("observation", event.target.value)
              }
              required
              rows={4}
              maxLength={5000}
              placeholder="Record the specific observation, relevant evidence, context and impact. Avoid unsupported assumptions."
              className="w-full resize-y rounded-xl border border-slate-200 p-3 text-sm leading-6 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />

            <p className="mt-1 text-right text-[10px] text-slate-400">
              {form.observation.length}/5000
            </p>
          </div>

          <div>
            <label
              htmlFor="coaching-discussion"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Discussion and driver feedback
            </label>

            <textarea
              id="coaching-discussion"
              value={form.discussion}
              onChange={(event) =>
                updateField("discussion", event.target.value)
              }
              rows={3}
              maxLength={5000}
              placeholder="Document the driver's perspective, contributing factors and discussion outcomes."
              className="w-full resize-y rounded-xl border border-slate-200 p-3 text-sm leading-6 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="coaching-agreed-actions"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Agreed improvement plan
            </label>

            <textarea
              id="coaching-agreed-actions"
              value={form.agreedActions}
              onChange={(event) =>
                updateField("agreedActions", event.target.value)
              }
              rows={3}
              maxLength={5000}
              placeholder="Describe the expected improvement, support required and how progress will be assessed."
              className="w-full resize-y rounded-xl border border-slate-200 p-3 text-sm leading-6 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="coaching-scheduled"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Scheduled session
              </label>

              <input
                id="coaching-scheduled"
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(event) =>
                  updateField("scheduledAt", event.target.value)
                }
                className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
              />
            </div>

            <div>
              <label
                htmlFor="coaching-follow-up"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Follow-up date
              </label>

              <input
                id="coaching-follow-up"
                type="date"
                value={form.followUpDate}
                onChange={(event) =>
                  updateField("followUpDate", event.target.value)
                }
                className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-slate-400"
              />
            </div>
          </div>

          {/* Action plan items */}
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Action plan tasks
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Turn agreed improvements into trackable actions.
                </p>
              </div>

              <button
                type="button"
                onClick={addActionItem}
                className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Plus size={13} />
                Add task
              </button>
            </div>

            {form.actionItems.length === 0 ? (
              <div className="mt-4 rounded-lg bg-slate-50 px-4 py-5 text-center">
                <Target
                  size={20}
                  className="mx-auto text-slate-400"
                />
                <p className="mt-2 text-xs text-slate-500">
                  No individual tasks added yet.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {form.actionItems.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-slate-200 p-3"
                  >
                    <div className="flex items-start gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] font-semibold text-slate-600">
                        {index + 1}
                      </span>

                      <div className="min-w-0 flex-1 space-y-2">
                        <input
                          value={item.title}
                          onChange={(event) =>
                            updateActionItem(
                              index,
                              "title",
                              event.target.value,
                            )
                          }
                          maxLength={160}
                          placeholder="Action title"
                          className="h-10 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-400"
                        />

                        <textarea
                          value={item.description}
                          onChange={(event) =>
                            updateActionItem(
                              index,
                              "description",
                              event.target.value,
                            )
                          }
                          rows={2}
                          maxLength={1000}
                          placeholder="Task description and expected outcome"
                          className="w-full rounded-lg border border-slate-200 p-3 text-xs outline-none focus:border-slate-400"
                        />

                        <input
                          type="date"
                          value={item.dueDate}
                          onChange={(event) =>
                            updateActionItem(
                              index,
                              "dueDate",
                              event.target.value,
                            )
                          }
                          aria-label={`Task ${index + 1} due date`}
                          className="h-9 rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-slate-400"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => removeActionItem(index)}
                        aria-label={`Remove task ${index + 1}`}
                        className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {validationError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700"
            >
              {validationError}
            </div>
          )}

          <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
            <div className="flex items-start gap-2">
              <ShieldCheck
                size={15}
                className="mt-0.5 shrink-0 text-indigo-600"
              />
              <p className="text-[11px] leading-5 text-indigo-800">
                Coaching records should be factual, proportionate and
                respectful. Record relevant evidence and give the driver
                an opportunity to provide their perspective. Access and
                retention are controlled by organizational policy.
              </p>
            </div>
          </div>
        </form>

        <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            form="unused-coaching-form"
            onClick={() => {
              const formElement = document.querySelector<HTMLFormElement>(
                '[aria-labelledby="coaching-composer-title"] form',
              );
              formElement?.requestSubmit();
            }}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check size={14} />
                Create coaching session
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function ActionItemRow({
  action,
  onUpdate,
  disabled,
}: {
  action: CoachingActionItem;
  onUpdate: (
    status: CoachingActionStatus,
    completionNote?: string,
  ) => Promise<void>;
  disabled?: boolean;
}) {
  const [isUpdating, setIsUpdating] = useState(false);
  const [showCompletionNote, setShowCompletionNote] =
    useState(false);
  const [completionNote, setCompletionNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleUpdate = async (
    status: CoachingActionStatus,
  ) => {
    setIsUpdating(true);
    setError(null);

    try {
      await onUpdate(status, completionNote);
      setShowCompletionNote(false);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update this task.",
      );
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="flex min-w-0 items-start gap-2.5">
          <div
            className={`mt-0.5 rounded-lg p-1.5 ${
              action.status === "completed"
                ? "bg-emerald-50 text-emerald-600"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            {action.status === "completed" ? (
              <CheckCircle2 size={15} />
            ) : (
              <Target size={15} />
            )}
          </div>

          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-800">
              {action.title}
            </p>

            {action.description && (
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {action.description}
              </p>
            )}

            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2 py-1 text-[10px] font-semibold ${
                  action.status === "completed"
                    ? "bg-emerald-50 text-emerald-700"
                    : action.status === "blocked"
                      ? "bg-rose-50 text-rose-700"
                      : action.status === "in_progress"
                        ? "bg-sky-50 text-sky-700"
                        : "bg-slate-100 text-slate-600"
                }`}
              >
                {getActionStatusLabel(action.status)}
              </span>

              {action.dueDate && (
                <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                  <Calendar size={11} />
                  Due {formatDate(action.dueDate)}
                </span>
              )}
            </div>

            {action.completionNote && (
              <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-[11px] text-emerald-800">
                Completion note: {action.completionNote}
              </p>
            )}
          </div>
        </div>

        {!disabled && action.status !== "completed" && (
          <div className="flex shrink-0 flex-wrap gap-1.5">
            {action.status === "not_started" && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => void handleUpdate("in_progress")}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
              >
                Start
              </button>
            )}

            {action.status !== "blocked" && (
              <button
                type="button"
                disabled={isUpdating}
                onClick={() =>
                  setShowCompletionNote((current) => !current)
                }
                className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Complete
              </button>
            )}
          </div>
        )}
      </div>

      {showCompletionNote && (
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          <label className="block text-[11px] font-semibold text-slate-600">
            Completion evidence or note
          </label>

          <textarea
            value={completionNote}
            onChange={(event) =>
              setCompletionNote(event.target.value)
            }
            rows={2}
            maxLength={1000}
            placeholder="Describe the completed action and supporting evidence..."
            className="w-full rounded-lg border border-slate-200 p-2.5 text-xs outline-none focus:border-slate-400"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCompletionNote(false)}
              className="rounded-lg px-3 py-1.5 text-[10px] font-semibold text-slate-500 hover:bg-slate-100"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isUpdating}
              onClick={() => void handleUpdate("completed")}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-[10px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Confirm completion
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-[11px] text-rose-600">
          {error}
        </p>
      )}

      {isUpdating && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] text-slate-400">
          <Loader2 size={11} className="animate-spin" />
          Updating action...
        </p>
      )}
    </div>
  );
}

function CoachingSessionCard({
  note,
  canAcknowledge,
  canUpdateActions,
  onAcknowledge,
  onUpdateAction,
}: {
  note: CoachingNote;
  canAcknowledge: boolean;
  canUpdateActions: boolean;
  onAcknowledge: (
    noteId: string,
    acknowledgementNote: string,
  ) => Promise<void>;
  onUpdateAction: (
    noteId: string,
    actionId: string,
    status: CoachingActionStatus,
    completionNote?: string,
  ) => Promise<void>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showAcknowledgement, setShowAcknowledgement] =
    useState(false);
  const [acknowledgementNote, setAcknowledgementNote] =
    useState("");
  const [isAcknowledging, setIsAcknowledging] =
    useState(false);
  const [error, setError] = useState<string | null>(null);

  const completedActions = note.actions.filter(
    (action) => action.status === "completed",
  ).length;

  const totalActions = note.actions.length;

  const overdueActions = note.actions.filter(
    (action) =>
      action.dueDate &&
      action.status !== "completed" &&
      action.status !== "cancelled" &&
      new Date(action.dueDate).getTime() < Date.now(),
  ).length;

  const handleAcknowledge = async () => {
    setIsAcknowledging(true);
    setError(null);

    try {
      await onAcknowledge(
        note.id,
        acknowledgementNote,
      );

      setShowAcknowledgement(false);
    } catch (acknowledgementError) {
      setError(
        acknowledgementError instanceof Error
          ? acknowledgementError.message
          : "Unable to acknowledge this session.",
      );
    } finally {
      setIsAcknowledging(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div className="p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="flex min-w-0 items-start gap-3">
            <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
              <MessageSquareText size={18} />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  {note.title}
                </h3>

                <span
                  className={`rounded-full px-2 py-1 text-[10px] font-semibold ${getStatusClass(
                    note.status,
                  )}`}
                >
                  {getStatusLabel(note.status)}
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                {getCategoryLabel(note.category)}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <User size={11} />
                  {note.coachName}
                </span>

                <span className="inline-flex items-center gap-1">
                  <Calendar size={11} />
                  Created {formatDate(note.createdAt)}
                </span>

                {note.scheduledAt && (
                  <span className="inline-flex items-center gap-1">
                    <Clock3 size={11} />
                    {formatDateTime(note.scheduledAt)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${getPriorityClass(
                note.priority,
              )}`}
            >
              {note.priority.toUpperCase()}
            </span>

            <button
              type="button"
              onClick={() => setExpanded((current) => !current)}
              aria-expanded={expanded}
              aria-label={
                expanded
                  ? "Collapse coaching session"
                  : "Expand coaching session"
              }
              className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50"
            >
              {expanded ? (
                <ChevronDown size={15} />
              ) : (
                <ChevronRight size={15} />
              )}
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-slate-50 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Observation
          </p>

          <p className="mt-1.5 line-clamp-3 text-xs leading-5 text-slate-700">
            {note.observation}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-500">
            {totalActions > 0 && (
              <span className="inline-flex items-center gap-1">
                <ClipboardCheck size={12} />
                {completedActions}/{totalActions} actions completed
              </span>
            )}

            {note.followUpDate && (
              <span className="inline-flex items-center gap-1">
                <CalendarClock size={12} />
                Follow-up {formatDate(note.followUpDate)}
              </span>
            )}

            {overdueActions > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                <AlertTriangle size={12} />
                {overdueActions} overdue
              </span>
            )}
          </div>

          {canAcknowledge &&
            note.status === "awaiting_acknowledgement" &&
            !note.driverAcknowledgedAt && (
              <button
                type="button"
                onClick={() =>
                  setShowAcknowledgement((current) => !current)
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[10px] font-semibold text-white transition hover:bg-indigo-700"
              >
                <CheckCircle2 size={13} />
                Acknowledge
              </button>
            )}
        </div>

        {note.driverAcknowledgedAt && (
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-emerald-50 p-3">
            <UserCheck
              size={14}
              className="mt-0.5 shrink-0 text-emerald-600"
            />

            <div>
              <p className="text-[11px] font-semibold text-emerald-800">
                Acknowledged by driver
              </p>

              <p className="mt-0.5 text-[10px] text-emerald-700">
                {formatDateTime(note.driverAcknowledgedAt)}
              </p>

              {note.driverAcknowledgementNote && (
                <p className="mt-1 text-[11px] leading-5 text-emerald-800">
                  {note.driverAcknowledgementNote}
                </p>
              )}
            </div>
          </div>
        )}

        {showAcknowledgement && (
          <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
            <p className="text-xs font-semibold text-indigo-950">
              Acknowledge coaching record
            </p>

            <p className="mt-1 text-[11px] leading-5 text-indigo-800">
              Acknowledgement confirms that you have received and
              reviewed the record. It does not necessarily mean
              agreement with every observation.
            </p>

            <textarea
              value={acknowledgementNote}
              onChange={(event) =>
                setAcknowledgementNote(event.target.value)
              }
              rows={2}
              maxLength={1000}
              placeholder="Optional feedback or clarification..."
              className="mt-3 w-full rounded-lg border border-indigo-200 bg-white p-3 text-xs outline-none focus:border-indigo-400"
            />

            <div className="mt-3 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAcknowledgement(false)}
                disabled={isAcknowledging}
                className="rounded-lg px-3 py-2 text-[10px] font-semibold text-slate-600 hover:bg-white"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleAcknowledge()}
                disabled={isAcknowledging}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[10px] font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {isAcknowledging ? (
                  <Loader2
                    size={12}
                    className="animate-spin"
                  />
                ) : (
                  <Check size={12} />
                )}
                Confirm acknowledgement
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-3 text-xs text-rose-600">
            {error}
          </p>
        )}
      </div>

      {expanded && (
        <div className="space-y-5 border-t border-slate-100 bg-slate-50/50 p-5">
          {note.discussion && (
            <div>
              <h4 className="text-xs font-semibold text-slate-800">
                Discussion and driver feedback
              </h4>

              <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600">
                {note.discussion}
              </p>
            </div>
          )}

          {note.agreedActions && (
            <div>
              <h4 className="text-xs font-semibold text-slate-800">
                Agreed improvement plan
              </h4>

              <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600">
                {note.agreedActions}
              </p>
            </div>
          )}

          {note.outcome && (
            <div>
              <h4 className="text-xs font-semibold text-slate-800">
                Session outcome
              </h4>

              <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-600">
                {note.outcome}
              </p>
            </div>
          )}

          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h4 className="text-xs font-semibold text-slate-800">
                Action plan progress
              </h4>

              <span className="text-[10px] text-slate-500">
                {completedActions} of {totalActions} completed
              </span>
            </div>

            {totalActions === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-white p-4 text-center text-xs text-slate-400">
                No individual action items were recorded.
              </p>
            ) : (
              <div className="space-y-2">
                {note.actions.map((action) => (
                  <ActionItemRow
                    key={action.id}
                    action={action}
                    disabled={
                      !canUpdateActions ||
                      note.status === "cancelled"
                    }
                    onUpdate={(status, completionNote) =>
                      onUpdateAction(
                        note.id,
                        action.id,
                        status,
                        completionNote,
                      )
                    }
                  />
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Created
              </p>
              <p className="mt-1 text-xs text-slate-700">
                {formatDateTime(note.createdAt)}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Last updated
              </p>
              <p className="mt-1 text-xs text-slate-700">
                {formatDateTime(note.updatedAt)}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Completed
              </p>
              <p className="mt-1 text-xs text-slate-700">
                {formatDateTime(note.completedAt)}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Coach
              </p>
              <p className="mt-1 text-xs text-slate-700">
                {note.coachName}
              </p>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default function CoachingNotesPanel({
  driverId,
  driverName,
  canCreate = false,
  canEdit = false,
  canAcknowledge = false,
  isReadOnly = false,
  onSessionCreated,
  onSessionUpdated,
}: CoachingNotesPanelProps) {
  const {
    notes,
    isLoading,
    isRefreshing,
    error,
    refresh,
    createNote,
    acknowledgeNote,
    updateAction,
  } = useCoachingNotes(driverId);

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] =
    useState<CoachingFilter>("all");

  const [actionError, setActionError] =
    useState<string | null>(null);

  const filteredNotes = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return notes.filter((note) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          note.title,
          note.observation,
          note.coachName,
          getCategoryLabel(note.category),
        ].some((value) =>
          value.toLowerCase().includes(normalizedSearch),
        );

      let matchesFilter = true;

      switch (filter) {
        case "open":
          matchesFilter = [
            "draft",
            "in_progress",
            "awaiting_acknowledgement",
          ].includes(note.status);
          break;

        case "scheduled":
          matchesFilter = note.status === "scheduled";
          break;

        case "completed":
          matchesFilter = note.status === "completed";
          break;

        case "follow_up_required":
          matchesFilter =
            Boolean(note.followUpDate) &&
            note.status !== "completed" &&
            note.status !== "cancelled";
          break;
      }

      return matchesSearch && matchesFilter;
    });
  }, [notes, search, filter]);

  const summary = useMemo(() => {
    const open = notes.filter((note) =>
      [
        "draft",
        "scheduled",
        "in_progress",
        "awaiting_acknowledgement",
      ].includes(note.status),
    ).length;

    const completed = notes.filter(
      (note) => note.status === "completed",
    ).length;

    const followUps = notes.filter(
      (note) =>
        note.followUpDate &&
        note.status !== "completed" &&
        note.status !== "cancelled",
    ).length;

    return {
      total: notes.length,
      open,
      completed,
      followUps,
    };
  }, [notes]);

  const handleCreate = async (
    form: CoachingFormState,
  ) => {
    setIsSaving(true);
    setActionError(null);

    try {
      const created = await createNote(form);

      onSessionCreated?.(created);
      setIsComposerOpen(false);
    } catch (createError) {
      setActionError(
        createError instanceof Error
          ? createError.message
          : "Unable to create the coaching session.",
      );

      throw createError;
    } finally {
      setIsSaving(false);
    }
  };

  const handleAcknowledge = useCallback(
    async (
      noteId: string,
      acknowledgementNote: string,
    ) => {
      const updated = await acknowledgeNote(
        noteId,
        acknowledgementNote,
      );

      onSessionUpdated?.(updated);
    },
    [acknowledgeNote, onSessionUpdated],
  );

  const handleUpdateAction = useCallback(
    async (
      noteId: string,
      actionId: string,
      status: CoachingActionStatus,
      completionNote?: string,
    ) => {
      const updated = await updateAction(
        noteId,
        actionId,
        status,
        completionNote,
      );

      onSessionUpdated?.(updated);
    },
    [updateAction, onSessionUpdated],
  );

  const canCreateSession =
    canCreate && !isReadOnly;

  const canUpdateActionItems =
    canEdit && !isReadOnly;

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <MessageSquareText size={18} />
            </div>

            <div>
              <h2 className="text-base font-semibold text-slate-950">
                Coaching and development
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Structured coaching sessions, agreed actions and
                follow-up outcomes.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refresh(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={isRefreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          {canCreateSession && (
            <button
              type="button"
              onClick={() => setIsComposerOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <Plus size={15} />
              New coaching session
            </button>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Total sessions
            </span>
            <MessageSquare size={16} className="text-slate-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-950">
            {summary.total}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Open sessions
            </span>
            <Activity size={16} className="text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-sky-600">
            {summary.open}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Completed
            </span>
            <CheckCircle2 size={16} className="text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-emerald-600">
            {summary.completed}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Follow-ups
            </span>
            <CalendarClock size={16} className="text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-amber-600">
            {summary.followUps}
          </p>
        </div>
      </div>

      {isReadOnly && (
        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <ShieldCheck
            size={15}
            className="mt-0.5 text-slate-500"
          />
          <p className="text-xs leading-5 text-slate-600">
            Read-only access is enabled. Coaching records and actions
            cannot be modified from this view.
          </p>
        </div>
      )}

      {(error || actionError) && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4"
        >
          <AlertTriangle
            size={16}
            className="mt-0.5 shrink-0 text-rose-600"
          />
          <div>
            <p className="text-xs font-semibold text-rose-900">
              Coaching workspace error
            </p>
            <p className="mt-1 text-xs text-rose-700">
              {actionError || error}
            </p>
          </div>
        </div>
      )}

      {/* Search and filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search coaching sessions..."
            aria-label="Search coaching sessions"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-xs outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter size={14} className="text-slate-400" />

          <select
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value as CoachingFilter)
            }
            aria-label="Filter coaching sessions"
            className="h-10 min-w-[180px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-slate-400"
          >
            <option value="all">All sessions</option>
            <option value="open">Open sessions</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="follow_up_required">
              Follow-up required
            </option>
          </select>
        </div>
      </div>

      {/* Session timeline */}
      {isLoading ? (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2
            size={19}
            className="animate-spin text-slate-500"
          />
          <span className="text-xs text-slate-500">
            Loading coaching history...
          </span>
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-14 text-center">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <History size={24} className="text-slate-400" />
          </div>

          <h3 className="mt-4 text-sm font-semibold text-slate-800">
            {notes.length === 0
              ? "No coaching history yet"
              : "No matching coaching sessions"}
          </h3>

          <p className="mt-2 max-w-md text-xs leading-5 text-slate-500">
            {notes.length === 0
              ? "Coaching sessions and development plans will appear here once they are recorded."
              : "Try changing your search terms or selecting a different filter."}
          </p>

          {canCreateSession && notes.length === 0 && (
            <button
              type="button"
              onClick={() => setIsComposerOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Plus size={14} />
              Create first session
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotes.map((note) => (
            <CoachingSessionCard
              key={note.id}
              note={note}
              canAcknowledge={
                canAcknowledge && !isReadOnly
              }
              canUpdateActions={canUpdateActionItems}
              onAcknowledge={handleAcknowledge}
              onUpdateAction={handleUpdateAction}
            />
          ))}
        </div>
      )}

      {/* Governance note */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-start gap-2.5">
          <ShieldCheck
            size={16}
            className="mt-0.5 shrink-0 text-slate-500"
          />

          <div>
            <p className="text-xs font-semibold text-slate-700">
              Coaching record integrity
            </p>

            <p className="mt-1 text-[11px] leading-5 text-slate-500">
              Coaching sessions should be traceable, access-controlled
              and retained according to organizational policy. The
              server must record the acting user, timestamps, changes,
              acknowledgements and relevant audit events. A driver's
              acknowledgement records receipt, not necessarily
              agreement.
            </p>
          </div>
        </div>
      </div>

      {isComposerOpen && (
        <CoachingComposer
          driverName={driverName}
          onClose={() => setIsComposerOpen(false)}
          onSubmit={handleCreate}
          isSaving={isSaving}
        />
      )}
    </section>
  );
}
