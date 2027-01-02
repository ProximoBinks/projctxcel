// Content-Security-Policy. Next.js streams its page data in inline <script>s,
// and the pages are static (no per-request nonce), so scripts need
// 'unsafe-inline'. Everything else is limited to the hosts the site uses:
// Convex (data), Stripe (student card form), Google tag and Meta Pixel.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://connect.facebook.net https://js.stripe.com https://*.js.stripe.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob:",
  // Any HTTPS endpoint: Meta's pixel config posts events to gateway hosts set in
  // Events Manager (random *.on.aws / *.cloud.run names) that change without
  // notice. script-src stays strict, which is what stops injected code.
  "connect-src 'self' https: wss://*.convex.cloud",
  "frame-src https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com https://www.facebook.com",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: 'camera=(), microphone=(), geolocation=(), usb=(), payment=(self "https://js.stripe.com")',
  },
  // Dev mode needs eval for fast refresh, so the policy is production only.
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Content-Security-Policy", value: csp }]
    : []),
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  experimental: {
    // Netlify restores .next/cache between builds, and Turbopack's on-disk build
    // cache then served a stale styles/globals.css: the 31 Dec deploy went out
    // without --u, --page-gutter or the canvas colour, which collapsed the
    // desktop hero and header. Build from scratch every time.
    turbopackFileSystemCacheForBuild: false,
  },
  poweredByHeader: false,
  outputFileTracingIncludes: { "/api/admin/email": ["./emails/*.html"] },
  images: {
    // Optimised images are keyed by source URL, width and quality, so they can
    // be kept for a month.
    minimumCacheTTL: 2678400,
  },
  // The /programs overview page was removed (the header menu lists every
  // program) and the program pages moved from /programs/<name> to /<name>.
  async redirects() {
    return [
      { source: "/programs", destination: "/", permanent: true },
      { source: "/programs/:slug", destination: "/:slug", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Files under /images are versioned by name (doctors-v5, books-v7...),
        // so a changed image must get a new file name. Mirrored in netlify.toml,
        // which is what applies on Netlify's CDN.
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/.well-known/openid-configuration",
        destination: "/api/well-known/openid-configuration",
      },
      {
        source: "/.well-known/jwks.json",
        destination: "/api/well-known/jwks.json",
      },
    ];
  },
};

export default nextConfig;
