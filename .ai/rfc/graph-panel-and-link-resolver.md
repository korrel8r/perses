<!--
Draft reply to github.com/perses/perses/discussions/4814 (Design Discussions).
POSTED (2026-12-11) as a comment in that discussion:
https://github.com/perses/perses/discussions/4814#discussioncomment-20271404
-->

Here's a more detailed plan, it needs more than a `perses/spec` PR, so we'd like feedback on the approach.

## Design

**1. Canvas model extension.** Add optional per-item presentation to Canvas's existing node and edge model: `status`, `badges`, `tooltip`, a context `menu`, edge labels and tooltips, and layered (dagre) layouts (`top-down`, `left-right`) alongside the existing force layout. All fields are optional and backward compatible; a spec without them renders exactly as today.

**2. `GraphData` and `GraphQuery`.** A new query data type and query plugin type. Its shape deliberately mirrors the Canvas additions, so rendering is a direct mapping:

```ts
interface GraphData { nodes: GraphDataNode[]; edges: GraphDataEdge[] }

interface GraphDataNode {
  id: string;
  label?: string;
  kind?: 'rectangle' | 'icon' | 'text';   // as in Canvas
  icon?: string;                          // Canvas icon name; the source picks it
  status?: ItemStatus;    // 'ok' | 'info' | 'warning' | 'error'
  badges?: Badge[];       // { text, status? }
  tooltip?: string;
  menu?: MenuItem[];      // { id, label, badges?, copyText?, attributes? }
  attributes?: Record<string, unknown>;   // source-specific; never rendered
}

interface GraphDataEdge {
  id?: string; source: string; target: string;
  label?: string; tooltip?: string;
  attributes?: Record<string, unknown>;
}
```

It is the Canvas node/edge model minus geometry and presentation (position, size, colour and size modes, anchors, stroke, query bindings), so the mapping is a plain copy plus layout. A numeric `value` for threshold colouring is deliberately left out until a source needs it.


**3. Korrel8r datasource and `GraphQuery` plugin** in `perses/plugins`, converting the Korrel8r REST graph to `GraphData`, with its own query editor. This is the only Korrel8r-specific part.

## Two things beyond the two-PR split

**`GraphQuery` touches three repos, not one.** `GraphData` goes in `perses/spec`. But a query type also needs `GraphQueryPlugin` and a `GraphQuery` branch in `DataQueriesProvider` in `perses/shared`, and `KindGraphQuery` in `perses/perses` (the Go `plugin.Kind` enum and `Kind.IsQuery()`), otherwise the server rejects the kind. We'd open these as one cross-linked change.

**Link resolution.** Graph items need to be clickable, but an item's URL depends on the application Perses is embedded in: a console's URLs are valid only in that console. So the host supplies a resolver and Canvas renders what it returns:

```ts
interface LinkableItem {
  source?: { pluginKind?: string; datasourceName?: string };
  role?: string;          // 'node' | 'edge' | 'menu-item', panel-defined
  id: string;
  label?: string;
  attributes?: Record<string, unknown>;   // e.g. a query string
}

type LinkResolver = (item: LinkableItem) => string | undefined;
function LinkResolverProvider(props: { resolveLink: LinkResolver; children?: ReactNode }): ReactElement;
function useLinkResolver(): LinkResolver;
```

It is synchronous and pure, so items render as real `<a href>` (hover preview, middle-click, open-in-new-tab). Returned URLs are sanitized by the consumer. With no provider, or when it returns `undefined`, the item is simply not a link. `RouterProvider` is the precedent: panels can't own the host's routing, and here the host also owns where an item points. It would live in `perses/shared` (`plugin-system`), because a React context must be shared between the host and the federated plugin, and plugin packages aren't in the host's share scope.

## Proposed sequence

| PR | Repo | Content |
|----|------|---------|
| 1a | `perses/shared` | `LinkResolverProvider` and `useLinkResolver` |
| 1b | `perses/plugins` | Canvas model, decorations, menus, links, layered layout, schema, Go SDK, docs |
| 2 | `perses/spec`, `perses/shared`, `perses/perses` | `GraphData`, `GraphQuery`, Go kind |
| 3 | `perses/plugins` | Canvas `GraphQuery` source; Korrel8r datasource and query plugin |

1a and 1b are useful without the rest: Canvas gains tooltips, badges, context menus and a hierarchical layout whether or not `GraphQuery` lands. We have 1a and 1b implemented locally and will open PRs once they've had internal review.

## Questions

1. Is `LinkResolverProvider` acceptable in `plugin-system`, next to `RouterProvider`? Without it graph items can't navigate in an embedded Perses, and URL templates in dashboard specs can't express per-item, per-application link logic.
2. Does the `GraphData` shape above look right, or would you change it before we freeze it in `perses/spec`?
