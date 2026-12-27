import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const source = "public/icons/app-store-1024.png";
const densities = {
  mdpi: { launcher: 48, foreground: 108 },
  hdpi: { launcher: 72, foreground: 162 },
  xhdpi: { launcher: 96, foreground: 216 },
  xxhdpi: { launcher: 144, foreground: 324 },
  xxxhdpi: { launcher: 192, foreground: 432 },
};

async function writePng(buffer, file) {
  await mkdir(path.dirname(file), { recursive: true });
  await sharp(buffer).png().toFile(file);
}

for (const [density, sizes] of Object.entries(densities)) {
  const dir = `android/app/src/main/res/mipmap-${density}`;
  const launcher = await sharp(source).resize(sizes.launcher, sizes.launcher).png().toBuffer();
  await writePng(launcher, `${dir}/ic_launcher.png`);

  const roundMask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${sizes.launcher}" height="${sizes.launcher}">
      <circle cx="${sizes.launcher / 2}" cy="${sizes.launcher / 2}" r="${sizes.launcher / 2}" fill="#fff"/>
    </svg>`,
  );
  const round = await sharp(launcher)
    .composite([{ input: roundMask, blend: "dest-in" }])
    .png()
    .toBuffer();
  await writePng(round, `${dir}/ic_launcher_round.png`);

  const inset = Math.round(sizes.foreground * 0.18);
  const art = sizes.foreground - inset * 2;
  const foregroundArt = await sharp(source).resize(art, art).png().toBuffer();
  const foreground = await sharp({
    create: {
      width: sizes.foreground,
      height: sizes.foreground,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: foregroundArt, left: inset, top: inset }])
    .png()
    .toBuffer();
  await writePng(foreground, `${dir}/ic_launcher_foreground.png`);
}

console.log("Wrote Android launcher icons");
