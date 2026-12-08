import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  LockKeyhole,
  Save,
  Shield,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

export type PermissionAction =
  | "read"
  | "create"
  | "update"
  | "delete"
  | "approve"
  | "export"
  | "manage";

export type PermissionEffect = "allow" | "deny" | "inherit";

export interface PermissionDefinition {
  id: string;
  resource: string;
  label: string;
  description?: string;
  category: string;
  actions: PermissionAction[];
  isSensitive?: boolean;
  isSystemOnly?: boolean;
}

export interface RoleDefinition {
  id: string;
  name: string;
  description?: string;
  isSystemRole: boolean;
  isPrivileged?: boolean;
  isImmutable?: boolean;
  permissions: Record<
    string,
    PermissionEffect | undefined
  >;
}

export interface RolePermissionChange {
  roleId: string;
  permissionId: string;
  effect: PermissionEffect;
}

export interface RoleMatrixTableProps {
  roles: RoleDefinition[];
  permissions: PermissionDefinition[];
  selectedRoleId?: string;
  isLoading?: boolean;
  isSaving?: boolean;
  readOnly?: boolean;
  error?: string | null;
  onSelectedRoleChange?: (roleId: string) => void;
  onSave?: (
    roleId: string,
    changes: RolePermissionChange[],
  ) => Promise<void> | void;
  onDiscard?: (roleId: string) => void;
  onPermissionChange?: (
    roleId: string,
    permissionId: string,
    effect: PermissionEffect,
  ) => void;
  onPreviewEffectivePermissions?: (
    role: RoleDefinition,
  ) => void;
}

const ACTIONS: PermissionAction[] = [
  "read",
  "create",
  "update",
  "delete",
  "approve",
  "export",
  "manage",
];

const ACTION_LABELS: Record<
  PermissionAction,
  string
> = {
  read: "View",
  create: "Create",
  update: "Edit",
  delete: "Delete",
  approve: "Approve",
  export: "Export",
  manage: "Manage",
};

const EFFECT_LABELS: Record<
  PermissionEffect,
  string
> = {
  allow: "Allowed",
  deny: "Denied",
  inherit: "Inherited",
};

function getEffect(
  role: RoleDefinition,
  permissionId: string,
): PermissionEffect {
  return role.permissions[permissionId] ?? "inherit";
}

function createChangeKey(
  roleId: string,
  permissionId: string,
): string {
  return `${roleId}:${permissionId}`;
}

function effectFromValue(
  value: string,
): PermissionEffect {
  if (
    value === "allow" ||
    value === "deny" ||
    value === "inherit"
  ) {
    return value;
  }

  return "inherit";
}

function PermissionCell({
  role,
  permission,
  effect,
  disabled,
  onChange,
}: {
  role: RoleDefinition;
  permission: PermissionDefinition;
  effect: PermissionEffect;
  disabled: boolean;
  onChange: (effect: PermissionEffect) => void;
}) {
  const permittedActions = permission.actions;

  if (disabled) {
    return (
      <span
        className={`role-matrix-readonly role-effect-${effect}`}
        title={`${permission.label}: ${EFFECT_LABELS[effect]}`}
        aria-label={`${permission.label}: ${EFFECT_LABELS[effect]}`}
      >
        {effect === "allow" ? (
          <Check size={15} />
        ) : effect === "deny" ? (
          <X size={15} />
        ) : (
          <span>—</span>
        )}
      </span>
    );
  }

  return (
    <select
      className={`role-matrix-effect-select role-effect-${effect}`}
      value={effect}
      disabled={disabled || role.isImmutable}
      aria-label={`${role.name}: ${permission.label} permission`}
      title={`${permission.label} permission`}
      onChange={(event) =>
        onChange(effectFromValue(event.target.value))
      }
    >
      <option value="inherit">Inherit</option>
      <option value="allow">Allow</option>
      <option value="deny">Deny</option>
    </select>
  );
}

function PermissionCategory({
  category,
  permissions,
  roles,
  changes,
  expanded,
  onToggle,
  canEdit,
  onPermissionChange,
}: {
  category: string;
  permissions: PermissionDefinition[];
  roles: RoleDefinition[];
  changes: Map<string, PermissionEffect>;
  expanded: boolean;
  onToggle: () => void;
  canEdit: boolean;
  onPermissionChange: (
    roleId: string,
    permissionId: string,
    effect: PermissionEffect,
  ) => void;
}) {
  return (
    <tbody className="role-matrix-category">
      <tr className="role-matrix-category-heading">
        <td colSpan={roles.length + 1}>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
          >
            {expanded ? (
              <ChevronDown size={16} />
            ) : (
              <ChevronRight size={16} />
            )}
            <strong>{category}</strong>
            <span>{permissions.length} permissions</span>
          </button>
        </td>
      </tr>

      {expanded &&
        permissions.map((permission) => (
          <tr
            className="role-matrix-permission-row"
            key={permission.id}
          >
            <td className="role-matrix-resource-cell">
              <div>
                <span>
                  {permission.label}
                  {permission.isSensitive && (
                    <span
                      className="role-matrix-sensitive"
                      title="Sensitive permission"
                    >
                      <ShieldAlert size={12} />
                    </span>
                  )}
                  {permission.isSystemOnly && (
                    <span
                      className="role-matrix-system-only"
                      title="System-level permission"
                    >
                      <LockKeyhole size={12} />
                    </span>
                  )}
                </span>

                {permission.description && (
                  <small>{permission.description}</small>
                )}

                <small className="role-matrix-resource-name">
                  {permission.resource}
                </small>
              </div>
            </td>

            {roles.map((role) => {
              const key = createChangeKey(
                role.id,
                permission.id,
              );

              const effect =
                changes.get(key) ??
                getEffect(role, permission.id);

              const restricted =
                !canEdit ||
                role.isImmutable ||
                (permission.isSystemOnly &&
                  !role.isSystemRole);

              return (
                <td
                  className="role-matrix-value-cell"
                  key={role.id}
                >
                  {permittedActions.length === 0 ? (
                    <span className="role-matrix-no-access">
                      N/A
                    </span>
                  ) : (
                    <PermissionCell
                      role={role}
                      permission={permission}
                      effect={effect}
                      disabled={restricted}
                      onChange={(nextEffect) =>
                        onPermissionChange(
                          role.id,
                          permission.id,
                          nextEffect,
                        )
                      }
                    />
                  )}
                </td>
              );
            })}
          </tr>
        ))}
    </tbody>
  );
}

export default function RoleMatrixTable({
  roles,
  permissions,
  selectedRoleId,
  isLoading = false,
  isSaving = false,
  readOnly = false,
  error = null,
  onSelectedRoleChange,
  onSave,
  onDiscard,
  onPermissionChange,
  onPreviewEffectivePermissions,
}: RoleMatrixTableProps) {
  const initialRoleId =
    selectedRoleId ?? roles[0]?.id ?? "";

  const [internalSelectedRoleId, setInternalSelectedRoleId] =
    useState(initialRoleId);

  const [changes, setChanges] = useState<
    Map<string, PermissionEffect>
  >(() => new Map());

  const [expandedCategories, setExpandedCategories] =
    useState<Set<string>>(
      () =>
        new Set(
          permissions.map(
            (permission) => permission.category,
          ),
        ),
    );

  const [search, setSearch] = useState("");
  const [showOnlyChanged, setShowOnlyChanged] =
    useState(false);

  const activeRoleId =
    selectedRoleId ?? internalSelectedRoleId;

  const selectedRole = roles.find(
    (role) => role.id === activeRoleId,
  );

  const groupedPermissions = useMemo(() => {
    const groups = new Map<
      string,
      PermissionDefinition[]
    >();

    for (const permission of permissions) {
      const category =
        permission.category || "Other";

      const existing = groups.get(category) ?? [];
      existing.push(permission);
      groups.set(category, existing);
    }

    return Array.from(groups.entries()).map(
      ([category, items]) => ({
        category,
        permissions: items,
      }),
    );
  }, [permissions]);

  const changedEntries = useMemo(
    () =>
      Array.from(changes.entries()).map(
        ([key, effect]) => {
          const separator = key.indexOf(":");

          return {
            roleId: key.slice(0, separator),
            permissionId: key.slice(separator + 1),
            effect,
          };
        },
      ),
    [changes],
  );

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase();

    return groupedPermissions
      .map((group) => ({
        ...group,
        permissions: group.permissions.filter(
          (permission) => {
            const matchesSearch =
              !query ||
              [
                permission.label,
                permission.resource,
                permission.description,
                permission.category,
              ]
                .filter(Boolean)
                .some((value) =>
                  String(value)
                    .toLowerCase()
                    .includes(query),
                );

            const matchesChanged =
              !showOnlyChanged ||
              roles.some((role) =>
                changes.has(
                  createChangeKey(
                    role.id,
                    permission.id,
                  ),
                ),
              );

            return matchesSearch && matchesChanged;
          },
        ),
      }))
      .filter(
        (group) => group.permissions.length > 0,
      );
  }, [
    groupedPermissions,
    search,
    showOnlyChanged,
    roles,
    changes,
  ]);

  const selectedRoleChanges = changedEntries.filter(
    (change) => change.roleId === activeRoleId,
  );

  const handleRoleSelection = (roleId: string) => {
    if (selectedRoleChanges.length > 0) {
      const shouldSwitch = window.confirm(
        "There are unsaved permission changes for this role. Switch roles and keep the changes in the current editing session?",
      );

      if (!shouldSwitch) return;
    }

    setInternalSelectedRoleId(roleId);
    onSelectedRoleChange?.(roleId);
  };

  const updatePermission = (
    roleId: string,
    permissionId: string,
    effect: PermissionEffect,
  ) => {
    const role = roles.find(
      (item) => item.id === roleId,
    );

    const permission = permissions.find(
      (item) => item.id === permissionId,
    );

    if (
      !role ||
      !permission ||
      readOnly ||
      role.isImmutable ||
      (permission.isSystemOnly && !role.isSystemRole)
    ) {
      return;
    }

    const originalEffect = getEffect(
      role,
      permissionId,
    );

    const key = createChangeKey(
      roleId,
      permissionId,
    );

    setChanges((current) => {
      const next = new Map(current);

      if (effect === originalEffect) {
        next.delete(key);
      } else {
        next.set(key, effect);
      }

      return next;
    });

    onPermissionChange?.(
      roleId,
      permissionId,
      effect,
    );
  };

  const discardChanges = () => {
    if (
      changes.size > 0 &&
      !window.confirm(
        "Discard all unsaved permission changes?",
      )
    ) {
      return;
    }

    setChanges(new Map());
    onDiscard?.(activeRoleId);
  };

  const saveChanges = async () => {
    if (
      !onSave ||
      isSaving ||
      readOnly ||
      changes.size === 0
    ) {
      return;
    }

    const targetRoleChanges =
      selectedRoleChanges.map((change) => ({
        roleId: change.roleId,
        permissionId: change.permissionId,
        effect: change.effect,
      }));

    if (targetRoleChanges.length === 0) return;

    await onSave(
      activeRoleId,
      targetRoleChanges,
    );

    setChanges((current) => {
      const next = new Map(current);

      for (const change of targetRoleChanges) {
        next.delete(
          createChangeKey(
            change.roleId,
            change.permissionId,
          ),
        );
      }

      return next;
    });
  };

  const toggleCategory = (category: string) => {
    setExpandedCategories((current) => {
      const next = new Set(current);

      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }

      return next;
    });
  };

  const expandAll = () => {
    setExpandedCategories(
      new Set(
        filteredGroups.map((group) => group.category),
      ),
    );
  };

  const collapseAll = () => {
    setExpandedCategories(new Set());
  };

  const allowCount = selectedRole
    ? permissions.filter(
        (permission) =>
          getEffect(selectedRole, permission.id) ===
          "allow",
      ).length
    : 0;

  const deniedCount = selectedRole
    ? permissions.filter(
        (permission) =>
          getEffect(selectedRole, permission.id) ===
          "deny",
      ).length
    : 0;

  if (isLoading) {
    return (
      <div className="role-matrix-loading">
        <span className="org-loading-spinner" />
        <strong>Loading permission definitions</strong>
        <p>Retrieving roles and access policies.</p>
      </div>
    );
  }

  if (roles.length === 0 || permissions.length === 0) {
    return (
      <div className="role-matrix-empty">
        <Shield size={28} />
        <h3>Permission matrix unavailable</h3>
        <p>
          Provide role definitions and permission
          metadata to display the access matrix.
        </p>
      </div>
    );
  }

  return (
    <section className="role-matrix">
      <header className="role-matrix-header">
        <div>
          <div className="role-matrix-title">
            <ShieldCheck size={20} />
            <h2>Role permission matrix</h2>
          </div>
          <p>
            Review and configure resource permissions
            for platform roles.
          </p>
        </div>

        <div className="role-matrix-header-actions">
          <button
            type="button"
            className="role-matrix-utility-button"
            onClick={expandAll}
          >
            Expand all
          </button>

          <button
            type="button"
            className="role-matrix-utility-button"
            onClick={collapseAll}
          >
            Collapse all
          </button>
        </div>
      </header>

      {error && (
        <div className="role-matrix-error" role="alert">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      <div className="role-matrix-role-selector">
        <label htmlFor="role-matrix-role">
          Selected role
        </label>

        <select
          id="role-matrix-role"
          value={activeRoleId}
          onChange={(event) =>
            handleRoleSelection(event.target.value)
          }
        >
          {roles.map((role) => (
            <option
              key={role.id}
              value={role.id}
            >
              {role.name}
              {role.isSystemRole
                ? " — System"
                : " — Custom"}
            </option>
          ))}
        </select>

        {selectedRole && (
          <span
            className={
              selectedRole.isPrivileged
                ? "role-matrix-privileged-label"
                : "role-matrix-standard-label"
            }
          >
            {selectedRole.isPrivileged
              ? <ShieldAlert size={13} />
              : <ShieldCheck size={13} />}
            {selectedRole.isPrivileged
              ? "Privileged role"
              : "Standard role"}
          </span>
        )}
      </div>

      {selectedRole && (
        <div className="role-matrix-role-summary">
          <div>
            <small>Permissions allowed</small>
            <strong>{allowCount}</strong>
          </div>

          <div>
            <small>Explicitly denied</small>
            <strong>{deniedCount}</strong>
          </div>

          <div>
            <small>Unsaved changes</small>
            <strong>{selectedRoleChanges.length}</strong>
          </div>

          <div className="role-matrix-role-description">
            <small>Role description</small>
            <span>
              {selectedRole.description ||
                "No description provided."}
            </span>
          </div>
        </div>
      )}

      <div className="role-matrix-toolbar">
        <label
          className="role-matrix-search"
          htmlFor="role-matrix-search"
        >
          <input
            id="role-matrix-search"
            type="search"
            placeholder="Find a permission..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </label>

        <label className="role-matrix-changed-filter">
          <input
            type="checkbox"
            checked={showOnlyChanged}
            onChange={(event) =>
              setShowOnlyChanged(event.target.checked)
            }
          />
          Show changed permissions
        </label>

        {selectedRole && onPreviewEffectivePermissions && (
          <button
            type="button"
            className="role-matrix-utility-button"
            onClick={() =>
              onPreviewEffectivePermissions(selectedRole)
            }
          >
            <Eye size={15} />
            Preview effective access
          </button>
        )}
      </div>

      <div className="role-matrix-legend">
        <span>
          <i className="role-legend-allow">
            <Check size={11} />
          </i>
          Allow
        </span>

        <span>
          <i className="role-legend-deny">
            <X size={11} />
          </i>
          Deny
        </span>

        <span>
          <i className="role-legend-inherit">—</i>
          Inherit
        </span>

        <span className="role-matrix-legend-note">
          Inherited permissions are resolved by the backend
          policy engine.
        </span>
      </div>

      <div className="role-matrix-table-scroll">
        <table className="role-matrix-table">
          <thead>
            <tr>
              <th className="role-matrix-permission-heading">
                Permission
              </th>

              {roles.map((role) => (
                <th
                  key={role.id}
                  className={
                    role.id === activeRoleId
                      ? "role-matrix-selected-column"
                      : ""
                  }
                >
                  <span>{role.name}</span>

                  <small>
                    {role.isSystemRole
                      ? "System"
                      : "Custom"}
                  </small>

                  {role.isImmutable && (
                    <LockKeyhole
                      size={13}
                      title="Immutable role"
                    />
                  )}
                </th>
              ))}
            </tr>
          </thead>

          {filteredGroups.map((group) => (
            <PermissionCategory
              key={group.category}
              category={group.category}
              permissions={group.permissions}
              roles={roles}
              changes={changes}
              expanded={expandedCategories.has(
                group.category,
              )}
              onToggle={() =>
                toggleCategory(group.category)
              }
              canEdit={!readOnly}
              onPermissionChange={updatePermission}
            />
          ))}
        </table>

        {filteredGroups.length === 0 && (
          <div className="role-matrix-no-results">
            <AlertCircle size={18} />
            No permissions match the current filters.
          </div>
        )}
      </div>

      {selectedRole && (
        <footer className="role-matrix-footer">
          <div className="role-matrix-footer-info">
            {selectedRole.isImmutable ? (
              <>
                <LockKeyhole size={15} />
                This role is immutable.
              </>
            ) : readOnly ? (
              <>
                <Eye size={15} />
                Read-only permission view.
              </>
            ) : changes.size > 0 ? (
              <>
                <AlertCircle size={15} />
                {selectedRoleChanges.length} unsaved changes
                for this role.
              </>
            ) : (
              <>
                <CheckCircle2 size={15} />
                No unsaved changes for this role.
              </>
            )}
          </div>

          <div className="role-matrix-footer-actions">
            <button
              type="button"
              className="role-matrix-discard-button"
              onClick={discardChanges}
              disabled={
                selectedRoleChanges.length === 0 ||
                isSaving
              }
            >
              Discard
            </button>

            <button
              type="button"
              className="role-matrix-save-button"
              onClick={() => void saveChanges()}
              disabled={
                readOnly ||
                selectedRole.isImmutable ||
                selectedRoleChanges.length === 0 ||
                isSaving ||
                !onSave
              }
            >
              {isSaving ? (
                <span className="role-matrix-saving-spinner" />
              ) : (
                <Save size={16} />
              )}
              {isSaving ? "Saving..." : "Save permissions"}
            </button>
          </div>
        </footer>
      )}

      <div className="role-matrix-security-note">
        <ShieldAlert size={17} />
        <p>
          Permission changes affect access to sensitive
          fleet, financial, identity and operational data.
          Require server-side authorization, approval
          workflows for privileged changes, audit logging
          and cache invalidation after successful updates.
        </p>
      </div>
    </section>
  );
}
