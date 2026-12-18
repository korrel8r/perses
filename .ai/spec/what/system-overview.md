# System Overview

> **Obsolete prototype.** Superseded by the upstream Canvas panel + GraphQuery work in `perses/plugins` (see `decisions/0008-upstream-coordination.md` and `.ai/plans/2026-12-09-graph-model-upstream-design.md`). Kept as historical reference.

`@perses-dev/korrel8r-plugin` is a Perses plugin module named `Korrel8r` (directory `korrel8r/`). It contributes two plugins to a Perses server: a **Datasource** plugin (`Korrel8rDatasource`) that is a typed client for the Korrel8r REST API, and a **Panel** plugin (`Korrel8rGraphPanel`) that requests a Korrel8r correlation graph for the dashboard time range and renders it as an interactive topology of classes (nodes) and rule links (edges). It is developed here in the layout of `perses/plugins` ahead of an upstream contribution (design discussion: perses/perses#4814).

## Behavioral Rules

### System role

1. The module exposes exactly two Perses plugins, declared in `package.json` under `perses.plugins`: `Datasource` kind `Korrel8rDatasource` ("Korrel8r Datasource") and `Panel` kind `Korrel8rGraphPanel` ("Korrel8r Graph Panel").
2. The panel obtains all Korrel8r data (graphs and domain/class metadata) through a `Korrel8rDatasource` client from the Perses datasource store; it never contacts Korrel8r on its own.
3. The panel does not navigate. Node, edge and query actions are delivered to optional callbacks supplied at runtime by an embedding application; console-specific URLs must stay out of this module.
4. Graph data is not represented as a Perses `TimeSeriesData` query result; the panel manages its datasource request itself (see `decisions/0001-panel-managed-graph-requests.md`).

### Korrel8r API surface used

5. Base URL is the Korrel8r API root including `/api/v1alpha1` (direct URL or proxy URL). Endpoints used:
   - `POST /graphs/neighbors?rules=true` body `{start, depth?}`
   - `POST /graphs/goals?rules=true` body `{start, goals}`
   - `GET /domains` → `[{name, description?}]`
   - `GET /domain/{domain}/classes` → `[string]`
6. `start` is `{queries: string[], constraint?: {start?: ISO8601, end?: ISO8601, limit?: int}}`.
7. A graph response is `{nodes: [{class, count, queries?: [{query, count, statuses?: [{status, count}]}]}], edges?: [{start, goal, rules?: [{name}]}]}`. Korrel8r may omit or null `nodes`/`edges` when empty.
8. Korrel8r reports errors as a JSON body `{"error": ...}`, possibly with a 2xx status.

### Packaging

9. The module is loaded by Perses via module federation under `/plugins/` (module name `Korrel8r`); public path and dev-server port handling come from upstream's `createConfigForPlugin`.
10. Federation exposes `./Korrel8rDatasource` and `./Korrel8rGraphPanel`. React, ReactDOM, ECharts, Emotion, react-query, react-hook-form, lodash, date-fns(-tz) and the `@perses-dev/*` packages are shared singletons provided by the host (list from upstream).
11. CUE schemas in `korrel8r/schemas/` define the persisted plugin specs; `percli plugin test-schemas` must pass for the `tests/valid` and `tests/invalid` examples. The Go SDK in `korrel8r/sdk/go/` builds the same specs for Dashboard-as-Code and must stay consistent with them.
12. The production build never includes the demo entry point (`demo/`); only setting `KORREL8R_PANEL_ENTRY` (done by `scripts/run-demo.sh`) selects it.

## Configuration Surface

- `korrel8r/package.json` `name` and `perses.plugins` — plugin module identity; schemas are found in `schemas/` by convention.
- Datasource spec — see `what/datasource.md`.
- Panel spec — see `what/graph-panel.md`.
- Environment (scripts only): `KORREL8R_URL` (demo; server base URL *without* `/api/v1alpha1`), `KORREL8R_TEST_URL` (integration test; set by the script), `KORREL8R_PANEL_ENTRY` (alternate panel entry for the rsbuild config; demo only), `PERSES_URL`, `PERSES_IMAGE`, `CONTAINER_ENGINE`, `OPEN_BROWSER`, `PERSES_CLI` (set by `percli plugin start`).

## Constraints

- TypeScript/React plugin, Perses schemas in CUE (`korrel8r/cue.mod/`), and a Go Dashboard-as-Code SDK (`korrel8r/go.mod`). Root tooling files are copies of perses/plugins and are not edited here.
- Perses dependency versions follow perses/plugins (`^0.56.0-beta.4` for `@perses-dev/*`); do not bump them independently. `percli` must match the Perses server.
- Panel callback functions must never be persisted in the panel spec (dashboard JSON).
- Upstream PRs in the plugins stack must add exactly one commit each: each PR branch (perses/plugins PRs 1b, 1c, 3a, 3b) carries its ancestors' commits plus exactly one commit of its own, amended in place when it changes. Never add follow-up commits to a PR branch.
- Demo tooling is deliberately insecure (user's `oc` token in a Perses Secret, `insecureSkipVerify`, unauthenticated Perses). Tokens must never appear on a command line, in files, or in logs; response bodies from the preflight are never printed. None of this may be reused for production.

## Planned Changes

| Ticket        | Summary                                                                                                  |
|---------------|----------------------------------------------------------------------------------------------------------|
| README TODO 1 | Automated end-to-end tests for Perses HTTP proxy and panel (allowlist, auth, CSP/CORS).                  |
| README TODO 3 | Align graph types/validation with the full Korrel8r API schema (node results, rule queries, truncation). |
| README TODO 9 | Contribute the plugin graph machinery upstream (design discussion perses/perses#4814; master plan: `.ai/plans/2026-12-09-graph-model-upstream-design.md`).        |
