/**
 * DriveOptima Global — Shared Types
 *
 * Central export surface for cross-application and cross-service
 * TypeScript contracts.
 *
 * Domain namespaces provide collision-safe access to every module.
 * Named exports provide convenient access to commonly used contracts.
 */

export * from "./common";

export * from "./alerts";
export * from "./analytics";
export * from "./assistant";
export * from "./auth";
export * from "./biometrics";
export * from "./fleet";
export * from "./notifications";
export * from "./routes-vrp";
export * from "./sensors";
export * from "./settings";
export * from "./telematics";

/**
 * Collision-safe domain namespaces.
 *
 * Example:
 * import { Fleet, Telematics } from "@driveoptima/shared-types";
 *
 * type Vehicle = Fleet.Vehicle;
 * type Position = Telematics.VehiclePosition;
 */

export * as Common from "./common";
export * as Alerts from "./alerts";
export * as Analytics from "./analytics";
export * as Assistant from "./assistant";
export * as Auth from "./auth";
export * as Biometrics from "./biometrics";
export * as Fleet from "./fleet";
export * as Notifications from "./notifications";
export * as RoutesVRP from "./routes-vrp";
export * as Sensors from "./sensors";
export * as Settings from "./settings";
export * as Telematics from "./telematics";

/**
 * Package metadata.
 */
export const SHARED_TYPES_PACKAGE = "@driveoptima/shared-types" as const;

export const SHARED_TYPES_VERSION = "1.0.0" as const;
