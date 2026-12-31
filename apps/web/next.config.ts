import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // The page is sent at once as static HTML, and slow parts stream in later.
  cacheComponents: true,
  partialPrefetching: true,
  // The address of the catalogue before the new design. Its filters keep their names.
  redirects: () =>
    Promise.resolve([
      { source: '/catalogue', destination: '/browse', permanent: true },
    ]),
}

export default nextConfig
