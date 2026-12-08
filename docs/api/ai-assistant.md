# DriveOptima AI Assistant API

## 1. Purpose

The DriveOptima AI Assistant provides a controlled natural-language interface to fleet, mobility, logistics and business intelligence capabilities.

It helps authorized users understand operational conditions, investigate exceptions, generate recommendations and initiate approved workflows.

The assistant is an orchestration layer, not an unrestricted database client or autonomous administrator.

## 2. Capability Scope

The API is designed to support:

- Natural-language operational queries.
- Fleet and vehicle status analysis.
- Driver and workforce insights.
- Route and dispatch recommendations.
- Shipment and delivery investigation.
- Maintenance forecasting.
- Fuel and energy analysis.
- Operational anomaly explanations.
- Report generation.
- Approved workflow initiation.
- Contextual explanations of optimization results.

Availability depends on the corresponding backend modules and integrations being implemented and enabled.

## 3. API Boundary

The assistant API should be exposed through the versioned API namespace:

`/api/v1/ai`

Core resources:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/ai/conversations` | Create a conversation |
| GET | `/api/v1/ai/conversations` | List accessible conversations |
| GET | `/api/v1/ai/conversations/{id}` | Retrieve conversation details |
| DELETE | `/api/v1/ai/conversations/{id}` | Delete an authorized conversation |
| POST | `/api/v1/ai/conversations/{id}/messages` | Submit a message |
| GET | `/api/v1/ai/conversations/{id}/messages` | Retrieve conversation messages |
| GET | `/api/v1/ai/conversations/{id}/stream` | Subscribe to supported response events |
| GET | `/api/v1/ai/tools` | List tools available to the current user |
| POST | `/api/v1/ai/actions/{id}/approve` | Approve an eligible pending action |
| POST | `/api/v1/ai/actions/{id}/reject` | Reject an eligible pending action |

These are intended API contracts. They become available only after their corresponding routes and services are implemented.

## 4. Authentication

Every protected request must use an authenticated identity.

Supported authentication mechanisms are defined by the platform authentication service.

Requirements:

- Validate the identity on every request.
- Enforce tenant membership.
- Enforce resource ownership and access permissions.
- Reject expired or revoked sessions.
- Apply rate limits.
- Record security-relevant operations.
- Never trust tenant identifiers supplied by clients without authorization checks.

## 5. Conversation Creation

Example request:

```json
{
  "title": "Fleet Operations Review",
  "context": {
    "module": "fleet",
    "timezone": "Africa/Nairobi",
    "locale": "en-KE"
  }
}
- Fuel and energy analysis.
- Operational anomaly explanations.
- Report generation.
- Approved workflow initiation.
- Contextual explanations of optimization results.

Availability depends on the corresponding backend modules and integrations being implemented and enabled.

## 3. API Boundary

The assistant API should be exposed through the versioned API namespace:

`/api/v1/ai`

Core resources:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/ai/conversations` | Create a conversation |
| GET | `/api/v1/ai/conversations` | List accessible conversations |
| GET | `/api/v1/ai/conversations/{id}` | Retrieve conversation details |
| DELETE | `/api/v1/ai/conversations/{id}` | Delete an authorized conversation |
| POST | `/api/v1/ai/conversations/{id}/messages` | Submit a message |
| GET | `/api/v1/ai/conversations/{id}/messages` | Retrieve conversation messages |
| GET | `/api/v1/ai/conversations/{id}/stream` | Subscribe to supported response events |
| GET | `/api/v1/ai/tools` | List tools available to the current user |
| POST | `/api/v1/ai/actions/{id}/approve` | Approve an eligible pending action |
| POST | `/api/v1/ai/actions/{id}/reject` | Reject an eligible pending action |

These are intended API contracts. They become available only after their corresponding routes and services are implemented.

## 4. Authentication

Every protected request must use an authenticated identity.

Supported authentication mechanisms are defined by the platform authentication service.

Requirements:

- Validate the identity on every request.
- Enforce tenant membership.
- Enforce resource ownership and access permissions.
- Reject expired or revoked sessions.
- Apply rate limits.
- Record security-relevant operations.
- Never trust tenant identifiers supplied by clients without authorization checks.

## 5. Conversation Creation

Example request:

```json
{
  "title": "Fleet Operations Review",
  "context": {
    "module": "fleet",
    "timezone": "Africa/Nairobi",
    "locale": "en-KE"
  }
}


Example response:
{
  "id": "conversation_01",
  "status": "active",
  "created_at": "2026-11-29T12:00:00Z"
}


The server must derive the tenant and authenticated user from the verified identity.

Client-provided context must never grant additional permissions.
6. Message Submission
Example request:
{
  "content": "Identify vehicles with overdue maintenance.",
  "attachments": [],
  "response_mode": "stream"
}


Example response:
{
  "message_id": "message_01",
  "conversation_id": "conversation_01",
  "status": "processing",
  "created_at": "2026-11-29T12:00:00Z"
}


The service must validate message size, attachment type, ownership and access permissions.
7. Response Contract
A completed assistant response should support:
{
  "message_id": "message_02",
  "role": "assistant",
  "status": "completed",
  "content": "Maintenance exceptions were identified.",
  "sources": [],
  "actions": [],
  "metadata": {
    "model": "configured-model",
    "latency_ms": 850
  },
  "created_at": "2026-11-29T12:00:01Z"
}


Response metadata must not expose internal prompts, credentials, hidden reasoning or sensitive infrastructure information.

Sources should identify the data or records supporting material operational claims.
8. Tool Execution
Tools are server-controlled capabilities.

Examples include:
- fleet.get_vehicle_status
- fleet.list_vehicles
- drivers.get_driver_profile
- routes.optimize_route
- shipments.get_delivery_status
- maintenance.get_due_maintenance
- analytics.generate_report
Each tool must define:
- Unique identifier.
- Input and output schema.
- Required permissions.
- Tenant scope.
- Validation rules.
- Execution timeout.
- Audit requirements.
- Risk classification.
- Failure behavior.
The model must never directly execute arbitrary SQL, shell commands or unrestricted external requests.
9. Authorization and Risk Levels
Classify tool operations by risk:
Level	Operation	Control
Read	Retrieve authorized records	Permission check
Analytical	Calculate insights or predictions	Permission and provenance checks
Reversible write	Modify recoverable settings	Explicit authorization
Operational	Dispatch, assign or change workflows	Human approval where required
Critical	Financial, safety or destructive actions	Strong authorization and controlled approval

Approval requirements must be enforced by backend services, not by assistant instructions alone.
10. Human Approval
Sensitive actions must produce a pending action rather than execute immediately.

Example:
{
  "action_id": "action_01",
  "type": "route.reassign",
  "status": "pending_approval",
  "summary": "Reassign vehicle to an alternative route.",
  "requires_approval": true,
  "expires_at": "2026-11-29T13:00:00Z"
}


Approval must verify:
- The approver's identity.
- The approver's authorization.
- Tenant membership.
- Action ownership and current state.
- Approval expiry.
- Whether the underlying operational conditions have changed.
Approval must be bound to the exact action payload and version being approved.
11. Streaming
Streaming responses should use Server-Sent Events or another explicitly documented transport.

Supported event types:
- message.started
- message.delta
- tool.started
- tool.completed
- action.pending_approval
- message.completed
- message.failed
Every stream must enforce authentication, authorization, tenant isolation and connection limits.
12. Error Contract
Errors should use a consistent structure:
{
  "error": {
    "code": "AI_TOOL_PERMISSION_DENIED",
    "message": "You are not authorized to perform this operation.",
    "request_id": "req_01"
  }
}


Expected error categories include:
- AI_INVALID_REQUEST
- AI_AUTHENTICATION_REQUIRED
- AI_PERMISSION_DENIED
- AI_RESOURCE_NOT_FOUND
- AI_RATE_LIMITED
- AI_TOOL_UNAVAILABLE
- AI_TOOL_EXECUTION_FAILED
- AI_APPROVAL_REQUIRED
- AI_APPROVAL_EXPIRED
- AI_CONTEXT_LIMIT_EXCEEDED
Do not return stack traces, secrets or sensitive internal details.
13. Reliability
The service should implement:
- Bounded execution time.
- Cancellation support.
- Idempotency for write operations.
- Controlled retries.
- Circuit breakers for external dependencies.
- Rate and concurrency limits.
- Graceful model-provider failure handling.
- Request correlation identifiers.
A retry must never accidentally duplicate an operational action.
14. Data Governance
Conversation storage must follow platform retention and privacy policies.

Requirements:
- Enforce tenant-scoped storage and retrieval.
- Minimize sensitive information in prompts.
- Apply attachment scanning and validation.
- Record tool execution and approvals.
- Support authorized deletion and retention workflows.
- Separate operational records from conversational content.
- Record provenance for generated recommendations.
15. Observability
Capture:
- Request and conversation identifiers.
- Tool execution duration.
- Model-provider latency.
- Token usage where available.
- Error categories.
- Approval outcomes.
- Rate-limit events.
- Provider availability.
Avoid logging full prompts, credentials or unnecessary personal information.
16. API Versioning
Use /api/v1/ai for the initial version.

Breaking changes require a new API version or a documented migration period.

Event schemas and tool contracts must also be versioned.
17. Acceptance Criteria
The API is ready for production only when:
- Authentication and tenant isolation are tested.
- Tool permissions are enforced server-side.
- Sensitive actions require appropriate approval.
- Streaming access is controlled.
- Errors and retries are predictable.
- Audit records are generated.
- Data retention and deletion policies are enforced.
- Model outputs are distinguishable from verified operational facts.
- Security and performance tests pass.
18. Implementation Status
This document defines the intended API contract. Endpoint availability, tool capabilities and provider integrations must be verified against the running implementation before being represented as operational.
