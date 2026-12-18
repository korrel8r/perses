# 0008: Prototype obsolete; repository co-ordinates the upstream effort

**Status:** Accepted
**Date:** 2026-12-16

## Context

Decision 0006 staged the plugin here for an upstream contribution. The upstream effort went
further than a Korrel8r panel: a generic graph model and layout machinery landed in the upstream
**Canvas panel** (`perses/plugins`), a **GraphQuery** query type is in flight (merged in `perses/spec` #149 on
2026-12-17, pending release; in progress in `perses/shared`), and the Korrel8r plugins (datasource + graph query) build on both. The prototype
panel in this repository (own ECharts adapter, panel-managed requests, own dagre layout) is
superseded by that stack of PRs and is no longer the path forward.

## Decision

The `korrel8r/` workspace in this repository is an **obsolete prototype**: it is not maintained
toward a release and will not be contributed upstream. This repository now exists to
**co-ordinate the upstream effort** — designs, plans and PR-stack tracking live in `.ai/plans/`
(master plan: `2026-12-09-graph-model-upstream-design.md`); implementation happens in the upstream
checkouts (`~/src/perses-plugins`, `~/src/perses-spec`, `~/src/perses-shared`).

The `what/` and `how/` specs are kept as historical reference for the prototype; new upstream
work is specified through `.ai/plans/` design and plan documents.

## Consequences

- Decisions 0001–0007 and the `what/`/`how/` specs describe the prototype, not the upstream
  code; do not consult them as authority for upstream behavior.
- The prototype's good ideas (viewer-facing layout direction, localStorage persistence, node
  icons/counts) that have no upstream equivalent must be re-proposed as upstream PRs, not ported
  in place.
- The demo/test harness here is retired with the prototype; upstream testing happens in
  `perses/plugins`.
- This repository may eventually shrink to specs, plans and tracking only; that restructuring is
  a future decision.
