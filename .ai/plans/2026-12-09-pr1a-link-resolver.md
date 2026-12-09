# PR 1a: Link Resolver Extension Point Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a host-supplied link resolver to `@perses-dev/plugin-system` so an embedding application can turn panel data items into URLs that Perses renders as real links.

**Architecture:** One React context in `plugin-system/src/runtime/`, modelled exactly on the existing `RouterProvider` (same directory, same reason: panels cannot own application navigation). Synchronous and pure: `resolveLink(item) => string | undefined`. No provider, or `undefined`, means the item is not a link.

**Tech Stack:** TypeScript, React 18/19, vitest, `@testing-library/react`.

**Spec:** `.ai/plans/2026-12-09-graph-model-upstream-design.md` (sections "Intent", "Constraints", "Layer 1+2 — PR 1", "Sequencing")

**Repo:** `github.com/perses/shared`, clone at `~/src/perses-shared` (already cloned, `--depth 1`; re-clone with full history before committing).

## Global Constraints

- Node.js from `.nvmrc`, npm from `package.json`. Workspace commands: `npm run lint -w plugin-system`, `npm run type-check -w plugin-system`, `npm run test -w plugin-system`.
- Before completion: `npm run lint`, `npm run format:check`, `npm run type-check`, `npm run test`, `npm run build`, `make checklicense`.
- Every new source file carries the repository's Apache license header (copy from `src/runtime/RouterProvider.tsx`).
- Commits are DCO signed: `git commit -s`.
- Do not change package versions or dependency ranges.
- No new Oxlint warnings; no suppressions; follow `STYLEGUIDE.md` (oxfmt, single quotes, explicit return types).
- Exported types are public API: export only `LinkableItem`, `LinkResolver`, `LinkResolverProvider`, `useLinkResolver`, `LinkResolverContext`, nothing else.
- `plugin-system` must not import from higher layers (`dashboards`, `explore`).

## Review Focus

- No `LinkResolverProvider` mounted at all — the common case for a standalone Perses server; `useLinkResolver()` must return a resolver that yields `undefined`, silently (no `console.warn`, unlike `RouterContext`). Covered in Task 2.
- A resolver that throws — a buggy host must not take the dashboard down; the hook's returned resolver swallows the error, logs once via `console.error`, and yields `undefined`. Covered in Task 2.
- A host passing a new inline arrow on every render — the context value must be referentially stable per `resolveLink` identity so consumers memoizing on it do not loop. Covered in Task 2.
- A resolver returning a dangerous scheme (`javascript:`) — resolution itself does not sanitize; the documented contract is that consumers sanitize, and the JSDoc must say so. Covered in Task 2 (doc assertion in Task 3).
- Nested providers (an embedder inside an embedder) — the innermost provider wins. Covered in Task 2.

---

### Task 1: RFC document

**Files:**
- Create: `~/src/korrel8r/perses/.ai/rfc/graph-panel-and-link-resolver.md` (drafting location; the content is posted as a GitHub issue, not committed upstream)

**Interfaces:**
- Consumes: the design doc.
- Produces: nothing code-level. Posted before PR 1b review begins.

- [ ] **Step 1: Write the RFC**

Sections, in order: problem (correlation/topology graphs have no home in Perses today); the four layers (Canvas model extension, `GraphData`/`GraphQuery`, Korrel8r datasource, link resolver); why Canvas rather than a new panel; the `GraphData` shape from the design doc, verbatim; the link resolver API from Task 2, verbatim, with `RouterProvider` cited as precedent; the PR sequence table from the design doc; the two decisions needing maintainer input — a new core query data type, and an embedding extension point.

- [ ] **Step 2: Post it**

As a new issue on `perses/perses`, cross-linked from `perses/perses#4814`. Record the issue URL at the top of the local file.

- [ ] **Step 3: Commit the draft**

```bash
git add .ai/rfc/graph-panel-and-link-resolver.md
git commit -m "docs: RFC draft for graph panel and link resolver"
```

---

### Task 2: `LinkResolverProvider` and `useLinkResolver`

**Files:**
- Create: `~/src/perses-shared/plugin-system/src/runtime/LinkResolverProvider.tsx`
- Create: `~/src/perses-shared/plugin-system/src/runtime/LinkResolverProvider.test.tsx`
- Modify: `~/src/perses-shared/plugin-system/src/runtime/index.ts` (add `export * from './LinkResolverProvider';`)

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces, exported from `@perses-dev/plugin-system`:

```ts
export interface LinkableItem {
  /** What produced the item, so a host can recognise its own data and ignore the rest. */
  source?: { pluginKind?: string; datasourceName?: string };
  /** The item's role within its panel, e.g. 'node', 'edge', 'menu-item'. Panel-defined. */
  role?: string;
  id: string;
  label?: string;
  /** Source-specific payload carried through from the data, e.g. a query string. */
  attributes?: Record<string, unknown>;
}

export type LinkResolver = (item: LinkableItem) => string | undefined;

export const LinkResolverContext: React.Context<LinkResolver | undefined>;

export function LinkResolverProvider(props: {
  resolveLink: LinkResolver;
  children?: React.ReactNode;
}): ReactElement;

/** Always returns a resolver; yields undefined when no provider is mounted or the host declines. */
export function useLinkResolver(): LinkResolver;
```

- [ ] **Step 1: Write the failing tests**

In `LinkResolverProvider.test.tsx`, a `Probe` component that calls `useLinkResolver()` and renders the result for a fixed item `{ id: 'n1', role: 'node', attributes: { query: 'q' } }`:

```tsx
it('returns the URL from the provider', ...)            // renders 'https://example.com/n1'
it('yields undefined when no provider is mounted', ...)  // renders '' and expects no console.warn/error
it('yields undefined when the resolver declines', ...)   // resolver returns undefined
it('uses the innermost provider when nested', ...)
it('keeps the same resolver identity across re-renders with the same resolveLink', ...)
it('yields undefined and logs once when the resolver throws', ...) // console.error spy called once
it('passes source, role, label and attributes through unchanged', ...) // resolver spy receives the exact item
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test -w plugin-system -- LinkResolverProvider`
Expected: FAIL, cannot resolve `./LinkResolverProvider`.

- [ ] **Step 3: Implement the provider and hook**

In `LinkResolverProvider.tsx`, with the signatures from Interfaces. The hook wraps the context value in a `useCallback`/`useMemo` keyed on the context value, so a missing provider, a declining resolver and a throwing resolver all collapse to `undefined` at one place. JSDoc on `LinkResolver` states: resolution is synchronous and pure; the returned URL is untrusted and consumers must sanitize it before use; returning `undefined` means "not a link".

- [ ] **Step 4: Export it**

Add `export * from './LinkResolverProvider';` to `src/runtime/index.ts`, after `./RouterProvider`.

- [ ] **Step 5: Run tests, lint and type-check**

Run: `npm run test -w plugin-system -- LinkResolverProvider && npm run lint -w plugin-system && npm run type-check -w plugin-system`
Expected: PASS, no warnings.

- [ ] **Step 6: Commit**

```bash
git add plugin-system/src/runtime/LinkResolverProvider.tsx plugin-system/src/runtime/LinkResolverProvider.test.tsx plugin-system/src/runtime/index.ts
git commit -s -m "feat(plugin-system): add LinkResolverProvider for host-supplied item links"
```

---

### Task 3: Documentation and repository checks

**Files:**
- Modify: `~/src/perses-shared/plugin-system/README.md` (new "Link resolution" section)

**Interfaces:**
- Consumes: `LinkResolverProvider`, `useLinkResolver`, `LinkableItem` from Task 2.
- Produces: nothing code-level.

- [ ] **Step 1: Document it**

A "Link resolution" section in `plugin-system/README.md`: why it exists (item URLs are embedder-specific; panels must not know application URL schemes), a `LinkResolverProvider` usage example wrapping a dashboard, a panel-side `useLinkResolver()` example that sanitizes before rendering an `<a href>`, and the explicit statement that without a provider there is no navigation.

- [ ] **Step 2: Run the full repository checks**

Run: `npm run lint && npm run format:check && npm run type-check && npm run test && npm run build && make checklicense`
Expected: all PASS.

- [ ] **Step 3: Commit and open the PR**

```bash
git add plugin-system/README.md
git commit -s -m "docs(plugin-system): document link resolution"
```

PR description: the embedding problem, `RouterProvider` as precedent, the "no resolver, no navigation" rule, and a link to the RFC issue from Task 1. State that `perses/plugins` Canvas is the first consumer.
