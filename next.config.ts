import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: ["192.168.100.243"],
  experimental: {
    proxyClientMaxBodySize: "32mb",
  },
};

export default nextConfig;
