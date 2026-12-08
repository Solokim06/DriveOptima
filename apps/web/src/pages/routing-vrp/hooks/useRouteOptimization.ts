import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type OptimizationJobStatus =
  | "queued"
  | "pending"
  | "validating"
  | "running"
  | "completed"
  | "feasible"
  | "infeasible"
  | "failed"
  | "cancelled"
  | "cancelling"
  | "unknown";

export type OptimizationSolver =
  | "ortools"
  | "heuristic"
  | "genetic"
  | "simulated_annealing"
  | "hybrid"
  | "unknown";

export type OptimizationObjective =
  | "distance"
  | "duration"
  | "cost"
  | "fuel"
  | "emissions"
  | "safety"
  | "service_quality"
  | "unknown";

type Optional<T> = T | undefined;

export interface OptimizationWeights {
  distance: number;
  duration: number;
  cost: number;
  fuel: number;
  emissions: number;
  safety: number;
  serviceQuality: number;
}

export interface OptimizationJobRequest {
  routeId?: string;
  name?: string;
  planningDate: string;
  depotIds: string[];
  vehicleIds: string[];
  driverIds: string[];
  stops: Array<{
    id: string;
    name: string;
    address: string;
    latitude?: number | null;
    longitude?: number | null;
    type: "pickup" | "delivery" | "service" | "depot";
    serviceMinutes: number;
    demand: number;
    priority: "low" | "normal" | "high" | "critical";
    timeWindowStart?: string;
    timeWindowEnd?: string;
    requiredSkills?: string[];
    depotId?: string;
    vehicleId?: string;
    notes?: string;
  }>;
  constraints: Record<string, unknown>;
  weights: OptimizationWeights;
  solver: OptimizationSolver;
  objective: OptimizationObjective;
  timeLimitSeconds: number;
  alternativeSolutions: number;
  randomSeed?: number | null;
  trafficAware: boolean;
  includeBaseline: boolean;
  metadata?: Record<string, unknown>;
}

export interface OptimizationProgress {
  percent: number;
  stage: string;
  message?: Optional<string>;
  elapsedSeconds?: Optional<number>;
  estimatedRemainingSeconds?: Optional<number | null>;
  iterations?: Optional<number>;
  bestObjective?: Optional<number | null>;
  lastUpdatedAt?: Optional<string>;
}

export interface OptimizationMetricSet {
  distanceKm?: number | null;
  durationMinutes?: number | null;
  cost?: number | null;
  fuelLitres?: number | null;
  emissionsKg?: number | null;
  onTimeRate?: number | null;
  safetyScore?: number | null;
  vehicleCount?: number | null;
  stopCount?: number | null;
  totalDemand?: number | null;
}

export interface OptimizationRouteStop {
  id: string;
  sequence: number;
  name: string;
  address?: Optional<string>;
  type?: Optional<string>;
  plannedArrival?: Optional<string | null>;
  plannedDeparture?: Optional<string | null>;
  serviceMinutes?: Optional<number>;
  latitude?: Optional<number | null>;
  longitude?: Optional<number | null>;
}

export interface OptimizationVehicleRoute {
  vehicleId: string;
  vehicleRegistration?: Optional<string>;
  driverId?: Optional<string>;
  driverName?: Optional<string>;
  depotId?: Optional<string>;
  stops: OptimizationRouteStop[];
  metrics?: Optional<OptimizationMetricSet>;
}

export interface OptimizationSolution {
  id: string;
  name?: Optional<string>;
  rank?: Optional<number>;
  status: "feasible" | "infeasible" | "recommended" | "unverified";
  objectiveValue?: Optional<number | null>;
  metrics: OptimizationMetricSet;
  routes: OptimizationVehicleRoute[];
  warnings: string[];
  violations: string[];
  generatedAt?: Optional<string>;
  solverMetadata?: Optional<Record<string, unknown>>;
}

export interface OptimizationJob {
  id: string;
  routeId?: Optional<string | null>;
  status: OptimizationJobStatus;
  solver: OptimizationSolver;
  objective: OptimizationObjective;
  progress: OptimizationProgress;
  createdAt: string;
  startedAt?: Optional<string | null>;
  completedAt?: Optional<string | null>;
  updatedAt?: Optional<string | null>;
  error?: Optional<string | null>;
  warnings: string[];
  violations: string[];
  solutions: OptimizationSolution[];
  recommendedSolutionId?: Optional<string | null>;
  selectedSolutionId?: Optional<string | null>;
  baseline?: Optional<OptimizationMetricSet | null>;
  requestId?: Optional<string | null>;
  version?: Optional<number>;
  rawStatus?: Optional<string>;
}

export interface OptimizationJobHistoryItem {
  id: string;
  routeId?: Optional<string | null>;
  status: OptimizationJobStatus;
  solver: OptimizationSolver;
  objective: OptimizationObjective;
  createdAt: string;
  completedAt?: Optional<string | null>;
  solutionCount: number;
  recommendedSolutionId?: Optional<string | null>;
}

export interface OptimizationPagination {
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
}

export interface OptimizationApiResponse<T> {
  data?: T;
  job?: T;
  jobs?: T[];
  items?: T[];
  message?: string;
  detail?: string;
  pagination?: OptimizationPagination;
}

export interface UseRouteOptimizationOptions {
  apiBaseUrl?: string;
  autoPoll?: boolean;
  pollingIntervalMs?: number;
  maxPollingIntervalMs?: number;
  historyPageSize?: number;
  enabled?: boolean;
  onJobUpdate?: (job: OptimizationJob) => void;
  onJobCompleted?: (job: OptimizationJob) => void;
  onJobFailed?: (job: OptimizationJob) => void;
}

export interface UseRouteOptimizationResult {
  job: OptimizationJob | null;
  jobs: OptimizationJobHistoryItem[];
  selectedSolution: OptimizationSolution | null;
  isSubmitting: boolean;
  isPolling: boolean;
  isCancelling: boolean;
  isLoadingHistory: boolean;
  error: string | null;
  historyError: string | null;
  historyPagination: OptimizationPagination | null;
  isTerminal: boolean;
  isActive: boolean;
  progressPercent: number;
  submit: (request: OptimizationJobRequest) => Promise<OptimizationJob>;
  fetchJob: (jobId: string) => Promise<OptimizationJob>;
  cancel: (jobId?: string) => Promise<void>;
  selectSolution: (solutionId: string) => void;
  refresh: () => Promise<void>;
  loadHistory: (page?: number) => Promise<void>;
  clearJob: () => void;
  clearError: () => void;
  retry: () => Promise<OptimizationJob | null>;
}

/* -------------------------------------------------------------------------- */
/* Configuration                                                              */
/* -------------------------------------------------------------------------- */

const DEFAULT_API_BASE =
  import.meta.env["VITE_API_BASE_URL"]?.replace(/\/+$/, "") || "/api/v1";

const TERMINAL_STATUSES: OptimizationJobStatus[] = [
  "completed",
  "feasible",
  "infeasible",
  "failed",
  "cancelled",
];

const ACTIVE_STATUSES: OptimizationJobStatus[] = [
  "queued",
  "pending",
  "validating",
  "running",
  "cancelling",
];

const DEFAULT_WEIGHTS: OptimizationWeights = {
  distance: 1,
  duration: 1,
  cost: 1,
  fuel: 1,
  emissions: 1,
  safety: 1,
  serviceQuality: 1,
};

const ALLOWED_STATUSES: OptimizationJobStatus[] = [
  "queued",
  "pending",
  "validating",
  "running",
  "completed",
  "feasible",
  "infeasible",
  "failed",
  "cancelled",
  "cancelling",
];

const ALLOWED_SOLVERS: OptimizationSolver[] = [
  "ortools",
  "heuristic",
  "genetic",
  "simulated_annealing",
  "hybrid",
];

const ALLOWED_OBJECTIVES: OptimizationObjective[] = [
  "distance",
  "duration",
  "cost",
  "fuel",
  "emissions",
  "safety",
  "service_quality",
];

/* -------------------------------------------------------------------------- */
/* Normalization helpers                                                      */
/* -------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function finiteNumber(
  value: unknown,
  fallback = 0,
  minimum = 0,
  maximum = Number.MAX_SAFE_INTEGER,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(maximum, Math.max(minimum, value));
}

function optionalNumber(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return undefined;
  }

  return value;
}

function optionalNullableNumber(value: unknown): number | null | undefined {
  if (value === null) return null;
  return optionalNumber(value);
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function stringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value.filter(
    (item): item is string => typeof item === "string",
  );
}

function normalizeStatus(value: unknown): OptimizationJobStatus {
  if (
    typeof value === "string" &&
    ALLOWED_STATUSES.includes(value as OptimizationJobStatus)
  ) {
    return value as OptimizationJobStatus;
  }

  return "unknown";
}

function normalizeSolver(value: unknown): OptimizationSolver {
  if (
    typeof value === "string" &&
    ALLOWED_SOLVERS.includes(value as OptimizationSolver)
  ) {
    return value as OptimizationSolver;
  }

  return "unknown";
}

function normalizeObjective(value: unknown): OptimizationObjective {
  if (
    typeof value === "string" &&
    ALLOWED_OBJECTIVES.includes(value as OptimizationObjective)
  ) {
    return value as OptimizationObjective;
  }

  return "unknown";
}

function normalizeMetricSet(value: unknown): OptimizationMetricSet {
  if (!isRecord(value)) return {};

  const distanceKm = optionalNullableNumber(value["distanceKm"]);
  const durationMinutes = optionalNullableNumber(value["durationMinutes"]);
  const cost = optionalNullableNumber(value["cost"]);
  const fuelLitres = optionalNullableNumber(value["fuelLitres"]);
  const emissionsKg = optionalNullableNumber(value["emissionsKg"]);
  const onTimeRate = optionalNullableNumber(value["onTimeRate"]);
  const safetyScore = optionalNullableNumber(value["safetyScore"]);
  const vehicleCount = optionalNullableNumber(value["vehicleCount"]);
  const stopCount = optionalNullableNumber(value["stopCount"]);
  const totalDemand = optionalNullableNumber(value["totalDemand"]);

  return {
    ...(distanceKm !== undefined && { distanceKm }),
    ...(durationMinutes !== undefined && { durationMinutes }),
    ...(cost !== undefined && { cost }),
    ...(fuelLitres !== undefined && { fuelLitres }),
    ...(emissionsKg !== undefined && { emissionsKg }),
    ...(onTimeRate !== undefined && { onTimeRate }),
    ...(safetyScore !== undefined && { safetyScore }),
    ...(vehicleCount !== undefined && { vehicleCount }),
    ...(stopCount !== undefined && { stopCount }),
    ...(totalDemand !== undefined && { totalDemand }),
  };
}

function normalizeSolution(value: unknown): OptimizationSolution | null {
  if (!isRecord(value) || typeof value["id"] !== "string") {
    return null;
  }

  const rawRoutes = Array.isArray(value["routes"])
    ? value["routes"]
    : [];

  const routes: OptimizationVehicleRoute[] = rawRoutes
    .filter(isRecord)
    .map((route) => {
      const rawStops = Array.isArray(route["stops"])
        ? route["stops"]
        : [];

      const stops: OptimizationRouteStop[] = rawStops
        .filter(isRecord)
        .map((stop, index) => ({
          id:
            optionalString(stop["id"]) ??
            `stop-${index + 1}`,
          sequence: finiteNumber(
            stop["sequence"],
            index + 1,
            1,
          ),
          name:
            optionalString(stop["name"]) ??
            "Unnamed stop",
          address: optionalString(stop["address"]),
          type: optionalString(stop["type"]),
          plannedArrival:
            optionalString(stop["plannedArrival"]) ?? null,
          plannedDeparture:
            optionalString(stop["plannedDeparture"]) ?? null,
          serviceMinutes: finiteNumber(
            stop["serviceMinutes"],
          ),
          latitude: optionalNullableNumber(stop["latitude"]),
          longitude: optionalNullableNumber(stop["longitude"]),
        }));

      return {
        vehicleId:
          optionalString(route["vehicleId"]) ?? "unknown",
        vehicleRegistration: optionalString(
          route["vehicleRegistration"],
        ),
        driverId: optionalString(route["driverId"]),
        driverName: optionalString(route["driverName"]),
        depotId: optionalString(route["depotId"]),
        stops,
        metrics: normalizeMetricSet(route["metrics"]),
      };
    });

  const rawStatus = value["status"];

  const status: OptimizationSolution["status"] =
    rawStatus === "feasible" ||
    rawStatus === "infeasible" ||
    rawStatus === "recommended" ||
    rawStatus === "unverified"
      ? rawStatus
      : "unverified";

  const rank = optionalNumber(value["rank"]);

  return {
    id: value["id"],
    name: optionalString(value["name"]),
    rank,
    status,
    objectiveValue: optionalNullableNumber(value["objectiveValue"]),
    metrics: normalizeMetricSet(value["metrics"]),
    routes,
    warnings: stringArray(value["warnings"]),
    violations: stringArray(value["violations"]),
    generatedAt: optionalString(value["generatedAt"]),
    solverMetadata: isRecord(value["solverMetadata"])
      ? value["solverMetadata"]
      : undefined,
  };
}

function normalizeJob(value: unknown): OptimizationJob {
  if (!isRecord(value) || typeof value["id"] !== "string") {
    throw new Error(
      "The optimization service returned an invalid job.",
    );
  }

  const rawProgress = isRecord(value["progress"])
    ? value["progress"]
    : {};

  const rawSolutions = Array.isArray(value["solutions"])
    ? value["solutions"]
    : [];

  const solutions = rawSolutions
    .map(normalizeSolution)
    .filter(
      (solution): solution is OptimizationSolution =>
        solution !== null,
    );

  const rawStatus = optionalString(value["status"]);
  const status = normalizeStatus(rawStatus);

  const elapsedSeconds = optionalNumber(
    rawProgress["elapsedSeconds"],
  );

  const iterations = optionalNumber(
    rawProgress["iterations"],
  );

  const version = optionalNumber(value["version"]);

  return {
    id: value["id"],
    routeId: optionalString(value["routeId"]) ?? null,
    status,
    solver: normalizeSolver(value["solver"]),
    objective: normalizeObjective(value["objective"]),
    progress: {
      percent: finiteNumber(
        rawProgress["percent"],
        0,
        0,
        100,
      ),
      stage:
        optionalString(rawProgress["stage"]) ??
        rawStatus ??
        "unknown",
      message: optionalString(rawProgress["message"]),
      elapsedSeconds,
      estimatedRemainingSeconds: optionalNullableNumber(
        rawProgress["estimatedRemainingSeconds"],
      ),
      iterations,
      bestObjective: optionalNullableNumber(
        rawProgress["bestObjective"],
      ),
      lastUpdatedAt: optionalString(
        rawProgress["lastUpdatedAt"],
      ),
    },
    createdAt:
      optionalString(value["createdAt"]) ??
      new Date().toISOString(),
    startedAt: optionalString(value["startedAt"]) ?? null,
    completedAt: optionalString(value["completedAt"]) ?? null,
    updatedAt: optionalString(value["updatedAt"]) ?? null,
    error: optionalString(value["error"]) ?? null,
    warnings: stringArray(value["warnings"]),
    violations: stringArray(value["violations"]),
    solutions,
    recommendedSolutionId:
      optionalString(value["recommendedSolutionId"]) ?? null,
    selectedSolutionId:
      optionalString(value["selectedSolutionId"]) ?? null,
    baseline:
      value["baseline"] != null
        ? normalizeMetricSet(value["baseline"])
        : null,
    requestId: optionalString(value["requestId"]) ?? null,
    version,
    rawStatus:
      status === "unknown" ? rawStatus : undefined,
  };
}

function normalizeHistoryItem(
  value: unknown,
): OptimizationJobHistoryItem | null {
  if (!isRecord(value) || typeof value["id"] !== "string") {
    return null;
  }

  const solutionCount = optionalNumber(value["solutionCount"]);

  return {
    id: value["id"],
    routeId: optionalString(value["routeId"]) ?? null,
    status: normalizeStatus(value["status"]),
    solver: normalizeSolver(value["solver"]),
    objective: normalizeObjective(value["objective"]),
    createdAt:
      optionalString(value["createdAt"]) ??
      new Date().toISOString(),
    completedAt:
      optionalString(value["completedAt"]) ?? null,
    solutionCount: finiteNumber(solutionCount),
    recommendedSolutionId:
      optionalString(value["recommendedSolutionId"]) ?? null,
  };
}

/* -------------------------------------------------------------------------- */
/* API response helpers                                                       */
/* -------------------------------------------------------------------------- */

function extractErrorMessage(
  payload: unknown,
  fallback: string,
): string {
  if (!isRecord(payload)) return fallback;

  const detail = payload["detail"];
  const message = payload["message"];

  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }

  if (typeof message === "string" && message.trim()) {
    return message;
  }

  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === "string") return item;

        if (isRecord(item) && typeof item["msg"] === "string") {
          return item["msg"];
        }

        return null;
      })
      .filter((item): item is string => item !== null);

    if (messages.length > 0) {
      return messages.join(" ");
    }
  }

  return fallback;
}

function extractJob(payload: unknown): unknown {
  if (!isRecord(payload)) {
    throw new Error("The optimization API returned an invalid response.");
  }

  if (payload["data"] !== undefined) {
    return payload["data"];
  }

  if (payload["job"] !== undefined) {
    return payload["job"];
  }

  throw new Error(
    extractErrorMessage(
      payload,
      "No optimization job data was returned.",
    ),
  );
}

function extractHistory(
  payload: unknown,
): OptimizationJobHistoryItem[] {
  if (!isRecord(payload)) return [];

  const data = payload["data"];

  const items = Array.isArray(data)
    ? data
    : Array.isArray(payload["jobs"])
      ? payload["jobs"]
      : Array.isArray(payload["items"])
        ? payload["items"]
        : [];

  return items
    .map(normalizeHistoryItem)
    .filter(
      (item): item is OptimizationJobHistoryItem =>
        item !== null,
    );
}

function extractPagination(
  payload: unknown,
): OptimizationPagination | null {
  if (!isRecord(payload) || !isRecord(payload["pagination"])) {
    return null;
  }

  const raw = payload["pagination"];

  const page = optionalNumber(raw["page"]);
  const pageSize = optionalNumber(raw["pageSize"]);
  const total = optionalNumber(raw["total"]);
  const totalPages = optionalNumber(raw["totalPages"]);

  return {
    ...(page !== undefined && { page }),
    ...(pageSize !== undefined && { pageSize }),
    ...(total !== undefined && { total }),
    ...(totalPages !== undefined && { totalPages }),
  };
}

async function readJson(response: Response): Promise<unknown> {
  return response.json().catch(() => null);
}

function isTerminalStatus(
  status: OptimizationJobStatus,
): boolean {
  return TERMINAL_STATUSES.includes(status);
}

function isActiveStatus(
  status: OptimizationJobStatus,
): boolean {
  return ACTIVE_STATUSES.includes(status);
}

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/+$/, "");
}

function createRequestId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `route-opt-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2)}`;
}

function normalizePositiveInteger(
  value: number,
  fallback: number,
  maximum = 10000,
): number {
  if (!Number.isFinite(value) || value <= 0) {
    return fallback;
  }

  return Math.min(maximum, Math.floor(value));
}

/* -------------------------------------------------------------------------- */
/* Request validation                                                         */
/* -------------------------------------------------------------------------- */

function isValidTime(value: string): boolean {
  return /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(
    value,
  );
}

export function validateOptimizationRequest(
  request: OptimizationJobRequest,
): string[] {
  const errors: string[] = [];

  if (
    !request.planningDate ||
    !/^\d{4}-\d{2}-\d{2}$/.test(request.planningDate) ||
    Number.isNaN(Date.parse(`${request.planningDate}T00:00:00`))
  ) {
    errors.push("A valid planning date is required.");
  }

  if (
    !Array.isArray(request.vehicleIds) ||
    request.vehicleIds.length === 0
  ) {
    errors.push("Select at least one vehicle.");
  }

  if (
    !Array.isArray(request.stops) ||
    request.stops.length === 0
  ) {
    errors.push("Add at least one route stop.");
  }

  if (
    !Number.isFinite(request.timeLimitSeconds) ||
    request.timeLimitSeconds < 1 ||
    request.timeLimitSeconds > 3600
  ) {
    errors.push(
      "Solver time limit must be between 1 and 3600 seconds.",
    );
  }

  if (
    !Number.isInteger(request.alternativeSolutions) ||
    request.alternativeSolutions < 1 ||
    request.alternativeSolutions > 20
  ) {
    errors.push(
      "Alternative solutions must be between 1 and 20.",
    );
  }

  const stopIds = new Set<string>();

  request.stops.forEach((stop, index) => {
    const label = `Stop ${index + 1}`;

    if (!stop.id.trim()) {
      errors.push(`${label} requires an ID.`);
    } else if (stopIds.has(stop.id)) {
      errors.push(`Duplicate stop ID: ${stop.id}.`);
    } else {
      stopIds.add(stop.id);
    }

    if (!stop.name.trim()) {
      errors.push(`${label} requires a name.`);
    }

    if (!stop.address.trim()) {
      errors.push(`${label} requires an address.`);
    }

    if (
      !Number.isFinite(stop.serviceMinutes) ||
      stop.serviceMinutes < 0
    ) {
      errors.push(`${label} has an invalid service duration.`);
    }

    if (!Number.isFinite(stop.demand) || stop.demand < 0) {
      errors.push(`${label} has invalid demand.`);
    }

    const hasLatitude = stop.latitude != null;
    const hasLongitude = stop.longitude != null;

    if (hasLatitude !== hasLongitude) {
      errors.push(
        `${label} must have both latitude and longitude, or neither.`,
      );
    }

    if (
      hasLatitude &&
      (stop.latitude! < -90 || stop.latitude! > 90)
    ) {
      errors.push(`${label} has an invalid latitude.`);
    }

    if (
      hasLongitude &&
      (stop.longitude! < -180 || stop.longitude! > 180)
    ) {
      errors.push(`${label} has an invalid longitude.`);
    }

    if (stop.timeWindowStart && !isValidTime(stop.timeWindowStart)) {
      errors.push(`${label} has an invalid time-window start.`);
    }

    if (stop.timeWindowEnd && !isValidTime(stop.timeWindowEnd)) {
      errors.push(`${label} has an invalid time-window end.`);
    }

    if (
      stop.timeWindowStart &&
      stop.timeWindowEnd &&
      isValidTime(stop.timeWindowStart) &&
      isValidTime(stop.timeWindowEnd) &&
      stop.timeWindowStart > stop.timeWindowEnd
    ) {
      errors.push(`${label} has an invalid time window.`);
    }
  });

  const weights = request.weights;

  const weightValues = [
    weights.distance,
    weights.duration,
    weights.cost,
    weights.fuel,
    weights.emissions,
    weights.safety,
    weights.serviceQuality,
  ];

  if (
    weightValues.some(
      (weight) =>
        !Number.isFinite(weight) ||
        weight < 0,
    )
  ) {
    errors.push(
      "Optimization weights must be finite, non-negative numbers.",
    );
  } else if (weightValues.every((weight) => weight === 0)) {
    errors.push(
      "At least one optimization weight must be greater than zero.",
    );
  }

  return errors;
}

/* -------------------------------------------------------------------------- */
/* Hook                                                                       */
/* -------------------------------------------------------------------------- */

export default function useRouteOptimization(
  options: UseRouteOptimizationOptions = {},
): UseRouteOptimizationResult {
  const {
    apiBaseUrl = DEFAULT_API_BASE,
    autoPoll = true,
    pollingIntervalMs = 2500,
    maxPollingIntervalMs = 15000,
    historyPageSize = 20,
    enabled = true,
    onJobUpdate,
    onJobCompleted,
    onJobFailed,
  } = options;

  const baseUrl = useMemo(
    () => normalizeBaseUrl(apiBaseUrl),
    [apiBaseUrl],
  );

  const safePollingInterval = normalizePositiveInteger(
    pollingIntervalMs,
    2500,
    300000,
  );

  const safeMaxPollingInterval = Math.max(
    safePollingInterval,
    normalizePositiveInteger(
      maxPollingIntervalMs,
      15000,
      300000,
    ),
  );

  const safeHistoryPageSize = normalizePositiveInteger(
    historyPageSize,
    20,
    500,
  );

  const [job, setJob] = useState<OptimizationJob | null>(null);
  const [jobs, setJobs] = useState<OptimizationJobHistoryItem[]>([]);
  const [selectedSolutionId, setSelectedSolutionId] =
    useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [historyPagination, setHistoryPagination] =
    useState<OptimizationPagination | null>(null);

  const mountedRef = useRef(false);

  const activeJobIdRef = useRef<string | null>(null);
  const latestRequestRef =
    useRef<OptimizationJobRequest | null>(null);

  const pollControllerRef = useRef<AbortController | null>(null);
  const pollTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const historyControllerRef = useRef<AbortController | null>(null);

  const fetchSequenceRef = useRef(0);
  const submitSequenceRef = useRef(0);
  const historySequenceRef = useRef(0);

  const pollDelayRef = useRef(safePollingInterval);
  const lastStatusRef =
    useRef<OptimizationJobStatus | null>(null);

  const onJobUpdateRef = useRef(onJobUpdate);
  const onJobCompletedRef = useRef(onJobCompleted);
  const onJobFailedRef = useRef(onJobFailed);

  /* Keep callback references current without restarting polling. */

  useEffect(() => {
    onJobUpdateRef.current = onJobUpdate;
    onJobCompletedRef.current = onJobCompleted;
    onJobFailedRef.current = onJobFailed;
  }, [onJobUpdate, onJobCompleted, onJobFailed]);

  /* Mount and unmount lifecycle. */

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      pollControllerRef.current?.abort();
      historyControllerRef.current?.abort();

      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, []);

  /* Derived state. */

  const selectedSolution = useMemo(() => {
    if (!job) return null;

    const selectedId =
      selectedSolutionId ??
      job.selectedSolutionId ??
      job.recommendedSolutionId;

    if (!selectedId) return null;

    return (
      job.solutions.find(
        (solution) => solution.id === selectedId,
      ) ?? null
    );
  }, [job, selectedSolutionId]);

  const isTerminal = job
    ? isTerminalStatus(job.status)
    : false;

  const isActive = job
    ? isActiveStatus(job.status)
    : false;

  /* Polling controls. */

  const stopPolling = useCallback(() => {
    pollControllerRef.current?.abort();
    pollControllerRef.current = null;

    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }

    if (mountedRef.current) {
      setIsPolling(false);
    }
  }, []);

  /* Apply a normalized job and notify consumers. */

  const applyJob = useCallback((nextJob: OptimizationJob) => {
    if (!mountedRef.current) return;

    setJob(nextJob);
    setError(nextJob.error ?? null);

    setSelectedSolutionId((current) => {
      if (
        current &&
        nextJob.solutions.some(
          (solution) => solution.id === current,
        )
      ) {
        return current;
      }

      return (
        nextJob.selectedSolutionId ??
        nextJob.recommendedSolutionId ??
        nextJob.solutions[0]?.id ??
        null
      );
    });

    onJobUpdateRef.current?.(nextJob);

    if (
      isTerminalStatus(nextJob.status) &&
      lastStatusRef.current !== nextJob.status
    ) {
      if (
        nextJob.status === "completed" ||
        nextJob.status === "feasible"
      ) {
        onJobCompletedRef.current?.(nextJob);
      }

      if (
        nextJob.status === "failed" ||
        nextJob.status === "infeasible"
      ) {
        onJobFailedRef.current?.(nextJob);
      }
    }

    lastStatusRef.current = nextJob.status;
  }, []);

  /* Shared job retrieval. */

  const requestJob = useCallback(
    async (
      jobId: string,
      signal?: AbortSignal,
    ): Promise<OptimizationJob> => {
      const response = await fetch(
        `${baseUrl}/optimization/jobs/${encodeURIComponent(jobId)}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
          ...(signal ? { signal } : {}),
        },
      );

      const payload = await readJson(response);

      if (!response.ok) {
        throw new Error(
          extractErrorMessage(
            payload,
            `Unable to retrieve optimization job (${response.status}).`,
          ),
        );
      }

      return normalizeJob(extractJob(payload));
    },
    [baseUrl],
  );

  /* Fetch a specific job. */

  const fetchJob = useCallback(
    async (jobId: string): Promise<OptimizationJob> => {
      if (!jobId.trim()) {
        throw new Error(
          "A valid optimization job ID is required.",
        );
      }

      const sequence = ++fetchSequenceRef.current;

      setError(null);

      const nextJob = await requestJob(jobId);

      if (
        mountedRef.current &&
        sequence === fetchSequenceRef.current
      ) {
        activeJobIdRef.current = nextJob.id;
        applyJob(nextJob);
      }

      return nextJob;
    },
    [applyJob, requestJob],
  );

  /* Submit a new optimization job. */

  const submit = useCallback(
    async (
      request: OptimizationJobRequest,
    ): Promise<OptimizationJob> => {
      const validationErrors =
        validateOptimizationRequest(request);

      if (validationErrors.length > 0) {
        const validationMessage =
          validationErrors.join(" ");

        setError(validationMessage);
        throw new Error(validationMessage);
      }

      const sequence = ++submitSequenceRef.current;

      fetchSequenceRef.current += 1;

      stopPolling();

      setIsSubmitting(true);
      setError(null);
      setSelectedSolutionId(null);

      latestRequestRef.current = request;
      lastStatusRef.current = null;

      const requestId = createRequestId();

      try {
        const response = await fetch(
          `${baseUrl}/optimization/jobs`,
          {
            method: "POST",
            credentials: "include",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              "Idempotency-Key": requestId,
            },
            body: JSON.stringify({
              ...request,
              weights: {
                ...DEFAULT_WEIGHTS,
                ...request.weights,
              },
              requestId,
            }),
          },
        );

        const payload = await readJson(response);

        if (!response.ok) {
          throw new Error(
            extractErrorMessage(
              payload,
              `Unable to submit optimization job (${response.status}).`,
            ),
          );
        }

        const nextJob = normalizeJob(extractJob(payload));

        if (
          mountedRef.current &&
          sequence === submitSequenceRef.current
        ) {
          activeJobIdRef.current = nextJob.id;
          applyJob(nextJob);
        }

        return nextJob;
      } catch (cause) {
        const message =
          cause instanceof Error
            ? cause.message
            : "Unable to submit optimization request.";

        if (
          mountedRef.current &&
          sequence === submitSequenceRef.current
        ) {
          setError(message);
        }

        throw cause;
      } finally {
        if (
          mountedRef.current &&
          sequence === submitSequenceRef.current
        ) {
          setIsSubmitting(false);
        }
      }
    },
    [applyJob, baseUrl, stopPolling],
  );

  /* Cancel an active optimization job. */

  const cancel = useCallback(
    async (jobId?: string): Promise<void> => {
      const targetJobId =
        jobId ?? activeJobIdRef.current;

      if (!targetJobId) {
        throw new Error(
          "There is no active optimization job to cancel.",
        );
      }

      stopPolling();

      setIsCancelling(true);
      setError(null);

      try {
        const response = await fetch(
          `${baseUrl}/optimization/jobs/${encodeURIComponent(
            targetJobId,
          )}/cancel`,
          {
            method: "POST",
            credentials: "include",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              reason: "Cancelled by user",
            }),
          },
        );

        const payload = await readJson(response);

        if (!response.ok) {
          throw new Error(
            extractErrorMessage(
              payload,
              `Unable to cancel optimization job (${response.status}).`,
            ),
          );
        }

        const nextJob = normalizeJob(extractJob(payload));

        if (mountedRef.current) {
          activeJobIdRef.current = nextJob.id;
          applyJob(nextJob);
        }
      } catch (cause) {
        const message =
          cause instanceof Error
            ? cause.message
            : "Unable to cancel optimization job.";

        if (mountedRef.current) {
          setError(message);
        }

        throw cause;
      } finally {
        if (mountedRef.current) {
          setIsCancelling(false);
        }
      }
    },
    [applyJob, baseUrl, stopPolling],
  );

  /* Select a solution from the current job. */

  const selectSolution = useCallback(
    (solutionId: string) => {
      if (
        !job?.solutions.some(
          (solution) => solution.id === solutionId,
        )
      ) {
        return;
      }

      setSelectedSolutionId(solutionId);
    },
    [job],
  );

  /* Refresh the currently active job. */

  const refresh = useCallback(async (): Promise<void> => {
    const jobId = activeJobIdRef.current;

    if (!jobId) return;

    const nextJob = await fetchJob(jobId);

    if (isTerminalStatus(nextJob.status)) {
      stopPolling();
    }
  }, [fetchJob, stopPolling]);

  /* Load paginated optimization history. */

  const loadHistory = useCallback(
    async (page = 0): Promise<void> => {
      if (!enabled) return;

      const normalizedPage = Math.max(
        0,
        Math.floor(Number.isFinite(page) ? page : 0),
      );

      const sequence = ++historySequenceRef.current;

      historyControllerRef.current?.abort();

      const controller = new AbortController();
      historyControllerRef.current = controller;

      setIsLoadingHistory(true);
      setHistoryError(null);

      try {
        const params = new URLSearchParams({
          page: String(normalizedPage),
          pageSize: String(safeHistoryPageSize),
        });

        const response = await fetch(
          `${baseUrl}/optimization/jobs?${params.toString()}`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
            signal: controller.signal,
          },
        );

        const payload = await readJson(response);

        if (!response.ok) {
          throw new Error(
            extractErrorMessage(
              payload,
              `Unable to load optimization history (${response.status}).`,
            ),
          );
        }

        const items = extractHistory(payload);
        const pagination = extractPagination(payload);

        if (
          mountedRef.current &&
          sequence === historySequenceRef.current
        ) {
          setJobs(items);
          setHistoryPagination(pagination);
        }
      } catch (cause) {
        if (
          mountedRef.current &&
          sequence === historySequenceRef.current &&
          !controller.signal.aborted
        ) {
          setHistoryError(
            cause instanceof Error
              ? cause.message
              : "Unable to load optimization history.",
          );
        }
      } finally {
        if (
          mountedRef.current &&
          sequence === historySequenceRef.current
        ) {
          setIsLoadingHistory(false);
          historyControllerRef.current = null;
        }
      }
    },
    [baseUrl, enabled, safeHistoryPageSize],
  );

  /* Clear current job state. */

  const clearJob = useCallback(() => {
    fetchSequenceRef.current += 1;

    stopPolling();

    activeJobIdRef.current = null;
    latestRequestRef.current = null;
    lastStatusRef.current = null;

    setJob(null);
    setSelectedSolutionId(null);
    setError(null);
  }, [stopPolling]);

  /* Clear error messages. */

  const clearError = useCallback(() => {
    setError(null);
    setHistoryError(null);
  }, []);

  /* Retry the most recently submitted request. */

  const retry = useCallback(async () => {
    const request = latestRequestRef.current;

    if (!request) {
      setError(
        "There is no previous optimization request to retry.",
      );

      return null;
    }

    return submit(request);
  }, [submit]);

  /* ------------------------------------------------------------------------ */
  /* Automatic polling                                                        */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (
      !enabled ||
      !autoPoll ||
      !job ||
      !isActiveStatus(job.status)
    ) {
      stopPolling();
      return;
    }

    const jobId = job.id;
    let disposed = false;

    const scheduleNext = (delay: number) => {
      if (disposed || !mountedRef.current) return;

      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
      }

      pollTimerRef.current = setTimeout(() => {
        void poll();
      }, delay);
    };

    const poll = async () => {
      if (
        disposed ||
        !mountedRef.current ||
        activeJobIdRef.current !== jobId
      ) {
        return;
      }

      pollControllerRef.current?.abort();

      const controller = new AbortController();
      pollControllerRef.current = controller;

      setIsPolling(true);

      try {
        const nextJob = await requestJob(
          jobId,
          controller.signal,
        );

        if (
          disposed ||
          controller.signal.aborted ||
          !mountedRef.current ||
          activeJobIdRef.current !== jobId
        ) {
          return;
        }

        applyJob(nextJob);

        if (isTerminalStatus(nextJob.status)) {
          setIsPolling(false);
          pollControllerRef.current = null;
          pollDelayRef.current = safePollingInterval;
          return;
        }

        pollDelayRef.current = Math.min(
          safeMaxPollingInterval,
          Math.max(
            safePollingInterval,
            pollDelayRef.current * 1.25,
          ),
        );

        scheduleNext(pollDelayRef.current);
      } catch (cause) {
        if (
          disposed ||
          controller.signal.aborted ||
          !mountedRef.current
        ) {
          return;
        }

        setError(
          cause instanceof Error
            ? cause.message
            : "Unable to refresh optimization progress.",
        );

        pollDelayRef.current = Math.min(
          safeMaxPollingInterval,
          Math.max(
            safePollingInterval,
            pollDelayRef.current * 2,
          ),
        );

        scheduleNext(pollDelayRef.current);
      } finally {
        if (
          pollControllerRef.current === controller &&
          !disposed
        ) {
          pollControllerRef.current = null;
        }
      }
    };

    pollDelayRef.current = safePollingInterval;

    scheduleNext(0);

    return () => {
      disposed = true;

      if (pollTimerRef.current) {
        clearTimeout(pollTimerRef.current);
        pollTimerRef.current = null;
      }

      pollControllerRef.current?.abort();
      pollControllerRef.current = null;
    };
  }, [
    applyJob,
    autoPoll,
    enabled,
    job?.id,
    job?.status,
    requestJob,
    safeMaxPollingInterval,
    safePollingInterval,
    stopPolling,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Return                                                                   */
  /* ------------------------------------------------------------------------ */

  return {
    job,
    jobs,
    selectedSolution,
    isSubmitting,
    isPolling,
    isCancelling,
    isLoadingHistory,
    error,
    historyError,
    historyPagination,
    isTerminal,
    isActive,
    progressPercent: job?.progress.percent ?? 0,
    submit,
    fetchJob,
    cancel,
    selectSolution,
    refresh,
    loadHistory,
    clearJob,
    clearError,
    retry,
  };
}
