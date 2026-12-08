---
tags:
    - datasource
---

# Korrel8r plugins

The Korrel8r package provides plugins for [Korrel8r](https://github.com/korrel8r/korrel8r), an open-source correlation engine for Kubernetes observability.
Given a starting point, such as a Deployment or an alert, Korrel8r follows rules across signal types (resources, logs, metrics, alerts, traces, network flows) to find related data.
The result is a graph: each node is a signal class with its result count, and each edge is a correlation rule.

## Datasource (`Korrel8rDatasource`)

The Korrel8r datasource connects Perses to the REST API of a Korrel8r service (`/api/v1alpha1`).
It lists domains and classes and requests neighbors and goals graphs.

It supports the [proxy](https://perses.dev/perses/docs/concepts/proxy/) feature of Perses that allows to restrict the access to your data source.
When using the proxy, allow these endpoints: `POST /graphs/neighbors`, `POST /graphs/goals`, `GET /domains` and `GET /domain/[^/]+/classes`.

Requests time out after 60 seconds by default. Set `timeoutSeconds` to raise this, for example for deep neighbor searches on slow clusters.

See also technical docs related to this plugin:

- [Data model](./model.md#korrel8rdatasource)
- [Dashboard-as-Code Go lib](./go-sdk/datasource.md)

## Panel (`Korrel8rGraphPanel`)

The Korrel8r graph panel requests a correlation graph from a start query over the dashboard time range and displays it as an interactive topology.
Users can zoom, pan, drag nodes, fit the graph to the panel and switch the layout direction.
A node menu lists the queries behind each node, with their result counts and a button to copy them.

The panel has two modes:

- **Neighbors**: follow rules outward from the start query, up to a depth.
- **Goals**: find paths from the start query to one or more goal classes.

A custom **Query** tab of the panel editor edits the start query, with completion of domains and classes loaded from the datasource, the mode, the depth or goals, and the result limit.
The **Settings** tab selects the datasource.

A graph is not time series data, table data or trace data, so no Perses query type can carry it.
Until Perses has a graph-shaped query result, the panel requests the graph from the datasource directly and keeps its request in the panel spec.

The panel never navigates on its own. An application embedding Perses can provide `onNodeClick`, `onEdgeClick` and `onQuerySelect` callbacks, through the `TopologyActionsContext` React context exported by this package, to open the pages related to a node, an edge or a query.

See also technical docs related to this plugin:

- [Data model](./model.md#korrel8rgraphpanel)
- [Dashboard-as-Code Go lib](./go-sdk/panel.md)
