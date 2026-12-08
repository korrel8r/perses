# Korrel8r Datasource

The `Korrel8rDatasource` plugin stores how to reach a Korrel8r server and creates a client exposing typed Korrel8r operations: list domains, list classes, neighbors graph, goals graph.

## Behavioral Rules

### Spec and schema

1. The spec is Perses's `datasource.#HTTPDatasourceSpec` (`{directUrl}` or `{proxy}`, validated by the Perses CUE and spec library) plus an optional `timeoutSeconds`. The schema is `korrel8r/schemas/datasource/korrel8r.cue`.
2. `timeoutSeconds`, when present, must be an integer `>= 1` (CUE). The client treats a non-integer, zero or negative value as unset.
3. A new datasource starts as `{directUrl: ""}`.
4. Switching to proxy mode in the editor pre-populates `allowedEndpoints`: `POST /graphs/neighbors`, `POST /graphs/goals`, `GET /domains`, `GET /domain/[^/]+/classes`.
5. Editing HTTP settings preserves `timeoutSeconds`; the timeout field shows the default when unset and commits the default when cleared.

### Client creation

6. Base URL = `directUrl` if set, else the Perses-supplied `proxyUrl`. If neither exists, `createClient` throws "Configure a Korrel8r direct URL or HTTP proxy".
7. A base URL that starts with `/` (Perses proxy path) is requested as a same-origin relative path; otherwise as an absolute URL.

### Requests

8. Every request uses browser `fetch` (not the Perses fetch helper), path appended to the base URL with trailing slashes collapsed.
9. Graph requests are `POST` with `Content-Type: application/json`, JSON body, and query parameter `rules=true`. Metadata requests are `GET` without a body.
10. `graphNeighbors(start, depth?)` omits `depth` from the body when undefined (server default); `depth: 0` is sent and returns only the start results.
11. `graphGoals(start, goals)` sends `{start, goals}`.
12. `listClasses(domain)` URL-encodes the domain name.

### Timeouts and cancellation

13. Each request is bounded by the timeout (default **60 s**, `DEFAULT_REQUEST_TIMEOUT_SECONDS`). On timeout the request is aborted and fails with `Korrel8r request timed out after N seconds`.
14. A caller-supplied `AbortSignal` aborts the request; caller aborts are rethrown unchanged (not reported as timeouts).

### Responses and errors

15. Non-2xx responses throw `Korrel8rHTTPError{status, statusText, body, source}`; `body` is parsed JSON if possible, else the raw text (preserving HTML proxy/router pages). `source` is `"direct"` when `directUrl` is set, else `"proxy"`.
16. Before validation, graph responses with `nodes`/`edges` null or missing are normalized to `[]` (unless the body is an `{"error": ...}` body).
17. A 2xx graph response that fails validation throws `Korrel8rResponseError{body}` retaining the raw body. Validation requires: `nodes` array; each node has non-empty string `class`, non-negative safe-integer `count`, optional `queries` each with string `query`, valid `count`, optional `statuses` of `{status: string, count}`; optional `edges` each with non-empty `start`/`goal` and optional `rules` of `{name: string}`.
18. A 2xx `{"error": ...}` body is never accepted as a graph (it fails validation → `Korrel8rResponseError`).
19. `listDomains` requires an array of `{name: string, description?: string}`; `listClasses` requires an array of strings; otherwise `Korrel8rResponseError`.

## Configuration Surface

- `directUrl` — Korrel8r API root including `/api/v1alpha1`, called directly from the browser (subject to CORS).
- `proxy.spec.url` — upstream Korrel8r API root for the Perses HTTPProxy; other HTTPProxy fields (`secret`, `allowedEndpoints`, headers…) pass through unvalidated by this schema.
- `timeoutSeconds` — per-request timeout; default 60.

## Constraints

- The client must preserve full error bodies so the panel can show Korrel8r's own error messages.
- The error-body guard (`isErrorBody`) is shared by the datasource and panel so both agree on what an error body is.
- Proxy authentication, token lifecycle and CORS are unverified; only direct HTTP has integration tests.

## Planned Changes

| Ticket        | Summary                                                                              |
|---------------|--------------------------------------------------------------------------------------|
| README TODO 2 | Verify proxy-vs-upstream error classification against a real Perses server.          |
| README TODO 3 | Tighten CUE proxy schema against Perses's full HTTPProxy schema; extend graph types. |
