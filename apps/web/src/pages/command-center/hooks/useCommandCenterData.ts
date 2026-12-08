import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

import type { DispatchRequest } from "../components/DispatchQuickBar";
import type { OperationalAlert } from "../components/ActiveAlertsDrawer";

export interface CommandCenterOverview {
  totalVehicles: number;
  activeVehicles: number;
  activeTrips: number;
  openAlerts: number;
}

export type CommandVehicleStatus =
  | "available"
  | "idle"
  | "ready"
  | "active"
  | "in_transit"
  | "on_trip"
  | "in_use"
  | "maintenance"
  | "under_maintenance"
  | "offline"
  | "inactive"
  | "disconnected"
  | string;

export interface CommandVehicle {
  id: string;
  registrationNumber: string;
  status: CommandVehicleStatus;

  make?: string | null;
  model?: string | null;
  driverName?: string | null;

  latitude?: number | null;
  longitude?: number | null;
  lastPositionAt?: string | null;

  speedKph?: number | null;
  fuelLevelPercent?: number | null;
  batteryLevelPercent?: number | null;

  assignedTripId?: string | null;
}

export type CommandTripStatus =
  | "scheduled"
  | "in_progress"
  | "in_transit"
  | "active"
  | "delayed"
  | "at_risk"
  | "completed"
  | "cancelled"
  | "failed"
  | string;

export interface CommandTrip {
  id: string;
  reference: string;
  status: CommandTripStatus;

  origin: string;
  destination: string;

  vehicleId?: string | null;
  vehicleRegistration?: string | null;
  driverName?: string | null;

  startedAt?: string | null;
  expectedArrivalAt?: string | null;

  progressPercent?: number | null;
  distanceRemainingKm?: number | null;
  currentLocation?: string | null;
}

export type CommandAlert = OperationalAlert;

interface CommandCenterResponse<T> {
  data?: T;
  success?: boolean;
  message?: string;
}

interface ApiErrorPayload {
  detail?: string;
  message?: string;
  error?: string;
}

interface CommandCenterState {
  overview: CommandCenterOverview | null;
  vehicles: CommandVehicle[];
  activeTrips: CommandTrip[];
  alerts: CommandAlert[];
}

const EMPTY_STATE: CommandCenterState = {
  overview: null,
  vehicles: [],
  activeTrips: [],
  alerts: [],
};

const DEFAULT_API_BASE = "/api/v1/command-center";

function getApiBaseUrl(): string {
  const configuredBase = import.meta.env
    .VITE_COMMAND_CENTER_API_BASE_URL as string | undefined;

  if (configuredBase?.trim()) {
    return configuredBase.trim().replace(/\/+$/, "");
  }

  const applicationBase = (
    import.meta.env.VITE_API_BASE_URL as string | undefined
  )?.trim();

  if (!applicationBase) {
    return DEFAULT_API_BASE;
  }

  const normalizedBase = applicationBase.replace(/\/+$/, "");

  if (normalizedBase.endsWith("/api/v1")) {
    return `${normalizedBase}/command-center`;
  }

  return `${normalizedBase}/api/v1/command-center`;
}

const API_BASE_URL = getApiBaseUrl();

class CommandCenterApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CommandCenterApiError";
    this.status = status;
  }
}

async function readApiResponse<T>(
  response: Response,
): Promise<T> {
  const contentType = response.headers.get("content-type") || "";

  let payload: unknown = null;

  if (contentType.includes("application/json")) {
    payload = await response.json();
  } else {
    const text = await response.text();

    if (text.trim()) {
      payload = text;
    }
  }

  if (!response.ok) {
    const errorPayload = payload as ApiErrorPayload | null;

    const message =
      errorPayload &&
      typeof errorPayload === "object" &&
      ("detail" in errorPayload ||
        "message" in errorPayload ||
        "error" in errorPayload)
        ? errorPayload.detail ||
          errorPayload.message ||
          errorPayload.error
        : typeof payload === "string"
          ? payload
          : `Command Center request failed (${response.status}).`;

    throw new CommandCenterApiError(
      message || "The request could not be completed.",
      response.status,
    );
  }

  if (payload === null) {
    return undefined as T;
  }

  if (
    typeof payload === "object" &&
    payload !== null &&
    "data" in payload
  ) {
    return (payload as CommandCenterResponse<T>).data as T;
  }

  return payload as T;
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  return readApiResponse<T>(response);
}

function normalizeArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function normalizeOverview(
  value: unknown,
): CommandCenterOverview | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const overview = value as Record<string, unknown>;

  const numericFields = [
    "totalVehicles",
    "activeVehicles",
    "activeTrips",
    "openAlerts",
  ] as const;

  for (const field of numericFields) {
    if (
      typeof overview[field] !== "number" ||
      !Number.isFinite(overview[field])
    ) {
      return null;
    }
  }

  return {
    totalVehicles: overview["totalVehicles"] as number,
    activeVehicles: overview["activeVehicles"] as number,
    activeTrips: overview["activeTrips"] as number,
    openAlerts: overview["openAlerts"] as number,
  };
}

function normalizeVehicles(value: unknown): CommandVehicle[] {
  return normalizeArray<CommandVehicle>(value).filter(
    (vehicle) =>
      typeof vehicle.id === "string" &&
      typeof vehicle.registrationNumber === "string" &&
      typeof vehicle.status === "string",
  );
}

function normalizeTrips(value: unknown): CommandTrip[] {
  return normalizeArray<CommandTrip>(value).filter(
    (trip) =>
      typeof trip.id === "string" &&
      typeof trip.reference === "string" &&
      typeof trip.status === "string",
  );
}

function normalizeAlerts(value: unknown): CommandAlert[] {
  return normalizeArray<CommandAlert>(value).filter(
    (alert) =>
      typeof alert.id === "string" &&
      typeof alert.title === "string" &&
      typeof alert.description === "string" &&
      typeof alert.severity === "string" &&
      typeof alert.occurredAt === "string",
  );
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "An unexpected Command Center error occurred.";
}

function isNetworkError(error: unknown): boolean {
  return (
    error instanceof TypeError ||
    (error instanceof CommandCenterApiError &&
      error.status >= 500)
  );
}

export interface UseCommandCenterDataResult
  extends CommandCenterState {
  selectedTrip: CommandTrip | null;
  selectedVehicleId: string | null;

  isLoading: boolean;
  isRefreshing: boolean;
  isOnline: boolean;
  error: string | null;

  isAlertsOpen: boolean;
  setIsAlertsOpen: Dispatch<SetStateAction<boolean>>;

  refresh: () => Promise<void>;
  selectVehicle: (vehicleId: string | null) => void;
  selectTrip: (tripId: string | null) => void;

  dispatchVehicle: (
    request: DispatchRequest,
  ) => Promise<void>;

  acknowledgeAlert: (alertId: string) => Promise<void>;
}

export function useCommandCenterData(): UseCommandCenterDataResult {
  const [data, setData] = useState<CommandCenterState>(EMPTY_STATE);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedVehicleId, setSelectedVehicleId] =
    useState<string | null>(null);

  const [selectedTripId, setSelectedTripId] =
    useState<string | null>(null);

  const [isAlertsOpen, setIsAlertsOpen] = useState(false);

  const [acknowledgingAlertIds, setAcknowledgingAlertIds] =
    useState<string[]>([]);

  const requestControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(false);
  const requestSequenceRef = useRef(0);

  const refresh = useCallback(async () => {
    if (!mountedRef.current) {
      return;
    }

    requestControllerRef.current?.abort();

    const controller = new AbortController();
    requestControllerRef.current = controller;

    const requestSequence = ++requestSequenceRef.current;

    setIsRefreshing(true);
    setError(null);

    if (!data.overview && data.vehicles.length === 0) {
      setIsLoading(true);
    }

    const resources = [
      {
        key: "overview",
        endpoint: "/overview",
      },
      {
        key: "vehicles",
        endpoint: "/vehicles",
      },
      {
        key: "trips",
        endpoint: "/trips?status=active",
      },
      {
        key: "alerts",
        endpoint: "/alerts",
      },
    ] as const;

    const results = await Promise.allSettled(
      resources.map((resource) =>
        apiRequest<unknown>(resource.endpoint, {
          method: "GET",
          signal: controller.signal,
        }),
      ),
    );

    if (
      !mountedRef.current ||
      controller.signal.aborted ||
      requestSequence !== requestSequenceRef.current
    ) {
      return;
    }

    const nextState: Partial<CommandCenterState> = {};
    const failures: string[] = [];
    let networkFailure = false;

    results.forEach((result, index) => {
      const resource = resources[index];

      if (result.status === "rejected") {
        failures.push(
          `${resource?.key ?? "Unknown resource"}: ${getErrorMessage(result.reason)}`,
        );

        if (isNetworkError(result.reason)) {
          networkFailure = true;
        }

        return;
      }

      const payload = result.value;

      switch (resource?.key) {
        case "overview":
          nextState.overview = normalizeOverview(payload);
          break;

        case "vehicles":
          nextState.vehicles = normalizeVehicles(payload);
          break;

        case "trips":
          nextState.activeTrips = normalizeTrips(payload);
          break;

        case "alerts":
          nextState.alerts = normalizeAlerts(payload);
          break;
      }
    });

    if (Object.keys(nextState).length > 0) {
      setData((current) => ({
        ...current,
        ...nextState,
      }));
    }

    setIsOnline(!networkFailure);

    if (failures.length > 0) {
      setError(
        `Some Command Center data could not be refreshed: ${failures.join(
          "; ",
        )}`,
      );
    } else {
      setError(null);
    }

    setIsLoading(false);
    setIsRefreshing(false);
  }, [data.overview, data.vehicles.length]);

  useEffect(() => {
    mountedRef.current = true;

    const handleOnline = () => {
      setIsOnline(true);
      void refresh();
    };

    const handleOffline = () => {
      setIsOnline(false);
      setError("Your device is offline. Live fleet data may be outdated.");
    };

    setIsOnline(navigator.onLine);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    void refresh();

    return () => {
      mountedRef.current = false;

      requestControllerRef.current?.abort();
      requestSequenceRef.current += 1;

      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refresh]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (navigator.onLine && mountedRef.current) {
        void refresh();
      }
    }, 30_000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [refresh]);

  const selectedTrip = useMemo(() => {
    if (selectedTripId) {
      const matchingTrip = data.activeTrips.find(
        (trip) => trip.id === selectedTripId,
      );

      if (matchingTrip) {
        return matchingTrip;
      }
    }

    return data.activeTrips[0] ?? null;
  }, [data.activeTrips, selectedTripId]);

  const selectVehicle = useCallback(
    (vehicleId: string | null) => {
      setSelectedVehicleId(vehicleId);
    },
    [],
  );

  const selectTrip = useCallback((tripId: string | null) => {
    setSelectedTripId(tripId);
  }, []);

  const dispatchVehicle = useCallback(
    async (request: DispatchRequest) => {
      if (!navigator.onLine) {
        throw new Error(
          "You are offline. Reconnect before submitting a dispatch request.",
        );
      }

      if (!request.vehicleId || !request.destination.trim()) {
        throw new Error(
          "A vehicle and destination are required.",
        );
      }

      await apiRequest<unknown>("/dispatch", {
        method: "POST",
        body: JSON.stringify(request),
      });

      await refresh();
    },
    [refresh],
  );

  const acknowledgeAlert = useCallback(
    async (alertId: string) => {
      if (!alertId) {
        throw new Error("An alert ID is required.");
      }

      if (!navigator.onLine) {
        throw new Error(
          "You are offline. Reconnect before acknowledging an alert.",
        );
      }

      if (acknowledgingAlertIds.includes(alertId)) {
        return;
      }

      setAcknowledgingAlertIds((current) => [
        ...current,
        alertId,
      ]);

      try {
        await apiRequest<unknown>(
          `/alerts/${encodeURIComponent(alertId)}/acknowledge`,
          {
            method: "POST",
            body: JSON.stringify({}),
          },
        );

        setData((current) => ({
          ...current,
          alerts: current.alerts.map((alert) =>
            alert.id === alertId
              ? {
                  ...alert,
                  status: "acknowledged",
                }
              : alert,
          ),
        }));

        await refresh();
      } finally {
        setAcknowledgingAlertIds((current) =>
          current.filter((id) => id !== alertId),
        );
      }
    },
    [acknowledgingAlertIds, refresh],
  );

  return {
    ...data,

    selectedTrip,
    selectedVehicleId,

    isLoading,
    isRefreshing,
    isOnline,
    error,

    isAlertsOpen,
    setIsAlertsOpen,

    refresh,
    selectVehicle,
    selectTrip,

    dispatchVehicle,
    acknowledgeAlert,
  };
}
