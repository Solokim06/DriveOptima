# DriveOptima Local Development Setup

## 1. Purpose

This guide defines the standard local development environment for DriveOptima Global.

The development environment supports:

- React and TypeScript frontend development.
- Python and FastAPI backend development.
- PostgreSQL relational storage.
- PostGIS geospatial operations.
- TimescaleDB time-series workloads.
- Redis caching and coordination.
- Asynchronous task processing.
- Event-driven integrations.
- Route optimization.
- AI and machine-learning development.
- Automated testing and quality assurance.

Local development must remain isolated from production systems and customer data.

## 2. Development Architecture

The recommended local environment consists of:

| Component | Technology | Responsibility |
|---|---|---|
| Web application | React, TypeScript, Vite | Operations interface |
| Admin application | React, TypeScript | Platform administration |
| API | FastAPI | Application services |
| Database | PostgreSQL | Transactional data |
| Geospatial | PostGIS | Spatial queries |
| Time-series | TimescaleDB | Telemetry history |
| Cache | Redis | Caching and coordination |
| Task workers | Celery | Background processing |
| Optimization | OR-Tools | Vehicle routing |
| Event transport | MQTT or broker adapter | Device and domain events |
| Testing | pytest, Vitest | Automated verification |

The actual applications and services should be started only after their corresponding project directories and configuration are implemented.

## 3. Required Software

Install the following:

- Git.
- Node.js 22 or later.
- pnpm 10 or compatible version.
- Python 3.12 or later.
- Docker Engine or Docker Desktop.
- Docker Compose.
- A code editor.
- PostgreSQL-compatible client.
- An HTTP testing client.

Verify the installed versions:

```bash
git --version
node --version
npm --version
pnpm --version
python --version
docker --version
docker compose version
Use compatible versions recorded in the repository and lockfiles.
4. Clone and Enter the Repository
git clone <repository-url> DriveOptima
cd DriveOptima


For an existing checkout:
git status
git branch --show-current
git pull --ff-only


Do not overwrite uncommitted work when updating the repository.
5. Install Frontend Dependencies
Enable Corepack where available:
corepack enable
corepack prepare pnpm@10.25.0 --activate


Install workspace dependencies:
pnpm install


Use the committed lockfile for reproducible dependency resolution.

Do not routinely delete the lockfile to resolve installation problems.
6. Configure Python
Create a virtual environment:
Linux and macOS
python3.12 -m venv .venv
source .venv/bin/activate


Windows PowerShell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1


Windows Git Bash
py -3.12 -m venv .venv
source .venv/Scripts/activate


Upgrade installation tooling:
python -m pip install --upgrade pip setuptools wheel


Install the backend in editable development mode:
pip install -e ".[dev]"


The repository's Python development extra must define the required test, lint, formatting and type-checking dependencies before this command is considered complete.
7. Environment Configuration
Create a local environment file:
cp .env.example .env


On Windows PowerShell:
Copy-Item .env.example .env


Configure only the services required by the current development task.

Typical local settings include:
- Application environment.
- API host and port.
- Frontend API base URL.
- PostgreSQL connection.
- Redis connection.
- Event broker connection.
- Storage configuration.
- Authentication signing configuration.
- AI provider configuration.
- Logging level.
Never commit .env.

Never reuse production secrets, production database credentials or customer API keys in local development.
8. Local Infrastructure
Docker Compose is the recommended approach for running shared infrastructure.

The intended development infrastructure includes:
- PostgreSQL with required extensions.
- Redis.
- MQTT broker or selected event transport.
- Optional object storage compatible with the application's storage adapter.
- Optional observability services.
The exact Compose service names, ports and health checks must match the repository's implemented configuration.

Start infrastructure after the Compose configuration exists:
docker compose up -d


Inspect services:
docker compose ps


Inspect service logs:
docker compose logs --tail=100


Stop infrastructure:
docker compose down


Persistent volumes should be retained unless a deliberate local reset is required.
9. PostgreSQL and Extensions
Create a dedicated local development database.

The database must support the extensions required by the selected architecture:
- PostGIS for spatial data.
- TimescaleDB for time-series workloads where installed.
Verify installed extensions:
SELECT extname, extversion
FROM pg_extension
ORDER BY extname;


Verify PostGIS:
SELECT PostGIS_Version();


Verify TimescaleDB when installed:
SELECT extversion
FROM pg_extension
WHERE extname = 'timescaledb';


Extension availability depends on the selected PostgreSQL image and installed packages.

Do not assume that a standard PostgreSQL image includes TimescaleDB.
10. Database Migrations
Use the repository's configured migration framework.

For Alembic-based installations:
alembic current
alembic history
alembic upgrade head


Create a migration only after reviewing the corresponding model and schema changes:
alembic revision --autogenerate -m "describe_schema_change"


Inspect generated migrations before applying them.

Do not use automatic schema creation as a substitute for controlled production migrations.
11. Start the Backend
Activate the Python virtual environment.

Run the configured FastAPI application:
uvicorn <application_module>:app --reload --host 127.0.0.1 --port 8000


Replace the module placeholder with the actual application import path.

The development server should expose:
- Health endpoint.
- API routes.
- OpenAPI documentation.
- Structured application logs.
Do not expose the development server publicly unless explicitly required and protected.
12. Start the Frontend
From the repository root:
pnpm dev


If the workspace uses application-specific scripts, start the appropriate application through its workspace command.

Example:
pnpm --filter <application-package> dev


Use the configured development URL and verify that the frontend can communicate with the backend.
13. Background Workers
Start background workers only after their application modules, broker and task configuration exist.

For Celery-based workers:
celery -A <celery_application> worker --loglevel=INFO


For a development scheduler:
celery -A <celery_application> beat --loglevel=INFO


Do not run multiple schedulers against the same development environment unless the scheduler implementation supports distributed coordination.
14. Development Service Verification
Verify the following independently:
Service	Verification
Frontend	Application loads
API	Health endpoint responds
Database	Connection and query succeed
PostGIS	Spatial query succeeds
Redis	Ping succeeds
Broker	Publish and consume succeed
Workers	Test task completes
Storage	Test object can be written and read
Authentication	Login and session verification work

A running process does not necessarily indicate that its service is operational.
15. Testing
Backend
pytest


Run a specific test:
pytest tests/path/to/test_file.py -v


Run coverage when configured:
pytest --cov --cov-report=term-missing


Frontend
pnpm test


Run frontend build:
pnpm build


Run workspace type checks when configured:
pnpm typecheck


Integration Testing
Integration tests should verify:
- Authentication and authorization.
- Tenant isolation.
- Database transactions.
- Event publishing and consumption.
- Idempotent background processing.
- Geospatial calculations.
- Optimization constraints.
- External provider failure handling.
Use isolated test databases and disposable infrastructure.
16. Code Quality
Run the configured Python linting and formatting tools:
ruff check .
ruff format --check .


Run formatting when changes are intentional:
ruff format .


Run frontend linting where configured:
pnpm lint


Run repository hooks:
pre-commit run --all-files


Resolve quality failures before opening a pull request.
17. API Development
Use the generated OpenAPI specification as the contract for API development.

Verify:
- Request validation.
- Response schemas.
- Authentication requirements.
- Permission enforcement.
- Tenant scoping.
- Pagination.
- Error responses.
- Idempotency.
- Rate limits.
- Audit events.
Do not expose internal database models directly as public API contracts.
18. Telemetry and Device Development
Use synthetic device fixtures or authorized test hardware.

Never connect local development devices to production ingestion endpoints without explicit authorization.

Test:
- Device registration.
- Authentication.
- Timestamp normalization.
- Message validation.
- Duplicate event handling.
- Sensor quality.
- Calibration state.
- Reconnection.
- Offline buffering.
- Data retention.
Clearly label generated telemetry as test data.
19. Routing and Optimization Development
Optimization development should use versioned input fixtures.

Test:
- Vehicle capacity.
- Driver availability.
- Working hours.
- Customer time windows.
- Pickup and delivery precedence.
- Route duration.
- Geographic restrictions.
- Cost calculations.
- Electric vehicle constraints.
- Solver timeout behavior.
Every generated route should be checked for feasibility before it is presented as an operational recommendation.

Do not dispatch development-generated routes to real vehicles.
20. AI and Machine Learning Development
AI development should use approved test datasets and isolated provider credentials.

Verify:
- Tenant-scoped retrieval.
- Prompt-injection defenses.
- Tool permission enforcement.
- Human approval requirements.
- Model output validation.
- Timeout and retry behavior.
- Cost tracking.
- Sensitive data filtering.
- Model and prompt versioning.
Do not train or evaluate models using customer data without the required authorization and governance.
21. Development Data
Use deterministic fixtures for repeatable tests.

Recommended fixture categories:
- Organizations.
- Users and permissions.
- Vehicles.
- Drivers.
- Depots.
- Routes.
- Shipments.
- Sensor devices.
- Telemetry events.
- Maintenance records.
- Financial transactions.
Fixtures must use fictional identities and nonproduction identifiers.

Avoid copying production personal information into local databases.
22. Database Reset
A local database reset is destructive.

Before resetting:
1. Confirm that the database is local.
2. Verify the target database name.
3. Preserve any development data that must be retained.
4. Confirm that no production connection is configured.
Reset using the project's approved development database procedure.

Never use an unverified database reset command against a shared or production environment.
23. Troubleshooting
Dependency Installation Failure
- Verify Node and Python versions.
- Check network connectivity.
- Inspect lockfile compatibility.
- Confirm workspace package definitions.
- Review package manager errors.
API Connection Failure
- Verify the API process.
- Check environment configuration.
- Inspect database and Redis connectivity.
- Verify frontend API base URL.
- Check CORS configuration.
Database Connection Failure
- Confirm database container health.
- Verify connection string.
- Check credentials and database name.
- Inspect database logs.
- Confirm port availability.
Worker Failure
- Verify broker connectivity.
- Check task import paths.
- Inspect worker logs.
- Confirm task serialization compatibility.
- Check retry and queue configuration.
Port Conflict
Identify the process using the required port and either stop that process safely or configure another available development port.

Do not terminate unrelated processes without confirming their purpose.
24. Git Workflow
Create a focused branch:
git switch -c feature/short-description


Review changes:
git status
git diff


Run relevant tests before committing:
pnpm build
pytest


Commit only intended changes:
git add <changed-paths>
git commit -m "feat: describe change"


Push the branch:
git push -u origin HEAD


Do not commit local databases, generated secrets, virtual environments or private customer data.
25. Local Security Requirements
- Bind development services to localhost by default.
- Use nonproduction credentials.
- Keep environment files out of version control.
- Restrict local database access.
- Use synthetic test data.
- Avoid exposing debug endpoints.
- Do not disable authorization to simplify testing.
- Validate uploaded files.
- Protect development sessions.
- Keep dependencies updated.
- Review external integrations before enabling them.
26. Recommended Developer Startup Sequence
1. Enter the repository.
2. Pull approved source changes.
3. Activate the Python environment.
4. Install dependencies when required.
5. Load local environment configuration.
6. Start infrastructure.
7. Check database readiness.
8. Apply migrations.
9. Start the backend.
10. Start background workers.
11. Start the frontend.
12. Run smoke tests.
13. Begin development.
27. Shutdown Procedure
Stop application processes gracefully.

Stop infrastructure when no longer needed:
docker compose down


Do not remove persistent volumes during ordinary shutdown.

Deactivate the Python environment:
deactivate


28. Development Readiness Checklist
- [ ] Required runtime versions installed.
- [ ] Repository dependencies installed.
- [ ] Python environment configured.
- [ ] Local environment file created.
- [ ] Infrastructure starts successfully.
- [ ] Database connection verified.
- [ ] Required extensions verified.
- [ ] Migrations applied.
- [ ] Backend health check passes.
- [ ] Frontend loads.
- [ ] Workers connect to the broker.
- [ ] Automated tests execute.
- [ ] Code-quality checks pass.
- [ ] No production credentials are present.
- [ ] Test data is isolated.
29. Implementation Status
This document defines the intended local development workflow.

Commands containing placeholders must be updated to match the actual application module names, workspace package names and service configuration implemented in the repository.

A development environment is considered reproducible only after a new developer can follow the documented procedure and successfully run the required services and tests.
