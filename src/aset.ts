const embedded = (globalThis as typeof globalThis & { langkahAssets?: Record<string, string> })
  .langkahAssets
export const portable = Boolean(embedded)
export const asset = (url: string) => embedded?.[url] ?? url
