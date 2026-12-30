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
        '/browse?', // with search words or filters, but not the plain page
        '/catalogue?', // the old address of the same page
        '/api/',
        '/book/', // until the limits are checked, later in Stage 4
      ],
    },
  }
}
