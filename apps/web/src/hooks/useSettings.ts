import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  JsonValue,
} from "@driveoptima/shared-types";

export interface UserApplicationSettings {
  id: string;
  userId: string;
  tenantId?: string;
  locale: string;
  timeZone: string;
  theme: "light" | "dark" | "system";
  dateFormat: string;
  timeFormat: "12h" | "24h";
  distanceUnit: "km" | "mi";
  temperatureUnit: "celsius" | "fahrenheit";
  notificationsEnabled: boolean;
  emailNotificationsEnabled: boolean;
  pushNotificationsEnabled: boolean;
  soundEnabled: boolean;
  preferences: Record<string, JsonValue>;
  updatedAt: string;
  version?: number;
}

export type SettingsUpdate = Partial<
  Omit<
    UserApplicationSettings,
    | "id"
    | "userId"
    | "tenantId"
    | "updatedAt"
    | "version"
  >
>;

export interface SettingsMutationContext {
  previousSettings:
    | UserApplicationSettings
    | undefined;
}

interface SettingsApiErrorResponse {
  detail?: string;
  message?: string;
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "");

export const SETTINGS_QUERY_KEY = [
  "settings",
  "current-user",
] as const;

export class SettingsApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "SettingsApiError";
  }
}

async function settingsRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (
    options.body &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
    },
  );

  if (!response.ok) {
    let message =
      `Settings request failed (${response.status}).`;

    try {
      const payload =
        (await response.json()) as SettingsApiErrorResponse;

      message =
        payload.detail ||
        payload.message ||
        message;
    } catch {
      // Preserve the generic HTTP error.
    }

    throw new SettingsApiError(
      message,
      response.status,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

async function fetchSettings():
Promise<UserApplicationSettings> {
  return settingsRequest<UserApplicationSettings>(
    "/settings/me",
  );
}

async function updateSettings(
  updates: SettingsUpdate,
): Promise<UserApplicationSettings> {
  return settingsRequest<UserApplicationSettings>(
    "/settings/me",
    {
      method: "PATCH",
      body: JSON.stringify(updates),
    },
  );
}

export function useSettings() {
  const queryClient = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: SETTINGS_QUERY_KEY,
    queryFn: fetchSettings,
    staleTime: 5 * 60_000,
    gcTime: 30 * 60_000,
    retry: (failureCount, error) => {
      if (
        error instanceof SettingsApiError &&
        [401, 403, 404].includes(error.status)
      ) {
        return false;
      }

      return failureCount < 2;
    },
  });

  const updateMutation = useMutation<
    UserApplicationSettings,
    Error,
    SettingsUpdate,
    SettingsMutationContext
  >({
    mutationFn: updateSettings,

    onMutate: async (updates) => {
      await queryClient.cancelQueries({
        queryKey: SETTINGS_QUERY_KEY,
      });

      const previousSettings =
        queryClient.getQueryData<UserApplicationSettings>(
          SETTINGS_QUERY_KEY,
        );

      if (previousSettings) {
        queryClient.setQueryData<
          UserApplicationSettings
        >(
          SETTINGS_QUERY_KEY,
          {
            ...previousSettings,
            ...updates,
            preferences: {
              ...previousSettings.preferences,
              ...updates.preferences,
            },
          },
        );
      }

      return { previousSettings };
    },

    onError: (_error, _updates, context) => {
      if (context?.previousSettings) {
        queryClient.setQueryData(
          SETTINGS_QUERY_KEY,
          context.previousSettings,
        );
      }
    },

    onSuccess: (updatedSettings) => {
      queryClient.setQueryData(
        SETTINGS_QUERY_KEY,
        updatedSettings,
      );
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: SETTINGS_QUERY_KEY,
      });
    },
  });

  const updatePreference = async (
    key: string,
    value: JsonValue,
  ) => {
    const currentPreferences =
      settingsQuery.data?.preferences ?? {};

    return updateMutation.mutateAsync({
      preferences: {
        ...currentPreferences,
        [key]: value,
      },
    });
  };

  const getPreference = <T extends JsonValue>(
    key: string,
    fallback: T,
  ): T => {
    const value =
      settingsQuery.data?.preferences[key];

    return (value === undefined
      ? fallback
      : value) as T;
  };

  return {
    settings: settingsQuery.data ?? null,

    isLoading: settingsQuery.isPending,

    isFetching: settingsQuery.isFetching,

    isSaving: updateMutation.isPending,

    isError:
      settingsQuery.isError ||
      updateMutation.isError,

    error:
      settingsQuery.error ??
      updateMutation.error ??
      null,

    updateSettings: updateMutation.mutateAsync,

    updatePreference,

    getPreference,

    refresh: settingsQuery.refetch,

    clearError: updateMutation.reset,
  };
}

export default useSettings;
