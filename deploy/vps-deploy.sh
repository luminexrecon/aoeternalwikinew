#!/usr/bin/env bash
# Put the new wiki live on aoeternalwiki.my.id and remove the old one. Run as root:
#
#   git clone https://github.com/luminexrecon/aoeternalwikinew.git /root/aoeternalwikinew
#   bash /root/aoeternalwikinew/deploy/vps-deploy.sh
#
# Run it again after every push to update the site. If nginx rejects the
# configuration or the new pages do not answer, the previous state is put back
# and nothing is deleted.
set -euo pipefail

SRC=${SRC:-/root/aoeternalwikinew}
WEB=${WEB:-/var/www/aoeternalwiki}
CONF=${CONF:-/etc/nginx/sites-available/aoeternalwiki}
OLD_LEGAL=${OLD_LEGAL:-/var/www/legal}
OLD_CLONE=${OLD_CLONE:-/root/aoeternalwiki}
HOST=aoeternalwiki.my.id

say() { printf '== %s\n' "$*"; }
die() { printf 'ERROR: %s\n' "$*" >&2; exit 1; }

[ "${ALLOW_NON_ROOT:-}" = 1 ] || [ "$(id -u)" = 0 ] || die "run this as root"
[ -d "$SRC/.git" ] || die "$SRC is not a clone of the new repository"

say "updating the source"
before=$(git -C "$SRC" rev-parse HEAD)
git -C "$SRC" pull --ff-only
# The pull may have changed this script: start the new version.
if [ "$(git -C "$SRC" rev-parse HEAD)" != "$before" ]; then
  exec bash "$SRC/deploy/vps-deploy.sh"
fi
for f in index.html assets/config.js assets/db.js legal/privacy.html deploy/nginx-aoeternalwiki.conf; do
  [ -f "$SRC/$f" ] || die "missing file: $f"
done

# Build the new web folder next to the live one. Only the site itself is copied:
# no .git, tools or SQL files.
say "preparing the new files"
STAGE=$(mktemp -d "$WEB.new.XXXXXX")
PREVIOUS="$WEB.previous"
SAVED_CONF=$(mktemp)
SWAPPED=0

restore() {
  status=$?
  if [ "$status" != 0 ] && [ "$SWAPPED" = 1 ]; then
    echo "Something failed - putting the previous site back." >&2
    rm -rf -- "$WEB"
    [ -d "$PREVIOUS" ] && mv -- "$PREVIOUS" "$WEB"
    [ -s "$SAVED_CONF" ] && cp -- "$SAVED_CONF" "$CONF"
    nginx -t && systemctl reload nginx
  fi
  rm -rf -- "$STAGE" "$SAVED_CONF"
}
trap restore EXIT

cp -- "$SRC"/*.html "$STAGE/"
cp -r -- "$SRC/assets" "$SRC/legal" "$STAGE/"
chmod -R u=rwX,go=rX "$STAGE"

say "switching"
[ -f "$CONF" ] && cp -- "$CONF" "$SAVED_CONF"
rm -rf -- "$PREVIOUS"
SWAPPED=1
[ -d "$WEB" ] && mv -- "$WEB" "$PREVIOUS"
mv -- "$STAGE" "$WEB"
cp -- "$SRC/deploy/nginx-aoeternalwiki.conf" "$CONF"
nginx -t
systemctl reload nginx

say "checking the new site"
sleep 2
check() { # check <expected status> <address>
  code=$(curl -s -o /dev/null -m 15 -w '%{http_code}' -H "Host: $HOST" "http://127.0.0.1$2")
  echo "   $code $2"
  [ "$code" = "$1" ] || die "$2 answered $code, expected $1"
}
for page in / /quest /collection /collection-list /mobs '/mobs?mob=1' /banned /exchange /guide /discussion /account /auction /auction-privacy \
            /assets/discussion.js /assets/discussion.css /assets/forum-api.js /assets/forum-account.js /assets/count.js \
            /assets/auction.js /assets/auction-live.js /assets/auction-banner.js /assets/auction.css \
            /assets/guide.css /assets/guide-data.js /assets/guide.js /assets/style.css /assets/config.js \
            /legal/homepage /legal/privacy /legal/terms \
            /legal/homepage.html /legal/privacy.html /legal/terms.html; do
  check 200 "$page"
done
# Old addresses must redirect to the clean ones.
for page in /index.html /quest.html '/mobs.html?mob=1' /collection-list.html /banned.html /exchange.html /discussion.html /account.html /auction.html /auction-privacy.html; do
  check 301 "$page"
done
SWAPPED=0

# Only reached when the new site works. No backup is kept.
say "removing the old wiki"
rm -rf -- "$PREVIOUS" "$OLD_LEGAL"
rm -f -- "$CONF.bak" /tmp/atlantica-deploy.tar.gz
# The old repository clone, only if it really is the old repository.
if [ -d "$OLD_CLONE/.git" ] &&
   git -C "$OLD_CLONE" remote get-url origin 2>/dev/null | grep -Eq 'luminexrecon/aoeternalwiki(\.git)?/?$'; then
  rm -rf -- "$OLD_CLONE"
  echo "   removed $OLD_CLONE"
elif [ -e "$OLD_CLONE" ]; then
  echo "   $OLD_CLONE kept: it is not the old repository, check it by hand"
fi

say "done"
du -sh "$WEB"
df -h / | tail -1
