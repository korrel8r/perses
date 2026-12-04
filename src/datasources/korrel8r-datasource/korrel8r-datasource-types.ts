import type { HTTPProxy } from "@perses-dev/spec";
import type { DatasourceClient } from "@perses-dev/plugin-system";

export interface Korrel8rDatasourceSpec {
  directUrl?: string;
  proxy?: HTTPProxy;
  /**
   * Per-request timeout in seconds. Deep neighbor traversals can take much
   * longer than the default; raise this for slow clusters.
   */
  timeoutSeconds?: number;
}

/** Used when the datasource spec does not set timeoutSeconds. */
export const DEFAULT_REQUEST_TIMEOUT_SECONDS = 60;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * True for Korrel8r's {"error": ...} response body, whatever the HTTP status.
 * Both the datasource client and the panel's failure handling use this one
 * guard so they cannot drift on what counts as an error body.
 */
export function isErrorBody(value: unknown): value is { error: unknown } {
  return isRecord(value) && "error" in value;
}

// Minimal Korrel8r graph API shapes. Extend these as the renderer is implemented.
// Korrel8r omits edges when there are none (for example a single-node graph).
export interface Korrel8rGraph {
  nodes: Array<{
    class: string;
    count: number;
    queries?: Array<{
      query: string;
      count: number;
      statuses?: Array<{ status: string; count: number }>;
    }>;
  }>;
  edges?: Array<{
    start: string;
    goal: string;
    rules?: Array<{ name: string }>;
  }>;
}

export interface GraphStart {
  queries: string[];
  constraint?: { start?: string; end?: string; limit?: number };
}

/** Preserves the entire response body for non-2xx graph requests. */
export class Korrel8rHTTPError extends Error {
  constructor(
    readonly status: number,
    readonly statusText: string,
    readonly body: unknown,
    readonly source: "direct" | "proxy" = "direct",
  ) {
    super(`Korrel8r request failed: ${status} ${statusText}`);
    this.name = "Korrel8rHTTPError";
  }
}

/** An unexpected successful response; retain its raw body for diagnosis. */
export class Korrel8rResponseError extends Error {
  constructor(readonly body: unknown) {
    super("Korrel8r returned an invalid graph response");
    this.name = "Korrel8rResponseError";
  }
}

export interface Korrel8rDatasourceClient extends DatasourceClient {
  listDomains(
    signal?: AbortSignal,
  ): Promise<Array<{ name: string; description?: string }>>;
  listClasses(domain: string, signal?: AbortSignal): Promise<string[]>;
  /** Omit depth to use the Korrel8r server default; 0 returns only the start. */
  graphNeighbors(
    start: GraphStart,
    depth?: number,
    signal?: AbortSignal,
  ): Promise<Korrel8rGraph>;
  graphGoals(
    start: GraphStart,
    goals: string[],
    signal?: AbortSignal,
  ): Promise<Korrel8rGraph>;
}
