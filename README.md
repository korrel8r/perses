# Korrel8r Perses plugin

> **⚠ Obsolete — superseded by upstream work.** This repository was a prototype Korrel8r Perses plugin (datasource + graph panel). Its functionality has been rewritten as proper upstream contributions:
>
> | Upstream                                            | Contents                                                                              | Tracking                                                                                     |
> |-----------------------------------------------------|---------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------|
> | [perses/spec](https://github.com/perses/spec)       | `GraphData` query type                                                                | [#149](https://github.com/perses/spec/pull/149) — **merged** 2026-12-17, awaiting release     |
> | [perses/shared](https://github.com/perses/shared)   | Link resolver API; `GraphQuery` plugin support                                        | [#497](https://github.com/perses/shared/pull/497)                                            |
> | [perses/plugins](https://github.com/perses/plugins) | Canvas graph features, `GraphQuery` source, Korrel8r datasource + graph query plugins | [#1004](https://github.com/perses/plugins/pull/1004) and PRs 1c, 3a, 3b (stacked, in review) |
>
> Once those merge and release, use the upstream plugins instead of this repository. See [this discussion](https://github.com/perses/perses/discussions/4814) for background, and `.ai/plans/2026-12-09-graph-model-upstream-design.md` in this repo for the full plan and PR status. The repository is kept for reference and for the live demo below.

Explore Korrel8r's related resources and observability signals in an interactive Perses graph.

This repository is a prototype **Korrel8r perses plugin** including a datasource and a graph panel. The goal is to refactor and contribute to [perses/plugins](https://github.com/perses/plugins). See [this discussion](https://github.com/perses/perses/discussions/4814) for more.

## Layout

The repository is laid out like perses/plugins, so that the plugin can be copied there with little change:

| Path                                 | Contents                                                                                                        |
|--------------------------------------|-----------------------------------------------------------------------------------------------------------------|
| `korrel8r/`                          | The plugin workspace: `src/`, `schemas/` (CUE), `sdk/go/` (Dashboard-as-Code), `cue.mod/`, build configuration. |
| `docs/korrel8r/`, `docs/nav.yaml`    | Plugin documentation and its navigation entry.                                                                  |
| Root tooling files and `scripts/`    | Copied from perses/plugins by `scripts/sync-upstream.sh`. Do not edit them here.                                |
| `demo/`, `testdata/`, `scripts/*.sh` | Local demo and integration-test tooling. Not part of the upstream contribution.                                 |
| `.ai/`, `ARCHITECTURE.md`            | Specifications and architecture notes. Not part of the upstream contribution.                                   |

See [ARCHITECTURE.md](./ARCHITECTURE.md) for how the plugin works and [docs/korrel8r](./docs/korrel8r/README.md) for the plugin documentation.

## Try the demo

Pre-requisites:

- On Linux, install Node.js, `oc`, `curl`, and Podman or Docker.
- `percli` (see [Development](#development)).
- Logged into an OpenShift cluster using `oc login`.
- A Korrel8r instance running for the cluster (in cluster or external).

```sh
export KORREL8R_URL=https://<korrel8r-host>:<korrel8r-port> # Korrel8r base URL, without /api/v1alpha1
./scripts/run-demo.sh
```

The demo starts a local Perses server (the container image is set by `PERSES_IMAGE`, default `persesdev/perses:main-latest`) and registers the plugin with `percli plugin start`. The graph starts with the neighborhood of all ConfigMaps.

To try another query, select dashboard **Edit** → panel **pencil** → **Query**; choose **Neighbors** or **Goals**, then **Apply** and **Save**. The graph uses the dashboard time range. Expand **JSON response** to inspect the data, or use the adjacent copy button to copy it for pasting elsewhere. Node, edge, and query clicks open a demo dialog that may contain sensitive data.

### Live demo of the upstream-style plugins

`~/tmp/perses/demo.sh` serves a standalone page that draws a live Korrel8r graph with the `Korrel8rGraphQuery` plugin and the stock Canvas panel from a [perses/plugins](https://github.com/perses/plugins) checkout. It needs no Perses server, because `GraphQuery` is not in a released Perses yet. See `~/tmp/perses/demo/README.md`.

## Status

**Datasource — prototype:** Supports direct and Perses-proxied requests to Korrel8r `POST /graphs/neighbors` and `POST /graphs/goals` at `/api/v1alpha1`. Requests time out after a per-datasource timeout in seconds (default 60); raise it for deep neighbor searches on slow clusters. Direct HTTP has integration tests; proxy authentication, token lifecycle, CORS, and complete API response types need verification.

**Panel — interactive graph prototype:** A custom Query tab configures neighbor and goal requests. ECharts and Dagre render nodes, routed edges, icons, badges, tooltips, and zoom/pan controls. Optional callbacks supplied by the embedding application handle node, edge, and query actions; the panel does not navigate on its own. The full response and errors are available as JSON. Layout, theme, and icons need refinement.

## Development

Prerequisites: Node.js 24 and npm 11 (see `.nvmrc`), Go 1.27 (`GOTOOLCHAIN=auto` downloads it; the Makefile sets this), `percli`, `cue` v0.17, `mdox` and `golangci-lint` v2.14.

Install `percli` with a version matching the Perses dependencies in `korrel8r/package.json`:

```sh
go install github.com/perses/perses/cmd/percli@v0.55.1
```

A prebuilt binary is also available from the [Perses releases](https://github.com/perses/perses/releases). A mismatched `percli` uses different plugin-registration API routes and fails with `405 Method Not Allowed` or schema errors.

Run `make all` before committing. It runs the same checks as perses/plugins (type-check, lint, format check, unit tests, schema tests, plugin lint, license check, Go SDK tests, docs format, plugin build), plus the demo tests and the local Korrel8r integration test. To run the checks individually:

```sh
npm ci                     # install dependencies from the lockfile
npm run type-check         # TypeScript
npm run lint               # oxlint with the React Compiler and React Doctor rules
npm run format:check       # oxfmt
npm run test               # unit tests (vitest)
make test-schemas-plugins  # CUE schemas, with percli
make test-sdk              # Go SDK tests
make golangci-lint         # Go SDK lint (golangci-lint v2.14)
make checkdocs             # markdown format and links, with mdox
npm run doctor             # full React Doctor scan
```

### Local datasource integration test (no cluster)

Requires Node.js, Go, `curl`, and network access for `go install github.com/korrel8r/korrel8r/cmd/korrel8r@latest`. No Korrel8r checkout or cluster is needed.

```sh
make test-integration
```

### Following perses/plugins

`scripts/sync-upstream.sh [path]` copies the shared tooling (TypeScript, vitest, rsbuild and lint configuration, Go scripts) from a perses/plugins checkout (default `~/src/perses-plugins`). Run it after updating that checkout, then fix whatever breaks.

## TODO

### Before production

1. Add automated end-to-end tests for the Perses HTTP proxy and panel, including endpoint allowlisting, authentication, and CSP/CORS. Current integration tests cover direct HTTP only.
2. Verify proxy-versus-upstream error classification against a real Perses server; forwarded HTTP errors can look identical. Refine messages using observed responses.
3. Align graph types and validation with the Korrel8r API schema, including fields the panel currently only shows in raw JSON (such as node results, rule queries, and graph truncation). Test responses observed from a running Korrel8r server, including empty and partial graphs and error cases; compare the CUE proxy schema with Perses's full HTTPProxy schema.

### Panel and upstream work

4. Replace the datasource-name field with Perses's datasource picker in Settings.
5. Use Perses's native query editor if it gains a graph-specific query type. Until then, keep graph requests in the panel rather than representing them as `TimeSeriesData`.
6. Add keyboard-accessible node and edge actions; clarify how unavailable destinations should appear, and improve layout for large, cyclic, or dense graphs.
7. Connect the existing node, edge, and query callbacks to navigation in the embedding application; keep console-specific URLs out of the Perses panel. Query copying is already supported.
8. Refine theme contrast, typography, badges, and icon mappings; review SVG sources and attribution against the OpenShift console.
9. Contribute the plugin to perses/plugins (design discussion: [perses/perses#4814](https://github.com/perses/perses/discussions/4814)).

Perses documentation: [creating plugins](https://github.com/perses/perses/blob/main/docs/plugins/creation.md); [Prometheus datasource and query plugin example](https://github.com/perses/plugins/tree/main/prometheus).
