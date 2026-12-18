# PR 3b: Korrel8r plugins Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new `korrel8r` workspace in `perses/plugins` with a `Korrel8rDatasource` and a
`Korrel8rGraphQuery` plugin, so Korrel8r correlation graphs render through PR 3a's stock Canvas
`GraphQuery` source with no panel-owned fetch/convert logic.

**Architecture:** One workspace, two plugins, structured like `tempo/` (not `json/`'s flatter
single-plugin shape — `tempo` is the closer precedent because it is also one datasource + one query
plugin pair): shared HTTP/model code in `src/model/`, each plugin under `src/plugins/`. The query
plugin's `getGraphData` ports `toTopologyGraph.ts`'s conversion rules onto `GraphData` instead of the
prototype's `TopologyGraph`, using Canvas's icon registry and folding structured error notices into
one message (Perses's generic `ErrorAlert` renders only `Error.message`).

**Tech Stack:** TypeScript, React, Vitest, CUE, Go (SDK), `@perses-dev/spec`, `@perses-dev/plugin-system`.

**Spec:** `.ai/plans/2026-12-14-pr3b-korrel8r-plugins-design.md` (design doc this plan implements);
master design `.ai/plans/2026-12-09-graph-model-upstream-design.md` ("Layer 4"); behavioral spec
`.ai/spec/what/graph-panel.md` (rules 6, 10–33, referenced throughout).

**Repo:** `github.com/perses/plugins`, clone at `~/src/perses-plugins`, branched off PR 3a's tip
(create `korrel8r-0` or similar off the PR 3a branch once PR 3a's tasks are complete). This
repository (`korrel8r/perses`) is **not modified** — it is read-only reference material; every file
path in this plan is under `~/src/perses-plugins/korrel8r/` unless stated otherwise.

**Depends on:** PR 3a complete (Canvas must render a `GraphQuery` result) and PR 2 released, for the
real dependency. Development and testing happen now against local tarballs: `~/src/perses-spec`
`main` @ `d393898` (perses/spec#149 merged; branch `perses/graph-query-0` is at the same commit), `~/src/perses-shared` `perses/graph-query-0` @ `0d8ee5ec`, same
`npm pack` + `npm install -w korrel8r ... --no-save` technique as PR 2/3a. `getGraphData` is also
exercised against the live snoflake cluster via `mcp__korrel8r` (Task 9) — development-time only, not
a CI test.

**Plan-level refinement of the design's workspace layout:** the design doc's sketch (nested
`datasources/korrel8r-datasource/`, `queries/korrel8r-graph-query/`) was illustrative. This plan
instead follows `tempo/`'s real, validated layout exactly (`tempo/src/model/`,
`tempo/src/plugins/tempo-datasource.tsx`, `tempo/src/plugins/tempo-trace-query/`,
`tempo/schemas/datasource/`, `tempo/schemas/tempo-trace-query/`, `tempo/sdk/go/{datasource,query}/`)
— same two-plugin shape the design approved, more precise file paths. See each task's Files list.

## Status (2026-12-15; updated 2026-12-16)

**2026-12-16 — icon mapping expanded (decided in-session):** the full class list from the old panel
plus `k8s:Job`, rbac (Role/ClusterRole/RoleBinding/ClusterRoleBinding), `NetworkPolicy`, CRD and
kubevirt VM/VMI is now mapped (see the Task 4 table). Five new icons went into the Canvas registry
via PR 3a: `Briefcase`, `RecordCircleOutline`, `FormatListChecks` (Event, matching `faListCheck`),
`DotsHexagon`, `HexagonMultipleOutline`. Roles use `Security` and RoleBindings `Lock`, shared with
their cluster-scoped counterparts; PV/PVC use `RecordCircleOutline`/`CircleOutline` to restore the
old panel's dotted/solid-circle distinction. Also renamed spec types
(`GraphStatus`/`GraphBadge`/`GraphMenu`/`GraphMenuItem`) throughout canvas and korrel8r to match
perses/spec#149. Each PR branch still adds exactly one commit (upstream requirement, spec
`what/system-overview.md` Constraints); heads after the 2026-12-17 rebase onto the new 1b tip
`946d9f3c`: 3a `333bfa29`, 3b `00a3c46a` (canvas 342/342, korrel8r 160 pass/3 skip, checks clean).

**Implemented** on `perses/korrel8r-0` (off `perses/graphquery-source-0` @ `aca53fbe`, in
`~/src/perses-plugins`), a single squashed commit `f357d713`; korrel8r suite 141 passed / 3 skipped (live integration), repo-wide lint/format/type-check/test,
`make checkformat-cue`/`checklicense`/`checkdocs`, schema tests and `npm run build-mf -w korrel8r` pass.
`make golangci-lint` and `percli plugin test-schemas` need the unreleased `perses/spec` (`KindGraphQuery`)
and pass only with a local `replace github.com/perses/spec` (not committed) and a percli built against it.
Tasks 7 and 8 were committed together (the plugin imports its editor). Not pushed; PR blocked on PR 3a
and the PR 2 releases. Deviations are in the ledger summary of the implementing session: no CI workflow
edits (workflows do not list plugins); node-level severity tally in the node tooltip rather than extra
badges; prototype icon keys for CronJob/DaemonSet/StatefulSet lacked the API group and are corrected.
A local-only live browser demo lives in this repository: `demo/live/`, `scripts/run-live-demo.sh`.

## Global Constraints

- Conventions: `perses/plugins` `AGENTS.md`/`STYLEGUIDE.md`; Apache header on every new source file;
  DCO sign-off (`git commit -s`); no Oxlint suppressions; oxfmt formatting, single quotes, 120
  columns, explicit return types; no version bumps beyond the `@perses-dev/spec`/
  `@perses-dev/plugin-system` bump this PR needs once released (not part of this plan — tarballs are
  `--no-save`).
- No Korrel8r query/response behavior regresses versus today's `korrel8r-datasource`/
  `korrel8r-graph-panel`: proxy support, per-request timeout (`DEFAULT_REQUEST_TIMEOUT_SECONDS`),
  `Korrel8rHTTPError`/`Korrel8rResponseError`, response validation (`isGraph`), the 503 "Application
  is not available" special case.
- `getGraphData` depends only on the datasource client and `GraphData`/spec types — no Perses UI,
  ECharts, or PatternFly imports in it or in `nodeIcon.ts`/`graphError.ts`/`k8sClass.ts`.
- Node/edge ordering: preserve server response order; do not sort (Canvas's layout sorts by id
  itself).
- Copy-to-clipboard is not implemented anywhere (menu entries are link-only or inert).
- `unavailableReason` does not exist in this codebase; nothing references it.

## Review Focus

- A Korrel8r node whose class has **more than one query, not already sorted by count** (e.g. the
  queries arrive `[2, 9, 5]`) — does the conversion stably sort by count descending itself
  (`[9, 5, 2]`) before deriving the badge/`attributes`/menu order, rather than trusting Korrel8r's
  own ordering (decided 2026-12-15: Korrel8r returns highest-count-first today, but that is not a
  documented contract, so the conversion must not rely on it). The badge must read `'9/16'` (highest
  count over the sum), `attributes.query` must be the count-9 query's string, and the menu's top entry
  must be that same query — not whichever happened to arrive first on the wire. And does the node's
  `status` reflect the **worst** severity across all its queries, not just the sorted-first one's.
- A **repeated edge pair** (two or more `{start, goal}` entries for the same classes, e.g. two rule
  names between Pod and Alert) — are the rule names merged into **one** `GraphDataEdge` with a
  joined label, not two separate edges (rule 27), since `GraphData` does not forbid two edges for one
  pair and the conversion must actively merge, not just pass through.
- An **HTTP 503 "Application is not available"** response body (the OpenShift router's own HTML
  error page, not Korrel8r's) — does `getGraphData`'s error mapping still produce the distinct
  "Korrel8r is unavailable" message (rule 13), not the generic 5xx advice sentence, since this is the
  one case the generic-error-message folding must special-case correctly to stay useful.
- `startQuery` set but **not a valid `domain:class:selector`** (fails `validQuery`, as opposed to
  merely empty) — does `getGraphData` treat this the same as "unconfigured" (empty `GraphData`, no
  request, console error) rather than sending a malformed request to Korrel8r and surfacing a
  confusing server-side error.
- `mode: 'goals'` with a **goal class string that doesn't parse to any class** (e.g. blank/whitespace
  goals string) — does it collapse to the same "no goals" unconfigured case as an empty `goals`
  field, not a request with an empty goals array sent to the server.

---

### Task 1: Scaffold the `korrel8r` workspace

**Files (new, modeled file-for-file on `json/` and `tempo/`'s scaffolding):**
- `korrel8r/package.json` (name `@perses-dev/korrel8r-plugin`, peer deps `@perses-dev/client`,
  `@perses-dev/plugin-system`, `@perses-dev/spec` matching `tempo/package.json`'s version ranges;
  `react-compiler-runtime` dep if `tempo`/`json` use it)
- `korrel8r/tsconfig.json`, `korrel8r/tsconfig.build.json`
- `korrel8r/rsbuild.config.ts` (copy `tempo/rsbuild.config.ts`, rename the module-federation entry)
- `korrel8r/vitest.config.ts` (copy `tempo/vitest.config.ts`)
- `korrel8r/src/bootstrap.tsx`, `korrel8r/src/env.d.ts`, `korrel8r/src/getPluginModule.ts`,
  `korrel8r/src/index-federation.ts`, `korrel8r/src/setup-tests.ts` (copy `tempo/src/`'s equivalents,
  renaming the plugin module identifiers)
- `korrel8r/src/index.ts` (placeholder: empty export; Tasks 2 and 7 add the real plugin exports)
- `korrel8r/go.mod`, `korrel8r/go.sum` (module `github.com/perses/plugins/korrel8r`, same Go version
  and `github.com/perses/spec` dependency as `tempo/go.mod`)
- `korrel8r/cue.mod/module.cue` (copy `tempo/cue.mod/module.cue`, rename the module path)
- `korrel8r/README.md` (brief: datasource + query plugin for Korrel8r correlation graphs)
- Modify: `.github/workflows/ci.yml`, `.github/workflows/cue.yml` (add `korrel8r` wherever `tempo`/
  `json` are listed as a matrix entry or path filter — grep both files for `tempo` to find every
  line that needs a `korrel8r` counterpart)

**Interfaces:** Produces: an installable, buildable, empty workspace — Tasks 2+ add real plugins to
it. No test in this task; verification is the build/type-check below.

- [ ] **Step 1: Create every file in the Files list**, diffing against `tempo/`'s equivalents and
  renaming identifiers (`Tempo`/`tempo` → `Korrel8r`/`korrel8r`, package name, module-federation
  entry name, Go module path, CUE module path).

- [ ] **Step 2: Install and verify the empty workspace builds**

Run: `npm install` (root, to register the new workspace) `&& npm run type-check -w korrel8r && npm run lint -w korrel8r && npm run test -w korrel8r`
Expected: all PASS (type-check/lint pass trivially on the placeholder `index.ts`; `test` passes with
zero test files, or reports "no test files found" — not a failure).

- [ ] **Step 3: Verify Go and CUE scaffolding**

Run: `cd korrel8r && go build ./... ` (expect PASS, trivially — no `.go` files yet beyond `go.mod`
is fine, or add an empty `sdk/go/doc.go` package comment if `go build` requires at least one file)
`&& cd .. && make checkformat-cue` (restricted to `korrel8r/cue.mod/module.cue` — expect PASS)

- [ ] **Step 4: Commit**

```bash
git add korrel8r .github/workflows/ci.yml .github/workflows/cue.yml
git commit -s -m "feat(korrel8r): scaffold the korrel8r plugin workspace"
```

---

### Task 2: `Korrel8rDatasource` — model, plugin, editor, schema, SDK

**Files:**
- Create: `korrel8r/src/model/api-types.ts` (ported from
  `korrel8r/src/plugins/korrel8r-datasource/korrel8r-datasource-types.ts` in **this** repository —
  `Korrel8rGraph`, `GraphStart`, `Korrel8rHTTPError`, `Korrel8rResponseError`, `isErrorBody`,
  `isRecord`, the `isGraph`/`validQueries`/`validCount` guards — unchanged in substance)
- Create: `korrel8r/src/model/korrel8r-client.ts` (ported from `Korrel8rDatasource.tsx`'s
  `createClient`, request-timeout wrapper, and the `listDomains`/`listClasses`/`graphNeighbors`/
  `graphGoals` methods — unchanged in substance; `Korrel8rDatasourceClient` interface moves here too)
- Create: `korrel8r/src/model/korrel8r-selectors.ts` (new, following
  `tempo/src/model/tempo-selectors.ts`: `KORREL8R_DATASOURCE_KIND = 'Korrel8rDatasource'`,
  `Korrel8rDatasourceSelector extends DatasourceSelector`, `DEFAULT_KORREL8R`,
  `isKorrel8rDatasourceSelector`)
- Create: `korrel8r/src/model/index.ts` (barrel export)
- Create: `korrel8r/src/plugins/korrel8r-datasource.tsx` (the `DatasourcePlugin` object, following
  `tempo/src/plugins/tempo-datasource.tsx`'s shape: `createClient`, `OptionsEditorComponent`)
- Create: `korrel8r/src/plugins/korrel8r-datasource-types.tsx` (`Korrel8rDatasourceSpec`:
  `directUrl?`, `proxy?: HTTPProxy`, `timeoutSeconds?`, `DEFAULT_REQUEST_TIMEOUT_SECONDS` — ported
  from this repo's `korrel8r-datasource-types.ts` spec portion)
- Create: `korrel8r/src/plugins/KorrelDatasourceEditor.tsx` (ported from this repo's
  `Korrel8rDatasourceEditor.tsx`, unchanged in substance)
- Create: `korrel8r/src/model/korrel8r-client.test.ts`, `korrel8r/src/plugins/korrel8r-datasource.test.ts`
  (ported from this repo's `Korrel8rDatasource.test.ts`, split across the two files matching where
  each piece of logic now lives)
- Create: `korrel8r/schemas/datasource/korrel8r.cue` (modeled on `tempo/schemas/datasource/tempo.cue`;
  fields `directUrl?`, `proxy?`, `timeoutSeconds?`)
- Create: `korrel8r/schemas/datasource/tests/valid/korrel8r.json`
- Create: `korrel8r/sdk/go/datasource/datasource.go`, `korrel8r/sdk/go/datasource/options.go`
  (modeled on `tempo/sdk/go/datasource/*.go`)
- Modify: `korrel8r/src/index.ts` (export `Korrel8rDatasource`, `Korrel8rDatasourceEditor`)

**Interfaces:**
- Produces: `Korrel8rDatasourceClient` (`listDomains`, `listClasses`, `graphNeighbors(start,
  depth?, signal?)`, `graphGoals(start, goals, signal?)`), `Korrel8rDatasourceSelector`,
  `KORREL8R_DATASOURCE_KIND`, `Korrel8rGraph`, `GraphStart`, `Korrel8rHTTPError`,
  `Korrel8rResponseError` — all consumed by Task 6 (`get-graph-data.ts`) and Task 7
  (`Korrel8rGraphQuery.ts`'s datasource resolution).

- [ ] **Step 1: Port the model and plugin files**, diffing against this repository's
  `korrel8r/src/plugins/korrel8r-datasource/` for the logic and `tempo/src/model/`+
  `tempo/src/plugins/tempo-datasource.tsx` for where each piece lives in the new layout.

- [ ] **Step 2: Port the tests**, same approach — every existing assertion in this repo's
  `Korrel8rDatasource.test.ts` has a home in the new split; none are dropped.

- [ ] **Step 3: Run the tests to verify they pass**

Run: `npm run test -w korrel8r`
Expected: PASS, same case count as this repo's `Korrel8rDatasource.test.ts` (split across two files).

- [ ] **Step 4: Write the CUE schema and its valid-fixture test, and the Go SDK**

- [ ] **Step 5: Run CUE and Go checks**

Run: `make test-schemas-plugins` (or the narrower `cd korrel8r && go run <repo's test-cue script> `
if the full target is slow) `&& cd korrel8r && go build ./... && go test ./...`
Expected: PASS.

- [ ] **Step 6: Run lint, format, type-check**

Run: `npm run lint -w korrel8r && npm run format:check -w korrel8r && npm run type-check -w korrel8r`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add korrel8r
git commit -s -m "feat(korrel8r): add the Korrel8rDatasource plugin"
```

---

### Task 3: Port unchanged query-support modules

**Files:**
- Create: `korrel8r/src/plugins/korrel8r-graph-query/k8sClass.ts`,
  `korrel8r/src/plugins/korrel8r-graph-query/k8sClass.test.ts` (ported unchanged from this repo's
  `korrel8r-graph-panel/k8sClass.ts` — versionless k8s class matching, used by both `nodeIcon.ts` and
  `get-graph-data.ts`'s start/goal matching)
- Create: `korrel8r/src/plugins/korrel8r-graph-query/queryCompletion.ts`,
  `.../queryCompletion.test.ts` (ported unchanged — `domain:class` autocompletion, used by the editor)
- Create: `korrel8r/src/plugins/korrel8r-graph-query/validQuery.ts`, `.../validQuery.test.ts` (ported
  unchanged — the `domain:class:selector` shape check, used by `get-graph-data.ts`'s unconfigured
  check and the editor)
- Create: `korrel8r/src/plugins/korrel8r-graph-query/parseGoals.ts`, `.../parseGoals.test.ts` (ported
  unchanged — comma/newline-separated goal class parsing)

**Interfaces:** Produces: `sameClass`, `unversionedK8sClass` (`k8sClass.ts`); `queryClass` and the
completion provider (`queryCompletion.ts`); `validQuery(string): boolean`; `parseGoals(string):
string[]` — all consumed by Task 6 (`get-graph-data.ts`) and Task 8 (the editor).

- [ ] **Step 1: Copy all four module+test pairs unchanged** (only the import paths change; no logic
  changes — this repository's versions are the source of truth).

- [ ] **Step 2: Run the tests to verify they pass unchanged**

Run: `npm run test -w korrel8r`
Expected: PASS, same case counts as this repo's `k8sClass.test.ts`, `queryCompletion.test.ts`,
`validQuery.test.ts`, `parseGoals.test.ts`.

- [ ] **Step 3: Commit**

```bash
git add korrel8r/src/plugins/korrel8r-graph-query
git commit -s -m "feat(korrel8r): port k8sClass, queryCompletion, validQuery, parseGoals unchanged"
```

---

### Task 4: `nodeIcon` — class to Canvas icon-registry name

**Files:**
- Create: `korrel8r/src/plugins/korrel8r-graph-query/nodeIcon.ts`
- Create: `korrel8r/src/plugins/korrel8r-graph-query/nodeIcon.test.ts`

**Interfaces:**
- Consumes: `unversionedK8sClass` from `./k8sClass` (Task 3).
- Produces: `export function nodeIcon(classId: string): string | undefined` — returns a Canvas
  icon-registry name (`@perses-dev/canvas-plugin`'s `ICON_PATHS` keys) or `undefined` (no icon;
  Canvas renders a plain box) — consumed by Task 6.

Lookup table (read `~/src/perses-plugins/canvas/src/utils/icons.ts`'s `ICON_PATHS` keys before
writing this, to confirm exact spelling):

| Class / domain | Icon name |
|---|---|
| `trace:` domain | `ChartGantt` |
| `metric:` domain | `ChartLine` |
| `alert:` domain | `Bell` |
| `k8s:` domain (no more specific match) | `Kubernetes` |
| `log:` domain | `FileDocumentOutline` |
| `netflow:` domain | `NetworkOutline` |
| `k8s:Node` | `Harddisk` |
| `k8s:Namespace` | `FolderOutline` |
| `k8s:ReplicaSet[.apps]` | `ContentDuplicate` |
| `k8s:Secret` | `FileLockOutline` |
| `k8s:CronJob[.batch]` | `History` |
| `k8s:Pod` | `CubeOutline` |
| `k8s:Deployment[.apps]`, `k8s:DaemonSet`, `k8s:StatefulSet` | `Server` |
| `k8s:Event` | `FormatListChecks` (matches the old panel's `faListCheck`; added to the registry in 3a 2026-12-16) |
| `k8s:ConfigMap` | `Tune` |
| `k8s:CustomResourceDefinition.apiextensions.k8s.io` | `Cog` |
| `k8s:Endpoints` | `DotsHexagon` (added to the registry in 3a 2026-12-16) |
| `k8s:EndpointSlice.discovery.k8s.io` | `HexagonMultipleOutline` (added to the registry in 3a 2026-12-16) |
| `k8s:Service` | `Hub` |
| `k8s:Job[.batch]` | `Briefcase` (added to the registry in 3a 2026-12-16) |
| `k8s:PersistentVolume` | `RecordCircleOutline` (added to the registry in 3a 2026-12-16; `faCircleDot` equivalent) |
| `k8s:PersistentVolumeClaim` | `CircleOutline` |
| `k8s:Route.route.openshift.io`, `k8s:Gateway.gateway.networking.k8s.io`, `k8s:Ingress.networking.k8s.io` | `ShuffleVariant` |
| `k8s:NetworkPolicy.networking.k8s.io` | `SecurityNetwork` |
| `k8s:ClusterRole.rbac.authorization.k8s.io`, `k8s:Role.rbac.authorization.k8s.io` | `Security` |
| `k8s:ClusterRoleBinding.rbac.authorization.k8s.io`, `k8s:RoleBinding.rbac.authorization.k8s.io` | `Lock` |
| `k8s:VirtualMachine[.kubevirt.io]`, `k8s:VirtualMachineInstance[.kubevirt.io]` | `Monitor` |
| anything else (unrecognized domain or class) | `undefined` |

- [ ] **Step 1: Write the failing tests**

```ts
describe('nodeIcon', () => {
  it.each([
    ['trace:Span', 'ChartGantt'],
    ['metric:some_metric', 'ChartLine'],
    ['alert:Alert', 'Bell'],
    ['k8s:Node', 'Harddisk'],
    ['k8s:Namespace', 'FolderOutline'],
    ['k8s:Pod', 'CubeOutline'],
    ['k8s:ReplicaSet.apps', 'ContentDuplicate'],
    ['k8s:Deployment.apps.v1', 'Server'], // versioned class, versionless match
    ['k8s:SomeUnknownKind', 'Kubernetes'], // domain fallback
    ['log:application', 'FileDocumentOutline'],
    ['notadomain:Thing', undefined],
  ])('maps %s to %s', (classId, expected) => {
    expect(nodeIcon(classId)).toBe(expected);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -w korrel8r -- nodeIcon`
Expected: FAIL — `nodeIcon.ts` does not exist.

- [ ] **Step 3: Implement `nodeIcon` in `nodeIcon.ts`**, following the lookup table above: exact
class name → `unversionedK8sClass`-matched class → domain prefix → `undefined`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test -w korrel8r -- nodeIcon`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add korrel8r/src/plugins/korrel8r-graph-query/nodeIcon.ts korrel8r/src/plugins/korrel8r-graph-query/nodeIcon.test.ts
git commit -s -m "feat(korrel8r): map Korrel8r classes to Canvas icon names"
```

---

### Task 5: `graphError` — one error message, not a structured notice

**Files:**
- Create: `korrel8r/src/plugins/korrel8r-graph-query/graphError.ts`
- Create: `korrel8r/src/plugins/korrel8r-graph-query/graphError.test.ts`

**Interfaces:**
- Consumes: `Korrel8rHTTPError`, `Korrel8rResponseError`, `isErrorBody` from `../../model` (Task 2).
- Produces: `export function graphErrorMessage(error: Error): string` — one string folding today's
  title+message+advice (rules 11–14); consumed by Task 6.

- [ ] **Step 1: Write the failing tests**, covering: Korrel8r's own `{"error": "..."}` body (message
  is that string, with the generic-4xx advice appended); the JS message fallback when no error body;
  the 503 "Application is not available" special case producing the distinct unavailable message
  (not the generic 5xx advice); 401/403 for both `proxy` and `direct` sources; 404; 502/504;
  a `Korrel8rResponseError` (invalid-graph-shape advice); a timeout message match
  (`/timed out/i`); any other `Error` (generic advice).

```ts
describe('graphErrorMessage', () => {
  it('uses Korrel8r\'s own error body and appends the 4xx advice', () => {
    const error = new Korrel8rHTTPError(400, 'Bad Request', { error: 'bad class' });
    expect(graphErrorMessage(error)).toBe('bad class. Check the graph query and datasource configuration.');
  });

  it('gives the distinct message for the 503 "Application is not available" router page', () => {
    const error = new Korrel8rHTTPError(503, 'Service Unavailable', 'Application is not available');
    expect(graphErrorMessage(error)).toBe(
      'Korrel8r is unavailable (HTTP 503). Check the route, service endpoints, pods, and proxy configuration.',
    );
  });

  // ... one case per rule 12-14 branch, mirroring graphError.test.ts in this repository
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -w korrel8r -- graphError`
Expected: FAIL — `graphError.ts` does not exist.

- [ ] **Step 3: Implement `graphErrorMessage`**, porting this repository's `errorAdvice`/
`errorMessage`/`errorBody` logic from `graphError.ts`, concatenated into one string: `` `${message}.
${advice}` `` (the 503-unavailable case bypasses `errorMessage` and returns its own fixed sentence,
matching this repository's rule 13 special case).

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test -w korrel8r -- graphError`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add korrel8r/src/plugins/korrel8r-graph-query/graphError.ts korrel8r/src/plugins/korrel8r-graph-query/graphError.test.ts
git commit -s -m "feat(korrel8r): fold structured error notices into one message"
```

---

### Task 6: `getGraphData` — the conversion

**Files:**
- Create: `korrel8r/src/plugins/korrel8r-graph-query/get-graph-data.ts`
- Create: `korrel8r/src/plugins/korrel8r-graph-query/get-graph-data.test.ts`

**Interfaces:**
- Consumes: `Korrel8rDatasourceClient`, `GraphStart`, `Korrel8rGraph` (Task 2); `nodeIcon` (Task 4);
  `graphErrorMessage` (Task 5); `sameClass`, `unversionedK8sClass` (Task 3's `k8sClass.ts`);
  `validQuery` (Task 3); `parseGoals` (Task 3); `GraphData`, `GraphDataNode`, `GraphDataEdge`,
  `GraphStatus` from `@perses-dev/spec`.
- Produces: `export async function getGraphData(client: Korrel8rDatasourceClient, spec:
  Korrel8rGraphQuerySpec, timeRange: AbsoluteTimeRange): Promise<GraphData>` — consumed by Task 7's
  `Korrel8rGraphQuery.getGraphData`.

Conversion rules (from the design doc's table, rules 15–27):

- Unconfigured (rule 6, resolved): if `!spec.startQuery?.trim()` or `!validQuery(spec.startQuery)` or
  (`spec.mode === 'goals'` and `parseGoals(spec.goals ?? '')` is empty), `console.error(...)` and
  return `{ nodes: [], edges: [] }` without calling the client.
- Request: build `GraphStart` from the start query, `timeRange`, `spec.limit`; call
  `client.graphGoals(start, goals, signal)` or `client.graphNeighbors(start, spec.depth ??
  DEFAULT_NEIGHBOR_DEPTH, signal)` depending on `spec.mode`.
- On throw: `throw new Error(graphErrorMessage(error))`.
- Per node (`Korrel8rGraph['nodes'][number]` → `GraphDataNode`): first, `sorted = [...node.queries
  ?? []].sort` **stably** by count descending (do not trust Korrel8r's own ordering — decided
  2026-12-15; `Array.prototype.sort` in current JS engines is stable, so a plain comparator is
  enough, but write a test pinning tie-order to be sure). Then: `id = node.class`; `label` per rule
  17 (strip domain prefix/version/braces, capitalize, truncate to 28 chars + `…`, `log:` gets a
  " Log" suffix — port the label logic from this repo's `toTopologyGraph.ts`/its label helper
  verbatim); `icon = nodeIcon(node.class)`; `badges`: a count badge — **decided 2026-12-15, a
  deliberate deviation from the prototype's rule 17** — `String(sorted[0].count)` when there is one
  query, else `` `${sorted[0].count}/${sum of every query's count}` `` (the sorted, highest-count
  query over the *sum* of all queries' counts, not the node's own `count` field), plus a `start`/`goal`
  text badge when `sameClass` matches the start query's class / a goal class (rule 16); per-query
  severity badges classified by rule 19 (`error|critical|fatal` → `error`; `warn` → `warning`; else
  `info`); `status` = the worst severity across all the node's queries (`error` > `warning` > `info` >
  `ok` when there are no queries); `menu = { title: node.class, items: sorted.map(q => ({ label:
  q.query, badges: [count + status badges], attributes: { query: q.query, class: node.class } })) }`
  (menu items now in sorted, not raw, order); `attributes = sorted[0] ? { query: sorted[0].query,
  class: node.class } : { class: node.class }` — the node's **highest-count** query, the same one the
  badge and the menu's top entry use, because "clicking a node is equivalent to clicking the highest-
  count query" (decided 2026-12-15, refined 2026-12-15).
- Per edge group (`Korrel8rGraph['edges']` grouped by `{start, goal}` pair, merging rule names across
  the group — rule 27): `source`, `target` from the pair; `id` set only when the pair repeats in the
  *output* (it never does, since grouping already merged all repeats into one `GraphDataEdge` per
  pair — so `id` stays `undefined` for every edge here, unlike PR 3a's mapping which must handle an
  *unmerged* `GraphData` from any source); `label`/`tooltip` = the merged rule names joined with
  `', '`; `attributes = { source, target, ruleNames }`.

- [ ] **Step 1: Write the failing tests**, porting the fixture style of this repository's
  `toTopologyGraph.test.ts` but asserting `GraphData` shapes. Include at minimum: a single-query
  node (`String(count)` badge, `attributes = { query, class }` for that one query); a multi-query
  node with counts arriving **out of order**, e.g. `[5, 2, 9]` in that array order — badge must read
  `'9/16'` (highest count `9` over the sum `16`, not `5/16` and not any `node.count` field), `status`
  the worst across all three, `attributes.query` equal to the count-9 query's string, and the menu's
  first item equal to the count-9 query (Review Focus item 1); a tie-count case (e.g. `[5, 5]`)
  asserting the earlier one of the two tied queries wins (stable-sort determinism); a node with zero
  queries gets `attributes = { class }` with no `query` key; start/goal badge matching including a
  versionless k8s class; a repeated edge pair merged into one `GraphDataEdge` with joined rule names
  (Review Focus item 2); the three unconfigured cases (no start query, invalid start query, goals mode
  with no goals) each producing `{ nodes: [], edges: [] }` and a `console.error` call (Review Focus
  items 4–5); a thrown datasource error producing `new Error(graphErrorMessage(error))`.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npm run test -w korrel8r -- get-graph-data`
Expected: FAIL — `get-graph-data.ts` does not exist.

- [ ] **Step 3: Implement `getGraphData`** per the rules above.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `npm run test -w korrel8r -- get-graph-data`
Expected: PASS.

- [ ] **Step 5: Live check against the snoflake cluster (not committed as a test)**

Using the `mcp__korrel8r` tool, run a handful of representative start queries (at least one
`neighbors` and one `goals` mode call) and compare the real response shape against the fixtures used
in Step 1. Note any shape this repository's prototype never exercised (e.g. a status string Korrel8r
actually emits that rule 19's classification doesn't anticipate); if found, add a fixture/test for it
and return to Step 1.

- [ ] **Step 6: Run the full korrel8r suite**

Run: `npm run test -w korrel8r && npm run lint -w korrel8r && npm run type-check -w korrel8r`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add korrel8r/src/plugins/korrel8r-graph-query/get-graph-data.ts korrel8r/src/plugins/korrel8r-graph-query/get-graph-data.test.ts
git commit -s -m "feat(korrel8r): convert a Korrel8r graph response to GraphData"
```

---

### Task 7: `Korrel8rGraphQuery` plugin — spec, registration, schema, SDK

**Files:**
- Create: `korrel8r/src/model/korrel8r-graph-query-model.ts` (`Korrel8rGraphQuerySpec`:
  `startQuery?`, `mode?: 'neighbors' | 'goals'`, `goals?`, `depth?`, `limit?`, `datasource?:
  DatasourceSelectValue<Korrel8rDatasourceSelector>`; `DEFAULT_NEIGHBOR_DEPTH = 2`)
- Create: `korrel8r/src/plugins/korrel8r-graph-query/Korrel8rGraphQuery.ts` (the `GraphQueryPlugin`
  object: `getGraphData` wiring Task 6's function to `context.datasourceStore.getDatasourceClient`
  via `datasourceSelectValueToSelector` — following `tempo/src/plugins/tempo-trace-query/TempoTraceQuery.ts`'s
  shape exactly; `createInitialOptions`; `dependsOn` parsing variables out of `startQuery`/`goals`)
- Create: `korrel8r/src/plugins/korrel8r-graph-query/index.ts` (barrel export)
- Create: `korrel8r/schemas/korrel8r-graph-query/query.cue` (modeled on
  `tempo/schemas/tempo-trace-query/query.cue`)
- Create: `korrel8r/schemas/korrel8r-graph-query/tests/valid/korrel8r-graph-query.json`
- Create: `korrel8r/sdk/go/query/query.go`, `korrel8r/sdk/go/query/options.go` (modeled on
  `tempo/sdk/go/query/*.go`)
- Modify: `korrel8r/src/index.ts` (export `Korrel8rGraphQuery`)

**Interfaces:**
- Consumes: `getGraphData` (Task 6), `Korrel8rDatasourceSelector`/`KORREL8R_DATASOURCE_KIND` (Task
  2), `GraphQueryPlugin`, `datasourceSelectValueToSelector` from `@perses-dev/plugin-system`.
- Produces: `Korrel8rGraphQuery: GraphQueryPlugin<Korrel8rGraphQuerySpec>`, consumed by a dashboard's
  query definitions (no further in-repo consumer — this is the plugin's public registration).

- [ ] **Step 1: Write the failing test** for the plugin's `getGraphData` delegating correctly: mock
`context.datasourceStore.getDatasourceClient` to return a stub client, call
`Korrel8rGraphQuery.getGraphData(spec, context)`, assert it resolves with the stub's data and that
`getDatasourceClient` was called with the selector resolved from `spec.datasource` (default
`KORREL8R_DATASOURCE_KIND` selector when `spec.datasource` is unset — mirroring
`get-trace-data.ts`'s `defaultTempoDatasource` pattern).

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -w korrel8r -- Korrel8rGraphQuery`
Expected: FAIL — file does not exist.

- [ ] **Step 3: Implement `Korrel8rGraphQuery.ts`** following `TempoTraceQuery.ts`'s shape.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npm run test -w korrel8r -- Korrel8rGraphQuery`
Expected: PASS.

- [ ] **Step 5: Write the CUE schema, its valid-fixture test, and the Go SDK**

- [ ] **Step 6: Run CUE, Go, and the full korrel8r suite**

Run: `make test-schemas-plugins && cd korrel8r && go build ./... && go test ./... && cd .. &&
npm run test -w korrel8r && npm run lint -w korrel8r && npm run type-check -w korrel8r`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add korrel8r
git commit -s -m "feat(korrel8r): add the Korrel8rGraphQuery plugin"
```

---

### Task 8: Query editor

**Files:**
- Create: `korrel8r/src/plugins/korrel8r-graph-query/Korrel8rQueryInput.tsx` (re-parented, ported
  unchanged in substance from this repo's `korrel8r-graph-panel/Korrel8rQueryInput.tsx`)
- Create: `korrel8r/src/plugins/korrel8r-graph-query/Korrel8rGoalsInput.tsx` (ditto, from
  `Korrel8rGoalsInput.tsx`)
- Create: `korrel8r/src/plugins/korrel8r-graph-query/Korrel8rGraphQueryEditor.tsx` (new top-level
  editor: start-query input, mode select, goals chip input or depth field depending on mode, limit
  field, a datasource-select field for `spec.datasource` using Perses's standard datasource-picker
  component — follow `tempo/src/plugins/tempo-trace-query/TempoTraceQueryEditor.tsx`'s structure for
  wiring the datasource field in; the rest ports this repo's
  `Korrel8rGraphPanelQueryEditor.tsx`'s layout and field logic)
- Create: `.../Korrel8rQueryInput.test.tsx`, `.../Korrel8rGoalsInput.test.tsx`,
  `.../Korrel8rGraphQueryEditor.test.tsx` (ported/adapted from this repo's corresponding `*.test.tsx`
  files; the editor test drops any assertion about the old Settings-tab datasource text field and
  asserts the new datasource-select field instead)
- Modify: `korrel8r/src/plugins/korrel8r-graph-query/Korrel8rGraphQuery.ts` (set
  `OptionsEditorComponent: Korrel8rGraphQueryEditor`)

**Interfaces:**
- Consumes: `queryCompletion`, `validQuery`, `parseGoals` (Task 3); `Korrel8rDatasourceSelector`
  (Task 2); `Korrel8rGraphQuerySpec` (Task 7).
- Produces: no further consumers in this plan — this is the plugin's editor UI.

- [ ] **Step 1: Port `Korrel8rQueryInput.tsx` and `Korrel8rGoalsInput.tsx` and their tests
unchanged** (import paths only).

- [ ] **Step 2: Write the failing test for `Korrel8rGraphQueryEditor`**, covering: mode switch shows
goals input vs depth field; the datasource-select field renders and writes to `spec.datasource`;
numeric fields reject invalid/out-of-range text and keep the previous value until valid or blank
(rule 32) — port the equivalent assertions from this repo's `Korrel8rGraphPanelQueryEditor.test.tsx`
and `Korrel8rGraphPanelSettingsEditor.test.tsx` (whose datasource-name field this editor replaces).

- [ ] **Step 3: Run the tests to verify they fail**

Run: `npm run test -w korrel8r -- Korrel8rGraphQueryEditor`
Expected: FAIL — file does not exist.

- [ ] **Step 4: Implement `Korrel8rGraphQueryEditor.tsx`**.

- [ ] **Step 5: Run the tests to verify they pass, then the full korrel8r suite**

Run: `npm run test -w korrel8r && npm run lint -w korrel8r && npm run type-check -w korrel8r &&
npm run format:check -w korrel8r`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add korrel8r/src/plugins/korrel8r-graph-query
git commit -s -m "feat(korrel8r): add the Korrel8rGraphQuery editor"
```

---

### Task 9: Repository checks and docs

**Files:**
- Create/modify: `korrel8r/README.md` (usage: Korrel8rDatasource + Korrel8rGraphQuery, how to set
  the start query/mode/goals/depth/limit/datasource, a note that navigation requires a host link
  resolver — cross-reference PR 1a/1c)
- Modify: any top-level docs index that lists plugin workspaces, if `perses/plugins`' conventions
  require one (check how `tempo`/`json` are listed and add `korrel8r` the same way)

- [ ] **Step 1: Write the README and any docs-index entry.**

- [ ] **Step 2: Run every repository check**

Run: `npm run lint && npm run format:check && npm run type-check && npm run test &&
make lint-plugins && make test-schemas-plugins && make golangci-lint && make checkformat-cue &&
make checklicense && make checkdocs`
Expected: all PASS.

- [ ] **Step 3: Confirm no accidental dependency commit**

Run: `git status --short korrel8r/package.json package-lock.json`
Expected: no output (tarball installs were `--no-save`).

- [ ] **Step 4: Leave the branch ready, do not push**

PR 3b is blocked on PR 3a merging and PR 2 releasing. Record the branch name and tip commit.
