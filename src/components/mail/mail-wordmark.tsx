import { Img } from "react-email";

/**
 * The brand mark for email. Same logo as BrandMark (viewBox 908.3 x 98.51), rasterized from
 * public/wordmark-b.svg by scripts/mail-assets.ts because email clients drop inline SVG.
 * 332 x 36 pixels shown at 166 x 18 keeps the logo's proportions (within 0.02 %).
 */
export function MailWordmark({ assets, label }: { assets: string; label: string }) {
  return <Img src={`${assets}/wordmark@2x.png`} width="166" height="18" alt={label} className="mx-auto block" />;
}
