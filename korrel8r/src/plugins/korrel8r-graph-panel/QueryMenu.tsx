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

import { Box, Chip, IconButton, Menu, MenuItem, Stack, SvgIcon, Tooltip } from '@mui/material';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { severity } from './topologyOption';
import type { TopologyNode } from './toTopologyGraph';

export interface QueryMenuState {
  node: TopologyNode;
  x: number;
  y: number;
}

/** The menu items for an open menu; menu is never null here. */
function QueryMenuItems({
  menu,
  copyStatus,
  setCopyStatus,
  onClose,
  onQuerySelect,
}: {
  menu: QueryMenuState;
  copyStatus: { query: string; message: string } | null;
  setCopyStatus: (status: { query: string; message: string } | null) => void;
  onClose: () => void;
  onQuerySelect: (node: TopologyNode, query: TopologyNode['queries'][number]) => void;
}): ReactElement {
  const node = menu.node;
  return (
    <>
      <MenuItem disabled sx={{ minWidth: 0 }}>
        <Box
          sx={{
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {node.id}
        </Box>
      </MenuItem>
      {!node.unavailableReason &&
        node.queries
          .toSorted((a, b) => b.count - a.count)
          .map((query) => (
            <MenuItem
              key={query.query}
              sx={{ minWidth: 0 }}
              onClick={() => {
                onQuerySelect(node, query);
                onClose();
              }}
            >
              <Stack direction="row" spacing={1} alignItems="center" sx={{ width: '100%', minWidth: 0 }}>
                <Chip size="small" label={query.count} sx={{ flexShrink: 0 }} />
                {/* The tooltip wraps only the text, not the menu item, so it
                    cannot interfere with menu keyboard navigation. */}
                <Tooltip title={query.query} placement="top">
                  <Box
                    component="span"
                    sx={{
                      minWidth: 0,
                      flex: '1 1 auto',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {query.query}
                  </Box>
                </Tooltip>
                {query.statuses
                  .filter(({ status }) => status)
                  .map(({ status, count }) => (
                    <Chip
                      key={status}
                      size="small"
                      color={severity(status)}
                      label={`${status}: ${count}`}
                      sx={{ flexShrink: 0 }}
                    />
                  ))}
                <Tooltip title={copyStatus?.query === query.query ? copyStatus.message : 'Copy query'}>
                  <IconButton
                    size="small"
                    aria-label="Copy query"
                    sx={{ flexShrink: 0 }}
                    // Enter and Space activate this button; they must not
                    // also trigger the enclosing menu item.
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
                    }}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (!navigator.clipboard?.writeText) {
                        setCopyStatus({
                          query: query.query,
                          message: 'Copy unavailable',
                        });
                        return;
                      }
                      void navigator.clipboard.writeText(query.query).then(
                        () =>
                          setCopyStatus({
                            query: query.query,
                            message: 'Copied',
                          }),
                        () =>
                          setCopyStatus({
                            query: query.query,
                            message: 'Copy failed',
                          }),
                      );
                    }}
                  >
                    <SvgIcon fontSize="small">
                      <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1 .9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z" />
                    </SvgIcon>
                  </IconButton>
                </Tooltip>
              </Stack>
            </MenuItem>
          ))}
    </>
  );
}

/**
 * Context menu of a node's queries, sorted by result count. Each entry can
 * trigger the query-select action or copy the query text to the clipboard.
 */
export function QueryMenu({
  menu,
  onClose,
  onQuerySelect,
}: {
  menu: QueryMenuState | null;
  onClose: () => void;
  onQuerySelect: (node: TopologyNode, query: TopologyNode['queries'][number]) => void;
}): ReactElement {
  const [copyStatus, setCopyStatus] = useState<{
    query: string;
    message: string;
  } | null>(null);
  return (
    <>
      {/* Announce copy results; the button's name stays "Copy query" so it
          does not change under an already-focused control. */}
      <Box
        aria-live="polite"
        sx={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clipPath: 'inset(50%)',
          whiteSpace: 'nowrap',
        }}
      >
        {copyStatus?.message}
      </Box>
      <Menu
        open={menu !== null}
        onClose={onClose}
        anchorReference="anchorPosition"
        anchorPosition={menu ? { top: menu.y, left: menu.x } : undefined}
        PaperProps={{ sx: { maxWidth: 'min(480px, calc(100vw - 32px))' } }}
      >
        {menu && (
          <QueryMenuItems
            menu={menu}
            copyStatus={copyStatus}
            setCopyStatus={setCopyStatus}
            onClose={onClose}
            onQuerySelect={onQuerySelect}
          />
        )}
      </Menu>
    </>
  );
}
