import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    settings: {
      next: { rootDir: 'apps/web' },
      // Written out because the root folder has no React for the plugin to detect.
      react: { version: '19.3' },
    },
  },
  globalIgnores([
    '**/.next/**',
    '**/next-env.d.ts',
    '**/.venv/**',
    '**/playwright-report/**',
  ]),
])
