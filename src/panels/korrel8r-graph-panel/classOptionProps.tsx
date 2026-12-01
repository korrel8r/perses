import type {
  AutocompleteRenderGroupParams,
  AutocompleteRenderOptionState,
} from "@mui/material";
import type { HTMLAttributes, ReactNode } from "react";
import type { QueryMetadata } from "./queryCompletion";
import { classOptions, domainDescriptions, domainOf } from "./queryCompletion";

/**
 * Autocomplete props shared by the start query and goal inputs: all known
 * "domain:class" names, grouped under a domain header with its description.
 */
export function classOptionProps(metadata: QueryMetadata) {
  const descriptions = domainDescriptions(metadata);
  return {
    options: classOptions(metadata),
    groupBy: domainOf,
    renderGroup: ({ key, group, children }: AutocompleteRenderGroupParams) => (
      <li key={key}>
        <div style={{ padding: "4px 16px", fontWeight: "bold" }}>
          {group}
          {descriptions.get(group) && (
            <span style={{ opacity: 0.7, fontWeight: "normal" }}>
              {" "}
              — {descriptions.get(group)}
            </span>
          )}
        </div>
        <ul style={{ padding: 0 }}>{children}</ul>
      </li>
    ),
    renderOption: (
      props: HTMLAttributes<HTMLLIElement> & { key?: string },
      option: string,
      _state?: AutocompleteRenderOptionState,
    ): ReactNode => {
      const { key, ...rest } = props;
      return (
        <li key={key} {...rest}>
          {option.slice(option.indexOf(":") + 1)}
        </li>
      );
    },
  };
}
