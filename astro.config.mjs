import { defineConfig, fontProviders } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import externalFontCss from "./src/integrations/external-font-css.ts";
import { inscription, seal } from "./src/lib/inscription.ts";

export default defineConfig({
  site: "https://arldka.cloud",
  output: "static",
  integrations: [
    mdx(),
    externalFontCss("Noto Sans SC"),
    sitemap({
      // "/" is only a redirect to "/en/"
      filter: (page) => page !== "https://arldka.cloud/",
      i18n: {
        defaultLocale: "en",
        locales: { en: "en", "zh-CN": "zh-CN" },
      },
    }),
  ],
  i18n: {
    defaultLocale: "en",
    locales: ["en", "zh-CN"],
    routing: {
      prefixDefaultLocale: true,
      redirectToDefaultLocale: false,
    },
  },
  markdown: {
    shikiConfig: {
      themes: { light: "github-light-high-contrast", dark: "github-dark-default" },
    },
  },
  // No fallbacks here: the full stack is in global.css. A generic family after
  // Instrument Sans would take Chinese characters before Noto Sans SC could.
  fonts: [
    {
      provider: fontProviders.fontsource(),
      name: "Instrument Sans",
      cssVariable: "--font-instrument",
      weights: ["400 700"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: [],
      optimizedFallbacks: false,
    },
    {
      provider: fontProviders.fontsource(),
      name: "JetBrains Mono",
      cssVariable: "--font-jetbrains",
      weights: ["100 800"],
      styles: ["normal"],
      fallbacks: ["ui-monospace", "monospace"],
    },
    {
      // Google serves Chinese fonts in ~100 unicode-range slices, so browsers only
      // fetch what a page uses (Fontsource would ship one very large file).
      provider: fontProviders.google(),
      name: "Noto Sans SC",
      cssVariable: "--font-noto-sc",
      weights: ["400 600"],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: [],
      optimizedFallbacks: false,
    },
    {
      provider: fontProviders.google(),
      name: "Noto Serif SC",
      cssVariable: "--font-noto-serif-sc",
      weights: [400, 700],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: [],
      optimizedFallbacks: false,
      options: {
        experimental: { glyphs: [[...new Set(inscription.join("") + seal)].join("")] },
      },
    },
  ],
});
