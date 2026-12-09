// Copyright The Perses Authors
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import type { DatasourcePlugin } from '@perses-dev/plugin-system';

import {
  DEFAULT_REQUEST_TIMEOUT_SECONDS,
  isErrorBody,
  isRecord,
  Korrel8rHTTPError,
  Korrel8rResponseError,
} from './korrel8r-datasource-types';
import type {
  GraphStart,
  Korrel8rDatasourceClient,
  Korrel8rDatasourceSpec,
  Korrel8rGraph,
} from './korrel8r-datasource-types';
import { Korrel8rDatasourceEditor } from './Korrel8rDatasourceEditor';

// Korrel8r may encode an empty list as null or omit it.
const absent = (value: unknown): boolean => value === undefined || value === null;

const validCount = (count: unknown): boolean => typeof count === 'number' && Number.isSafeInteger(count) && count >= 0;

const validQueries = (queries: unknown): boolean =>
  absent(queries) ||
  (Array.isArray(queries) &&
    queries.every(
      (query) =>
        isRecord(query) &&
        typeof query.query === 'string' &&
        validCount(query.count) &&
        (absent(query.statuses) ||
          (Array.isArray(query.statuses) &&
            query.statuses.every(
              (status: unknown) => isRecord(status) && typeof status.status === 'string' && validCount(status.count),
            ))),
    ));

function isGraph(value: unknown): value is Korrel8rGraph {
  if (!isRecord(value) || !Array.isArray(value.nodes)) return false;
  return (
    value.nodes.every(
      (node: unknown) =>
        isRecord(node) &&
        typeof node.class === 'string' &&
        node.class.length > 0 &&
        validCount(node.count) &&
        validQueries(node.queries),
    ) &&
    (absent(value.edges) ||
      (Array.isArray(value.edges) &&
        value.edges.every(
          (edge: unknown) =>
            isRecord(edge) &&
            typeof edge.start === 'string' &&
            edge.start.length > 0 &&
            typeof edge.goal === 'string' &&
            edge.goal.length > 0 &&
            (absent(edge.rules) ||
              (Array.isArray(edge.rules) &&
                edge.rules.every((rule: unknown) => isRecord(rule) && typeof rule.name === 'string'))),
        )))
  );
}

const REQUEST_TIMEOUT_MS = DEFAULT_REQUEST_TIMEOUT_SECONDS * 1000;

function requestSignal(
  signal: AbortSignal | undefined,
  timeoutMs: number,
): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const abort = (): void => controller.abort(signal?.reason);
  if (signal?.aborted) abort();
  else signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => controller.abort(new Error('Korrel8r request timed out')), timeoutMs);
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    },
  };
}

// Configure the datasource URL to point at the Korrel8r API v1alpha1 root.
const createClient: DatasourcePlugin<Korrel8rDatasourceSpec, Korrel8rDatasourceClient>['createClient'] = (
  spec,
  options,
) => {
  const baseUrl = spec.directUrl || options.proxyUrl;
  if (!baseUrl) throw new Error('Configure a Korrel8r direct URL or HTTP proxy');
  // A bad spec value (fraction, zero, negative) falls back to the default.
  const { timeoutSeconds } = spec;
  const timeoutMs =
    timeoutSeconds !== undefined && Number.isSafeInteger(timeoutSeconds) && timeoutSeconds > 0
      ? timeoutSeconds * 1000
      : REQUEST_TIMEOUT_MS;

  // Perses's fetch helper discards structured non-2xx response bodies. Use
  // browser fetch for both graph and metadata requests, via the same proxy
  // and server-side credentials when a proxy datasource is configured.
  // GET without a body, POST graph requests with one.
  const request = async (path: string, signal?: AbortSignal, body?: unknown): Promise<unknown> => {
    const post = body !== undefined;
    const url = new URL(baseUrl, globalThis.location?.href);
    url.pathname = `${url.pathname.replace(/\/+$/, '')}${path}`;
    if (post) url.searchParams.set('rules', 'true');
    const bounded = requestSignal(signal, timeoutMs);
    try {
      const response = await globalThis.fetch(
        baseUrl.startsWith('/') ? `${url.pathname}${url.search}` : url.toString(),
        {
          method: post ? 'POST' : 'GET',
          ...(post && {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          }),
          signal: bounded.signal,
        },
      );
      if (!response.ok) {
        const text = await response.text();
        let errorBody: unknown;
        try {
          errorBody = JSON.parse(text) as unknown;
        } catch {
          errorBody = text; // Preserve non-JSON proxy errors too.
        }
        throw new Korrel8rHTTPError(
          response.status,
          response.statusText,
          errorBody,
          spec.directUrl ? 'direct' : 'proxy',
        );
      }
      return (await response.json()) as unknown;
    } catch (error) {
      if (bounded.signal.aborted && !signal?.aborted)
        throw new Error(`Korrel8r request timed out after ${Math.round(timeoutMs / 1000)} seconds`, { cause: error });
      throw error;
    } finally {
      bounded.cleanup();
    }
  };

  const graphRequest = async (path: string, body: unknown, signal?: AbortSignal): Promise<Korrel8rGraph> => {
    const result = await request(path, signal, body);
    // Korrel8r can omit or null out empty slices. Normalize those before
    // validating so the renderer always receives arrays.
    const graph =
      isRecord(result) && !isErrorBody(result)
        ? {
            ...result,
            nodes: result.nodes ?? [],
            ...(result.edges === null || result.edges === undefined ? { edges: [] } : {}),
          }
        : result;
    if (!isGraph(graph)) throw new Korrel8rResponseError(result);
    return graph;
  };

  return {
    listDomains: async (signal?: AbortSignal) => {
      const result = await request('/domains', signal);
      if (
        !Array.isArray(result) ||
        !result.every(
          (d) =>
            isRecord(d) &&
            typeof d.name === 'string' &&
            (d.description === undefined || typeof d.description === 'string'),
        )
      )
        throw new Korrel8rResponseError(result);
      return result as Array<{ name: string; description?: string }>;
    },
    listClasses: async (domain: string, signal?: AbortSignal) => {
      const result = await request(`/domain/${encodeURIComponent(domain)}/classes`, signal);
      if (!Array.isArray(result) || !result.every((c) => typeof c === 'string'))
        throw new Korrel8rResponseError(result);
      return result as string[];
    },
    graphNeighbors: (start: GraphStart, depth?: number, signal?: AbortSignal) =>
      // An omitted depth leaves the default to Korrel8r; 0 is a valid request.
      graphRequest('/graphs/neighbors', depth === undefined ? { start } : { start, depth }, signal),
    graphGoals: (start: GraphStart, goals: string[], signal?: AbortSignal) =>
      graphRequest('/graphs/goals', { start, goals }, signal),
  };
};

export const Korrel8rDatasource: DatasourcePlugin<Korrel8rDatasourceSpec, Korrel8rDatasourceClient> = {
  createClient,
  OptionsEditorComponent: Korrel8rDatasourceEditor,
  createInitialOptions: () => ({ directUrl: '' }),
};
