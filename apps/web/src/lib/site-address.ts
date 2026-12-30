/** Vercel sets the name of the live site, on previews too. */
export const siteAddress = () => {
  const name = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return name ? `https://${name}` : 'http://localhost:3000'
}
