# Build, Packaging, Demo and Tests

## Module Map

| File                                                       | Key Symbols                                                                                                                                  | Responsibility                                                                                                                                                                                |
|------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| `Makefile`                                                 | `all`, `test-sdk`, `test-demo`, `test-integration`, `demo`, `clean`                                                                          | Pre-commit pipeline and repository-only targets. Includes `Makefile.upstream`; sets `GOTOOLCHAIN=auto`.                                                                                       |
| `Makefile.upstream`                                        | `lint-plugins`, `test-schemas-plugins`, `build`, `checklicense`, `checkdocs`, `fmt-docs`, `golangci-lint`, `checkformat-cue`, `tidy-modules` | Copy of perses/plugins' Makefile (`scripts/sync-upstream.sh`).                                                                                                                                |
| `scripts/sync-upstream.sh`                                 |                                                                                                                                              | Copies shared tooling and Go scripts from `$PERSES_PLUGINS` (default `~/src/perses-plugins`).                                                                                                 |
| `korrel8r/rsbuild.config.ts`                               | `createConfig`                                                                                                                               | `createConfigForPlugin` from upstream `rsbuild.shared.ts`: module federation, dist layout `dist/__mf/*`, port 3030. Reads `KORREL8R_PANEL_ENTRY`.                                             |
| `korrel8r/vitest.config.ts`, `korrel8r/src/setup-tests.ts` |                                                                                                                                              | vitest + jsdom from upstream `vitest.shared.ts`; globals (`vi`, `test`) enabled.                                                                                                              |
| `demo/vitest.config.ts`                                    |                                                                                                                                              | Extends the plugin's vitest config to run `demo/*.test.tsx`.                                                                                                                                  |
| `korrel8r/tsconfig*.json`, `demo/tsconfig.json`            |                                                                                                                                              | Type-check src; build declarations; type-check src + demo.                                                                                                                                    |
| `korrel8r/cue.mod/module.cue`                              |                                                                                                                                              | CUE module `github.com/perses/plugins/korrel8r@v0`; deps `shared/cue` and `spec/cue`.                                                                                                         |
| `korrel8r/go.mod`                                          |                                                                                                                                              | Go module of the SDK (`github.com/perses/plugins/korrel8r`).                                                                                                                                  |
| `scripts/test-local-korrel8r.sh`                           |                                                                                                                                              | `go install korrel8r@latest` into a temp dir, run `korrel8r web` on a free port with `testdata/korrel8r`, run the integration test via vitest.                                                |
| `scripts/start-local-perses.sh`                            |                                                                                                                                              | Run a Perses container (`PERSES_IMAGE`, default `persesdev/perses:main-latest`) with dev plugins on, auth off, host networking, `korrel8r/schemas` staged readable.                           |
| `scripts/start-plugin-dev.sh`                              |                                                                                                                                              | `percli login` + `percli plugin start korrel8r` to register the workspace's dev server.                                                                                                       |
| `scripts/run-demo.sh`                                      |                                                                                                                                              | Preflight Korrel8r with `oc` token, start Perses + demo plugin (`KORREL8R_PANEL_ENTRY=../demo/Korrel8rGraphPanelDemo.tsx`), apply project, Secret, proxy datasource, dashboard; open browser. |

## Data Flow

`make all`: `npm ci` (if needed) → `type-check` → `lint` (oxlint incl. React Compiler/Doctor rules) → `format:check` (oxfmt) → `npm run test` (vitest) → `test-demo` → `test-integration` → `test-sdk` (`go test` in `korrel8r/`) → `golangci-lint` → `test-schemas-plugins` (`percli plugin test-schemas`) → `lint-plugins` → `checklicense` → `checkformat-cue` → `checkdocs` (mdox) → `build` (`percli plugin build`, which also runs `npm run build`: rsbuild MF + swc ESM + tsc types; produces `korrel8r/Korrel8r-<version>.tar.gz`).

`checkformat-cue` and `checkdocs` compare against git (`git diff --exit-code`), so they pass only on committed work: commit before running `make all`.

Demo: `run-demo.sh` → `start-local-perses.sh` (bg) → wait for `/api/v1/plugins` → `start-plugin-dev.sh` with `KORREL8R_PANEL_ENTRY` (bg) → wait for `Korrel8rGraphPanel` registration → `percli apply` resources → tail logs until either server exits.

## Key Abstractions

- **Upstream parity:** everything under `korrel8r/` and `docs/korrel8r/` must be shaped so that it can be copied into perses/plugins unchanged; everything else in the repo is local tooling (`decisions/0006-mirror-upstream-layout.md`).
- **One config factory, env-selected entry:** production and demo builds share `createConfig`; only `KORREL8R_PANEL_ENTRY` differs (`decisions/0007-demo-entry-by-environment.md`).
- **Shared singletons** come from upstream's `createConfigForPlugin` and `moduleFederation.shared`; they must match the host Perses app.
- **`PERSES_CLI` hook:** upstream's shared config prints `[PERSES_PLUGIN] ...` for `percli plugin start`.

## Integration Points

| Consumer         | Provider                                 | Mechanism                                                                                |
|------------------|------------------------------------------|------------------------------------------------------------------------------------------|
| Perses server    | built plugin archive / dev server        | `percli plugin build` / `percli plugin start`                                            |
| Integration test | upstream Korrel8r                        | `go install github.com/korrel8r/korrel8r/cmd/korrel8r@latest`, `--unsafe-shared-session` |
| Demo datasource  | Perses HTTPProxy + Secret `Korrel8rAuth` | Bearer token from `oc whoami -t`, `insecureSkipVerify`                                   |

## Implementation Notes

- Toolchain: Node 24 / npm 11 (`.nvmrc`), Go from `go.mod` (needs `GOTOOLCHAIN=auto`), `percli` matching the Perses version, `cue` v0.17 (newer `cue` rewrites `module.cue`), `mdox`, `golangci-lint` v2.14 (v1 fails on Go 1.27 modules).
- The integration test uses `@latest` Korrel8r, so upstream API changes can break `make all` without local changes.
- Korrel8r resolves `mockData` relative to its working directory; the script `cd`s into `testdata/korrel8r`.
- `percli plugin build` writes the tarball into `korrel8r/` (gitignored `*.tar.gz`); `make clean` removes it.
- `make fmt-docs` rewrites every markdown file with mdox (including these specs); `mdox` does not support `!!!` admonitions.
- Scripts pass tokens on stdin only and never print response bodies; preserve this.
