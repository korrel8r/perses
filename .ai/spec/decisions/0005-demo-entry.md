# 0005: Demo as a separate federation entry

**Status:** Superseded in part by 0007
**Date:** 2026-11 (recorded retroactively from code)

## Context

Showing callback payloads is useful for demos but must not ship, and the payloads may contain sensitive data.

## Decision

`rsbuild.config.ts` exports `createConfig(graphPanelEntry)`. The default config uses `./src/panels/korrel8r-graph-panel`; only `demo/rsbuild.config.ts` passes `./demo/Korrel8rGraphPanelDemo.tsx`, which re-exports the production panel with its `PanelComponent` replaced by one that provides `TopologyActionsContext` and a JSON dialog.

## Consequences
- Production builds cannot include demo code by accident.
- The demo entry must keep re-exporting everything the production entry exports.
