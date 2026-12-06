/**
 * Melakukan deep merge antara preset base dan patch override dari AI.
 * Aturan: Object digabung rekursif, Array dan primitif ditimpa penuh oleh override.
 */
export function deepMerge<T extends Record<string, any>>(
  base: T,
  override?: Record<string, any>
): T {
  if (!override) return structuredClone(base);

  const result: Record<string, any> = structuredClone(base);

  for (const key of Object.keys(override)) {
    const overrideVal = override[key];
    const baseVal = result[key];

    if (overrideVal === undefined) {
      continue;
    }

    if (
      overrideVal !== null &&
      typeof overrideVal === 'object' &&
      !Array.isArray(overrideVal) &&
      baseVal !== null &&
      typeof baseVal === 'object' &&
      !Array.isArray(baseVal)
    ) {
      result[key] = deepMerge(baseVal, overrideVal);
    } else {
      result[key] = structuredClone(overrideVal);
    }
  }

  return result as T;
}
