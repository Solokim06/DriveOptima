import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  MapPin,
  Navigation,
  Send,
  Truck,
} from "lucide-react";

import type { CommandVehicle } from "../hooks/useCommandCenterData";

export type DispatchPriority = "normal" | "high" | "urgent";

export interface DispatchRequest {
  vehicleId: string;
  destination: string;
  priority: DispatchPriority;
  scheduledAt?: string;
  instructions?: string;
}

interface DispatchQuickBarProps {
  vehicles: CommandVehicle[];
  onDispatch: (request: DispatchRequest) => void | Promise<void>;
  disabled?: boolean;
}

function isVehicleDispatchable(vehicle: CommandVehicle): boolean {
  const status = vehicle.status.toLowerCase();

  return (
    status === "available" ||
    status === "idle" ||
    status === "ready"
  );
}

export default function DispatchQuickBar({
  vehicles,
  onDispatch,
  disabled = false,
}: DispatchQuickBarProps) {
  const dispatchableVehicles = useMemo(
    () => vehicles.filter(isVehicleDispatchable),
    [vehicles],
  );

  const [vehicleId, setVehicleId] = useState("");
  const [destination, setDestination] = useState("");
  const [priority, setPriority] = useState<DispatchPriority>("normal");
  const [scheduledAt, setScheduledAt] = useState("");
  const [instructions, setInstructions] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedVehicle = vehicles.find(
    (vehicle) => vehicle.id === vehicleId,
  );

  const canSubmit =
    !disabled &&
    !isSubmitting &&
    dispatchableVehicles.length > 0 &&
    Boolean(selectedVehicle) &&
    destination.trim().length >= 2;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit || !selectedVehicle) {
      return;
    }

    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      await onDispatch({
        vehicleId,
        destination: destination.trim(),
        priority,
        ...(scheduledAt
          ? { scheduledAt: new Date(scheduledAt).toISOString() }
          : {}),
        ...(instructions.trim()
          ? { instructions: instructions.trim() }
          : {}),
      });

      setSuccess("Dispatch request submitted successfully.");
      setDestination("");
      setPriority("normal");
      setScheduledAt("");
      setInstructions("");
      setVehicleId("");
    } catch (dispatchError) {
      setError(
        dispatchError instanceof Error
          ? dispatchError.message
          : "The dispatch request could not be submitted. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-2.5 dark:bg-blue-950/40">
            <Navigation className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Quick dispatch
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Assign an available vehicle to a new destination
            </p>
          </div>
        </div>

        <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {dispatchableVehicles.length} available
        </span>
      </div>

      {disabled && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          Dispatch is unavailable while the operations service is offline.
        </div>
      )}

      {dispatchableVehicles.length === 0 && !disabled && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <Truck className="mt-0.5 h-4 w-4 shrink-0" />
          No dispatchable vehicles are currently reported by the fleet
          service.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-300"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="dispatch-vehicle"
              className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Vehicle
            </label>

            <div className="relative">
              <Truck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <select
                id="dispatch-vehicle"
                value={vehicleId}
                onChange={(event) => {
                  setVehicleId(event.target.value);
                  setError(null);
                  setSuccess(null);
                }}
                disabled={
                  disabled ||
                  isSubmitting ||
                  dispatchableVehicles.length === 0
                }
                required
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-10 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:disabled:bg-slate-800"
              >
                <option value="">Select a vehicle</option>

                {dispatchableVehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.registrationNumber}
                    {vehicle.make || vehicle.model
                      ? ` — ${[vehicle.make, vehicle.model]
                          .filter(Boolean)
                          .join(" ")}`
                      : ""}
                  </option>
                ))}
              </select>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>

            {selectedVehicle && (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Selected status: {selectedVehicle.status}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="dispatch-destination"
              className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Destination
            </label>

            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                id="dispatch-destination"
                type="text"
                value={destination}
                onChange={(event) => {
                  setDestination(event.target.value);
                  setError(null);
                  setSuccess(null);
                }}
                placeholder="Enter destination or location"
                minLength={2}
                maxLength={200}
                required
                disabled={disabled || isSubmitting}
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:disabled:bg-slate-800"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="dispatch-priority"
              className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Dispatch priority
            </label>

            <div className="relative">
              <select
                id="dispatch-priority"
                value={priority}
                onChange={(event) =>
                  setPriority(event.target.value as DispatchPriority)
                }
                disabled={disabled || isSubmitting}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 py-3 pr-10 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:disabled:bg-slate-800"
              >
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </div>

          <div>
            <label
              htmlFor="dispatch-scheduled-at"
              className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Schedule dispatch
              <span className="ml-1 font-normal text-slate-400">
                (optional)
              </span>
            </label>

            <div className="relative">
              <CalendarClock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                id="dispatch-scheduled-at"
                type="datetime-local"
                value={scheduledAt}
                onChange={(event) => setScheduledAt(event.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                disabled={disabled || isSubmitting}
                className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:disabled:bg-slate-800"
              />
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="dispatch-instructions"
            className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            Dispatch instructions
            <span className="ml-1 font-normal text-slate-400">
              (optional)
            </span>
          </label>

          <textarea
            id="dispatch-instructions"
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
            placeholder="Add delivery instructions, handling requirements, or operational notes..."
            maxLength={1000}
            rows={2}
            disabled={disabled || isSubmitting}
            className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:disabled:bg-slate-800"
          />

          <p className="mt-1 text-right text-[11px] text-slate-400">
            {instructions.length}/1000
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Dispatch assignments are subject to server-side authorization and
            vehicle availability checks.
          </p>

          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-slate-950"
          >
            {isSubmitting ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Dispatch vehicle
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
