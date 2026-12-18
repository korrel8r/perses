# PR 2: GraphData and GraphQuery (perses/spec + perses/shared) Implementation Plan

> **For agentic workers:** use superpowers:executing-plans or subagent-driven-development. Steps use `- [ ]` checkboxes.

**Goal:** Add a generic `GraphQuery` query type to Perses so any datasource can feed a graph panel, following the merged JsonQuery precedent exactly.

**Master design:** `.ai/plans/2026-12-09-graph-model-upstream-design.md` ("Layer 3 — PR 2"). This plan is the executable breakdown.

**Scope (confirmed by maintainer, discussion 4814 comment 20315631):** `perses/spec` + `perses/shared` only. **No `perses/perses` change**: it consumes the Kind enum from spec (perses/perses#4326) and validates queries generically.

## Precedent: JsonQuery (what a new query type touches)

| Repo | PR | Files |
|------|----|-------|
| perses/spec | #70 (merged 2026-08-17, 5 files, +34/-4) | `ts/src/dashboard/query-type/json-data.ts` (new type); `query-type/index.ts` (export); `query-type/query.ts` (`QueryType.JsonQuery`, add to `isValidQueryPluginType` list); `go/plugin/plugin.go` (`KindJsonQuery`, `KindMap`, `Kind.IsQuery()`); `cue/plugin/plugin_go_gen.cue` (generated `#KindJsonQuery`, in the `#Kind` union and constants) |
| perses/shared | #249 (merged 2026-08-25) | `plugin-system/src/model/json-queries.ts` (`JsonQueryPlugin`, `JsonQueryContext`) + export in `model/index.ts` + `SupportedPlugins.JsonQuery` in `model/plugins.ts`; `runtime/json-queries.ts` (`useJsonQueries`, `JsonQueryDefinition`) + export in `runtime/index.ts`; `DataQueriesProvider.tsx` (filter by kind, results, `refetchAll`, merged results, memo deps); `DataQueriesProvider.test.tsx` (mock + test); `test/mock-data.ts` (`MOCK_JSON_DATA`); version bumps (`@perses-dev/spec` in package.json files, `PluginRuntime.tsx` module-federation shared version, `cue.mod/module.cue`, lockfile) |
| perses/plugins | #770 (merged 2026-09-21) | new plugin; and the consuming panel (`table/src/Table.ts`: `supportedQueryTypes: ['TimeSeriesQuery', 'JsonQuery']`) — this is our PR 3 shape |

The spec change is deliberately tiny (data type + kind). Unlike JsonQuery, GraphData also brings `GraphStatus`, `GraphBadge` and `GraphMenuItem`.

## Decisions to settle before coding

- **No fabricated ids (decided 2026-12-11).** `GraphMenuItem` has no `id`; `GraphDataEdge.id` is optional; only `GraphDataNode.id` is required (edges refer to it). Also removed `LinkableItem.id` from shared#497.
- **`GraphStatus`, not `ItemStatus`** in spec ("Item" adds nothing). Canvas keeps `ItemStatus` until PR 3 switches it to the spec types.
- **`url` added to `GraphDataNode`** (decided 2026-12-14, superseding the design doc's earlier exclusion of `url`): two linking styles are wanted — a source that can compute a URL at graph construction ships it in `url` (no host needed); URLs that need host context go through `attributes` + the link resolver. Canvas's existing precedence reconciles them (resolver wins, both sanitized). Edges carry no `url` (edge linking descoped in 1c).
- **`kind` dropped from `GraphDataNode`** (decided 2026-12-11; Canvas derives the node shape from `icon`). **`GraphMetadata` extends `BaseMetadata` with an open index signature**, and `GraphData.metadata?: GraphMetadata` (as implemented 2026-12-11; follows the `JsonMetadata` precedent).

- **`GraphBadge`, `GraphMenu`, `GraphMenuItem`, `GraphStatus` move to spec** (design doc). Today Canvas defines them locally (PR 1b, perses/plugins#1004: `canvas/src/model.ts`). Spec's copies must be field-identical so Canvas can later import them. Do **not** change PR 1b while it is in review; switching Canvas to the spec types happens in PR 3.
- **Shape drift check:** the posted RFC comment (discussion 4814, comment 20271404) still shows the *earlier* `GraphData` (`category`, `value`, `emphasis`, `disabled`, `bidirectional`, edge `status`). The design doc and PR 1b dropped those. Align the comment with the design doc (see Task 6) before PR 2 is opened, so reviewers see one shape.
- **Kind name:** `GraphQuery` (follows `JsonQuery`). Query plugin interface method: `getGraphData`.
- **Go side:** JsonData had no Go type; GraphData needs none either (only the Kind).
- **Release ordering:** shared consumes spec via a *published* version (JsonQuery shared#249 bumped spec to a new beta). PR 2-shared waits on the spec PR merging and a spec release; open both cross-linked, mark shared as draft until then.

## Global constraints

- Conventions: `~/src/perses-plugins/AGENTS.md`/`STYLEGUIDE.md` and each repo's own `AGENTS.md`/`CONTRIBUTING.md` (read first). Apache header on every new file; DCO sign-off (`git commit -s`); title `[FEATURE] ...`; no unrelated version bumps.
- No source-specific vocabulary (Korrel8r, class, domain, rule, neighbour, goal, correlation) anywhere in either PR.
- Every field except `id`/`source`/`target` is optional.
- Both PRs link the discussion and each other.

## Tasks

### Task 1: Prepare clones (DONE 2026-12-14; shared branch created)
- [x] `~/src/perses-spec` cloned from perses/spec (`origin` is upstream directly; **no fork remote yet** — run `gh repo fork perses/spec --remote=false` and add it as `alanconway` when ready to push, Task 4).
- [x] Findings: only `ts/.../query-type/{index,query,json-data}.ts`, `go/plugin/plugin.go` and generated `cue/plugin/plugin_go_gen.cue` mention query kinds — no Zod schema, no Java, no other test lists them (same 5 files as spec#70). Release is a separate maintainer step (`RELEASE.md`: version bump in `ts/package.json` + `java/pom.xml`), not part of our PR.
- [x] Toolchain: spec CI pins **cue v0.18.0** (language version v0.18.0), unlike perses/plugins (v0.17.1). Installed side by side: `export PATH=$HOME/.local/cue-0.18/bin:$PATH GOTOOLCHAIN=auto` for spec work; do not put it on PATH for perses-plugins. TS: `export PATH=$HOME/.local/node24/bin:$PATH`, run from `ts/`.
- [x] Baseline on `main` (c6f3161): `make checkformat go-test cue-eval cue-test` pass; `make cue-gen` yields zero diff; `npm ci && npm run lint|type-check|test` pass (lint: 1 existing warning in `src/schema/panel.test.ts`). Full gate for Task 2: the above plus `make checkunused checkstyle` and `npm run format:check build`.
- [x] `~/src/perses-shared`: new branch off `main` (not off `perses/link-resolver-0`, so PR 1a stays independent), e.g. `perses/graph-query-0`. — done: `perses/graph-query-0` off `main`@`8379b2b9`

### Task 2: perses/spec — GraphData type and kind — **DONE 2026-12-11; PR perses/spec#149 MERGED 2026-12-17 as `d393898`** (rebase merge onto `main`; content identical to our `5b604330` — verified by empty diff; pushed 2026-12-15 from branch `perses/graph-query-0`, full gate re-verified 2026-12-15 before pushing; the branch is now at the merge commit and can be deleted)
**Files:** `ts/src/dashboard/query-type/graph-data.ts` (new), `.../index.ts`, `.../query.ts`, `go/plugin/plugin.go`, `cue/plugin/plugin_go_gen.cue` (generated).
- [x] Define in `graph-data.ts` (shape from the design doc; copy `GraphStatus`/`GraphBadge`/`GraphMenuItem` field-for-field from `canvas/src/model.ts` in perses/plugins#1004):
  `GraphStatus = 'ok' | 'info' | 'warning' | 'error'`; `GraphBadge` (`text`, `status?`); `GraphMenu` (`title?`, `items`); `GraphMenuItem` (`label`, `badges?`, `url?`, `attributes?`); `GraphDataNode` (`id`, `label?`, `icon?`, `status?`, `badges?`, `tooltip?`, `menu?: Menu`, `attributes?`); `GraphDataEdge` (`id?`, `source`, `target`, `label?`, `tooltip?`, `attributes?`); `GraphData { nodes; edges; metadata? }` — decide on `metadata?: BaseMetadata` (other query data types carry it; see `base-metadata.ts`) and mirror what `TimeSeriesData`/`LogData` do.
- [x] Export from `index.ts`; add `GraphQuery: GraphData` to `QueryType` and `'GraphQuery'` to the `isValidQueryPluginType` list in `query.ts`.
- [x] Go: `KindGraphQuery Kind = "GraphQuery"`, `KindMap`, `Kind.IsQuery()`; regenerate CUE.
- [x] Tests: JsonQuery added none, so neither does GraphQuery (verified against the spec test layout).
- [x] Verify: spec's full check target (TS build/lint/test, Go test, CUE up to date) on the branch before pushing. — done 2026-12-15 (full gate green)
- [x] Commit `-s`; open PR `[FEATURE] Add GraphData query type`. — opened 2026-12-15 as perses/spec#149, **merged 2026-12-17**
### Task 3: perses/shared — GraphQueryPlugin and runtime — **implementation DONE 2026-12-14** (branch `perses/graph-query-0` @ `0d8ee5ec`; verified: plugin-system lint/type-check/format/test 236/236/build + `make checklicense` pass; repo-wide test 6/6 workspaces green; the `dashboards` type-check failure pre-exists on `main` with the local spec tarball — spec-main drift vs the pinned beta, unrelated to this change; **not pushed**). Remaining: the spec version bump and opening the PR, blocked on a spec release **containing the merged perses/spec#149** — the latest release v0.4.0-beta.2 (2026-12-15) predates the 2026-12-17 merge, so wait for the next release.
**Files:** `plugin-system/src/model/graph-queries.ts` (new) + `model/index.ts` + `model/plugins.ts`; `src/runtime/graph-queries.ts` (new) + `runtime/index.ts`; `runtime/DataQueriesProvider/DataQueriesProvider.tsx` + `.test.tsx`; `src/test/mock-data.ts`.
- [x] Model: `GraphQueryContext { timeRange; variableState; datasourceStore }` (decided: `absoluteTimeRange` included, LogQuery-style, no `refreshKey`) — **decide**: JsonQuery omitted time range as "not time-range dependent"; a graph (e.g. correlation) query may be. Prefer including `absoluteTimeRange` (as `LogQueryContext` does) and make it optional-to-use. `GraphQueryPlugin<Spec> extends Plugin<Spec> { getGraphData(spec, ctx, abortSignal?): Promise<GraphData>; dependsOn?(spec, ctx) }`; add `GraphQuery: GraphQueryPlugin` to `SupportedPlugins`.
- [x] Runtime: `useGraphQueries(definitions)` modelled on `useJsonQueries` (query key `['query','GraphQuery',definition, timeRange, variableValues]`, same refetch/stale options); export `GraphQueryDefinition`.
- [x] `DataQueriesProvider`: filter `kind === 'GraphQuery'`, call `useGraphQueries`, add to `refetchAll`, merged results and memo deps.
- [x] Tests: `MOCK_GRAPH_DATA`; `vi.mock('../graph-queries', …)` (also in the usage-metrics test file); "should return the correct data for GraphQuery" mirroring the JsonQuery test.
- [ ] Bump `@perses-dev/spec` dependency (all `package.json`s that pin it, `PluginRuntime.tsx` shared version + `requiredVersion`, `cue.mod/module.cue`, lockfile) to the spec release containing Task 2 — **blocked until released**; develop against a local `npm link`/file dependency meanwhile and revert before pushing. (Currently developing against a tarball of the spec branch installed with `--no-save`; package.json/lockfile are untouched — run `npm ci` before pushing.)
- Verify: `npm run lint && npm run format:check && npm run type-check && npm run test && npm run build`, `make checklicense`. — done 2026-12-14 except the pre-existing `dashboards` type-check failure noted above
- Commit `-s`; open PR `[FEATURE] Add GraphQuery support` (draft until the spec release). — committed `0d8ee5ec`; PR NOT opened (push-nothing instruction)

### Task 4: Cross-link and open
- [x] Open spec PR first; shared PR (draft) cites it; both cite discussion 4814 and JsonQuery precedent (spec#70, shared#249). State plainly: "no perses/perses changes needed (perses/perses#4326)". — spec PR perses/spec#149 opened 2026-12-15, **merged 2026-12-17**; shared PR still to be opened (draft) citing #149 once a spec release containing it exists
- [x] Reply in the discussion with the two PR links. — done 2026-12-15 (comment 20429196 links spec#149; comment 20327216 links shared#497 and the plugins PRs); link the shared PR when it opens

### Task 5: Update master design and spec
- [x] Mark PR 2 progress in the design doc status block; keep README TODO 5 / `graph-panel.md` Planned Changes row in sync. — done 2026-12-17 (spec merge synced; shared PR row still pending)

### Task 6: Fix the stale shape in the discussion comment — **DONE 2026-12-11** (comment 20271404 was edited; its `GraphData` snippet and edit note now match the implemented shape, including `metadata?: BaseMetadata`, dropped fields, edge `tooltip`, and no ids)
- [x] Update discussion comment 20271404 so its `GraphData` interfaces match the design doc (drop `category`, `value`, `emphasis`, `disabled*`, `bidirectional`, edge `status`; add node `kind`, edge `tooltip`); this also makes the dropped fields' removal visible to the maintainer who endorsed the earlier decoration list. Do this **before** Task 4.

## Review focus
- `GraphData` field-for-field agreement with Canvas's `NodeSpec`/`EdgeSpec` (so PR 3's mapping is a plain copy).
- `useGraphQueries` memo/query-key stability (variables and time range).
- Time-range handling: is it correct for graph sources to see `absoluteTimeRange`?
- Bad kind handling: unknown query kinds still rejected by `isValidQueryPluginType`.
