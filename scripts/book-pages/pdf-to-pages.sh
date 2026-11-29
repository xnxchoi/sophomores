#!/bin/sh
# The real book's PDF → page images for Open book (owner, 29 Nov: the inside pages are the printed book's PDF or page
# images). One PNG per PDF page at the leaf's size, 1312 × 2000 px (stripe.press maps a page across the whole leaf,
# w:h ≈ 0.656), each page scaled to fit. No package is installed that rasterizes PDF in the app, so this uses Ghostscript
# (`brew install ghostscript`). Then in admin: the product → 3D book → Inside pages, one row per leaf, front = odd file,
# back = even file, in order.
#
#   scripts/book-pages/pdf-to-pages.sh book.pdf [outDir]
set -eu
pdf=${1:?usage: pdf-to-pages.sh book.pdf [outDir]}
out=${2:-book-pages}
mkdir -p "$out"
gs -q -dNOPAUSE -dBATCH -dSAFER -sDEVICE=png16m -dTextAlphaBits=4 -dGraphicsAlphaBits=4 \
  -g1312x2000 -dPDFFitPage -sOutputFile="$out/page-%03d.png" "$pdf"
echo "Wrote $(ls "$out"/page-*.png | wc -l | tr -d ' ') pages to $out"
