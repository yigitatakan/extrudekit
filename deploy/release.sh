#!/usr/bin/env bash
# Build only committed files and send a bundled release to the specified Linux host.
set -euo pipefail
: "${DEPLOY_HOST:?Set the SSH destination}"
: "${PUBLIC_URL:?Set the public origin}"
SSH=(ssh -o BatchMode=yes -o StrictHostKeyChecking=yes)
if [[ -n "${DEPLOY_KEY:-}" ]]; then SSH+=(-i "$DEPLOY_KEY"); fi
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
REV="$(git rev-parse --verify "${1:-HEAD}^{commit}")"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
git archive "$REV" | tar -x -C "$WORK"
cd "$WORK"
npm ci --no-fund --no-audit
npm test
PUBLIC_URL="$PUBLIC_URL" npm run build
mkdir release
./node_modules/.bin/esbuild server.mjs --bundle --platform=node --target=node22 --format=esm --outfile=release/server.mjs
mv dist release/
rm release/dist/ExtrudeKit-*.html
cp deploy/extrudekit.service release/
if [[ "${DRY_RUN:-0}" == 1 ]]; then du -sh release; exit 0; fi
DEST="/opt/extrudekit/releases/$REV"
COPYFILE_DISABLE=1 tar -C release -czf - . | "${SSH[@]}" "$DEPLOY_HOST" "set -eu; sudo -n mkdir -p /opt/extrudekit/releases; sudo -n mkdir '$DEST'; sudo -n tar --no-same-owner -xzf - -C '$DEST'"
"${SSH[@]}" "$DEPLOY_HOST" "sudo -n bash -s -- '$DEST'" <<'REMOTE'
set -euo pipefail
dest=$1
cd /opt/extrudekit
old="$(readlink -f current || true)"
install -m 644 "$dest/extrudekit.service" /etc/systemd/system/extrudekit.service
ln -sfn "$dest" pending
mv -Tf pending current
systemctl daemon-reload
systemctl enable extrudekit
systemctl restart extrudekit
for attempt in {1..12}; do
 sleep 1
 if curl -fsS http://127.0.0.1:3460/api/health | grep -q extrudekit; then echo "Live at $dest"; exit 0; fi
done
if [[ -d "$old" && "$old" != /opt/extrudekit/current ]]; then
 ln -sfn "$old" current
 install -m 644 "$old/extrudekit.service" /etc/systemd/system/extrudekit.service
 systemctl daemon-reload
 systemctl restart extrudekit
fi
exit 1
REMOTE
