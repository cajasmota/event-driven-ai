import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    // Allow production builds to complete even with type errors
    ignoreBuildErrors: true,
  },
  eslint: {
    // Don't block builds on ESLint errors (handled separately in CI/dev)
    ignoreDuringBuilds: true,
  },
  // Produce .next/standalone for minimal production image
  output: "standalone",
};

export default nextConfig;
