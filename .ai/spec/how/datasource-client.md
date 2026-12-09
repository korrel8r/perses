# Datasource Client

## Module Map

| File                                                                              | Key Symbols                                                             | Responsibility                                       |
|-----------------------------------------------------------------------------------|-------------------------------------------------------------------------|------------------------------------------------------|
| `korrel8r/src/plugins/korrel8r-datasource/Korrel8rDatasource.tsx`                 | `createClient`, `request`, `graphRequest`, `isGraph`, `requestSignal`   | Builds the client closure over base URL and timeout. |
| `korrel8r/src/plugins/korrel8r-datasource/korrel8r-datasource-types.ts`           | `Korrel8rHTTPError`, `Korrel8rResponseError`, `isErrorBody`, `isRecord` | Error types and guards shared with the panel.        |
| `korrel8r/src/plugins/korrel8r-datasource/Korrel8rDatasourceEditor.tsx`           | `initialSpecProxy`                                                      | Proxy allowlist defaults.                            |
| `korrel8r/src/plugins/korrel8r-datasource/Korrel8rDatasource.test.ts`             |                                                                         | Unit tests with mocked `fetch`.                      |
| `korrel8r/src/plugins/korrel8r-datasource/Korrel8rDatasource.integration.test.ts` |                                                                         | Live tests against a local Korrel8r (`mock` domain). |

## Data Flow

```
createClient(spec, {proxyUrl})
  baseUrl = spec.directUrl || proxyUrl; timeoutMs from spec or default
  └─ client.graphNeighbors / graphGoals
       └─ graphRequest(path, body, signal)
            └─ request(path, signal, body)        POST ?rules=true
                 requestSignal(signal, timeoutMs)  → combined AbortController
                 fetch(...)
                 !ok → Korrel8rHTTPError(status, statusText, JSON-or-text body, source)
                 ok  → response.json()
            normalize null/missing nodes/edges → []
            isGraph(graph) ? graph : throw Korrel8rResponseError(raw)
  └─ client.listDomains / listClasses → request(path, signal) GET → shape check
```

## Key Abstractions

- **`requestSignal`** merges the caller's signal with a timeout into one `AbortController`; `cleanup()` clears the timer and listener. After a failure, `bounded.signal.aborted && !signal?.aborted` distinguishes a timeout from a caller abort.
- **Validation is hand-written** (`isGraph`) rather than schema-driven; keep it in sync with `Korrel8rGraph` and the Korrel8r API.
- **`source` on `Korrel8rHTTPError`** is the only signal the panel has to tailor auth advice for proxy vs direct.

## Integration Points

| Consumer              | Provider                     | Mechanism                                                                       |
|-----------------------|------------------------------|---------------------------------------------------------------------------------|
| Graph panel component | `Korrel8rDatasourceClient`   | `useDatasourceStore().getDatasourceClient({kind: "Korrel8rDatasource", name?})` |
| Query editor metadata | `listDomains`, `listClasses` | Same store lookup, react-query                                                  |
| Perses proxy          | `options.proxyUrl`           | Perses passes a relative proxy path; requests go same-origin                    |
| Panel error handling  | error classes, `isErrorBody` | `instanceof` checks in `graphError.ts`                                          |

## Implementation Notes

- The Perses fetch helper is avoided because it discards structured non-2xx bodies (see `decisions/0002-browser-fetch.md`).
- `new URL(baseUrl, globalThis.location?.href)` is only used to manipulate the path; relative base URLs are then sent as `pathname + search` so they stay same-origin.
- The README states a 30 s default timeout; the code default is 60 s (`DEFAULT_REQUEST_TIMEOUT_SECONDS`). Code is authoritative.
- Integration tests run under vitest (jsdom, with Node's real `fetch`) and a mocked editor module. They skip unless `KORREL8R_TEST_URL` is set; `scripts/test-local-korrel8r.sh` (`make test-integration`) sets it.
