\set ON_ERROR_STOP on

DO $$
BEGIN
    IF current_setting('server_version_num')::integer < 160000
       OR current_setting('server_version_num')::integer >= 170000 THEN
        RAISE EXCEPTION
            'DriveOptima requires PostgreSQL 16.x; detected version %',
            current_setting('server_version');
    END IF;
END
$$;

CREATE EXTENSION IF NOT EXISTS timescaledb;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

DO $$
DECLARE
    required_extension TEXT;
    missing_extensions TEXT[] := ARRAY[]::TEXT[];
BEGIN
    FOREACH required_extension IN ARRAY ARRAY[
        'timescaledb',
        'postgis',
        'postgis_topology',
        'pgcrypto',
        'citext',
        'btree_gist',
        'pg_trgm',
        'unaccent'
    ]
    LOOP
        IF NOT EXISTS (
            SELECT 1
            FROM pg_extension
            WHERE extname = required_extension
        ) THEN
            missing_extensions := array_append(
                missing_extensions,
                required_extension
            );
        END IF;
    END LOOP;

    IF cardinality(missing_extensions) > 0 THEN
        RAISE EXCEPTION
            'DriveOptima database initialization failed. Missing extensions: %',
            array_to_string(missing_extensions, ', ');
    END IF;
END
$$;

DO $$
DECLARE
    postgis_version TEXT;
    timescale_version TEXT;
BEGIN
    SELECT extversion
    INTO postgis_version
    FROM pg_extension
    WHERE extname = 'postgis';

    SELECT extversion
    INTO timescale_version
    FROM pg_extension
    WHERE extname = 'timescaledb';

    RAISE NOTICE 'DriveOptima database extensions initialized';
    RAISE NOTICE 'PostgreSQL version: %', current_setting('server_version');
    RAISE NOTICE 'PostGIS version: %', postgis_version;
    RAISE NOTICE 'TimescaleDB version: %', timescale_version;
END
$$;
