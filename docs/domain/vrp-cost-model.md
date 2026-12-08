# Vehicle Routing Problem Cost Model

## 1. Purpose

DriveOptima uses Vehicle Routing Problem optimization to generate operationally feasible and economically efficient fleet plans.

The VRP cost model defines how the optimization engine evaluates:

- Vehicle operating costs.
- Driver and workforce costs.
- Fuel and energy consumption.
- Distance and travel time.
- Maintenance and vehicle depreciation.
- Tolls and road charges.
- Delivery service performance.
- Capacity utilization.
- Emissions.
- Fleet availability.
- Operational risk.
- Customer service requirements.

The model must support different transport industries, vehicle classes, operating regions, currencies and commercial policies.

The lowest mathematical cost must not automatically be considered the best operational decision.

## 2. Design Principles

1. Feasibility takes priority over cost minimization.
2. Hard constraints must not be silently violated.
3. Cost components must have explicit units.
4. Currency conversion must use traceable exchange-rate data.
5. Estimates must be distinguishable from actual financial costs.
6. Optimization results must preserve their input assumptions.
7. Safety and legal requirements must not be traded away through arbitrary cost weights.
8. The same input snapshot and solver configuration should produce reproducible evaluation results within the defined solver limitations.
9. Cost models must be configurable without changing application code.
10. Financial reconciliation must use actual operational and accounting records.

## 3. Optimization Objective

The basic objective is to minimize total fleet operating cost:

\[
\min C_{total}
\]

Subject to all applicable routing, capacity, time-window, workforce, vehicle and regulatory constraints.

A general cost decomposition is:

\[
C_{total} =
C_{distance} +
C_{time} +
C_{fuel} +
C_{energy} +
C_{labor} +
C_{tolls} +
C_{maintenance} +
C_{depreciation} +
C_{service} +
C_{risk} +
C_{emissions}
\]

Not every component must be active in every optimization scenario.

The objective configuration must document included components and prevent accidental double counting.

## 4. Cost Categories

### 4.1 Distance Cost

Distance cost represents expenses associated with vehicle movement.

Potential components include:

- Tire consumption.
- Distance-based maintenance.
- Lubricants.
- Distance-based service agreements.
- Variable vehicle operating expenditure.

A basic model is:

\[
C_{distance} = \sum_{v \in V} d_v r_v
\]

Where:

- \(d_v\) is the distance traveled by vehicle \(v\).
- \(r_v\) is the vehicle-specific cost per distance unit.

Use a consistent internal distance unit.

### 4.2 Time Cost

Time cost represents costs associated with vehicle and workforce time.

\[
C_{time} = \sum_{v \in V} t_v q_v
\]

Where:

- \(t_v\) is operating time.
- \(q_v\) is the applicable cost per time unit.

Time costs may include:

- Driver wages.
- Vehicle utilization cost.
- Operational overhead.
- Time-dependent service agreements.

Fixed and variable costs must remain separate.

### 4.3 Fuel Cost

Fuel cost estimates the fuel expenditure required by a route.

For a distance-based consumption model:

\[
F_v = \frac{d_v \cdot e_v}{100}
\]

\[
C_{fuel,v} = F_v p_v
\]

Where:

- \(d_v\) is distance in kilometres.
- \(e_v\) is fuel consumption in litres per 100 kilometres.
- \(F_v\) is estimated fuel volume.
- \(p_v\) is fuel price per litre.

Fuel consumption may depend on:

- Vehicle model.
- Vehicle load.
- Road gradient.
- Traffic.
- Speed profile.
- Idling.
- Temperature.
- Driving behavior.

For more advanced optimization, consumption should be estimated over route segments rather than using one constant vehicle-wide rate.

### 4.4 Electric Energy Cost

Electric vehicle energy cost is:

\[
E_v = d_v k_v
\]

\[
C_{energy,v} = E_v p_e
\]

Where:

- \(k_v\) is energy consumption per kilometre.
- \(p_e\) is the applicable energy price per kWh.

The advanced model should account for:

- Vehicle load.
- Ambient temperature.
- Road gradient.
- Driving speed.
- Regenerative braking.
- Battery condition.
- Auxiliary energy consumption.
- Charging location.
- Charging tariffs.
- Charging losses.

Charging time and charging station availability must also be included in route feasibility.

### 4.5 Labor Cost

Labor cost may include:

- Base driver compensation.
- Overtime.
- Shift premiums.
- Additional crew.
- Approved allowances.
- Employer-specific operational labor costs.

\[
C_{labor} = \sum_{i \in D}
\left(
h_i r_i + o_i u_i
\right)
\]

Where:

- \(h_i\) represents ordinary paid hours.
- \(r_i\) is the applicable hourly rate.
- \(o_i\) represents overtime hours.
- \(u_i\) is the applicable overtime rate.

The model must respect jurisdiction-specific working-hour and compensation rules.

### 4.6 Toll and Road Charges

Toll costs should use route-specific pricing information.

\[
C_{toll} = \sum_{a \in A} \tau_a
\]

Where \(\tau_a\) is the applicable charge for traversing road segment \(a\).

The cost model may also include:

- Congestion charges.
- Restricted-zone fees.
- Bridge charges.
- Ferry charges.
- Border charges.
- Vehicle-class road fees.

Toll estimates must retain source and pricing timestamps.

### 4.7 Maintenance Cost

Maintenance cost represents expected incremental wear associated with route execution.

A simple model is:

\[
C_{maintenance} = d_v m_v
\]

Where \(m_v\) is the expected maintenance cost per kilometre.

An advanced model may incorporate:

- Vehicle age.
- Mileage.
- Component condition.
- Road surface.
- Load.
- Operating temperature.
- Driving behavior.
- Maintenance history.

Predictive maintenance estimates must not be presented as confirmed maintenance expenditure.

### 4.8 Depreciation Cost

Where required for economic route evaluation:

\[
C_{depreciation} = d_v a_v
\]

Where \(a_v\) is an estimated depreciation allocation per kilometre.

Depreciation accounting policy must be separated from short-term operational cash expenditure.

The optimization configuration should indicate whether depreciation is included.

### 4.9 Delivery Service Cost

Service-related costs may include:

- Late delivery penalties.
- Missed delivery charges.
- Customer-specific service commitments.
- Failed delivery attempts.
- Re-delivery.
- Perishable cargo exposure.
- Contractual service-level penalties.

The model may use a penalty function:

\[
C_{late} = \sum_{i \in N} \lambda_i \max(0, T_i-L_i)
\]

Where:

- \(T_i\) is actual or predicted service arrival time.
- \(L_i\) is the latest acceptable arrival time.
- \(\lambda_i\) is the approved delay penalty rate.

Hard contractual deadlines should be represented as constraints where required, not merely as inexpensive penalties.

### 4.10 Emissions Cost

The platform may include an emissions objective for sustainability planning.

\[
CO_2 = \sum_f Q_f EF_f
\]

Where:

- \(Q_f\) is fuel or energy consumed.
- \(EF_f\) is the applicable emissions factor.

An emissions cost can be calculated as:

\[
C_{emissions} = CO_2 p_c
\]

Where \(p_c\) is an explicitly configured carbon price.

The emissions methodology must identify whether it covers direct operational emissions or a broader lifecycle boundary.

## 5. Fixed and Variable Costs

Separate costs into:

### Fixed Costs

- Vehicle deployment charge.
- Daily vehicle availability charge.
- Fixed driver shift cost.
- Depot activation.
- Contractual fixed charges.

### Variable Costs

- Distance.
- Fuel.
- Energy.
- Overtime.
- Tolls.
- Additional maintenance.
- Delivery exceptions.

A fixed vehicle activation cost can be represented by:

\[
C_{fixed} = \sum_{v \in V} f_v y_v
\]

Where \(y_v\) equals 1 when vehicle \(v\) is used and 0 otherwise.

This prevents the optimizer from treating an unused vehicle as having no economic significance when deployment itself has a cost.

## 6. Fleet Heterogeneity

Vehicles must have individual cost profiles.

A vehicle profile may contain:

- Vehicle category.
- Capacity.
- Maximum payload.
- Volume capacity.
- Fuel or energy type.
- Fuel consumption.
- Energy consumption.
- Fixed deployment cost.
- Distance cost.
- Time cost.
- Maintenance rate.
- Emissions factor.
- Road restrictions.
- Operating region.
- Availability.
- Driver compatibility.

The optimizer must select only vehicles eligible for the requested operation.

## 7. Routing Variables

Let:

- \(V\) represent the available vehicles.
- \(N\) represent customer or service nodes.
- \(A\) represent feasible directed road arcs.
- \(x_{ijv}\) represent whether vehicle \(v\) travels from node \(i\) to node \(j\).
- \(y_v\) represent whether vehicle \(v\) is activated.

The routing decision variable is:

\[
x_{ijv} \in \{0,1\}
\]

The vehicle activation variable is:

\[
y_v \in \{0,1\}
\]

The optimizer selects route arcs while satisfying the model's operational constraints.

## 8. Core Constraints

### 8.1 Customer Coverage

Every required customer must be served according to the problem definition.

\[
\sum_{v \in V}\sum_{j \in N}x_{ijv}=1
\]

This is a simplified representation for single-service mandatory customers.

Optional and repeated-service requirements need separate formulations.

### 8.2 Vehicle Capacity

\[
\sum_{i \in N} q_i z_{iv} \leq Q_v
\]

Where:

- \(q_i\) is customer demand.
- \(z_{iv}\) represents assignment of customer \(i\) to vehicle \(v\).
- \(Q_v\) is vehicle capacity.

Multi-dimensional cargo requires separate capacity constraints.

### 8.3 Time Windows

For a customer with an allowed service interval:

\[
a_i \leq T_i \leq b_i
\]

Where:

- \(a_i\) is the earliest allowed service time.
- \(b_i\) is the latest allowed service time.
- \(T_i\) is service start time.

Travel and service durations must be included in time propagation.

### 8.4 Vehicle Availability

A route must fit within the assigned vehicle's availability interval.

### 8.5 Driver Availability

A route must comply with:

- Shift boundaries.
- Working-hour restrictions.
- Rest requirements.
- Qualification requirements.
- Driver assignment rules.

### 8.6 Route Continuity

A vehicle must follow a connected route beginning and ending at an allowed depot or approved terminal.

### 8.7 Subtour Elimination

The model must prevent disconnected cycles that do not form valid depot-connected routes.

The exact formulation depends on the solver and routing model.

## 9. Multi-Objective Optimization

DriveOptima may optimize multiple competing objectives.

Examples:

- Total operating cost.
- Total distance.
- Total travel time.
- Delivery lateness.
- Fleet utilization.
- Fuel consumption.
- Energy consumption.
- Emissions.
- Operational risk.

Two supported approaches are:

### Weighted Objective

\[
\min Z = \sum_{k=1}^{n} w_k C_k
\]

All components must be normalized or expressed in a compatible monetary unit before combining them.

### Lexicographic Objective

Objectives are optimized in an explicit priority order.

Example:

1. Satisfy legal and safety constraints.
2. Satisfy mandatory delivery requirements.
3. Minimize critical service violations.
4. Minimize operating cost.
5. Minimize emissions.

Lexicographic optimization is preferable when one objective must not be traded away for marginal gains in another.

## 10. Hard and Soft Constraints

Hard constraints define feasibility.

Examples:

- Vehicle payload capacity.
- Legal vehicle restrictions.
- Driver qualification.
- Mandatory service requirements.
- Working-hour limits.
- Required charging feasibility.

Soft constraints express preferences or tolerable deviations.

Examples:

- Preferred vehicle assignment.
- Preferred route.
- Target utilization.
- Noncritical delivery windows.
- Preferred depot.

Soft constraints may use penalty terms.

Safety and legal restrictions must not be converted into ordinary soft penalties without explicit legal and safety approval.

## 11. Travel-Time and Distance Matrices

The optimization engine requires a travel-cost representation between nodes.

For each feasible arc, the engine may store:

- Distance.
- Estimated travel time.
- Toll cost.
- Road restriction.
- Road class.
- Energy estimate.
- Traffic profile.
- Data source.
- Calculation timestamp.
- Confidence or quality metadata.

Straight-line geographic distance must not be substituted for road-network distance unless the optimization problem explicitly permits it.

Traffic-aware travel times should use time-dependent matrices when the use case requires them.

## 12. Time-Dependent Costs

Travel time and operating cost may vary throughout the day.

The model may use:

\[
t_{ij}=t_{ij}(\tau)
\]

Where \(\tau\) is the departure time.

Dynamic cost factors may include:

- Traffic congestion.
- Time-based tolls.
- Restricted access periods.
- Charging tariffs.
- Delivery time windows.
- Driver shift premiums.

The optimizer must preserve the temporal assumptions used to calculate its result.

## 13. Currency and Regional Pricing

Every financial cost must identify its currency.

Requirements:

- ISO 4217 currency codes.
- Decimal-safe financial calculations.
- Versioned exchange rates.
- Rate source.
- Rate timestamp.
- Tax treatment where relevant.
- Regional pricing rules.

Do not combine values in different currencies without an explicit conversion policy.

Optimization calculations may use a normalized reporting currency, but original cost values must remain available.

Exchange-rate changes must not silently rewrite historical optimization results.

## 14. Cost Model Configuration

A versioned cost configuration should define:

- Applicable tenant.
- Region.
- Vehicle category.
- Cost components.
- Currency.
- Unit definitions.
- Pricing sources.
- Fixed costs.
- Variable costs.
- Objective weights.
- Effective date.
- Expiry date.
- Approval status.

Changes must be auditable.

A running optimization job must use a stable configuration snapshot.

## 15. Fuel and Energy Estimation

Fuel and energy estimates should improve over time through validated operational observations.

Potential inputs include:

- Historical fuel transactions.
- Vehicle diagnostic data.
- Distance measurements.
- Vehicle load.
- Route gradient.
- Weather.
- Traffic.
- Vehicle maintenance condition.
- Driver behavior.

The estimation system should distinguish:

- Manufacturer-rated consumption.
- Historical average consumption.
- Predicted consumption.
- Measured consumption.
- Reconciled financial expenditure.

These values are not interchangeable.

## 16. Charging and Electric Vehicle Routing

Electric vehicle routing requires additional feasibility constraints.

The model must consider:

- Initial state of charge.
- Minimum permitted battery reserve.
- Energy consumption.
- Charging station location.
- Connector compatibility.
- Charging power.
- Charging availability.
- Charging duration.
- Charging tariff.
- Charging queue estimates.
- Battery temperature constraints where available.

The optimizer must not generate a route that assumes an unavailable charging station or an impossible charging duration.

Charging availability and pricing should include source freshness.

## 17. Risk-Aware Routing

The model may include operational risk indicators:

- Road restrictions.
- Known hazard zones.
- Vehicle-class restrictions.
- Weather-related risk.
- Unverified road segments.
- Security-sensitive areas.
- Driver fatigue exposure.

Safety-critical routing rules must remain hard constraints where required.

Risk scores should identify their data source, confidence and time of evaluation.

A risk prediction is not proof that an incident will occur.

## 18. Optimization Result Structure

Every optimization result should preserve:

- Optimization identifier.
- Tenant identifier.
- Input snapshot.
- Route plan.
- Vehicle assignments.
- Driver assignments where applicable.
- Cost breakdown.
- Constraint evaluation.
- Objective configuration.
- Solver name and version.
- Execution duration.
- Solution status.
- Feasibility status.
- Cost model version.
- Pricing data references.
- Creation timestamp.

Suggested statuses:

- pending.
- running.
- feasible.
- optimal.
- infeasible.
- time_limit_reached.
- failed.
- cancelled.

A time-limited solution may be feasible without being proven optimal.

## 19. Illustrative Cost Calculation

Assume a hypothetical delivery route has:

| Component | Estimated cost |
|---|---:|
| Distance | 120.00 |
| Fuel | 85.00 |
| Driver time | 90.00 |
| Tolls | 15.00 |
| Maintenance allocation | 25.00 |
| Depreciation allocation | 20.00 |
| Service penalties | 0.00 |
| Total | 355.00 |

The illustrative total is:

\[
C_{total}=120+85+90+15+25+20=355
\]

The currency is intentionally unspecified because this example demonstrates arithmetic, not a regional price estimate.

## 20. Actual Versus Predicted Cost

The platform must maintain separate records for:

### Planned Cost

Calculated before route execution.

### Forecast Cost

Updated using current operational conditions.

### Actual Cost

Derived from verified operational or financial transactions.

### Reconciled Cost

Validated against accounting or commercial records.

The platform should support variance analysis:

\[
Variance = C_{actual} - C_{planned}
\]

\[
VarianceRate =
\frac{C_{actual}-C_{planned}}{C_{planned}}
\times 100
\]

The calculation requires explicit handling when planned cost is zero.

## 21. Optimization Workflow

```mermaid
flowchart TD
    A[Receive Optimization Request] --> B[Validate Operational Inputs]
    B --> C[Load Fleet and Driver Eligibility]
    C --> D[Load Cost Model Version]
    D --> E[Build Travel and Cost Matrices]
    E --> F[Construct Routing Model]
    F --> G[Apply Hard Constraints]
    G --> H[Configure Optimization Objectives]
    H --> I[Execute Solver]
    I --> J{Feasible Solution?}
    J -->|No| K[Return Infeasible or Failed Status]
    J -->|Yes| L[Calculate Cost Breakdown]
    L --> M[Validate Solution]
    M --> N[Persist Versioned Result]
    N --> O[Request Dispatch Approval]
    O --> P[Publish Approved Plan]
    P --> Q[Compare Planned and Actual Costs]
22. Solver Integration
Google OR-Tools is a suitable initial optimization framework.

The integration should separate:
- Input preparation.
- Constraint construction.
- Cost callbacks.
- Solver execution.
- Result extraction.
- Feasibility validation.
- Cost explanation.
- Persistence.
Large optimization problems should execute in background workers.

Solver time limits and resource limits must be configurable.

The system should preserve the best feasible solution found when the solver reaches its execution limit, where supported.
23. Cost Explainability
Every result should explain:
- Why a vehicle was selected.
- Why another vehicle was excluded.
- Which constraints affected the plan.
- Which cost components dominated.
- Whether a route includes tolls.
- Whether charging was required.
- Which delivery preferences were relaxed.
- Which cost assumptions were estimated.
- Which external pricing sources were used.
Explanations must be derived from actual solver inputs and results.

AI may summarize these findings but must not invent optimization decisions or financial figures.
24. Data Model
Recommended entities:
Entity	Responsibility
CostModel	Cost configuration
CostModelVersion	Immutable configuration revision
VehicleCostProfile	Vehicle-specific costs
RegionalPrice	Regional pricing information
ExchangeRate	Currency conversion provenance
RouteCostEstimate	Planned route cost
RouteCostComponent	Individual cost breakdown
OptimizationRun	Solver execution record
OptimizationInputSnapshot	Reproducible input snapshot
ActualOperatingCost	Verified operational expenditure
CostReconciliation	Planned-versus-actual comparison

Financial values must use suitable decimal representations.

Do not use binary floating-point as the authoritative representation for monetary transactions.
25. API Integration
Suggested endpoints:
Method	Endpoint	Purpose
POST	/api/v1/optimizations	Create optimization request
GET	/api/v1/optimizations/{id}	Retrieve result
GET	/api/v1/optimizations/{id}/cost-breakdown	Retrieve cost details
GET	/api/v1/cost-models	List authorized cost models
POST	/api/v1/cost-models	Create cost model
POST	/api/v1/cost-models/{id}/versions	Create new model version
GET	/api/v1/vehicles/{id}/cost-profile	Retrieve vehicle cost profile
GET	/api/v1/routes/{id}/cost-variance	Compare planned and actual costs

All endpoints must enforce tenant isolation and appropriate financial permissions.
26. Events
Recommended domain events:
- optimization.requested
- optimization.started
- optimization.completed
- optimization.infeasible
- optimization.failed
- optimization.cost_calculated
- cost_model.created
- cost_model.version_published
- route.cost.forecast_updated
- route.cost.actual_recorded
- route.cost.reconciled
Events must use the platform's canonical event envelope and transactional outbox.
27. Testing Strategy
Mathematical Tests
- Cost component calculations.
- Currency conversion.
- Fuel estimation.
- Energy estimation.
- Fixed and variable costs.
- Weighted objectives.
- Lexicographic priorities.
Constraint Tests
- Capacity.
- Time windows.
- Driver availability.
- Vehicle eligibility.
- Charging feasibility.
- Route continuity.
- Mandatory service coverage.
Financial Tests
- Decimal precision.
- Currency mismatch rejection.
- Exchange-rate provenance.
- Tax treatment.
- Zero-cost edge cases.
- Planned-versus-actual variance.
Optimization Tests
- Feasible solution validation.
- Infeasible problem handling.
- Time-limited solutions.
- Reproducibility.
- Cost model version consistency.
- Large problem performance.
28. Monitoring
Monitor:
- Optimization duration.
- Feasible solution rate.
- Infeasible problem rate.
- Average cost per route.
- Estimated cost variance.
- Cost by vehicle category.
- Fuel and energy estimate accuracy.
- Solver resource usage.
- Pricing data freshness.
- Currency conversion failures.
- Cost model version distribution.
29. Production Acceptance Criteria
The cost model is production-ready only when:
- Cost components are explicitly defined.
- Units are consistent.
- Hard constraints are enforced.
- Currency handling is validated.
- Cost model versions are immutable.
- Optimization inputs are reproducible.
- Solver results are validated.
- Estimated and actual costs are separated.
- Financial calculations use appropriate precision.
- External price sources are traceable.
- Cost explanations are available.
- Tenant-level financial access is enforced.
- Monitoring and audit controls are operational.
30. Implementation Status
This document specifies the target VRP cost methodology.

The formulas, cost categories and example values are proposed design references. Actual financial rates, vehicle consumption models, solver configurations and jurisdiction-specific constraints must be validated using real operational data and approved business policies before production use.

DriveOptima must never represent estimated route expenditure as verified financial expenditure.
