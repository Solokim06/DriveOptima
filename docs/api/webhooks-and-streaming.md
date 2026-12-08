# DriveOptima Webhooks and Real-Time Streaming Architecture

## 1. Purpose

DriveOptima uses asynchronous event delivery to connect operational services, mobile applications, enterprise integrations and external systems.

Two delivery mechanisms are supported by the architecture:

- Webhooks: server-to-server event notifications delivered to registered HTTPS endpoints.
- Streaming: persistent connections through which authorized consumers receive events as they occur.

Both mechanisms must preserve tenant isolation, enforce authorization, protect sensitive information and provide observable delivery guarantees.

Events communicate facts about completed state transitions. They must not be treated as proof that an external consumer has successfully processed the event.

## 2. Event Architecture

The event architecture follows a publish-subscribe model.

A domain service produces an event after a successful business transaction. An event publishing mechanism makes that event available to authorized consumers.

Expected processing flow:

1. A domain operation is validated and authorized.
2. The business transaction is committed.
3. An event is recorded through a reliable publishing mechanism.
4. The event is distributed to authorized subscribers.
5. Delivery attempts are tracked.
6. Consumers acknowledge successful processing according to the selected transport.
7. Failed deliveries follow retry and recovery policies.

The architecture should use the transactional outbox pattern where event publication must remain consistent with database transactions.

## 3. Event Envelope

All platform events should follow a common envelope.

Example:

```json
{
  "id": "evt_01",
  "type": "vehicle.status_changed",
  "version": "1.0",
  "occurred_at": "2026-11-29T12:00:00Z",
  "published_at": "2026-11-29T12:00:01Z",
  "tenant_id": "ten_01",
  "producer": "fleet-service",
  "subject": "vehicle:veh_01",
  "correlation_id": "req_01",
  "data": {
    "vehicle_id": "veh_01",
    "previous_status": "active",
    "current_status": "maintenance"
  },
  "metadata": {
    "region": "KE",
    "schema_version": 1
  }
}
The event envelope must distinguish event occurrence time from publication and delivery time.

Sensitive personal, financial and authentication data must not be included unless explicitly required and authorized.
4. Event Naming
Use lowercase, domain-oriented event names.

Examples:
Event	Description
vehicle.created	Vehicle record created
vehicle.updated	Vehicle record updated
vehicle.status_changed	Vehicle status changed
driver.assigned	Driver assigned
driver.unassigned	Driver unassigned
route.optimization_completed	Route optimization completed
dispatch.assignment_created	Dispatch assignment created
shipment.dispatched	Shipment dispatched
shipment.delivered	Delivery recorded
maintenance.scheduled	Maintenance scheduled
maintenance.completed	Maintenance completed
sensor.telemetry_received	Telemetry received
alert.triggered	Operational alert triggered
invoice.issued	Invoice issued

Event names must represent domain facts rather than implementation-specific function names.
5. Webhook API
The initial webhook management namespace is:

/api/v1/webhooks

Intended endpoints:
Method	Endpoint	Responsibility
POST	/subscriptions	Register a subscription
GET	/subscriptions	List authorized subscriptions
GET	/subscriptions/{id}	Retrieve subscription details
PATCH	/subscriptions/{id}	Update subscription settings
DELETE	/subscriptions/{id}	Disable or remove a subscription
POST	/subscriptions/{id}/rotate-secret	Rotate a signing secret
GET	/deliveries	Inspect authorized delivery history
POST	/deliveries/{id}/retry	Request an eligible retry

The endpoints are intended contracts and require implementation before they become available.
6. Subscription Configuration
A subscription should define:
- Subscription identifier.
- Tenant ownership.
- Destination HTTPS endpoint.
- Selected event types.
- Enabled or disabled state.
- Signing secret reference.
- Delivery timeout.
- Retry policy.
- Creation and update timestamps.
Example:
{
  "url": "https://integration.example.com/events",
  "events": [
    "vehicle.status_changed",
    "shipment.delivered"
  ],
  "enabled": true
}


Subscription creation must verify ownership, permissions, endpoint validity and event eligibility.
7. Webhook Signature Security
Every webhook delivery must be authenticated cryptographically.

Use HMAC-SHA256 or an equivalent approved signing mechanism.

The signed content should include:
- Timestamp.
- Delivery identifier.
- Exact request body bytes.
Example header structure:
X-DriveOptima-Event: vehicle.status_changed
X-DriveOptima-Delivery: del_01
X-DriveOptima-Timestamp: 1795953600
X-DriveOptima-Signature: v1=<signature>


The receiver must:
1. Read the unmodified request body.
2. Reconstruct the signed payload.
3. Compute the expected signature.
4. Compare signatures using constant-time comparison.
5. Validate the timestamp against an allowed tolerance.
6. Reject invalid or replayed deliveries.
Signing secrets must be unique per subscription, protected at rest and rotated without exposing their values.
8. Endpoint Validation
Webhook destinations must use HTTPS in production.

The subscription service must protect against server-side request forgery.

Controls include:
- Reject loopback and private network destinations unless explicitly authorized.
- Block cloud metadata service addresses.
- Resolve and validate destination addresses.
- Revalidate redirects and DNS resolutions.
- Restrict unsupported URL schemes and ports.
- Apply connection and response timeouts.
- Limit response sizes.
- Prevent access to internal service networks.
Endpoint validation must account for DNS rebinding and redirects.
9. Delivery Semantics
Webhook delivery should provide at-least-once delivery attempts within the configured retry and retention policy.

Exactly-once delivery cannot be guaranteed across independent networks and external consumer systems.

Consumers must deduplicate using the stable event or delivery identifier.

Delivery records should distinguish:
- Pending.
- Attempting.
- Delivered.
- Retry scheduled.
- Permanently failed.
- Cancelled.
A successful HTTP response indicates transport-level acceptance, not necessarily completion of the consumer's business processing.
10. Retry Strategy
Retry transient failures using bounded exponential backoff with jitter.

Retryable conditions may include:
- Network timeouts.
- Connection failures.
- HTTP 408.
- HTTP 429.
- HTTP 5xx responses.
Non-retryable conditions should include invalid subscriptions and permanent authentication or validation failures unless an explicit recovery policy applies.

The retry policy must define:
- Maximum attempts.
- Maximum delivery age.
- Backoff limits.
- Jitter.
- Timeout.
- Dead-letter handling.
- Manual replay permissions.
A retry must preserve the original event identifier.
11. Ordering and Idempotency
Global event ordering is not guaranteed.

Where ordering matters, define an aggregate identifier and monotonically increasing sequence within that aggregate.

Consumers should:
- Deduplicate repeated events.
- Track processed event identifiers.
- Validate aggregate sequence where required.
- Handle delayed events.
- Detect missing sequence numbers.
- Apply idempotent state transitions.
The platform must not imply that events from different aggregates share a global ordering guarantee.
12. Transactional Outbox
Services that publish events associated with database transactions should use a transactional outbox.

The domain transaction writes both the business change and the outbox record.

A separate publisher reads committed outbox records and forwards them to the event transport.

The publisher must safely handle:
- Process crashes.
- Duplicate publication.
- Temporary broker unavailability.
- Partial batches.
- Publisher restarts.
- Poison messages.
Outbox records should be retained and cleaned up according to a documented retention policy.
13. Streaming Architecture
Streaming provides real-time event delivery to authorized applications and services.

Potential transports include:
- Server-Sent Events for server-to-browser event delivery.
- WebSockets for bidirectional real-time interactions.
- Message brokers for internal asynchronous communication.
- MQTT for appropriate device and telemetry communication.
Transport selection must reflect delivery semantics, connection scale and security requirements.
14. Streaming API
An intended SSE endpoint may use:

GET /api/v1/events/stream

Example request:
GET /api/v1/events/stream
Accept: text/event-stream
Authorization: Bearer <access-token>


Example event:
id: evt_01
event: vehicle.status_changed
data: {"vehicle_id":"veh_01","status":"maintenance"}


The actual browser authentication mechanism must follow the platform's session and authorization design. Sensitive bearer tokens must never be placed in URLs.
15. Subscription and Filtering
Streaming consumers must receive only authorized events.

Filters may include:
- Event type.
- Tenant.
- Resource identifier.
- Operational region.
- Authorized business scope.
All filters must be validated and constrained by server-side permissions.

A client must not be able to subscribe to another tenant by changing a query parameter or event filter.
16. Reconnection and Replay
Streaming clients must support connection recovery.

The server may support event replay through a validated last-event identifier.

Replay must enforce:
- Tenant ownership.
- Authorization at replay time.
- Retention boundaries.
- Maximum replay volume.
- Event sequence validation.
- Expired cursor handling.
If an event is outside the replay window, the server should return a clear recovery instruction, such as fetching the latest authorized resource state.
17. Connection Management
Streaming infrastructure must enforce:
- Connection limits per identity and tenant.
- Idle timeouts.
- Heartbeats.
- Backpressure handling.
- Message size limits.
- Authentication expiration.
- Authorization revalidation where required.
- Graceful connection termination.
Clients must implement bounded reconnection with jitter to avoid reconnect storms.
18. Event Schema Governance
Event schemas must be versioned independently of implementation details.

Schema changes should be classified as:
- Backward-compatible additions.
- Optional field changes.
- Deprecations.
- Breaking changes.
Breaking changes require a new schema version and a documented consumer migration strategy.

Consumers must tolerate unknown optional fields and reject invalid required data safely.
19. Observability
Capture delivery and streaming metrics including:
- Events produced.
- Events published.
- Delivery attempts.
- Delivery success rate.
- Retry count.
- Dead-letter count.
- Consumer processing latency where reported.
- Outbox backlog.
- Broker availability.
- Active streaming connections.
- Reconnection rate.
- Dropped or expired events.
Logs must include correlation identifiers without exposing secrets or unnecessary personal information.
20. Failure Recovery
When delivery infrastructure fails:
1. Preserve committed outbox records.
2. Stop uncontrolled retry amplification.
3. Restore broker or worker availability.
4. Resume delivery using bounded batches.
5. Inspect dead-letter records.
6. Replay eligible events with authorization.
7. Verify consumer recovery.
8. Record the incident and corrective actions.
Manual replay must never bypass tenant isolation or delivery-signature requirements.
21. Privacy and Data Governance
Webhook and streaming payloads must follow data minimization principles.

Requirements:
- Avoid transmitting unnecessary personal data.
- Apply tenant-specific access rules.
- Protect sensitive payloads in transit.
- Restrict delivery-history access.
- Apply retention and deletion policies.
- Redact sensitive data from logs.
- Support credential rotation and subscription revocation.
Biometric, financial and highly sensitive data require explicit purpose, permission and additional controls.
22. Testing Requirements
Required tests include:
- Signature generation and validation.
- Invalid and expired signature rejection.
- Replay attack prevention.
- SSRF and DNS rebinding protection.
- Retry behavior.
- Duplicate event handling.
- Out-of-order event processing.
- Tenant isolation.
- Subscription authorization.
- Streaming reconnection.
- Replay cursor validation.
- Backpressure and connection limits.
- Outbox recovery after process failure.
23. Production Acceptance Criteria
Webhook and streaming capabilities are production-ready only when:
- Event schemas are versioned.
- Event publication is reliable.
- Tenant-scoped delivery is enforced.
- Webhook signatures are verified.
- SSRF protections are tested.
- Retries and dead-letter recovery are operational.
- Consumers can safely deduplicate events.
- Streaming connections are authorized and bounded.
- Replay behavior is documented.
- Delivery metrics and alerts are operational.
24. Implementation Status
This document establishes the intended DriveOptima event delivery contract.

Actual event types, transport providers, endpoint availability, retention periods and delivery guarantees must be verified against the implemented services and deployment configuration.
