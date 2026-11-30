/*
 * The owner's palette (src/styles/sophomores-palette.css) as sRGB hex, for code that can't read a CSS variable: WebGL
 * uniforms, canvas fills, three.js colours and vendored scene props. Each entry names its palette variable and carries
 * the hex the palette file records on that variable's line. Names are the palette's own French names (owner, 30 Nov).
 * In CSS and classNames use the palette utilities (bg-noir, text-gris-500) or var(--noir) instead.
 */
export const PALETTE = {
  noirPur: { paletteVar: "--noir-pur", hex: "#000000" },
  noir: { paletteVar: "--noir", hex: "#050507" },
  gris900: { paletteVar: "--gris-900", hex: "#141518" },
  gris700: { paletteVar: "--gris-700", hex: "#3B3C3F" },
  gris600: { paletteVar: "--gris-600", hex: "#494D55" },
  gris500: { paletteVar: "--gris-500", hex: "#747882" },
  gris200: { paletteVar: "--gris-200", hex: "#CED4D8" },
  blanc: { paletteVar: "--blanc", hex: "#E4E6EA" },
  os: { paletteVar: "--os", hex: "#E8DCE0" },
  vert900: { paletteVar: "--vert-900", hex: "#02221B" },
  vert800: { paletteVar: "--vert-800", hex: "#17362E" },
  prune900: { paletteVar: "--prune-900", hex: "#430024" },
  prune800: { paletteVar: "--prune-800", hex: "#650038" },
  prune700: { paletteVar: "--prune-700", hex: "#86094E" },
  rouge700: { paletteVar: "--rouge-700", hex: "#9E131C" },
  rouge600: { paletteVar: "--rouge-600", hex: "#BA2027" },
  orange600: { paletteVar: "--orange-600", hex: "#D76F00" },
  orange500: { paletteVar: "--orange-500", hex: "#FF850A" },
  orange400: { paletteVar: "--orange-400", hex: "#FB9342" },
  olive500: { paletteVar: "--olive-500", hex: "#A9B600" },
  olive300: { paletteVar: "--olive-300", hex: "#C8D752" },
  bleu800: { paletteVar: "--bleu-800", hex: "#005477" },
  bleu600: { paletteVar: "--bleu-600", hex: "#2E7DA6" },
  bleu400: { paletteVar: "--bleu-400", hex: "#11B8FF" },
} as const;

export type PaletteName = keyof typeof PALETTE;

/** A palette colour as sRGB channels from 0 to 1, for shader uniforms and vendored scene props that take numbers. */
export const paletteRGB = (name: PaletteName): [number, number, number] =>
  [1, 3, 5].map((at) => parseInt(PALETTE[name].hex.slice(at, at + 2), 16) / 255) as [number, number, number];
