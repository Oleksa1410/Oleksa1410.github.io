export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/**
 * Neon auth methods resolve with `{ data, error }` in some paths and throw
 * in others. This helper normalises the returned object.
 */
export function ensureResultOk(result: unknown): void {
  if (isRecord(result) && result.error) {
    throw result.error
  }
}
