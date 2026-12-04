#!/usr/bin/env bash
set -euo pipefail

DRY_RUN=false
SKIP_TESTS=false
VERSION=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=true; shift ;;
    --skip-tests) SKIP_TESTS=true; shift ;;
    *) VERSION="$1"; shift ;;
  esac
done

export NODE_OPTIONS="--max-old-space-size=1536"
echo "=== Futane Agro ERP Release Pipeline (Linux/macOS) ==="

if [[ -n "$VERSION" ]]; then
  node scripts/sync-version.mjs "$VERSION"
else
  node scripts/sync-version.mjs
fi
TARGET_VERSION="$(tr -d '[:space:]' < VERSION)"
TS="$(date +%Y%m%d-%H%M%S)"
RELEASE_DIR="releases/v${TARGET_VERSION}"
BACKUP_FILE="backups/pre-release-v${TARGET_VERSION}-${TS}.sql"

mkdir -p backups "$RELEASE_DIR"
echo "[1/6] Pre-deploy backup -> $BACKUP_FILE"
if command -v pg_dump >/dev/null 2>&1; then
  if ! pg_dump -h "${DB_HOST:-127.0.0.1}" -U "${DB_USER:-postgres}" -d "${DB_NAME:-futane_agro}" -f "$BACKUP_FILE"; then
    if [[ "$DRY_RUN" == "false" ]]; then
      echo "ERROR: Pre-deploy backup failed. Aborting release." >&2
      exit 1
    fi
    echo "[DRY-RUN] Backup command failed; continuing dry run."
  fi
elif [[ "$DRY_RUN" == "false" ]]; then
  echo "ERROR: pg_dump not installed. Aborting release." >&2
  exit 1
fi

echo "[2/6] Backend tests & package"
(
  cd backend
  MVN_BIN="./mvnw"
  [[ -x "$MVN_BIN" ]] || MVN_BIN="mvn"
  if [[ "$SKIP_TESTS" == "false" ]]; then
    "$MVN_BIN" test -B
  fi
  "$MVN_BIN" package -DskipTests -B
)

echo "[3/6] Frontend lint & build"
(
  cd frontend
  npm run lint:design-system
  npm run build:uat
)

echo "[4/6] Staging artifacts -> $RELEASE_DIR"
cp "backend/target/futane-agro-app-${TARGET_VERSION}.jar" "${RELEASE_DIR}/"
tar -czf "${RELEASE_DIR}/frontend-dist-${TARGET_VERSION}.tar.gz" -C frontend/dist/frontend/browser .
sha256sum "${RELEASE_DIR}"/* > "${RELEASE_DIR}/SHA256SUMS.txt"

echo "[5/6] Generating CHANGELOG.md"
node scripts/generate-changelog.mjs
if [[ "$DRY_RUN" == "false" ]]; then
  git tag -a "v${TARGET_VERSION}" -m "Release v${TARGET_VERSION}"
else
  echo "[DRY-RUN] Would tag v${TARGET_VERSION}"
fi

echo "[6/6] Release v${TARGET_VERSION} ready!"
echo "Rollback (backend): java -Xms256m -Xmx512m -jar releases/v<PREV>/futane-agro-app-<PREV>.jar --spring.profiles.active=scale"
echo "Rollback (DB):      psql -h \${DB_HOST:-127.0.0.1} -U \${DB_USER:-postgres} -d \${DB_NAME:-futane_agro} -f $BACKUP_FILE"
