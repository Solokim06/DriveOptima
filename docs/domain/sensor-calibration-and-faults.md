# Sensor Calibration and Fault Management

## 1. Purpose

DriveOptima integrates vehicle sensors, telematics devices, diagnostic interfaces and external IoT equipment to support fleet monitoring, predictive maintenance, safety analysis and operational intelligence.

Sensor Calibration and Fault Management defines how the platform:

- Registers and identifies sensors.
- Establishes sensor ownership and installation records.
- Validates incoming measurements.
- Maintains calibration history.
- Detects sensor degradation.
- Identifies abnormal readings.
- Classifies device and measurement faults.
- Manages diagnostic investigations.
- Prevents unreliable data from contaminating operational decisions.
- Maintains auditable measurement provenance.

The platform must distinguish a real vehicle condition from an inaccurate, disconnected, misconfigured or malfunctioning sensor.

## 2. Core Principles

1. Every managed sensor must have a unique identity.
2. Every measurement must retain its source and timestamp provenance.
3. Calibration records must be versioned and auditable.
4. Sensor faults must not be silently converted into normal measurements.
5. Uncertain measurements must carry explicit quality indicators.
6. Calibration must not be confused with ordinary data normalization.
7. Safety-critical faults must trigger governed escalation.
8. Historical measurements must not be silently rewritten.
9. Sensor replacement must preserve device and installation history.
10. Automated diagnosis must remain distinguishable from confirmed physical faults.

## 3. Supported Sensor Categories

### 3.1 Position and Movement

- GNSS/GPS receivers.
- Accelerometers.
- Gyroscopes.
- Inertial measurement units.
- Wheel-speed sensors.
- Odometers.

### 3.2 Vehicle Diagnostics

- Engine temperature sensors.
- Coolant temperature sensors.
- Oil pressure sensors.
- Engine speed sensors.
- Fuel level sensors.
- Battery voltage sensors.
- Diagnostic trouble-code interfaces.
- Tire pressure monitoring systems.

### 3.3 Driver and Cabin Monitoring

- Seat occupancy sensors.
- Seatbelt sensors.
- Cabin temperature sensors.
- Driver-facing camera systems.
- Approved fatigue-monitoring devices.
- Proximity and attention-monitoring equipment.

Biometric and driver-monitoring sensors require separate privacy, consent and access controls.

### 3.4 Environmental and Cargo Monitoring

- Humidity sensors.
- Temperature sensors.
- Pressure sensors.
- Door sensors.
- Load sensors.
- Refrigeration sensors.
- Shock and vibration sensors.

### 3.5 Electric Vehicle Sensors

- Battery management systems.
- State-of-charge measurements.
- Cell temperature measurements.
- Charging current sensors.
- Charging voltage sensors.
- Energy consumption measurements.
- Motor temperature sensors.

## 4. Sensor Identity and Registry

Every managed device should have a registry record.

Recommended attributes:

| Attribute | Description |
|---|---|
| sensor_id | Platform-generated identifier |
| tenant_id | Owning organization |
| device_id | Parent device identifier |
| vehicle_id | Assigned vehicle, when applicable |
| sensor_type | Measurement category |
| manufacturer | Manufacturer |
| model | Device model |
| serial_number | Manufacturer serial |
| firmware_version | Installed firmware |
| protocol | Communication protocol |
| installation_id | Installation record |
| installation_date | Installation timestamp |
| calibration_status | Current calibration state |
| operational_status | Current device state |
| last_seen_at | Last successful communication |
| region | Applicable operating region |

Sensor identity must not rely solely on a user-editable display name.

Device credentials and hardware identifiers must be validated during onboarding.

## 5. Sensor Lifecycle

A sensor follows a controlled lifecycle:

1. Provisioning.
2. Registration.
3. Authentication.
4. Installation.
5. Commissioning.
6. Calibration.
7. Operational monitoring.
8. Fault detection.
9. Maintenance or recalibration.
10. Replacement or retirement.

Each transition should be recorded.

Retired sensors must not continue publishing trusted operational measurements.

## 6. Measurement Model

Every incoming measurement should preserve:

- Measurement identifier.
- Tenant identifier.
- Device identifier.
- Sensor identifier.
- Vehicle association.
- Measurement type.
- Raw value.
- Unit.
- Source timestamp.
- Ingestion timestamp.
- Sequence number where available.
- Calibration reference.
- Quality status.
- Firmware information where available.
- Processing provenance.

Example:

```json
{
  "measurement_id": "measurement-001",
  "sensor_id": "sensor-gps-001",
  "device_id": "device-001",
  "vehicle_id": "vehicle-001",
  "measurement_type": "vehicle_speed",
  "raw_value": 72.4,
  "unit": "km/h",
  "source_timestamp": "2026-11-29T10:30:00Z",
  "ingested_at": "2026-11-29T10:30:02Z",
  "quality_status": "unverified",
  "calibration_version": "cal-003"
}
The example is illustrative and does not represent live device data.
7. Measurement Units
The platform must maintain canonical internal units for supported measurement types.

Examples:
Measurement	Canonical unit
Distance	metre
Speed	metre per second
Temperature	degree Celsius
Pressure	pascal
Voltage	volt
Current	ampere
Fuel volume	litre
Mass	kilogram
Angular velocity	radian per second
Acceleration	metre per second squared
Battery energy	kilowatt-hour

Conversion to regional display units should occur at presentation boundaries.

Raw measurements must retain their original unit and source representation.
8. Calibration Concepts
Calibration establishes the relationship between a sensor's output and a recognized reference.

It may involve:
- Zero-offset correction.
- Gain correction.
- Scale adjustment.
- Nonlinear correction.
- Temperature compensation.
- Orientation alignment.
- Time synchronization.
- Multi-sensor alignment.
Calibration must be appropriate to the sensor type and manufacturer's technical requirements.
9. Calibration Models
9.1 Offset Correction
For a measurement with a known additive offset:
\[
x_c = x_r - b
\]

Where:
- \(x_c\) is the corrected measurement.
- \(x_r\) is the raw measurement.
- \(b\) is the measured offset.
9.2 Linear Calibration
For a linear calibration relationship:
\[
x_c = ax_r + b
\]

Where:
- \(a\) is the scale factor.
- \(b\) is the offset.
9.3 Nonlinear Calibration
Some sensors require polynomial, lookup-table or manufacturer-defined correction models.

The calibration model must be selected and validated for the sensor's operating range.

The platform must not assume that every sensor can be corrected using a simple linear equation.
10. Calibration Records
A calibration record should include:
- Calibration identifier.
- Sensor identifier.
- Device identifier.
- Calibration procedure.
- Reference instrument.
- Reference instrument traceability.
- Calibration date.
- Technician or authorized service provider.
- Environmental conditions.
- Raw reference readings.
- Measured sensor readings.
- Calibration coefficients.
- Measurement uncertainty.
- Acceptance criteria.
- Calibration result.
- Next calibration due date.
- Supporting evidence.
Calibration records must be immutable after approval.

Corrections should create a new version with a reference to the previous record.
11. Calibration Status
Recommended statuses:
Status	Meaning
uncalibrated	No approved calibration record
calibration_pending	Calibration requested
calibrated	Valid calibration available
due	Calibration deadline reached
overdue	Calibration deadline exceeded
failed	Calibration did not satisfy acceptance criteria
suspended	Calibration temporarily invalidated
retired	Sensor removed from service

A calibrated sensor may still produce faulty measurements.

Calibration status is not a guarantee of operational health.
12. Calibration Scheduling
Calibration schedules should be determined using:
- Manufacturer recommendations.
- Sensor category.
- Operating environment.
- Measurement criticality.
- Historical drift.
- Usage intensity.
- Regulatory requirements.
- Maintenance history.
High-risk sensors may require shorter verification intervals.

Calibration deadlines must be configurable by authorized maintenance administrators.
13. Commissioning and Validation
Before a sensor becomes trusted for operational use, commissioning should verify:
- Correct device identity.
- Correct vehicle association.
- Correct installation location.
- Correct measurement units.
- Correct firmware configuration.
- Expected sampling frequency.
- Valid communication.
- Plausible measurement range.
- Timestamp behavior.
- Calibration requirements.
- Secure device authentication.
A commissioning record should document the tests and their results.
14. Data Quality Classification
Every processed measurement should have a quality state.

Recommended classifications:
State	Meaning
valid	Passed applicable validation
suspect	Plausible but requires additional verification
invalid	Failed validation
stale	Older than the allowed freshness window
missing	Expected observation was not received
unverified	Source or quality has not yet been established
corrected	Processed using an approved correction
quarantined	Excluded pending investigation

A quality state must not be confused with a physical fault classification.
15. Fault Classification
Faults should be classified by category.
15.1 Connectivity Faults
- Device offline.
- Network unavailable.
- Authentication failure.
- Message delivery failure.
- Excessive communication latency.
- Repeated disconnection.
15.2 Measurement Faults
- Out-of-range value.
- Impossible physical value.
- Stuck reading.
- Excessive noise.
- Sudden unexplained discontinuity.
- Intermittent readings.
- Unexpected sampling frequency.
15.3 Calibration Faults
- Calibration expired.
- Calibration record missing.
- Calibration failed.
- Calibration coefficients invalid.
- Reference instrument uncertainty unacceptable.
- Calibration version mismatch.
15.4 Installation Faults
- Incorrect sensor orientation.
- Loose connection.
- Incorrect placement.
- Wrong vehicle association.
- Environmental exposure.
- Mechanical damage.
15.5 Device Faults
- Firmware failure.
- Internal hardware error.
- Power failure.
- Storage failure.
- Clock synchronization failure.
- Unsupported firmware version.
16. Fault Severity
Recommended severity levels:
Severity	Operational meaning
Critical	Immediate safety or operational escalation
High	Important measurement or device failure
Medium	Degraded reliability requiring investigation
Low	Limited operational impact
Informational	Diagnostic observation

Severity should consider:
- Sensor function.
- Affected vehicle.
- Operational dependency.
- Safety implications.
- Measurement criticality.
- Duration.
- Redundancy.
- Confidence in the diagnosis.
A communication failure on a noncritical environmental sensor must not automatically receive the same severity as a failure affecting a safety-critical vehicle system.
17. Fault Detection
Fault detection may combine deterministic rules, statistical analysis and machine learning.
17.1 Range Validation
Check whether a measurement falls within the sensor's configured operating range.
\[
x_{min} \leq x \leq x_{max}
\]

The limits must come from an approved sensor profile or validated operating specification.
17.2 Rate-of-Change Validation
Detect physically implausible changes:
\[
r = \frac{x_t-x_{t-1}}{t_t-t_{t-1}}
\]

Compare the resulting rate against the applicable sensor-specific limits.
17.3 Stuck-Sensor Detection
Identify sensors reporting identical or nearly identical values beyond an approved duration or sample threshold.

A stable value must not automatically be considered a fault. The expected physical behavior must be considered.
17.4 Missing-Data Detection
Compare actual message arrival against the expected sampling interval.
17.5 Cross-Sensor Validation
Where appropriate, compare measurements from independent sources.

Examples:
- GPS speed against wheel speed.
- Engine temperature against coolant temperature.
- Battery voltage against power-system state.
- Fuel consumption against engine operating conditions.
Disagreement should trigger investigation rather than automatic selection of one source as correct.
18. GPS and GNSS Validation
Position measurements require specialized validation.

Checks should include:
- Coordinate validity.
- Fix availability.
- Horizontal accuracy.
- Satellite count where available.
- Timestamp freshness.
- Position jumps.
- Speed plausibility.
- Duplicate observations.
- Device identity.
- Known geospatial constraints.
GPS drift must be distinguished from actual vehicle movement.

Poor positioning accuracy should be reflected in the measurement quality metadata.
19. Accelerometer and Gyroscope Validation
Inertial sensors require orientation and installation awareness.

Validation should consider:
- Axis alignment.
- Bias.
- Scale factor.
- Gravity reference.
- Sampling frequency.
- Sensor saturation.
- Vibration interference.
- Temperature sensitivity.
- Mounting stability.
Harsh-driving detection should account for vehicle type and sensor installation.
20. Vehicle Diagnostic Faults
Vehicle diagnostic interfaces may expose manufacturer-specific or standardized diagnostic codes.

The platform should preserve:
- Original diagnostic code.
- Diagnostic standard.
- Manufacturer context.
- Source device.
- First-seen timestamp.
- Last-seen timestamp.
- Occurrence count.
- Related measurements.
- Fault status.
- Technician assessment.
Diagnostic codes must not be interpreted as confirmed component failure without appropriate validation.
Measurement ReceivedAuthenticate DeviceValidate MessageValid Structure?Reject or QuarantineValidate MeasurementQuality Acceptable?Store MeasurementMark Suspect or InvalidEvaluate Fault RulesFault Detected?Continue MonitoringCreate Fault RecordAssign SeverityNotify Responsible TeamInvestigate and DiagnoseRepair, Recalibrate or ReplaceValidate RecoveryClose Fault with Audit RecordNoYesYesNoNoYes





22. Fault Records
A fault record should contain:
- Fault identifier.
- Tenant identifier.
- Sensor identifier.
- Device identifier.
- Vehicle identifier.
- Fault category.
- Severity.
- Detection method.
- First detected timestamp.
- Last detected timestamp.
- Evidence references.
- Quality impact.
- Operational impact.
- Assigned technician.
- Investigation status.
- Resolution details.
- Closure timestamp.
Fault records must preserve their complete lifecycle.
23. Fault Lifecycle
Recommended states:
- detected.
- acknowledged.
- investigating.
- confirmed.
- repair_scheduled.
- repairing.
- recalibration_required.
- monitoring.
- resolved.
- closed.
- false_positive.
Only authorized personnel should change confirmed fault classifications or close high-impact faults.
24. Automated Response
Automated workflows may:
- Mark affected measurements as suspect.
- Reduce confidence in dependent analytics.
- Notify maintenance teams.
- Open inspection requests.
- Create diagnostic tasks.
- Flag affected vehicle records.
- Request recalibration.
- Recommend sensor replacement.
- Trigger approved operational restrictions.
Automation must not independently disable safety-critical equipment or alter vehicle operation unless an explicitly approved safety control permits it.
25. Sensor Replacement
Replacement must create a new installation record.

The system should preserve:
- Previous sensor identity.
- Previous installation history.
- Removal timestamp.
- Removal reason.
- Replacement sensor identity.
- New installation details.
- New calibration requirements.
- Commissioning evidence.
Historical measurements must remain associated with the original sensor.
26. Data Processing Pipeline
The recommended processing sequence is:
1. Receive device message.
2. Authenticate device.
3. Validate transport envelope.
4. Validate schema.
5. Resolve tenant and device identity.
6. Resolve sensor identity.
7. Validate timestamps.
8. Preserve raw measurement.
9. Apply approved calibration.
10. Validate corrected measurement.
11. Assign quality metadata.
12. Persist measurement.
13. Evaluate fault rules.
14. Publish governed events.
15. Update dependent operational views.
Raw and corrected values must remain distinguishable.
27. Storage and Retention
Recommended storage separation:
Data	Storage
Sensor registry	PostgreSQL
Installation records	PostgreSQL
Calibration records	PostgreSQL
Fault records	PostgreSQL
High-volume measurements	TimescaleDB
Raw diagnostic files	Object storage
Short-lived device state	Redis
Analytical aggregates	Analytical storage

Retention must be based on operational necessity, regulatory obligations and privacy policy.

High-volume raw data may use partitioning and tiered retention.
28. Security Requirements
Sensor and device infrastructure must implement:
- Unique device identity.
- Mutual authentication where supported.
- TLS-protected communication.
- Credential rotation.
- Device revocation.
- Secure provisioning.
- Tenant-aware ingestion.
- Message replay protection.
- Rate limiting.
- Payload validation.
- Restricted administrative operations.
- Immutable audit history.
Compromised devices must be capable of immediate revocation.
29. API Integration
Suggested endpoints:
Method	Endpoint	Purpose
GET	/api/v1/sensors	List authorized sensors
POST	/api/v1/sensors	Register sensor
GET	/api/v1/sensors/{sensor_id}	Retrieve sensor
POST	/api/v1/sensors/{sensor_id}/installations	Record installation
POST	/api/v1/sensors/{sensor_id}/calibrations	Record calibration
GET	/api/v1/sensors/{sensor_id}/calibrations	Calibration history
GET	/api/v1/sensors/{sensor_id}/faults	Retrieve sensor faults
POST	/api/v1/sensors/{sensor_id}/faults/{fault_id}/resolve	Resolve fault
POST	/api/v1/sensors/{sensor_id}/commission	Record commissioning

All endpoints must enforce resource-level permissions and tenant isolation.

Device ingestion endpoints should use device-specific authentication rather than ordinary user sessions.
30. Domain Events
Recommended events:
- sensor.registered
- sensor.installed
- sensor.commissioned
- sensor.calibration.completed
- sensor.calibration.failed
- sensor.calibration.overdue
- sensor.measurement.received
- sensor.measurement.quarantined
- sensor.fault.detected
- sensor.fault.confirmed
- sensor.fault.resolved
- sensor.replaced
- sensor.retired
Events must follow the platform event envelope, schema governance and outbox delivery model.
31. Observability
Monitor:
- Messages received per device.
- Ingestion latency.
- Device availability.
- Invalid measurement rate.
- Quarantined measurement rate.
- Calibration overdue count.
- Fault detection rate.
- Repeated fault frequency.
- Sensor recovery time.
- Device authentication failures.
- Sampling interval deviations.
Dashboards should support filtering by tenant, region, vehicle, device, sensor category and severity.
32. Testing Strategy
Unit Tests
- Calibration equations.
- Unit conversion.
- Range validation.
- Timestamp validation.
- Quality classification.
- Fault severity.
- Stuck-sensor detection.
Integration Tests
- Device registration.
- Message ingestion.
- Calibration persistence.
- Fault lifecycle.
- Replacement workflow.
- Event publication.
Hardware and Simulation Tests
Controlled test environments may use generated sensor readings to validate algorithms.

Generated test measurements must be labeled as test data and must never be represented as verified live telemetry.
Security Tests
- Device impersonation.
- Replay attacks.
- Cross-tenant ingestion.
- Unauthorized calibration.
- Unauthorized fault closure.
- Compromised device revocation.
33. Production Acceptance Criteria
The sensor management capability is production-ready only when:
- Sensor identities are controlled.
- Device authentication is enforced.
- Installation records are maintained.
- Calibration records are versioned.
- Measurement provenance is preserved.
- Quality classification is operational.
- Fault detection is validated.
- Fault workflows are auditable.
- Unreliable readings are isolated.
- Safety-critical escalation is tested.
- Device revocation is supported.
- Retention policies are implemented.
- Monitoring and incident procedures are active.
34. Implementation Status
This document defines the target sensor calibration and fault-management methodology.

Sensor categories, formulas, fault classifications and API operations are architectural specifications. Actual capabilities must be verified against implemented ingestion services, hardware integrations, calibration procedures and operational tests.

The platform must never claim that a physical sensor has been calibrated or a mechanical fault confirmed solely because a software rule or predictive model produced an alert.
