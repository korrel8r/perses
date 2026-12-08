# 0006: Mirror the perses/plugins layout

**Status:** Accepted
**Date:** 2026-12

## Context

The plugin is meant to be contributed to `perses/plugins`, a monorepo with shared tooling (rsbuild, vitest, oxlint/oxfmt, Go scripts, Makefile) and one directory per plugin. Reviewers will accept a plugin that looks like the others; a stand-alone layout (jest, eslint, a custom federation config, repository-root `src/`) would have to be rewritten at contribution time, and drift between the two while upstream moves would be costly.

## Decision

This repository is organized as a one-plugin copy of perses/plugins:

- the plugin lives in the `korrel8r/` workspace and its docs in `docs/korrel8r/`; together with a few root edits (`docs/nav.yaml`, the root `package.json` workspaces, CODEOWNERS) they are the whole upstream pull request;
- shared tooling at the root (and `scripts/<go tools>`, `Makefile.upstream`) is copied by `scripts/sync-upstream.sh` and never edited here;
- repository-only material (`demo/`, `scripts/*.sh`, `testdata/`, `.ai/`, `ARCHITECTURE.md`, the root `README.md` and `Makefile`) stays outside `korrel8r/` and is not part of the pull request.

The plugin follows upstream's conventions: peer dependencies and versions of other plugins, `createConfigForPlugin`, vitest, oxlint (no warnings, no new broad suppressions) and oxfmt, license headers, a Go SDK, CUE schema tests, and documentation checked by mdox.

## Consequences

- Contribution is a copy plus a few root edits, and upstream changes can be absorbed by re-running the sync script.
- We inherit upstream's toolchain requirements (Node 24, npm 11, a recent Go) and its version churn.
- Anything specific to this repository must stay out of `korrel8r/` or be easy to strip (see 0007).
- The repository stays in this form until the upstream plugin is accepted; then it may become a downstream demo and test harness.
