import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  basePath: "/2027",
  trailingSlash: true,
  env: { NEXT_PUBLIC_BASE_PATH: "/2027" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
