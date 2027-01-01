/**
 * Render diagram sources to static SVGs with Kroki (https://kroki.io).
 *
 *   bun run diagrams            render sources that changed since their last render
 *   bun run diagrams --force    render everything
 *   bun run diagrams --retheme  only re-apply theme colours to the rendered SVGs (no network)
 *
 * Sources live in `diagrams/<lang>/<post-slug>/` (any depth works). The diagram
 * type comes from the file extension (see TYPES). Output goes to
 * `src/assets/diagrams/`, mirroring the folder structure, and is committed so the
 * site build never needs the network.
 *
 * Note: the diagram source is sent to the public kroki.io service.
 */
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, extname, join, relative } from "node:path";

const KROKI_URL = process.env.KROKI_URL ?? "https://kroki.io";

/** File extension -> Kroki diagram type. */
const TYPES: Record<string, string> = {
  ".d2": "d2",
  ".mmd": "mermaid",
  ".mermaid": "mermaid",
  ".puml": "plantuml",
  ".plantuml": "plantuml",
  ".dot": "graphviz",
  ".gv": "graphviz",
  ".excalidraw": "excalidraw",
  ".bpmn": "bpmn",
  ".dbml": "dbml",
  ".ditaa": "ditaa",
  ".erd": "erd",
  ".nomnoml": "nomnoml",
  ".pikchr": "pikchr",
  ".svgbob": "svgbob",
  ".wavedrom": "wavedrom",
  ".vega": "vega",
  ".vl": "vegalite",
  ".seqdiag": "seqdiag",
  ".blockdiag": "blockdiag",
  ".nwdiag": "nwdiag",
  ".actdiag": "actdiag",
  ".packetdiag": "packetdiag",
  ".rackdiag": "rackdiag",
  ".bytefield": "bytefield",
  ".c4": "c4plantuml",
  ".structurizr": "structurizr",
  ".tikz": "tikz",
  ".umlet": "umlet",
  ".wireviz": "wireviz",
  ".symbolator": "symbolator",
};

const args = process.argv.slice(2);
const force = args.includes("--force");
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(name);
  return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
};
const SRC_DIR = opt("--src", "diagrams");
const OUT_DIR = opt("--out", "src/assets/diagrams");

async function* walk(dir: string): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

async function mtime(path: string) {
  try {
    return (await stat(path)).mtimeMs;
  } catch {
    return 0;
  }
}

/** Centre the drawing in whatever box it is shown in (D2 defaults to top-left). */
function centre(svg: string): string {
  return svg.replace(/<svg\b[^>]*>/, (root) =>
    /preserveAspectRatio=/.test(root)
      ? root.replace(/preserveAspectRatio="[^"]*"/, 'preserveAspectRatio="xMidYMid meet"')
      : root.replace(/>$/, ' preserveAspectRatio="xMidYMid meet">'),
  );
}

/**
 * Colour as drawn -> theme token. Each colour becomes `var(--dg-<token>, <original>)`:
 * the light theme shows the original, and global.css sets the tokens for dark.
 */
const COLOURS: Record<string, string[]> = {
  text: ["#1a1a18", "#000000", "rgb(0,0,0)", "black"],
  muted: ["#6b6b65", "#676c7e", "#9499ab", "#666", "#999", "rgb(107,107,101)"],
  card: ["#ffffff", "hsl(-120,0%,100%)", "hsl(180,0%,100%)", "white"],
  bg: ["#fafaf8"],
  alt: ["#f0efe9", "#eaeaea", "#eef1f8"],
  border: ["#e2e0d8", "hsl(-120,0%,90%)"],
  accent: ["#d97706", "#b45309"],
  note: ["#fef3c7", "#edf2ae"],
  blue: ["#0d32b2", "#1d4ed8"],
  "blue-bg": ["#dbeafe"],
};
const TOKEN_OF = new Map(Object.entries(COLOURS).flatMap(([token, list]) => list.map((c) => [c, token])));

// Mermaid writes rgb()/hsl() with spaces, D2 without: match both
const escape = (s: string) => s.replace(/[()]/g, "\\$&").replace(/,/g, ",\\s*");
const codes = [...TOKEN_OF.keys()].filter((c) => c !== "white" && c !== "black");
// Hex/rgb/hsl anywhere; the words white and black only as a paint value.
// The lookbehind skips colours already wrapped, so re-running changes nothing.
const PAINT = new RegExp(
  `(?<!var\\(--dg-[a-z-]+, )(?:(?:${codes.map(escape).join("|")})(?![0-9a-f])|(?<=(?:fill|stroke|color)(?::|=["'])\\s*)(?:white|black)\\b)`,
  "gi",
);
const tokenFor = (colour: string) => TOKEN_OF.get(colour.toLowerCase().replace(/\s/g, ""));
const recolour = (css: string) => css.replace(PAINT, (c) => `var(--dg-${tokenFor(c)}, ${c})`);

const STYLE_OR_TAG = /<style\b[\s\S]*?<\/style>|<(?:[^<>"']|"[^"]*"|'[^']*')+>/g;
const PAINT_ATTRIBUTE = /(?<=\s)(?:style|fill|stroke|color|stop-color|flood-color|lighting-color)=(?:"[^"]*"|'[^']*')/g;

function retheme(svg: string): string {
  // Masks use white and black to mean visible and hidden: leave them alone
  return svg
    .split(/(<mask\b[\s\S]*?<\/mask>)/)
    .map((part) =>
      part.startsWith("<mask")
        ? part
        : // Only style sheets and paint attributes: a label such as "fixes #999" stays as written
          part.replace(STYLE_OR_TAG, (chunk) =>
            chunk.startsWith("<style") ? recolour(chunk) : chunk.replace(PAINT_ATTRIBUTE, recolour),
          ),
    )
    .join("");
}

async function render(type: string, source: string): Promise<string> {
  const res = await fetch(`${KROKI_URL}/${type}/svg`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: source,
    signal: AbortSignal.timeout(30_000),
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}\n${body.trim()}`);
  return retheme(centre(body));
}

if (args.includes("--retheme")) {
  for await (const file of walk(OUT_DIR)) {
    if (file.endsWith(".svg")) await writeFile(file, retheme(await readFile(file, "utf8")));
  }
  process.exit(0);
}

let rendered = 0;
let skipped = 0;
let failed = 0;

for await (const file of walk(SRC_DIR)) {
  const type = TYPES[extname(file).toLowerCase()];
  if (!type) continue; // README, notes, etc.

  const out = join(OUT_DIR, relative(SRC_DIR, file)).replace(/\.[^.]+$/, ".svg");

  if (!force && (await mtime(out)) > (await mtime(file))) {
    skipped++;
    continue;
  }

  try {
    const svg = await render(type, await readFile(file, "utf8"));
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, svg.endsWith("\n") ? svg : `${svg}\n`);
    console.log(`✓ ${file} → ${out}`);
    rendered++;
  } catch (err) {
    console.error(`✗ ${file} (${type})\n  ${(err as Error).message.replaceAll("\n", "\n  ")}`);
    failed++;
  }
}

console.log(`\n${rendered} rendered, ${skipped} up to date${failed ? `, ${failed} failed` : ""}`);
if (failed) process.exit(1);
