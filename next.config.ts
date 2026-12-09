import type { NextConfig } from "next";
const backendOrigin = process.env.NODE_ENV === "development"
  ? "http://localhost:3000"
  : "https://br-square-recipe-bbd2biyf-arcadenexus.compute.c-15.us-east-1.aws.neon.tech";
const config: NextConfig = {
  turbopack: { root: process.cwd() },
  async rewrites() {
    return [{
      source: "/identity/:path*",
      destination: `${backendOrigin}/identity/:path*`,
    }];
  },
};
export default config;
