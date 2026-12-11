import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Product photos (up to 4 MB) and bulk-upload files are sent through server actions, whose default limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
};

export default nextConfig;
