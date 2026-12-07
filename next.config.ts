import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Logos are sent as data URLs of up to 3MB, above the 1MB default for Server Actions.
  experimental: {
    serverActions: { bodySizeLimit: "5mb" },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
