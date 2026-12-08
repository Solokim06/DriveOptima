#!/usr/bin/env python3
"""Create isolated, clearly labelled DriveOptima development records."""

from __future__ import annotations

import argparse
import os
import sys
import uuid
from dataclasses import dataclass

import psycopg
from psycopg.types.json import Jsonb


@dataclass(frozen=True)
class Tenant:
    code: str
    name: str
    country_code: str
    currency_code: str
    timezone: str


TENANTS = (
    Tenant(
        "DEV-NORTH",
        "Northstar Logistics Development",
        "US",
        "USD",
        "America/New_York",
    ),
    Tenant(
        "DEV-EUROPE",
        "Continental Mobility Development",
        "DE",
        "EUR",
        "Europe/Berlin",
    ),
    Tenant(
        "DEV-AFRICA",
        "Global Mobility Africa Development",
        "KE",
        "KES",
        "Africa/Nairobi",
    ),
)

VEHICLES = (
    ("DEV-TRUCK-001", "heavy_truck", "diesel", "available"),
    ("DEV-VAN-001", "delivery_van", "electric", "available"),
    ("DEV-BUS-001", "passenger_bus", "diesel", "maintenance"),
    ("DEV-TRUCK-002", "heavy_truck", "hybrid", "assigned"),
)

DRIVERS = (
    ("DEV-DRIVER-001", "Alex Morgan", "en-US"),
    ("DEV-DRIVER-002", "Taylor Chen", "en-GB"),
    ("DEV-DRIVER-003", "Jordan Silva", "en"),
)

CREATE_TENANTS = """
CREATE TABLE IF NOT EXISTS tenancy.tenants (
    tenant_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    country_code CHAR(2) NOT NULL,
    currency_code CHAR(3) NOT NULL,
    timezone TEXT NOT NULL,
    environment TEXT NOT NULL DEFAULT 'development',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
"""

CREATE_VEHICLES = """
CREATE TABLE IF NOT EXISTS fleet.vehicles (
    vehicle_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenancy.tenants(tenant_id),
    vehicle_code TEXT NOT NULL,
    vehicle_type TEXT NOT NULL,
    powertrain TEXT NOT NULL,
    operational_status TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, vehicle_code)
);
"""

CREATE_DRIVERS = """
CREATE TABLE IF NOT EXISTS drivers.drivers (
    driver_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenancy.tenants(tenant_id),
    driver_code TEXT NOT NULL,
    display_name TEXT NOT NULL,
    preferred_language TEXT NOT NULL,
    record_environment TEXT NOT NULL DEFAULT 'development',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, driver_code)
);
"""

CREATE_DEVICES = """
CREATE TABLE IF NOT EXISTS telematics.devices (
    device_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenancy.tenants(tenant_id),
    device_code TEXT NOT NULL,
    device_type TEXT NOT NULL,
    device_status TEXT NOT NULL DEFAULT 'uncommissioned',
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, device_code)
);
"""

CREATE_SHIPMENTS = """
CREATE TABLE IF NOT EXISTS logistics.shipments (
    shipment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenancy.tenants(tenant_id),
    shipment_reference TEXT NOT NULL,
    shipment_status TEXT NOT NULL,
    origin_country CHAR(2) NOT NULL,
    destination_country CHAR(2) NOT NULL,
    currency_code CHAR(3) NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, shipment_reference)
);
"""


def ensure_schema(cursor: psycopg.Cursor) -> None:
    cursor.execute("SELECT current_user")
    current_user = cursor.fetchone()[0]

    if current_user not in {"driveoptima_migrator", "driveoptima_owner"}:
        raise PermissionError(
            "Development seeding requires a designated migration/owner identity. "
            "Do not run schema creation using the application runtime role."
        )

    cursor.execute(CREATE_TENANTS)
    cursor.execute(CREATE_VEHICLES)
    cursor.execute(CREATE_DRIVERS)
    cursor.execute(CREATE_DEVICES)
    cursor.execute(CREATE_SHIPMENTS)


def set_tenant_context(cursor: psycopg.Cursor, tenant_id: uuid.UUID) -> None:
    cursor.execute(
        "SELECT set_config('app.current_tenant_id', %s, true)",
        (str(tenant_id),),
    )


def seed_tenant(cursor: psycopg.Cursor, tenant: Tenant) -> uuid.UUID:
    cursor.execute(
        """
        INSERT INTO tenancy.tenants (
            tenant_code, name, country_code, currency_code, timezone, environment
        )
        VALUES (%s, %s, %s, %s, %s, 'development')
        ON CONFLICT (tenant_code) DO UPDATE SET
            name = EXCLUDED.name,
            country_code = EXCLUDED.country_code,
            currency_code = EXCLUDED.currency_code,
            timezone = EXCLUDED.timezone
        RETURNING tenant_id
        """,
        (
            tenant.code,
            tenant.name,
            tenant.country_code,
            tenant.currency_code,
            tenant.timezone,
        ),
    )
    return cursor.fetchone()[0]


def seed_tenant_records(
    cursor: psycopg.Cursor,
    tenant_id: uuid.UUID,
    tenant: Tenant,
) -> int:
    set_tenant_context(cursor, tenant_id)
    count = 0

    for code, vehicle_type, powertrain, status in VEHICLES:
        cursor.execute(
            """
            INSERT INTO fleet.vehicles (
                tenant_id, vehicle_code, vehicle_type, powertrain,
                operational_status, metadata
            )
            VALUES (%s, %s, %s, %s, %s, %s)
            ON CONFLICT (tenant_id, vehicle_code) DO NOTHING
            """,
            (
                tenant_id,
                code,
                vehicle_type,
                powertrain,
                status,
                Jsonb({"environment": "development", "verified_live": False}),
            ),
        )
        count += cursor.rowcount

    for code, name, language in DRIVERS:
        cursor.execute(
            """
            INSERT INTO drivers.drivers (
                tenant_id, driver_code, display_name,
                preferred_language, record_environment
            )
            VALUES (%s, %s, %s, %s, 'development')
            ON CONFLICT (tenant_id, driver_code) DO NOTHING
            """,
            (tenant_id, code, name, language),
        )
        count += cursor.rowcount

    cursor.execute(
        """
        INSERT INTO telematics.devices (
            tenant_id, device_code, device_type, device_status, metadata
        )
        VALUES (%s, %s, 'vehicle_gateway', 'uncommissioned', %s)
        ON CONFLICT (tenant_id, device_code) DO NOTHING
        """,
        (
            tenant_id,
            f"{tenant.code}-GATEWAY-001",
            Jsonb({
                "environment": "development",
                "telemetry_enabled": False,
                "commissioning_required": True,
            }),
        ),
    )
    count += cursor.rowcount

    cursor.execute(
        """
        INSERT INTO logistics.shipments (
            tenant_id, shipment_reference, shipment_status,
            origin_country, destination_country, currency_code, metadata
        )
        VALUES (%s, %s, 'draft', %s, %s, %s, %s)
        ON CONFLICT (tenant_id, shipment_reference) DO NOTHING
        """,
        (
            tenant_id,
            f"{tenant.code}-SHIPMENT-001",
            tenant.country_code,
            tenant.country_code,
            tenant.currency_code,
            Jsonb({
                "environment": "development",
                "operationally_verified": False,
                "dispatch_authorized": False,
            }),
        ),
    )
    count += cursor.rowcount

    return count


def seed_database(database_url: str, dry_run: bool) -> int:
    total = 0

    with psycopg.connect(database_url) as connection:
        with connection.cursor() as cursor:
            ensure_schema(cursor)

            for tenant in TENANTS:
                tenant_id = seed_tenant(cursor, tenant)
                if not dry_run:
                    total += seed_tenant_records(cursor, tenant_id, tenant)

        if dry_run:
            connection.rollback()

    return total


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Seed isolated DriveOptima development tenants and records."
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate database access and schema setup without committing changes.",
    )
    args = parser.parse_args()

    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        print("ERROR: DATABASE_URL is not configured.", file=sys.stderr)
        return 1

    try:
        count = seed_database(database_url, args.dry_run)
        if args.dry_run:
            print(f"Validated {len(TENANTS)} development tenants.")
        else:
            print(f"Created {count} development records across {len(TENANTS)} tenants.")
        return 0
    except (psycopg.Error, ValueError, PermissionError) as exc:
        print(f"ERROR: Development seeding failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
