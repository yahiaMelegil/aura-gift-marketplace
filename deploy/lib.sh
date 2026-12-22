# Shared by the server scripts (sourced, not run). AURA_HOME holds the .env and the backups, outside any release.
AURA_HOME=${AURA_HOME:-/opt/aura}
AURA_PROJECT=${AURA_PROJECT:-aura}
AURA_ENV_FILE=${AURA_ENV_FILE:-$AURA_HOME/.env}
DEPLOY_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
export AURA_ENV_FILE
# The images of the release that is running, when one is recorded (cron and manual commands need it).
if [ -z "${AURA_RELEASE:-}" ] && [ -f "$AURA_HOME/release" ]; then
  AURA_RELEASE=$(cat "$AURA_HOME/release")
  export AURA_RELEASE
fi

die() { echo "error: $*" >&2; exit 1; }

compose() {
  [ -f "$AURA_ENV_FILE" ] || die "$AURA_ENV_FILE is missing (run deploy/init-env.sh)"
  docker compose -p "$AURA_PROJECT" --env-file "$AURA_ENV_FILE" -f "$DEPLOY_DIR/compose.prod.yml" "$@"
}
