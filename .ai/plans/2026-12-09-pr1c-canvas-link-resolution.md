# PR 1c: Canvas Link Resolution Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wire Canvas items (nodes and menu items) to the host link resolver from PR 1a so the `attributes` shipped inert in 1b become real, sanitized links — navigable in an embedding application such as the OpenShift console, inert in standalone Perses. No new spec fields; behaviour only. **Edges are out of scope** (scope decision, 2026-12-11): `EdgeSpec.attributes` stay inert; a follow-up may make edges linkable.

**Architecture:** `useLinkResolver()` from `@perses-dev/plugin-system` (PR 1a) is consumed by `itemLinks.ts`, which builds hrefs from `LinkableItem`s; layers and the item menu render resolved items as `<a href>`, unresolved items inertly. Behavioural rules are in "Global Constraints" below.

**Spec:** `.ai/plans/2026-12-09-graph-model-upstream-design.md` (sections "Layer 1+2 — PR 1", "Sequencing and repository split").

**Repo:** `github.com/perses/plugins`, clone at `~/src/perses-plugins`. Depends on **PR 1a being released** (a published `@perses-dev/plugin-system` version exporting `useLinkResolver`), not just merged. Sequenced **last**, after PRs 1b, 2 and 3.

**Testing decision (agreed):** positive link behaviour is tested **vitest only** — the real `LinkResolverProvider` with a stub resolver, at component level. No resolver scaffolding is added to the e2e dev app; Playwright additions cover only negative behaviour (see Task 9c).

## Status (synced with `~/src/perses-plugins`, 2026-12-15; **2026-12-17:** 1b was rebased onto `main`@`928c1a9f` → `946d9f3c`; 1c was rebased onto it 2026-12-17 → `733fb681`, canvas 361/361 green)

Attempted the rebase of `perses/link-resolver-1` (`7e672612`) onto 1b's current tip (`22808fa2`,
after the icons merge): **not clean, and the conflict is semantic, not mechanical.** 1b's model moved
on further than the old "no-ids"/"copyText→url" notes below anticipated:

- `ItemMenu.tsx` **already renders a `url`-bearing `GraphMenuItem` as a real `<a href>` itself**, with no
  `hrefFor` callback prop at all — the caller (`PanelNodeLayer`) resolves+sanitizes each item's `url`
  before handing the menu its items. There is no copy-to-clipboard anywhere in 1b (confirms the
  earlier "drop copy-to-clipboard entirely" decision is already upstream, not something 1c needs to
  remove from the *model* — only from its own now-obsolete diff).
- `PanelNodeLayer.tsx` **already has a `resolveUrl(url, variableValues)` helper** doing exactly the
  sanitize+interpolate step the old `useItemHref` did, used for both the node's own `href` and (via
  `handleOpenMenu`) every menu item's `url` before `ItemMenu` ever sees it.
- 1b's `CanvasPanel.graph.test.tsx` fixture **already carries `attributes`** on representative nodes
  and menu items (Task 9c Step 1's work is already upstream, done as part of 1b's own Task 9, not as
  a separate 1c addition).

So 1c's real remaining job is narrower than the old diff: thread `useLinkResolver()` into the single
`resolveUrl` call site (made into one `useItemHref` hook, replacing `resolveUrl`, used for both the
node `href` and each menu item's `url`, resolver-wins-over-authored-`url`), consuming `LinkableItem`
with **no `id` field** (confirmed against `~/src/perses-shared` `perses/link-resolver-0` —
`{ source?, role?, label?, attributes? }`). `ItemMenu.tsx` needs **no changes at all**: it already
just renders whatever `url` it's handed. The old `7e672612` diff's `ItemMenu.tsx`/`ItemMenu.test.tsx`
hunks (hrefFor prop, copy icon, live region) are obsolete and are dropped, not merged.

**Done, 2026-12-15.** Implemented on branch `perses/link-resolver-2` (off `perses/graph-model-0` @
`22808fa2`), squashed to a single commit, now `48d71f8a` after a fix pass: `itemLinks.ts` rewritten
fresh (Task A), `PanelNodeLayer` wired to it (Task B, `ItemMenu.tsx` untouched as predicted), the
positive resolver suite added to `CanvasPanel.graph.test.tsx` and the docs rewritten (Task 9c).
Developed and tested against a local build of `~/src/perses-shared` `perses/link-resolver-0` @
`a2646d1e` (rebuilt `dist/` after fixing a contaminated `node_modules/@perses-dev/spec` from earlier
branch-switching; installed into `~/src/perses-plugins` by overwriting the hoisted
`node_modules/@perses-dev/plugin-system` directly, since `npm install`, even `--force`, kept
resolving the registry-published version instead of the local tarball — see the ledger for the full
finding). A fresh-context review (OK with notes) found two Important doc inconsistencies — leftover
"planned link-resolver" wording in `docs/canvas/model.md` contradicting its own new `## Links`
section, and `EdgeSpec.attributes`'s JSDoc in `model.ts` wrongly claiming edges are passed to the
resolver — both fixed and amended into the squashed commit, plus a regression test proving an edge's
`attributes` never reach the resolver. Verified post-fix: `npm run test -w canvas` 358/358,
type-check/lint/format clean (repo-wide lint/type-check/test also verified pre-fix at 33/33/34
workspaces respectively; re-verifying repo-wide after the fix pass is optional since the fix touched
only `canvas` and `docs/canvas`). Old branch `perses/link-resolver-1` @ `7e672612` is obsolete, kept
for history. **Remaining: Task 11 Step 2** (open the PR) — stays unopened, blocked on PR 1a released
and on 1b/2/3 landing, per the master design's sequencing.

**Rebase note (2026-12-14, superseded above):** 1b was squashed to `e0f64704`, then rebased again
2026-12-14 onto `origin/main` (which now includes the icons PR) → `22808fa2`. Rebase onto
`22808fa2`.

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

> **Superseded 2026-12-15:** the "No-ids change" and "Rebase warning" notes below were written against the old `hrefFor`/`copyText` shape. 1b's actual current shape (confirmed 2026-12-15) needs neither note acted on separately — see "Status" above. Kept for history.

> **No-ids change (2026-12-11):** `LinkableItem.id` was removed from PR 1a (perses/shared#497). `LinkableSource` (the new `itemLinks.ts`) has no `id` field either.

### Task A: Rewrite `itemLinks.ts`/`itemLinks.test.tsx` against the current `LinkableItem` shape

**Files:**
- Modify: `canvas/src/utils/itemLinks.ts`, `canvas/src/utils/itemLinks.test.tsx`

**Interfaces:**
- Consumes: `LinkResolver`, `LinkResolverProvider`, `useLinkResolver`, `LinkableItem` from `@perses-dev/plugin-system` (local tarball of `perses/link-resolver-0` @ `a2646d1e` until released).
- Produces: `useItemHref(): (role: 'node' | 'menu-item', item: { label?: string; attributes?: Record<string, unknown> }, authoredUrl: string | undefined) => string | undefined` — replaces `PanelNodeLayer.tsx`'s local `resolveUrl` entirely (Task B consumes this).

- [ ] Write failing tests for: resolver URL used when present; authored `url` fallback when the resolver returns `undefined`; `undefined` result when neither resolves (no href); no provider mounted falls back to authored `url`; sanitizer rejects `javascript:`/`data:`/variable-supplied-scheme from *either* source; the resolver receives `{ role, label, attributes, source: { pluginKind: 'Canvas' } }` with no `id` key.
- [ ] Implement, run RED→GREEN, commit.

### Task B: Wire `useItemHref` into `PanelNodeLayer`

**Files:**
- Modify: `canvas/src/components/panel/PanelNodeLayer.tsx` (delete the local `resolveUrl` function; call `useItemHref()` for the node's own `href` and, inside `handleOpenMenu`, for each menu item's `url`)

**Interfaces:** Consumes Task A's `useItemHref`. No change to `ItemMenu.tsx` — it keeps rendering whatever `url` it's handed, exactly as today.

- [ ] Write failing tests in `PanelNodeLayer.test.tsx` for: a node's authored `url` still works with no provider (regression); a mounted resolver overrides it; a menu item's `url` goes through the same precedence.
- [ ] Implement, run RED→GREEN, commit.

### Task 9c: Positive resolver suite and docs

**Files:**
- Modify: `canvas/src/components/panel/CanvasPanel.graph.test.tsx` (fixture already has `attributes`, from 1b's own Task 9 — add a new describe block, do not duplicate the fixture)
- Modify: `docs/canvas/model.md`

- [ ] Add the positive vitest suite: wrap the panel in the real `LinkResolverProvider` with a stub resolver; assert a resolved node/menu item renders as `<a href>`; a resolver URL wins over the item's authored `url`; a resolver returning `undefined` falls back to authored `url`, else renders inertly; edges never render as links.
- [ ] Update `docs/canvas/model.md`'s "Links" section: item links come from the embedding application's `LinkResolverProvider`; `attributes` are the host's payload, opaque to Canvas; resolver URLs win over authored `url`s; without a provider there is no data-driven navigation, only authored `url`s; playback affordances (hover preview, middle-click, open-in-new-tab) since items are real `<a>` elements.
- [ ] **Playwright coverage deferred** — no e2e canvas dashboard exists; do it if/when one is created.
- [ ] Run `npm run test -w canvas`, expect PASS. Commit.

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
