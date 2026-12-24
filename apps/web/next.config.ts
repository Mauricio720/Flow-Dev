import type { NextConfig } from "next";

const DEFAULT_DIST_DIR = ".next";
const STRICT_MODE_OFF = "off";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  distDir: process.env.FLOW_DEV_NEXT_DIST_DIR || DEFAULT_DIST_DIR,
  reactStrictMode: process.env.FLOW_DEV_REACT_STRICT_MODE !== STRICT_MODE_OFF,
};

export default nextConfig;
