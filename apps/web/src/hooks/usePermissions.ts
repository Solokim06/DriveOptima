import { useMemo } from "react";
import { useAuth } from "./useAuth";

export type PermissionMode = "all" | "any";

export interface PermissionCheckOptions {
  mode?: PermissionMode;
  allowSuperAdmin?: boolean;
}

export interface PermissionState {
  permissions: string[];
  roles: string[];
  isAuthenticated: boolean;
  isLoading: boolean;
  isSuperAdmin: boolean;
}

const SUPER_ADMIN_ROLES = new Set([
  "super_admin",
  "platform_admin",
]);

function normalizePermission(
  permission: string,
): string {
  return permission.trim().toLowerCase();
}

function normalizeRole(role: string): string {
  return role.trim().toLowerCase();
}

function hasPermission(
  grantedPermissions: Set<string>,
  requestedPermission: string,
): boolean {
  const requested = normalizePermission(
    requestedPermission,
  );

  if (!requested) {
    return false;
  }

  if (grantedPermissions.has("*")) {
    return true;
  }

  if (grantedPermissions.has(requested)) {
    return true;
  }

  const segments = requested.split(".");

  while (segments.length > 1) {
    segments.pop();

    const wildcard = `${segments.join(".")}.*`;

    if (grantedPermissions.has(wildcard)) {
      return true;
    }
  }

  return false;
}

/**
 * Centralized UI permission checks.
 *
 * This hook controls presentation and navigation only.
 * Every protected operation must also be authorized
 * independently by the backend.
 */
export function usePermissions(): PermissionState & {
  can: (permission: string) => boolean;
  canAll: (permissions: string[]) => boolean;
  canAny: (permissions: string[]) => boolean;
  canAccess: (
    permissions: string[],
    options?: PermissionCheckOptions,
  ) => boolean;
  hasRole: (role: string) => boolean;
  hasAnyRole: (roles: string[]) => boolean;
  hasAllRoles: (roles: string[]) => boolean;
} {
  const {
    user,
    isAuthenticated,
    isLoading,
  } = useAuth({ allowDevPreview: true });

  const permissions = useMemo(
    () =>
      (user?.permissions ?? [])
        .map(normalizePermission)
        .filter(Boolean),
    [user?.permissions],
  );

  const roles = useMemo(
    () => [
      normalizeRole(user?.role ?? ""),
    ].filter(Boolean),
    [user?.role],
  );

  const permissionSet = useMemo(
    () => new Set(permissions),
    [permissions],
  );

  const roleSet = useMemo(
    () => new Set(roles),
    [roles],
  );

  const isSuperAdmin = roles.some((role) =>
    SUPER_ADMIN_ROLES.has(role),
  );

  const can = (permission: string): boolean => {
    if (!isAuthenticated) {
      return false;
    }

    return hasPermission(
      permissionSet,
      permission,
    );
  };

  const canAll = (
    requestedPermissions: string[],
  ): boolean => {
    if (!isAuthenticated) {
      return false;
    }

    if (requestedPermissions.length === 0) {
      return false;
    }

    return requestedPermissions.every(can);
  };

  const canAny = (
    requestedPermissions: string[],
  ): boolean => {
    if (!isAuthenticated) {
      return false;
    }

    if (requestedPermissions.length === 0) {
      return false;
    }

    return requestedPermissions.some(can);
  };

  const canAccess = (
    requestedPermissions: string[],
    options: PermissionCheckOptions = {},
  ): boolean => {
    const {
      mode = "all",
      allowSuperAdmin = true,
    } = options;

    if (!isAuthenticated) {
      return false;
    }

    if (
      allowSuperAdmin &&
      isSuperAdmin
    ) {
      return true;
    }

    return mode === "all"
      ? canAll(requestedPermissions)
      : canAny(requestedPermissions);
  };

  const hasRole = (role: string): boolean => {
    if (!isAuthenticated) {
      return false;
    }

    return roleSet.has(normalizeRole(role));
  };

  const hasAnyRole = (
    requestedRoles: string[],
  ): boolean => {
    if (!isAuthenticated) {
      return false;
    }

    return requestedRoles.some((role) =>
      roleSet.has(normalizeRole(role)),
    );
  };

  const hasAllRoles = (
    requestedRoles: string[],
  ): boolean => {
    if (!isAuthenticated) {
      return false;
    }

    if (requestedRoles.length === 0) {
      return false;
    }

    return requestedRoles.every((role) =>
      roleSet.has(normalizeRole(role)),
    );
  };

  return {
    permissions,
    roles,
    isAuthenticated,
    isLoading,
    isSuperAdmin,
    can,
    canAll,
    canAny,
    canAccess,
    hasRole,
    hasAnyRole,
    hasAllRoles,
  };
}

export default usePermissions;
