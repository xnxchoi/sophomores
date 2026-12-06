# Responsive sweep, 6–7 Dec 2026 (Shelly)

Owner, earlier on 6 Dec: "responsive design errors". Coordinator queue item 3: every public page at 390, 768, 1024 and
1440, both themes; log each defect, then fix worst first (overflow, clipped text, overlapping controls, touch targets
under 44 px, empty margins).

## What ran, and on what

- **Local production build of main**, built from fresh `origin/main` on branch `xnxchoi/responsive-sweep-20261206`.
  Pages: /pre-launch, /sign-in, /help, /help/shipping, /privacy, /refund, /terms, /the-team, /events, /music, /tickets,
  /welcome, /shop/cart, /shop/editions, /account.
  - Local state: the database is a freshly migrated local Postgres with no CMS content, so pages that need content
    (/the-team roster, /music, /welcome, /help/shipping body, /shop) render their empty or not-found states. Those are
    data gaps, not layout findings, and are not logged as defects.
  - /pre-launch needs the home-entry window open; it was opened on the local DB for the run and closed after.
- **Production shop (shop.sophomores.co)** for the shop and the five edition pages, which need content the local DB
  can't get (the edition seed is production-only by design). Production can lag main.
- **Not covered:** the /me pages, which need a signed-in member (no member sign-ins on agent runs), and the open menu.
- 184 English runs (23 pages × 4 widths × light and dark) and 64 Korean runs (16 key pages × 4 widths, light).
- Checks per run: horizontal overflow (and which element), clipped text, overlapping controls (top element at the
  overlap), touch hit areas under 44 px at 390 and 768 (hit-tested, so ::before/::after extensions count), and content
  narrower than 55 % of the window at 1024 and 1440. Every flag was then checked on screen (viewport screenshots with
  the element outlined, and a 1 px hit-area scan).

## Defects (worst first)

| # | Page | Widths | What | Owner path | Status |
|---|---|---|---|---|---|
| 1 | Any 404 (seen on /the-team locally) | 768, 1024, 1440 | Page scrolls sideways by 10 px: the not-found screen's `w-screen` wrapper sits inside the frame's 10 px inset. | `src/components/layouts/Missing/not-found-screen.tsx` (shell) | Fixed: `w-full`; scrollWidth = window at 390–1440; screenshots pixel-identical before and after. |
| 2 | Edition pages (/shop/products/…1003, …1005) | 768, 1024, 1440 | The edition description is cut at two lines with an ellipsis mid-sentence: "…and a ticket to the launch on 18…" hides the launch date. `line-clamp-2 max-w-[293px]`. | `src/components/commerce/osklen-product/osklen-product-page.tsx:69` (shop UI, Hamlet) | Routed to the coordinator; not edited here. |
| 3 | Every page with the header | 768 | Shop, Cart and Account pills hit 39 px tall (their 44 px `::after` extension is covered by the page content below the header from about y = 52). The logo hits 41 px. | `src/components/shell/header-actions.tsx`, `site-header.tsx` (shell) | Open. |
| 4 | Every page with the bottom control bar | 390, 768 | The theme toggle in the bottom bar is 42 × 42. | controlbar (shell) | Open. |
| 5 | /pre-launch, Korean | 768 | The chapter links 대화, 순환 and 홈 are narrower than 44 px (the shorter Korean labels; English is wide enough). | teaser chapter nav (shell) | Open. |
| 6 | Cart, 390 | 390 | Header Cart pill hits 42 px wide. | `header-actions.tsx` | Open (with 3). |

## Checked and ruled out

- **Menu button** (flagged under 44 px everywhere): its 44 px wrapper forwards taps to the button (`site-header.tsx`
  `onClick` on the wrapper), so the real target is 44 px.
- **"Clipped" Menu, Continue, Try again and 계속하기 labels:** the rolling-label animation clips by design.
- **Overlaps with footer links:** the footer sits under the page and is revealed on scroll; the page's controls cover
  it by design. /help at 768 confirmed on screen: no overlap.
- **Edition page at 390, Add to cart under the bottom bar:** only at the scroll position the check left it in; the
  button scrolls clear.
- **/help/shipping narrow at 1024 and 1440:** the page has no CMS content locally; the empty right column is the
  missing body, not the layout.
- **Korean:** no new overflow or clipping beyond the English run; the edition description shows English on Korean
  pages because the CMS content is English (content, not layout).
