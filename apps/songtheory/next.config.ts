import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.18", "Rachoks-Mac-mini.local", "*.trycloudflare.com"],
  devIndicators: false,
  transpilePackages: ["@music-apps/shared"],
  basePath: "/songtheory",
};

export default nextConfig;
