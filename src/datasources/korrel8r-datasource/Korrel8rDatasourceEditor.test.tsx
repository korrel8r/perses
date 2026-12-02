// The Perses HTTP settings editor is covered by Perses; only the added
// timeout field is under test here. plugin-system ships ESM, so tests mock it.
jest.mock("@perses-dev/plugin-system", () => ({
  HTTPSettingsEditor: () => <div data-testid="http-settings" />,
}));

import { fireEvent, render, screen } from "@testing-library/react";
import type { OptionsEditorProps } from "@perses-dev/plugin-system";
import { Korrel8rDatasourceEditor } from "./Korrel8rDatasourceEditor";
import type { Korrel8rDatasourceSpec } from "./korrel8r-datasource-types";

function editor(
  value: Korrel8rDatasourceSpec,
  onChange: (spec: Korrel8rDatasourceSpec) => void,
) {
  const props = {
    value,
    onChange,
  } as OptionsEditorProps<Korrel8rDatasourceSpec>;
  return render(<Korrel8rDatasourceEditor {...props} />);
}

test("edits the request timeout and keeps the rest of the spec", () => {
  const onChange = jest.fn();
  editor({ directUrl: "http://korrel8r:8080" }, onChange);
  const field = screen.getByLabelText("Request timeout (seconds)");
  expect(field).toHaveValue("60"); // Default shown for an unset timeout.
  fireEvent.change(field, { target: { value: "120" } });
  expect(onChange).toHaveBeenLastCalledWith({
    directUrl: "http://korrel8r:8080",
    timeoutSeconds: 120,
  });
});

test("shows and can restore the saved timeout", () => {
  const onChange = jest.fn();
  editor({ directUrl: "http://korrel8r:8080", timeoutSeconds: 300 }, onChange);
  const field = screen.getByLabelText("Request timeout (seconds)");
  expect(field).toHaveValue("300");
  fireEvent.change(field, { target: { value: "" } });
  expect(onChange).toHaveBeenLastCalledWith({
    directUrl: "http://korrel8r:8080",
    timeoutSeconds: 60,
  });
});
