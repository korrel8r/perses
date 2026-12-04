// Validate only the domain:class:selector structure. Korrel8r validates selectors.
export function validQuery(query: string): boolean {
  return /^[^:\s]+:[^:\s]+:[\s\S]+$/.test(query.trim());
}
