import type { Config } from "@react-router/dev/config";

export default {
  // No server at runtime: the site is plain files on Cloudflare.
  ssr: false,
  // Render pages to HTML while building, so they load fast, work before
  // JavaScript arrives, and can be read by search engines.
  // getStaticPaths() lists every route without parameters. "/404" is added by
  // hand: it matches the catch-all route, which has no fixed address to list.
  prerender: ({ getStaticPaths }) => [...getStaticPaths(), "/404"],
} satisfies Config;
