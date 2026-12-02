import { TextField } from "@mui/material";
import type { ReactElement } from "react";
import { useRef, useState } from "react";

/**
 * Text field for an optional whole number, shared by plugin editors. Invalid
 * or out-of-range input is flagged on the field and never silently rewritten
 * or committed; the spec keeps its previous value until the text is a valid
 * number (or blank).
 */
export function WholeNumberField(props: {
  label: string;
  value: number | undefined;
  /** Committed when the field is cleared; undefined leaves the spec unset. */
  emptyValue?: number;
  min: number;
  helperText: string;
  required?: boolean;
  onChange: (value: number | undefined) => void;
}): ReactElement {
  const { label, value, emptyValue, min, helperText, required, onChange } =
    props;
  const [text, setText] = useState(value === undefined ? "" : String(value));
  // Follow external spec changes (undo, other editors) but not our own commits.
  const committed = useRef(value);
  if (value !== committed.current) {
    committed.current = value;
    setText(value === undefined ? "" : String(value));
  }
  const trimmed = text.trim();
  const problem =
    trimmed !== "" && (!/^\d+$/.test(trimmed) || Number(trimmed) < min)
      ? `Enter a whole number, ${min} or more`
      : undefined;
  return (
    <TextField
      label={label}
      inputProps={{
        inputMode: "numeric",
        // Required on the input, not the TextField: the label text stays
        // exactly as given for label-based queries and a11y names.
        ...(required ? { required: true } : {}),
      }}
      value={text}
      error={!!problem}
      helperText={problem ?? helperText}
      fullWidth
      // Leaving the field restores the committed value's display, so an
      // abandoned edit does not linger as a misleading blank.
      onBlur={() =>
        setText(
          committed.current === undefined ? "" : String(committed.current),
        )
      }
      onChange={(event) => {
        const next = event.target.value;
        const nextTrimmed = next.trim();
        if (nextTrimmed === "") {
          // Keep the blank while the user types a replacement; the spec keeps
          // the empty value underneath. Rewriting the default into the field
          // here would turn select-all-and-type into "2<digit>".
          setText("");
          committed.current = emptyValue;
          onChange(emptyValue);
        } else if (/^\d+$/.test(nextTrimmed)) {
          const parsed = Number(nextTrimmed);
          if (parsed >= min) {
            setText(next);
            committed.current = parsed;
            onChange(parsed);
          } else {
            // Below the minimum: flag it, keep the previous spec value.
            setText(next);
          }
        } else {
          // Invalid text: flag it, keep the previous spec value.
          setText(next);
        }
      }}
    />
  );
}
