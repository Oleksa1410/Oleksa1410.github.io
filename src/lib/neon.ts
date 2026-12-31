import { BetterAuthVanillaAdapter, createClient } from '@neon/neon-js'

const authUrl = (import.meta.env.VITE_NEON_AUTH_URL ?? '').trim()
const dataApiUrl = (import.meta.env.VITE_NEON_DATA_API_URL ?? '').trim()

export const isNeonConfigured =
  Boolean(authUrl) &&
  Boolean(dataApiUrl) &&
  !authUrl.includes('ep-example')

export const neon = isNeonConfigured
  ? createClient({
      auth: {
        url: authUrl,
        adapter: BetterAuthVanillaAdapter({
          // Neon Auth uses secure session cookies. They must be sent on
          // cross-origin requests from GitHub Pages to the Auth endpoint.
          fetchOptions: { credentials: 'include' },
        }),
      },
      dataApi: { url: dataApiUrl },
    })
  : null

export function requireNeon(): NonNullable<typeof neon> {
  if (!neon) {
    throw new Error('Neon is not configured')
  }
  return neon
}
