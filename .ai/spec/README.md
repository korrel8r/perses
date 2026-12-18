# Korrel8r Perses Plugins — Specifications

> **Status (2026-12-16): The prototype in this repository is obsolete.** The Korrel8r plugin has been re-implemented upstream: the graph is rendered by the **Canvas panel** and a **GraphQuery** plugin in `perses/plugins`, with a Korrel8r datasource and query plugin on top. This repository no longer produces a shippable plugin; it exists to **co-ordinate the upstream effort** (design, plans and PR tracking in `.ai/plans/`). The `what/` and `how/` specs below describe the obsolete prototype and are kept as historical reference.

Prototype Perses plugin (`@perses-dev/korrel8r-plugin`, module `Korrel8r`) that adds a **Korrel8r Datasource** and a **Korrel8r Graph Panel**. The datasource talks to the Korrel8r REST API (`/api/v1alpha1`) directly or through a Perses HTTP proxy; the panel requests correlation graphs (neighbors or goals) and renders them as an interactive topology. These specs cover both plugins, their CUE schemas, the build/packaging as a module-federation plugin, and the local demo/test tooling.

## Structure

| Layer          | Path                  | Purpose                                                                                                  |
|----------------|-----------------------|----------------------------------------------------------------------------------------------------------|
| **what/**      | `.ai/spec/what/`      | System contracts. What the system must do — behavioral rules, APIs, data formats, configuration surface. |
| **how/**       | `.ai/spec/how/`       | Codebase map. How the code is organized — file layout, call graphs, patterns, key abstractions.          |
| **decisions/** | `.ai/spec/decisions/` | Architectural decision records (NNNN-slug.md).                                                           |

## Scope

In scope: everything in this repository. The plugin is the `korrel8r/` workspace (`src/`, `schemas/`, `sdk/go/`, `cue.mod/`) with its docs in `docs/korrel8r/`; `demo/`, `scripts/*.sh`, `testdata/`, `.ai/` and `ARCHITECTURE.md` are repository-only. The root tooling files and `scripts/<go tools>` are copies of perses/plugins (`scripts/sync-upstream.sh`); see `decisions/0006-mirror-upstream-layout.md`.

Out of scope: the Korrel8r server itself (github.com/korrel8r/korrel8r), the Perses server/UI (github.com/perses/perses), and any embedding application (e.g. the OpenShift console) that supplies panel callbacks. The repository is a staging ground for an eventual contribution to github.com/perses/plugins.

## Audience

AI agents. Content is optimized for precision and machine consumption. Humans should start with `ARCHITECTURE.md` and `README.md` at the repository root.

## Quick Start

| Task                                                       | Start here                                                              |
|------------------------------------------------------------|-------------------------------------------------------------------------|
| Understand the system                                      | `what/system-overview.md`                                               |
| Change datasource HTTP behavior, timeouts, errors          | `what/datasource.md`, `how/datasource-client.md`                        |
| Change panel options, request logic, error display         | `what/graph-panel.md`, `how/project-structure.md`                       |
| Change graph layout, zoom/pan/drag, icons, tooltips        | `what/graph-panel.md` (Rendering/Interaction), `how/graph-rendering.md` |
| Change query/goal editing and autocompletion               | `what/graph-panel.md` (Query editor), `how/query-editor.md`             |
| Change CUE schemas, Go SDK, federation, build, demo, tests | `how/build-and-test.md`                                                 |
| Learn Korrel8r vocabulary                                  | `glossary.md`                                                           |
| Understand why something is the way it is                  | `decisions/`                                                            |

## Cross-Reference

| what/                     | how/                                                                        |
|---------------------------|-----------------------------------------------------------------------------|
| `what/system-overview.md` | `how/project-structure.md`, `how/build-and-test.md`                         |
| `what/datasource.md`      | `how/datasource-client.md`                                                  |
| `what/graph-panel.md`     | `how/project-structure.md`, `how/graph-rendering.md`, `how/query-editor.md` |

## Conventions

- **Rule numbering:** behavioral rules are numbered sequentially within each what/ file. Numbers are stable identifiers — do not renumber when a rule is removed (leave a gap) or inserted (use sub-numbers like 16a, 16b). This keeps external references (Jira comments, PR descriptions) valid.
- **Planned changes lifecycle:** unimplemented behavior is marked `[PLANNED]` or `[PLANNED: TICKET-XXXX]` inline next to the rule it affects. When implemented: update the rule text to describe actual behavior and change the marker to `[DONE: TICKET-XXXX]`. `[DONE]` markers are cleanup candidates — remove them in a subsequent pass once the rule text fully reflects the shipped behavior. In Planned Changes tables, strike through completed entries (`~~TICKET~~`) rather than deleting them, so readers can see what changed recently. The repository README's numbered TODO list is the current source of planned work; Planned Changes tables reference it as `README TODO n`.
- **Constraints:** component-specific constraints go in the relevant what/ file's Constraints section, co-located with behavioral rules. Development conventions (build/test commands) live in `AGENTS.md` and the repository `README.md`.
- **Authority:** what/ specs are authoritative for behavior. how/ specs are authoritative for implementation. When they conflict, what/ wins. When the spec and code disagree, verify against code and tests, then fix whichever is wrong.
- **When to create a new file vs. extend an existing one:** if the new concern has its own lifecycle, configuration surface, and can be understood independently, it gets its own file. If it's a capability added to an existing component, it goes in that component's file.
