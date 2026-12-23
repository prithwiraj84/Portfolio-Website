import type { NextConfig } from "next";

const assetCache = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: { optimizePackageImports: ["@react-three/drei", "@react-three/postprocessing", "framer-motion"] },
  // The résumé link from the previous site. It differs from /prithwiraj_das.pdf only by case, which Windows
  // cannot store side by side, so the older file lives in /files. Exact files are served before this rule.
  async rewrites() {
    return [{ source: "/Prithwiraj_Das.pdf", destination: "/files/Prithwiraj_Das.pdf" }];
  },
  async headers() {
    return [
      { source: "/models/:path*", headers: assetCache },
      { source: "/textures/:path*", headers: assetCache },
      { source: "/stills/:path*", headers: assetCache },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default config;
