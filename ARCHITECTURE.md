# Architecture

This repository builds a [Perses](https://github.com/perses/perses) plugin module, **Korrel8rPerses**, with two plugins:

- **Korrel8r Datasource** — remembers how to reach a [Korrel8r](https://github.com/korrel8r/korrel8r) server (a direct URL, or a Perses HTTP proxy that adds credentials server-side) and provides a small typed client: list domains, list classes, and fetch *neighbors* or *goals* correlation graphs.
- **Korrel8r Graph Panel** — asks the datasource for a graph starting from a Korrel8r query over the dashboard's time range, and draws it as an interactive topology: one node per class, one arrow per correlation rule link.

The module is loaded into the Perses UI at runtime with module federation; React, MUI, ECharts and the Perses libraries come from the host.

```mermaid
flowchart LR
  subgraph Browser["Perses UI (browser)"]
    Panel["Korrel8r Graph Panel"]
    Editor["Query / Settings tabs"]
    DS["Korrel8r Datasource client"]
    Host["Embedding app (optional)<br/>TopologyActionsContext"]
  end
  subgraph Server["Perses server"]
    Proxy["HTTPProxy + Secret"]
  end
  K8R["Korrel8r REST API<br/>/api/v1alpha1"]

  Editor -- edits spec --> Panel
  Editor -- domains / classes --> DS
  Panel -- graphNeighbors / graphGoals --> DS
  DS -- direct fetch --> K8R
  DS -- same-origin fetch --> Proxy -- bearer token --> K8R
  Host -. node / edge / query callbacks .-> Panel
```

## Requesting a graph

The panel stores its request in its own spec (start query, mode, goals or depth, limit, datasource name) rather than using a Perses query plugin, because no Perses query type returns graphs. It validates the configuration, adds the dashboard time range as a constraint, and fetches through react-query so results are cached and refreshable.

```mermaid
sequenceDiagram
  participant P as Graph Panel
  participant S as Perses datasource store
  participant C as Datasource client
  participant K as Korrel8r
  P->>P: validate startQuery / goals
  P->>S: getDatasourceClient(Korrel8rDatasource[, name])
  S-->>P: client
  P->>C: graphNeighbors(start, depth) or graphGoals(start, goals)
  C->>K: POST /graphs/{neighbors|goals}?rules=true
  alt 2xx and valid graph
    K-->>C: {nodes, edges}
    C-->>P: normalized graph
    P->>P: toTopologyGraph → render
  else non-2xx / invalid / timeout
    C-->>P: Korrel8rHTTPError / Korrel8rResponseError / timeout
    P->>P: ErrorNotice with message and advice
  end
```

The datasource uses the browser's `fetch` directly (not the Perses helper) so that Korrel8r's `{"error": ...}` bodies and proxy/router HTML pages survive into the panel, which turns them into specific troubleshooting advice. Each request has a per-datasource timeout (default 60 s).

## Rendering

```mermaid
flowchart LR
  G["Korrel8r graph"] --> M["toTopologyGraph<br/>(renderer-neutral model)"]
  M --> L["Dagre layout<br/>positions + edge bends"]
  L --> O["topologyOption<br/>ECharts graph series"]
  O --> C["TopologyChart<br/>(ECharts adapter)"]
  C -- click / drag / roam --> T["Korrel8rTopology<br/>zoom, pan, fit, menus"]
  T --> O
```

The model step is independent of Perses and ECharts. Dagre computes a layered layout (top-to-bottom or left-to-right, remembered per browser). ECharts links can't bend, so each bend becomes an invisible waypoint node and each edge a chain of segments. The panel uses its own small ECharts adapter instead of Perses's chart component, which lacks graph-chart registration, roam events and resize handling. Users can zoom, pan, drag nodes, fit, reset, and open a per-node menu of the underlying queries with counts, status badges and a copy button.

## Integration with a host application

The panel never navigates. Hosts such as the OpenShift console can provide `onNodeClick`, `onEdgeClick` and `onQuerySelect` through `TopologyActionsContext` to open the corresponding pages. The demo build wraps the panel to show these callback payloads in a dialog; the production build never includes that code.

## Build and local tooling

```mermaid
flowchart TB
  subgraph make["make all"]
    A[type-check] --> B[lint] --> C[unit tests] --> D["integration test<br/>(local Korrel8r, mock store)"] --> E["rsbuild MF + swc libs"] --> F["percli test-schemas"] --> G["percli plugin build → .tar.gz"]
  end
  subgraph demo["scripts/run-demo.sh"]
    P1["preflight Korrel8r with oc token"] --> P2["Perses container (dev plugins, no auth)"] --> P3["percli plugin start (demo entry)"] --> P4["apply project, Secret, proxy datasource, dashboard"]
  end
```

CUE schemas in `schemas/` define the saved datasource and panel specs and are checked against valid/invalid examples. The integration test installs the latest Korrel8r and runs it locally against a mock store, so no cluster is needed. The demo runs against a real cluster and is deliberately insecure (local only).

## Key decisions

- Graph requests are panel-managed, not a Perses query type.
- Browser `fetch` preserves error bodies for useful diagnostics.
- A dedicated ECharts adapter and Dagre layout give full control over interaction.
- Navigation is delegated to the embedding application via callbacks.
- The demo is a separate federation entry so it can't ship.

Details and agent-oriented specs: [`.ai/spec/`](.ai/spec/README.md).
