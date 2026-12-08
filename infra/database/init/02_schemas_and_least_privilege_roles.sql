\set ON_ERROR_STOP on

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'driveoptima_owner'
    ) THEN
        CREATE ROLE driveoptima_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'driveoptima_migrator'
    ) THEN
        CREATE ROLE driveoptima_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'driveoptima_app'
    ) THEN
        CREATE ROLE driveoptima_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'driveoptima_worker'
    ) THEN
        CREATE ROLE driveoptima_worker LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'driveoptima_ingest'
    ) THEN
        CREATE ROLE driveoptima_ingest LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'driveoptima_analytics'
    ) THEN
        CREATE ROLE driveoptima_analytics LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_roles WHERE rolname = 'driveoptima_readonly'
    ) THEN
        CREATE ROLE driveoptima_readonly LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
    END IF;
END
$$;

ALTER ROLE driveoptima_owner NOLOGIN;
ALTER ROLE driveoptima_migrator NOINHERIT;
ALTER ROLE driveoptima_app NOINHERIT;
ALTER ROLE driveoptima_worker NOINHERIT;
ALTER ROLE driveoptima_ingest NOINHERIT;
ALTER ROLE driveoptima_analytics NOINHERIT;
ALTER ROLE driveoptima_readonly NOINHERIT;

GRANT driveoptima_owner TO driveoptima_migrator;

REVOKE ALL ON DATABASE driveoptima FROM PUBLIC;
GRANT CONNECT ON DATABASE driveoptima TO
    driveoptima_migrator,
    driveoptima_app,
    driveoptima_worker,
    driveoptima_ingest,
    driveoptima_analytics,
    driveoptima_readonly;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;

CREATE SCHEMA IF NOT EXISTS identity AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS tenancy AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS fleet AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS drivers AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS logistics AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS routing AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS telematics AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS maintenance AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS safety AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS finance AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS analytics AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS ai AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS integrations AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS audit AUTHORIZATION driveoptima_owner;
CREATE SCHEMA IF NOT EXISTS reference_data AUTHORIZATION driveoptima_owner;

GRANT USAGE ON SCHEMA
    identity,
    tenancy,
    fleet,
    drivers,
    logistics,
    routing,
    telematics,
    maintenance,
    safety,
    finance,
    analytics,
    ai,
    integrations,
    audit,
    reference_data
TO driveoptima_app, driveoptima_worker;

GRANT USAGE ON SCHEMA
    telematics,
    fleet,
    reference_data
TO driveoptima_ingest;

GRANT USAGE ON SCHEMA
    analytics,
    fleet,
    logistics,
    routing,
    telematics,
    maintenance,
    safety,
    finance,
    reference_data
TO driveoptima_analytics, driveoptima_readonly;

GRANT CREATE ON SCHEMA
    identity,
    tenancy,
    fleet,
    drivers,
    logistics,
    routing,
    telematics,
    maintenance,
    safety,
    finance,
    analytics,
    ai,
    integrations,
    audit,
    reference_data
TO driveoptima_owner;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA
    identity,
    tenancy,
    fleet,
    drivers,
    logistics,
    routing,
    telematics,
    maintenance,
    safety,
    finance,
    analytics,
    ai,
    integrations,
    audit,
    reference_data
TO driveoptima_app, driveoptima_worker;

GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA
    telematics,
    fleet
TO driveoptima_ingest;

GRANT SELECT ON ALL TABLES IN SCHEMA
    analytics,
    fleet,
    logistics,
    routing,
    telematics,
    maintenance,
    safety,
    finance,
    reference_data
TO driveoptima_analytics, driveoptima_readonly;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA
    identity,
    tenancy,
    fleet,
    drivers,
    logistics,
    routing,
    telematics,
    maintenance,
    safety,
    finance,
    analytics,
    ai,
    integrations,
    audit,
    reference_data
TO driveoptima_app, driveoptima_worker;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA
    telematics,
    fleet
TO driveoptima_ingest;

ALTER DEFAULT PRIVILEGES FOR ROLE driveoptima_owner IN SCHEMA
    identity, tenancy, fleet, drivers, logistics, routing, telematics,
    maintenance, safety, finance, analytics, ai, integrations, audit,
    reference_data
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO driveoptima_app, driveoptima_worker;

ALTER DEFAULT PRIVILEGES FOR ROLE driveoptima_owner IN SCHEMA
    identity, tenancy, fleet, drivers, logistics, routing, telematics,
    maintenance, safety, finance, analytics, ai, integrations, audit,
    reference_data
GRANT USAGE, SELECT ON SEQUENCES TO driveoptima_app, driveoptima_worker;

ALTER DEFAULT PRIVILEGES FOR ROLE driveoptima_owner IN SCHEMA telematics, fleet
GRANT SELECT, INSERT, UPDATE ON TABLES TO driveoptima_ingest;

ALTER DEFAULT PRIVILEGES FOR ROLE driveoptima_owner IN SCHEMA telematics, fleet
GRANT USAGE, SELECT ON SEQUENCES TO driveoptima_ingest;

ALTER DEFAULT PRIVILEGES FOR ROLE driveoptima_owner IN SCHEMA
    analytics, fleet, logistics, routing, telematics, maintenance,
    safety, finance, reference_data
GRANT SELECT ON TABLES TO driveoptima_analytics, driveoptima_readonly;

ALTER ROLE driveoptima_app SET search_path = tenancy, identity, fleet, drivers, logistics, routing, telematics, maintenance, safety, finance, public;
ALTER ROLE driveoptima_worker SET search_path = tenancy, identity, fleet, drivers, logistics, routing, telematics, maintenance, safety, finance, analytics, ai, integrations, public;
ALTER ROLE driveoptima_ingest SET search_path = telematics, fleet, reference_data, public;
ALTER ROLE driveoptima_analytics SET search_path = analytics, fleet, logistics, routing, telematics, maintenance, safety, finance, reference_data, public;
ALTER ROLE driveoptima_readonly SET default_transaction_read_only = on;
ALTER ROLE driveoptima_readonly SET search_path = analytics, fleet, logistics, routing, telematics, maintenance, safety, finance, reference_data, public;

COMMENT ON ROLE driveoptima_owner IS 'Non-login owner of DriveOptima database objects.';
COMMENT ON ROLE driveoptima_migrator IS 'Controlled schema migration identity; credentials managed outside SQL.';
COMMENT ON ROLE driveoptima_app IS 'Runtime identity for authenticated application operations.';
COMMENT ON ROLE driveoptima_worker IS 'Runtime identity for asynchronous background processing.';
COMMENT ON ROLE driveoptima_ingest IS 'Restricted identity for trusted telematics ingestion.';
COMMENT ON ROLE driveoptima_analytics IS 'Read-oriented identity for analytics workloads.';
COMMENT ON ROLE driveoptima_readonly IS 'Read-only identity for controlled reporting access.';

DO $$
BEGIN
    RAISE NOTICE 'DriveOptima schemas and database roles initialized.';
    RAISE NOTICE 'No login passwords have been created or embedded.';
    RAISE NOTICE 'Configure credentials through the approved secret-management system.';
END
$$;
