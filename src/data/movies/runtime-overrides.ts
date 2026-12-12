/**
 * Wikidata keeps several cut lengths for some films, so the snapshot leaves their runtime
 * empty. catalog/runtime-overrides.json records the theatrical running time from the
 * English Wikipedia infobox for those films. It only fills a missing runtime; it never
 * replaces a value Wikidata already resolved.
 */
export type RuntimeOverrides = Readonly<Record<string, number>>;

export function applyRuntimeOverride<T extends { readonly id: string; readonly runtimeMinutes: number | null }>(raw: T, overrides: RuntimeOverrides): T {
  const runtime = overrides[raw.id];
  return raw.runtimeMinutes === null && runtime !== undefined ? { ...raw, runtimeMinutes: runtime } : raw;
}
