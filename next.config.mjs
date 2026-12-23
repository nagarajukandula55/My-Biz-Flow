/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow isolated release checks to use a clean output directory when a
  // previous build artifact is locked, while keeping the normal .next path.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: blob: https:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' https://telegram.org; connect-src 'self' https://api.telegram.org https://graph.facebook.com; frame-src https://telegram.org; upgrade-insecure-requests" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=(self)" },
        ],
      },
      {
        source: "/(logo-full.png|logo-horizontal.png|logo-mark.png|screenshots/:path*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" }],
      },
      {
        // Per-partner PWA manifests contain no private data and change only
        // with a deployment. Cache them at the edge so opening module pages
        // does not repeatedly invoke a route function for the same manifest.
        source: "/:path*/manifest.webmanifest",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800" }],
      },
      {
        source: "/(sw.js|field-force-sw.js|field-force-manifest.json|field-force-icon.svg|telecalling-icon.svg|llms.txt)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;
