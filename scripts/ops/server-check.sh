#!/usr/bin/env bash
# Read-only report of what the server has for the new site. Changes nothing.
# Run as root on the VPS and send the output back:
#   bash server-check.sh > server-check.txt 2>&1
# It prints versions, paths and config file names only, never passwords or file contents with secrets.
DOMAIN="${1:-silverwebbuzz.com}"
SITE_DIR="${2:-/home/silverwebbuzz_in/public_html/silverwebbuzzcom}"
h() { printf '\n=== %s\n' "$1"; }

h "System"
grep -E '^(PRETTY_NAME)=' /etc/os-release
echo "CPU cores: $(nproc)"; free -h | head -2
df -h / /home 2>/dev/null

h "Web servers listening on 80/443 and other ports"
ss -ltnp 2>/dev/null | awk 'NR==1 || /:(80|443|3000|3001|8080|8090|8443|6379|3306|2002|2003|2004|2005) /' | sed 's/users:/  users:/'

h "Web server versions"
for b in /usr/local/apps/nginx/sbin/nginx /usr/local/apps/apache2/bin/httpd /usr/local/lsws/bin/lshttpd nginx httpd; do
  command -v "$b" >/dev/null 2>&1 && { echo "$b:"; "$b" -v 2>&1 | head -2; }
done
ls -d /usr/local/lsws 2>/dev/null && /usr/local/lsws/bin/lshttpd -v 2>&1 | head -1

h "Webuzo apps installed"
ls /usr/local/apps 2>/dev/null
ls /usr/local/emps/bin 2>/dev/null | head -20

h "PHP versions"
for p in /usr/local/apps/php*/bin/php /usr/bin/php /usr/local/bin/php; do
  [ -x "$p" ] && echo "$p -> $("$p" -r 'echo PHP_VERSION;' 2>/dev/null)"
done
for p in /usr/local/apps/php8[45]/bin/php; do
  [ -x "$p" ] || continue
  echo "-- extensions in $p (needed: pdo_mysql intl zip gd exif bcmath opcache pcntl redis imagick mbstring fileinfo sodium)"
  "$p" -m 2>/dev/null | tr '\n' ' '; echo
  echo "-- php-fpm for $p: $(ls "$(dirname "$p")/../sbin/" 2>/dev/null | tr '\n' ' ')"
done

h "Databases and cache"
for b in mysql mysqld mariadb /usr/local/apps/mysql/bin/mysql /usr/local/apps/mariadb/bin/mariadb; do
  command -v "$b" >/dev/null 2>&1 && "$b" --version 2>/dev/null | head -1
done
for b in redis-server /usr/local/apps/redis/bin/redis-server; do command -v "$b" >/dev/null 2>&1 && "$b" --version; done
ss -ltn 2>/dev/null | grep -q ':6379 ' && echo "redis is listening on 6379" || echo "no redis listening on 6379"

h "Node, PM2, git, composer, rclone"
for b in node npm pm2 git composer rclone /usr/local/apps/nodejs*/bin/node; do
  command -v "$b" >/dev/null 2>&1 && echo "$b: $("$b" --version 2>&1 | head -1)"
done
ls -d /usr/local/apps/node* 2>/dev/null

h "The site folder"
ls -la "$SITE_DIR" 2>/dev/null | head -20 || echo "$SITE_DIR does not exist yet"
stat -c '%U:%G %a %n' "$SITE_DIR" "$(dirname "$SITE_DIR")" 2>/dev/null
id silverwebbuzz_in 2>/dev/null

h "Vhost config files that mention $DOMAIN (names and the lines with root/proxy/php, no secrets)"
grep -rlsI --include='*.conf' "$DOMAIN" /usr/local/apps/nginx/etc /usr/local/apps/apache2/etc /usr/local/lsws/conf /var/webuzo-data /etc/nginx /etc/httpd 2>/dev/null | head -20 | while read -r f; do
  echo "-- $f"
  grep -nE 'server_name|ServerName|DocumentRoot|root |docRoot|proxy_pass|ProxyPass|fastcgi_pass|SetHandler|php|listen|Include|include' "$f" | grep -viE 'password|secret|key ' | head -25
done

h "Existing Webuzo custom config folders"
find /var/webuzo-data -maxdepth 4 -type d -name custom 2>/dev/null
find /var/webuzo-data/*/custom -type f 2>/dev/null | head -20
ls /usr/local/apps/nginx/etc/conf.d 2>/dev/null

h "Firewall"
systemctl is-active firewalld csf 2>/dev/null
firewall-cmd --list-all 2>/dev/null | head -15

h "Done"
