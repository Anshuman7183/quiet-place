import { defineConfig } from 'vitest/config'

// "@/lib/…" means the same in the tests as in the site.
export default defineConfig({ resolve: { tsconfigPaths: true } })
