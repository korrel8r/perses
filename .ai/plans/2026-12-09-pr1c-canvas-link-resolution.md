# PR 1c: Canvas Link Resolution Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire Canvas items (nodes and menu items) to the host link resolver from PR 1a so the `attributes` shipped inert in 1b become real, sanitized links — navigable in an embedding application such as the OpenShift console, inert in standalone Perses. No new spec fields; behaviour only. **Edges are out of scope** (scope decision, 2026-12-11): `EdgeSpec.attributes` stay inert; a follow-up may make edges linkable.

**Architecture:** `useLinkResolver()` from `@perses-dev/plugin-system` (PR 1a) is consumed by `itemLinks.ts`, which builds hrefs from `LinkableItem`s; layers and the item menu render resolved items as `<a href>`, unresolved items inertly. Behavioural rules are in "Global Constraints" below.

**Spec:** `.ai/plans/2026-12-09-graph-model-upstream-design.md` (sections "Layer 1+2 — PR 1", "Sequencing and repository split").

**Repo:** `github.com/perses/plugins`, clone at `~/src/perses-plugins`. Depends on **PR 1a being released** (a published `@perses-dev/plugin-system` version exporting `useLinkResolver`), not just merged. Sequenced **last**, after PRs 1b, 2 and 3.

**Testing decision (agreed):** positive link behaviour is tested **vitest only** — the real `LinkResolverProvider` with a stub resolver, at component level. No resolver scaffolding is added to the e2e dev app; Playwright additions cover only negative behaviour (see Task 9c).

## Status (synced with `~/src/perses-plugins`, 2026-12)

Branch `feat/canvas-link-resolver` (`9611689a`, `d084e805`) sits directly on `feat/canvas-graph-model`
(`01a14e6c`). Done: the implementation (`itemLinks.ts`, wiring in `PanelNodeLayer` and `ItemMenu`,
sanitizer + precedence tests), **Task 10** (split verified; 1b has no resolver references; both
branches pass tests and type-check) and **Task 9c** (fixture, vitest resolver tests, docs). Edge
links were descoped (2026-12-11); the commit message and docs now say edges are not linked. The Playwright
step of 9c is deferred: 1b never created the e2e canvas dashboard or `canvas-graph.spec.ts`.
Remaining: **Task 11** (checks, PR), blocked on a published `@perses-dev/plugin-system` release
containing 1a, and on PRs 1b, 2 and 3 landing first.

**Rebase note (2026-12-11):** 1b's tip is now `0cced99e` (amended: CUE re-formatted with cue
v0.17.1, the CI-pinned version) and is open as perses/plugins#1004; the icons split is open as
perses/plugins#1005. This branch still sits on the stale duplicate `98f87986` and must be rebased
onto `57d516df` before Task 11.

## Global Constraints

Toolchain and repo rules (inherited from the retired 1b/1a plans, which lived in this directory until 2026-12-11):

- Node.js from `.nvmrc`. Workspace commands: `npm run lint -w canvas`, `npm run type-check -w canvas`, `npm run test -w canvas`.
- Before completion: `npm run lint`, `npm run format:check`, `npm run type-check`, `npm run test`, plus `make lint-plugins`, `make test-schemas-plugins`, `make golangci-lint`, `make checkformat-cue`, `make checklicense`, `make checkdocs`.
- Commits are DCO signed (`git commit -s`); Apache license header on every new source file; no version bumps; no new Oxlint warnings or suppressions; `STYLEGUIDE.md` formatting (oxfmt, single quotes, 120 columns, explicit return types).
- Local cue must be v0.17.1 (CI-pinned) for `checkformat-cue`; `canvas/.harness/` is untracked local scaffolding that trips `checklicense` — check in a clean worktree.
- Determinism: layouts must produce identical positions for the same topology regardless of input ordering.
- No source-specific vocabulary (class, domain, rule, goal, neighbour, correlation) in any identifier, comment, schema field or doc sentence.

PR 1c specific:

- No new spec fields: the `attributes` fields shipped inert in 1b; this PR adds behaviour only.
- Link precedence: a resolver URL wins; the item's authored `url` is used only when the resolver returns nothing.
- Host-returned URLs are always passed through `sanitizeUrl` and interpolated with
  `replaceVariablesInString`, as `PanelNodeLayer` does today; a resolver returning
  `javascript:`/`data:` URLs must not navigate.
- Without a mounted provider, or when the resolver returns `undefined`: no href, no pointer cursor, no click navigation — the 1b behaviour, exactly.
- When a menu item has `attributes` (resolver may link it) but no `copyText`: it renders as a link once resolved; items with neither still render disabled.
- e2e (Playwright) has no host: only negative assertions there.

## Remaining work

> **No-ids change (2026-12-11):** `LinkableItem.id` was removed from PR 1a (perses/shared#497). Stop passing `id` in `itemLinks.ts` (`LinkableSource.id` goes too), drop `id` assertions in the tests, `MenuItem.id` is already gone from 1b (`57d516df`; entries are keyed by index), so rebase onto it and drop any `id` use in this branch.

> **Rebase warning (2026-12-11):** 1b's final model (`0cced99e`) replaced `MenuItem.copyText` with `url` and made `menu` a `Menu { title?, items }`. The 1c branch still uses `copyText` (schema, Go SDK, `ItemMenu`, fixtures); the rebase must drop that and reconcile the tests below ("`copyText` menu items…", "no `copyText`") with `url`-bearing items.

### Task 10: Split the commit out of the 1b branch

**Files:** none (git surgery only).

- [ ] **Step 1: Create the 1c branch**

On the 1b branch in `~/src/perses-plugins`, create a branch at `7fbf06ee` (e.g. `canvas-link-resolution`). Rebase 1b's branch so its Task 9 commit sits directly on `4d41313c`, dropping `7fbf06ee` from it. Any test or fixture hunk that references `useLinkResolver`/`itemLinks` moves with 1c.

- [ ] **Step 2: Verify both branches**

Run on 1b: `npm run test -w canvas && npm run type-check -w canvas`. Expected: PASS with no references to the resolver.
Run on 1c: the same. Expected: PASS.

### Task 9c: Fixture extension, vitest resolver tests, docs

**Files:**
- Modify: `canvas/src/components/panel/CanvasPanel.graph.test.tsx`
- Create/modify: resolver-focused cases in `ItemMenu.test.tsx`, `PanelNodeLayer.test.tsx` (several already exist from `7fbf06ee`; review rather than recreate)
- Modify: `e2e/src/tests/canvas/canvas-graph.spec.ts`, `docs/canvas/model.md`

**Interfaces:**
- Consumes: `LinkResolverProvider`, `useLinkResolver`, `LinkableItem` from `@perses-dev/plugin-system` (PR 1a); `attributes` fields shipped inert in 1b.
- Produces: no new exports.

- [ ] **Step 1: Add `attributes` to the 1b fixture**

Extend the Task 9 fixture in `CanvasPanel.graph.test.tsx` with `attributes` on representative nodes and menu items (edge `attributes` may stay in the spec: they are inert). In the bare (no provider) render, assert these items are **inert**: no `href`, no pointer cursor — proof that `attributes` alone changes nothing without a host.

- [ ] **Step 2: Add the positive vitest suite**

Wrap the panel in the real `LinkResolverProvider` with a stub resolver, e.g. `(item) => 'https://example.com/' + item.label`. Assert:
- a resolved node/menu item renders as `<a href="https://example.com/<label>">`; edges never render as links in this PR;
- a resolver URL wins over the item's authored `url`;
- `copyText` menu items that also resolve render as links (both affordances at once);
- the resolver receives the expected `LinkableItem` (`source`, `role`, `label`, `attributes` carried through);
- a resolver returning `undefined` falls back to authored `url`, else renders inertly.
Keep the existing `7fbf06ee` sanitizer cases (a resolver returning `javascript:`/`data:` URLs must not navigate).

- [ ] **Step 3: Add negative-only Playwright coverage**

In `canvas-graph.spec.ts`, assert an `attributes`-carrying node in the e2e dashboard has no `href` and no pointer cursor (no provider is mounted), while an authored-`url` node still opens its link. Add no resolver scaffolding to the e2e dev app.

- [ ] **Step 4: Update the docs**

Replace the 1b placeholder text in `docs/canvas/model.md`'s "Links" section: item links come from the embedding application's `LinkResolverProvider`; `attributes` are the host's payload, opaque to Canvas; resolver URLs win over authored `url`s; without a provider there is no data-driven navigation, only authored `url`s. Mention playback affordances (hover preview, middle-click, open-in-new-tab) since items are real `<a>` elements.

- [ ] **Step 5: Run it all**

Run: `npm run test -w canvas`
Expected: PASS.

### Task 11: Repository checks and PR

- [ ] **Step 1: Run every repository check**

Run: `npm run lint && npm run format:check && npm run type-check && npm run test && make lint-plugins && make test-schemas-plugins && make golangci-lint && make checkformat-cue && make checklicense && make checkdocs`
Expected: all PASS. (Note: `npm run test` may need `@perses-dev/plugin-system` pinned to the released PR 1a version — update the dependency, no version bumps elsewhere.)

- [ ] **Step 2: Commit and open the PR**

```bash
git add canvas docs e2e
git commit -s -m "feat(canvas): resolve item links via the host link resolver"
```

PR description: the mechanism (resolver wins over authored `url`, sanitized, inert without a provider; nodes and menu entries link, edges deliberately do not), that this is the follow-up to the 1b PR (cross-linked) and consumes the `perses/shared` link-resolver PR (cross-linked, 1a), the vitest-only positive-testing rationale, and a link to the RFC issue. Do not mention Korrel8r as a requirement; cite it only as the motivating downstream consumer if asked.
