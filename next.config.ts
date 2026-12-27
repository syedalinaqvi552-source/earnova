import type { NextConfig } from "next";

// Netlify also serves each deploy at a second address, such as main--name.netlify.app. Advertisements run there, away from the site.
const second = process.env.NETLIFY ? [process.env.DEPLOY_PRIME_URL, process.env.DEPLOY_URL].find((u) => u?.startsWith("https://") && u !== process.env.URL) ?? "" : "";
const config: NextConfig = {
  env: { AD_ORIGIN_BUILT: second, DEPLOY_HOST: process.env.NETLIFY ? "netlify" : "", DEPLOY_URL_BUILT: (process.env.NETLIFY && process.env.URL) || "" },
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  outputFileTracingIncludes: { "/*": ["./db/schema.sql", "./db/migrations/*.sql"] },
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  // Influencer links such as /?ref=ANEESA123 work on every public page. /r records the code, then opens the clean address.
  async redirects() {
    const has = [{ type: "query" as const, key: "ref", value: "(?<ref>[A-Za-z0-9]{3,20})" }];
    return [
      { source: "/", has, destination: "/r/:ref?to=/", permanent: false },
      { source: "/:path((?!api|_next|admin|dashboard|go/|r/|s/|u/|ad/|logo|img|3d|icon|.*\\.).+)", has, destination: "/r/:ref?to=/:path", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
      { source: "/((?!frame/).*)", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] }, // /frame sets its own rule
      { source: "/img/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
    ];
  },
};
export default config;
