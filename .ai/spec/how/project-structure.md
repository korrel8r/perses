# Project Structure

## Module Map

| File/Directory | Key Symbols | Responsibility |
|---|---|---|
| `package.json` | `perses` block | Plugin module identity and the two plugin declarations Perses reads. `getPluginModule()` re-exports it. |
| `rsbuild.config.ts` | `createConfig(graphPanelEntry)`, `assetPrefix` | Module-federation build: exposes, shared singletons, public path. Default export = production panel entry. |
| `schemas/datasources/korrel8r-datasource/*.cue` | `#direct`, `#proxy`, `#timeout` | Persisted datasource spec schema; `tests/{valid,invalid}/*.json` examples. |
| `schemas/panels/korrel8r-graph-panel/*.cue` | panel `spec` | Persisted panel spec schema; `tests/` examples. |
| `src/datasources/korrel8r-datasource/korrel8r-datasource-types.ts` | `Korrel8rDatasourceSpec`, `Korrel8rGraph`, `GraphStart`, `Korrel8rDatasourceClient`, `Korrel8rHTTPError`, `Korrel8rResponseError`, `isErrorBody`, `DEFAULT_REQUEST_TIMEOUT_SECONDS` | Shared API types and error classes; imported by the panel too. |
| `src/datasources/korrel8r-datasource/Korrel8rDatasource.tsx` | `Korrel8rDatasource`, `createClient`, `isGraph`, `requestSignal` | Datasource plugin and HTTP client. See `how/datasource-client.md`. |
| `src/datasources/korrel8r-datasource/Korrel8rDatasourceEditor.tsx` | `Korrel8rDatasourceEditor` | Perses `HTTPSettingsEditor` + timeout field; proxy allowlist defaults. |
| `src/panels/korrel8r-graph-panel/Korrel8rGraphPanel.tsx` | `Korrel8rGraphPanel` | `PanelPlugin` object: component, Query/Settings tabs, `hideQueryEditor`, initial options. |
| `src/panels/korrel8r-graph-panel/korrel8r-graph-panel-types.ts` | `Korrel8rGraphPanelOptions`, `DEFAULT_NEIGHBOR_DEPTH` | Panel spec type. |
| `src/panels/korrel8r-graph-panel/Korrel8rGraphPanelComponent.tsx` | `Korrel8rGraphPanelComponent`, `configProblem` | Validates config, builds request + react-query key, fetches, chooses placeholder/error/topology. |
| `src/panels/korrel8r-graph-panel/graphError.ts` | `graphFailure`, `graphErrorNotice`, `errorAdvice` | Maps errors/error bodies to `{title, message, advice}`. |
| `src/panels/korrel8r-graph-panel/ErrorNotice.tsx`, `GraphPlaceholders.tsx`, `GraphRefreshButton.tsx` | `ErrorNotice`, `LoadingGraph`, `EmptyGraph` | Non-graph states. |
| `src/panels/korrel8r-graph-panel/toTopologyGraph.ts` | `TopologyGraph/Node/Edge`, `toTopologyGraph`, `byId` | Renderer-neutral model from a Korrel8r graph. |
| `src/panels/korrel8r-graph-panel/Korrel8rTopology.tsx` and friends | `Korrel8rTopology`, `TopologyActions` | Interactive renderer. See `how/graph-rendering.md`. |
| `src/panels/korrel8r-graph-panel/TopologyActionsContext.ts` | `TopologyActionsContext` | Runtime callback injection point for embedders. |
| `src/panels/korrel8r-graph-panel/Korrel8rGraphPanelQueryEditor.tsx`, `queryCompletion.ts`, `Korrel8rQueryInput.tsx`, `Korrel8rGoalsInput.tsx` | `useKorrel8rMetadata`, `queryProblem`, `goalProblem` | Query tab. See `how/query-editor.md`. |
| `src/panels/korrel8r-graph-panel/k8sClass.ts` | `unversionedK8sClass`, `sameClass` | Versionless k8s class matching (used by model, icons, validation). |
| `src/panels/korrel8r-graph-panel/parseGoals.ts`, `validQuery.ts` | `parseGoals`, `validQuery` | Goal list parsing; `domain:class:selector` shape check. |
| `src/components/WholeNumberField.tsx` | `WholeNumberField` | Shared integer input that never commits invalid text. |
| `src/index.ts`, `src/index-federation.ts` | `getPluginModule` | Library entry (CJS/ESM) and dummy federation entry required by rsbuild. |
| `src/test-stubs/` | | Jest stubs for `@perses-dev/components` and CSS. |
| `demo/` | `DemoPanelComponent` | Demo-only panel entry wrapping callbacks in a JSON dialog. |
| `scripts/` | | Demo, local Perses, dev registration, local Korrel8r integration test. See `how/build-and-test.md`. |
| `testdata/korrel8r/` | `korrel8r.yaml`, `mock_store.yaml` | Cluster-free Korrel8r config (`mock` domain, `foobar`/`barfoo` rules). |
| `testdata/perses/` | dummy project/dashboard | Demo Perses resources; dashboard panel starts with `k8s:ConfigMap:{}`. |

## Key Entry Points

- **Perses runtime:** federation modules `./Korrel8rDatasource` → `src/datasources/korrel8r-datasource/index.ts`, `./Korrel8rGraphPanel` → `src/panels/korrel8r-graph-panel/index.ts` (or `demo/Korrel8rGraphPanelDemo.tsx` in the demo build). Perses looks up exports named after the plugin `name` (`Korrel8rDatasource`, `Korrel8rGraphPanel`).
- **Panel render path:** `Korrel8rGraphPanelComponent` → `datasourceStore.getDatasourceClient` → `client.graphNeighbors|graphGoals` → `toTopologyGraph` → `Korrel8rTopology`.
- **Library consumers:** `src/index.ts` (built to `dist/lib` and `dist/lib/cjs` by swc).

## Naming Conventions

- One directory per plugin: `src/<kind>s/korrel8r-<name>/` mirrored by `schemas/<kind>s/korrel8r-<name>/`.
- React components and plugin objects in `PascalCase.tsx`; pure helpers in `camelCase.ts`; types in `<plugin>-types.ts`.
- Tests sit next to the code: `*.test.ts(x)`; live-server tests are `*.integration.test.ts` and skip unless `KORREL8R_TEST_URL` is set.
- Comments explain *why* (Perses/ECharts quirks, compatibility); keep that style.
