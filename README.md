# Korrel8r Perses plugins

Explore Korrel8r's related resources and observability signals in an interactive Perses graph. This prototype provides a **Korrel8r Datasource** and **Korrel8r Graph Panel**.

## Try the demo

Pre-requisites
- On Linux, install Node.js, `oc`, `curl`, and Podman or Docker.
- `percli` matching the demo's Perses server version (currently **v0.55.1**, set by `scripts/start-local-perses.sh`). A mismatched `percli` uses different plugin-registration API routes and fails with `405 Method Not Allowed` or schema errors. See [Development](#development) for installation.
- Logged into an openshift cluster using `oc login`,
- Korrel8r instance running for the cluster (in cluster or external)

```sh
export KORREL8R_URL=https://<korrel8r-host>:<korrel8r-port> # Korrel8r base URL, without /api/v1alpha1
./scripts/run-demo.sh
```

The graph starts with the neighborhood of all ConfigMaps. 

To try another query, select dashboard **Edit** → panel **pencil** → **Query**; choose **Neighbors** or **Goals**, then **Apply** and **Save**. The graph uses the dashboard time range. Expand **JSON response** to inspect the data, or use the adjacent copy button to copy it for pasting elsewhere. Node, edge, and query clicks open a demo dialog that may contain sensitive data.

## Status

**Datasource — prototype:** Supports direct and Perses-proxied requests to Korrel8r `POST /graphs/neighbors` and `POST /graphs/goals` at `/api/v1alpha1`. Requests time out after a per-datasource timeout in seconds (default 30); raise it for deep neighbor searches on slow clusters. Direct HTTP has integration tests; proxy authentication, token lifecycle, CORS, and complete API response types need verification.

**Panel — interactive graph prototype:** A custom Query tab configures neighbor and goal requests. ECharts and Dagre render nodes, routed edges, icons, badges, tooltips, and zoom/pan controls. Optional callbacks supplied by the embedding application handle node, edge, and query actions; the panel does not navigate on its own. The full response and errors are available as JSON. Layout, theme, and icons need refinement.

This repository explores implementation questions before contributing to [perses/plugins](https://github.com/perses/plugins). Its layout was generated with `percli plugin generate` from [Perses](https://github.com/perses/perses). See the TODO below for remaining work.

## Development

This TypeScript/React plugin uses `cue.mod/` for Perses schemas; it has no `go.mod` or Go SDK.

The Perses CLI (`percli`) is required for the `percli plugin` commands below, but not for the npm checks or build. Its version must match the Perses server it talks to (the `@perses-dev/*` dependencies in `package.json` and the demo's Perses server, currently **v0.55.1**), because plugin registration and schema loading use version-specific APIs. With Go 1.27 or newer:

```sh
go install github.com/perses/perses/cmd/percli@v0.55.1 # requires Go >= 1.27
percli plugin --help # check the installed CLI's plugin commands
```

Alternatively, download the prebuilt `percli` binary from the [v0.55.1 release](https://github.com/perses/perses/releases/tag/v0.55.1) — no Go needed. (Building from source requires Go 1.27+; the release binary has no such requirement.)

Run `make all` before committing. It runs type-checking, lint, unit and local Korrel8r integration tests, then builds and validates the plugin. It runs `npm ci` only when `node_modules` is missing or `package.json` or `package-lock.json` has changed since the last `make all` install. If you change Node.js versions or modify dependencies outside of Make, remove `node_modules/.deps-installed` to force a clean install on the next run (or run `make clean`, which also removes build artifacts). The full check needs Go, `curl`, network access, and a compatible `percli`, but no Perses server. To run checks individually:

### Local datasource integration test (no cluster)

Requires Node.js, Go, `curl`, and network access for `go install github.com/korrel8r/korrel8r/cmd/korrel8r@latest`. No Korrel8r checkout or cluster is needed.

```sh
npm ci                   # install dependencies from the lockfile
npm run test:integration  # test the datasource against a local Korrel8r server
```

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
9. Prepare the plugin module for upstream contribution.


Perses documentation: [creating plugins](https://github.com/perses/perses/blob/main/docs/plugins/creation.md); [Prometheus datasource and query plugin example](https://github.com/perses/plugins/tree/main/prometheus).
