export const backdropTokens = {
  heroScale: 1.6,
  scrollZoom: 0.58,
  scrollY: 12,
  palette: "gilded-flame",
  paletteTransition: 0,
  footerMaterial: "aurora",
  footerEntrySeconds: 3.6,
  // Inactive: nothing reads this. The live layers over the footer flame are motion-tokens footerFlameLayers (the
  // backdrop's opacity and the grey veil, applied in teaser/narrative.tsx).
  footerOpacity: FLAME_APPEARANCE.legacy.footerOpacity,
  footerVerticalStretch: FLAME_APPEARANCE.presentation.verticalStretch,
  footerComposition: { widthRatio: 1.2, heightRatio: 1.9 },
  footerCompact: { maxWidth: 767, verticalScale: 0.6 }
} as const;

export { resolveFooterComposition } from "@/components/gl/flame-backdrop/footer-config";
import { FLAME_APPEARANCE } from "@/components/gl/flame-backdrop/appearance";
