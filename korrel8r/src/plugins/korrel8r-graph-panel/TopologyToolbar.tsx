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

import { Divider, IconButton, Stack, SvgIcon, Tooltip } from '@mui/material';
import type { ReactElement } from 'react';

import { GraphRefreshButton } from './GraphRefreshButton';

/** Floating graph toolbar: zoom, fit, reset, layout direction, refresh. */
export function TopologyToolbar({
  onToggleDirection,
  onZoomIn,
  onZoomOut,
  onFit,
  onReset,
  onRefresh,
}: {
  onToggleDirection: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
  onReset: () => void;
  onRefresh?: () => void;
}): ReactElement {
  return (
    <Stack
      direction="row"
      sx={{
        position: 'absolute',
        right: 4,
        top: 4,
        bgcolor: 'background.paper',
        borderRadius: 1,
        boxShadow: 1,
      }}
    >
      <Tooltip title="Zoom In">
        <IconButton size="small" aria-label="Zoom In" onClick={onZoomIn}>
          +
        </IconButton>
      </Tooltip>
      <Tooltip title="Zoom Out">
        <IconButton size="small" aria-label="Zoom Out" onClick={onZoomOut}>
          −
        </IconButton>
      </Tooltip>
      <Tooltip title="Fit to Screen">
        <IconButton size="small" aria-label="Fit to Screen" onClick={onFit}>
          <SvgIcon fontSize="small">
            <path d="M4 10V4h6v2H6v4H4zm10-6h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z" />
          </SvgIcon>
        </IconButton>
      </Tooltip>
      <Tooltip title="Reset View">
        <IconButton size="small" aria-label="Reset View" onClick={onReset}>
          <SvgIcon fontSize="small">
            <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8h5z" />
          </SvgIcon>
        </IconButton>
      </Tooltip>
      <Tooltip title="Toggle layout direction">
        <IconButton size="small" aria-label="Toggle layout direction" onClick={onToggleDirection}>
          ⇄
        </IconButton>
      </Tooltip>
      {onRefresh && (
        <>
          <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />
          <GraphRefreshButton onRefresh={onRefresh} />
        </>
      )}
    </Stack>
  );
}
