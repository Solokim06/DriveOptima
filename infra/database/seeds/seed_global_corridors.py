#!/usr/bin/env python3
"""Seed globally scoped transport corridor reference data."""

from __future__ import annotations

import argparse
import os
import sys
from dataclasses import dataclass

import psycopg
from psycopg.types.json import Jsonb


@dataclass(frozen=True)
class Corridor:
    code: str
    name: str
    region: str
    countries: list[str]
    modes: list[str]
    description: str
    source_status: str = "reference"
    source_name: str = "DriveOptima curated reference dataset"


CORRIDORS = (
    Corridor(
        "TEN-T-RHINE-ALPINE",
        "Rhine-Alpine Corridor",
        "Europe",
        ["NL", "BE", "DE", "CH", "IT"],
        ["road", "rail", "inland_waterway"],
        "Major European north-south freight corridor connecting North Sea ports with northern Italy.",
    ),
    Corridor(
        "TEN-T-NORTH-SEA-BALTIC",
        "North Sea-Baltic Corridor",
        "Europe",
        ["BE", "NL", "DE", "PL", "LT", "LV", "EE", "FI"],
        ["road", "rail", "maritime"],
        "Multimodal transport corridor connecting North Sea and Baltic Sea regions.",
    ),
    Corridor(
        "PAN-AMERICAN",
        "Pan-American Highway Network",
        "Americas",
        ["US", "MX", "GT", "HN", "SV", "NI", "CR", "PA", "CO", "EC", "PE", "CL", "AR"],
        ["road"],
        "Continental road network linking North, Central and South America; individual sections and the Darién Gap require separate route treatment.",
    ),
    Corridor(
        "TRANS-SIBERIAN",
        "Trans-Siberian Railway",
        "Asia",
        ["RU"],
        ["rail"],
        "Major east-west railway network crossing Russia between European Russia and the Pacific region.",
    ),
    Corridor(
        "ASIAN-HIGHWAY-AH1",
        "Asian Highway 1",
        "Asia",
        ["JP", "KR", "CN", "VN", "KH", "TH", "MM", "BD", "IN", "PK", "AF", "IR", "TR"],
        ["road"],
        "International road route designated under the Asian Highway Network; national sections require detailed verification.",
    ),
    Corridor(
        "TAH-CAIRO-CAPE-TOWN",
        "Trans-African Highway 4",
        "Africa",
        ["EG", "SD", "ET", "KE", "TZ", "ZM", "ZW", "ZA"],
        ["road"],
        "Cairo-Cape Town transcontinental highway corridor; border conditions and route continuity vary by section.",
    ),
    Corridor(
        "TAH-DAKAR-NDJAMENA",
        "Trans-African Highway 5",
        "Africa",
        ["SN", "ML", "BF", "NE", "TD"],
        ["road"],
        "Dakar-Ndjamena trans-Sahelian highway corridor.",
    ),
    Corridor(
        "US-I95",
        "Interstate 95 Corridor",
        "North America",
        ["US"],
        ["road"],
        "Major north-south interstate highway corridor along the eastern United States.",
    ),
    Corridor(
        "MERCOSUR-ATLANTIC",
        "Southern Cone Atlantic Freight Network",
        "South America",
        ["BR", "AR", "UY", "PY"],
        ["road", "rail", "maritime"],
        "Regional freight network connecting major Southern Cone markets and Atlantic logistics gateways.",
    ),
    Corridor(
        "GULF-GCC-ROAD",
        "GCC Regional Road Network",
        "Middle East",
        ["SA", "AE", "QA", "KW", "BH", "OM"],
        ["road"],
        "Regional road network connecting Gulf Cooperation Council member states.",
    ),
)


CREATE_TABLE = """
CREATE TABLE IF NOT EXISTS reference_data.transport_corridors (
    corridor_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    corridor_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    region TEXT NOT NULL,
    country_codes TEXT[] NOT NULL DEFAULT '{}',
    transport_modes TEXT[] NOT NULL DEFAULT '{}',
    description TEXT NOT NULL,
    source_status TEXT NOT NULL DEFAULT 'reference',
    source_name TEXT NOT NULL,
    geometry GEOMETRY(MULTILINESTRING, 4326),
    metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT corridor_country_codes_iso
        CHECK (array_position(country_codes, NULL) IS NULL),
    CONSTRAINT corridor_source_status
        CHECK (source_status IN ('reference', 'verified', 'deprecated'))
);
"""

UPSERT = """
INSERT INTO reference_data.transport_corridors (
    corridor_code,
    name,
    region,
    country_codes,
    transport_modes,
    description,
    source_status,
    source_name,
    metadata
)
VALUES (
    %(code)s,
    %(name)s,
    %(region)s,
    %(countries)s,
    %(modes)s,
    %(description)s,
    %(source_status)s,
    %(source_name)s,
    %(metadata)s
)
ON CONFLICT (corridor_code) DO UPDATE SET
    name = EXCLUDED.name,
    region = EXCLUDED.region,
    country_codes = EXCLUDED.country_codes,
    transport_modes = EXCLUDED.transport_modes,
    description = EXCLUDED.description,
    source_name = EXCLUDED.source_name,
    metadata = EXCLUDED.metadata,
    updated_at = NOW()
WHERE reference_data.transport_corridors.source_status <> 'verified';
"""


def validate_corridors() -> None:
    for corridor in CORRIDORS:
        if not corridor.code or not corridor.name:
            raise ValueError("Every corridor requires a code and name.")

        for country in corridor.countries:
            if len(country) != 2 or not country.isalpha() or not country.isupper():
                raise ValueError(
                    f"Invalid ISO alpha-2 country code {country!r} "
                    f"in {corridor.code}."
                )


def seed_database(database_url: str, dry_run: bool = False) -> int:
    validate_corridors()

    with psycopg.connect(database_url) as connection:
        with connection.cursor() as cursor:
            cursor.execute("SELECT to_regclass('reference_data.transport_corridors')")

            if cursor.fetchone()[0] is None:
                cursor.execute(CREATE_TABLE)

            if dry_run:
                print(f"Validated {len(CORRIDORS)} global corridor records.")
                connection.rollback()
                return len(CORRIDORS)

            for corridor in CORRIDORS:
                cursor.execute(
                    UPSERT,
                    {
                        "code": corridor.code,
                        "name": corridor.name,
                        "region": corridor.region,
                        "countries": corridor.countries,
                        "modes": corridor.modes,
                        "description": corridor.description,
                        "source_status": corridor.source_status,
                        "source_name": corridor.source_name,
                        "metadata": Jsonb({
                            "dataset": "driveoptima-global-corridors",
                            "geometry_available": False,
                            "geometry_note": (
                                "Detailed route geometry must be sourced, "
                                "validated and licensed separately."
                            ),
                        }),
                    },
                )

    return len(CORRIDORS)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Seed DriveOptima's global transport corridor reference data."
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate the dataset without committing database changes.",
    )
    args = parser.parse_args()

    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        print("ERROR: DATABASE_URL is not configured.", file=sys.stderr)
        return 1

    try:
        count = seed_database(database_url, dry_run=args.dry_run)
        action = "Validated" if args.dry_run else "Processed"
        print(f"{action} {count} global transport corridors.")
        return 0
    except (psycopg.Error, ValueError) as exc:
        print(f"ERROR: Global corridor seeding failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
