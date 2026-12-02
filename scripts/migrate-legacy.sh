#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
set -euo pipefail

cd "${1:?Supply the Nextcloud installation directory}"
source_app=$(realpath "${2:?Supply the extracted mailtweaks directory}")
web_user=${MAIL_TWEAKS_WEB_USER:-www-data}
occ() { runuser -u "$web_user" -- php occ "$@"; }

test "$(id -u)" = 0
test -f occ
test -f config/mailaccountcolors.config.php
test ! -e config/mailtweaks.config.php
grep -Fq '<id>mailtweaks</id>' "$source_app/appinfo/info.xml"
grep -Fq '<version>1.5.0</version>' "$source_app/appinfo/info.xml"
old_app=$(occ app:getpath mailaccountcolors)
test -d "$old_app"
new_app="$(dirname "$old_app")/mailtweaks"
test ! -e "$new_app"
find "$source_app/lib" -name '*.php' -print0 | xargs -0r -n1 php -l
php -l config/mailaccountcolors.config.php

backup=$(mktemp -d /root/mail-tweaks-migration.XXXXXX)
printf 'Backup %s\n' "$backup"
cp -a -- "$old_app" "$backup/mailaccountcolors"
cp -a -- config/mailaccountcolors.config.php "$backup/mailaccountcolors.config.php"

php -r '
$CONFIG = [];
require $argv[1];
if (!is_array($CONFIG["mailaccountcolors"] ?? null)) {
    fwrite(STDERR, "The legacy configuration key is missing.\n");
    exit(1);
}
$new = ["mailtweaks" => $CONFIG["mailaccountcolors"]];
$text = "<?php\n\n\$CONFIG = " . var_export($new, true) . ";\n";
if (file_put_contents($argv[2], $text) !== strlen($text)) {
    exit(1);
}
' "$backup/mailaccountcolors.config.php" "$backup/mailtweaks.config.php"
php -l "$backup/mailtweaks.config.php"
cp -a -- "$source_app" "$new_app"
chown -R --reference="$old_app" "$new_app"
install -m "$(stat -c %a config/mailaccountcolors.config.php)" \
  -o "$(stat -c %u config/mailaccountcolors.config.php)" \
  -g "$(stat -c %g config/mailaccountcolors.config.php)" \
  "$backup/mailtweaks.config.php" config/mailtweaks.config.php

occ app:disable mailaccountcolors
if ! occ app:enable mailtweaks; then
  occ app:disable mailtweaks || true
  mv -- "$new_app" "$backup/failed-mailtweaks"
  mv -- config/mailtweaks.config.php "$backup/failed-mailtweaks.config.php"
  occ app:enable mailaccountcolors
  exit 1
fi

mv -- "$old_app" "$backup/archived-mailaccountcolors"
mv -- config/mailaccountcolors.config.php "$backup/archived-mailaccountcolors.config.php"
for key in enabled installed_version types; do
  occ config:app:delete mailaccountcolors "$key"
done
occ app:list --enabled | grep -F 'mailtweaks: 1.5.0'
printf 'Migration complete. Backup %s\n' "$backup"
