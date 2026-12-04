# Build, Packaging, Demo and Tests

## Module Map

| File | Key Symbols | Responsibility |
|---|---|---|
| `Makefile` | `all`, `demo`, `clean`, `node_modules/.deps-installed` | Pre-commit pipeline; reinstalls deps only when manifests change. |
| `rsbuild.config.ts` | `createConfig`, `assetPrefix` | Module federation (`@module-federation/rsbuild-plugin`), dist layout `dist/__mf/{js,css,font}`, copies `package.json`, `README.md`, `LICENSE`. |
| `demo/rsbuild.config.ts` | | `createConfig("./demo/Korrel8rGraphPanelDemo.tsx")`. |
| `.swcrc`, `.cjs.swcrc`, `tsconfig.build.json` | | Library builds to `dist/lib` (ESM), `dist/lib/cjs`, and type declarations. |
| `tsconfig.json`, `tsconfig.demo.json` | | Type-check src and demo separately. |
| `jest.config.ts`, `src/setup-tests.ts`, `src/test-stubs/` | | jsdom + swc transform; transforms ESM `echarts`/`zrender`; stubs `@perses-dev/components`. |
| `cue.mod/module.cue` | | CUE module `github.com/korrel8r/korrel8r-perses@v0`. |
| `scripts/test-local-korrel8r.sh` | | `go install korrel8r@latest` into a temp dir, run `korrel8r web` on a free port with `testdata/korrel8r`, run the integration test. |
| `scripts/start-local-perses.sh` | | Run Perses container (`PERSES_IMAGE`, default `persesdev/perses:v0.53.0-beta.3`) with dev plugins on, auth off, host networking, schemas staged readable. |
| `scripts/start-plugin-dev.sh` | | `percli login` + `percli plugin start` to register the checkout's dev server. |
| `scripts/run-demo.sh` | | Preflight Korrel8r with `oc` token, start Perses + demo plugin, apply project, Secret, proxy datasource, dashboard; open browser. |

## Data Flow

`make all`: `npm ci` (if needed) → `type-check` → `lint` → `npm test` → `test:integration` → `npm run build` (rsbuild MF + swc cjs/esm + tsc types, concurrently) → `percli plugin test-schemas` → `percli plugin build` (produces `Korrel8rPerses-<version>.tar.gz`).

Demo: `run-demo.sh` → `start-local-perses.sh` (bg) → wait for `/api/v1/plugins` → `KORREL8R_DEV_CONFIG=demo/rsbuild.config.ts start-plugin-dev.sh` (bg) → wait for `Korrel8rGraphPanel` registration → `percli apply` resources → tail logs until either server exits.

## Key Abstractions

- **One config factory, two entries:** production and demo builds share `createConfig`, differing only in the graph panel entry, so the demo can't leak into production.
- **Shared singletons** must match the host Perses app; `@mui/system` and `date-fns-tz` need explicit versions because federation can't infer them.
- **`PERSES_CLI` hook:** when set by `percli plugin start`, the dev server prints `[PERSES_PLUGIN] NAME=... PORT=... PROTOCOL=...` so percli can find the random port (3000–3999).

## Integration Points

| Consumer | Provider | Mechanism |
|---|---|---|
| Perses server | built plugin archive / dev server | `percli plugin build` / `percli plugin start` |
| Integration test | upstream Korrel8r | `go install github.com/korrel8r/korrel8r/cmd/korrel8r@latest`, `--unsafe-shared-session` |
| Demo datasource | Perses HTTPProxy + Secret `Korrel8rAuth` | Bearer token from `oc whoami -t`, `insecureSkipVerify` |

## Implementation Notes

- The integration test uses `@latest` Korrel8r, so upstream API changes can break `make all` without local changes.
- The demo Perses image (`v0.53.0-beta.3`) is older than the `@perses-dev/*` `^0.55.1` dependencies.
- Korrel8r resolves `mockData` relative to its working directory; the script `cd`s into `testdata/korrel8r`.
- `percli plugin build` writes the tarball into the repo root (gitignored `*.tar.gz`); `make clean` removes it.
- Scripts pass tokens on stdin only and never print response bodies; preserve this.
