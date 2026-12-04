import type { Korrel8rGraph } from "../../datasources/korrel8r-datasource/korrel8r-datasource-types";
import { sameClass } from "./k8sClass";
import { queryClass } from "./queryCompletion";

// Renderer-neutral model: no Perses, ECharts, or PatternFly dependencies.
export interface TopologyNode {
  id: string; // Korrel8r class; also used as the endpoint of directed edges.
  label: string;
  count: number;
  queries: Array<{
    query: string;
    count: number;
    statuses: Array<{ status: string; count: number }>;
  }>;
  isStart: boolean;
  isGoal: boolean;
  /** Optional embedding-specific availability; Korrel8r does not supply this. */
  unavailableReason?: string;
}

export interface TopologyEdge {
  id: string;
  source: string;
  target: string;
  ruleNames: string[];
}

export interface TopologyGraph {
  nodes: TopologyNode[];
  edges: TopologyEdge[];
}

export interface TopologyContext {
  startQueries?: readonly string[];
  goalClasses?: readonly string[];
}

/** Key a list of {id} items by id, for lookup during event handling. */
export function byId<T extends { id: string }>(
  items: readonly T[],
): Map<string, T> {
  return new Map(items.map((item) => [item.id, item]));
}

/** Convert Korrel8r's class graph without modifying the response or its ordering. */
export function toTopologyGraph(
  graph: Korrel8rGraph,
  { startQueries = [], goalClasses = [] }: TopologyContext = {},
): TopologyGraph {
  const startClasses = startQueries.map(queryClass);
  // Start queries and goals may use versionless k8s classes, nodes never do.
  const matches = (names: readonly string[], fullName: string) =>
    names.some((name) => sameClass(name, fullName));
  return {
    nodes: graph.nodes.map((node) => ({
      id: node.class,
      label: node.class,
      count: node.count,
      queries: (node.queries ?? []).map((query) => ({
        query: query.query,
        count: query.count,
        // Keep the renderer model independent of cached API results.
        statuses: (query.statuses ?? []).map((status) => ({ ...status })),
      })),
      isStart: matches(startClasses, node.class),
      isGoal: matches(goalClasses, node.class),
    })),
    edges: (graph.edges ?? []).map((edge, index) => ({
      id: `${edge.start}->${edge.goal}#${index}`,
      source: edge.start,
      target: edge.goal,
      ruleNames: (edge.rules ?? []).map((rule) => rule.name),
    })),
  };
}
