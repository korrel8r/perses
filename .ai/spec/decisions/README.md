# Architectural Decisions

One file per decision, named `NNNN-slug.md` (zero-padded, sequential, never reused). Keep each short:

```markdown
# NNNN: Title

**Status:** Accepted | Superseded by NNNN | Deprecated
**Date:** YYYY-MM-DD

## Context
Why a decision was needed.

## Decision
What was decided.

## Consequences
What follows, including trade-offs and revisit triggers.
```

Do not edit an accepted decision's substance; supersede it with a new one.

## Index

| #    | Decision                                                                                 |
|------|------------------------------------------------------------------------------------------|
| 0001 | [Panel-managed graph requests](0001-panel-managed-graph-requests.md)                     |
| 0002 | [Browser fetch instead of the Perses fetch helper](0002-browser-fetch.md)                |
| 0003 | [Own ECharts adapter instead of Perses `EChart`](0003-own-echarts-adapter.md)            |
| 0004 | [Navigation through embedder callbacks](0004-embedder-callbacks.md)                      |
| 0005 | [Demo as a separate federation entry](0005-demo-entry.md)                                |
| 0006 | [Mirror the perses/plugins layout](0006-mirror-upstream-layout.md)                       |
| 0007 | [Select the demo panel entry by environment variable](0007-demo-entry-by-environment.md) |
| 0008 | [Prototype obsolete; repository co-ordinates the upstream effort](0008-upstream-coordination.md) |
