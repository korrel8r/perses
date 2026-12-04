import { HTTPSettingsEditor } from "@perses-dev/plugin-system";
import type { OptionsEditorProps } from "@perses-dev/plugin-system";
import { Stack } from "@mui/material";
import type { ReactElement } from "react";
import { WholeNumberField } from "../../components/WholeNumberField";
import {
  DEFAULT_REQUEST_TIMEOUT_SECONDS,
  type Korrel8rDatasourceSpec,
} from "./korrel8r-datasource-types";

const initialSpecDirect: Korrel8rDatasourceSpec = { directUrl: "" };
const initialSpecProxy: Korrel8rDatasourceSpec = {
  proxy: {
    kind: "HTTPProxy",
    spec: {
      allowedEndpoints: [
        { endpointPattern: "/graphs/neighbors", method: "POST" },
        { endpointPattern: "/graphs/goals", method: "POST" },
        { endpointPattern: "/domains", method: "GET" },
        { endpointPattern: "/domain/[^/]+/classes", method: "GET" },
      ],
      url: "",
    },
  },
};

export function Korrel8rDatasourceEditor(
  props: OptionsEditorProps<Korrel8rDatasourceSpec>,
): ReactElement {
  return (
    <Stack spacing={2}>
      {/* HTTPSettingsEditor spreads the whole spec on change, so the
          timeout field below survives its edits. */}
      <HTTPSettingsEditor
        {...props}
        initialSpecDirect={initialSpecDirect}
        initialSpecProxy={initialSpecProxy}
      />
      <WholeNumberField
        label="Request timeout (seconds)"
        value={props.value.timeoutSeconds ?? DEFAULT_REQUEST_TIMEOUT_SECONDS}
        emptyValue={DEFAULT_REQUEST_TIMEOUT_SECONDS}
        min={1}
        helperText="Per-request timeout; raise it for deep neighbor searches on slow clusters"
        onChange={(timeoutSeconds) =>
          props.onChange({ ...props.value, timeoutSeconds })
        }
      />
    </Stack>
  );
}
