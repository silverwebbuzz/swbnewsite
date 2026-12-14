#!/usr/bin/env bash
# Second read-only report for the Webuzo server. Changes nothing; prints no passwords.
#   ssh root@<server> 'bash -s' < scripts/ops/server-check-2.sh > ~/server-check-2.txt
SITE_DIR=/home/silverwebbuzz_in/public_html/silverwebbuzzcom
VH=/usr/local/apps/apache2/etc/conf.d/webuzoVH.conf
h() { printf '\n=== %s\n' "$1"; }

h "Top level of the current site folder (names, sizes, dates)"
ls -la "$SITE_DIR"
du -sh "$SITE_DIR" 2>/dev/null
ls -d "$SITE_DIR"/wp-content "$SITE_DIR"/wp-config.php 2>/dev/null && echo "(WordPress files present)"
echo "-- sub-folders that hold their own app (index.php / index.html / .htaccess / wp-config.php)"
for d in "$SITE_DIR"/*/; do
  printf '%s: ' "$(basename "$d")"; ls "$d" 2>/dev/null | grep -E '^(index\.(php|html)|\.htaccess|wp-config\.php|artisan|package\.json)$' | tr '\n' ' '
  printf ' (%s, last change %s)\n' "$(du -sh "$d" 2>/dev/null | cut -f1)" "$(find "$d" -type f -printf '%TY-%Tm-%Td\n' 2>/dev/null | sort | tail -1)"
done

h "Root .htaccess of the current site (rules only)"
grep -vE '^\s*(#|$)' "$SITE_DIR/.htaccess" | head -60

h "The silverwebbuzz.com virtual hosts in Webuzo's Apache config"
awk '/<VirtualHost/{buf=$0; keep=0; next} {buf=buf"\n"$0} /ServerName[ \t]+(www\.)?silverwebbuzz\.com/{keep=1} /<\/VirtualHost>/{ if(keep) print buf"\n"; buf="" }' "$VH" | grep -viE 'password|secret'

h "Custom config already in place for silverwebbuzz.com"
for f in /var/webuzo-data/apache2/custom/domains/silverwebbuzz.com.conf /var/webuzo-data/apache2/custom/users/silverwebbuzz_in.conf; do
  [ -f "$f" ] && { echo "-- $f"; grep -viE 'password|secret' "$f"; }
done

h "Apache modules"
/usr/local/apps/apache2/bin/httpd -M 2>/dev/null | grep -E 'proxy|rewrite|headers|expires|deflate|brotli|http2|ssl|remoteip' | tr -s ' '

h "What runs on port 3000 and other Node apps"
ss -ltnp | grep -E ':(3000|3001|3100|3200|8080) '
for u in root silverwebbuzz_in; do echo "-- pm2 as $u"; su -s /bin/bash "$u" -c 'PATH=/usr/local/apps/nodejs24/bin:$PATH; pm2 ls 2>/dev/null' 2>/dev/null | head -15; done
ps -eo user,pid,args | grep -E '[n]ode ' | cut -c1-160 | head -10

h "PHP 8.5 / 8.4: extension folders and installers"
for v in 85 84; do
  b=/usr/local/apps/php$v
  echo "-- php$v ext dir: $($b/bin/php -r 'echo ini_get("extension_dir");' 2>/dev/null)"
  ls "$($b/bin/php -r 'echo ini_get("extension_dir");' 2>/dev/null)" 2>/dev/null | tr '\n' ' '; echo
  ls $b/bin 2>/dev/null | tr '\n' ' '; echo
  echo "ini: $($b/bin/php --ini 2>/dev/null | grep -E 'Loaded|Scan' | tr '\n' ' ')"
done
ls /usr/local/apps/php85/var/ 2>/dev/null | head
command -v convert magick 2>/dev/null; rpm -q ImageMagick ImageMagick-devel 2>/dev/null

h "Redis and MariaDB services"
systemctl list-unit-files 2>/dev/null | grep -iE 'redis|maria|mysql|php|httpd|pm2' | head -20
systemctl is-active redis 2>/dev/null
mariadb -N -e "select @@version, @@explicit_defaults_for_timestamp, @@sql_mode, @@max_allowed_packet, @@innodb_buffer_pool_size, @@character_set_server, @@collation_server" 2>/dev/null

h "Composer and git for the site user"
su -s /bin/bash silverwebbuzz_in -c 'command -v composer git node; composer --version 2>/dev/null | head -1' 2>/dev/null
grep silverwebbuzz_in /etc/passwd | cut -d: -f6,7

h "Where www.silverwebbuzz.com points now"
getent hosts www.silverwebbuzz.com silverwebbuzz.com
curl -sI --max-time 10 https://www.silverwebbuzz.com/ | grep -iE '^(HTTP|server|cf-ray|x-powered-by|link)'
curl -sI --max-time 10 --resolve www.silverwebbuzz.com:443:127.0.0.1 -k https://www.silverwebbuzz.com/ | grep -iE '^(HTTP|server|x-powered-by)'

h "Done"
