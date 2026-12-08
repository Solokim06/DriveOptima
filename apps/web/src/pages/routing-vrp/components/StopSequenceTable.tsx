import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Clock3,
  GripVertical,
  MapPin,
  Pencil,
  Save,
  Trash2,
  X,
} from "lucide-react";
import type { PlannerStop } from "./StopListBuilder";

interface StopSequenceTableProps {
  stops: PlannerStop[];
  onMoveUp: (id: string) => void;
  onMoveDown: (id: string) => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, patch: Partial<PlannerStop>) => void;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
}

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50";

const priorityStyles: Record<PlannerStop["priority"], string> = {
  low: "bg-slate-100 text-slate-600",
  normal: "bg-blue-50 text-blue-700",
  high: "bg-amber-50 text-amber-700",
  critical: "bg-red-50 text-red-700",
};

const typeStyles: Record<PlannerStop["type"], string> = {
  pickup: "bg-indigo-50 text-indigo-700",
  delivery: "bg-emerald-50 text-emerald-700",
  service: "bg-violet-50 text-violet-700",
  depot: "bg-slate-100 text-slate-700",
};

function validateStop(stop: PlannerStop): string[] {
  const errors: string[] = [];

  if (!stop.name.trim()) errors.push("Missing stop name");
  if (!stop.address.trim()) errors.push("Missing address");

  if (
    !Number.isFinite(stop.serviceMinutes) ||
    stop.serviceMinutes < 0
  ) {
    errors.push("Invalid service duration");
  }

  if (stop.demand == null || !Number.isFinite(stop.demand) || stop.demand < 0) {
    errors.push("Invalid demand");
  }

  if (
    stop.timeWindowStart &&
    stop.timeWindowEnd &&
    stop.timeWindowStart > stop.timeWindowEnd
  ) {
    errors.push("Invalid time window");
  }

  return errors;
}

export default function StopSequenceTable({
  stops,
  onMoveUp,
  onMoveDown,
  onRemove,
  onUpdate,
  disabled = false,
  compact = false,
  className = "",
}: StopSequenceTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const orderedStops = useMemo(
    () =>
      [...stops].sort(
        (a, b) => (a.sequence ?? 0) - (b.sequence ?? 0),
      ),
    [stops],
  );

  const visibleStops = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return orderedStops;

    return orderedStops.filter((stop) =>
      [
        stop.name,
        stop.address,
        stop.type,
        stop.priority,
        stop.vehicleId ?? "",
        stop.depotId ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [orderedStops, search]);

  const reorder = (sourceId: string, targetId: string) => {
    if (disabled || sourceId === targetId) return;

    const sourceIndex = orderedStops.findIndex(
      (stop) => stop.id === sourceId,
    );
    const targetIndex = orderedStops.findIndex(
      (stop) => stop.id === targetId,
    );

    if (sourceIndex < 0 || targetIndex < 0) return;

    if (sourceIndex < targetIndex) {
      for (let index = sourceIndex; index < targetIndex; index += 1) {
        const selectedStop = orderedStops[index];
        if (selectedStop) onMoveDown(selectedStop.id);
      }
    } else {
      for (let index = sourceIndex; index > targetIndex; index -= 1) {
        const selectedStop = orderedStops[index];
        if (selectedStop) onMoveUp(selectedStop.id);
      }
    }
  };

  const totalServiceMinutes = orderedStops.reduce(
    (total, stop) => total + (Number(stop.serviceMinutes) || 0),
    0,
  );

  const invalidCount = orderedStops.filter(
    (stop) => validateStop(stop).length > 0,
  ).length;

  return (
    <section className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Stop sequence
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Review and adjust the order of planned route stops.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
            {orderedStops.length} stops
          </span>
          <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">
            {totalServiceMinutes} service min
          </span>
        </div>
      </div>

      {invalidCount > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {invalidCount} stop{invalidCount === 1 ? "" : "s"} contain
          incomplete or invalid information.
        </div>
      )}

      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Filter sequence..."
        aria-label="Filter stop sequence"
        className={inputClass}
      />

      {visibleStops.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center">
          <MapPin className="mx-auto h-7 w-7 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">
            No stops to display
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add stops or adjust your filter.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className="w-12 px-3 py-3 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  #
                </th>
                <th className="px-3 py-3 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Stop
                </th>
                <th className="px-3 py-3 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Type
                </th>
                {!compact && (
                  <th className="px-3 py-3 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    Time window
                  </th>
                )}
                <th className="px-3 py-3 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Priority
                </th>
                <th className="px-3 py-3 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Service
                </th>
                <th className="px-3 py-3 text-right text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 bg-white">
              {visibleStops.map((stop) => {
                const sequence = orderedStops.findIndex(
                  (item) => item.id === stop.id,
                );
                const errors = validateStop(stop);
                const isEditing = editingId === stop.id;

                return (
                  <tr
                    key={stop.id}
                    draggable={!disabled && !search}
                    onDragStart={(event) => {
                      if (disabled || search) return;
                      setDraggingId(stop.id);
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", stop.id);
                    }}
                    onDragOver={(event) => {
                      if (disabled || search) return;
                      event.preventDefault();
                      setDragOverId(stop.id);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      const sourceId =
                        event.dataTransfer.getData("text/plain") ||
                        draggingId;

                      if (sourceId) reorder(sourceId, stop.id);

                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    className={`transition ${
                      dragOverId === stop.id
                        ? "bg-blue-50"
                        : "hover:bg-slate-50/70"
                    } ${draggingId === stop.id ? "opacity-40" : ""}`}
                  >
                    <td className="px-3 py-3 align-top">
                      <div className="flex items-center gap-1.5">
                        <GripVertical className="h-4 w-4 text-slate-300" />
                        <span className="text-xs font-semibold tabular-nums text-slate-700">
                          {sequence + 1}
                        </span>
                      </div>
                    </td>

                    <td className="max-w-[260px] px-3 py-3 align-top">
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            value={stop.name}
                            onChange={(event) =>
                              onUpdate(stop.id, {
                                name: event.target.value,
                              })
                            }
                            disabled={disabled}
                            placeholder="Stop name"
                            className={inputClass}
                          />
                          <input
                            value={stop.address}
                            onChange={(event) =>
                              onUpdate(stop.id, {
                                address: event.target.value,
                              })
                            }
                            disabled={disabled}
                            placeholder="Address"
                            className={inputClass}
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <input
                              type="number"
                              value={stop.latitude ?? ""}
                              onChange={(event) =>
                                onUpdate(stop.id, {
                                  latitude:
                                    event.target.value === ""
                                      ? null
                                      : Number(event.target.value),
                                })
                              }
                              disabled={disabled}
                              placeholder="Latitude"
                              className={inputClass}
                            />
                            <input
                              type="number"
                              value={stop.longitude ?? ""}
                              onChange={(event) =>
                                onUpdate(stop.id, {
                                  longitude:
                                    event.target.value === ""
                                      ? null
                                      : Number(event.target.value),
                                })
                              }
                              disabled={disabled}
                              placeholder="Longitude"
                              className={inputClass}
                            />
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="truncate text-xs font-semibold text-slate-800">
                            {stop.name || "Unnamed stop"}
                          </p>
                          <p className="mt-1 flex items-start gap-1 text-[11px] leading-4 text-slate-500">
                            <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                            <span className="line-clamp-2">
                              {stop.address || "Address missing"}
                            </span>
                          </p>
                          {errors.length > 0 && (
                            <p
                              className="mt-1 text-[10px] text-amber-700"
                              title={errors.join(", ")}
                            >
                              {errors[0]}
                            </p>
                          )}
                        </>
                      )}
                    </td>

                    <td className="px-3 py-3 align-top">
                      {isEditing ? (
                        <select
                          value={stop.type}
                          onChange={(event) =>
                            onUpdate(stop.id, {
                              type: event.target.value as PlannerStop["type"],
                            })
                          }
                          disabled={disabled}
                          className={inputClass}
                        >
                          <option value="pickup">Pickup</option>
                          <option value="delivery">Delivery</option>
                          <option value="service">Service</option>
                          <option value="depot">Depot</option>
                        </select>
                      ) : (
                        <span
                          className={`rounded-full px-2 py-1 text-[10px] font-medium capitalize ${typeStyles[stop.type]}`}
                        >
                          {stop.type}
                        </span>
                      )}
                    </td>

                    {!compact && (
                      <td className="px-3 py-3 align-top">
                        {isEditing ? (
                          <div className="space-y-1">
                            <input
                              type="time"
                              value={stop.timeWindowStart ?? ""}
                              onChange={(event) =>
                                onUpdate(stop.id, {
                                  timeWindowStart:
                                    event.target.value,
                                })
                              }
                              disabled={disabled}
                              className={inputClass}
                            />
                            <input
                              type="time"
                              value={stop.timeWindowEnd ?? ""}
                              onChange={(event) =>
                                onUpdate(stop.id, {
                                  timeWindowEnd:
                                    event.target.value,
                                })
                              }
                              disabled={disabled}
                              className={inputClass}
                            />
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                            <Clock3 className="h-3.5 w-3.5 text-slate-400" />
                            {stop.timeWindowStart || stop.timeWindowEnd
                              ? `${stop.timeWindowStart || "—"} – ${stop.timeWindowEnd || "—"}`
                              : "Flexible"}
                          </div>
                        )}
                      </td>
                    )}

                    <td className="px-3 py-3 align-top">
                      {isEditing ? (
                        <select
                          value={stop.priority}
                          onChange={(event) =>
                            onUpdate(stop.id, {
                              priority: event.target.value as PlannerStop["priority"],
                            })
                          }
                          disabled={disabled}
                          className={inputClass}
                        >
                          <option value="low">Low</option>
                          <option value="normal">Normal</option>
                          <option value="high">High</option>
                          <option value="critical">Critical</option>
                        </select>
                      ) : (
                        <span
                          className={`rounded-full px-2 py-1 text-[10px] font-medium capitalize ${priorityStyles[stop.priority]}`}
                        >
                          {stop.priority}
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-3 align-top">
                      {isEditing ? (
                        <input
                          type="number"
                          min="0"
                          value={stop.serviceMinutes}
                          onChange={(event) =>
                            onUpdate(stop.id, {
                              serviceMinutes: Number(event.target.value),
                            })
                          }
                          disabled={disabled}
                          className={inputClass}
                        />
                      ) : (
                        <span className="text-xs tabular-nums text-slate-700">
                          {stop.serviceMinutes} min
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-3 align-top">
                      <div className="flex items-center justify-end gap-1">
                        {isEditing ? (
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50"
                            aria-label="Save stop edits"
                          >
                            <Save className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setEditingId(stop.id)}
                            disabled={disabled}
                            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                            aria-label="Edit stop"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onMoveUp(stop.id)}
                          disabled={disabled || sequence === 0}
                          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                          aria-label="Move stop up"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onMoveDown(stop.id)}
                          disabled={
                            disabled || sequence === orderedStops.length - 1
                          }
                          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                          aria-label="Move stop down"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemove(stop.id)}
                          disabled={disabled}
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                          aria-label="Remove stop"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>

                        {isEditing && (
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                            aria-label="Close editor"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
        <span>
          Drag rows to reorder, or use the arrow controls. Dragging is disabled
          while filtering.
        </span>
        <span>{totalServiceMinutes} total service minutes</span>
      </div>
    </section>
  );
}
