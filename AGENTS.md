# Korrel8r Perses plugins

## Specs

All specifications live in `.ai/spec/`. Start with `.ai/spec/README.md` for project overview, reading order, and structure guide.

## Layout

This repository mirrors the perses/plugins layout so the plugin can be contributed upstream (`.ai/spec/decisions/0006-mirror-upstream-layout.md`). The plugin is the `korrel8r/` workspace and `docs/korrel8r/`. Root tooling files and `scripts/<go tools>` are copies of perses/plugins written by `scripts/sync-upstream.sh`: do not edit them here. Follow the upstream conventions in `~/src/perses-plugins/AGENTS.md` and `STYLEGUIDE.md` for everything under `korrel8r/`.

## Development

Use Node 24 / npm 11 (`.nvmrc`). Commit, then run `make all` (type-check, lint, format, unit/demo/local Korrel8r integration tests, Go SDK tests, schema tests, license/CUE/docs checks, `percli` plugin build): the CUE and docs checks compare against git. See `README.md` for prerequisites and individual commands.
