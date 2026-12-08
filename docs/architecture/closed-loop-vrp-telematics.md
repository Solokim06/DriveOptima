# DriveOptima Closed-Loop VRP and Telematics Architecture

## 1. Purpose

DriveOptima combines vehicle routing optimization with live telematics to continuously improve fleet operations.

The system must move beyond static route planning. It should observe operational conditions, evaluate their effect on active plans, calculate feasible alternatives and coordinate approved changes.

The closed-loop architecture connects:

1. Operational planning.
2. Route optimization.
3. Dispatch execution.
4. Vehicle telemetry.
5. Operational event processing.
6. Constraint evaluation.
7. Re-optimization.
8. Human or policy-based approval.
9. Execution feedback.

The objective is controlled operational adaptation, not unrestricted automatic route changes.

## 2. Architectural Objectives

The platform must support:

- Multi-vehicle route optimization.
- Capacity and compatibility constraints.
- Time windows and service durations.
- Driver working-hour constraints.
- Vehicle availability and operating restrictions.
- Live vehicle position tracking.
- Traffic and road-condition integration.
- Dynamic ETA calculation.
- Route deviation detection.
- Shipment and stop progress tracking.
- Event-triggered re-optimization.
- Controlled dispatch updates.
- Optimization explainability.
- Historical plan comparison.
- Operational performance measurement.

## 3. Closed-Loop Architecture

```mermaid
flowchart TD
    O[Orders and Service Requests] --> P[Planning Service]
    P --> V[VRP Optimization Engine]
    V --> R[Proposed Routes]
    R --> A[Dispatch Approval]
    A --> X[Dispatch Execution]
    X --> D[Vehicles and Drivers]
    D --> T[Telematics Ingestion]
    T --> E[Operational Event Processing]
    E --> C[Constraint and Deviation Evaluation]
    C --> Q{Replanning Required?}
    Q -->|No| M[Monitor Existing Plan]
    Q -->|Yes| V
    M --> T
    A --> H[Audit and Plan History]
    E --> H
The optimization engine proposes plans. Dispatch and domain services control their authorization and execution.
4. Core Architectural Components
4.1 Planning Service
The planning service assembles the operational planning problem.

It retrieves:
- Unassigned orders.
- Active vehicles.
- Driver availability.
- Vehicle capacities.
- Delivery and pickup constraints.
- Service locations.
- Operating schedules.
- Depot assignments.
- Restricted areas.
- Relevant traffic information.
The planning service must validate input completeness before invoking an optimization engine.
4.2 VRP Optimization Engine
The optimization engine calculates feasible or best-known assignments and routes.

Potential algorithms include:
- Capacitated Vehicle Routing Problem (CVRP).
- Vehicle Routing Problem with Time Windows (VRPTW).
- Pickup and Delivery Problem (PDP).
- Multi-depot VRP.
- Heterogeneous Fleet VRP.
- Dynamic VRP.
- Electric Vehicle Routing Problem (EVRP).
- Split-delivery routing where business rules permit.
Google OR-Tools is a suitable initial optimization framework.

The optimization service must expose a stable internal interface so algorithms can be replaced or extended without rewriting dispatch workflows.
4.3 Telematics Service
The telematics service receives and normalizes live vehicle data.

Potential measurements include:
- GPS coordinates.
- Speed.
- Heading.
- Ignition state.
- Odometer.
- Engine diagnostics.
- Fuel level.
- Battery state of charge.
- Vehicle health indicators.
- Driver-associated events where authorized.
Every measurement must preserve its timestamp, source and quality status.
4.4 Operational Event Processor
This component evaluates incoming events against active plans.

Examples include:
- Vehicle departed from depot.
- Vehicle reached a stop.
- Delivery completed.
- Delivery failed.
- Vehicle deviated from route.
- Vehicle stopped unexpectedly.
- Traffic delay detected.
- Vehicle fault reported.
- Driver unavailable.
- Cargo temperature outside permitted limits.
Events should be deduplicated and processed using stable identifiers.
4.5 Replanning Coordinator
The replanning coordinator determines when an existing plan should be reconsidered.

It evaluates:
- Severity of the operational event.
- Number of affected stops.
- Remaining route duration.
- Delivery time-window risk.
- Vehicle availability.
- Driver availability.
- Cost of changing the current plan.
- Potential improvement from alternatives.
Replanning should not occur for every minor telemetry fluctuation.
5. Planning and Execution Lifecycle
A route plan moves through controlled states:
State	Meaning
Draft	Planning inputs are being assembled
Optimizing	A solver is evaluating alternatives
Proposed	A candidate plan is available
Awaiting approval	Approval is required
Approved	Authorized for dispatch
Dispatched	Assigned to operational resources
Active	Execution has started
Partially completed	Some stops are complete
Completed	Required execution is finished
Superseded	Replaced by a newer plan
Cancelled	Withdrawn before completion
Failed	Execution or planning failed

State transitions must be validated by the backend.

A new optimization result must not silently replace an active dispatch plan.
6. Optimization Input Model
A planning problem should contain:
- Planning problem identifier.
- Tenant identifier.
- Planning horizon.
- Depot and facility references.
- Order and stop references.
- Vehicle availability.
- Driver availability.
- Vehicle capacities.
- Vehicle compatibility.
- Service durations.
- Time windows.
- Travel-time matrix.
- Cost configuration.
- Regulatory restrictions.
- Operational constraints.
- Data freshness metadata.
The input snapshot should be versioned so a solution can be reproduced and investigated.
7. Constraint Categories
7.1 Vehicle Constraints
- Maximum load weight.
- Cargo volume.
- Passenger capacity.
- Vehicle dimensions.
- Vehicle type.
- Refrigeration capability.
- Hazardous-material compatibility.
- Electric vehicle range.
- Battery reserve.
- Road access restrictions.
7.2 Driver Constraints
- Shift start and end.
- Driving limits.
- Rest requirements.
- Break schedules.
- Required qualifications.
- Vehicle authorization.
- Assignment availability.
Applicable labor and transport regulations must be represented as enforceable constraints, not optional optimization preferences.
7.3 Stop Constraints
- Pickup and delivery precedence.
- Customer time windows.
- Service duration.
- Access restrictions.
- Priority.
- Delivery dependencies.
- Cargo handling requirements.
- Location validity.
7.4 Operational Constraints
- Depot capacity.
- Fleet availability.
- Road closures.
- Traffic restrictions.
- Geofences.
- Restricted operating hours.
- Emergency reservations.
Hard constraints must never be silently relaxed to produce a solution.

Any permitted relaxation must be explicit, measurable and auditable.
8. Objective Function and Cost Model
The optimization engine may minimize a weighted objective:
\[
\min Z =
w_d D +
w_t T +
w_f F +
w_e E +
w_r R +
w_u U
\]

Where:
- \(D\) = total travel distance.
- \(T\) = total operating time.
- \(F\) = fuel or energy cost.
- \(E\) = emissions or environmental cost.
- \(R\) = operational risk penalty.
- \(U\) = unserved demand penalty.
- \(w\) = configured objective weights.
The objective must be configurable by tenant and planning context.

Weights must not override mandatory legal or safety constraints.

The system should expose the objective breakdown so planners can understand why a route was selected.
9. Travel-Time and Distance Estimation
Travel matrices may combine:
- Road network routing.
- Historical travel times.
- Live traffic feeds.
- Vehicle-specific road restrictions.
- Road closures.
- Weather information.
- Time-of-day patterns.
The platform must distinguish estimated travel time from measured travel time.

Every matrix should include:
- Generation timestamp.
- Source provider.
- Geographic coverage.
- Vehicle profile.
- Traffic assumptions.
- Validity period.
- Confidence or quality indicator.
Stale travel matrices should trigger warnings or controlled refresh behavior.
10. Live Position Processing
Vehicle positions must be validated before use.

Validation should consider:
- GPS accuracy.
- Timestamp freshness.
- Coordinate validity.
- Implausible speed.
- Impossible location jumps.
- Duplicate observations.
- Device identity.
- Vehicle-device assignment history.
The latest accepted position should be distinct from the raw position history.

The system must preserve raw observations for authorized investigation and analytics.
11. Route Progress Evaluation
A route consists of ordered operational stops.

For each stop, track:
- Planned arrival.
- Predicted arrival.
- Actual arrival.
- Service start.
- Service completion.
- Stop status.
- Delay duration.
- Exception reason.
- Evidence reference where available.
Arrival detection may use geofences, device events or explicit driver confirmation.

A GPS coordinate inside a geofence should not automatically prove that a delivery was completed.

Delivery completion requires the configured business evidence and workflow.
12. ETA Calculation
ETA calculations should account for:
- Current vehicle position.
- Remaining route.
- Road network travel time.
- Traffic conditions.
- Stop service duration.
- Planned breaks.
- Vehicle restrictions.
- Historical route performance.
- Current data freshness.
ETA should be recalculated when relevant conditions change.

The system must communicate uncertainty and avoid presenting estimates as guaranteed arrival times.
13. Route Deviation Detection
A route deviation occurs when observed vehicle movement differs materially from the active route.

Detection may consider:
- Distance from planned path.
- Time outside the expected corridor.
- Direction of travel.
- Stop sequence.
- Geofence transitions.
- Known road closures.
- GPS accuracy.
Deviation thresholds should be configurable by vehicle and operational context.

Poor GPS accuracy must not automatically produce a confirmed driver violation.
14. Event-Triggered Re-Optimization
Potential replanning triggers include:
- Vehicle breakdown.
- Significant traffic disruption.
- Road closure.
- Driver unavailability.
- Urgent order insertion.
- Failed delivery.
- Vehicle capacity change.
- Cargo condition exception.
- Major ETA deterioration.
The coordinator should calculate the impact before starting a new optimization run.

Replanning must respect completed stops, in-progress services and committed customer promises.
15. Replanning Stability
Repeated optimization can create operational instability.

Controls should include:
- Minimum improvement thresholds.
- Replanning cooldowns.
- Maximum replanning frequency.
- Frozen stops.
- Driver and dispatcher commitment protection.
- Route-change penalties.
- Maximum permitted route disruption.
- Manual override.
A mathematically improved route is not necessarily a better operational decision if it causes excessive disruption.
16. Dynamic Assignment and Dispatch
A proposed assignment should include:
- Vehicle.
- Driver.
- Ordered stops.
- Route geometry.
- ETA information.
- Capacity utilization.
- Constraint validation.
- Optimization objective breakdown.
- Source data snapshot.
- Solver version.
- Approval requirements.
Before dispatch, the system must revalidate vehicle and driver availability.

Dispatch execution must be idempotent.

The same assignment command must not create duplicate active assignments.
17. Human-in-the-Loop Operations
Human approval may be required when:
- A route change affects customer commitments.
- A driver assignment changes.
- A vehicle is replaced.
- A shipment is reassigned.
- An exception affects safety or compliance.
- A route uses an approved constraint relaxation.
- A high-impact automated action is proposed.
Approval must reference the exact proposed plan version.

A modified plan requires a new approval when the change affects approved terms.
18. Closed-Loop Feedback
Actual operational results should be compared with the original plan.

Feedback measurements include:
- Planned versus actual distance.
- Planned versus actual duration.
- ETA accuracy.
- Fuel or energy consumption.
- Delivery punctuality.
- Route deviation frequency.
- Stop service duration.
- Vehicle utilization.
- Driver working time.
- Unserved demand.
- Optimization runtime.
These measurements support objective calibration and forecasting improvements.

Historical outcomes must not be used as ground truth without checking source quality.
19. Event and Data Architecture
The platform should use a durable event-processing design.

Important event families include:
- vehicle.position.updated
- vehicle.telemetry.received
- vehicle.fault.detected
- route.plan.created
- route.plan.approved
- route.plan.dispatched
- route.deviation.detected
- route.reoptimization.requested
- route.stop.arrived
- route.stop.completed
- shipment.exception.detected
Events should use a versioned envelope with:
- Event identifier.
- Event type.
- Schema version.
- Tenant identifier.
- Aggregate identifier.
- Occurrence timestamp.
- Publication timestamp.
- Correlation identifier.
- Causation identifier.
- Payload.
The transactional outbox pattern should be used when database changes must reliably publish corresponding events.
20. Storage and Persistence
PostgreSQL should store authoritative operational entities.

PostGIS should support spatial operations.

TimescaleDB may store high-volume telemetry and time-series observations.

Redis may support ephemeral state, caching and coordination, but must not become the sole source of authoritative dispatch state.

Persist:
- Optimization requests.
- Input snapshots.
- Solver results.
- Route plan versions.
- Assignment records.
- Approval records.
- Telemetry references.
- Stop execution history.
- Replanning decisions.
- Operational exceptions.
21. Integration Boundaries
The architecture should integrate with:
- Fleet management.
- Driver management.
- Shipment management.
- Order management.
- Maintenance.
- Finance.
- Customer notifications.
- Telematics providers.
- Mapping and routing providers.
- Traffic services.
- Mobile driver applications.
Integrations must use versioned contracts and explicit authorization.

External provider outages must not corrupt authoritative internal route or shipment records.
22. Security and Tenant Isolation
Every planning and execution request must be scoped to a tenant.

Security requirements include:
- Authenticated device ingestion.
- Tenant-aware data access.
- Role-based and contextual authorization.
- Restricted route and driver visibility.
- Protected provider credentials.
- Signed external callbacks where supported.
- Audit records for dispatch changes.
- Controlled location data retention.
Location information must be handled according to applicable privacy and employment-monitoring requirements.
23. Performance and Scalability
The platform should scale the following workloads independently when necessary:
- Telemetry ingestion.
- Position processing.
- Route matrix generation.
- Optimization execution.
- Event processing.
- Dispatch delivery.
- Live map streaming.
Optimization jobs should support:
- Queue priorities.
- Execution deadlines.
- Cancellation.
- Resource limits.
- Solver time limits.
- Progress reporting.
- Best-known solution reporting.
A timed-out solver must not return an incomplete result as an optimal solution.
24. Reliability and Recovery
The system must handle:
- Intermittent vehicle connectivity.
- Duplicate telemetry.
- Delayed events.
- Mapping provider failures.
- Solver failures.
- Database outages.
- Queue backlogs.
- Driver application disconnections.
Offline driver applications should retain permitted route and stop information according to configured synchronization and security policies.

On reconnection, synchronization must resolve conflicts through explicit domain rules.
25. Observability
Monitor:
- Telemetry ingestion latency.
- Position freshness.
- Active vehicle coverage.
- Route optimization duration.
- Solver success rate.
- Feasible solution rate.
- Constraint violations.
- Replanning frequency.
- Dispatch delivery failures.
- ETA error.
- Route deviation frequency.
- Event processing lag.
- Provider availability.
Operational metrics should be segmented by tenant, region and fleet where authorized.
26. Testing Strategy
Testing must include:
- Constraint correctness.
- Solver feasibility.
- Objective calculation.
- Time-window enforcement.
- Capacity enforcement.
- Driver-hour enforcement.
- Route matrix quality.
- GPS validation.
- ETA calculation.
- Deviation detection.
- Duplicate event handling.
- Replanning stability.
- Approval enforcement.
- Dispatch idempotency.
- Offline synchronization.
- High-volume telemetry.
- Failure recovery.
Use realistic generated datasets for load and algorithm testing, but clearly separate generated data from live operational records.
27. Implementation Sequence
Recommended delivery order:
1. Vehicle, driver, order and stop domain models.
2. Planning input validation.
3. Static VRP optimization.
4. Route plan versioning.
5. Approval and dispatch workflows.
6. Secure telematics ingestion.
7. Position and route progress processing.
8. ETA calculation.
9. Deviation detection.
10. Event-triggered re-optimization.
11. Operational feedback analytics.
12. Advanced dynamic routing and EVRP capabilities.
28. Production Readiness
The closed-loop platform is ready for production only when:
- Route constraints are validated.
- Optimization results are reproducible.
- Dispatch changes are authorized.
- Telemetry quality is measurable.
- Position freshness is visible.
- Route progress is evidence-based.
- Replanning is stable and controlled.
- Operational history is preserved.
- Tenant isolation is tested.
- Failure recovery is verified.
- Monitoring and alerting are active.
29. Implementation Status
This document defines the target architecture.

A route optimizer, telematics integration, live tracking capability or automatic replanning workflow must not be represented as production-ready until the corresponding implementation, data integrations, authorization controls and operational tests have been completed.
