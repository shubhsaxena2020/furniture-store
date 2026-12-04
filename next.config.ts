import type { NextConfig } from "next";

const fmsHost = (() => {
  try {
    return new URL(process.env.FMS_API_BASE ?? "https://furniture-ms-one.vercel.app/api/v1").host;
  } catch {
    return "furniture-ms-one.vercel.app";
  }
})();

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: blob: https://${fmsHost}`,
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // A build prerenders only ~57 pages and they all read one cached catalogue. A few workers are plenty, and
  // they keep the number of simultaneous calls to the back office small (the default is one worker per CPU
  // core and 8 concurrent pages in each).
  experimental: { cpus: 3, staticGenerationMaxConcurrency: 4 },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: fmsHost, pathname: "/api/v1/images/**" }],
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
