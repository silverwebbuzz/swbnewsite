# Shared by the server scripts in scripts/ops (sourced, not run). The caller has already changed to
# the repository root. Loads .env.production and provides helpers to run as the site user.

if [ ! -f .env.production ]; then
  echo "Missing .env.production in $(pwd). Copy .env.production.example and fill it in (docs/launch.md)." >&2
  exit 1
fi
set -a
# shellcheck disable=SC1091
. ./.env.production
set +a
: "${SWB_USER:?set SWB_USER in .env.production}"

SWB_ROOT="$(pwd)"
export SWB_ROOT

# Re-runs the calling script as the site user when started as root, so every file it writes
# (vendor, builds, logs, backups) belongs to the site and PHP-FPM can read it.
swb_as_site_user() {
  if [ "$(id -u)" = 0 ]; then
    exec runuser -u "$SWB_USER" -- "$@"
  fi
  if [ "$(id -un)" != "$SWB_USER" ]; then
    echo "Run this as root or as $SWB_USER." >&2
    exit 1
  fi
  HOME="$(getent passwd "$SWB_USER" | cut -d: -f6)"
  export HOME PM2_HOME="$HOME/.pm2" PATH="$NODE_DIR:$PATH"
}

swb_require_root() {
  if [ "$(id -u)" != 0 ]; then
    echo "Run this as root." >&2
    exit 1
  fi
}

# Writes KEY=value into .env.production, replacing an existing line.
swb_set_env() {
  if grep -q "^$1=" .env.production; then
    sed -i.bak "s|^$1=.*|$1=$2|" .env.production && rm -f .env.production.bak
  else
    printf '%s=%s\n' "$1" "$2" >> .env.production
  fi
}

# A value from backend/.env, read with Laravel's own .env parser (quotes and escapes handled).
swb_laravel_env() {
  "$PHP_BIN" -r 'require "backend/vendor/autoload.php"; $e = Dotenv\Dotenv::parse(file_get_contents("backend/.env")); echo $e[$argv[1]] ?? "";' "$1"
}

# A temporary MySQL client file with the database login from backend/.env (never on the command line).
swb_db_client_file() {
  local file key value
  file="$(mktemp)"
  chmod 600 "$file"
  {
    echo "[client]"
    for key in DB_HOST DB_PORT DB_USERNAME DB_PASSWORD; do
      value="$(swb_laravel_env "$key")"
      value="${value//\\/\\\\}"
      value="${value//\"/\\\"}"
      case $key in
        DB_HOST) echo "host=\"$value\"" ;;
        DB_PORT) echo "port=\"$value\"" ;;
        DB_USERNAME) echo "user=\"$value\"" ;;
        DB_PASSWORD) echo "password=\"$value\"" ;;
      esac
    done
  } > "$file"
  echo "$file"
}

swb_db_name() {
  swb_laravel_env DB_DATABASE
}
