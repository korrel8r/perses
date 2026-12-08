# 0007: Select the demo panel entry by environment variable

**Status:** Accepted
**Date:** 2026-12

## Context

Decision 0005 kept demo code out of production builds with a second rsbuild config (`demo/rsbuild.config.ts`) passed to `percli plugin start` through `KORREL8R_DEV_CONFIG` and a custom `npm run dev` script. In the perses/plugins layout (0006) the plugin's `package.json` scripts and rsbuild config are meant to look like the other plugins', and `demo/` sits outside the `korrel8r/` workspace.

## Decision

`korrel8r/package.json` keeps upstream's plain `rsbuild dev` script. `korrel8r/rsbuild.config.ts` exports `createConfig(graphPanelEntry)` and its default export uses `process.env.KORREL8R_PANEL_ENTRY ?? './src/plugins/korrel8r-graph-panel/index.ts'`. `scripts/run-demo.sh` sets `KORREL8R_PANEL_ENTRY=../demo/Korrel8rGraphPanelDemo.tsx`; the demo entry still re-exports the production panel with its `PanelComponent` replaced.

## Consequences

- Production builds include demo code only if that variable is set, which only the demo script does.
- The `KORREL8R_PANEL_ENTRY` line is a small deviation from other upstream plugins; remove it from the exported plugin if reviewers object (the demo then needs its own config again).
- Everything else from 0005 still holds: the demo entry must keep re-exporting everything the production entry exports.
