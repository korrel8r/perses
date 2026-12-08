# Korrel8r plugins data model

This document describes the data models used by Korrel8r plugins in Perses.

## Korrel8rDatasource

The `Korrel8rDatasource` plugin provides configuration for connecting to a Korrel8r service.

### YAML Specification

```yaml
kind: "Korrel8rDatasource"
spec:
  # Direct URL to the Korrel8r REST API, including /api/v1alpha1.
  # The browser calls it directly, so it must allow CORS.
  directUrl: <url> # Optional

  # HTTP proxy configuration for accessing Korrel8r through Perses server
  proxy: <HTTP Proxy specification> # Optional

  # Per-request timeout, in whole seconds. At least 1.
  timeoutSeconds: <int> # Optional, default = 60
```

Either `directUrl` or `proxy` must be set.

### HTTP Proxy specification

See [common plugin definitions](https://perses.dev/perses/docs/plugins/common/#http-proxy-specification).

### Example

```yaml
apiVersion: v1
kind: Datasource
metadata:
  name: korrel8r
  project: observability
spec:
  default: true
  plugin:
    kind: Korrel8rDatasource
    spec:
      proxy:
        kind: HTTPProxy
        spec:
          url: "http://korrel8r.korrel8r.svc:8080/api/v1alpha1"
          allowedEndpoints:
            - endpointPattern: "/graphs/neighbors"
              method: POST
            - endpointPattern: "/graphs/goals"
              method: POST
            - endpointPattern: "/domains"
              method: GET
            - endpointPattern: "/domain/[^/]+/classes"
              method: GET
      timeoutSeconds: 120
```

## Korrel8rGraphPanel

The `Korrel8rGraphPanel` plugin displays a Korrel8r correlation graph.

### YAML Specification

```yaml
kind: "Korrel8rGraphPanel"
spec:
  # Korrel8r query the graph starts from, as domain:class:selector.
  startQuery: <string> # Optional

  # How the graph is requested.
  mode: <"neighbors" | "goals"> # Optional, default = "neighbors"

  # Goal classes for the "goals" mode, as domain:class names separated by commas or newlines.
  goals: <string> # Optional

  # Number of rule steps to follow from the start query in the "neighbors" mode.
  # 0 returns only the results of the start query.
  depth: <int> # Optional, default = 2

  # Maximum number of results per query. Unset uses the server default.
  limit: <int> # Optional, minimum = 1

  # Name of the Korrel8r datasource to use. Unset uses the default Korrel8r datasource.
  datasourceName: <string> # Optional
```

No request is made, and a message is displayed instead, while the start query is not a valid `domain:class:selector` or, in the `goals` mode, while no goal is set.

### Example

```yaml
kind: Panel
metadata:
  name: pod-neighbors
  version: 0
spec:
  display:
    name: Related signals
  plugin:
    kind: Korrel8rGraphPanel
    spec:
      startQuery: 'k8s:Pod:{"namespace":"default"}'
      mode: neighbors
      depth: 2
```

The graph shows the signals within two rule steps of the pods of the `default` namespace.
