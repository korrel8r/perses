import { IconButton, SvgIcon, Tooltip } from "@mui/material";
import type { ReactElement } from "react";

/** Material Design refresh glyph, shared by the panel and graph toolbar. */
export function GraphRefreshButton({
  onRefresh,
}: {
  onRefresh: () => void;
}): ReactElement {
  return (
    <Tooltip title="Refresh graph">
      <IconButton
        size="small"
        color="primary"
        aria-label="Refresh Korrel8r graph"
        onClick={onRefresh}
      >
        <SvgIcon fontSize="small">
          <path d="M17.65 6.35A7.95 7.95 0 0012 4a8 8 0 107.93 9h-2.02A6 6 0 1112 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
        </SvgIcon>
      </IconButton>
    </Tooltip>
  );
}
