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

import { IconButton, SvgIcon, Tooltip, keyframes } from '@mui/material';
import type { ReactElement } from 'react';

const spin = keyframes`
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
`;

/** Material Design refresh glyph, shared by the panel and graph toolbar. */
export function GraphRefreshButton({
  onRefresh,
  loading = false,
}: {
  onRefresh: () => void;
  /** Spin the glyph and disable the button while a fetch is in flight. */
  loading?: boolean;
}): ReactElement {
  return (
    <Tooltip title="Refresh graph">
      {/* MUI Tooltips need a wrapper when the child button is disabled. */}
      <span>
        <IconButton
          size="small"
          color="primary"
          aria-label="Refresh Korrel8r graph"
          aria-busy={loading}
          disabled={loading}
          onClick={onRefresh}
        >
          <SvgIcon fontSize="small" sx={loading ? { animation: `${spin} 1s linear infinite` } : undefined}>
            <path d="M17.65 6.35A7.95 7.95 0 0012 4a8 8 0 107.93 9h-2.02A6 6 0 1112 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
          </SvgIcon>
        </IconButton>
      </span>
    </Tooltip>
  );
}
