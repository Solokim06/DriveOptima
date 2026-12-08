import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Activity,
  AlertCircle,
  BatteryCharging,
  CheckCircle2,
  ChevronRight,
  Gauge,
  MapPin,
  Play,
  RefreshCw,
  Route as RouteIcon,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Truck,
  UserRound,
  X,
  Zap,
} from "lucide-react";

import BaselineVsOptimizedChart from "./components/BaselineVsOptimizedChart";
import DriverRiskWeightSlider from "./components/DriverRiskWeightSlider";
import RouteComparisonCards from "./components/RouteComparisonCards";
import StopListBuilder, { type PlannerStop } from "./components/StopListBuilder";
import StopSequenceTable from "./components/StopSequenceTable";
import VrPConstraintForm, {
  DEFAULT_VRP_CONSTRAINTS,
  type VrPConstraints,
} from "./components/VrPConstraintForm";

type OptimizationStatus =
  | "idle"
  | "validating"
  | "queued"
  | "running"
  | "succeeded"
  | "failed"
  | "cancelled";

type VehicleType =
  | "van"
  | "truck"
  | "heavy_truck"
  | "refrigerated"
  | "electric"
  | "motorcycle"
  | "other";

interface DepotOption {
  id: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

interface VehicleOption {
  id: string;
  registration: string;
  name?: string;
  type: VehicleType;
  capacityKg: number;
  capacityM3?: number;
  available: boolean;
  electric?: boolean;
  batteryCapacityKwh?: number;
  currentBatteryPercent?: number;
  estimatedRangeKm?: number;
  refrigerated?: boolean;
  supportedSkills?: string[];
}

interface DriverOption {
  id: string;
  name: string;
  employeeNumber?: string;
  available: boolean;
  remainingDrivingHours?: number;
  remainingDutyHours?: number;
  riskScore?: number;
  certifications?: string[];
}

interface ObjectiveWeights {
  distance: number;
  duration: number;
  cost: number;
  fuel: number;
  emissions: number;
  serviceQuality: number;
  safety: number;
}

interface PlannerConstraints extends VrPConstraints {
  maxDistanceKm: number | null;
  maxVehicles: number | null;
  maxStopsPerVehicle: number | null;
  maxOvertimeMinutes: number;
  respectDriverHours: boolean;
  respectTimeWindows: boolean;
  allowUnassignedStops: boolean;
  allowVehicleSplitting: boolean;
  requireReturnToDepot: boolean;
  trafficAware: boolean;
  useRoadRestrictions: boolean;
  enablePickupDeliveryPairs: boolean;
  enableMultiDepot: boolean;
  enableElectricRouting: boolean;
  requireChargingStops: boolean;
  chargingBufferMinutes: number;
  refrigeratedOnlyForColdChain: boolean;
  requireDriverCertifications: boolean;
}

interface PlannerForm {
  name: string;
  scheduledDate: string;
  planningHorizon: "single_day" | "multi_day";
  depotIds: string[];
  vehicleIds: string[];
  driverIds: string[];
  stops: PlannerStop[];
  objectives: ObjectiveWeights;
  constraints: PlannerConstraints;
  driverRiskWeight: number;
  algorithm: string;
  randomSeed: number | null;
  solutionTimeLimitSeconds: number;
  alternativeSolutions: number;
}

interface OptimizationJob {
  id: string;
  status: OptimizationStatus;
  progress?: number;
  message?: string;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string;
  resultRouteId?: string;
  resultSummary?: {
    totalDistanceKm?: number;
    totalDurationMinutes?: number;
    estimatedCost?: number;
    estimatedEmissionsKg?: number;
    assignedVehicles?: number;
    unassignedStops?: number;
    feasibility?: "feasible" | "infeasible" | "partial";
  };
}

interface ValidationIssue {
  code: string;
  message: string;
  severity: "error" | "warning" | "info";
  resourceId?: string;
}

interface ApiResponse<T> {
  data?: T;
  message?: string;
  error?: string;
}

interface RoutePlannerPageProps {
  routeId?: string;
  apiBaseUrl?: string;
  onRouteCreated?: (routeId: string) => void;
  onOpenRoute?: (routeId: string) => void;
  className?: string;
}

const DEFAULT_API_BASE =
  import.meta.env["VITE_API_BASE_URL"]?.replace(/\/$/, "") || "/api/v1";

const DEFAULT_OBJECTIVES: ObjectiveWeights = {
  distance: 25,
  duration: 25,
  cost: 15,
  fuel: 10,
  emissions: 10,
  serviceQuality: 10,
  safety: 5,
};

const DEFAULT_CONSTRAINTS: PlannerConstraints = {
  ...DEFAULT_VRP_CONSTRAINTS,
  maximumRouteDurationMinutes: 600,
  maxDistanceKm: null,
  maxVehicles: null,
  maxStopsPerVehicle: null,
  maxOvertimeMinutes: 0,
  respectDriverHours: true,
  respectTimeWindows: true,
  allowOvertime: false,
  allowUnassignedStops: false,
  allowVehicleSplitting: false,
  requireReturnToDepot: true,
  balanceWorkload: true,
  enforceVehicleCapacity: true,
  enforceVehicleSkills: true,
  avoidTolls: false,
  avoidHighways: false,
  trafficAware: true,
  useRoadRestrictions: true,
  enablePickupDeliveryPairs: true,
  enableMultiDepot: false,
  enableElectricRouting: false,
  requireChargingStops: false,
  minimumBatteryReservePercent: 15,
  chargingBufferMinutes: 15,
  refrigeratedOnlyForColdChain: true,
  requireDriverCertifications: true,
};

const INITIAL_FORM: PlannerForm = {
  name: "",
  scheduledDate: new Date().toISOString().slice(0, 10),
  planningHorizon: "single_day",
  depotIds: [],
  vehicleIds: [],
  driverIds: [],
  stops: [],
  objectives: DEFAULT_OBJECTIVES,
  constraints: DEFAULT_CONSTRAINTS,
  driverRiskWeight: 5,
  algorithm: "auto",
  randomSeed: null,
  solutionTimeLimitSeconds: 60,
  alternativeSolutions: 3,
};

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/$/, "");
}

async function parseResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json().catch(() => ({}))) as ApiResponse<T>;

  if (!response.ok) {
    throw new Error(
      payload.message || payload.error || `Request failed (${response.status})`,
    );
  }

  if (payload.data === undefined) {
    throw new Error("The server returned an invalid response.");
  }

  return payload.data;
}

function isTerminal(status: OptimizationStatus): boolean {
  return ["succeeded", "failed", "cancelled"].includes(status);
}

function calculateObjectiveTotal(weights: ObjectiveWeights): number {
  return Object.values(weights).reduce((total, value) => total + value, 0);
}

function validateForm(form: PlannerForm): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!form.name.trim()) {
    issues.push({
      code: "ROUTE_NAME_REQUIRED",
      message: "Enter a route plan name.",
      severity: "error",
    });
  }

  if (!form.scheduledDate) {
    issues.push({
      code: "SCHEDULE_DATE_REQUIRED",
      message: "Choose a planning date.",
      severity: "error",
    });
  }

  if (form.depotIds.length === 0) {
    issues.push({
      code: "DEPOT_REQUIRED",
      message: "Select at least one depot.",
      severity: "error",
    });
  }

  if (form.vehicleIds.length === 0) {
    issues.push({
      code: "VEHICLE_REQUIRED",
      message: "Select at least one vehicle.",
      severity: "error",
    });
  }

  if (form.stops.length === 0) {
    issues.push({
      code: "STOPS_REQUIRED",
      message: "Add at least one route stop.",
      severity: "error",
    });
  }

  if (
    form.stops.some(
      (stop) =>
        !stop.name.trim() ||
        !stop.address.trim() ||
        stop.serviceMinutes < 0 ||
        !Number.isFinite(stop.serviceMinutes),
    )
  ) {
    issues.push({
      code: "INVALID_STOP",
      message: "Every stop must have a name, address and valid service duration.",
      severity: "error",
    });
  }

  if (
    form.stops.some(
      (stop) =>
        stop.demandKg !== undefined &&
        (!Number.isFinite(stop.demandKg) || stop.demandKg < 0),
    )
  ) {
    issues.push({
      code: "INVALID_WEIGHT_DEMAND",
      message: "Stop weight demand must be zero or a positive number.",
      severity: "error",
    });
  }

  if (
    form.stops.some(
      (stop) =>
        stop.demandM3 !== undefined &&
        (!Number.isFinite(stop.demandM3) || stop.demandM3 < 0),
    )
  ) {
    issues.push({
      code: "INVALID_VOLUME_DEMAND",
      message: "Stop volume demand must be zero or a positive number.",
      severity: "error",
    });
  }

  if (
    form.constraints.maximumRouteDurationMinutes <= 0 ||
    form.constraints.maximumRouteDurationMinutes > 1440
  ) {
    issues.push({
      code: "INVALID_ROUTE_DURATION",
      message: "Maximum route duration must be between 1 and 1,440 minutes.",
      severity: "error",
    });
  }

  if (
    form.constraints.minimumBatteryReservePercent < 0 ||
    form.constraints.minimumBatteryReservePercent > 100
  ) {
    issues.push({
      code: "INVALID_BATTERY_RESERVE",
      message: "Battery reserve must be between 0% and 100%.",
      severity: "error",
    });
  }

  const objectiveTotal = calculateObjectiveTotal(form.objectives);

  if (objectiveTotal <= 0) {
    issues.push({
      code: "OBJECTIVES_REQUIRED",
      message: "At least one optimization objective must have a positive weight.",
      severity: "error",
    });
  }

  if (
    Object.values(form.objectives).some(
      (value) => !Number.isFinite(value) || value < 0 || value > 100,
    )
  ) {
    issues.push({
      code: "INVALID_OBJECTIVE_WEIGHT",
      message: "Objective weights must be between 0 and 100.",
      severity: "error",
    });
  }

  if (
    form.solutionTimeLimitSeconds < 5 ||
    form.solutionTimeLimitSeconds > 3600
  ) {
    issues.push({
      code: "INVALID_SOLVER_LIMIT",
      message: "Optimization time limit must be between 5 and 3,600 seconds.",
      severity: "error",
    });
  }

  if (
    form.alternativeSolutions < 1 ||
    form.alternativeSolutions > 20
  ) {
    issues.push({
      code: "INVALID_ALTERNATIVE_COUNT",
      message: "Request between 1 and 20 alternative solutions.",
      severity: "error",
    });
  }

  if (
    form.constraints.enableElectricRouting &&
    !form.vehicleIds.length
  ) {
    issues.push({
      code: "EV_VEHICLE_REQUIRED",
      message: "Electric routing requires eligible vehicles.",
      severity: "error",
    });
  }

  return issues;
}

function SectionCard({
  title,
  description,
  icon,
  children,
  action,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5">
        <div className="flex items-start gap-3">
          {icon && (
            <span className="rounded-xl bg-slate-100 p-2.5 text-slate-700">
              {icon}
            </span>
          )}
          <div>
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-slate-500">{description}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function FieldLabel({
  children,
  hint,
}: {
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="mb-1.5 block text-sm font-medium text-slate-700">
      {children}
      {hint && (
        <span className="ml-2 text-xs font-normal text-slate-400">{hint}</span>
      )}
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="relative">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value ?? ""}
          onChange={(event) => {
            const raw = event.target.value;
            onChange(raw === "" ? null : Number(raw));
          }}
          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

function CheckboxField({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
      />
      <span>
        <span className="block text-sm font-medium text-slate-800">
          {label}
        </span>
        {description && (
          <span className="mt-1 block text-xs text-slate-500">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

function SelectionList<T extends { id: string }>({
  title,
  options,
  selectedIds,
  onChange,
  getLabel,
  getDescription,
  emptyMessage,
}: {
  title: string;
  options: T[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  getLabel: (item: T) => string;
  getDescription?: (item: T) => string;
  emptyMessage: string;
}) {
  return (
    <div>
      <FieldLabel>{title}</FieldLabel>
      {options.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500">
          {emptyMessage}
        </p>
      ) : (
        <div className="max-h-64 space-y-2 overflow-y-auto">
          {options.map((item) => {
            const checked = selectedIds.includes(item.id);

            return (
              <label
                key={item.id}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                  checked
                    ? "border-blue-300 bg-blue-50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    onChange(
                      checked
                        ? selectedIds.filter((id) => id !== item.id)
                        : [...selectedIds, item.id],
                    )
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-800">
                    {getLabel(item)}
                  </span>
                  {getDescription && (
                    <span className="mt-1 block text-xs text-slate-500">
                      {getDescription(item)}
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ObjectiveWeightsEditor({
  value,
  onChange,
}: {
  value: ObjectiveWeights;
  onChange: (value: ObjectiveWeights) => void;
}) {
  const objectives: Array<{
    key: keyof ObjectiveWeights;
    label: string;
    description: string;
  }> = [
    {
      key: "distance",
      label: "Distance",
      description: "Reduce total road distance.",
    },
    {
      key: "duration",
      label: "Travel time",
      description: "Reduce route and service duration.",
    },
    {
      key: "cost",
      label: "Operating cost",
      description: "Reduce estimated operational expenditure.",
    },
    {
      key: "fuel",
      label: "Fuel or energy",
      description: "Reduce fuel or electricity consumption.",
    },
    {
      key: "emissions",
      label: "Emissions",
      description: "Reduce estimated CO₂e emissions.",
    },
    {
      key: "serviceQuality",
      label: "Service quality",
      description: "Prioritize service windows and delivery reliability.",
    },
    {
      key: "safety",
      label: "Safety",
      description: "Penalize risk exposure and unsafe assignments.",
    },
  ];

  const total = calculateObjectiveTotal(value);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          Set relative priorities for the solver.
        </p>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            total > 0
              ? "bg-blue-50 text-blue-700"
              : "bg-red-50 text-red-700"
          }`}
        >
          Total weight: {total}
        </span>
      </div>

      {objectives.map((objective) => (
        <div key={objective.key}>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-800">
                {objective.label}
              </p>
              <p className="text-xs text-slate-500">
                {objective.description}
              </p>
            </div>
            <span className="min-w-8 text-right text-sm font-semibold tabular-nums text-slate-700">
              {value[objective.key]}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={value[objective.key]}
            onChange={(event) =>
              onChange({
                ...value,
                [objective.key]: Number(event.target.value),
              })
            }
            className="w-full accent-blue-600"
            aria-label={`${objective.label} objective weight`}
          />
        </div>
      ))}
      <p className="text-xs text-slate-500">
        Weights are relative priorities. The backend solver is responsible for
        normalization and objective interpretation.
      </p>
    </div>
  );
}

function JobStatusPanel({
  job,
  onCancel,
}: {
  job: OptimizationJob;
  onCancel: () => void;
}) {
  const progress = Math.max(0, Math.min(100, job.progress ?? 0));
  const running = ["validating", "queued", "running"].includes(job.status);

  return (
    <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="rounded-xl bg-white p-2.5 text-blue-700">
            {running ? (
              <RefreshCw className="h-5 w-5 animate-spin" />
            ) : job.status === "succeeded" ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <AlertCircle className="h-5 w-5" />
            )}
          </span>
          <div>
            <p className="text-sm font-semibold text-blue-950">
              {job.status === "validating"
                ? "Validating route plan"
                : job.status === "queued"
                  ? "Optimization queued"
                  : job.status === "running"
                    ? "Optimization running"
                    : job.status === "succeeded"
                      ? "Optimization completed"
                      : job.status === "cancelled"
                        ? "Optimization cancelled"
                        : "Optimization failed"}
            </p>
            <p className="mt-1 text-sm text-blue-800">
              {job.message || "Waiting for optimization service updates."}
            </p>
            <p className="mt-1 text-xs text-blue-700">
              Job ID: {job.id}
            </p>
          </div>
        </div>

        {running && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-blue-300 bg-white px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100"
          >
            Cancel job
          </button>
        )}
      </div>

      {running && (
        <div className="mt-5">
          <div className="mb-2 flex justify-between text-xs font-medium text-blue-800">
            <span>Server-reported progress</span>
            <span>{job.progress === undefined ? "—" : `${progress}%`}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-blue-100">
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {job.resultSummary && (
        <div className="mt-5 grid gap-3 border-t border-blue-200 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-blue-700">Distance</p>
            <p className="mt-1 font-semibold text-blue-950">
              {job.resultSummary.totalDistanceKm ?? "—"} km
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-700">Duration</p>
            <p className="mt-1 font-semibold text-blue-950">
              {job.resultSummary.totalDurationMinutes ?? "—"} min
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-700">Assigned vehicles</p>
            <p className="mt-1 font-semibold text-blue-950">
              {job.resultSummary.assignedVehicles ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-xs text-blue-700">Unassigned stops</p>
            <p className="mt-1 font-semibold text-blue-950">
              {job.resultSummary.unassignedStops ?? "—"}
            </p>
          </div>
        </div>
      )}

      {job.status === "succeeded" && (
        <p className="mt-4 text-xs text-blue-800">
          This result is reported by the optimization service. Review route
          feasibility and constraint violations before dispatch.
        </p>
      )}
    </div>
  );
}

export default function RoutePlannerPage({
  routeId,
  apiBaseUrl,
  onRouteCreated,
  onOpenRoute,
  className = "",
}: RoutePlannerPageProps) {
  const baseUrl = normalizeBaseUrl(apiBaseUrl || DEFAULT_API_BASE);

  const [form, setForm] = useState<PlannerForm>(INITIAL_FORM);
  const [depots, setDepots] = useState<DepotOption[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [loadingResources, setLoadingResources] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);
  const [issues, setIssues] = useState<ValidationIssue[]>([]);
  const [job, setJob] = useState<OptimizationJob | null>(null);
  const [activeSection, setActiveSection] = useState<
    "resources" | "stops" | "objectives" | "constraints" | "advanced"
  >("resources");

  const mountedRef = useRef(true);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollControllerRef = useRef<AbortController | null>(null);
  const jobIdRef = useRef<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
      }

      pollControllerRef.current?.abort();
    };
  }, []);

  const updateForm = useCallback(
    <K extends keyof PlannerForm>(key: K, value: PlannerForm[K]) => {
      setForm((current) => ({ ...current, [key]: value }));
    },
    [],
  );

  const updateConstraints = useCallback(
    (patch: Partial<PlannerConstraints>) => {
      setForm((current) => ({
        ...current,
        constraints: { ...current.constraints, ...patch },
      }));
    },
    [],
  );

  const loadResources = useCallback(async () => {
    setLoadingResources(true);
    setResourceError(null);

    try {
      const [depotResponse, vehicleResponse, driverResponse] =
        await Promise.all([
          fetch(`${baseUrl}/depots?status=active`, {
            credentials: "include",
            headers: { Accept: "application/json" },
          }),
          fetch(`${baseUrl}/vehicles?status=available&pageSize=200`, {
            credentials: "include",
            headers: { Accept: "application/json" },
          }),
          fetch(`${baseUrl}/drivers?status=available&pageSize=200`, {
            credentials: "include",
            headers: { Accept: "application/json" },
          }),
        ]);

      const [depotData, vehicleData, driverData] = await Promise.all([
        parseResponse<DepotOption[]>(depotResponse),
        parseResponse<VehicleOption[]>(vehicleResponse),
        parseResponse<DriverOption[]>(driverResponse),
      ]);

      if (!mountedRef.current) return;

      setDepots(depotData);
      setVehicles(vehicleData);
      setDrivers(driverData);
    } catch (error) {
      if (!mountedRef.current) return;

      setResourceError(
        error instanceof Error
          ? error.message
          : "Unable to load planning resources.",
      );
    } finally {
      if (mountedRef.current) setLoadingResources(false);
    }
  }, [baseUrl]);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  useEffect(() => {
    if (!routeId) return;

    const controller = new AbortController();

    async function loadExistingRoute() {
      try {
        const response = await fetch(
          `${baseUrl}/routes/${encodeURIComponent(routeId!)}`,
          {
            credentials: "include",
            headers: { Accept: "application/json" },
            signal: controller.signal,
          },
        );

        const route = await parseResponse<{
          id: string;
          name: string;
          scheduledDate?: string;
          depotIds?: string[];
          vehicleIds?: string[];
          driverIds?: string[];
          stops?: PlannerStop[];
          objectives?: ObjectiveWeights;
          constraints?: Partial<PlannerConstraints>;
        }>(response);

        if (!mountedRef.current) return;

        setForm((current) => ({
          ...current,
          name: route.name || current.name,
          scheduledDate: route.scheduledDate || current.scheduledDate,
          depotIds: route.depotIds || current.depotIds,
          vehicleIds: route.vehicleIds || current.vehicleIds,
          driverIds: route.driverIds || current.driverIds,
          stops: route.stops || current.stops,
          objectives: route.objectives || current.objectives,
          constraints: {
            ...current.constraints,
            ...route.constraints,
          },
        }));
      } catch (error) {
        if (!mountedRef.current || controller.signal.aborted) return;

        setPageError(
          error instanceof Error
            ? error.message
            : "Unable to load the existing route.",
        );
      }
    }

    void loadExistingRoute();

    return () => controller.abort();
  }, [baseUrl, routeId]);

  const availableVehicles = useMemo(
    () => vehicles.filter((vehicle) => vehicle.available),
    [vehicles],
  );

  const availableDrivers = useMemo(
    () => drivers.filter((driver) => driver.available),
    [drivers],
  );

  const selectedVehicles = useMemo(
    () => vehicles.filter((vehicle) => form.vehicleIds.includes(vehicle.id)),
    [vehicles, form.vehicleIds],
  );

  const selectedDrivers = useMemo(
    () => drivers.filter((driver) => form.driverIds.includes(driver.id)),
    [drivers, form.driverIds],
  );

  const selectedElectricVehicles = useMemo(
    () => selectedVehicles.filter((vehicle) => vehicle.electric),
    [selectedVehicles],
  );

  const selectedVehicleCount = form.vehicleIds.length;
  const selectedDriverCount = form.driverIds.length;

  const clientIssues = useMemo(() => validateForm(form), [form]);

  const pollJob = useCallback(
    async (jobId: string) => {
      if (!mountedRef.current || jobIdRef.current !== jobId) return;

      pollControllerRef.current?.abort();

      const controller = new AbortController();
      pollControllerRef.current = controller;

      try {
        const response = await fetch(
          `${baseUrl}/optimization/jobs/${encodeURIComponent(jobId)}`,
          {
            credentials: "include",
            headers: { Accept: "application/json" },
            signal: controller.signal,
          },
        );

        const updated = await parseResponse<OptimizationJob>(response);

        if (!mountedRef.current || jobIdRef.current !== jobId) return;

        setJob(updated);

        if (!isTerminal(updated.status)) {
          pollTimerRef.current = setTimeout(
            () => void pollJob(jobId),
            2500,
          );
        }
      } catch (error) {
        if (
          !mountedRef.current ||
          controller.signal.aborted ||
          jobIdRef.current !== jobId
        ) {
          return;
        }

        setPageError(
          error instanceof Error
            ? error.message
            : "Unable to retrieve optimization progress.",
        );

        pollTimerRef.current = setTimeout(
          () => void pollJob(jobId),
          5000,
        );
      }
    },
    [baseUrl],
  );

  const saveDraft = useCallback(
    async (event?: FormEvent) => {
      event?.preventDefault();

      const validation = validateForm(form);
      setIssues(validation);

      if (validation.some((issue) => issue.severity === "error")) {
        setPageError("Fix the required fields before saving this route plan.");
        return;
      }

      setSaving(true);
      setPageError(null);

      try {
        const response = await fetch(
          routeId
            ? `${baseUrl}/routes/${encodeURIComponent(routeId)}`
            : `${baseUrl}/routes`,
          {
            method: routeId ? "PATCH" : "POST",
            credentials: "include",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ...form,
              status: "draft",
              objectives: form.objectives,
              constraints: form.constraints,
            }),
          },
        );

        const saved = await parseResponse<{ id: string }>(response);

        if (!mountedRef.current) return;

        setPageError(null);
        onRouteCreated?.(saved.id);
      } catch (error) {
        setPageError(
          error instanceof Error ? error.message : "Unable to save route plan.",
        );
      } finally {
        if (mountedRef.current) setSaving(false);
      }
    },
    [baseUrl, form, onRouteCreated, routeId],
  );

  const startOptimization = useCallback(async () => {
    const validation = validateForm(form);
    setIssues(validation);

    if (validation.some((issue) => issue.severity === "error")) {
      setPageError("Resolve the validation errors before optimizing.");
      return;
    }

    setPageError(null);
    setJob(null);

    try {
      const routeResponse = await fetch(
        routeId
          ? `${baseUrl}/routes/${encodeURIComponent(routeId)}`
          : `${baseUrl}/routes`,
        {
          method: routeId ? "PATCH" : "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...form,
            status: "planned",
          }),
        },
      );

      const savedRoute = await parseResponse<{ id: string }>(routeResponse);

      const response = await fetch(
        `${baseUrl}/optimization/jobs`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "Idempotency-Key": crypto.randomUUID(),
          },
          body: JSON.stringify({
            routeId: savedRoute.id,
            algorithm: form.algorithm,
            objectives: form.objectives,
            constraints: form.constraints,
            driverRiskWeight: form.driverRiskWeight,
            solutionTimeLimitSeconds: form.solutionTimeLimitSeconds,
            alternativeSolutions: form.alternativeSolutions,
            randomSeed: form.randomSeed,
            planningHorizon: form.planningHorizon,
          }),
        },
      );

      const createdJob = await parseResponse<OptimizationJob>(response);

      if (!mountedRef.current) return;

      jobIdRef.current = createdJob.id;
      setJob(createdJob);
      onRouteCreated?.(savedRoute.id);

      if (!isTerminal(createdJob.status)) {
        void pollJob(createdJob.id);
      }
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Unable to submit the optimization job.",
      );
    }
  }, [baseUrl, form, onRouteCreated, pollJob, routeId]);

  const cancelOptimization = useCallback(async () => {
    if (!job || isTerminal(job.status)) return;

    try {
      const response = await fetch(
        `${baseUrl}/optimization/jobs/${encodeURIComponent(job.id)}/cancel`,
        {
          method: "POST",
          credentials: "include",
          headers: { Accept: "application/json" },
        },
      );

      const updated = await parseResponse<OptimizationJob>(response);

      if (!mountedRef.current) return;

      setJob(updated);

      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      pollControllerRef.current?.abort();
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Unable to cancel optimization.",
      );
    }
  }, [baseUrl, job]);

  const moveStop = useCallback((stopId: string, direction: -1 | 1) => {
    setForm((current) => {
      const index = current.stops.findIndex((stop) => stop.id === stopId);
      const nextIndex = index + direction;

      if (
        index < 0 ||
        nextIndex < 0 ||
        nextIndex >= current.stops.length
      ) {
        return current;
      }

      const stops = [...current.stops];
      const currentStop = stops[index];
      const nextStop = stops[nextIndex];

      if (!currentStop || !nextStop) return current;

      stops[index] = nextStop;
      stops[nextIndex] = currentStop;

      return {
        ...current,
        stops: stops.map((stop, stopIndex) => ({
          ...stop,
          sequence: stopIndex + 1,
        })) as PlannerStop[],
      };
    });
  }, []);

  const updateStop = useCallback(
    (stopId: string, patch: Partial<PlannerStop>) => {
      setForm((current) => ({
        ...current,
        stops: current.stops.map((stop) =>
          stop.id === stopId ? { ...stop, ...patch } : stop,
        ),
      }));
    },
    [],
  );

  const removeStop = useCallback((stopId: string) => {
    setForm((current) => ({
      ...current,
      stops: current.stops
        .filter((stop) => stop.id !== stopId)
        .map((stop, index) => ({ ...stop, sequence: index + 1 })),
    }));
  }, []);

  const updateObjectives = useCallback((objectives: ObjectiveWeights) => {
    setForm((current) => ({ ...current, objectives }));
  }, []);

  const updateStops = useCallback((stops: PlannerStop[]) => {
    setForm((current) => ({
      ...current,
      stops: stops.map((stop, index) => ({
        ...stop,
        sequence: index + 1,
      })) as PlannerStop[],
    }));
  }, []);

  const navigation = [
    { id: "resources", label: "Resources", number: "01" },
    { id: "stops", label: "Stops", number: "02" },
    { id: "objectives", label: "Objectives", number: "03" },
    { id: "constraints", label: "Constraints", number: "04" },
    { id: "advanced", label: "Advanced", number: "05" },
  ] as const;

  return (
    <main className={`space-y-6 p-4 md:p-6 ${className}`}>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-700">
            <RouteIcon className="h-4 w-4" />
            Routing and optimization
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
            {routeId ? "Edit route plan" : "Route planner"}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Configure depots, vehicles, drivers, stops and operational
            constraints before submitting a vehicle routing optimization job.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadResources()}
            disabled={loadingResources}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loadingResources ? "animate-spin" : ""}`}
            />
            Refresh resources
          </button>
          <button
            type="button"
            onClick={() => void saveDraft()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save draft"}
          </button>
        </div>
      </header>

      {pageError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{pageError}</span>
          <button
            type="button"
            onClick={() => setPageError(null)}
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {resourceError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4" />
            Resource loading issue
          </div>
          <p className="mt-1">{resourceError}</p>
          <p className="mt-2 text-xs">
            Resource selection may be incomplete until the API is available.
          </p>
        </div>
      )}

      {issues.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <AlertCircle className="h-4 w-4" />
            Validation feedback
          </div>
          <ul className="mt-2 space-y-1">
            {issues.map((issue) => (
              <li
                key={issue.code}
                className={`text-sm ${
                  issue.severity === "error"
                    ? "text-red-800"
                    : "text-amber-800"
                }`}
              >
                {issue.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      {job && (
        <JobStatusPanel job={job} onCancel={() => void cancelOptimization()} />
      )}

      <div className="grid gap-6 xl:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm xl:sticky xl:top-6">
          <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Planning workflow
          </p>
          <nav className="space-y-1">
            {navigation.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition ${
                  activeSection === item.id
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <span
                  className={`text-xs font-semibold ${
                    activeSection === item.id
                      ? "text-slate-300"
                      : "text-slate-400"
                  }`}
                >
                  {item.number}
                </span>
                <span className="flex-1 text-sm font-medium">
                  {item.label}
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ))}
          </nav>

          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="px-3 text-xs text-slate-500">
              {form.stops.length} stops · {selectedVehicleCount} vehicles ·{" "}
              {selectedDriverCount} drivers
            </p>
            <div className="mt-3 flex items-center justify-between px-3 text-xs">
              <span className="text-slate-500">Planning readiness</span>
              <span
                className={`font-semibold ${
                  clientIssues.some((issue) => issue.severity === "error")
                    ? "text-amber-700"
                    : "text-emerald-700"
                }`}
              >
                {clientIssues.some((issue) => issue.severity === "error")
                  ? "Needs attention"
                  : "Ready to validate"}
              </span>
            </div>
          </div>
        </aside>

        <div className="min-w-0 space-y-6">
          {activeSection === "resources" && (
            <>
              <SectionCard
                title="Route plan details"
                description="Define the planning period and route identity."
                icon={<RouteIcon className="h-5 w-5" />}
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <FieldLabel>Route plan name</FieldLabel>
                    <input
                      value={form.name}
                      onChange={(event) =>
                        updateForm("name", event.target.value)
                      }
                      placeholder="e.g. Nairobi North Distribution"
                      maxLength={120}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <div>
                    <FieldLabel>Planning date</FieldLabel>
                    <input
                      type="date"
                      value={form.scheduledDate}
                      onChange={(event) =>
                        updateForm("scheduledDate", event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                  <div>
                    <FieldLabel>Planning horizon</FieldLabel>
                    <select
                      value={form.planningHorizon}
                      onChange={(event) =>
                        updateForm(
                          "planningHorizon",
                          event.target.value as PlannerForm["planningHorizon"],
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="single_day">Single day</option>
                      <option value="multi_day">Multi-day</option>
                    </select>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Depot selection"
                description="Select one or more operational depots. Multi-depot assignment is controlled by the constraint configuration."
                icon={<MapPin className="h-5 w-5" />}
              >
                <SelectionList
                  title="Available depots"
                  options={depots}
                  selectedIds={form.depotIds}
                  onChange={(ids) => updateForm("depotIds", ids)}
                  getLabel={(item) => item.name}
                  getDescription={(item) => item.address || "Address unavailable"}
                  emptyMessage="No active depots were returned by the server."
                />
                <div className="mt-4">
                  <CheckboxField
                    label="Enable multi-depot optimization"
                    description="Allow the solver to assign vehicles and stops across the selected depots."
                    checked={form.constraints.enableMultiDepot}
                    onChange={(checked) =>
                      updateConstraints({ enableMultiDepot: checked })
                    }
                  />
                </div>
              </SectionCard>

              <SectionCard
                title="Vehicle allocation"
                description="Choose vehicles eligible for this optimization run."
                icon={<Truck className="h-5 w-5" />}
              >
                <SelectionList
                  title="Available vehicles"
                  options={availableVehicles}
                  selectedIds={form.vehicleIds}
                  onChange={(ids) => updateForm("vehicleIds", ids)}
                  getLabel={(item) =>
                    `${item.registration} — ${item.name || item.type}`
                  }
                  getDescription={(item) => {
                    const vehicle = item as unknown as VehicleOption;
                    return [
                      `${vehicle.capacityKg} kg capacity`,
                      vehicle.capacityM3 !== undefined
                        ? `${vehicle.capacityM3} m³`
                        : undefined,
                      vehicle.electric ? "Electric" : undefined,
                      vehicle.refrigerated ? "Refrigerated" : undefined,
                    ]
                      .filter(Boolean)
                      .join(" · ");
                  }}
                  emptyMessage="No available vehicles were returned by the server."
                />

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Selected vehicles</p>
                    <p className="mt-1 text-xl font-semibold text-slate-900">
                      {selectedVehicles.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Electric vehicles</p>
                    <p className="mt-1 text-xl font-semibold text-slate-900">
                      {selectedElectricVehicles.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Combined capacity</p>
                    <p className="mt-1 text-xl font-semibold text-slate-900">
                      {selectedVehicles.reduce(
                        (total, vehicle) => total + vehicle.capacityKg,
                        0,
                      ).toLocaleString()}{" "}
                      kg
                    </p>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title="Driver allocation"
                description="Assign eligible drivers to the selected vehicle pool."
                icon={<UserRound className="h-5 w-5" />}
              >
                <SelectionList
                  title="Available drivers"
                  options={availableDrivers}
                  selectedIds={form.driverIds}
                  onChange={(ids) => updateForm("driverIds", ids)}
                  getLabel={(item) => item.name}
                  getDescription={(item) => {
                    const driver = item as unknown as DriverOption;
                    return [
                      driver.employeeNumber,
                      driver.remainingDrivingHours !== undefined
                        ? `${driver.remainingDrivingHours} driving hours remaining`
                        : undefined,
                      driver.certifications?.join(", "),
                    ]
                      .filter(Boolean)
                      .join(" · ");
                  }}
                  emptyMessage="No available drivers were returned by the server."
                />

                {selectedDrivers.length > 0 && (
                  <div className="mt-4 rounded-xl border border-slate-200 p-3">
                    <p className="text-sm font-semibold text-slate-800">
                      Driver availability summary
                    </p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {selectedDrivers.map((driver) => (
                        <div
                          key={driver.id}
                          className="flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="text-slate-600">{driver.name}</span>
                          <span className="font-semibold text-slate-800">
                            {driver.remainingDrivingHours === undefined
                              ? "Hours unavailable"
                              : `${driver.remainingDrivingHours} hr remaining`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </SectionCard>
            </>
          )}

          {activeSection === "stops" && (
            <SectionCard
              title="Stop management"
              description="Add pickup, delivery, service and EV charging stops. Configure time windows, demand, priority and paired pickup-delivery relationships."
              icon={<MapPin className="h-5 w-5" />}
              action={
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {form.stops.length} stops
                </span>
              }
            >
              <StopListBuilder
                stops={form.stops}
                onChange={updateStops}
                depots={depots}
                vehicles={selectedVehicles}
              />

              {form.stops.length > 0 && (
                <div className="mt-6">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      Stop sequence preview
                    </h3>
                    <p className="text-xs text-slate-500">
                      Manual order is a planning input, not a guaranteed final
                      optimized sequence.
                    </p>
                  </div>
                  <StopSequenceTable
                    stops={form.stops}
                    onMoveUp={(id) => moveStop(id, -1)}
                    onMoveDown={(id) => moveStop(id, 1)}
                    onRemove={removeStop}
                    onUpdate={updateStop}
                  />
                </div>
              )}
            </SectionCard>
          )}

          {activeSection === "objectives" && (
            <>
              <SectionCard
                title="Optimization objectives"
                description="Control the relative importance of each planning outcome."
                icon={<SlidersHorizontal className="h-5 w-5" />}
              >
                <ObjectiveWeightsEditor
                  value={form.objectives}
                  onChange={updateObjectives}
                />
              </SectionCard>

              <SectionCard
                title="Driver safety weighting"
                description="Increase the penalty associated with driver risk during route assignment. This is an optimization preference, not a substitute for safety rules or human review."
                icon={<ShieldCheck className="h-5 w-5" />}
              >
                <DriverRiskWeightSlider
                  value={form.driverRiskWeight}
                  onChange={(value) => updateForm("driverRiskWeight", value)}
                />
              </SectionCard>

              <SectionCard
                title="Optimization algorithm"
                description="Choose the solver strategy. The server determines which algorithms are supported and available."
                icon={<Activity className="h-5 w-5" />}
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <FieldLabel>Solver strategy</FieldLabel>
                    <select
                      value={form.algorithm}
                      onChange={(event) =>
                        updateForm("algorithm", event.target.value)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="auto">Automatic selection</option>
                      <option value="ortools">Google OR-Tools</option>
                      <option value="local_search">Local search</option>
                      <option value="guided_local_search">
                        Guided local search
                      </option>
                      <option value="simulated_annealing">
                        Simulated annealing
                      </option>
                      <option value="genetic_algorithm">
                        Genetic algorithm
                      </option>
                    </select>
                  </div>
                  <NumberField
                    label="Solver time limit"
                    value={form.solutionTimeLimitSeconds}
                    min={5}
                    max={3600}
                    suffix="seconds"
                    onChange={(value) =>
                      updateForm("solutionTimeLimitSeconds", value ?? 60)
                    }
                  />
                  <NumberField
                    label="Alternative solutions"
                    value={form.alternativeSolutions}
                    min={1}
                    max={20}
                    onChange={(value) =>
                      updateForm("alternativeSolutions", value ?? 1)
                    }
                  />
                  <NumberField
                    label="Random seed"
                    value={form.randomSeed}
                    min={0}
                    onChange={(value) => updateForm("randomSeed", value)}
                  />
                </div>
              </SectionCard>
            </>
          )}

          {activeSection === "constraints" && (
            <SectionCard
              title="VRP constraints"
              description="Configure operational rules and solver restrictions. The backend must validate and enforce these rules."
              icon={<ShieldCheck className="h-5 w-5" />}
            >
              <VrPConstraintForm
                value={form.constraints}
                onChange={(constraints: VrPConstraints) =>
                  updateConstraints(constraints)
                }
              />
            </SectionCard>
          )}

          {activeSection === "advanced" && (
            <>
              <SectionCard
                title="Advanced solver configuration"
                description="Configure workload balance, solver boundaries and operational behavior."
                icon={<Gauge className="h-5 w-5" />}
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <NumberField
                    label="Maximum route duration"
                    value={form.constraints.maximumRouteDurationMinutes}
                    min={1}
                    max={1440}
                    suffix="minutes"
                    onChange={(value) =>
                      updateConstraints({
                        maximumRouteDurationMinutes: value ?? 600,
                      })
                    }
                  />
                  <NumberField
                    label="Maximum route distance"
                    value={form.constraints.maxDistanceKm}
                    min={0}
                    step={0.5}
                    suffix="km"
                    onChange={(value) =>
                      updateConstraints({ maxDistanceKm: value })
                    }
                  />
                  <NumberField
                    label="Maximum vehicles"
                    value={form.constraints.maxVehicles}
                    min={1}
                    onChange={(value) =>
                      updateConstraints({ maxVehicles: value })
                    }
                  />
                  <NumberField
                    label="Maximum stops per vehicle"
                    value={form.constraints.maxStopsPerVehicle}
                    min={1}
                    onChange={(value) =>
                      updateConstraints({ maxStopsPerVehicle: value })
                    }
                  />
                  <NumberField
                    label="Maximum overtime"
                    value={form.constraints.maxOvertimeMinutes}
                    min={0}
                    max={720}
                    suffix="minutes"
                    onChange={(value) =>
                      updateConstraints({ maxOvertimeMinutes: value ?? 0 })
                    }
                  />
                  <NumberField
                    label="Minimum EV battery reserve"
                    value={form.constraints.minimumBatteryReservePercent}
                    min={0}
                    max={100}
                    suffix="%"
                    onChange={(value) =>
                      updateConstraints({
                        minimumBatteryReservePercent: value ?? 15,
                      })
                    }
                  />
                  <NumberField
                    label="Charging buffer"
                    value={form.constraints.chargingBufferMinutes}
                    min={0}
                    max={240}
                    suffix="minutes"
                    onChange={(value) =>
                      updateConstraints({
                        chargingBufferMinutes: value ?? 15,
                      })
                    }
                  />
                </div>

                <div className="mt-6 grid gap-3 md:grid-cols-2">
                  <CheckboxField
                    label="Balance workload"
                    description="Penalize excessive imbalance across assigned vehicles and drivers."
                    checked={form.constraints.balanceWorkload}
                    onChange={(checked) =>
                      updateConstraints({ balanceWorkload: checked })
                    }
                  />
                  <CheckboxField
                    label="Allow unassigned stops"
                    description="Permit partial solutions with stops left unassigned and explicitly reported."
                    checked={form.constraints.allowUnassignedStops}
                    onChange={(checked) =>
                      updateConstraints({ allowUnassignedStops: checked })
                    }
                  />
                  <CheckboxField
                    label="Allow overtime"
                    description="Permit overtime within the configured maximum and applicable legal rules."
                    checked={form.constraints.allowOvertime}
                    onChange={(checked) =>
                      updateConstraints({ allowOvertime: checked })
                    }
                  />
                  <CheckboxField
                    label="Allow vehicle splitting"
                    description="Permit supported split-delivery or multi-vehicle service strategies."
                    checked={form.constraints.allowVehicleSplitting}
                    onChange={(checked) =>
                      updateConstraints({ allowVehicleSplitting: checked })
                    }
                  />
                  <CheckboxField
                    label="Require return to depot"
                    description="Require each route to return to its designated depot."
                    checked={form.constraints.requireReturnToDepot}
                    onChange={(checked) =>
                      updateConstraints({ requireReturnToDepot: checked })
                    }
                  />
                  <CheckboxField
                    label="Use traffic-aware routing"
                    description="Use traffic-aware travel estimates when supported by the routing provider."
                    checked={form.constraints.trafficAware}
                    onChange={(checked) =>
                      updateConstraints({ trafficAware: checked })
                    }
                  />
                  <CheckboxField
                    label="Enforce road restrictions"
                    description="Apply vehicle-specific road access, dimensions and weight restrictions."
                    checked={form.constraints.useRoadRestrictions}
                    onChange={(checked) =>
                      updateConstraints({ useRoadRestrictions: checked })
                    }
                  />
                  <CheckboxField
                    label="Avoid toll roads"
                    checked={form.constraints.avoidTolls}
                    onChange={(checked) =>
                      updateConstraints({ avoidTolls: checked })
                    }
                  />
                  <CheckboxField
                    label="Avoid highways"
                    checked={form.constraints.avoidHighways}
                    onChange={(checked) =>
                      updateConstraints({ avoidHighways: checked })
                    }
                  />
                  <CheckboxField
                    label="Enable electric vehicle routing"
                    description="Include battery range, energy consumption and charging feasibility."
                    checked={form.constraints.enableElectricRouting}
                    onChange={(checked) =>
                      updateConstraints({ enableElectricRouting: checked })
                    }
                  />
                  <CheckboxField
                    label="Require charging stops"
                    description="Allow the solver to insert or select charging stops when necessary."
                    checked={form.constraints.requireChargingStops}
                    onChange={(checked) =>
                      updateConstraints({ requireChargingStops: checked })
                    }
                  />
                </div>

                {form.constraints.enableElectricRouting && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                      <BatteryCharging className="h-4 w-4" />
                      Electric routing enabled
                    </div>
                    <p className="mt-1 text-xs text-emerald-800">
                      {selectedElectricVehicles.length} selected electric
                      vehicle(s). Charging station availability and live battery
                      state must be verified by the backend.
                    </p>
                  </div>
                )}
              </SectionCard>

              <SectionCard
                title="Driver and vehicle compliance"
                description="Apply driver qualifications and specialized vehicle requirements."
                icon={<ShieldCheck className="h-5 w-5" />}
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <CheckboxField
                    label="Respect driver hours"
                    description="Enforce driving and duty-hour limits and required breaks."
                    checked={form.constraints.respectDriverHours}
                    onChange={(checked) =>
                      updateConstraints({ respectDriverHours: checked })
                    }
                  />
                  <CheckboxField
                    label="Require driver certifications"
                    description="Match route and vehicle requirements to driver qualifications."
                    checked={form.constraints.requireDriverCertifications}
                    onChange={(checked) =>
                      updateConstraints({
                        requireDriverCertifications: checked,
                      })
                    }
                  />
                  <CheckboxField
                    label="Enforce vehicle skills and capabilities"
                    description="Match vehicle type, equipment and capabilities to stop requirements."
                    checked={form.constraints.enforceVehicleSkills}
                    onChange={(checked) =>
                      updateConstraints({ enforceVehicleSkills: checked })
                    }
                  />
                  <CheckboxField
                    label="Refrigerated vehicle requirements"
                    description="Require suitable cold-chain vehicles for temperature-controlled deliveries."
                    checked={form.constraints.refrigeratedOnlyForColdChain}
                    onChange={(checked) =>
                      updateConstraints({
                        refrigeratedOnlyForColdChain: checked,
                      })
                    }
                  />
                </div>
              </SectionCard>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Ready to optimize?
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {clientIssues.length
                  ? `${clientIssues.length} validation issue(s) detected.`
                  : "Client-side checks passed. The server must still validate feasibility."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void saveDraft()}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                Save draft
              </button>
              <button
                type="button"
                onClick={() => void startOptimization()}
                disabled={
                  saving ||
                  Boolean(job && ["validating", "queued", "running"].includes(job.status))
                }
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-4 w-4" />
                Optimize routes
              </button>
            </div>
          </div>

          {job?.status === "succeeded" && (
            <div className="space-y-5">
              <SectionCard
                title="Optimization result comparison"
                description="Use the comparison components to inspect server-returned alternatives and baseline performance."
                icon={<Activity className="h-5 w-5" />}
              >
                <RouteComparisonCards
                  optimizationJobId={job.id}
                  apiBaseUrl={baseUrl}
                />
              </SectionCard>

              <SectionCard
                title="Baseline versus optimized performance"
                description="Compare the baseline route plan with the returned optimization result."
                icon={<Zap className="h-5 w-5" />}
              >
                <BaselineVsOptimizedChart
                  optimizationJobId={job.id}
                  apiBaseUrl={baseUrl}
                />
              </SectionCard>

              {job.resultRouteId && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <div>
                    <p className="text-sm font-semibold text-emerald-900">
                      Optimized route available
                    </p>
                    <p className="mt-1 text-xs text-emerald-800">
                      Review the route and its feasibility before dispatch.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRoute?.(job.resultRouteId!)}
                    disabled={!onOpenRoute}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    Open optimized route
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
