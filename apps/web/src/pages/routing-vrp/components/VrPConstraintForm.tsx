import { useMemo, useState } from "react";
import { BatteryCharging, ChevronDown, Clock3, Fuel, Gauge, Leaf, LockKeyhole, Package, ShieldCheck, Truck, Zap, AlertTriangle } from "lucide-react";

export interface VrPConstraints {
  enforceDriverHours: boolean;
  maxDrivingHours: number;
  maxDutyHours: number;
  minimumRestMinutes: number;
  enforceBreaks: boolean;
  breakAfterDrivingMinutes: number;
  breakDurationMinutes: number;

  enforceTimeWindows: boolean;
  allowEarlyArrival: boolean;
  allowLateArrival: boolean;
  maxLatenessMinutes: number;
  timeWindowBufferMinutes: number;

  enforceVehicleCapacity: boolean;
  capacityUtilizationLimit: number;
  allowSplitDeliveries: boolean;
  allowMixedCargo: boolean;
  enforceVehicleCompatibility: boolean;

  multiDepot: boolean;
  returnToDepot: boolean;
  allowOpenRoutes: boolean;
  balanceWorkload: boolean;

  avoidTolls: boolean;
  avoidHighways: boolean;
  avoidUnpavedRoads: boolean;
  enforceHeightRestrictions: boolean;
  enforceWeightRestrictions: boolean;
  maxVehicleHeightMeters: number;
  maxVehicleWeightTons: number;

  enableTrafficAwareness: boolean;
  trafficDepartureMode: "static" | "time_dependent" | "live";
  trafficBufferPercent: number;

  enableEVConstraints: boolean;
  minimumBatteryReservePercent: number;
  allowChargingStops: boolean;
  chargingDurationMinutes: number;
  prioritizeChargingInfrastructure: boolean;

  enforceColdChain: boolean;
  requireTemperatureMonitoring: boolean;
  minimumCargoTemperatureC: number;
  maximumCargoTemperatureC: number;

  enforceDriverSkills: boolean;
  enforceVehicleSkills: boolean;
  requiredComplianceChecks: boolean;

  allowOvertime: boolean;
  maximumOvertimeMinutes: number;
  maximumRouteDurationMinutes: number;

  avoidRestrictedZones: boolean;
  enforceEmissionZones: boolean;
  enforceHazardousCargoRules: boolean;
  avoidSensitiveLocations: boolean;

  avoidTollsWeight: number;
  emissionsWeight: number;
  serviceQualityWeight: number;
}

export const DEFAULT_VRP_CONSTRAINTS: VrPConstraints = {
  enforceDriverHours: true,
  maxDrivingHours: 8,
  maxDutyHours: 10,
  minimumRestMinutes: 30,
  enforceBreaks: true,
  breakAfterDrivingMinutes: 240,
  breakDurationMinutes: 30,

  enforceTimeWindows: true,
  allowEarlyArrival: true,
  allowLateArrival: false,
  maxLatenessMinutes: 0,
  timeWindowBufferMinutes: 10,

  enforceVehicleCapacity: true,
  capacityUtilizationLimit: 100,
  allowSplitDeliveries: false,
  allowMixedCargo: true,
  enforceVehicleCompatibility: true,

  multiDepot: false,
  returnToDepot: true,
  allowOpenRoutes: false,
  balanceWorkload: true,

  avoidTolls: false,
  avoidHighways: false,
  avoidUnpavedRoads: true,
  enforceHeightRestrictions: true,
  enforceWeightRestrictions: true,
  maxVehicleHeightMeters: 4.2,
  maxVehicleWeightTons: 18,

  enableTrafficAwareness: true,
  trafficDepartureMode: "time_dependent",
  trafficBufferPercent: 10,

  enableEVConstraints: false,
  minimumBatteryReservePercent: 20,
  allowChargingStops: true,
  chargingDurationMinutes: 30,
  prioritizeChargingInfrastructure: true,

  enforceColdChain: false,
  requireTemperatureMonitoring: true,
  minimumCargoTemperatureC: 2,
  maximumCargoTemperatureC: 8,

  enforceDriverSkills: true,
  enforceVehicleSkills: true,
  requiredComplianceChecks: true,

  allowOvertime: false,
  maximumOvertimeMinutes: 0,
  maximumRouteDurationMinutes: 600,

  avoidRestrictedZones: true,
  enforceEmissionZones: false,
  enforceHazardousCargoRules: true,
  avoidSensitiveLocations: false,

  avoidTollsWeight: 1,
  emissionsWeight: 1,
  serviceQualityWeight: 1,
};

interface VrPConstraintFormProps {
  value: VrPConstraints;
  onChange: (value: VrPConstraints) => void;
  disabled?: boolean;
  className?: string;
}

interface SectionProps {
  title: string;
  description: string;
  icon: typeof Truck;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50";

function ConstraintSection({
  title,
  description,
  icon: Icon,
  children,
  defaultOpen = true,
}: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 p-4 text-left hover:bg-slate-50"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="rounded-xl bg-slate-100 p-2.5 text-slate-600">
            <Icon className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-slate-900">
              {title}
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              {description}
            </span>
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="space-y-4 border-t border-slate-100 p-4">
          {children}
        </div>
      )}
    </section>
  );
}

function ToggleField({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-100 p-3 hover:bg-slate-50">
      <span className="min-w-0">
        <span className="block text-xs font-medium text-slate-800">
          {label}
        </span>
        {description && (
          <span className="mt-1 block text-[11px] leading-4 text-slate-500">
            {description}
          </span>
        )}
      </span>

      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 accent-blue-600 focus:ring-blue-500 disabled:opacity-50"
      />
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  unit,
  disabled,
  description,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  description?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium text-slate-700">
        {label}
      </span>
      <span className="relative block">
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(event) => {
            const next = Number(event.target.value);
            if (Number.isFinite(next)) {
              onChange(
                Math.min(
                  max ?? Number.POSITIVE_INFINITY,
                  Math.max(min, next),
                ),
              );
            }
          }}
          className={`${inputClass} ${unit ? "pr-14" : ""}`}
        />
        {unit && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-slate-400">
            {unit}
          </span>
        )}
      </span>
      {description && (
        <span className="block text-[10px] leading-4 text-slate-400">
          {description}
        </span>
      )}
    </label>
  );
}

export default function VrPConstraintForm({
  value,
  onChange,
  disabled = false,
  className = "",
}: VrPConstraintFormProps) {
  const update = <K extends keyof VrPConstraints>(
    key: K,
    nextValue: VrPConstraints[K],
  ) => {
    onChange({ ...value, [key]: nextValue });
  };

  const warnings = useMemo(() => {
    const items: string[] = [];

    if (value.maxDrivingHours > value.maxDutyHours) {
      items.push(
        "Maximum driving hours exceed maximum duty hours. Review the relationship between these limits.",
      );
    }

    if (
      value.enforceColdChain &&
      value.minimumCargoTemperatureC > value.maximumCargoTemperatureC
    ) {
      items.push(
        "Cold-chain minimum temperature cannot exceed maximum temperature.",
      );
    }

    if (
      value.enforceTimeWindows &&
      value.allowLateArrival &&
      value.maxLatenessMinutes === 0
    ) {
      items.push(
        "Late arrival is enabled, but the permitted lateness is zero minutes.",
      );
    }

    if (value.enableEVConstraints && value.minimumBatteryReservePercent >= 100) {
      items.push(
        "A 100% battery reserve may make routes infeasible unless charging is available.",
      );
    }

    if (
      value.allowOvertime &&
      value.maximumOvertimeMinutes === 0
    ) {
      items.push(
        "Overtime is enabled, but the maximum overtime allowance is zero.",
      );
    }

    return items;
  }, [value]);

  const reset = () => onChange({ ...DEFAULT_VRP_CONSTRAINTS });

  return (
    <section className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Routing constraints
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
            Configure operational rules and optimization boundaries. Mandatory
            legal and safety requirements must be enforced by the backend
            independently of solver preferences.
          </p>
        </div>

        <button
          type="button"
          onClick={reset}
          disabled={disabled}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          Reset defaults
        </button>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <AlertTriangle className="h-4 w-4" />
            Configuration warnings
          </div>
          <ul className="mt-2 space-y-1">
            {warnings.map((warning) => (
              <li key={warning} className="text-xs leading-5 text-amber-800">
                • {warning}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-3">
        <ConstraintSection
          title="Driver hours and rest"
          description="Driving time, duty limits and mandatory breaks"
          icon={Clock3}
        >
          <ToggleField
            label="Enforce driver-hour constraints"
            description="Apply configured driving and duty limits as solver constraints."
            checked={value.enforceDriverHours}
            onChange={(next) => update("enforceDriverHours", next)}
            disabled={disabled}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField
              label="Maximum driving hours"
              value={value.maxDrivingHours}
              onChange={(next) => update("maxDrivingHours", next)}
              min={0.5}
              max={24}
              step={0.5}
              unit="hours"
              disabled={disabled || !value.enforceDriverHours}
            />
            <NumberField
              label="Maximum duty hours"
              value={value.maxDutyHours}
              onChange={(next) => update("maxDutyHours", next)}
              min={0.5}
              max={24}
              step={0.5}
              unit="hours"
              disabled={disabled || !value.enforceDriverHours}
            />
            <NumberField
              label="Minimum rest period"
              value={value.minimumRestMinutes}
              onChange={(next) => update("minimumRestMinutes", next)}
              min={0}
              max={1440}
              unit="minutes"
              disabled={disabled || !value.enforceDriverHours}
            />
            <NumberField
              label="Break after driving"
              value={value.breakAfterDrivingMinutes}
              onChange={(next) => update("breakAfterDrivingMinutes", next)}
              min={1}
              max={1440}
              unit="minutes"
              disabled={disabled || !value.enforceDriverHours || !value.enforceBreaks}
            />
            <NumberField
              label="Break duration"
              value={value.breakDurationMinutes}
              onChange={(next) => update("breakDurationMinutes", next)}
              min={1}
              max={240}
              unit="minutes"
              disabled={disabled || !value.enforceDriverHours || !value.enforceBreaks}
            />
          </div>

          <ToggleField
            label="Schedule mandatory breaks"
            checked={value.enforceBreaks}
            onChange={(next) => update("enforceBreaks", next)}
            disabled={disabled || !value.enforceDriverHours}
          />
        </ConstraintSection>

        <ConstraintSection
          title="Time windows and service commitments"
          description="Customer availability and arrival flexibility"
          icon={Clock3}
        >
          <ToggleField
            label="Enforce stop time windows"
            checked={value.enforceTimeWindows}
            onChange={(next) => update("enforceTimeWindows", next)}
            disabled={disabled}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField
              label="Time-window buffer"
              value={value.timeWindowBufferMinutes}
              onChange={(next) => update("timeWindowBufferMinutes", next)}
              max={180}
              unit="minutes"
              disabled={disabled || !value.enforceTimeWindows}
            />
            <NumberField
              label="Maximum permitted lateness"
              value={value.maxLatenessMinutes}
              onChange={(next) => update("maxLatenessMinutes", next)}
              max={1440}
              unit="minutes"
              disabled={disabled || !value.enforceTimeWindows || !value.allowLateArrival}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <ToggleField
              label="Allow early arrival"
              checked={value.allowEarlyArrival}
              onChange={(next) => update("allowEarlyArrival", next)}
              disabled={disabled || !value.enforceTimeWindows}
            />
            <ToggleField
              label="Allow late arrival"
              checked={value.allowLateArrival}
              onChange={(next) => update("allowLateArrival", next)}
              disabled={disabled || !value.enforceTimeWindows}
            />
          </div>
        </ConstraintSection>

        <ConstraintSection
          title="Vehicle capacity and cargo"
          description="Load limits, compatibility and delivery splitting"
          icon={Package}
        >
          <ToggleField
            label="Enforce vehicle capacity"
            checked={value.enforceVehicleCapacity}
            onChange={(next) => update("enforceVehicleCapacity", next)}
            disabled={disabled}
          />

          <NumberField
            label="Maximum capacity utilization"
            value={value.capacityUtilizationLimit}
            onChange={(next) => update("capacityUtilizationLimit", next)}
            min={1}
            max={100}
            unit="%"
            disabled={disabled || !value.enforceVehicleCapacity}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <ToggleField
              label="Allow split deliveries"
              description="Permit one delivery demand to be fulfilled by multiple vehicles."
              checked={value.allowSplitDeliveries}
              onChange={(next) => update("allowSplitDeliveries", next)}
              disabled={disabled}
            />
            <ToggleField
              label="Allow mixed cargo"
              checked={value.allowMixedCargo}
              onChange={(next) => update("allowMixedCargo", next)}
              disabled={disabled}
            />
          </div>

          <ToggleField
            label="Enforce vehicle compatibility"
            description="Check cargo, body type, equipment and vehicle suitability."
            checked={value.enforceVehicleCompatibility}
            onChange={(next) => update("enforceVehicleCompatibility", next)}
            disabled={disabled}
          />
        </ConstraintSection>

        <ConstraintSection
          title="Depot and route structure"
          description="Depot allocation, return rules and workload balance"
          icon={Truck}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <ToggleField
              label="Enable multi-depot routing"
              checked={value.multiDepot}
              onChange={(next) => update("multiDepot", next)}
              disabled={disabled}
            />
            <ToggleField
              label="Return to starting depot"
              checked={value.returnToDepot}
              onChange={(next) => update("returnToDepot", next)}
              disabled={disabled || value.allowOpenRoutes}
            />
            <ToggleField
              label="Allow open routes"
              description="Vehicles may finish at a location other than their starting depot."
              checked={value.allowOpenRoutes}
              onChange={(next) => update("allowOpenRoutes", next)}
              disabled={disabled}
            />
            <ToggleField
              label="Balance vehicle workload"
              checked={value.balanceWorkload}
              onChange={(next) => update("balanceWorkload", next)}
              disabled={disabled}
            />
          </div>
        </ConstraintSection>

        <ConstraintSection
          title="Road and vehicle restrictions"
          description="Road suitability, tolls and physical limitations"
          icon={Truck}
          defaultOpen={false}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <ToggleField
              label="Avoid toll roads"
              checked={value.avoidTolls}
              onChange={(next) => update("avoidTolls", next)}
              disabled={disabled}
            />
            <ToggleField
              label="Avoid highways"
              checked={value.avoidHighways}
              onChange={(next) => update("avoidHighways", next)}
              disabled={disabled}
            />
            <ToggleField
              label="Avoid unpaved roads"
              checked={value.avoidUnpavedRoads}
              onChange={(next) => update("avoidUnpavedRoads", next)}
              disabled={disabled}
            />
            <ToggleField
              label="Enforce height restrictions"
              checked={value.enforceHeightRestrictions}
              onChange={(next) => update("enforceHeightRestrictions", next)}
              disabled={disabled}
            />
            <ToggleField
              label="Enforce weight restrictions"
              checked={value.enforceWeightRestrictions}
              onChange={(next) => update("enforceWeightRestrictions", next)}
              disabled={disabled}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField
              label="Maximum vehicle height"
              value={value.maxVehicleHeightMeters}
              onChange={(next) => update("maxVehicleHeightMeters", next)}
              min={0.1}
              max={20}
              step={0.1}
              unit="meters"
              disabled={disabled || !value.enforceHeightRestrictions}
            />
            <NumberField
              label="Maximum vehicle weight"
              value={value.maxVehicleWeightTons}
              onChange={(next) => update("maxVehicleWeightTons", next)}
              min={0.1}
              max={200}
              step={0.1}
              unit="tons"
              disabled={disabled || !value.enforceWeightRestrictions}
            />
          </div>
        </ConstraintSection>

        <ConstraintSection
          title="Traffic and travel-time model"
          description="Traffic-aware routing and travel-time buffers"
          icon={Gauge}
          defaultOpen={false}
        >
          <ToggleField
            label="Enable traffic awareness"
            checked={value.enableTrafficAwareness}
            onChange={(next) => update("enableTrafficAwareness", next)}
            disabled={disabled}
          />

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-700">
              Traffic model
            </span>
            <select
              value={value.trafficDepartureMode}
              onChange={(event) =>
                update(
                  "trafficDepartureMode",
                  event.target.value as VrPConstraints["trafficDepartureMode"],
                )
              }
              disabled={disabled || !value.enableTrafficAwareness}
              className={inputClass}
            >
              <option value="static">Static travel times</option>
              <option value="time_dependent">Time-dependent traffic model</option>
              <option value="live">Live traffic provider</option>
            </select>
          </label>

          <NumberField
            label="Traffic uncertainty buffer"
            value={value.trafficBufferPercent}
            onChange={(next) => update("trafficBufferPercent", next)}
            max={100}
            unit="%"
            disabled={disabled || !value.enableTrafficAwareness}
            description="Additional planning allowance; this is not a substitute for a live traffic feed."
          />
        </ConstraintSection>

        <ConstraintSection
          title="Electric vehicle constraints"
          description="Battery reserve, charging and charging infrastructure"
          icon={BatteryCharging}
          defaultOpen={false}
        >
          <ToggleField
            label="Enable EV-aware routing"
            description="Apply battery and charging constraints to eligible electric vehicles."
            checked={value.enableEVConstraints}
            onChange={(next) => update("enableEVConstraints", next)}
            disabled={disabled}
          />

          <NumberField
            label="Minimum battery reserve"
            value={value.minimumBatteryReservePercent}
            onChange={(next) => update("minimumBatteryReservePercent", next)}
            min={0}
            max={100}
            unit="%"
            disabled={disabled || !value.enableEVConstraints}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <ToggleField
              label="Allow charging stops"
              checked={value.allowChargingStops}
              onChange={(next) => update("allowChargingStops", next)}
              disabled={disabled || !value.enableEVConstraints}
            />
            <ToggleField
              label="Prioritize charging infrastructure"
              checked={value.prioritizeChargingInfrastructure}
              onChange={(next) => update("prioritizeChargingInfrastructure", next)}
              disabled={disabled || !value.enableEVConstraints}
            />
          </div>

          <NumberField
            label="Charging duration allowance"
            value={value.chargingDurationMinutes}
            onChange={(next) => update("chargingDurationMinutes", next)}
            max={600}
            unit="minutes"
            disabled={disabled || !value.enableEVConstraints || !value.allowChargingStops}
          />

          <div className="rounded-lg bg-blue-50 p-3 text-xs leading-5 text-blue-800">
            EV feasibility requires vehicle-specific battery capacity,
            consumption, charger compatibility and charger availability data.
          </div>
        </ConstraintSection>

        <ConstraintSection
          title="Cold-chain and specialist cargo"
          description="Temperature-controlled transport requirements"
          icon={Fuel}
          defaultOpen={false}
        >
          <ToggleField
            label="Enforce cold-chain requirements"
            checked={value.enforceColdChain}
            onChange={(next) => update("enforceColdChain", next)}
            disabled={disabled}
          />

          <ToggleField
            label="Require temperature monitoring"
            checked={value.requireTemperatureMonitoring}
            onChange={(next) => update("requireTemperatureMonitoring", next)}
            disabled={disabled || !value.enforceColdChain}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField
              label="Minimum cargo temperature"
              value={value.minimumCargoTemperatureC}
              onChange={(next) => update("minimumCargoTemperatureC", next)}
              min={-80}
              max={100}
              step={0.5}
              unit="°C"
              disabled={disabled || !value.enforceColdChain}
            />
            <NumberField
              label="Maximum cargo temperature"
              value={value.maximumCargoTemperatureC}
              onChange={(next) => update("maximumCargoTemperatureC", next)}
              min={-80}
              max={100}
              step={0.5}
              unit="°C"
              disabled={disabled || !value.enforceColdChain}
            />
          </div>
        </ConstraintSection>

        <ConstraintSection
          title="Driver skills and compliance"
          description="Qualifications, vehicle equipment and operational checks"
          icon={LockKeyhole}
          defaultOpen={false}
        >
          <ToggleField
            label="Enforce driver skill matching"
            description="Match required stop skills to verified driver qualifications."
            checked={value.enforceDriverSkills}
            onChange={(next) => update("enforceDriverSkills", next)}
            disabled={disabled}
          />

          <ToggleField
            label="Enforce vehicle equipment matching"
            checked={value.enforceVehicleSkills}
            onChange={(next) => update("enforceVehicleSkills", next)}
            disabled={disabled}
          />

          <ToggleField
            label="Require compliance checks"
            description="Require eligible compliance records before assigning vehicles and drivers."
            checked={value.requiredComplianceChecks}
            onChange={(next) => update("requiredComplianceChecks", next)}
            disabled={disabled}
          />

          <ToggleField
            label="Enforce hazardous cargo rules"
            checked={value.enforceHazardousCargoRules}
            onChange={(next) => update("enforceHazardousCargoRules", next)}
            disabled={disabled}
          />
        </ConstraintSection>

        <ConstraintSection
          title="Overtime and route duration"
          description="Route duration and permitted overtime policies"
          icon={Clock3}
          defaultOpen={false}
        >
          <ToggleField
            label="Allow overtime"
            checked={value.allowOvertime}
            onChange={(next) => update("allowOvertime", next)}
            disabled={disabled}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <NumberField
              label="Maximum overtime"
              value={value.maximumOvertimeMinutes}
              onChange={(next) => update("maximumOvertimeMinutes", next)}
              max={1440}
              unit="minutes"
              disabled={disabled || !value.allowOvertime}
            />
            <NumberField
              label="Maximum route duration"
              value={value.maximumRouteDurationMinutes}
              onChange={(next) => update("maximumRouteDurationMinutes", next)}
              min={1}
              max={2880}
              unit="minutes"
              disabled={disabled}
            />
          </div>

          <p className="text-[10px] leading-4 text-slate-400">
            Overtime must comply with applicable employment contracts and
            working-time legislation.
          </p>
        </ConstraintSection>

        <ConstraintSection
          title="Restricted zones and environmental rules"
          description="Geofences, emissions zones and sensitive areas"
          icon={Leaf}
          defaultOpen={false}
        >
          <ToggleField
            label="Avoid restricted zones"
            checked={value.avoidRestrictedZones}
            onChange={(next) => update("avoidRestrictedZones", next)}
            disabled={disabled}
          />

          <ToggleField
            label="Enforce low-emission zones"
            checked={value.enforceEmissionZones}
            onChange={(next) => update("enforceEmissionZones", next)}
            disabled={disabled}
          />

          <ToggleField
            label="Avoid sensitive locations"
            description="Apply configured location restrictions and operational exclusion zones."
            checked={value.avoidSensitiveLocations}
            onChange={(next) => update("avoidSensitiveLocations", next)}
            disabled={disabled}
          />
        </ConstraintSection>

        <ConstraintSection
          title="Optimization preferences"
          description="Relative preferences for cost, emissions and service quality"
          icon={Zap}
          defaultOpen={false}
        >
          <NumberField
            label="Toll avoidance weight"
            value={value.avoidTollsWeight}
            onChange={(next) => update("avoidTollsWeight", next)}
            max={100}
            step={0.1}
            disabled={disabled}
          />
          <NumberField
            label="Emissions weight"
            value={value.emissionsWeight}
            onChange={(next) => update("emissionsWeight", next)}
            max={100}
            step={0.1}
            disabled={disabled}
          />
          <NumberField
            label="Service quality weight"
            value={value.serviceQualityWeight}
            onChange={(next) => update("serviceQualityWeight", next)}
            max={100}
            step={0.1}
            disabled={disabled}
          />
        </ConstraintSection>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <p className="text-xs font-semibold text-amber-900">
            Mandatory safety and compliance enforcement
          </p>
          <p className="mt-1 text-xs leading-5 text-amber-800">
            These settings describe the requested planning policy. The
            optimization backend must independently validate legal driving
            limits, vehicle restrictions, cargo rules, permits and mandatory
            safety requirements. A solver must not silently relax a mandatory
            constraint to produce a feasible route.
          </p>
        </div>
      </div>

      {disabled && (
        <p className="text-xs text-slate-400">
          Constraint configuration is currently locked.
        </p>
      )}
    </section>
  );
}
