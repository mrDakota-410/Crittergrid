import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#F4EFE4"/>
  <rect x="56" y="56" width="400" height="400" rx="18" fill="#FFFDF8" stroke="#161410" stroke-width="18"/>
  <path d="M189 56 V456 M323 56 V456 M56 189 H456 M56 323 H456" stroke="#161410" stroke-width="14"/>
  <path d="M122 56 V456 M256 56 V456 M390 56 V456 M56 122 H456 M56 256 H456 M56 390 H456" stroke="#B7B0A4" stroke-width="4"/>
  <circle cx="122" cy="122" r="28" fill="#E07A2F"/>
  <polygon points="104,112 110,86 128,108" fill="#E07A2F"/>
  <polygon points="140,112 134,86 116,108" fill="#E07A2F"/>
  <circle cx="256" cy="256" r="30" fill="#2E8B3A"/>
  <circle cx="242" cy="236" r="12" fill="#3AA34A"/>
  <circle cx="270" cy="236" r="12" fill="#3AA34A"/>
  <circle cx="390" cy="390" r="28" fill="#5B3F8C"/>
  <circle cx="378" cy="388" r="10" fill="#F4EBD8"/>
  <circle cx="402" cy="388" r="10" fill="#F4EBD8"/>
</svg>`;

const maskable = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#F4EFE4"/>
  <rect x="96" y="96" width="320" height="320" rx="16" fill="#FFFDF8" stroke="#161410" stroke-width="16"/>
  <path d="M203 96 V416 M309 96 V416 M96 203 H416 M96 309 H416" stroke="#161410" stroke-width="12"/>
  <circle cx="150" cy="150" r="24" fill="#E07A2F"/>
  <circle cx="256" cy="256" r="26" fill="#2E8B3A"/>
  <circle cx="362" cy="362" r="24" fill="#5B3F8C"/>
</svg>`;

await mkdir("public/icons", { recursive: true });
await writeFile("public/icons/icon.svg", svg);

const anyIcon = sharp(Buffer.from(svg));
await anyIcon.clone().resize(192, 192).png().toFile("public/icons/icon-192.png");
await anyIcon.clone().resize(512, 512).png().toFile("public/icons/icon-512.png");
await anyIcon.clone().resize(180, 180).png().toFile("public/icons/apple-touch-icon.png");
await anyIcon.clone().resize(32, 32).png().toFile("public/icons/favicon-32.png");
await sharp(Buffer.from(maskable)).resize(512, 512).png().toFile("public/icons/icon-512-maskable.png");

const appStore = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="#F4EFE4"/>
  <rect x="112" y="112" width="800" height="800" fill="#FFFDF8" stroke="#161410" stroke-width="36"/>
  <path d="M378 112 V912 M646 112 V912 M112 378 H912 M112 646 H912" stroke="#161410" stroke-width="28"/>
  <path d="M244 112 V912 M512 112 V912 M780 112 V912 M112 244 H912 M112 512 H912 M112 780 H912" stroke="#B7B0A4" stroke-width="8"/>
  <circle cx="244" cy="244" r="56" fill="#E07A2F"/>
  <polygon points="208,224 220,172 256,216" fill="#E07A2F"/>
  <polygon points="280,224 268,172 232,216" fill="#E07A2F"/>
  <circle cx="512" cy="512" r="60" fill="#2E8B3A"/>
  <circle cx="484" cy="472" r="24" fill="#3AA34A"/>
  <circle cx="540" cy="472" r="24" fill="#3AA34A"/>
  <circle cx="780" cy="780" r="56" fill="#5B3F8C"/>
  <circle cx="756" cy="776" r="20" fill="#F4EBD8"/>
  <circle cx="804" cy="776" r="20" fill="#F4EBD8"/>
</svg>`;

await sharp(Buffer.from(appStore))
  .resize(1024, 1024)
  .flatten({ background: "#F4EFE4" })
  .png({ palette: false })
  .toFile("public/icons/app-store-1024.png");

console.log("Wrote PWA icons and App Store icon");
