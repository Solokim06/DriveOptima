# DriveOptima Data Flows and Events Architecture

## 1. Purpose

DriveOptima operates across interconnected business domains that generate, consume and transform operational information.

The platform must provide a consistent architecture for moving data between fleet management, logistics, routing, telematics, maintenance, finance, analytics, AI and external integrations.

This document defines:

- Data ownership.
- Synchronous and asynchronous communication.
- Event publication and consumption.
- Event schemas and versioning.
- Transaction consistency.
- Data validation.
- Tenant isolation.
- Event replay and recovery.
- Integration reliability.
- Auditability and observability.

The architecture must prevent domain services from becoming tightly coupled through uncontrolled database access or undocumented message formats.

## 2. Architectural Principles

All data flows must follow these principles:

1. Every business entity has an authoritative owner.
2. Domain services own their business rules and state transitions.
3. Events communicate facts that have already occurred.
4. Commands request operations that may change state.
5. Events must not be treated as commands.
6. Consumers must tolerate duplicate delivery.
7. Data contracts must be versioned.
8. Tenant boundaries must survive every processing stage.
9. Sensitive information must be minimized in event payloads.
10. Critical state changes must be auditable.
11. Asynchronous processing must expose execution status.
12. Eventual consistency must be explicit to consuming applications.

## 3. Logical Data Architecture

```mermaid
flowchart TD
    U[Web, Mobile and External Clients] --> G[API Gateway]
    G --> D[Domain Services]
    D --> DB[(PostgreSQL and PostGIS)]
    D --> O[Transactional Outbox]
    O --> B[Event Broker]
    B --> C[Domain Consumers]
    C --> S[Downstream Services]
    C --> T[(Time-Series Storage)]
    C --> A[(Analytics Storage)]
    S --> DB
    B --> N[Notifications]
    B --> I[Integration Workers]
    B --> AI[AI and ML Pipelines]
    B --> AUD[Audit Processing]
This is a logical architecture. Components may share infrastructure initially while maintaining separate ownership and access boundaries.
4. Domain Data Ownership
Each domain is responsible for the authoritative state of its entities.
Domain	Primary ownership
Identity	Users, credentials and sessions
Tenancy	Organizations, memberships and tenant configuration
Fleet	Vehicles, assets and fleet assignments
Drivers	Driver profiles, qualifications and availability
Logistics	Shipments, orders and delivery state
Routing	Optimization problems and route plans
Dispatch	Assignments and dispatch execution
Telematics	Devices, observations and telemetry processing
Maintenance	Work orders, inspections and maintenance history
Finance	Invoices, payments and financial transactions
Safety	Incidents, inspections and safety workflows
Analytics	Derived metrics and reporting datasets
AI	Conversations, model execution metadata and AI artifacts

A consumer may maintain a read model or projection of another domain's data, but it must not silently become the authoritative owner of that data.
5. Data Flow Categories
5.1 Synchronous Request and Response
Use synchronous communication when a caller needs an immediate result or a confirmed state transition.

Examples:
- Retrieving a vehicle.
- Checking user permissions.
- Creating an order.
- Requesting an optimization job.
- Approving a dispatch plan.
The caller should receive a defined response, validation error or operation identifier.

Long-running tasks should generally return an accepted response with a trackable job identifier rather than holding an HTTP request open indefinitely.
5.2 Asynchronous Event Processing
Use asynchronous processing for operations that can proceed independently after a committed state change.

Examples:
- Sending notifications.
- Updating analytics projections.
- Processing telemetry.
- Generating reports.
- Triggering predictive maintenance analysis.
- Synchronizing external systems.
Asynchronous processing must expose failures, retries and final processing status where operationally relevant.
5.3 Batch Data Processing
Batch workflows support:
- Historical imports.
- Bulk vehicle registration.
- Large telemetry ingestion.
- Financial reconciliation.
- Periodic analytics.
- Data exports.
Batch jobs must support validation reports, partial failure handling, progress tracking and safe retry behavior.
6. Commands, Events and Queries
These concepts must remain distinct.

Command: requests that a component perform an operation.

Examples:
- vehicle.create
- route.optimize
- dispatch.approve
- shipment.cancel
Event: records that something has happened.

Examples:
- vehicle.created
- route.optimization.completed
- dispatch.approved
- shipment.cancelled
Query: retrieves information without requesting a state change.

Examples:
- Retrieve a vehicle.
- List active shipments.
- Calculate current fleet utilization.
Commands must be authorized and validated by the component responsible for the requested operation.

Events must represent committed facts rather than proposed or uncommitted changes.
7. Event Envelope
All platform events should use a common envelope.

Required fields:
Field	Purpose
id	Globally unique event identifier
type	Fully qualified event type
version	Event schema version
source	Producing service or component
tenant_id	Tenant ownership context
subject	Affected aggregate or entity
occurred_at	Time the business event occurred
published_at	Time the event was published
correlation_id	Identifier connecting a workflow
causation_id	Identifier of the event or command that caused it
trace_id	Distributed tracing identifier
data	Event-specific payload
data_classification	Information sensitivity classification

Example:
{
  "id": "evt_01JEXAMPLE",
  "type": "fleet.vehicle.created",
  "version": 1,
  "source": "fleet-service",
  "tenant_id": "tenant_001",
  "subject": "vehicle_204",
  "occurred_at": "2026-11-29T13:00:00Z",
  "published_at": "2026-11-29T13:00:01Z",
  "correlation_id": "corr_01JEXAMPLE",
  "causation_id": "cmd_01JEXAMPLE",
  "trace_id": "trace_01JEXAMPLE",
  "data_classification": "internal",
  "data": {
    "vehicle_id": "vehicle_204",
    "status": "active"
  }
}


The example is illustrative. Production identifiers must follow the platform's identifier and schema standards.
8. Event Naming
Event names must use a consistent domain and entity structure.

Recommended format:

<domain>.<entity>.<past-tense-action>

Examples:
- fleet.vehicle.created
- fleet.vehicle.updated
- fleet.vehicle.deactivated
- drivers.driver.qualified
- logistics.shipment.created
- logistics.shipment.delivered
- routing.route.optimization.completed
- dispatch.assignment.dispatched
- telematics.device.telemetry.received
- maintenance.work-order.completed
- finance.invoice.issued
- safety.incident.reported
Names must describe completed facts, not future intentions.
9. Transactional Outbox Pattern
A business transaction may need to update a database and publish an event.

Directly updating the database and separately publishing to a broker creates a failure window.

The transactional outbox pattern addresses this problem.

The domain service should:
1. Validate the command.
2. Apply the business state change.
3. Insert an outbox record in the same database transaction.
4. Commit both records atomically.
5. Allow an outbox publisher to deliver the event.
6. Mark the outbox record as published after successful delivery.
The publisher must tolerate a crash after delivery but before recording publication success.

This can produce duplicate delivery, so consumers must be idempotent.
10. Event Delivery Semantics
The default delivery expectation should be at-least-once.

The architecture must not assume that a broker delivers every event exactly once to every consumer.

Consumers should maintain an inbox or processed-event record containing:
- Consumer identity.
- Event identifier.
- Processing status.
- First-seen timestamp.
- Completion timestamp.
- Failure metadata.
The consumer should enforce uniqueness for the relevant consumer and event identifier.

A duplicate event must not repeat a financial transaction, dispatch operation or other non-idempotent business action.
11. Ordering and Concurrency
Global ordering across all platform events is neither required nor generally practical.

Where ordering matters, it should be scoped to an aggregate or business stream.

Use:
- Aggregate identifiers.
- Aggregate sequence numbers.
- Optimistic concurrency.
- Version checks.
- Partition keys.
- Explicit state transition validation.
A stale event must not overwrite newer authoritative state.

Consumers must define behavior for missing, delayed and out-of-order events.
12. Schema Governance
Every event schema must have:
- Stable event type.
- Explicit version.
- Required and optional fields.
- Field types.
- Units where measurements are present.
- Data classification.
- Producer ownership.
- Consumer expectations.
- Compatibility rules.
Prefer additive, backward-compatible changes.

Breaking changes should introduce a new schema version and a controlled migration period.

Consumers must reject malformed messages safely and record the failure.

A schema registry may be introduced when the number of producers and consumers justifies centralized schema governance.
13. Data Validation and Normalization
Validation should occur at multiple boundaries:
1. API request validation.
2. Domain-level business validation.
3. Event schema validation.
4. Consumer input validation.
5. External integration validation.
6. Persistence constraints.
External payloads must never be trusted solely because they arrived through an authenticated connection.

Normalization should standardize:
- Timestamps.
- Units.
- Currency codes.
- Country codes.
- Identifiers.
- Geographic coordinates.
- Enumerated values.
- Measurement precision.
Original source values should remain available where required for audit or reconciliation.
14. Tenant Isolation
Every tenant-owned data flow must preserve tenant context.

Enforcement must cover:
- API requests.
- Commands.
- Database transactions.
- Outbox records.
- Broker messages.
- Consumer processing.
- Caches.
- Analytics projections.
- Dead-letter queues.
- External integrations.
A consumer must derive authorization from trusted message and service context, not from arbitrary user-supplied payload fields.

Tenant identifiers must be validated against the authenticated service identity and source record.

Cross-tenant aggregation must require explicit platform-level authorization and an approved business purpose.
15. Data Classification and Minimization
Events should contain only information necessary for their consumers.

Possible classifications:
- Public.
- Internal.
- Confidential.
- Restricted.
- Highly sensitive.
Passwords, access tokens, session secrets and private cryptographic material must never appear in event payloads.

Biometric records, personal identifiers, precise location history and financial details require additional controls.

Where possible, events should contain stable references to protected records instead of embedding sensitive content.
16. Event Consumers
Consumers must be designed around explicit responsibilities.

A consumer should:
- Validate the envelope.
- Validate the event schema.
- Check tenant and source context.
- Deduplicate the event.
- Apply its domain-specific logic.
- Commit its state changes.
- Record processing status.
- Emit resulting events through an outbox where needed.
Consumers should not make arbitrary writes to another domain's authoritative tables.
17. Retry and Dead-Letter Handling
Transient failures may be retried using bounded exponential backoff with jitter.

Permanent failures should not enter endless retry loops.

Each consumer must define:
- Maximum attempts.
- Retryable error categories.
- Non-retryable error categories.
- Backoff strategy.
- Processing timeout.
- Dead-letter policy.
- Recovery ownership.
Dead-letter messages must retain sufficient metadata for diagnosis without exposing unnecessary sensitive information.

Replay must be an explicit, audited operation.
18. Event Replay and Reprocessing
Replay supports:
- Recovery after consumer defects.
- Rebuilding read models.
- Analytics recalculation.
- Migration to new projections.
- Controlled historical processing.
Replay operations must define:
- Event range.
- Target consumer.
- Schema compatibility.
- Tenant scope.
- Idempotency behavior.
- Execution limits.
- Expected side effects.
Business actions must not be re-executed merely because an event projection is being rebuilt.

Side-effecting consumers require explicit replay protection.
19. Read Models and Eventual Consistency
Read models may be built from domain events to support high-volume queries.

Examples:
- Fleet overview.
- Driver availability board.
- Shipment tracking dashboard.
- Route progress map.
- Maintenance summary.
- Analytics dashboards.
A read model may lag behind authoritative state.

Applications should communicate freshness where it matters.

Critical workflows must revalidate against the authoritative domain service before committing state changes.
20. External Integrations
External providers must be connected through dedicated adapters.

Integration responsibilities include:
- Credential management.
- Request signing.
- Payload validation.
- Rate limiting.
- Timeout management.
- Retry policy.
- Idempotency.
- Error normalization.
- Provider-specific schema mapping.
- Audit logging.
External systems must not directly publish trusted internal business events without validation.

Inbound webhooks should be authenticated and checked against replay attacks.
21. Real-Time Data Flows
Real-time workflows may use MQTT, WebSockets or server-sent events depending on their purpose.

Examples:
- Vehicle position updates.
- Dispatch status changes.
- Shipment tracking.
- Device health alerts.
- Operational notifications.
Real-time delivery is a distribution mechanism, not the authoritative record of the event.

Clients that reconnect must be able to recover current state from an authorized API or a supported event replay mechanism.
22. Analytics and Data Pipelines
Analytics pipelines consume governed operational data.

They may create:
- Fleet utilization measures.
- Route efficiency indicators.
- Fuel consumption trends.
- Maintenance forecasts.
- Delivery performance reports.
- Financial summaries.
- Sustainability metrics.
Derived datasets must retain source lineage and transformation version.

Corrections to historical operational records should trigger controlled recalculation where appropriate.

Analytical aggregates must respect tenant permissions and privacy rules.
23. AI and Machine Learning Data Flows
AI pipelines may consume authorized events and derived features.

Controls must include:
- Feature provenance.
- Data quality validation.
- Tenant-aware access.
- Purpose limitation.
- Training data lineage.
- Model versioning.
- Evaluation records.
- Sensitive data filtering.
Event payloads must not automatically become training data.

Training and inference pipelines must follow separate data governance rules.
24. Audit Events
Security and business audit records must be distinguished from ordinary integration events.

Audit records should capture:
- Actor identity.
- Tenant context.
- Action.
- Target entity.
- Timestamp.
- Outcome.
- Authorization decision.
- Correlation identifier.
- Relevant before-and-after references.
Audit records must be protected against unauthorized modification and deletion.

Sensitive field values should not be copied into audit records unless strictly necessary.
25. Storage Responsibilities
Recommended storage responsibilities:
Storage	Primary purpose
PostgreSQL	Authoritative relational business state
PostGIS	Spatial entities and geographic operations
TimescaleDB	Time-series telemetry and measurements
Redis	Caching, coordination and ephemeral state
Event broker	Durable asynchronous message delivery
Object storage	Documents, media and exports
Analytical storage	Aggregated and historical analysis
Vector index	Governed retrieval and semantic search

The selected technologies may evolve, but ownership and consistency boundaries must remain explicit.
26. Observability
Every cross-service workflow should support distributed tracing.

Capture:
- Event publication latency.
- Consumer processing latency.
- Outbox backlog.
- Consumer lag.
- Retry count.
- Dead-letter volume.
- Duplicate event rate.
- Schema validation failures.
- Event replay activity.
- Tenant processing volume.
- Workflow completion time.
Use correlation and trace identifiers to connect API requests, commands, events and downstream operations.

Logs must not expose secrets or unrestricted personal data.
27. Failure Scenarios
Failure	Expected behavior
Database commits but broker is unavailable	Outbox retains the event
Publisher crashes after delivery	Duplicate delivery is tolerated
Consumer crashes during processing	Processing resumes safely
Consumer receives duplicate event	Idempotency prevents repeated effects
Event arrives out of order	Version and sequence checks protect state
Schema is invalid	Message is rejected and diagnosed
External provider is unavailable	Bounded retry and failure reporting
Consumer is permanently failing	Dead-letter and operational alert
Tenant context is invalid	Reject processing and audit the failure
Replay is requested	Apply explicit replay policy and authorization

28. Testing Strategy
Tests must include:
- Event contract validation.
- Schema compatibility.
- Transactional outbox behavior.
- Duplicate delivery.
- Consumer idempotency.
- Ordering and concurrency.
- Tenant isolation.
- Retry behavior.
- Dead-letter handling.
- Replay safety.
- External webhook authentication.
- Eventual consistency.
- Sensitive data filtering.
- Broker outage recovery.
- High-volume event processing.
Contract tests should be maintained between producers and consumers.
29. Implementation Sequence
Recommended implementation order:
1. Establish domain ownership boundaries.
2. Define the canonical event envelope.
3. Implement event schema validation.
4. Introduce transactional outbox.
5. Establish a durable event broker.
6. Implement idempotent consumers.
7. Add retry and dead-letter handling.
8. Add distributed tracing.
9. Build governed read models.
10. Introduce controlled replay.
11. Integrate analytics and AI pipelines.
12. Establish schema registry and advanced event governance when justified.
30. Production Readiness
The data and event architecture is ready for production only when:
- Domain ownership is documented.
- Event contracts are versioned.
- State changes are transactionally published.
- Consumers are idempotent.
- Tenant isolation is enforced.
- Sensitive data is minimized.
- Retries are bounded.
- Dead-letter recovery is operational.
- Replay is controlled.
- Eventual consistency is understood.
- Observability is active.
- Failure recovery has been tested.
31. Implementation Status
This document defines the intended architecture.

An event broker, outbox publisher, consumer, schema registry or replay mechanism must not be represented as implemented until it exists, is configured and has passed the required operational tests.
