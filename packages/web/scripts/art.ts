import { mkdir, stat } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

// Original PNGs are deliberately outside src/: only these exports enter the bundle.
const root = new URL("../", import.meta.url);
const scenes = [
  "dorm",
  "classroom",
  "library",
  "canteen",
  "playground",
  "clubroom",
  "gate",
  "rooftop",
  "exam",
  "fair",
  "station",
  "graduation",
  "lab",
  "phone",
] as const;
const npcs = [
  "ziheng",
  "duoduo",
  "xiaoman",
  "yiwei",
  "tangguo",
  "shenmo",
  "xinghe",
  "xiazhi",
  "laoqin",
  "juzuo",
  "wangyi",
] as const;
const images = [
  ...scenes.map((id) => ({ id: `scenes/${id}`, width: 1200, height: 800 })),
  { id: "key", width: 1600, height: 900 },
  ...npcs.map((id) => ({ id: `npc/${id}`, width: 384, height: 384 })),
];
const budget = 3_000_000;
const at = (path: string) => fileURLToPath(new URL(path, root));
for (const image of images)
  await mkdir(dirname(at(`src/assets/art/${image.id}.webp`)), { recursive: true });
await mkdir(at("public"), { recursive: true });

// Usually q80 is already comfortably below budget. Lower all exports together only
// when necessary, so regenerated art cannot silently exceed the download budget.
let quality = 80;
let total = 0;
for (;;) {
  total = 0;
  for (const image of images) {
    const output = at(`src/assets/art/${image.id}.webp`);
    await sharp(at(`art-src/${image.id}.png`))
      .resize(image.width, image.height, { fit: "cover", position: "centre" })
      .webp({ quality, effort: 6 })
      .toFile(output);
    total += (await stat(output)).size;
  }
  if (total <= budget) break;
  if (quality <= 30)
    throw new Error(`Art exceeds ${budget} bytes even at q${quality}: ${total} bytes`);
  quality -= 5;
}
await sharp(at("art-src/key.png"))
  .resize(1200, 630, { fit: "cover", position: "centre" })
  .png({ compressionLevel: 9, palette: true, quality: 90, effort: 10 })
  .toFile(at("public/og.png"));

for (const image of images) {
  const size = (await stat(at(`src/assets/art/${image.id}.webp`))).size;
  console.log(`${image.id}.webp\t${image.width}×${image.height}\t${size} bytes`);
}
console.log(
  `Art total: ${total} bytes / ${budget} bytes (WebP q${quality}, ${images.length} images)`,
);
console.log(`og.png\t1200×630\t${(await stat(at("public/og.png"))).size} bytes`);
