import type { NextConfig } from "next";

// STATIC_EXPORT=1 produces a fully static site in ./out (used by the Tauri desktop build).
const isStatic = process.env.STATIC_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(isStatic && { output: "export", trailingSlash: true }),
  // not yet supported together with output: "export"
  cacheComponents: !isStatic,
  partialPrefetching: !isStatic,
  reactCompiler: true,
  turbopack: {
    resolveAlias: isStatic ? { "./chapter-store/cached": "./src/lib/chapter-store/static.ts" } : {},
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
