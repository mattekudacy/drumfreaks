import { defineConfig } from "astro/config";

// SITE and BASE are set by the GitHub Pages workflow; CF_PAGES_URL by Cloudflare Pages.
export default defineConfig({
  site: process.env.SITE || process.env.CF_PAGES_URL || undefined,
  base: process.env.BASE || "/",
});
