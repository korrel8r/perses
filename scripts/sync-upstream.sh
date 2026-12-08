#!/usr/bin/env bash
# Copy shared tooling from a perses/plugins checkout so this repo tracks upstream layout.
# Usage: scripts/sync-upstream.sh [path-to-perses-plugins]
set -euo pipefail
UP="${1:-${PERSES_PLUGINS:-$HOME/src/perses-plugins}}"
cd "$(dirname "$0")/.."
FILES=(tsconfig.base.json rsbuild.shared.ts vitest.shared.ts vitest.setup.ts turbo.json
  .oxlintrc.json .oxfmtrc.json .swcrc .nvmrc .mdox.validate.yaml .gitignore go.mod go.sum)
DIRS=(build-plugins lint-plugins test-schemas-plugins tidy-modules golangci-lint check-license manifest npm tag)
for f in "${FILES[@]}"; do cp "$UP/$f" "$f"; done
cp "$UP/scripts/cue.sh" scripts/cue.sh
cp "$UP/Makefile" Makefile.upstream
for d in "${DIRS[@]}"; do rm -rf "scripts/$d"; cp -r "$UP/scripts/$d" "scripts/$d"; done
echo "Synced from $UP ($(git -C "$UP" rev-parse --short HEAD))"
