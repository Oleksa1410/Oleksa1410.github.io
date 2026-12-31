/** Cryptographically random URL-safe invite code (about 128 bits). */
export function createInviteCode(bytes = 18): string {
  const array = new Uint8Array(bytes)
  crypto.getRandomValues(array)
  let binary = ''
  for (const byte of array) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

/**
 * Hash-routing safe invite link. GitHub Pages serves a single index.html,
 * so the route lives after '#' and works with any sub-path.
 */
export function buildInviteLink(code: string): string {
  const { origin, pathname } = window.location
  return `${origin}${pathname}#/join?code=${encodeURIComponent(code)}`
}
