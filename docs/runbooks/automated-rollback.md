# Automated Rollback Runbook

## How `deploy.sh` protects production
1. Saves the current known-good Git commit (`PREV_COMMIT`) before pulling `origin/main`.
2. Builds and restarts containers via `docker-compose.prod.yml up -d --build`.
3. Polls `HEALTH_URL` (default `http://127.0.0.1:8082/actuator/health`) up to `12` times every `5s` (`60s` total) for `"status":"UP"`.
4. If build fails or health never reaches `UP`, `deploy.sh` automatically resets back to `PREV_COMMIT`, restarts the previous known-good containers, and exits with code `1`.

## Database Migration Safety (Expand-and-Contract)
- Always keep Liquibase migrations **backward-compatible** with the previous app version:
  1. **Expand:** Add new nullable columns/tables first.
  2. **Deploy:** Ship code that writes both old & new (or only reads new with fallback).
  3. **Contract:** Drop old columns only in a *later* release after rollback window passes.
- Note: `spring.liquibase.enabled` defaults to `false` in `application-prod.properties` so migrations run as an explicit controlled step.

## Manual Emergency Rollback
```bash
git reset --hard <last-known-good-commit>
docker-compose -f docker-compose.prod.yml up -d --build
curl -fsS http://127.0.0.1:8082/actuator/health
```
