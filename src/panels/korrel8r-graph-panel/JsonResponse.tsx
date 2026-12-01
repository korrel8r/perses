import { Box, IconButton, SvgIcon, Tooltip } from "@mui/material";
import type { ReactElement } from "react";
import { useState } from "react";

export function JsonText({ value }: { value: unknown }): ReactElement {
  return (
    <pre
      style={{
        overflow: "auto",
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
      }}
    >
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

/** Collapsible JSON response footer with a copy-to-clipboard button. */
export function JsonResponse({ value }: { value: unknown }): ReactElement {
  const [copyStatus, setCopyStatus] = useState("Copy JSON response");
  const copy = () => {
    if (!navigator.clipboard?.writeText) {
      setCopyStatus("Copy unavailable");
      return;
    }
    void navigator.clipboard.writeText(JSON.stringify(value, null, 2)).then(
      () => setCopyStatus("Copied"),
      () => setCopyStatus("Copy failed"),
    );
  };
  return (
    <Box
      sx={{
        flex: "0 0 auto",
        maxHeight: "50%",
        overflow: "auto",
        mt: 1,
        pt: 0.5,
        borderTop: 1,
        borderColor: "divider",
        display: "flex",
        alignItems: "flex-start",
      }}
    >
      <Box
        component="details"
        sx={{
          flex: "1 1 auto",
          minWidth: 0,
          "& > summary": {
            width: "fit-content",
            ml: "auto",
            cursor: "pointer",
            typography: "caption",
            color: "text.secondary",
            "&:hover": { color: "text.primary" },
          },
        }}
      >
        <summary>JSON response</summary>
        <JsonText value={value} />
      </Box>
      <Tooltip title={copyStatus}>
        <IconButton
          size="small"
          aria-label={copyStatus}
          sx={{ color: "text.secondary", p: 0.25, ml: 0.5 }}
          onClick={copy}
        >
          {/* Material Design copy glyph, matching GraphRefreshButton. */}
          <SvgIcon fontSize="small">
            <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z" />
          </SvgIcon>
        </IconButton>
      </Tooltip>
    </Box>
  );
}
