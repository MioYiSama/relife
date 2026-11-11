import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { STICKER_EXTRA } from "../src/content/stickers.extra.ts";

// Run from any directory: node packages/web/scripts/stickers.ts [--lenient].
// Strict mode leaves previous generated assets untouched if a name is unknown.
const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
type Icon = {
  body: string;
  left?: number;
  top?: number;
  width?: number;
  height?: number;
  rotate?: number;
  hFlip?: boolean;
  vFlip?: boolean;
};
type Alias = Partial<Icon> & { parent: string };
const collection = JSON.parse(
  await readFile(require.resolve("@iconify-json/fluent-emoji-flat/icons.json"), "utf8"),
) as {
  icons: Record<string, Icon>;
  aliases?: Record<string, Alias>;
  width?: number;
  height?: number;
};

async function sourceFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return [];
      throw error;
    },
  );
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return sourceFiles(path);
      return /\.(?:[cm]?[jt]sx?|json)$/.test(entry.name) ? [path] : [];
    }),
  );
  return nested.flat();
}

function resolveIcon(name: string, seen = new Set<string>()): Icon | undefined {
  if (seen.has(name)) throw new Error(`Circular sticker alias: ${name}`);
  const direct = collection.icons[name];
  if (direct) return { ...direct };
  const alias = collection.aliases?.[name];
  if (!alias) return undefined;
  seen.add(name);
  const parent = resolveIcon(alias.parent, seen);
  if (!parent) return undefined;
  return {
    ...parent,
    ...alias,
    body: alias.body ?? parent.body,
    rotate: ((parent.rotate ?? 0) + (alias.rotate ?? 0)) % 4,
    hFlip: Boolean(parent.hFlip) !== Boolean(alias.hFlip),
    vFlip: Boolean(parent.vFlip) !== Boolean(alias.vFlip),
  };
}

function renderIcon(icon: Icon): { body: string; viewBox: string } {
  const left = icon.left ?? 0;
  const top = icon.top ?? 0;
  let width = icon.width ?? collection.width ?? 32;
  let height = icon.height ?? collection.height ?? 32;
  let body = icon.body;
  if (icon.hFlip) body = `<g transform="translate(${2 * left + width} 0) scale(-1 1)">${body}</g>`;
  if (icon.vFlip) body = `<g transform="translate(0 ${2 * top + height}) scale(1 -1)">${body}</g>`;
  const rotate = (((icon.rotate ?? 0) % 4) + 4) % 4;
  // Normalize to a zero-origin box before rotating, then restore its origin.
  if (rotate) {
    const transforms = [
      "",
      `translate(${height} 0) rotate(90)`,
      `translate(${width} ${height}) rotate(180)`,
      `translate(0 ${width}) rotate(270)`,
    ];
    body = `<g transform="translate(${left} ${top})"><g transform="${transforms[rotate]}"><g transform="translate(${-left} ${-top})">${body}</g></g></g>`;
    if (rotate % 2) [width, height] = [height, width];
  }
  return { body, viewBox: `${left} ${top} ${width} ${height}` };
}

const requested = new Map<string, Set<string>>();
function add(name: string, source: string) {
  if (!requested.has(name)) requested.set(name, new Set());
  requested.get(name)!.add(source);
}
for (const name of STICKER_EXTRA) add(name, "src/content/stickers.extra.ts");
const files = (
  await Promise.all([sourceFiles(join(root, "src/content")), sourceFiles(join(root, "src/ui"))])
).flat();
for (const file of files) {
  const source = await readFile(file, "utf8");
  // Object properties (including JSON), JSX sticker props, and direct Sticker ids.
  for (const pattern of [
    /(?:\bsticker|["']sticker["'])\s*[:=]\s*(?:\{\s*)?["'`]([a-z0-9-]+)["'`]/g,
    /<Sticker\b[^>]*?\bid\s*=\s*(?:\{\s*)?["'`]([a-z0-9-]+)["'`]/g,
  ]) {
    for (const match of source.matchAll(pattern)) add(match[1]!, relative(root, file));
  }
}
const names = [...requested.keys()].sort();
const missing = names.filter((name) => !resolveIcon(name));
if (missing.length) {
  for (const name of missing)
    console.error(`Unknown sticker "${name}": ${[...requested.get(name)!].join(", ")}`);
  if (!process.argv.includes("--lenient")) process.exit(1);
  console.error(`Lenient mode: skipped ${missing.length} unknown sticker(s).`);
}
const valid = names.filter((name) => !missing.includes(name));
const symbols = valid.map((name) => {
  const { body, viewBox } = renderIcon(resolveIcon(name)!);
  return `<symbol id="${name}" viewBox="${viewBox}">${body}</symbol>`;
});
const spritePath = join(root, "src/assets/stickers.svg");
const typePath = join(root, "src/content/stickers.gen.ts");
await mkdir(dirname(spritePath), { recursive: true });
await writeFile(
  spritePath,
  `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join("\n")}\n</svg>\n`,
);
await writeFile(
  typePath,
  `// Generated by scripts/stickers.ts; edit content or stickers.extra.ts instead.\nexport const STICKER_IDS = [${valid.map((name) => JSON.stringify(name)).join(", ")}] as const;\nexport type StickerId = (typeof STICKER_IDS)[number];\n`,
);
const cap = renderIcon(resolveIcon("graduation-cap")!);
await mkdir(join(root, "public"), { recursive: true });
await writeFile(
  join(root, "public/favicon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${cap.viewBox}">${cap.body}</svg>\n`,
);
console.log(
  `Exported ${valid.length} stickers, STICKER_IDS, StickerId, and graduation-cap favicon.`,
);
