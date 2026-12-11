# PR 1b: Canvas Graph Model and Renderer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Extend the Canvas panel's node/edge model and renderer with the generic features a rich data-driven graph needs — status, badges, tooltips (nodes and edges), context menus, edge labels, and layered layouts — without introducing any source-specific vocabulary. Link resolution is **not** here: it is PR 1c (`.ai/plans/2026-12-09-pr1c-canvas-link-resolution.md`).

**Architecture:** Additive, optional fields on the existing `NodeSpec`/`EdgeSpec`/`CanvasSpec` in `canvas/src/model.ts`, rendered by new focused components under `src/components/shared/` and `src/components/panel/`, wired into the existing `PanelNodeLayer`/`PanelEdgeLayer`. A second layout (`@dagrejs/dagre`, lazy-loaded) sits beside the existing force layout, which stays the default. Every change lands across runtime, CUE schema, Go SDK, docs and tests.

**Tech Stack:** TypeScript, React 18/19, SVG, MUI, `@dagrejs/dagre`, vitest + `@testing-library/react`, Playwright, CUE, Go.

**Spec:** `.ai/plans/2026-12-09-graph-model-upstream-design.md` (sections "Goals", "Anti-goals", "Constraints", "Current state", "Layer 1+2 — PR 1")

**Repo:** `github.com/perses/plugins`, clone at `~/src/perses-plugins`. PR 1 as a whole is **1a** (`perses/shared` extension point) + **1b** (this PR) + **1c** (Canvas resolver wiring). This PR depends on nothing; 1a + 1c land last. See the design doc's "Sequencing".

## Status and scope changes (synced with `~/src/perses-plugins`, 2026-12)

Implemented on the branch so far: commit `0cced99e` (model, schema, SDK, decorations, tooltips,
context menu, edge labels, layered layout, layout settings, toolbar toggle, docs). Commit `7fbf06ee`
(link resolution) is rehomed as PR 1c and split out by its Task 10. **Task 9 is complete**: the
Playwright e2e step is deferred by decision (see the 1c plan); docs landed with the commit; full
repository checks pass (npm lint/format:check/type-check/test/build, `make lint-plugins
test-schemas-plugins golangci-lint checkformat-cue checklicense checkdocs`); **the PR is open:
perses/plugins#1004** (<https://github.com/perses/plugins/pull/1004>). Note: `0cced99e` is the
amended `4985dde9` — the canvas CUE schema was re-formatted with cue v0.17.1 (the CI-pinned
version; v0.18.0 changed alignment rules) and force-pushed.

The implementation is simpler than this plan first described. The plan below reflects the code:

- **Dropped from the model:** `NodeSpec.emphasis`, `disabled`, `disabledReason`; `Badge.position`;
  `MenuItem.description`; `EdgeSpec.status`; `isInteractive`; `parallelEdgeOffset` (parallel edges
  are not separated; self-edges are not drawn; sources merge relations into one edge).
- **Kept:** `NodeSpec` `status`, `badges`, `tooltip`, `menu`, `attributes`; `EdgeSpec` `label`,
  `tooltip`, `attributes`; `MenuItem` `id`, `label`, `badges`, `copyText`, `attributes`.
- **Layout:** `GraphLayoutSpec = { kind: 'force' | 'top-down' | 'left-right' }`; there is no
  separate `direction` field. The toolbar direction toggle is transient view state in
  `useGraphLayout`, not spec state.
- **Layout logic** lives in `src/hooks/useGraphLayout.ts`, not inline in `CanvasPanel`.
- **Link precedence:** a resolver URL wins; the node's authored `url` is used only when the resolver
  returns nothing. (Behaviour implemented in `7fbf06ee`; see the 1c plan.)
- Unavailable items need no special field: no `menu`, no link, and a `tooltip` giving the reason.

## Global Constraints

- Node.js from `.nvmrc`, npm from `package.json`. Workspace commands: `npm run lint -w canvas`, `npm run type-check -w canvas`, `npm run test -w canvas`.
- Before completion: `npm run lint`, `npm run format:check`, `npm run type-check`, `npm run test`, plus `make lint-plugins`, `make test-schemas-plugins`, `make golangci-lint`, `make checkformat-cue`, `make checklicense`, `make checkdocs`.
- Commits are DCO signed: `git commit -s`.
- Every new spec field is **optional**; a spec with none of them must render exactly as it does today. Existing `CanvasSpec`, its CUE schema and its Go SDK are persisted contracts.
- `layout.kind` defaults to `'force'` for generated graphs and to no automatic layout (authored positions) for manual graphs; the existing deterministic force simulation (`src/utils/graphLayout.ts`) is unchanged.
- Determinism: both layouts must produce identical positions for the same topology regardless of input ordering (sort by node id, as `graphLayout.ts` does).
- No source-specific vocabulary (class, domain, rule, goal, neighbour, correlation) in any identifier, comment, schema field or doc sentence.
- New source files carry the Apache license header; no version bumps; no new Oxlint warnings; `STYLEGUIDE.md` formatting (oxfmt, single quotes, 120 columns, explicit return types).

## Review Focus

- An item with no menu and no resolvable link (the way an unavailable item is expressed): inert, but its tooltip still shows. Covered in Tasks 3 and 4.
- A graph large enough to be slow (hundreds of nodes) and one with cycles: the layered layout must terminate and stay deterministic. Covered in Task 7.

Link-resolution review focus (unresolved links, `javascript:`/`data:` sanitization) moved to the 1c plan.

## Completed work (Tasks 1–8)

Implemented and committed in `~/src/perses-plugins`; no further action unless review finds problems.
Each shipped with unit tests, CUE schema, Go SDK and docs where applicable.

| Task | Content | Key files | Commit |
|------|---------|-----------|--------|
| 1 | Model, CUE schema, Go SDK: `ItemStatus`, `Badge`, `MenuItem`, `GraphLayoutKind`/`GraphLayoutSpec`, node/edge fields | `model.ts`, `canvas.cue`, `sdk/go/canvas.go` | `4d41313c` |
| 2 | Node `status` glyph and `badges` | `NodeDecorations.tsx`, `badgePlacement.ts`, `labelExtent.ts`, `statusColors.ts` | `4d41313c` |
| 3 | Tooltips on nodes and edges | `ItemTooltip.tsx` | `4d41313c` |
| 4 | Context menu: right click, copy with feedback, keyboard | `ItemMenu.tsx`, `PanelNodeLayer.tsx` | `4d41313c` |
| 5 | Link resolution via `useLinkResolver` — **moved to PR 1c** | `itemLinks.ts` | `7fbf06ee` |
| 6 | Edge `label` and `tooltip` | `PanelEdgeLayer.tsx`, `EdgeLines.tsx` | `4d41313c` |
| 7 | Layered layouts (`top-down`, `left-right`) via lazily imported dagre; `force` unchanged | `layeredLayout.ts`, `useGraphLayout.ts` | `4d41313c` |
| 8 | Layout settings editor and transient toolbar direction toggle | `GraphLayoutSettings.tsx`, `ZoomControls.tsx` | `4d41313c` |

Out of scope by decision: separating parallel edges, drawing self-edges, edge status colour.

---

## Remaining work

### Task 9: End-to-end fixture, docs and repository checks

**Files:**
- Modify: `canvas/src/components/panel/CanvasPanel.graph.test.tsx`
- Create: `e2e/src/tests/canvas/canvas-graph.spec.ts`, `e2e/src/data/projects/` dashboard fixture for it
- Modify: `docs/canvas/model.md`, `docs/canvas/README.md`, `canvas/README.md`

**Interfaces:**
- Consumes: everything from Tasks 1–8.
- Produces: no new exports.

- [ ] **Step 1: Write the integration test**

`CanvasPanel.graph.test.tsx` renders one spec that uses every new field together — a directed, multi-layer graph of ~12 nodes with icons, counts as badges, mixed statuses, `start`/`goal` badges, one node with a tooltip and no menu, per-node menus with `copyText`, labelled edges with tooltips, and `layout: { kind: 'top-down' }`. Shape it like a real correlation graph (derived from `~/src/korrel8r/perses/testdata/`, with all source-specific names replaced by generic ones). Assertions: every node renders with its badges, the node without a menu opens none, a right click on an enabled node lists its entries, and layered positions put targets below sources. (`CanvasPanel.graph.test.tsx` and `CanvasPanel.layout.test.tsx` already exist; extend them rather than recreate.)

- [ ] **Step 2: Run it**

Run: `npm run test -w canvas`
Expected: PASS.

- [ ] **Step 3: Write the Playwright test**

`e2e/src/tests/canvas/canvas-graph.spec.ts`, following the structure of `e2e/src/tests/table`: load a dashboard whose Canvas panel uses the fixture spec, right-click a node, assert the menu lists its entries, press Escape, assert the menu closes.

- [ ] **Step 4: Document the new model**

In `docs/canvas/model.md`: the new node and edge fields with a worked example, the layout section (force vs layered, when to pick which), and a "Links" section stating that `attributes` are opaque data carried for the embedding application and that a link-resolver extension point (follow-up PRs to `perses/shared` and Canvas) will turn them into real links; until then, only authored `url`s navigate. Update `docs/canvas/README.md` and `canvas/README.md` intros to mention data-driven graphs with decorations and menus.

- [x] **Step 5: Run every repository check** (pass; note: local cue must be v0.17.1 — v0.18.0 rejects old-style alias syntax and reformats differently; `canvas/.harness/` is untracked local scaffolding that trips `checklicense` — check in a clean worktree)

Run: `npm run lint && npm run format:check && npm run type-check && npm run test && make lint-plugins && make test-schemas-plugins && make golangci-lint && make checkformat-cue && make checklicense && make checkdocs`
Expected: all PASS.

- [x] **Step 6: Commit and open the PR** (perses/plugins#1004)

```bash
git add canvas docs e2e
git commit -s -m "test(canvas): cover the graph model end to end; docs"
```

PR description: the features, the "all fields optional, force stays the default" compatibility statement, the new `@dagrejs/dagre` dependency and why it is lazy-loaded, a note that link resolution via a `perses/shared` link resolver is a planned follow-up PR (see `.ai/plans/2026-12-09-pr1c-canvas-link-resolution.md`), and a link to the RFC issue. Do not mention Korrel8r as a requirement; cite it only as the motivating downstream consumer if asked.
