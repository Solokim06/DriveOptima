import type {
  EntityId,
  ISODateTime,
  JsonObject,
  TenantId,
} from "./common";

export type UserStatus =
  | "pending_verification"
  | "active"
  | "suspended"
  | "locked"
  | "deactivated"
  | "deleted";

export type UserRole =
  | "platform_owner"
  | "platform_admin"
  | "tenant_owner"
  | "tenant_admin"
  | "fleet_manager"
  | "operations_manager"
  | "dispatcher"
  | "safety_manager"
  | "maintenance_manager"
  | "finance_manager"
  | "analyst"
  | "driver"
  | "technician"
  | "viewer"
  | "custom";

export type AuthenticationMethod =
  | "password"
  | "oauth"
  | "sso"
  | "passkey"
  | "api_token"
  | "service_account";

export type MfaMethod =
  | "totp"
  | "email_otp"
  | "sms_otp"
  | "webauthn"
  | "recovery_code";

export type SessionStatus =
  | "active"
  | "revoked"
  | "expired";

export type OAuthProvider =
  | "google"
  | "microsoft"
  | "github"
  | "apple"
  | "custom";

export type PermissionScope =
  | "platform"
  | "tenant"
  | "own"
  | "assigned"
  | "custom";

export interface UserProfile {
  firstName: string;
  lastName: string;
  displayName: string;
  avatarUrl?: string;
  jobTitle?: string;
  department?: string;
  phoneNumber?: string;
  locale?: string;
  timezone?: string;
}

export interface User {
  id: EntityId;
  email: string;
  emailVerified: boolean;
  status: UserStatus;
  profile: UserProfile;

  roles: UserRole[];
  tenantMemberships: TenantMembership[];

  mfaEnabled: boolean;
  mfaMethods: MfaMethod[];

  lastLoginAt?: ISODateTime;
  passwordChangedAt?: ISODateTime;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  deactivatedAt?: ISODateTime;

  metadata?: JsonObject;
}

export interface TenantMembership {
  id: EntityId;
  tenantId: TenantId;
  userId: EntityId;

  roleIds: EntityId[];
  roleNames: UserRole[];

  status: "invited" | "active" | "suspended" | "removed";

  joinedAt?: ISODateTime;
  invitedAt?: ISODateTime;
  invitedBy?: EntityId;
  expiresAt?: ISODateTime;
}

export interface CreateUserInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  tenantId?: TenantId;
  locale?: string;
  timezone?: string;
  acceptedTerms: boolean;
  acceptedPrivacyPolicy: boolean;
}

export interface UpdateUserProfileInput {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  avatarUrl?: string;
  jobTitle?: string;
  department?: string;
  phoneNumber?: string;
  locale?: string;
  timezone?: string;
}

export interface LoginInput {
  email: string;
  password: string;
  rememberMe?: boolean;
  mfaChallengeId?: EntityId;
  mfaCode?: string;
}

export interface LoginResponse {
  user: User;
  session: AuthSession;
  requiresMfa: boolean;
  mfaChallenge?: MfaChallenge;
}

export interface RegistrationResponse {
  user: User;
  verificationRequired: boolean;
  verificationExpiresAt?: ISODateTime;
}

export interface AuthSession {
  id: EntityId;
  userId: EntityId;
  tenantId?: TenantId;

  status: SessionStatus;
  authenticationMethod: AuthenticationMethod;

  createdAt: ISODateTime;
  lastActivityAt: ISODateTime;
  expiresAt: ISODateTime;
  revokedAt?: ISODateTime;

  ipAddress?: string;
  userAgent?: string;
  deviceName?: string;
  deviceId?: string;

  mfaVerified: boolean;
  metadata?: JsonObject;
}

export interface RefreshSessionInput {
  refreshToken: string;
}

export interface RevokeSessionInput {
  sessionId: EntityId;
  reason?: string;
}

export interface PasswordChangeInput {
  currentPassword: string;
  newPassword: string;
}

export interface PasswordResetRequestInput {
  email: string;
}

export interface PasswordResetInput {
  token: string;
  newPassword: string;
}

export interface EmailVerificationRequestInput {
  email: string;
}

export interface EmailVerificationInput {
  token: string;
}

export interface EmailVerificationStatus {
  verified: boolean;
  expiresAt?: ISODateTime;
  lastSentAt?: ISODateTime;
}

export interface MfaChallenge {
  id: EntityId;
  userId: EntityId;
  method: MfaMethod;
  status: "pending" | "verified" | "expired" | "failed";
  expiresAt: ISODateTime;
  attemptsRemaining: number;
  createdAt: ISODateTime;
}

export interface MfaSetupResponse {
  method: MfaMethod;
  setupUri?: string;
  qrCodeDataUrl?: string;
  recoveryCodes?: string[];
  expiresAt?: ISODateTime;
}

export interface MfaVerificationInput {
  challengeId: EntityId;
  method: MfaMethod;
  code: string;
}

export interface MfaRecoveryInput {
  recoveryCode: string;
}

export interface OAuthAuthorizationRequest {
  provider: OAuthProvider;
  redirectUri: string;
  state: string;
  codeChallenge?: string;
  scopes?: string[];
}

export interface OAuthCallbackInput {
  provider: OAuthProvider;
  code: string;
  state: string;
  redirectUri: string;
  codeVerifier?: string;
}

export interface OAuthIdentity {
  provider: OAuthProvider;
  providerUserId: string;
  email: string;
  emailVerified: boolean;
  linkedAt: ISODateTime;
}

export interface Permission {
  id: EntityId;
  resource: string;
  action: string;
  scope: PermissionScope;
  description?: string;
}

export interface Role {
  id: EntityId;
  tenantId?: TenantId;

  name: string;
  displayName: string;
  description?: string;

  systemRole: boolean;
  permissions: Permission[];

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  createdBy?: EntityId;
}

export interface CreateRoleInput {
  name: string;
  displayName: string;
  description?: string;
  permissions: Array<{
    resource: string;
    action: string;
    scope: PermissionScope;
  }>;
}

export interface UpdateRoleInput {
  displayName?: string;
  description?: string;
  permissions?: Array<{
    resource: string;
    action: string;
    scope: PermissionScope;
  }>;
}

export interface AccessTokenClaims {
  sub: EntityId;
  sid: EntityId;
  tid?: TenantId;

  roles: string[];
  permissions?: string[];

  issuer: string;
  audience: string | string[];
  issuedAt: number;
  expiresAt: number;
  tokenId: string;
}

export interface ApiToken {
  id: EntityId;
  tenantId: TenantId;
  userId?: EntityId;

  name: string;
  prefix: string;
  scopes: string[];

  createdAt: ISODateTime;
  expiresAt?: ISODateTime;
  lastUsedAt?: ISODateTime;
  revokedAt?: ISODateTime;

  createdBy: EntityId;
  metadata?: JsonObject;
}

/**
 * The plaintext token is returned only once during creation.
 * It must never be persisted or included in ordinary API responses.
 */
export interface CreateApiTokenResponse {
  token: string;
  tokenRecord: ApiToken;
}

export interface CreateApiTokenInput {
  name: string;
  scopes: string[];
  expiresAt?: ISODateTime;
}

export interface AuthenticationAuditEvent {
  id: EntityId;
  userId?: EntityId;
  tenantId?: TenantId;

  event:
    | "login_success"
    | "login_failure"
    | "logout"
    | "session_revoked"
    | "password_changed"
    | "password_reset_requested"
    | "password_reset_completed"
    | "email_verified"
    | "mfa_enabled"
    | "mfa_disabled"
    | "mfa_failure"
    | "oauth_login"
    | "api_token_created"
    | "api_token_revoked"
    | "account_locked"
    | "account_unlocked";

  method?: AuthenticationMethod;
  ipAddress?: string;
  userAgent?: string;

  success: boolean;
  reasonCode?: string;

  occurredAt: ISODateTime;
  correlationId?: string;
  metadata?: JsonObject;
}

export interface InviteUserInput {
  email: string;
  roleIds: EntityId[];
  message?: string;
  expiresAt?: ISODateTime;
}

export interface AcceptInvitationInput {
  invitationToken: string;
  password: string;
  firstName: string;
  lastName: string;
  acceptedTerms: boolean;
  acceptedPrivacyPolicy: boolean;
}

export interface UserInvitation {
  id: EntityId;
  tenantId: TenantId;
  email: string;
  roleIds: EntityId[];

  status: "pending" | "accepted" | "expired" | "revoked";

  invitedBy: EntityId;
  invitedAt: ISODateTime;
  expiresAt: ISODateTime;
  acceptedAt?: ISODateTime;
  acceptedBy?: EntityId;
}

export interface AuthenticatedPrincipal {
  userId: EntityId;
  tenantId?: TenantId;
  sessionId: EntityId;

  roles: string[];
  permissions: string[];

  authenticationMethod: AuthenticationMethod;
  mfaVerified: boolean;
}

export interface AuthError {
  code:
    | "INVALID_CREDENTIALS"
    | "ACCOUNT_LOCKED"
    | "ACCOUNT_DISABLED"
    | "EMAIL_NOT_VERIFIED"
    | "MFA_REQUIRED"
    | "MFA_INVALID"
    | "SESSION_EXPIRED"
    | "SESSION_REVOKED"
    | "TOKEN_EXPIRED"
    | "TOKEN_INVALID"
    | "INSUFFICIENT_PERMISSIONS"
    | "TENANT_ACCESS_DENIED"
    | "RATE_LIMITED"
    | "VALIDATION_ERROR"
    | "AUTHENTICATION_FAILED";

  message: string;
  retryable: boolean;
  correlationId?: string;
}
