/**
 * Render Open Graph images (1200×630 PNG, light theme) with satori + resvg.
 *
 *   bun run og            render images that are missing or older than their post
 *   bun run og --force    render everything
 *
 * Posts come from `src/content/blog/<lang>/*.mdx` (drafts are skipped). Output goes to
 * `public/og/<lang>/<slug>.png`, plus `public/og/default.png` for every other page.
 * Images are committed so the site build never needs this script.
 */
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { ranges, PERIOD, HEIGHT } from "../src/lib/landscape/ranges.ts";

const force = process.argv.includes("--force");
const BLOG_DIR = "src/content/blog";
const OUT_DIR = "public/og";

// Light theme tokens (src/styles/global.css)
const C = {
  bg: "#fafaf8",
  text: "#1a1a18",
  muted: "#6b6b65",
  accent: "#d97706",
};

const font = (pkg: string, file: string) => readFile(`node_modules/@fontsource/${pkg}/files/${file}`);
const cjkDir = "node_modules/@fontsource/noto-sans-sc/files";
const cjkSlices = (await readdir(cjkDir)).filter((f) => f.endsWith("-400-normal.woff") && !f.includes("latin"));

type Font = NonNullable<Parameters<typeof satori>[1]["fonts"]>[number];
const fonts: Font[] = [
  { name: "Instrument Sans", data: await font("instrument-sans", "instrument-sans-latin-400-normal.woff"), weight: 400, style: "normal" },
  { name: "JetBrains Mono", data: await font("jetbrains-mono", "jetbrains-mono-latin-700-normal.woff"), weight: 700, style: "normal" },
  // CJK glyphs: satori falls back through these per character
  ...(await Promise.all(
    cjkSlices.map(async (f, i): Promise<Font> => ({
      name: `Noto Sans SC ${i}`,
      data: await readFile(join(cjkDir, f)),
      weight: 400,
      style: "normal",
    })),
  )),
];

// Each slice has its own family name so satori can fall back through them glyph by glyph
const FAMILY = ["Instrument Sans", ...cjkSlices.map((_, i) => `Noto Sans SC ${i}`)].map((f) => `'${f}'`).join(", ");

type Node = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style: { display: "flex", ...style }, children },
});

/** Trim to ~140 chars at a word boundary (CJK has no spaces, so it just cuts). */
const clip = (text: string, max = 140) =>
  text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, "")}…`;

function card(opts: { title: string; description?: string; tags?: string[]; meta: string }): Node {
  const { title, description, tags = [], meta } = opts;
  const titleSize = title.length > 60 ? 56 : title.length > 36 ? 64 : 80;
  return h(
    "div",
    {
      width: "100%",
      height: "100%",
      flexDirection: "column",
      padding: "56px 72px",
      gap: 56,
      fontFamily: FAMILY,
      boxSizing: "border-box",
      color: C.text,
    },
    [
      h("div", { alignItems: "center", justifyContent: "space-between", fontSize: 28, color: C.muted }, [
        h("div", { fontFamily: "JetBrains Mono", fontWeight: 700, color: C.text }, "arldka"),
        h("div", {}, meta),
      ]),
      h("div", { flexDirection: "column", gap: 24 }, [
        h("div", { fontSize: titleSize, maxWidth: 1056, flexWrap: "wrap", lineHeight: 1.12, letterSpacing: -2 }, title),
        description
          ? h("div", { fontSize: 30, lineHeight: 1.4, color: C.muted, maxWidth: 980 }, clip(description))
          : h("div", {}),
        tags.length ? h("div", { fontSize: 24, color: C.muted }, tags.slice(0, 5).join(", ")) : h("div", {}),
      ]),
    ],
  );
}

/** The still ink ranges and sun from the site, along the bottom of the card. */
function landscape(): string {
  const scale = 0.5;
  const layers = ranges.map(({ d, opacity }, i) => {
    const copies = [0, PERIOD, PERIOD * 2]
      .map((x) => `<g transform="translate(${x} 0)"><path d="${d}" fill="${C.bg}"/><path d="${d}" fill="url(#ink${i})"/></g>`)
      .join("");
    return `<linearGradient id="ink${i}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.text}" stop-opacity="${opacity}"/>
      <stop offset="0.62" stop-color="${C.text}" stop-opacity="${opacity * 0.28}"/>
      <stop offset="0.9" stop-color="${C.text}" stop-opacity="0"/>
    </linearGradient>
    <g transform="translate(0 ${630 - HEIGHT * scale}) scale(${scale})">${copies}</g>`;
  });
  return `<circle cx="1040" cy="450" r="34" fill="${C.accent}"/>${layers.join("")}`;
}

async function png(node: Node): Promise<Buffer> {
  const text = await satori(node as never, { width: 1200, height: 630, fonts });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="${C.bg}"/>${landscape()}${text}</svg>`;
  return Buffer.from(new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng());
}

async function mtime(path: string) {
  try {
    return (await stat(path)).mtimeMs;
  } catch {
    return 0;
  }
}

async function write(out: string, source: string | null, node: () => Node): Promise<"rendered" | "skipped"> {
  // Re-render when the post (or this script) is newer than the image.
  // After changing the landscape shapes, use --force.
  const newest = Math.max(source ? await mtime(source) : 0, await mtime(fileURLToPath(import.meta.url)));
  if (!force && (await mtime(out)) > newest) return "skipped";
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, await png(node()));
  console.log(`✓ ${source ?? "default"} → ${out}`);
  return "rendered";
}

const counts = { rendered: 0, skipped: 0 };

counts[
  await write(join(OUT_DIR, "default.png"), null, () =>
    card({
      title: "Arthur Laurent",
      description: "Platform Engineer. Kubernetes, homelab and infrastructure notes.",
      tags: ["kubernetes", "homelab", "platform-engineering"],
      meta: "arldka.cloud",
    }),
  )
]++;

counts[
  await write(join(OUT_DIR, "zh-CN", "default.png"), null, () =>
    card({
      title: "洛伦亚瑟",
      description: "平台工程师。Kubernetes、家庭实验室与基础设施笔记。",
      tags: ["kubernetes", "homelab", "platform-engineering"],
      meta: "arldka.cloud",
    }),
  )
]++;

for (const lang of await readdir(BLOG_DIR)) {
  for (const file of await readdir(join(BLOG_DIR, lang))) {
    if (!/\.mdx?$/.test(file)) continue;
    const path = join(BLOG_DIR, lang, file);
    const front = (await readFile(path, "utf8")).match(/^---\n([\s\S]*?)\n---/)?.[1];
    if (!front) continue;
    const data = parseYaml(front) as {
      title: string;
      description?: string;
      tags?: string[];
      pubDate: string | Date;
      draft?: boolean;
    };
    if (data.draft) continue;

    const date = new Date(data.pubDate).toLocaleDateString(lang === "zh-CN" ? "zh-CN" : "en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const slug = file.replace(/\.mdx?$/, "");
    counts[
      await write(join(OUT_DIR, lang, `${slug}.png`), path, () =>
        card({ title: data.title, description: data.description, tags: data.tags, meta: date }),
      )
    ]++;
  }
}

console.log(`\n${counts.rendered} rendered, ${counts.skipped} up to date`);
