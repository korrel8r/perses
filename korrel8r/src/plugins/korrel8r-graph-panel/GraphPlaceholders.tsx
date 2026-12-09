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

import { Box, CircularProgress, SvgIcon, Typography } from '@mui/material';
import type { ReactElement, ReactNode } from 'react';

const node = (cx: number, cy: number): ReactElement => (
  <circle cx={cx} cy={cy} r={2.2} fill="none" stroke="currentColor" strokeWidth="1.5" />
);
// Solid links trimmed to each circle's edge, not its center.
const link = (x1: number, y1: number, x2: number, y2: number): ReactElement => (
  <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth="1.5" />
);

/** A conventional hierarchical graph (one top node above three lower
 * nodes), outlined circles joined by solid edge-to-edge links. */
function GraphGlyph(props: { opacity?: number }): ReactElement {
  return (
    <SvgIcon sx={{ fontSize: 48, opacity: props.opacity }} aria-hidden>
      {link(10.63, 9.72, 5.37, 16.28)}
      {link(12, 10.2, 12, 15.8)}
      {link(13.37, 9.72, 18.63, 16.28)}
      {node(12, 8)}
      {node(4, 18)}
      {node(12, 18)}
      {node(20, 18)}
    </SvgIcon>
  );
}

/** Centered placeholder with a glyph, heading, and caption. The <output>
 * element is an implicit live region (role "status"). */
function Placeholder(props: { busy?: boolean; gap?: number; children: ReactNode }): ReactElement {
  return (
    <Box
      component="output"
      aria-busy={props.busy || undefined}
      sx={{
        flex: '1 1 0',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: props.gap ?? 0.5,
        m: 1,
        border: 2,
        borderStyle: 'dashed',
        borderColor: 'divider',
        borderRadius: 1,
        color: 'text.secondary',
        textAlign: 'center',
      }}
    >
      {props.children}
    </Box>
  );
}

/** Centered placeholder shown while the graph request is in flight. */
export function LoadingGraph(): ReactElement {
  return (
    <Placeholder busy gap={1.5}>
      {/* Faint graph glyph behind the spinner: the graph is being built. */}
      <Box sx={{ position: 'relative', width: 48, height: 48 }}>
        <GraphGlyph opacity={0.3} />
        <CircularProgress
          size={48}
          thickness={1.5}
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            color: 'primary.main',
          }}
        />
      </Box>
      <Typography variant="subtitle1">Loading graph…</Typography>
      <Typography variant="caption">Querying Korrel8r for related resources.</Typography>
    </Placeholder>
  );
}

/** Centered placeholder for a valid response with no nodes. */
export function EmptyGraph(): ReactElement {
  return (
    <Placeholder>
      <GraphGlyph opacity={0.6} />
      <Typography component="output" variant="subtitle1">
        Graph is empty.
      </Typography>
      <Typography variant="caption">
        No results matched the start query. Try a different query or time range.
      </Typography>
    </Placeholder>
  );
}
