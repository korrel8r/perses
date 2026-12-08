# Align korrel8r/perses with perses/plugins, then open upstream PR

> **For agentic workers:** use superpowers:executing-plans (or subagent-driven-development). Steps use `- [ ]` checkboxes.

**Goal:** Make this repo a mirror of the `perses/plugins` layout so the upstream PR is a near-copy of `korrel8r/` + `docs/korrel8r/` plus a few root edits.

**Architecture:** This repo becomes a mini perses/plugins monorepo: upstream shared tooling copied to the root (read-only, synced from upstream), one workspace `korrel8r/` holding the plugin (datasource + graph panel in one package), `docs/korrel8r/` holding docs. Demo, local-korrel8r scripts, testdata and `.ai/` stay at root and are NOT part of the PR.

**Tech Stack:** TypeScript/React, rsbuild module federation, vitest, oxlint/oxfmt, CUE, Go SDK, mdox, echarts 6.1, dagre.

**Spec:** `.ai/spec/` (update as part of Task 9). Upstream reference: `~/src/perses-plugins` (use `tempo/` as the template: datasource + query + panel-like pieces; `tracingganttchart/` for a panel).

## Status (updated)

Tasks 1-9 are done on branch `upstream-align` (see `git log`); `make all` passes. Remaining: Tasks 10 and 11.

Notes for resuming:
- Use Node 24 / npm 11: `export PATH=~/.local/node24/bin:$PATH`; also `~/go/bin` (cue v0.18 installed; upstream pins v0.17.1, newer cue rewrites `module.cue` - revert that if `make tidy-modules` touches it), `GOTOOLCHAIN=auto`.
- `make all` needs a clean git tree (`checkformat-cue`/`checkdocs` diff against git): commit first.
- Task 10 export must copy `korrel8r/` (without `node_modules`, `dist`, `*.tar.gz`, `cue.mod/pkg`), `docs/korrel8r/`, and apply root edits: `package.json` workspaces + lockfile, `docs/nav.yaml` (our copy already has the entry), `.github/CODEOWNERS`, and check `tsconfig.json`/`turbo.json`/README plugin lists. Strip the `KORREL8R_PANEL_ENTRY` line from `korrel8r/rsbuild.config.ts` if desired (ADR 0007).
- Still missing for the PR: a screenshot (`docs/korrel8r/*.png`, then link it in `docs/korrel8r/README.md`), a CODEOWNERS entry, possibly e2e coverage, and the peer-dependency set may be pruned (`@perses-dev/explore`, `@perses-dev/client` are likely unused).
- The demo uses `persesdev/perses:main-latest` (no 0.56 image yet) - pin once released.
- `npm run doctor` has one remaining warning (complexity of `Korrel8rGraphPanelComponent`).
- `percli` installed is v0.55.1; upstream CI uses the same for schema tests.

## Global constraints (from upstream AGENTS.md / PR template)
- Plugin dir `korrel8r`, npm name `@perses-dev/korrel8r-plugin`, MF name `Korrel8r`. Plugin kinds: `Korrel8rDatasource` (Datasource), `Korrel8rGraphPanel` (Panel).
- Apache license header on every new source file (TS, CUE, Go, YAML); `make checklicense` clean.
- No oxlint warnings, no broad suppressions; React Compiler/Doctor rules pass.
- Peer deps match upstream (`^0.56.0-beta.4` for @perses-dev/*, `@perses-dev/spec ^0.4.0-beta.1`, echarts `6.1.0`, react `^18.3.0 || ^19.0.0`). Don't bump versions; use the same version string as other plugins (`0.1.0-beta.1` style — copy convention).
- Don't edit generated output (`dist/`, `cue.mod/pkg/`).
- PR title `[FEATURE] Korrel8r: add datasource and correlation graph panel`; commits DCO signed (`git commit -s`).
- Keep the Korrel8r REST contract (`/api/v1alpha1`) and serialized spec field names unchanged unless noted.

## Review focus
- Peer-dep versions resolving under 0.56 (we are on 0.55.1 now): API breaks in `@perses-dev/plugin-system` / `components`.
- Module-federation `shared` config differing from upstream (we pin react 18.2.0, use @mui; upstream uses `^18.3.0 || ^19.0.0`) → runtime double-React / theme breakage in real Perses.
- Jest→vitest semantic differences (timers, `jest.mock` hoisting, jsdom, ESM mocks).
- Go SDK and CUE schema out of sync with TS spec types.
- Docs failing `mdox` link validation.

## File structure (target)

```
<repo root>
  package.json              # workspaces: ["korrel8r"], scripts copied from upstream (lint, type-check, test, format:check, build)
  tsconfig.base.json  rsbuild.shared.ts  vitest.shared.ts  vitest.setup.ts  turbo.json
  .oxlintrc.json  .oxfmtrc.json  .swcrc  .nvmrc  .mdox.validate.yaml  go.mod  Makefile (upstream + our extra targets)
  scripts/   # upstream lint-plugins, test-schemas-plugins, build-plugins, ... (copied) + our local-dev scripts
  korrel8r/
    package.json  README.md  rsbuild.config.ts  vitest.config.ts  tsconfig.json  tsconfig.build.json
    go.mod go.sum  cue.mod/module.cue
    schemas/datasource/{korrel8r.cue,tests/valid/*.json}
    schemas/korrel8r-graph-panel/{*.cue,tests/valid/*.json}   # follow tempo/tracingganttchart naming
    sdk/go/datasource/{datasource.go,options.go}  sdk/go/panel/{panel.go,options.go}
    src/{index.ts,index-federation.ts,bootstrap.tsx,getPluginModule.ts,env.d.ts,setup-tests.ts,...}
    src/plugins/korrel8r-datasource/...   src/plugins/korrel8r-graph-panel/...   src/components/ src/model/
  docs/korrel8r/{README.md,model.md,go-sdk/{datasource.md,panel.md}}   + entry in docs/nav.yaml
  demo/ testdata/ .ai/ ARCHITECTURE.md  (ours; demo imports from korrel8r/)
```

## Tasks

### Task 1: Copy upstream shared tooling to root
- [X] Branch `upstream-align`. Copy from `~/src/perses-plugins`: `tsconfig.base.json rsbuild.shared.ts vitest.shared.ts vitest.setup.ts turbo.json .oxlintrc.json .oxfmtrc.json .swcrc .nvmrc .mdox.validate.yaml go.mod` and `scripts/{lint-plugins,test-schemas-plugins,tidy-modules,build-plugins,golangci-lint}`, upstream root `package.json` trimmed to `workspaces: ["korrel8r"]`.
- [X] Add `scripts/sync-upstream.sh` that re-copies these files from `$PERSES_PLUGINS` (default `~/src/perses-plugins`) so we can track upstream.
- [X] Remove `.eslintrc.js`, `jest.config.ts`, `.cjs.swcrc`, old `rsbuild.config.ts`, `tsconfig*.json` at root (after Task 2 moves them).
- Verify: `npm install` at root succeeds; commit.

### Task 2: Move plugin into `korrel8r/` workspace (mechanical, no behavior change)
- [X] `git mv src schemas cue.mod korrel8r/`; keep `demo/`, `testdata/`, `scripts/*.sh` at root and fix their paths.
- [X] Rename dirs to upstream style: `src/datasources/korrel8r-datasource` → `src/plugins/korrel8r-datasource`, `src/panels/korrel8r-graph-panel` → `src/plugins/korrel8r-graph-panel` (decide against tempo's `plugins/` layout once checked); schemas to `schemas/datasource` + `schemas/korrel8r-graph-panel`.
- [X] Write `korrel8r/package.json` modelled on `tempo/package.json`: `perses.plugins` list (Datasource + Panel), `files`, peerDeps, deps (`@dagrejs/dagre`, fontawesome, patternfly icons, `react-compiler-runtime`), scripts `build/build-mf/build:esm/build:types/lint/test/type-check`.
- [X] Write `korrel8r/{tsconfig.json,tsconfig.build.json,vitest.config.ts,rsbuild.config.ts}` copying tempo; `rsbuild.config.ts` uses `createConfigForPlugin({name:'Korrel8r', moduleFederation:{exposes:{'./Korrel8rDatasource':…,'./Korrel8rGraphPanel':…}}})` with upstream's shared list; drop our custom `shared`/`getPublicPath`/random-port code. Pick a unique dev port.
- [X] Add `src/bootstrap.tsx` if upstream pattern needs it; `README.md` per tempo template.
- Verify: `npm run type-check -w korrel8r` (expect failures until Task 3/4 – fix import paths only).

### Task 3: Upgrade to Perses 0.56 and upstream stack
- [X] Peer deps as in Global constraints; `npm install`; fix API breaks. Run `npm run type-check -w korrel8r`.
- [X] Drop `@mui` / `react-router-dom` shared overrides and `echarts` override if upstream-provided.
- Verify: type-check green; commit.

### Task 4: jest → vitest, eslint/prettier → oxlint/oxfmt
- [X] Convert all `*.test.ts(x)` (`jest.fn/mock/spyOn` → `vi.*`, `import {describe,it,expect,vi} from 'vitest'`), delete `test-stubs/` if vitest.shared covers style mocks, point `setupFiles` at `src/setup-tests.ts`.
- [X] Move `Korrel8rDatasource.integration.test.ts` to run under vitest gated by env `KORREL8R_URL` (skipped by default); our `scripts/test-local-korrel8r.sh` sets it. Not part of PR unless it skips cleanly (it must).
- [X] `npm run lint -w korrel8r` zero warnings; `npm run format:check`; `npm run doctor`.
- Verify: `npm run test -w korrel8r` all pass; commit.

### Task 5: Schemas + percli/CUE tests in upstream layout
- [X] Add license headers; `schemas/**/tests/valid/*.json` (+ `invalid` cases where useful) per tempo layout; `go.mod` module `github.com/perses/plugins/korrel8r`.
- Verify: `make test-schemas-plugins` (upstream script) and `make lint-plugins` pass.

### Task 6: Go SDK
- [X] `sdk/go/datasource` (URL/proxy options → Korrel8rDatasource spec) and `sdk/go/panel` (query/goals/options builders) following `tempo/sdk/go` + `tracingganttchart/sdk/go`; unit tests in Go matching other plugins.
- Verify: `go test ./korrel8r/...`, `make golangci-lint`.

### Task 7: Docs
- [X] Create `docs/korrel8r/README.md` (front-matter `tags: [datasource, panel]`), `model.md`, `go-sdk/*.md` modelled on `docs/tempo`; add Datasources and Panels entries to `docs/nav.yaml`.
- [X] Fold relevant `ARCHITECTURE.md`/README content into plugin README; keep `ARCHITECTURE.md` only at root.
- Verify: `make checkdocs` (needs `mdox`) clean.

### Task 8: Root Makefile / dev workflow
- [X] Root `Makefile`: upstream targets + our `all` (type-check, lint, test, test:integration, build, test-schemas-plugins, build-plugins) and `demo`. Update `scripts/*.sh`, `demo/` and `README.md` for new paths. `make all` green.

### Task 9: Specs and CI hygiene
- [X] Update `.ai/spec/how/project-structure.md`, `build-and-test.md`, `AGENTS.md` for the new layout, and add an ADR `decisions/NNNN-mirror-upstream-layout.md` (incl. how to sync, what's excluded from PR).
- [X] Run `verify` skill against spec.

### Task 10: Dry-run PR on a perses/plugins fork branch
- [ ] In `~/src/perses-plugins` (fork remote, branch `feat/korrel8r`): `scripts/export-to-upstream.sh` copies `korrel8r/`, `docs/korrel8r/`, and applies root edits (`package.json` workspaces, `docs/nav.yaml`, `.github/CODEOWNERS`, `README` plugin list if any, `turbo`/`tsconfig` refs if any).
- [ ] Run full upstream checks there: `npm ci && npm run lint && npm run format:check && npm run type-check && npm run test`, `make test-schemas-plugins lint-plugins checklicense checkdocs build test`; manual `percli plugin start korrel8r` against a local Perses with `enable_dev`.
- [ ] Take screenshots; `git commit -s`; fill `.github/pull_request_template.md`; link discussion https://github.com/perses/perses/discussions/4814; open PR (draft first). Note in PR: panel calls datasource directly; integration model open per discussion.

### Task 11: Post-PR
- [ ] Keep developing here; re-export on review feedback until merged, then switch this repo to a downstream demo/test harness.
