import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

/**
 * <Font /> inlines every @font-face rule into each page. For a Chinese font served in
 * ~100 unicode-range slices that is ~30 KB (gzipped) of HTML per page view, so after the
 * build this moves those rules into one hashed stylesheet that browsers cache forever.
 */
export default function externalFontCss(family: string): AstroIntegration {
  return {
    name: "external-font-css",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const pages = (await readdir(root, { recursive: true })).filter((f) => f.endsWith(".html"));
        const written = new Set<string>();
        let replaced = 0;

        for (const page of pages) {
          const path = `${root}/${page}`;
          const html = await readFile(path, "utf8");
          const block = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].find(
            ([, css]) => css.includes("@font-face") && css.includes(`font-family:"${family}-`),
          );
          if (!block) continue;

          const [tag, css] = block;
          const hash = createHash("sha256").update(css).digest("hex").slice(0, 8);
          const href = `/_astro/fonts-${family.toLowerCase().replaceAll(" ", "-")}.${hash}.css`;
          if (!written.has(href)) {
            await writeFile(`${root}${href}`, css);
            written.add(href);
          }
          await writeFile(path, html.replace(tag, () => `<link rel="stylesheet" href="${href}">`));
          replaced++;
        }

        // Not fatal: the pages still work with the rules inline.
        if (!replaced) logger.warn(`no inline @font-face block found for "${family}"`);
        else logger.info(`moved "${family}" rules out of ${replaced} pages`);
      },
    },
  };
}
