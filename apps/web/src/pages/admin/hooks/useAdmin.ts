import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? "/api/v1"
).replace(/\/+$/, "");

export type AdminStatus =
  | "active"
  | "suspended"
  | "pending"
  | "archived";

export type AdminSortDirection = "asc" | "desc";

export interface AdminPagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface AdminListResponse<T> {
  items: T[];
  pagination: AdminPagination;
}

export interface AdminListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: AdminSortDirection;
  status?: string;
  organizationId?: string;
  from?: string;
  to?: string;
}

export interface AdminOrganization {
  id: string;
  name: string;
  slug: string;
  legalName?: string;
  registrationNumber?: string;
  industry?: string;
  countryCode: string;
  timezone: string;
  status: AdminStatus;
  subscriptionPlan?: string;
  fleetSize?: number;
  userCount?: number;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, unknown>;
}

export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName?: string;
  organizationId?: string;
  organizationName?: string;
  roleIds: string[];
  status: AdminStatus;
  emailVerified: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminRole {
  id: string;
  name: string;
  slug: string;
  description?: string;
  isSystemRole: boolean;
  isImmutable: boolean;
  isPrivileged: boolean;
  permissionIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminApiKey {
  id: string;
  name: string;
  keyPrefix: string;
  organizationId?: string;
  scopes: string[];
  status: AdminStatus;
  expiresAt?: string | null;
  lastUsedAt?: string | null;
  createdAt: string;
  createdBy: string;
}

export interface AdminWebhook {
  id: string;
  name: string;
  endpointUrl: string;
  organizationId?: string;
  subscribedEvents: string[];
  status: AdminStatus;
  deliveryMode: "at_least_once" | "at_most_once";
  createdAt: string;
  updatedAt: string;
  lastDeliveryAt?: string | null;
}

export interface AdminAuditActor {
  id?: string;
  name: string;
  email?: string;
  type: "user" | "service" | "system";
}

export interface AdminAuditRecord {
  id: string;
  eventType: string;
  action: string;
  description: string;
  actor: AdminAuditActor;
  organizationId?: string;
  resourceType?: string;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  outcome: "success" | "failure" | "blocked";
  severity: "info" | "warning" | "critical";
  occurredAt: string;
  correlationId?: string;
  metadata?: Record<string, unknown>;
}

export interface AdminPermission {
  id: string;
  resource: string;
  action: string;
  description?: string;
  category: string;
  sensitive?: boolean;
  systemOnly?: boolean;
}

export interface AdminWebhookEvent {
  id: string;
  name: string;
  description: string;
  category: string;
  deprecated?: boolean;
}

export interface CreateOrganizationInput {
  name: string;
  slug: string;
  legalName?: string;
  registrationNumber?: string;
  industry?: string;
  countryCode: string;
  timezone: string;
  subscriptionPlan?: string;
}

export interface UpdateOrganizationInput
  extends Partial<CreateOrganizationInput> {
  status?: AdminStatus;
}

export interface CreateAdminUserInput {
  email: string;
  firstName: string;
  lastName: string;
  organizationId?: string;
  roleIds: string[];
}

export interface UpdateAdminUserInput
  extends Partial<CreateAdminUserInput> {
  status?: AdminStatus;
}

export interface CreateAdminRoleInput {
  name: string;
  slug: string;
  description?: string;
  permissionIds: string[];
}

export interface UpdateAdminRoleInput {
  name?: string;
  description?: string;
  permissionIds?: string[];
}

export interface CreateApiKeyInput {
  name: string;
  organizationId?: string;
  scopes: string[];
  expiresAt?: string | null;
}

export interface CreatedApiKey extends AdminApiKey {
  secret: string;
}

export interface CreateWebhookInput {
  name: string;
  description?: string;
  endpointUrl: string;
  subscribedEvents: string[];
  isActive: boolean;
  deliveryMode: "at_least_once" | "at_most_once";
  timeoutSeconds: number;
  maxAttempts: number;
  initialRetryDelaySeconds: number;
  maximumRetryDelaySeconds: number;
  signingSecret?: string;
  customHeaders?: Record<string, string>;
}

export interface UpdateWebhookInput
  extends Partial<CreateWebhookInput> {}

export interface AdminAuditFilters extends AdminListParams {
  actorId?: string;
  eventType?: string;
  outcome?: string;
  severity?: string;
  resourceType?: string;
}

export interface AdminApiError {
  code?: string;
  message: string;
  details?: unknown;
  requestId?: string;
}

export class AdminRequestError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;
  readonly requestId?: string;

  constructor(
    message: string,
    status: number,
    payload?: AdminApiError,
  ) {
    super(message);
    this.name = "AdminRequestError";
    this.status = status;
    this.code = payload?.code;
    this.details = payload?.details;
    this.requestId = payload?.requestId;
  }
}

interface RequestOptions
  extends Omit<RequestInit, "body"> {
  body?: unknown;
}

function buildQueryString(
  params?: Record<
    string,
    string | number | boolean | undefined | null
  >,
): string {
  if (!params) return "";

  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (
      value === undefined ||
      value === null ||
      value === ""
    ) {
      continue;
    }

    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

async function parseResponse<T>(
  response: Response,
): Promise<T> {
  const contentType =
    response.headers.get("content-type") ?? "";

  let payload: unknown = null;

  if (
    contentType.includes("application/json") ||
    contentType.includes("+json")
  ) {
    payload = await response.json().catch(() => null);
  } else if (response.status !== 204) {
    payload = await response.text().catch(() => null);
  }

  if (!response.ok) {
    const body =
      payload && typeof payload === "object"
        ? (payload as Record<string, unknown>)
        : {};

    const nestedError =
      body.error &&
      typeof body.error === "object"
        ? (body.error as Record<string, unknown>)
        : body;

    const message =
      typeof nestedError.message === "string"
        ? nestedError.message
        : `Administrative request failed (${response.status}).`;

    throw new AdminRequestError(
      message,
      response.status,
      {
        code:
          typeof nestedError.code === "string"
            ? nestedError.code
            : undefined,
        message,
        details: nestedError.details,
        requestId:
          response.headers.get("x-request-id") ??
          (typeof nestedError.requestId === "string"
            ? nestedError.requestId
            : undefined),
      },
    );
  }

  return payload as T;
}

async function adminRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (
    options.body !== undefined &&
    !(options.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...options,
      headers,
      credentials: "include",
      cache: "no-store",
      body:
        options.body === undefined
          ? undefined
          : options.body instanceof FormData
            ? options.body
            : JSON.stringify(options.body),
    },
  );

  return parseResponse<T>(response);
}

function toListParams(
  params?: AdminListParams,
): Record<
  string,
  string | number | boolean | undefined | null
> {
  return {
    page: params?.page,
    page_size: params?.pageSize,
    search: params?.search,
    sort_by: params?.sortBy,
    sort_direction: params?.sortDirection,
    status: params?.status,
    organization_id: params?.organizationId,
    from: params?.from,
    to: params?.to,
  };
}

export const adminQueryKeys = {
  all: ["admin"] as const,

  organizations: () =>
    [...adminQueryKeys.all, "organizations"] as const,
  organizationList: (params?: AdminListParams) =>
    [...adminQueryKeys.organizations(), "list", params] as const,
  organizationDetail: (id: string) =>
    [...adminQueryKeys.organizations(), "detail", id] as const,

  users: () =>
    [...adminQueryKeys.all, "users"] as const,
  userList: (params?: AdminListParams) =>
    [...adminQueryKeys.users(), "list", params] as const,
  userDetail: (id: string) =>
    [...adminQueryKeys.users(), "detail", id] as const,

  roles: () =>
    [...adminQueryKeys.all, "roles"] as const,
  roleList: () =>
    [...adminQueryKeys.roles(), "list"] as const,
  roleDetail: (id: string) =>
    [...adminQueryKeys.roles(), "detail", id] as const,
  permissions: () =>
    [...adminQueryKeys.all, "permissions"] as const,

  apiKeys: () =>
    [...adminQueryKeys.all, "api-keys"] as const,
  apiKeyList: (params?: AdminListParams) =>
    [...adminQueryKeys.apiKeys(), "list", params] as const,

  webhooks: () =>
    [...adminQueryKeys.all, "webhooks"] as const,
  webhookList: (params?: AdminListParams) =>
    [...adminQueryKeys.webhooks(), "list", params] as const,
  webhookDetail: (id: string) =>
    [...adminQueryKeys.webhooks(), "detail", id] as const,
  webhookEvents: () =>
    [...adminQueryKeys.webhooks(), "events"] as const,

  auditLogs: () =>
    [...adminQueryKeys.all, "audit-logs"] as const,
  auditLogList: (filters?: AdminAuditFilters) =>
    [...adminQueryKeys.auditLogs(), "list", filters] as const,
};

function useAdminList<T>(
  path: string,
  queryKey: readonly unknown[],
  params?: AdminListParams,
  options?: Omit<
    UseQueryOptions<AdminListResponse<T>, Error>,
    "queryKey" | "queryFn"
  >,
) {
  return useQuery<AdminListResponse<T>, Error>({
    queryKey,
    queryFn: ({ signal }) =>
      adminRequest<AdminListResponse<T>>(
        `${path}${buildQueryString(
          toListParams(params),
        )}`,
        { signal },
      ),
    staleTime: 30_000,
    ...options,
  });
}

/* -------------------------------------------------------------------------- */
/* Organizations                                                              */
/* -------------------------------------------------------------------------- */

export function useAdminOrganizations(
  params?: AdminListParams,
  enabled = true,
) {
  return useAdminList<AdminOrganization>(
    "/admin/organizations",
    adminQueryKeys.organizationList(params),
    params,
    { enabled },
  );
}

export function useAdminOrganization(
  organizationId: string,
  enabled = true,
) {
  return useQuery<AdminOrganization, Error>({
    queryKey:
      adminQueryKeys.organizationDetail(organizationId),
    queryFn: ({ signal }) =>
      adminRequest<AdminOrganization>(
        `/admin/organizations/${encodeURIComponent(
          organizationId,
        )}`,
        { signal },
      ),
    enabled: enabled && Boolean(organizationId),
    staleTime: 30_000,
  });
}

export function useCreateOrganization() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminOrganization,
    Error,
    CreateOrganizationInput
  >({
    mutationFn: (input) =>
      adminRequest<AdminOrganization>(
        "/admin/organizations",
        {
          method: "POST",
          body: input,
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.organizations(),
      });
    },
  });
}

export function useUpdateOrganization() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminOrganization,
    Error,
    {
      organizationId: string;
      changes: UpdateOrganizationInput;
    }
  >({
    mutationFn: ({ organizationId, changes }) =>
      adminRequest<AdminOrganization>(
        `/admin/organizations/${encodeURIComponent(
          organizationId,
        )}`,
        {
          method: "PATCH",
          body: changes,
        },
      ),
    onSuccess: (organization) => {
      queryClient.setQueryData(
        adminQueryKeys.organizationDetail(
          organization.id,
        ),
        organization,
      );

      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.organizations(),
      });
    },
  });
}

/* -------------------------------------------------------------------------- */
/* Users                                                                      */
/* -------------------------------------------------------------------------- */

export function useAdminUsers(
  params?: AdminListParams,
  enabled = true,
) {
  return useAdminList<AdminUser>(
    "/admin/users",
    adminQueryKeys.userList(params),
    params,
    { enabled },
  );
}

export function useAdminUser(
  userId: string,
  enabled = true,
) {
  return useQuery<AdminUser, Error>({
    queryKey: adminQueryKeys.userDetail(userId),
    queryFn: ({ signal }) =>
      adminRequest<AdminUser>(
        `/admin/users/${encodeURIComponent(userId)}`,
        { signal },
      ),
    enabled: enabled && Boolean(userId),
    staleTime: 30_000,
  });
}

export function useCreateAdminUser() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminUser,
    Error,
    CreateAdminUserInput
  >({
    mutationFn: (input) =>
      adminRequest<AdminUser>("/admin/users", {
        method: "POST",
        body: input,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.users(),
      });
    },
  });
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminUser,
    Error,
    {
      userId: string;
      changes: UpdateAdminUserInput;
    }
  >({
    mutationFn: ({ userId, changes }) =>
      adminRequest<AdminUser>(
        `/admin/users/${encodeURIComponent(userId)}`,
        {
          method: "PATCH",
          body: changes,
        },
      ),
    onSuccess: (user) => {
      queryClient.setQueryData(
        adminQueryKeys.userDetail(user.id),
        user,
      );

      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.users(),
      });
    },
  });
}

/* -------------------------------------------------------------------------- */
/* Roles and permissions                                                      */
/* -------------------------------------------------------------------------- */

export function useAdminRoles(enabled = true) {
  return useQuery<AdminRole[], Error>({
    queryKey: adminQueryKeys.roleList(),
    queryFn: ({ signal }) =>
      adminRequest<AdminRole[]>("/admin/roles", {
        signal,
      }),
    enabled,
    staleTime: 60_000,
  });
}

export function useAdminRole(
  roleId: string,
  enabled = true,
) {
  return useQuery<AdminRole, Error>({
    queryKey: adminQueryKeys.roleDetail(roleId),
    queryFn: ({ signal }) =>
      adminRequest<AdminRole>(
        `/admin/roles/${encodeURIComponent(roleId)}`,
        { signal },
      ),
    enabled: enabled && Boolean(roleId),
    staleTime: 30_000,
  });
}

export function useAdminPermissions(enabled = true) {
  return useQuery<AdminPermission[], Error>({
    queryKey: adminQueryKeys.permissions(),
    queryFn: ({ signal }) =>
      adminRequest<AdminPermission[]>(
        "/admin/permissions",
        { signal },
      ),
    enabled,
    staleTime: 5 * 60_000,
  });
}

export function useCreateAdminRole() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminRole,
    Error,
    CreateAdminRoleInput
  >({
    mutationFn: (input) =>
      adminRequest<AdminRole>("/admin/roles", {
        method: "POST",
        body: input,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.roles(),
      });
    },
  });
}

export function useUpdateAdminRole() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminRole,
    Error,
    {
      roleId: string;
      changes: UpdateAdminRoleInput;
    }
  >({
    mutationFn: ({ roleId, changes }) =>
      adminRequest<AdminRole>(
        `/admin/roles/${encodeURIComponent(roleId)}`,
        {
          method: "PATCH",
          body: changes,
        },
      ),
    onSuccess: (role) => {
      queryClient.setQueryData(
        adminQueryKeys.roleDetail(role.id),
        role,
      );

      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.roles(),
      });
    },
  });
}

export function useUpdateRolePermissions() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminRole,
    Error,
    {
      roleId: string;
      changes: Array<{
        permissionId: string;
        effect: "allow" | "deny" | "inherit";
      }>;
    }
  >({
    mutationFn: ({ roleId, changes }) =>
      adminRequest<AdminRole>(
        `/admin/roles/${encodeURIComponent(
          roleId,
        )}/permissions`,
        {
          method: "PUT",
          body: { changes },
        },
      ),
    onSuccess: (role) => {
      queryClient.setQueryData(
        adminQueryKeys.roleDetail(role.id),
        role,
      );

      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.roles(),
      });

      void queryClient.invalidateQueries({
        queryKey: ["auth", "session"],
      });
    },
  });
}

/* -------------------------------------------------------------------------- */
/* API keys                                                                   */
/* -------------------------------------------------------------------------- */

export function useAdminApiKeys(
  params?: AdminListParams,
  enabled = true,
) {
  return useAdminList<AdminApiKey>(
    "/admin/api-keys",
    adminQueryKeys.apiKeyList(params),
    params,
    { enabled },
  );
}

export function useCreateAdminApiKey() {
  const queryClient = useQueryClient();

  return useMutation<
    CreatedApiKey,
    Error,
    CreateApiKeyInput
  >({
    mutationFn: (input) =>
      adminRequest<CreatedApiKey>(
        "/admin/api-keys",
        {
          method: "POST",
          body: input,
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.apiKeys(),
      });
    },
  });
}

export function useRevokeAdminApiKey() {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    Error,
    { apiKeyId: string; reason?: string }
  >({
    mutationFn: ({ apiKeyId, reason }) =>
      adminRequest<void>(
        `/admin/api-keys/${encodeURIComponent(
          apiKeyId,
        )}/revoke`,
        {
          method: "POST",
          body: { reason },
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.apiKeys(),
      });
    },
  });
}

/* -------------------------------------------------------------------------- */
/* Webhooks                                                                   */
/* -------------------------------------------------------------------------- */

export function useAdminWebhooks(
  params?: AdminListParams,
  enabled = true,
) {
  return useAdminList<AdminWebhook>(
    "/admin/webhooks",
    adminQueryKeys.webhookList(params),
    params,
    { enabled },
  );
}

export function useAdminWebhook(
  webhookId: string,
  enabled = true,
) {
  return useQuery<AdminWebhook, Error>({
    queryKey: adminQueryKeys.webhookDetail(webhookId),
    queryFn: ({ signal }) =>
      adminRequest<AdminWebhook>(
        `/admin/webhooks/${encodeURIComponent(
          webhookId,
        )}`,
        { signal },
      ),
    enabled: enabled && Boolean(webhookId),
    staleTime: 30_000,
  });
}

export function useAdminWebhookEvents(enabled = true) {
  return useQuery<AdminWebhookEvent[], Error>({
    queryKey: adminQueryKeys.webhookEvents(),
    queryFn: ({ signal }) =>
      adminRequest<AdminWebhookEvent[]>(
        "/admin/webhooks/events",
        { signal },
      ),
    enabled,
    staleTime: 5 * 60_000,
  });
}

export function useCreateAdminWebhook() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminWebhook,
    Error,
    CreateWebhookInput
  >({
    mutationFn: (input) =>
      adminRequest<AdminWebhook>(
        "/admin/webhooks",
        {
          method: "POST",
          body: input,
        },
      ),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.webhooks(),
      });
    },
  });
}

export function useUpdateAdminWebhook() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminWebhook,
    Error,
    {
      webhookId: string;
      changes: UpdateWebhookInput;
    }
  >({
    mutationFn: ({ webhookId, changes }) =>
      adminRequest<AdminWebhook>(
        `/admin/webhooks/${encodeURIComponent(
          webhookId,
        )}`,
        {
          method: "PATCH",
          body: changes,
        },
      ),
    onSuccess: (webhook) => {
      queryClient.setQueryData(
        adminQueryKeys.webhookDetail(webhook.id),
        webhook,
      );

      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.webhooks(),
      });
    },
  });
}

export function useDeleteAdminWebhook() {
  const queryClient = useQueryClient();

  return useMutation<
    void,
    Error,
    { webhookId: string }
  >({
    mutationFn: ({ webhookId }) =>
      adminRequest<void>(
        `/admin/webhooks/${encodeURIComponent(
          webhookId,
        )}`,
        { method: "DELETE" },
      ),
    onSuccess: (_result, variables) => {
      queryClient.removeQueries({
        queryKey: adminQueryKeys.webhookDetail(
          variables.webhookId,
        ),
      });

      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.webhooks(),
      });
    },
  });
}

export function useTestAdminWebhook() {
  return useMutation<
    { accepted: boolean; deliveryId?: string },
    Error,
    { webhookId: string }
  >({
    mutationFn: ({ webhookId }) =>
      adminRequest(
        `/admin/webhooks/${encodeURIComponent(
          webhookId,
        )}/test`,
        { method: "POST", body: {} },
      ),
  });
}

/* -------------------------------------------------------------------------- */
/* Audit logs                                                                 */
/* -------------------------------------------------------------------------- */

export function useAdminAuditLogs(
  filters?: AdminAuditFilters,
  enabled = true,
) {
  return useQuery<
    AdminListResponse<AdminAuditRecord>,
    Error
  >({
    queryKey: adminQueryKeys.auditLogList(filters),
    queryFn: ({ signal }) =>
      adminRequest<
        AdminListResponse<AdminAuditRecord>
      >(
        `/admin/audit-logs${buildQueryString({
          ...toListParams(filters),
          actor_id: filters?.actorId,
          event_type: filters?.eventType,
          outcome: filters?.outcome,
          severity: filters?.severity,
          resource_type: filters?.resourceType,
        })}`,
        { signal },
      ),
    enabled,
    staleTime: 15_000,
  });
}

export function useExportAdminAuditLogs() {
  return useMutation<
    Blob,
    Error,
    {
      filters?: AdminAuditFilters;
      format: "csv" | "json";
    }
  >({
    mutationFn: async ({ filters, format }) => {
      const response = await fetch(
        `${API_BASE_URL}/admin/audit-logs/export${buildQueryString(
          {
            ...toListParams(filters),
            actor_id: filters?.actorId,
            event_type: filters?.eventType,
            outcome: filters?.outcome,
            severity: filters?.severity,
            resource_type: filters?.resourceType,
            format,
          },
        )}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          headers: {
            Accept:
              format === "csv"
                ? "text/csv"
                : "application/json",
          },
        },
      );

      if (!response.ok) {
        await parseResponse(response);
      }

      return response.blob();
    },
  });
}

/* -------------------------------------------------------------------------- */
/* Administrative operation helpers                                          */
/* -------------------------------------------------------------------------- */

export function useSuspendOrganization() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminOrganization,
    Error,
    { organizationId: string; reason: string }
  >({
    mutationFn: ({ organizationId, reason }) =>
      adminRequest<AdminOrganization>(
        `/admin/organizations/${encodeURIComponent(
          organizationId,
        )}/suspend`,
        {
          method: "POST",
          body: { reason },
        },
      ),
    onSuccess: (organization) => {
      queryClient.setQueryData(
        adminQueryKeys.organizationDetail(
          organization.id,
        ),
        organization,
      );

      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.organizations(),
      });
    },
  });
}

export function useReactivateOrganization() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminOrganization,
    Error,
    { organizationId: string; reason?: string }
  >({
    mutationFn: ({ organizationId, reason }) =>
      adminRequest<AdminOrganization>(
        `/admin/organizations/${encodeURIComponent(
          organizationId,
        )}/reactivate`,
        {
          method: "POST",
          body: { reason },
        },
      ),
    onSuccess: (organization) => {
      queryClient.setQueryData(
        adminQueryKeys.organizationDetail(
          organization.id,
        ),
        organization,
      );

      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.organizations(),
      });
    },
  });
}

export function useDisableAdminUser() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminUser,
    Error,
    { userId: string; reason: string }
  >({
    mutationFn: ({ userId, reason }) =>
      adminRequest<AdminUser>(
        `/admin/users/${encodeURIComponent(
          userId,
        )}/disable`,
        {
          method: "POST",
          body: { reason },
        },
      ),
    onSuccess: (user) => {
      queryClient.setQueryData(
        adminQueryKeys.userDetail(user.id),
        user,
      );

      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.users(),
      });
    },
  });
}

export function useEnableAdminUser() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminUser,
    Error,
    { userId: string; reason?: string }
  >({
    mutationFn: ({ userId, reason }) =>
      adminRequest<AdminUser>(
        `/admin/users/${encodeURIComponent(
          userId,
        )}/enable`,
        {
          method: "POST",
          body: { reason },
        },
      ),
    onSuccess: (user) => {
      queryClient.setQueryData(
        adminQueryKeys.userDetail(user.id),
        user,
      );

      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.users(),
      });
    },
  });
}
