# 0002: Browser fetch instead of the Perses fetch helper

**Status:** Accepted
**Date:** 2026-11 (recorded retroactively from code comments)

## Context

Korrel8r returns useful `{"error": ...}` bodies on failure, and proxies/routers return HTML pages (e.g. OpenShift "Application is not available"). Perses's fetch helper discards structured non-2xx bodies.

## Decision

The datasource uses `globalThis.fetch` for both graph and metadata requests, through the same Perses proxy path when configured, and wraps failures in `Korrel8rHTTPError` preserving the full body (JSON or text) and whether the request was direct or proxied.

## Consequences
- The panel can show Korrel8r's own messages and tailored advice.
- Timeout and cancellation are implemented locally (`requestSignal`).
- Proxy vs upstream errors may still look identical (README TODO 2).
