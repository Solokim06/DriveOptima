\set ON_ERROR_STOP on

CREATE SCHEMA IF NOT EXISTS security AUTHORIZATION driveoptima_owner;

GRANT USAGE ON SCHEMA security TO
    driveoptima_app,
    driveoptima_worker,
    driveoptima_ingest,
    driveoptima_analytics,
    driveoptima_readonly;

CREATE OR REPLACE FUNCTION security.current_tenant_id()
RETURNS UUID
LANGUAGE SQL
STABLE
PARALLEL SAFE
AS $$
    SELECT NULLIF(current_setting('app.current_tenant_id', true), '')::UUID
$$;

CREATE OR REPLACE FUNCTION security.require_tenant_id()
RETURNS UUID
LANGUAGE PLPGSQL
STABLE
AS $$
DECLARE
    tenant_id UUID;
BEGIN
    tenant_id := security.current_tenant_id();

    IF tenant_id IS NULL THEN
        RAISE EXCEPTION 'Tenant context is required'
            USING ERRCODE = '42501';
    END IF;

    RETURN tenant_id;
END;
$$;

CREATE OR REPLACE FUNCTION security.tenant_matches(record_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
PARALLEL SAFE
AS $$
    SELECT
        record_tenant_id IS NOT NULL
        AND record_tenant_id = security.current_tenant_id()
$$;

CREATE OR REPLACE FUNCTION security.enable_tenant_rls(
    target_schema TEXT,
    target_table TEXT
)
RETURNS VOID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = pg_catalog, security
AS $$
DECLARE
    qualified_table TEXT;
BEGIN
    IF target_schema NOT IN (
        'identity',
        'tenancy',
        'fleet',
        'drivers',
        'logistics',
        'routing',
        'telematics',
        'maintenance',
        'safety',
        'finance',
        'analytics',
        'ai',
        'integrations',
        'audit'
    ) THEN
        RAISE EXCEPTION 'Unsupported tenant schema: %', target_schema;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = target_schema
          AND table_name = target_table
          AND column_name = 'tenant_id'
          AND data_type = 'uuid'
    ) THEN
        RAISE EXCEPTION
            'Table %.% must contain a UUID tenant_id column',
            target_schema,
            target_table;
    END IF;

    qualified_table := format('%I.%I', target_schema, target_table);

    EXECUTE format(
        'ALTER TABLE %s ENABLE ROW LEVEL SECURITY',
        qualified_table
    );

    EXECUTE format(
        'ALTER TABLE %s FORCE ROW LEVEL SECURITY',
        qualified_table
    );

    EXECUTE format(
        'DROP POLICY IF EXISTS tenant_isolation ON %s',
        qualified_table
    );

    EXECUTE format(
        'CREATE POLICY tenant_isolation ON %s
         FOR ALL
         TO driveoptima_app, driveoptima_worker
         USING (tenant_id = security.current_tenant_id())
         WITH CHECK (tenant_id = security.current_tenant_id())',
        qualified_table
    );

    EXECUTE format(
        'DROP POLICY IF EXISTS tenant_ingestion ON %s',
        qualified_table
    );

    IF target_schema IN ('fleet', 'telematics') THEN
        EXECUTE format(
            'CREATE POLICY tenant_ingestion ON %s
             FOR ALL
             TO driveoptima_ingest
             USING (tenant_id = security.current_tenant_id())
             WITH CHECK (tenant_id = security.current_tenant_id())',
            qualified_table
        );
    END IF;

    EXECUTE format(
        'DROP POLICY IF EXISTS tenant_analytics_read ON %s',
        qualified_table
    );

    IF target_schema IN (
        'fleet',
        'logistics',
        'routing',
        'telematics',
        'maintenance',
        'safety',
        'finance',
        'analytics'
    ) THEN
        EXECUTE format(
            'CREATE POLICY tenant_analytics_read ON %s
             FOR SELECT
             TO driveoptima_analytics, driveoptima_readonly
             USING (tenant_id = security.current_tenant_id())',
            qualified_table
        );
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION security.enable_tenant_rls(TEXT, TEXT)
FROM PUBLIC;

GRANT EXECUTE ON FUNCTION security.current_tenant_id()
TO driveoptima_app, driveoptima_worker,
   driveoptima_ingest, driveoptima_analytics,
   driveoptima_readonly;

GRANT EXECUTE ON FUNCTION security.require_tenant_id()
TO driveoptima_app, driveoptima_worker,
   driveoptima_ingest, driveoptima_analytics;

GRANT EXECUTE ON FUNCTION security.tenant_matches(UUID)
TO driveoptima_app, driveoptima_worker,
   driveoptima_ingest, driveoptima_analytics,
   driveoptima_readonly;

DO $$
DECLARE
    table_record RECORD;
    tenant_table_count INTEGER := 0;
BEGIN
    FOR table_record IN
        SELECT
            columns.table_schema,
            columns.table_name
        FROM information_schema.columns AS columns
        JOIN information_schema.tables AS tables
          ON tables.table_schema = columns.table_schema
         AND tables.table_name = columns.table_name
        WHERE columns.column_name = 'tenant_id'
          AND columns.data_type = 'uuid'
          AND tables.table_type = 'BASE TABLE'
          AND columns.table_schema IN (
              'identity',
              'tenancy',
              'fleet',
              'drivers',
              'logistics',
              'routing',
              'telematics',
              'maintenance',
              'safety',
              'finance',
              'analytics',
              'ai',
              'integrations',
              'audit'
          )
    LOOP
        PERFORM security.enable_tenant_rls(
            table_record.table_schema,
            table_record.table_name
        );

        tenant_table_count := tenant_table_count + 1;
    END LOOP;

    RAISE NOTICE
        'Tenant RLS enabled on % existing tenant-scoped tables.',
        tenant_table_count;
END;
$$;

ALTER DEFAULT PRIVILEGES FOR ROLE driveoptima_owner
IN SCHEMA fleet, drivers, logistics, routing, telematics,
    maintenance, safety, finance, analytics, ai, integrations, audit
REVOKE ALL ON TABLES FROM PUBLIC;

COMMENT ON SCHEMA security IS
'Internal database security functions for tenant isolation and access control.';

COMMENT ON FUNCTION security.current_tenant_id() IS
'Returns the transaction-scoped tenant UUID; returns NULL when context is absent.';

COMMENT ON FUNCTION security.require_tenant_id() IS
'Requires a valid tenant UUID and fails closed when tenant context is missing.';

COMMENT ON FUNCTION security.enable_tenant_rls(TEXT, TEXT) IS
'Enables and forces tenant isolation on a tenant-scoped table.';

DO $$
BEGIN
    RAISE NOTICE 'DriveOptima tenant security policies initialized.';
    RAISE NOTICE 'Tenant context must be established within each database transaction.';
    RAISE NOTICE 'Tables created after this initialization must be registered for RLS.';
END
$$;
