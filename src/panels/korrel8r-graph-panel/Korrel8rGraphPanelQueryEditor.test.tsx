import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import type { Korrel8rGraphPanelOptions } from "./korrel8r-graph-panel-types";
import { Korrel8rGraphPanelQueryEditor } from "./Korrel8rGraphPanelQueryEditor";

function Editor({
  initial = { depth: 2 },
  onEdit,
}: {
  initial?: Korrel8rGraphPanelOptions;
  onEdit?: (value: Korrel8rGraphPanelOptions) => void;
}) {
  const [value, setValue] = useState<Korrel8rGraphPanelOptions>(initial);
  return (
    <Korrel8rGraphPanelQueryEditor
      value={value}
      onChange={(next) => {
        onEdit?.(next);
        setValue(next);
      }}
    />
  );
}

test("switches between neighbor depth and goal classes without losing options", () => {
  render(<Editor />);
  expect(screen.getByLabelText("Neighbor depth")).toHaveValue(2);
  fireEvent.change(screen.getByLabelText("Korrel8r query"), {
    target: { value: "mock:foo:x" },
  });
  expect(screen.getByLabelText("Korrel8r query")).toHaveValue("mock:foo:x");

  fireEvent.change(screen.getByLabelText("Graph mode"), {
    target: { value: "goals" },
  });
  expect(screen.queryByLabelText("Neighbor depth")).not.toBeInTheDocument();
  const goals = screen.getByLabelText(/Goal classes/);
  fireEvent.change(goals, { target: { value: "mock:bar, mock:baz" } });
  expect(goals).toHaveValue("mock:bar, mock:baz");

  fireEvent.change(screen.getByLabelText("Graph mode"), {
    target: { value: "neighbors" },
  });
  expect(screen.getByLabelText("Neighbor depth")).toHaveValue(2);
});

test("checks query structure without interpreting the selector", () => {
  render(<Editor />);
  const query = screen.getByLabelText("Korrel8r query");
  for (const invalid of [
    "",
    "k8s",
    "k8s:Pod",
    ":Pod:selector",
    "k8s::selector",
    "k8s:Pod:",
    "k8s: Pod:x",
  ]) {
    fireEvent.change(query, { target: { value: invalid } });
    expect(query).toHaveAttribute("aria-invalid", "true");
  }
  for (const valid of [
    "k8s:Pod:x",
    'k8s:Pod:{name="a:b"}',
    "k8s:Pod:not-a-validated-selector:",
  ]) {
    fireEvent.change(query, { target: { value: valid } });
    expect(query).toHaveAttribute("aria-invalid", "false");
  }
});

test("requires a whole-number depth and defaults blank or invalid input to 2", () => {
  const onEdit = jest.fn();
  render(<Editor onEdit={onEdit} />);
  const depth = screen.getByLabelText("Neighbor depth");

  expect(depth).toBeRequired();
  // Blank and invalid input must not remove depth from the panel spec.
  // 0 is valid and returns only the start results.
  fireEvent.change(depth, { target: { value: "" } });
  expect(onEdit).toHaveBeenLastCalledWith({ depth: 2 });
  expect(depth).toHaveValue(2);
  fireEvent.change(depth, { target: { value: "0" } });
  expect(onEdit).toHaveBeenLastCalledWith({ depth: 0 });
  expect(depth).toHaveValue(0);
  fireEvent.change(depth, { target: { value: "-3" } });
  expect(onEdit).toHaveBeenLastCalledWith({ depth: 0 });
  fireEvent.change(depth, { target: { value: "3" } });
  expect(onEdit).toHaveBeenLastCalledWith({ depth: 3 });
  fireEvent.change(depth, { target: { value: "1.5" } });
  expect(onEdit).toHaveBeenLastCalledWith({ depth: 2 });
});

test("shows depth 2 for existing panels without a saved depth", () => {
  const onEdit = jest.fn();
  render(<Editor initial={{}} onEdit={onEdit} />);
  expect(screen.getByLabelText("Neighbor depth")).toHaveValue(2);
  fireEvent.change(screen.getByLabelText("Result limit"), {
    target: { value: "5" },
  });
  expect(onEdit).toHaveBeenLastCalledWith({ limit: 5 });
});

test("sets an optional result limit and clears it when blank", () => {
  const onEdit = jest.fn();
  render(<Editor initial={{ depth: 1 }} onEdit={onEdit} />);
  const limit = screen.getByLabelText("Result limit");
  expect(limit).toHaveValue(null); // Blank means the server default.

  fireEvent.change(limit, { target: { value: "50" } });
  expect(onEdit).toHaveBeenLastCalledWith({ depth: 1, limit: 50 });
  fireEvent.change(limit, { target: { value: "2.5" } });
  expect(onEdit).toHaveBeenLastCalledWith({ depth: 1, limit: undefined });
  fireEvent.change(limit, { target: { value: "" } });
  expect(onEdit).toHaveBeenLastCalledWith({ depth: 1, limit: undefined });
  expect(limit).toHaveValue(null);
});

test("labels stay bound to their own inputs when two editors are open", () => {
  render(
    <>
      <Korrel8rGraphPanelQueryEditor
        value={{ startQuery: "a" }}
        onChange={jest.fn()}
      />
      <Korrel8rGraphPanelQueryEditor
        value={{ startQuery: "b" }}
        onChange={jest.fn()}
      />
    </>,
  );
  const queries = screen.getAllByLabelText("Korrel8r query");
  expect(queries.map((input) => (input as HTMLInputElement).value)).toEqual([
    "a",
    "b",
  ]);
  expect(queries[0]!.id).not.toBe(queries[1]!.id);
});
