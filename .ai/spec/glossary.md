# Glossary

- **Korrel8r** — correlation engine that follows rules between observability signals and Kubernetes resources across domains. Exposes a REST API at `/api/v1alpha1`.
- **Domain** — a family of signals/resources, e.g. `k8s`, `log`, `metric`, `alert`, `trace`, `netflow`; `mock` in local tests.
- **Class** — a type within a domain, written `domain:class` (e.g. `k8s:Pod.v1`, `log:application`). A graph node is one class.
- **Versionless k8s class** — `k8s:Kind[.group]` without the API version (e.g. `k8s:Deployment.apps` for `k8s:Deployment.v1.apps`); Korrel8r resolves it to the preferred version.
- **Query** — `domain:class:selector`; the selector syntax is domain-specific (often JSON, e.g. `k8s:ConfigMap:{}`). Korrel8r validates selectors.
- **Start** — the query (or queries) from which correlation begins, with an optional constraint (time range, limit).
- **Constraint** — `{start, end, limit}` bounding results; the panel uses the dashboard time range.
- **Neighbors** — graph of everything reachable from the start within `depth` rule steps.
- **Goals** — graph of paths from the start to the given goal classes.
- **Rule** — Korrel8r rule mapping objects of a start class to a query for a goal class; edges list the rules that produced them (`rules=true`).
- **GraphStatus** — per-query result breakdown (e.g. log levels, alert severities) shown as badges/chips.
- **Datasource (Perses)** — configured backend connection; here, `Korrel8rDatasource`.
- **HTTPProxy (Perses)** — server-side proxy configuration with `url`, optional `secret` (credentials) and `allowedEndpoints`.
- **Embedding application** — host that renders the panel and may supply `TopologyActionsContext` callbacks (e.g. OpenShift console).
