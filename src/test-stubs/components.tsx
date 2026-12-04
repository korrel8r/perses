import type { ReactNode } from "react";

export function OptionsEditorGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return <fieldset aria-label={title}>{children}</fieldset>;
}
