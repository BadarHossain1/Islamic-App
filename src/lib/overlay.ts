/** Put the Bangla fields over the English item. What is not in the Bangla stays as it is. */
export function overlay<T>(en: T, bn: unknown): T {
  if (bn === undefined) return en
  if (Array.isArray(en)) return en.map((x, i) => overlay(x, (bn as unknown[])[i])) as T
  return en && typeof en === 'object' ? ({ ...en, ...Object.fromEntries(Object.entries(bn as object).map(([k, v]) => [k, overlay((en as Record<string, unknown>)[k], v) ?? v])) } as T) : (bn as T)
}
