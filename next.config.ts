import type { NextConfig } from "next";
import { siteRedirects } from "./redirects.mjs";

/**
 * GITHUB_PAGES=true builds a static export for the temporary GitHub Pages preview
 * (served under /merithyre-website/, noindex). STATIC_EXPORT=true builds the same static
 * export for the real domain (for Apache hosts such as Bluehost: see scripts/build-static.mjs).
 * Normal builds (Vercel / `next start`) are unaffected.
 */
const isPagesPreview = process.env.GITHUB_PAGES === "true";
const isStatic = isPagesPreview || process.env.STATIC_EXPORT === "true";
const basePath = isPagesPreview ? "/merithyre-website" : "";

/**
 * Sites allowed to open this website in the visual editor (src/components/cms/edit-runtime.ts):
 * the WordPress address (WORDPRESS_URL), anything in CMS_ORIGINS (comma separated), and for the
 * GitHub Pages preview also the free in-browser WordPress demo (WordPress Playground).
 */
const cmsOrigins = [
  process.env.WORDPRESS_URL,
  ...(process.env.CMS_ORIGINS ?? "").split(","),
  ...(isPagesPreview ? ["https://playground.wordpress.net"] : []),
]
  .map((u) => {
    try {
      return u?.trim() ? new URL(u.trim()).origin : "";
    } catch {
      return "";
    }
  })
  .filter(Boolean);

const nextConfig: NextConfig = {
  // Partial prerendering can't run in a static export, so static builds opt out.
  // (Every page here is fully static either way.)
  cacheComponents: !isStatic,
  partialPrefetching: !isStatic,
  // Match the existing WordPress URLs (/pricing/, /staffing/ …) so links and SEO carry over.
  trailingSlash: true,
  // Read by src/lib/base-path.ts: next/link adds basePath itself, plain src/href attributes don't.
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_CMS_ORIGINS: [...new Set(cmsOrigins)].join(",") },
  ...(isStatic
    ? // Redirects need a server: static builds get them from .htaccess (scripts/build-static.mjs) or not at all.
      { output: "export" as const, basePath, images: { unoptimized: true } }
    : { redirects: async () => siteRedirects() }),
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
