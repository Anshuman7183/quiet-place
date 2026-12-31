import type { MetadataRoute } from 'next'
import { readFamousIds } from '../lib/famous'
import { siteAddress } from '../lib/site-address'

/**
 * What robots may open. There are about 230,000 book pages and endless mixes of
 * filters. One robot that opens them all would use up a month of our free limits.
 * The numbers are in docs/DECISIONS.md.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const famous = await readFamousIds()
  return {
    rules: {
      userAgent: '*',
      // The longest rule that fits an address decides. "$" is its end.
      allow: ['/', ...famous.map((id) => `/book/${id}$`)],
      disallow: [
        '/browse?', // with search words or filters, but not the plain page
        '/catalogue?', // the old address of the same page
        '/time?', // the same for the 2,550 years
        '/api/',
        '/surprise',
        '/book/', // also /book/1342/read, which would fetch a whole book
      ],
    },
    sitemap: `${siteAddress()}/sitemap.xml`,
  }
}
