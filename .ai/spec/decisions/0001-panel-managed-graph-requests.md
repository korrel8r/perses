# 0001: Panel-managed graph requests

**Status:** Accepted
**Date:** 2026-11 (recorded retroactively from code comments)

## Context

Perses panels normally consume query plugins that return `TimeSeriesData` (or other built-in result types). No built-in Perses query type returns a graph of classes and rules.

## Decision

The graph panel stores its request (`startQuery`, `mode`, `goals`, `depth`, `limit`) in the panel spec, edits it in a custom **Query** tab, hides Perses's query editor (`hideQueryEditor: true`, `supportedQueryTypes: []`), and calls the Korrel8r datasource client itself via react-query.

## Consequences
- Graph requests don't participate in Perses's query model (variables interpolation, query inspector, etc.).
- Revisit if Perses gains a graph-specific query type (README TODO 5).
