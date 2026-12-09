# Query Editor

## Module Map

| File                                           | Key Symbols                                                                                                                                  | Responsibility                                                                                               |
|------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------|
| `Korrel8rGraphPanelQueryEditor.tsx`            | `Korrel8rGraphPanelQueryEditor`, `useKorrel8rMetadata`                                                                                       | Query tab layout; loads domains then classes per domain via react-query (`staleTime` 5 min, `retry: false`). |
| `queryCompletion.ts`                           | `QueryMetadata`, `classOptions`, `filterClasses`, `completeQuery`, `inSelector`, `queryClass`, `isKnownClass`, `queryProblem`, `goalProblem` | Pure parsing, filtering, completion and validation of `domain:class[:selector]`.                             |
| `Korrel8rQueryInput.tsx`                       | `Korrel8rQueryInput`                                                                                                                         | Single-field MUI Autocomplete; tracks cursor; completion only before the selector.                           |
| `Korrel8rGoalsInput.tsx`                       | `Korrel8rGoalsInput`                                                                                                                         | Multi-value freeSolo Autocomplete (chips) with per-goal problems.                                            |
| `classOptionProps.tsx`                         | `classOptionProps`                                                                                                                           | Shared Autocomplete options/grouping/rendering by domain with descriptions.                                  |
| `validQuery.ts`, `parseGoals.ts`               |                                                                                                                                              | Shape check and goal splitting (shared with the panel component).                                            |
| `korrel8r/src/components/WholeNumberField.tsx` | `WholeNumberField`                                                                                                                           | Depth, limit, timeout inputs.                                                                                |
| `Korrel8rGraphPanelSettingsEditor.tsx`         |                                                                                                                                              | Datasource-name field.                                                                                       |

## Data Flow

```
value (panel spec) ─▶ QueryEditor
  useKorrel8rMetadata(datasourceName)
     useQuery ["korrel8r","domains",ds] → listDomains
     useQueries ["korrel8r","classes",ds,domain] → listClasses (one per domain)
  metadata = {domains, classesByDomain}
  Korrel8rQueryInput: token = text before cursor → filterClasses → choice → completeQuery
  queryProblem(startQuery, metadata) / goalProblem(goal, metadata) → helper text
  onChange({...value, field}) → Perses panel spec
```

## Key Abstractions

- **Colon positions** (`colons`) define the parts: domain before the first colon, class up to the second, selector after. The class is only validated once a second colon delimits it.
- **Filtering** mimics Perses autocomplete (`createFilterOptions`) and also matches domain descriptions; if the token is already an exact option, all options are shown (browsing).
- **Leniency:** unknown metadata, `$variables`, and versionless k8s classes pass validation; Korrel8r is the final validator of selectors.

## Integration Points

| Consumer        | Provider                   | Mechanism                                         |
|-----------------|----------------------------|---------------------------------------------------|
| Query editor    | Datasource client          | `listDomains`, `listClasses` via datasource store |
| Panel component | `validQuery`, `parseGoals` | Same helpers decide whether to fetch              |
| Model/icons     | `k8sClass.ts`              | Shared versionless k8s class rule                 |

## Implementation Notes

- The editor writes the spec directly; it is not a Perses query plugin (`hideQueryEditor: true`, `supportedQueryTypes: []`).
- Goal chips are stored back as a single `", "`-joined string to keep the persisted schema simple.
- `WholeNumberField` keeps what the user typed as a draft tagged with the spec value it was committed against. A draft whose tag differs from the current value (undo, other editors) is stale and the field shows the value instead; blur discards the draft.
