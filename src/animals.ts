export interface Animal {
  id: number;
  name: string;
  color: string;
}

export const ANIMALS: Animal[] = [
  { id: 1, name: "Cat", color: "#1A1A1A" },
  { id: 2, name: "Dog", color: "#8B5A2B" },
  { id: 3, name: "Bear", color: "#6B3F24" },
  { id: 4, name: "Fox", color: "#E24B12" },
  { id: 5, name: "Owl", color: "#5B3F8C" },
  { id: 6, name: "Frog", color: "#2E8B3A" },
  { id: 7, name: "Rooster", color: "#C43B2E" },
  { id: 8, name: "Elephant", color: "#4F7194" },
  { id: 9, name: "Whale", color: "#1B4F8A" },
];

export function animalById(id: number): Animal | undefined {
  return ANIMALS.find((animal) => animal.id === id);
}

function svg(inner: string, label: string, id: number): string {
  return `<svg class="animal-icon animal-icon-${id}" viewBox="0 0 64 64" role="img" aria-label="${label}" focusable="false">${inner}</svg>`;
}

const ICONS: Record<number, string> = {
  1: svg(
    `
    <polygon points="13,28 17,6 30,24" fill="#141414" stroke="#F4EFE4" stroke-width="1.4" stroke-linejoin="round"/>
    <polygon points="51,28 47,6 34,24" fill="#141414" stroke="#F4EFE4" stroke-width="1.4" stroke-linejoin="round"/>
    <polygon points="17,25 19.5,12 27,23" fill="#F2A8B8"/>
    <polygon points="47,25 44.5,12 37,23" fill="#F2A8B8"/>
    <ellipse cx="32" cy="36" rx="18.5" ry="16.5" fill="#141414" stroke="#F4EFE4" stroke-width="1.5"/>
    <g transform="rotate(-38 23.6 33.4)">
      <ellipse cx="23.6" cy="33.4" rx="7.1" ry="4.35" fill="#D6F25A"/>
      <ellipse cx="24.2" cy="33.5" rx="1.45" ry="3.7" fill="#101010"/>
      <circle cx="25.4" cy="31.9" r="0.9" fill="#fff"/>
    </g>
    <g transform="rotate(38 40.4 33.4)">
      <ellipse cx="40.4" cy="33.4" rx="7.1" ry="4.35" fill="#D6F25A"/>
      <ellipse cx="39.8" cy="33.5" rx="1.45" ry="3.7" fill="#101010"/>
      <circle cx="38.6" cy="31.9" r="0.9" fill="#fff"/>
    </g>
    <polygon points="32,40.5 28.6,44.4 35.4,44.4" fill="#F2A8B8"/>
    <path d="M32 44.4 v3.4" stroke="#F4EFE4" stroke-width="1.5" fill="none"/>
    <path d="M15.2 39.1 C10.6 38.2 6.8 37.2 3.1 36.4 M15.4 41.7 C10.4 41.7 6.4 42 2.8 42.4 M15.6 44.2 C11.1 45.4 7.2 46.8 3.4 48.2 M48.8 39.1 C53.4 38.2 57.2 37.2 60.9 36.4 M48.6 41.7 C53.6 41.7 57.6 42 61.2 42.4 M48.4 44.2 C52.9 45.4 56.8 46.8 60.6 48.2" stroke="#141414" stroke-width="1.35" fill="none" stroke-linecap="round"/>
    `,
    "Cat",
    1,
  ),
  2: svg(
    `
    <ellipse cx="14" cy="34" rx="8" ry="14" fill="#6E4520"/>
    <ellipse cx="50" cy="34" rx="8" ry="14" fill="#6E4520"/>
    <ellipse cx="14" cy="30" rx="4.2" ry="7" fill="#F7F1E6"/>
    <ellipse cx="32" cy="34" rx="18" ry="17" fill="#A56B35"/>
    <ellipse cx="24.5" cy="31" rx="7.2" ry="8" fill="#F7F1E6"/>
    <ellipse cx="41" cy="42" rx="5.4" ry="4.2" fill="#F7F1E6"/>
    <ellipse cx="32" cy="41" rx="9.5" ry="8" fill="#E8C9A0"/>
    <circle cx="25" cy="32" r="3.1" fill="#1A120C"/>
    <circle cx="39" cy="32" r="3.1" fill="#1A120C"/>
    <circle cx="26" cy="31" r="1" fill="#fff"/>
    <circle cx="40" cy="31" r="1" fill="#fff"/>
    <ellipse cx="32" cy="40" rx="4.2" ry="3.2" fill="#2A1A10"/>
    <ellipse cx="32" cy="47" rx="3.4" ry="4.2" fill="#D4534A"/>
    `,
    "Dog",
    2,
  ),
  3: svg(
    `
    <circle cx="16" cy="18" r="9" fill="#5A341C"/>
    <circle cx="48" cy="18" r="9" fill="#5A341C"/>
    <circle cx="16" cy="18" r="5" fill="#C48A62"/>
    <circle cx="48" cy="18" r="5" fill="#C48A62"/>
    <circle cx="32" cy="36" r="20" fill="#6B3F24"/>
    <ellipse cx="32" cy="42" rx="10" ry="8" fill="#C9956C"/>
    <circle cx="24" cy="33" r="3.2" fill="#1A120C"/>
    <circle cx="40" cy="33" r="3.2" fill="#1A120C"/>
    <circle cx="25" cy="32" r="1" fill="#fff"/>
    <circle cx="41" cy="32" r="1" fill="#fff"/>
    <ellipse cx="32" cy="41" rx="4.5" ry="3.4" fill="#2A1A10"/>
    `,
    "Bear",
    3,
  ),
  4: svg(
    `
    <polygon points="12,30 16,6 30,26" fill="#E24B12"/>
    <polygon points="52,30 48,6 34,26" fill="#E24B12"/>
    <polygon points="16,27 18,12 26,25" fill="#F3D2B0"/>
    <polygon points="48,27 46,12 38,25" fill="#F3D2B0"/>
    <ellipse cx="32" cy="34" rx="18" ry="15" fill="#E24B12"/>
    <polygon points="32,54 18,36 46,36" fill="#F4E6D4"/>
    <circle cx="24" cy="32" r="3" fill="#1A120C"/>
    <circle cx="40" cy="32" r="3" fill="#1A120C"/>
    <circle cx="25" cy="31" r="1" fill="#fff"/>
    <circle cx="41" cy="31" r="1" fill="#fff"/>
    <ellipse cx="32" cy="44" rx="3.4" ry="2.6" fill="#1A120C"/>
    `,
    "Fox",
    4,
  ),
  5: svg(
    `
    <polygon points="16,22 20,6 28,20" fill="#5B3F8C"/>
    <polygon points="48,22 44,6 36,20" fill="#5B3F8C"/>
    <ellipse cx="32" cy="36" rx="20" ry="18" fill="#6E4EA3"/>
    <circle cx="23" cy="34" r="9" fill="#F4EBD8"/>
    <circle cx="41" cy="34" r="9" fill="#F4EBD8"/>
    <circle cx="23" cy="34" r="5" fill="#1A120C"/>
    <circle cx="41" cy="34" r="5" fill="#1A120C"/>
    <circle cx="24.5" cy="32.5" r="1.6" fill="#fff"/>
    <circle cx="42.5" cy="32.5" r="1.6" fill="#fff"/>
    <polygon points="32,40 28,46 36,46" fill="#E0A325"/>
    <ellipse cx="32" cy="50" rx="8" ry="4" fill="#C9B48A"/>
    `,
    "Owl",
    5,
  ),
  6: svg(
    `
    <ellipse cx="32" cy="38" rx="22" ry="16" fill="#2E8B3A"/>
    <circle cx="18" cy="22" r="10" fill="#3AA34A"/>
    <circle cx="46" cy="22" r="10" fill="#3AA34A"/>
    <circle cx="18" cy="22" r="6.2" fill="#F4F7E8"/>
    <circle cx="46" cy="22" r="6.2" fill="#F4F7E8"/>
    <circle cx="18" cy="23" r="3.2" fill="#1A120C"/>
    <circle cx="46" cy="23" r="3.2" fill="#1A120C"/>
    <circle cx="19" cy="22" r="1.1" fill="#fff"/>
    <circle cx="47" cy="22" r="1.1" fill="#fff"/>
    <path d="M16 42 Q32 52 48 42" stroke="#1B4D24" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="32" cy="40" rx="14" ry="8" fill="#7BC96A"/>
    `,
    "Frog",
    6,
  ),
  7: svg(
    `
    <path d="M18 46 C8 40 6 28 16 24 C12 34 16 42 24 46 Z" fill="#F4E4C4" stroke="#161410" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M20 50 C8 50 4 40 12 34 C12 44 18 48 26 50 Z" fill="#E7C98A" stroke="#161410" stroke-width="1.5" stroke-linejoin="round"/>
    <ellipse cx="30" cy="42" rx="16" ry="13" fill="#FFF6E4" stroke="#161410" stroke-width="1.6"/>
    <path d="M24 18 C24 8 28 4 31 12 C33 3 38 2 39 12 C42 4 47 6 46 16 C42 20 30 21 24 18 Z" fill="#E23B2F" stroke="#161410" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="40" cy="30" r="12" fill="#FFF8EE" stroke="#161410" stroke-width="1.6"/>
    <polygon points="50,29 62,33 50,37" fill="#F0C12A" stroke="#161410" stroke-width="1.3" stroke-linejoin="round"/>
    <ellipse cx="47" cy="40" rx="4.2" ry="6.2" fill="#E23B2F" stroke="#161410" stroke-width="1.2"/>
    <circle cx="42.5" cy="28" r="2.3" fill="#1A120C"/>
    <circle cx="43.3" cy="27.2" r="0.8" fill="#fff"/>
    <path d="M28 54 v6 M36 54 v6" stroke="#C47A22" stroke-width="2" stroke-linecap="round"/>
    `,
    "Rooster",
    7,
  ),
  8: svg(
    `
    <ellipse cx="13" cy="28" rx="12" ry="16" fill="#6E8EAE"/>
    <ellipse cx="51" cy="28" rx="12" ry="16" fill="#6E8EAE"/>
    <ellipse cx="13" cy="28" rx="6.5" ry="10" fill="#E4C8D0"/>
    <ellipse cx="51" cy="28" rx="6.5" ry="10" fill="#E4C8D0"/>
    <ellipse cx="32" cy="26" rx="16.5" ry="15" fill="#4F7194"/>
    <circle cx="25.5" cy="24" r="2.9" fill="#1A120C"/>
    <circle cx="38.5" cy="24" r="2.9" fill="#1A120C"/>
    <circle cx="26.4" cy="23.1" r="0.95" fill="#fff"/>
    <circle cx="39.4" cy="23.1" r="0.95" fill="#fff"/>
    <path d="M27 33 C25.5 44 21 52 17.5 57.5 C15.5 60.5 21.5 62.5 26.5 58.5 C30.5 55 33.5 48 35.2 41 C36.2 37 36.5 34.5 36.2 33 Z" fill="#3E6286" stroke="#2C4A68" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M28.6 37.5 C27 47 23.5 53.5 20.5 57.5" stroke="#D7E4F0" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    `,
    "Elephant",
    8,
  ),
  9: svg(
    `
    <ellipse cx="30" cy="36" rx="22" ry="14" fill="#1B4F8A"/>
    <path d="M48 36 C56 28 62 30 60 36 C62 42 56 44 48 36Z" fill="#163E6C"/>
    <path d="M50 30 L58 22 L54 34Z" fill="#1B4F8A"/>
    <path d="M50 42 L58 50 L54 38Z" fill="#1B4F8A"/>
    <ellipse cx="28" cy="40" rx="14" ry="7" fill="#D7E6F5"/>
    <circle cx="18" cy="34" r="3" fill="#0E1A28"/>
    <circle cx="19" cy="33" r="1" fill="#fff"/>
    <path d="M22 22 C22 14 26 10 26 10" stroke="#7EB6E8" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M26 20 C28 12 32 10 32 10" stroke="#7EB6E8" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="24" cy="12" r="2" fill="#7EB6E8"/>
    <circle cx="30" cy="11" r="1.6" fill="#7EB6E8"/>
    `,
    "Whale",
    9,
  ),
};

export function animalSvg(id: number): string {
  return ICONS[id] ?? "";
}

function balloonSvg(inner: string, label: string, knotY: number, knotFill: string): string {
  const stringTop = knotY + 5.2;
  const swayA = `M44 ${stringTop} C39 ${stringTop + 10} 51 ${stringTop + 16} 44 128`;
  const swayB = `M44 ${stringTop} C50 ${stringTop + 10} 37 ${stringTop + 16} 44 128`;
  return `<svg class="animal-balloon" viewBox="0 0 88 132" role="img" aria-label="${label} balloon" focusable="false">
    ${inner}
    <path d="M38.5 ${knotY - 6.5} Q44 ${knotY - 1.2} 49.5 ${knotY - 6.5}" fill="${knotFill}" stroke="#161410" stroke-width="1.7" stroke-linejoin="round"/>
    <ellipse cx="44" cy="${knotY}" rx="5.4" ry="3.8" fill="${knotFill}" stroke="#161410" stroke-width="1.9"/>
    <ellipse cx="42.4" cy="${knotY - 1.1}" rx="1.7" ry="1.1" fill="#fff" opacity="0.38"/>
    <path class="balloon-string" d="${swayA}" stroke="#161410" stroke-width="1.8" fill="none" stroke-linecap="round">
      <animate attributeName="d" dur="2.4s" repeatCount="indefinite" values="${swayA};${swayB};${swayA}" calcMode="spline" keySplines="0.42 0 0.2 1; 0.42 0 0.2 1"/>
    </path>
  </svg>`;
}

function gloss(cx: number, cy: number, rx = 7, ry = 11): string {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="0.46" transform="rotate(-24 ${cx} ${cy})"/>
    <ellipse cx="${cx + 5.2}" cy="${cy + 8.2}" rx="2.5" ry="3.5" fill="#fff" opacity="0.62" transform="rotate(-24 ${cx + 5.2} ${cy + 8.2})"/>
    <path d="M${cx - 5} ${cy - 7} Q${cx - 1} ${cy - 11} ${cx + 4} ${cy - 5}" stroke="#fff" stroke-width="2.1" fill="none" stroke-linecap="round" opacity="0.5"/>`;
}

const BALLOONS: Record<number, string> = {
  1: balloonSvg(
    `
    <polygon points="18,40 24,8 40,34" fill="#1A1A1A" stroke="#161410" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="70,40 64,8 48,34" fill="#1A1A1A" stroke="#161410" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="23,36 26,16 36,33" fill="#F2A8B8"/>
    <polygon points="65,36 62,16 52,33" fill="#F2A8B8"/>
    <ellipse cx="44" cy="58" rx="26" ry="24" fill="#1C1C1C" stroke="#161410" stroke-width="2.6"/>
    ${gloss(32, 46, 7, 11)}
    <ellipse cx="34" cy="56" rx="6.4" ry="7.4" fill="#D6F25A"/>
    <ellipse cx="54" cy="56" rx="6.4" ry="7.4" fill="#D6F25A"/>
    <ellipse cx="34" cy="56.6" rx="2.4" ry="5" fill="#141414"/>
    <ellipse cx="54" cy="56.6" rx="2.4" ry="5" fill="#141414"/>
    <circle cx="35.4" cy="54.2" r="1.3" fill="#fff"/>
    <circle cx="55.4" cy="54.2" r="1.3" fill="#fff"/>
    <polygon points="44,64 40,69 48,69" fill="#F2A8B8"/>
    <path d="M26 64 H14 M26 68 H15 M62 64 H74 M62 68 H73" stroke="#F4EFE4" stroke-width="1.8" stroke-linecap="round"/>
    `,
    "Cat",
    84,
    "#2A2A2A",
  ),
  2: balloonSvg(
    `
    <ellipse cx="18" cy="56" rx="11" ry="20" fill="#6E4520" stroke="#161410" stroke-width="2.3"/>
    <ellipse cx="70" cy="56" rx="11" ry="20" fill="#6E4520" stroke="#161410" stroke-width="2.3"/>
    <ellipse cx="18" cy="50" rx="5.5" ry="10" fill="#F7F1E6"/>
    <ellipse cx="44" cy="56" rx="26" ry="24" fill="#B8753A" stroke="#161410" stroke-width="2.6"/>
    <ellipse cx="33" cy="52" rx="9" ry="10" fill="#F7F1E6"/>
    <ellipse cx="56" cy="66" rx="7" ry="5.4" fill="#F7F1E6"/>
    <ellipse cx="44" cy="64" rx="13" ry="11" fill="#E8C9A0"/>
    ${gloss(32, 44, 7, 10)}
    <circle cx="34" cy="52" r="3.6" fill="#1A120C"/>
    <circle cx="54" cy="52" r="3.6" fill="#1A120C"/>
    <circle cx="35.2" cy="50.8" r="1.2" fill="#fff"/>
    <circle cx="55.2" cy="50.8" r="1.2" fill="#fff"/>
    <ellipse cx="44" cy="63" rx="5" ry="3.8" fill="#2A1A10"/>
    <ellipse cx="44" cy="72" rx="4.2" ry="5" fill="#D4534A"/>
    `,
    "Dog",
    82,
    "#8B5A2B",
  ),
  3: balloonSvg(
    `
    <circle cx="22" cy="28" r="13" fill="#5A341C" stroke="#161410" stroke-width="2.3"/>
    <circle cx="66" cy="28" r="13" fill="#5A341C" stroke="#161410" stroke-width="2.3"/>
    <circle cx="22" cy="28" r="7" fill="#C48A62"/>
    <circle cx="66" cy="28" r="7" fill="#C48A62"/>
    <circle cx="44" cy="56" r="28" fill="#7A4A2A" stroke="#161410" stroke-width="2.6"/>
    <ellipse cx="44" cy="64" rx="14" ry="11" fill="#C9956C"/>
    ${gloss(32, 42, 8, 12)}
    <circle cx="34" cy="52" r="3.8" fill="#1A120C"/>
    <circle cx="54" cy="52" r="3.8" fill="#1A120C"/>
    <circle cx="35.2" cy="50.8" r="1.2" fill="#fff"/>
    <circle cx="55.2" cy="50.8" r="1.2" fill="#fff"/>
    <ellipse cx="44" cy="63" rx="5.4" ry="4" fill="#2A1A10"/>
    `,
    "Bear",
    86,
    "#6B3F24",
  ),
  4: balloonSvg(
    `
    <polygon points="14,44 20,6 40,36" fill="#E24B12" stroke="#161410" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="74,44 68,6 48,36" fill="#E24B12" stroke="#161410" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="21,40 24,16 35,35" fill="#F3D2B0"/>
    <polygon points="67,40 64,16 53,35" fill="#F3D2B0"/>
    <ellipse cx="44" cy="54" rx="26" ry="22" fill="#E85A1A" stroke="#161410" stroke-width="2.6"/>
    <polygon points="44,86 22,56 66,56" fill="#F4E6D4" stroke="#161410" stroke-width="2.2" stroke-linejoin="round"/>
    ${gloss(32, 44, 7, 10)}
    <circle cx="34" cy="50" r="3.5" fill="#1A120C"/>
    <circle cx="54" cy="50" r="3.5" fill="#1A120C"/>
    <circle cx="35.2" cy="48.8" r="1.2" fill="#fff"/>
    <circle cx="55.2" cy="48.8" r="1.2" fill="#fff"/>
    <ellipse cx="44" cy="70" rx="4.2" ry="3.2" fill="#1A120C"/>
    `,
    "Fox",
    88,
    "#C44512",
  ),
  5: balloonSvg(
    `
    <polygon points="22,34 28,8 40,30" fill="#5B3F8C" stroke="#161410" stroke-width="2.3" stroke-linejoin="round"/>
    <polygon points="66,34 60,8 48,30" fill="#5B3F8C" stroke="#161410" stroke-width="2.3" stroke-linejoin="round"/>
    <ellipse cx="44" cy="56" rx="28" ry="26" fill="#7A58B0" stroke="#161410" stroke-width="2.6"/>
    ${gloss(32, 42, 8, 11)}
    <circle cx="32" cy="54" r="12" fill="#F4EBD8" stroke="#161410" stroke-width="1.6"/>
    <circle cx="56" cy="54" r="12" fill="#F4EBD8" stroke="#161410" stroke-width="1.6"/>
    <circle cx="32" cy="54" r="6.4" fill="#1A120C"/>
    <circle cx="56" cy="54" r="6.4" fill="#1A120C"/>
    <circle cx="34" cy="52" r="2" fill="#fff"/>
    <circle cx="58" cy="52" r="2" fill="#fff"/>
    <polygon points="44,62 39,70 49,70" fill="#E0A325" stroke="#161410" stroke-width="1.4" stroke-linejoin="round"/>
    `,
    "Owl",
    84,
    "#5B3F8C",
  ),
  6: balloonSvg(
    `
    <ellipse cx="44" cy="62" rx="30" ry="22" fill="#34A044" stroke="#161410" stroke-width="2.6"/>
    <circle cx="26" cy="34" r="14" fill="#3CB04C" stroke="#161410" stroke-width="2.3"/>
    <circle cx="62" cy="34" r="14" fill="#3CB04C" stroke="#161410" stroke-width="2.3"/>
    <circle cx="26" cy="34" r="8.4" fill="#F4F7E8"/>
    <circle cx="62" cy="34" r="8.4" fill="#F4F7E8"/>
    <circle cx="26" cy="35.5" r="4.2" fill="#1A120C"/>
    <circle cx="62" cy="35.5" r="4.2" fill="#1A120C"/>
    <circle cx="27.4" cy="34" r="1.4" fill="#fff"/>
    <circle cx="63.4" cy="34" r="1.4" fill="#fff"/>
    ${gloss(34, 52, 8, 10)}
    <ellipse cx="44" cy="64" rx="18" ry="10" fill="#7BC96A"/>
    <path d="M24 68 Q44 82 64 68" stroke="#1B4D24" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    `,
    "Frog",
    86,
    "#2E8B3A",
  ),
  7: balloonSvg(
    `
    <path d="M24 62 C10 54 8 34 24 28 C18 42 22 54 32 62 Z" fill="#F4E4C4" stroke="#161410" stroke-width="2.3" stroke-linejoin="round"/>
    <path d="M26 70 C10 72 6 56 16 48 C16 62 24 68 34 70 Z" fill="#E7C98A" stroke="#161410" stroke-width="2.2" stroke-linejoin="round"/>
    <ellipse cx="40" cy="64" rx="22" ry="18" fill="#FFF6E4" stroke="#161410" stroke-width="2.5"/>
    <path d="M32 28 C32 12 38 6 42 18 C45 4 52 3 53 18 C58 6 66 10 64 24 C58 30 40 32 32 28 Z" fill="#E23B2F" stroke="#161410" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="54" cy="42" r="16" fill="#FFF8EE" stroke="#161410" stroke-width="2.4"/>
    <polygon points="68,40 84,46 68,52" fill="#F0C12A" stroke="#161410" stroke-width="1.8" stroke-linejoin="round"/>
    <ellipse cx="64" cy="56" rx="5.4" ry="8" fill="#E23B2F" stroke="#161410" stroke-width="1.6"/>
    ${gloss(36, 52, 7, 10)}
    <circle cx="57" cy="39" r="3.1" fill="#1A120C"/>
    <circle cx="58.1" cy="37.9" r="1.1" fill="#fff"/>
    `,
    "Rooster",
    84,
    "#C43B2E",
  ),
  8: balloonSvg(
    `
    <ellipse cx="16" cy="48" rx="15" ry="22" fill="#6E8EAE" stroke="#161410" stroke-width="2.3"/>
    <ellipse cx="72" cy="48" rx="15" ry="22" fill="#6E8EAE" stroke="#161410" stroke-width="2.3"/>
    <ellipse cx="16" cy="48" rx="8" ry="13" fill="#E4C8D0"/>
    <ellipse cx="72" cy="48" rx="8" ry="13" fill="#E4C8D0"/>
    <ellipse cx="44" cy="46" rx="22" ry="20" fill="#5A7EA0" stroke="#161410" stroke-width="2.6"/>
    ${gloss(34, 36, 7, 10)}
    <circle cx="36" cy="44" r="3.4" fill="#1A120C"/>
    <circle cx="52" cy="44" r="3.4" fill="#1A120C"/>
    <circle cx="37.1" cy="42.9" r="1.1" fill="#fff"/>
    <circle cx="53.1" cy="42.9" r="1.1" fill="#fff"/>
    <path d="M37 54 C35 66 30 76 26 82 C24 85.5 31 88 36 83 C41 78 44 70 45.5 62 C46.5 57 46.8 55 46.5 54 Z" fill="#4A6E90" stroke="#161410" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M38.5 58 C37 68 33.5 76 30.5 81" stroke="#D7E4F0" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    `,
    "Elephant",
    90,
    "#4F7194",
  ),
  9: balloonSvg(
    `
    <ellipse cx="40" cy="58" rx="30" ry="20" fill="#1F5A9A" stroke="#161410" stroke-width="2.6"/>
    <path d="M66 58 C76 46 86 50 82 58 C86 66 76 70 66 58 Z" fill="#174878" stroke="#161410" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M68 48 L82 34 L76 54 Z" fill="#1F5A9A" stroke="#161410" stroke-width="2" stroke-linejoin="round"/>
    <path d="M68 68 L82 82 L76 62 Z" fill="#1F5A9A" stroke="#161410" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="36" cy="64" rx="18" ry="9" fill="#D7E6F5"/>
    ${gloss(28, 48, 8, 10)}
    <circle cx="24" cy="56" r="3.6" fill="#0E1A28"/>
    <circle cx="25.2" cy="54.8" r="1.2" fill="#fff"/>
    <path d="M30 40 C30 28 36 22 36 22" stroke="#7EB6E8" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M36 38 C39 26 45 22 45 22" stroke="#7EB6E8" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <circle cx="33" cy="24" r="2.6" fill="#7EB6E8"/>
    <circle cx="42" cy="23" r="2.1" fill="#7EB6E8"/>
    `,
    "Whale",
    80,
    "#1B4F8A",
  ),
};

export function animalBalloonSvg(id: number): string {
  return BALLOONS[id] ?? "";
}
