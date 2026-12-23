import { defineConfig } from "astro/config";

// Cloudflare Pages sets CF_PAGES_URL. Once you have your own domain, set SITE to it there.
export default defineConfig({
  site: process.env.SITE || process.env.CF_PAGES_URL || undefined,
  base: process.env.BASE || "/",
});
