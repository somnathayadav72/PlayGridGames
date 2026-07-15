/**
 * Canonical public site origin (no trailing slash).
 * Used for metadataBase, Open Graph, sitemap, robots, JSON-LD.
 *
 * Never prefer VERCEL_URL on production — that is a per-deployment host
 * (often SSO-gated), which breaks WhatsApp/iMessage/Slack link previews.
 */
export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;

  // Stable production domain on Vercel (e.g. play-grid-games.vercel.app)
  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim().replace(/\/$/, "");
  if (productionHost) {
    return productionHost.startsWith("http") ? productionHost : `https://${productionHost}`;
  }

  // Preview / local: deployment URL is fine for internal previews only
  if (process.env.VERCEL_ENV !== "production") {
    const deployHost = process.env.VERCEL_URL?.trim().replace(/\/$/, "");
    if (deployHost) {
      return deployHost.startsWith("http") ? deployHost : `https://${deployHost}`;
    }
  }

  return "https://play-grid-games.vercel.app";
}
