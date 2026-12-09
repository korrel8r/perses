# 0004: Navigation through embedder callbacks

**Status:** Accepted
**Date:** 2026-11 (recorded retroactively from code and README)

## Context

Where a node, edge or query should lead depends on the host (e.g. OpenShift console pages). Encoding such URLs in a generic Perses panel would couple it to one host, and functions cannot be stored in dashboard JSON.

## Decision

The panel exposes optional `onNodeClick`, `onEdgeClick`, `onQuerySelect` actions, supplied as component props or through `TopologyActionsContext`. The panel itself never navigates. Copying a query to the clipboard is built in.

## Consequences
- In plain Perses, clicks are no-ops (except menus and copy); the demo wraps the panel to show callback payloads.
- Hosts must provide the context to get navigation (README TODO 7).
