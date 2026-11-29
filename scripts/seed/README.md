# High-Volume Diag Seeder (`scripts/seed`)

## Purpose
This tool populates Futane Agro ERP with realistic high-volume synthetic datasets for stress testing, keyset pagination verification, APM query profiling, and k6 load testing:
- **~5,000** CRM Parties
- **~5,000** CRM Vendors
- **~5,000** HR Employees
- **~50,000** Sales Orders (with valid FKs to Parties)
- **~50,000** Invoices (with 1:1 FKs to Sales)
- **~100,000** Payment Collections (with valid FKs to Parties & Invoices)
- **~1,000,000** Audit Logs (spread chronologically across 3 years)

## Safety Guardrails
- **Restricted to Profile "diag" only**: The script refuses to run unless `SPRING_PROFILES_ACTIVE` contains `diag` or `--profile=diag` is explicitly provided.
- **Strictly Idempotent**: Uses deterministic primary keys (`diag-pty-*`, `diag-sal-*`, etc.) and `ON CONFLICT (id) DO NOTHING` or `WHERE NOT EXISTS`. Running multiple times is instant and will never corrupt or duplicate records.
- **Set-Based SQL Ingestion**: Uses PostgreSQL `generate_series()` directly inside the database engine. Ingests all 1.2+ million rows in ~5-8 seconds without stressing client or JVM memory.

## Usage

### Via CLI
```powershell
$env:SPRING_PROFILES_ACTIVE="uat,diag"
node scripts/seed/seed.mjs --profile=diag
```

### Via Spring Boot REST Endpoint
When starting Spring Boot with `-Dspring.profiles.active=uat,diag`:
```bash
POST /api/dev/seed-diag
```
