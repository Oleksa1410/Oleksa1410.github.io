import { defineConfig } from '@neon/config/v1'

/**
 * Neon config-as-code for the family budget.
 * Apply from a linked project with: neon deploy
 */
export default defineConfig({
  auth: {
    appName: 'Сімейний бюджет',
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      disableSignUp: false,
    },
    trustedOrigins: [
      'https://oleksa1410.github.io',
      'http://localhost:5173',
    ],
  },
  dataApi: true,
})
