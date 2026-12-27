import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // The page is sent at once as static HTML, and slow parts stream in later.
  cacheComponents: true,
  partialPrefetching: true,
}

export default nextConfig
