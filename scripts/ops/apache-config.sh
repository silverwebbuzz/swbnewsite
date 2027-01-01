#!/usr/bin/env bash
# Installs the site's Apache configuration into Webuzo's custom config locations (run as root).
#   scripts/ops/apache-config.sh internal           Laravel's internal listener (127.0.0.1:CMS_PORT)
#   scripts/ops/apache-config.sh install <domain>   route <domain> to the new site
#   scripts/ops/apache-config.sh remove <domain>    take the new site off <domain> (rollback)
#   scripts/ops/apache-config.sh show <domain>      print what install would write
#   scripts/ops/apache-config.sh show-internal      print what internal would write
# <domain> is silverwebbuzz.com for go-live (covers www and the bare domain) or a test subdomain.
# Only the block between "# >>> swbnewsite" and "# <<< swbnewsite" is touched; anything else in the
# domain's custom file (for example the /sportworld proxy) stays. Every change is checked with
# "apachectl -t" first and undone if Apache rejects it.
set -euo pipefail
SCRIPT="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
cd "$(dirname "$SCRIPT")/../.."
. scripts/ops/lib.sh

ACTION="${1:-}"
DOMAIN="${2:-}"

esc() { printf '%s' "$1" | sed -e 's/[\\&#]/\\&/g'; } # safe as a sed replacement

render() { # template, domain
  local hosts host_regex keep_regex cf_expr
  if [ "$2" = "silverwebbuzz.com" ]; then
    hosts="www.silverwebbuzz.com, silverwebbuzz.com"
    host_regex='(www\.)?silverwebbuzz\.com'
  else
    hosts="$2"
    host_regex="$(printf '%s' "$2" | sed 's/\./\\./g')"
  fi
  keep_regex="$(printf '%s' "${SWB_KEEP_PATHS:-}" | xargs -n1 2>/dev/null | sed 's/[.]/\\./g' | paste -sd'|' -)"
  [ -n "$keep_regex" ] || keep_regex="swb-no-client-folder"
  cf_expr="$(grep -vE '^\s*(#|$)' deploy/apache/cloudflare-ips.txt | sed "s/.*/-R '&'/" | paste -sd'|' - | sed 's/|/ || /g')"
  sed -e "s#@@SWB_ROOT@@#$(esc "$SWB_ROOT")#g" \
      -e "s#@@HOSTS@@#$(esc "$hosts")#g" \
      -e "s#@@HOST_REGEX@@#$(esc "$host_regex")#g" \
      -e "s#@@KEEP_REGEX@@#$(esc "$keep_regex")#g" \
      -e "s#@@KEEP_LIST@@#$(esc "${SWB_KEEP_PATHS:-none}")#g" \
      -e "s#@@CF_EXPR@@#$(esc "$cf_expr")#g" \
      -e "s#@@SITE_PORT@@#$(esc "$SITE_PORT")#g" \
      -e "s#@@CMS_PORT@@#$(esc "$CMS_PORT")#g" \
      -e "s#@@PHP_FPM_SOCKET@@#$(esc "$PHP_FPM_SOCKET")#g" \
      -e "s#@@PHP_VERSION@@#$(esc "$("$PHP_BIN" -r 'echo PHP_MAJOR_VERSION.".".PHP_MINOR_VERSION;')")#g" \
      "$1"
}

strip_block() { # file -> prints the file without the swbnewsite block
  awk '/^# >>> swbnewsite/{skip=1} !skip{print} /^# <<< swbnewsite/{skip=0}' "$1"
}

apply() { # target file, new content file
  local target="$1" new="$2" backup=""
  if [ -f "$target" ]; then
    backup="$target.bak-$(date -u +%Y%m%d%H%M%S)"
    cp -p "$target" "$backup"
  fi
  cp "$new" "$target"
  chmod 644 "$target"
  if ! "$APACHECTL" -t 2>/tmp/swb-apachectl.err; then
    echo "Apache rejected the new configuration; nothing changed:" >&2
    cat /tmp/swb-apachectl.err >&2
    if [ -n "$backup" ]; then mv "$backup" "$target"; else rm -f "$target"; fi
    exit 1
  fi
  "$APACHECTL" -k graceful
  echo "Applied $target${backup:+ (previous version: $backup)}"
}

case "$ACTION" in
  internal)
    swb_require_root
    target="$APACHE_CONF_DIR/swbnewsite-internal.conf"
    tmp="$(mktemp)"
    render deploy/apache/internal.conf.tpl "" > "$tmp"
    apply "$target" "$tmp"
    rm -f "$tmp"
    includes="$("$APACHECTL" -t -D DUMP_INCLUDES 2>/dev/null || true)"
    if ! grep -q swbnewsite-internal.conf <<<"$includes"; then
      echo "Warning: Apache does not include $target. Check that httpd.conf includes $APACHE_CONF_DIR/*.conf." >&2
      exit 1
    fi
    sleep 1
    curl -fsS -o /dev/null --max-time 10 "http://127.0.0.1:$CMS_PORT/up" \
      && echo "Laravel answers on 127.0.0.1:$CMS_PORT" \
      || echo "Warning: http://127.0.0.1:$CMS_PORT/up does not answer yet (run deploy.sh --backend-only first)." >&2
    ;;
  show-internal)
    render deploy/apache/internal.conf.tpl ""
    ;;
  install|show)
    [ -n "$DOMAIN" ] || { echo "Usage: $0 $ACTION <domain>" >&2; exit 1; }
    if [ "$ACTION" = show ]; then render deploy/apache/site.conf.tpl "$DOMAIN"; exit 0; fi
    swb_require_root
    mkdir -p "$APACHE_CUSTOM_DIR"
    target="$APACHE_CUSTOM_DIR/$DOMAIN.conf"
    tmp="$(mktemp)"
    { [ -f "$target" ] && strip_block "$target"; render deploy/apache/site.conf.tpl "$DOMAIN"; } > "$tmp"
    apply "$target" "$tmp"
    rm -f "$tmp"
    ;;
  remove)
    swb_require_root
    [ -n "$DOMAIN" ] || { echo "Usage: $0 remove <domain>" >&2; exit 1; }
    target="$APACHE_CUSTOM_DIR/$DOMAIN.conf"
    [ -f "$target" ] || { echo "Nothing to remove: $target does not exist."; exit 0; }
    tmp="$(mktemp)"
    strip_block "$target" > "$tmp"
    apply "$target" "$tmp"
    rm -f "$tmp"
    ;;
  *)
    sed -n '2,10p' "$SCRIPT"
    exit 1
    ;;
esac
