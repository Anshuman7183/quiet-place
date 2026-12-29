import type { MetadataRoute } from 'next'

/**
 * What robots may open. Each search, filter and book page asks the database, and
 * there are endless mixes of filters. So robots could use up our free limits.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/catalogue?', // with search words or filters, but not the plain page
        '/book/', // until these pages are cached, in Stage 4
      ],
    },
  }
}
