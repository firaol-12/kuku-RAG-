import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // LangChain pulls in langsmith, which has an optional `ws` import the bundler can't resolve.
  // Load these with Node's require at runtime instead of bundling them.
  serverExternalPackages: ["@langchain/textsplitters", "@langchain/core", "langsmith"],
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
