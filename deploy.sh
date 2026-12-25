#!/bin/bash
set -euo pipefail

# Deployment Script with Automated Health Check & Rollback (Oracle Cloud / Prod)
COMPOSE_FILE="docker-compose.prod.yml"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:8082/actuator/health}"
MAX_RETRIES="${HEALTH_MAX_RETRIES:-12}"
RETRY_INTERVAL="${HEALTH_RETRY_INTERVAL:-5}"

PREV_COMMIT=$(git rev-parse HEAD)
echo "[DEPLOY] Current known-good commit: ${PREV_COMMIT}"

rollback() {
    echo "[ROLLBACK] Health check FAILED! Rolling back to commit ${PREV_COMMIT}..."
    git reset --hard "${PREV_COMMIT}"
    docker-compose -f "${COMPOSE_FILE}" up -d --build
    echo "[ROLLBACK] Rollback complete. Please inspect logs before retrying deploy."
    exit 1
}

# 1. Pull latest code
echo "[DEPLOY] Pulling latest code from main branch..."
git fetch origin main
git reset --hard origin/main
NEW_COMMIT=$(git rev-parse HEAD)
echo "[DEPLOY] Deploying commit: ${NEW_COMMIT}"

# 2. Build and start updated containers (no hard `down` before build succeeds)
echo "[DEPLOY] Building and starting containers..."
if ! docker-compose -f "${COMPOSE_FILE}" up -d --build; then
    rollback
fi

# 3. Post-deploy health check loop
echo "[DEPLOY] Verifying health at ${HEALTH_URL}..."
for i in $(seq 1 "${MAX_RETRIES}"); do
    if curl -fsS "${HEALTH_URL}" | grep -q '"status":"UP"'; then
        echo "[DEPLOY] Health check PASSED on attempt ${i}/${MAX_RETRIES}!"
        docker image prune -f
        echo "[DEPLOY] Deployment of ${NEW_COMMIT} successful!"
        exit 0
    fi
    echo "[DEPLOY] Waiting for app to become healthy (${i}/${MAX_RETRIES})..."
    sleep "${RETRY_INTERVAL}"
done

# 4. Health check never turned UP — automatically revert
rollback
