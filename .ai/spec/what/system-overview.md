# System Overview

`@korrel8r/korrel8r-perses` is a Perses plugin module named `Korrel8rPerses` (org `korrel8r`). It contributes two plugins to a Perses server: a **Datasource** plugin (`Korrel8rDatasource`) that is a typed client for the Korrel8r REST API, and a **Panel** plugin (`Korrel8rGraphPanel`) that requests a Korrel8r correlation graph for the dashboard time range and renders it as an interactive topology of classes (nodes) and rule links (edges). It is a prototype that explores design questions before contributing to `perses/plugins`.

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

9. The module is loaded by Perses via module federation from asset prefix `/plugins/Korrel8rPerses/`; the runtime public path is `window.PERSES_PLUGIN_ASSETS_PATH || window.PERSES_APP_CONFIG?.api_prefix || ""` + that prefix.
10. Federation exposes `./Korrel8rDatasource` and `./Korrel8rGraphPanel`. React, ReactDOM, MUI, ECharts, Emotion, react-query, react-hook-form, lodash, date-fns(-tz) and all `@perses-dev/*` packages are shared singletons provided by the host.
11. CUE schemas in `schemas/` define the persisted plugin specs; `percli plugin test-schemas` must pass for the `tests/valid` and `tests/invalid` examples.
12. The production build never includes the demo entry point (`demo/`); only `demo/rsbuild.config.ts` selects it.

## Configuration Surface

- `package.json` `perses.moduleName` / `moduleOrg` / `schemasPath` — plugin module identity (`Korrel8rPerses`, `korrel8r`, `schemas`).
- Datasource spec — see `what/datasource.md`.
- Panel spec — see `what/graph-panel.md`.
- Environment (scripts only): `KORREL8R_URL` (demo; server base URL *without* `/api/v1alpha1`), `KORREL8R_TEST_URL` (integration test; set by the script), `KORREL8R_DEV_CONFIG` (alternate rsbuild config for `npm run dev`), `PERSES_URL`, `PERSES_IMAGE`, `CONTAINER_ENGINE`, `OPEN_BROWSER`, `PERSES_CLI` (set by `percli plugin start`).

## Constraints

- TypeScript/React only; Perses schemas in CUE (`cue.mod/`). No Go module or Go SDK in this repo (Go is only used to `go install` tools for tests).
- Perses dependency versions are pinned together (`^0.55.1`); `percli` must match.
- Panel callback functions must never be persisted in the panel spec (dashboard JSON).
- Demo tooling is deliberately insecure (user's `oc` token in a Perses Secret, `insecureSkipVerify`, unauthenticated Perses). Tokens must never appear on a command line, in files, or in logs; response bodies from the preflight are never printed. None of this may be reused for production.

## Planned Changes

| Ticket | Summary |
|---|---|
| README TODO 1 | Automated end-to-end tests for Perses HTTP proxy and panel (allowlist, auth, CSP/CORS). |
| README TODO 3 | Align graph types/validation with the full Korrel8r API schema (node results, rule queries, truncation). |
| README TODO 9 | Prepare the module for upstream contribution to `perses/plugins`. |
