\set ON_ERROR_STOP on

CREATE SCHEMA IF NOT EXISTS maintenance AUTHORIZATION driveoptima_owner;

CREATE TABLE IF NOT EXISTS maintenance.retention_configuration (
    retention_key TEXT PRIMARY KEY,
    schema_name TEXT NOT NULL,
    table_name TEXT NOT NULL,
    retention_interval INTERVAL NOT NULL,
    retention_action TEXT NOT NULL CHECK (
        retention_action IN ('delete', 'archive', 'anonymize', 'manual')
    ),
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    requires_legal_review BOOLEAN NOT NULL DEFAULT TRUE,
    description TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (retention_interval > INTERVAL '0')
);

CREATE TABLE IF NOT EXISTS maintenance.retention_execution_log (
    execution_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    retention_key TEXT NOT NULL REFERENCES maintenance.retention_configuration(retention_key),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    affected_rows BIGINT NOT NULL DEFAULT 0,
    execution_status TEXT NOT NULL DEFAULT 'running'
        CHECK (execution_status IN ('running', 'completed', 'failed', 'skipped')),
    execution_details JSONB NOT NULL DEFAULT '{}'::JSONB
);

INSERT INTO maintenance.retention_configuration (
    retention_key,
    schema_name,
    table_name,
    retention_interval,
    retention_action,
    enabled,
    requires_legal_review,
    description
)
VALUES
(
    'vehicle_telemetry',
    'telematics',
    'vehicle_telemetry',
    INTERVAL '13 months',
    'archive',
    FALSE,
    TRUE,
    'High-volume vehicle telemetry and operational sensor history.'
),
(
    'gps_location_history',
    'telematics',
    'vehicle_locations',
    INTERVAL '12 months',
    'archive',
    FALSE,
    TRUE,
    'Historical vehicle location and movement records.'
),
(
    'sensor_readings',
    'telematics',
    'sensor_readings',
    INTERVAL '13 months',
    'archive',
    FALSE,
    TRUE,
    'Raw and normalized sensor measurement history.'
),
(
    'diagnostic_events',
    'maintenance',
    'diagnostic_events',
    INTERVAL '36 months',
    'archive',
    FALSE,
    TRUE,
    'Vehicle fault codes and diagnostic event history.'
),
(
    'operational_events',
    'audit',
    'operational_events',
    INTERVAL '24 months',
    'archive',
    FALSE,
    TRUE,
    'Operational event records and event processing history.'
),
(
    'security_audit',
    'audit',
    'security_events',
    INTERVAL '84 months',
    'manual',
    FALSE,
    TRUE,
    'Security events requiring jurisdiction-specific retention.'
),
(
    'ai_execution_history',
    'ai',
    'execution_records',
    INTERVAL '12 months',
    'archive',
    FALSE,
    TRUE,
    'AI assistant executions, tool invocations and provenance metadata.'
),
(
    'integration_deliveries',
    'integrations',
    'webhook_deliveries',
    INTERVAL '90 days',
    'delete',
    FALSE,
    TRUE,
    'Webhook delivery attempts and transient integration records.'
),
(
    'financial_transactions',
    'finance',
    'transactions',
    INTERVAL '84 months',
    'manual',
    FALSE,
    TRUE,
    'Financial records subject to statutory and contractual retention.'
)
ON CONFLICT (retention_key) DO UPDATE SET
    schema_name = EXCLUDED.schema_name,
    table_name = EXCLUDED.table_name,
    retention_interval = EXCLUDED.retention_interval,
    retention_action = EXCLUDED.retention_action,
    requires_legal_review = EXCLUDED.requires_legal_review,
    description = EXCLUDED.description,
    updated_at = NOW();

CREATE TABLE IF NOT EXISTS maintenance.retention_legal_holds (
    hold_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID,
    schema_name TEXT NOT NULL,
    table_name TEXT NOT NULL,
    record_reference TEXT,
    reason TEXT NOT NULL,
    jurisdiction_code TEXT,
    issued_by TEXT NOT NULL,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    released_at TIMESTAMPTZ,
    released_by TEXT,
    release_reason TEXT,
    CHECK (
        (released_at IS NULL AND released_by IS NULL)
        OR
        (released_at IS NOT NULL AND released_by IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_retention_holds_active
ON maintenance.retention_legal_holds (
    schema_name,
    table_name,
    tenant_id
)
WHERE released_at IS NULL;

CREATE TABLE IF NOT EXISTS maintenance.retention_policy_runs (
    run_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at TIMESTAMPTZ,
    initiated_by TEXT NOT NULL,
    run_status TEXT NOT NULL DEFAULT 'running'
        CHECK (run_status IN ('running', 'completed', 'failed')),
    policy_count INTEGER NOT NULL DEFAULT 0,
    records_affected BIGINT NOT NULL DEFAULT 0,
    failure_details JSONB NOT NULL DEFAULT '[]'::JSONB
);

CREATE OR REPLACE FUNCTION maintenance.record_retention_execution(
    p_retention_key TEXT,
    p_affected_rows BIGINT,
    p_status TEXT,
    p_details JSONB DEFAULT '{}'::JSONB
)
RETURNS UUID
LANGUAGE PLPGSQL
SECURITY INVOKER
SET search_path = pg_catalog, maintenance
AS $$
DECLARE
    v_execution_id UUID;
BEGIN
    IF p_status NOT IN ('completed', 'failed', 'skipped') THEN
        RAISE EXCEPTION 'Invalid retention execution status: %', p_status;
    END IF;

    INSERT INTO maintenance.retention_execution_log (
        retention_key,
        completed_at,
        affected_rows,
        execution_status,
        execution_details
    )
    VALUES (
        p_retention_key,
        NOW(),
        GREATEST(p_affected_rows, 0),
        p_status,
        COALESCE(p_details, '{}'::JSONB)
    )
    RETURNING execution_id INTO v_execution_id;

    RETURN v_execution_id;
END;
$$;

REVOKE ALL ON SCHEMA maintenance FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA maintenance FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA maintenance FROM PUBLIC;
REVOKE ALL ON FUNCTION maintenance.record_retention_execution(TEXT, BIGINT, TEXT, JSONB) FROM PUBLIC;

GRANT USAGE ON SCHEMA maintenance TO driveoptima_worker;
GRANT SELECT ON maintenance.retention_configuration TO driveoptima_worker;
GRANT SELECT, INSERT ON maintenance.retention_execution_log TO driveoptima_worker;
GRANT SELECT, INSERT, UPDATE ON maintenance.retention_policy_runs TO driveoptima_worker;
GRANT SELECT ON maintenance.retention_legal_holds TO driveoptima_worker;
GRANT EXECUTE ON FUNCTION maintenance.record_retention_execution(TEXT, BIGINT, TEXT, JSONB) TO driveoptima_worker;

COMMENT ON TABLE maintenance.retention_configuration IS
'Centralized, explicitly disabled-by-default retention configuration.';

COMMENT ON TABLE maintenance.retention_legal_holds IS
'Legal and regulatory holds that prohibit automated destruction of protected records.';

COMMENT ON TABLE maintenance.retention_execution_log IS
'Auditable history of retention operations and their outcomes.';

COMMENT ON TABLE maintenance.retention_policy_runs IS
'Execution-level audit records for scheduled retention processing.';

DO $$
BEGIN
    RAISE NOTICE 'DriveOptima retention framework initialized.';
    RAISE NOTICE 'All retention policies are disabled by default.';
    RAISE NOTICE 'No records have been archived, anonymized or deleted.';
END;
$$;
