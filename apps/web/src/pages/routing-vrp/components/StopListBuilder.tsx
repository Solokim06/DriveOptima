import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Clock3,
  MapPin,
  Package,
  Plus,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";

export interface PlannerStop {
  id: string;
  reference?: string;
  name: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  type: "pickup" | "delivery" | "service" | "depot" | "charging";
  depotId?: string;
  vehicleId?: string;
  serviceMinutes: number;
  timeWindowStart?: string;
  timeWindowEnd?: string;
  priority: "low" | "normal" | "high" | "critical";
  demand?: number;
  demandKg?: number;
  demandM3?: number;
  demandUnit?: string;
  units?: number;
  mandatory?: boolean;
  pairedStopId?: string;
  requiredSkills?: string[];
  notes?: string;
  sequence?: number;
}

interface DepotOption {
  id: string;
  name: string;
  address?: string;
}

interface VehicleOption {
  id: string;
  registrationNumber?: string;
  plateNumber?: string;
  name?: string;
  capacity?: number;
}

interface StopListBuilderProps {
  stops: PlannerStop[];
  onChange: (stops: PlannerStop[]) => void;
  depots?: DepotOption[];
  vehicles?: VehicleOption[];
  disabled?: boolean;
  maxStops?: number;
  className?: string;
}

const STOP_TYPES: Array<{
  value: PlannerStop["type"];
  label: string;
}> = [
  { value: "pickup", label: "Pickup" },
  { value: "delivery", label: "Delivery" },
  { value: "service", label: "Service" },
  { value: "depot", label: "Depot" },
  { value: "charging", label: "Charging" },
];

const PRIORITIES: Array<{
  value: PlannerStop["priority"];
  label: string;
}> = [
  { value: "low", label: "Low" },
  { value: "normal", label: "Normal" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50";

function createStop(sequence: number): PlannerStop {
  return {
    id: crypto.randomUUID(),
    name: "",
    address: "",
    type: "delivery",
    serviceMinutes: 15,
    priority: "normal",
    demand: 0,
    sequence,
    requiredSkills: [],
  };
}

function validateStop(stop: PlannerStop): string[] {
  const errors: string[] = [];

  if (!stop.name.trim()) errors.push("Stop name is required.");
  if (!stop.address.trim()) errors.push("Address is required.");

  if (!Number.isFinite(stop.serviceMinutes) || stop.serviceMinutes < 0) {
    errors.push("Service duration must be zero or greater.");
  }

  if (stop.demand == null || !Number.isFinite(stop.demand) || stop.demand < 0) {
    errors.push("Demand must be zero or greater.");
  }

  if (
    stop.timeWindowStart &&
    stop.timeWindowEnd &&
    stop.timeWindowStart > stop.timeWindowEnd
  ) {
    errors.push("Time-window end must be after its start.");
  }

  const hasLatitude = stop.latitude !== undefined && stop.latitude !== null;
  const hasLongitude = stop.longitude !== undefined && stop.longitude !== null;

  if (hasLatitude !== hasLongitude) {
    errors.push("Provide both coordinates or neither coordinate.");
  }

  if (
    hasLatitude &&
    (stop.latitude! < -90 || stop.latitude! > 90)
  ) {
    errors.push("Latitude must be between -90 and 90.");
  }

  if (
    hasLongitude &&
    (stop.longitude! < -180 || stop.longitude! > 180)
  ) {
    errors.push("Longitude must be between -180 and 180.");
  }

  return errors;
}

export default function StopListBuilder({
  stops,
  onChange,
  depots = [],
  vehicles = [],
  disabled = false,
  maxStops = 500,
  className = "",
}: StopListBuilderProps) {
  const [search, setSearch] = useState("");
  const [expandedStopId, setExpandedStopId] = useState<string | null>(
    stops[0]?.id ?? null,
  );

  const filteredStops = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return stops;

    return stops.filter((stop) =>
      [
        stop.name,
        stop.address,
        stop.type,
        stop.priority,
        stop.notes ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query),
    );
  }, [search, stops]);

  const invalidStopCount = useMemo(
    () => stops.filter((stop) => validateStop(stop).length > 0).length,
    [stops],
  );

  const updateStop = (
    stopId: string,
    patch: Partial<PlannerStop>,
  ) => {
    onChange(
      stops.map((stop) =>
        stop.id === stopId ? { ...stop, ...patch } : stop,
      ),
    );
  };

  const addStop = () => {
    if (disabled || stops.length >= maxStops) return;

    const next = createStop(stops.length + 1);
    onChange([...stops, next]);
    setExpandedStopId(next.id);
  };

  const removeStop = (stopId: string) => {
    if (disabled) return;

    const next = stops
      .filter((stop) => stop.id !== stopId)
      .map((stop, index) => ({ ...stop, sequence: index + 1 }));

    onChange(next);

    if (expandedStopId === stopId) {
      setExpandedStopId(next[0]?.id ?? null);
    }
  };

  const moveStop = (stopId: string, direction: -1 | 1) => {
    if (disabled) return;

    const index = stops.findIndex((stop) => stop.id === stopId);
    const targetIndex = index + direction;

    if (index < 0 || targetIndex < 0 || targetIndex >= stops.length) return;

    const next = [...stops];
    const currentStop = next[index];
    const targetStop = next[targetIndex];

    if (!currentStop || !targetStop) return;

    next[index] = targetStop;
    next[targetIndex] = currentStop;

    onChange(
      next.map((stop, position) => ({
        ...stop,
        sequence: position + 1,
      })),
    );
  };

  return (
    <section className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Route stops
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Define pickup, delivery and service locations in the required
            sequence.
          </p>
        </div>

        <button
          type="button"
          onClick={addStop}
          disabled={disabled || stops.length >= maxStops}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add stop
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[11px] text-slate-500">Total stops</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">
            {stops.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[11px] text-slate-500">Pickups</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">
            {stops.filter((stop) => stop.type === "pickup").length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[11px] text-slate-500">Deliveries</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">
            {stops.filter((stop) => stop.type === "delivery").length}
          </p>
        </div>
      </div>

      {invalidStopCount > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {invalidStopCount} stop{invalidStopCount === 1 ? "" : "s"} need
          attention before optimization.
        </div>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search stops by name, address or type..."
          className={`${inputClass} pl-9`}
          aria-label="Search route stops"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {filteredStops.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <MapPin className="mx-auto h-7 w-7 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            {stops.length === 0 ? "No stops added" : "No matching stops"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stops.length === 0
              ? "Add your first stop to begin building the route."
              : "Try a different search term."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredStops.map((stop) => {
            const expanded = expandedStopId === stop.id;
            const errors = validateStop(stop);
            const originalIndex = stops.findIndex(
              (item) => item.id === stop.id,
            );

            return (
              <article
                key={stop.id}
                className={`overflow-hidden rounded-xl border bg-white ${
                  errors.length > 0
                    ? "border-amber-200"
                    : "border-slate-200"
                }`}
              >
                <div className="flex items-center gap-3 p-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-sm font-semibold text-blue-700">
                    {originalIndex + 1}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedStopId(expanded ? null : stop.id)
                    }
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">
                        {stop.name || "Unnamed stop"}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] capitalize text-slate-600">
                        {stop.type}
                      </span>
                      {errors.length > 0 && (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          Needs attention
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {stop.address || "Address not entered"}
                    </p>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveStop(stop.id, -1)}
                      disabled={disabled || originalIndex === 0}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      aria-label="Move stop up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStop(stop.id, 1)}
                      disabled={
                        disabled || originalIndex === stops.length - 1
                      }
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      aria-label="Move stop down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStop(stop.id)}
                      disabled={disabled}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                      aria-label="Remove stop"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="space-y-4 border-t border-slate-100 bg-slate-50/60 p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Stop name *
                        </span>
                        <input
                          value={stop.name}
                          onChange={(event) =>
                            updateStop(stop.id, { name: event.target.value })
                          }
                          disabled={disabled}
                          placeholder="e.g. Customer warehouse"
                          className={inputClass}
                        />
                      </label>

                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Stop type
                        </span>
                        <select
                          value={stop.type}
                          onChange={(event) =>
                            updateStop(stop.id, {
                              type: event.target.value as PlannerStop["type"],
                            })
                          }
                          disabled={disabled}
                          className={inputClass}
                        >
                          {STOP_TYPES.map((type) => (
                            <option key={type.value} value={type.value}>
                              {type.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-slate-600">
                        Address *
                      </span>
                      <div className="relative">
                        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          value={stop.address}
                          onChange={(event) =>
                            updateStop(stop.id, {
                              address: event.target.value,
                            })
                          }
                          disabled={disabled}
                          placeholder="Enter a full street address or location"
                          className={`${inputClass} pl-9`}
                        />
                      </div>
                      <p className="text-[10px] leading-4 text-slate-400">
                        Connect a geocoding provider to resolve addresses into
                        validated coordinates.
                      </p>
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Latitude
                        </span>
                        <input
                          type="number"
                          min="-90"
                          max="90"
                          step="any"
                          value={stop.latitude ?? ""}
                          onChange={(event) =>
                            updateStop(stop.id, {
                              latitude:
                                event.target.value === ""
                                  ? null
                                  : Number(event.target.value),
                            })
                          }
                          disabled={disabled}
                          placeholder="-1.2921"
                          className={inputClass}
                        />
                      </label>

                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Longitude
                        </span>
                        <input
                          type="number"
                          min="-180"
                          max="180"
                          step="any"
                          value={stop.longitude ?? ""}
                          onChange={(event) =>
                            updateStop(stop.id, {
                              longitude:
                                event.target.value === ""
                                  ? null
                                  : Number(event.target.value),
                            })
                          }
                          disabled={disabled}
                          placeholder="36.8219"
                          className={inputClass}
                        />
                      </label>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Priority
                        </span>
                        <select
                          value={stop.priority}
                          onChange={(event) =>
                            updateStop(stop.id, {
                              priority: event.target.value as PlannerStop["priority"],
                            })
                          }
                          disabled={disabled}
                          className={inputClass}
                        >
                          {PRIORITIES.map((priority) => (
                            <option
                              key={priority.value}
                              value={priority.value}
                            >
                              {priority.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Service duration (minutes)
                        </span>
                        <div className="relative">
                          <Clock3 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            type="number"
                            min="0"
                            value={stop.serviceMinutes}
                            onChange={(event) =>
                              updateStop(stop.id, {
                                serviceMinutes: Number(event.target.value),
                              })
                            }
                            disabled={disabled}
                            className={`${inputClass} pl-9`}
                          />
                        </div>
                      </label>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Time window starts
                        </span>
                        <input
                          type="time"
                          value={stop.timeWindowStart ?? ""}
                          onChange={(event) =>
                            updateStop(stop.id, {
                              timeWindowStart: event.target.value,
                            })
                          }
                          disabled={disabled}
                          className={inputClass}
                        />
                      </label>

                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Time window ends
                        </span>
                        <input
                          type="time"
                          value={stop.timeWindowEnd ?? ""}
                          onChange={(event) =>
                            updateStop(stop.id, {
                              timeWindowEnd: event.target.value,
                            })
                          }
                          disabled={disabled}
                          className={inputClass}
                        />
                      </label>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Demand / cargo quantity
                        </span>
                        <div className="relative">
                          <Package className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={stop.demand}
                            onChange={(event) =>
                              updateStop(stop.id, {
                                demand: Number(event.target.value),
                              })
                            }
                            disabled={disabled}
                            className={`${inputClass} pl-9`}
                          />
                        </div>
                      </label>

                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Demand unit
                        </span>
                        <input
                          value={stop.demandUnit ?? ""}
                          onChange={(event) =>
                            updateStop(stop.id, {
                              demandUnit: event.target.value,
                            })
                          }
                          disabled={disabled}
                          placeholder="kg, pallets, parcels..."
                          className={inputClass}
                        />
                      </label>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Assigned depot
                        </span>
                        <select
                          value={stop.depotId ?? ""}
                          onChange={(event) =>
                            updateStop(stop.id, {
                              depotId: event.target.value,
                            })
                          }
                          disabled={disabled}
                          className={inputClass}
                        >
                          <option value="">No specific depot</option>
                          {depots.map((depot) => (
                            <option key={depot.id} value={depot.id}>
                              {depot.name}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1.5">
                        <span className="text-xs font-medium text-slate-600">
                          Preferred vehicle
                        </span>
                        <div className="relative">
                          <Truck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <select
                            value={stop.vehicleId ?? ""}
                            onChange={(event) =>
                              updateStop(stop.id, {
                                vehicleId: event.target.value,
                              })
                            }
                            disabled={disabled}
                            className={`${inputClass} pl-9`}
                          >
                            <option value="">No preference</option>
                            {vehicles.map((vehicle) => (
                              <option key={vehicle.id} value={vehicle.id}>
                                {vehicle.registrationNumber ??
                                  vehicle.plateNumber ??
                                  vehicle.name ??
                                  vehicle.id}
                              </option>
                            ))}
                          </select>
                        </div>
                      </label>
                    </div>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-slate-600">
                        Required driver skills
                      </span>
                      <input
                        value={(stop.requiredSkills ?? []).join(", ")}
                        onChange={(event) =>
                          updateStop(stop.id, {
                            requiredSkills: event.target.value
                              .split(",")
                              .map((skill) => skill.trim())
                              .filter(Boolean),
                          })
                        }
                        disabled={disabled}
                        placeholder="e.g. hazardous goods, cold-chain, forklift"
                        className={inputClass}
                      />
                      <p className="text-[10px] text-slate-400">
                        Separate multiple skills with commas.
                      </p>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium text-slate-600">
                        Operational notes
                      </span>
                      <textarea
                        rows={2}
                        value={stop.notes ?? ""}
                        onChange={(event) =>
                          updateStop(stop.id, {
                            notes: event.target.value,
                          })
                        }
                        disabled={disabled}
                        placeholder="Access instructions, delivery requirements, contact details..."
                        className={inputClass}
                      />
                    </label>

                    {errors.length > 0 && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
                        <p className="text-xs font-semibold text-amber-900">
                          Review this stop
                        </p>
                        <ul className="mt-2 space-y-1">
                          {errors.map((error) => (
                            <li
                              key={error}
                              className="text-[11px] text-amber-800"
                            >
                              • {error}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
        <span>
          Stop sequence is editable. Final route order is determined by the
          optimization result.
        </span>
        <span>
          {stops.length} / {maxStops} maximum
        </span>
      </div>
    </section>
  );
}
