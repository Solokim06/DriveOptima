# DriveOptima Identity, Authentication and RBAC API

## 1. Purpose and Security Boundary

DriveOptima uses centralized identity and authorization services to protect every application, API, background operation, integration and administrative workflow.

Authentication establishes who or what is making a request. Authorization determines which resources and operations that identity may access.

No frontend visibility rule, client-supplied role, tenant identifier or AI-generated instruction is an authorization mechanism.

All security decisions must be enforced by trusted backend services.

## 2. Identity Architecture

The identity model contains:

- User: a human account with a globally unique internal identifier.
- Tenant: an independently governed organization or customer.
- Membership: a user's relationship with a tenant.
- Role: a reusable collection of permissions.
- Permission: an explicitly defined operation on a resource.
- Service identity: a non-human identity used by trusted services.
- Session: an authenticated interaction context.
- Credential: a password, passkey, token or external identity assertion.
- Policy: contextual rules governing access.

A user may belong to multiple tenants. Each tenant membership must be independently authorized.

Platform operators and tenant administrators must have distinct authorization boundaries.

## 3. Authentication API

The initial versioned identity namespace is:

`/api/v1/auth`

| Method | Endpoint | Responsibility |
|---|---|---|
| POST | `/register` | Register an account |
| POST | `/login` | Authenticate credentials |
| POST | `/logout` | Revoke the current session |
| POST | `/refresh` | Rotate an eligible refresh credential |
| POST | `/verify-email` | Verify an email address |
| POST | `/resend-verification` | Request another verification message |
| POST | `/forgot-password` | Request password recovery |
| POST | `/reset-password` | Complete password recovery |
| GET | `/me` | Retrieve the authenticated profile |
| GET | `/sessions` | List the user's active sessions |
| DELETE | `/sessions/{id}` | Revoke an authorized session |
| POST | `/sessions/revoke-all` | Revoke all eligible user sessions |

These paths define the intended API contract. Their availability depends on implementation.

## 4. Registration Contract

Example request:

```json
{
  "email": "operator@example.com",
  "password": "Strong-unique-password",
  "display_name": "Fleet Operator",
  "locale": "en-KE",
  "timezone": "Africa/Nairobi"
}
Registration must:
1. Normalize and validate the email address.
2. Enforce password policy.
3. Check account uniqueness without exposing unnecessary account information.
4. Hash passwords using Argon2id or an appropriately configured password-hashing algorithm.
5. Create an unverified account.
6. Generate a cryptographically random, single-use verification token.
7. Store only a secure token hash where applicable.
8. Dispatch verification through the configured email service.
9. Record security-relevant account creation events.
Email verification tokens must be time-limited, single-use and invalidated after successful verification.
5. Login Contract
Example request:
{
  "email": "operator@example.com",
  "password": "Strong-unique-password"
}


Successful authentication returns a session according to the configured session strategy.

Example response:
{
  "user": {
    "id": "usr_01",
    "email": "operator@example.com",
    "email_verified": true
  },
  "session": {
    "id": "ses_01",
    "expires_at": "2026-11-29T18:00:00Z"
  }
}


For browser applications, prefer secure server-managed cookies with:
- HttpOnly
- Secure
- An appropriate SameSite policy
- Restricted cookie path and domain
- Explicit expiration
Never return passwords, password hashes, refresh secrets or session-signing keys.

Authentication failures should use consistent responses that do not reveal whether an email address exists.
6. Session Lifecycle
A session must support:
- Creation after successful authentication.
- Expiration after a configured lifetime.
- Idle timeout where required.
- Rotation after authentication or privilege changes.
- Revocation by the user or authorized administrator.
- Revocation after suspected compromise.
- Device and session metadata.
- Security event recording.
Refresh credentials must be rotated securely. Reuse of a revoked refresh credential should trigger the configured compromise-response policy.

Session identifiers must be unpredictable and must not contain sensitive user information.
7. Password Recovery
Password recovery must use a high-entropy, short-lived, single-use token.

Required behavior:
- Return a generic request response.
- Avoid disclosing account existence.
- Limit recovery requests.
- Protect recovery tokens from logs and analytics.
- Invalidate tokens after use.
- Revoke or rotate existing sessions according to recovery policy.
- Notify the account owner after successful password reset.
Password recovery must never send the existing password to the user.
8. Multi-Tenant Authorization Model
Every tenant-owned resource must have an explicit tenant ownership boundary.

The backend must derive the active tenant from a verified membership or trusted authorization context.

A request must not gain access merely because it supplies another tenant's identifier.

Every data-access operation must enforce tenant scope, including:
- Database queries.
- Object storage operations.
- Search indexes.
- Cache lookups.
- Background jobs.
- Event subscriptions.
- WebSocket and streaming connections.
- AI assistant tool execution.
- Export and reporting operations.
Cross-tenant access must be denied by default.
9. Role-Based Access Control
DriveOptima should support tenant-scoped roles such as:
Role	Intended responsibility
Tenant Owner	Full governance of an organization
Tenant Administrator	Manage authorized tenant configuration
Fleet Manager	Manage fleet operations
Operations Manager	Coordinate operational workflows
Dispatcher	Assign vehicles, drivers and routes
Maintenance Manager	Manage maintenance operations
Finance Manager	Access authorized commercial workflows
Safety Officer	Review safety and compliance records
Analyst	Access permitted analytics and reports
Driver	Access assigned driver workflows
Viewer	Read explicitly permitted resources

Roles are permission bundles, not universal trust levels.

Actual permissions must be defined centrally and evaluated against tenant membership, resource ownership and contextual policy.
10. Permission Naming
Use a consistent resource-action convention:
- fleet.read
- fleet.create
- fleet.update
- fleet.delete
- vehicles.read
- vehicles.assign
- drivers.read
- drivers.manage
- routes.read
- routes.optimize
- dispatch.approve
- maintenance.manage
- finance.read
- finance.approve
- analytics.export
- users.invite
- users.manage
- roles.manage
- audit.read
Permission names must remain stable and versioned when exposed to integrations.

Destructive and financial operations require additional policy checks where appropriate.
11. Authorization Evaluation
Every protected operation should evaluate:
1. Is the identity authenticated?
2. Is the identity active and not suspended?
3. Is the requested tenant valid?
4. Does the identity have an active membership?
5. Does the membership grant the required permission?
6. Is the target resource inside the authorized tenant?
7. Are additional ownership or assignment rules satisfied?
8. Does the operation require stronger authentication or approval?
9. Is the action permitted by regional or organizational policy?
Authorization must be deny-by-default.

The system must not treat a previously authorized request as permanent permission for later operations.
12. Contextual Access Control
RBAC may be combined with attribute-based access control.

Relevant attributes can include:
- Tenant identifier.
- Membership status.
- User role.
- Resource ownership.
- Vehicle or driver assignment.
- Operational region.
- Data classification.
- Time-sensitive approval status.
- Authentication assurance level.
- Network or device risk signals where justified.
Policies must be deterministic, testable and centrally governed.
13. Platform Administration
Platform administration is separate from tenant administration.

Platform permissions may include:
- platform.tenants.read
- platform.tenants.manage
- platform.users.manage
- platform.integrations.manage
- platform.security.manage
- platform.audit.read
- platform.billing.manage
Platform privileges must not automatically grant unrestricted access to tenant business data.

Exceptional support access must be time-limited, justified, approved where required and audited.
14. Service-to-Service Authentication
Internal services must authenticate using managed service identities.

Preferred mechanisms include:
- Workload identity.
- Short-lived signed tokens.
- Mutual TLS where appropriate.
- Cloud-native identity federation.
Long-lived shared credentials should be avoided.

Service identities must have narrowly scoped permissions and separate credentials across environments.
15. API Security Requirements
Authentication and authorization endpoints must implement:
- TLS for all external connections.
- Request validation and strict schema enforcement.
- Rate limiting and abuse detection.
- Secure password hashing.
- Protection against credential stuffing.
- CSRF protection for cookie-authenticated state-changing requests.
- Secure CORS configuration.
- Security event logging.
- Generic authentication error responses.
- Account and session revocation.
- Safe handling of authentication redirects.
Secrets and tokens must never appear in URLs.
16. Error Contract
Example:
{
  "error": {
    "code": "AUTH_PERMISSION_DENIED",
    "message": "You are not authorized to perform this operation.",
    "request_id": "req_01"
  }
}


Standard error categories:
- AUTH_INVALID_CREDENTIALS
- AUTH_ACCOUNT_DISABLED
- AUTH_EMAIL_UNVERIFIED
- AUTH_SESSION_EXPIRED
- AUTH_SESSION_REVOKED
- AUTH_TOKEN_INVALID
- AUTH_TOKEN_EXPIRED
- AUTH_PERMISSION_DENIED
- AUTH_TENANT_ACCESS_DENIED
- AUTH_RATE_LIMITED
- AUTH_STEP_UP_REQUIRED
Do not return internal stack traces, credential details or policy implementation secrets.
17. Audit Events
Security-relevant events should include:
- Account registration.
- Login success and failure.
- Logout and session revocation.
- Password changes and recovery.
- Email verification.
- MFA enrollment and removal.
- Membership creation and revocation.
- Role and permission changes.
- Privileged access.
- Tenant access denial.
- Sensitive exports and administrative actions.
Audit records should include an event identifier, timestamp, actor, tenant context where applicable, action, outcome and request correlation identifier.

Audit logs must be protected against unauthorized alteration.
18. Global Identity Considerations
The identity system must support:
- International email addresses where supported.
- Country-specific phone-number normalization.
- Localization.
- Time-zone-aware session metadata.
- Regional privacy requirements.
- Regional data residency.
- Organization-specific identity policies.
- Enterprise identity federation.
Tenant-local settings must not change globally unique identity identifiers.
19. Testing Requirements
Required security tests include:
- Unauthenticated access rejection.
- Expired and revoked session rejection.
- Password recovery token reuse rejection.
- Cross-tenant resource access rejection.
- Role and permission enforcement.
- Privilege escalation prevention.
- Session rotation and revocation.
- CSRF protection.
- Rate-limit enforcement.
- Service identity authorization.
- Administrative access isolation.
Automated tests must cover both successful access and denied access paths.
20. Implementation and Compliance Status
This document defines the intended DriveOptima identity and authorization contract.

Production readiness requires implemented authentication services, tested tenant isolation, secure session management, audited privileged operations and independently reviewed authorization policies.

The design should be evaluated against applicable standards and regulations, including OWASP ASVS, NIST digital identity guidance and relevant regional privacy requirements.
