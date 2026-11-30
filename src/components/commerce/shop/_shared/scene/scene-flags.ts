// @ts-nocheck -- mechanical port of stripe.press module 54990 (URL query flags), unminified with webcrack; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.

let t = null;
function n(e, t) {
  let n = e.get(t);
  if (n == null) {
    return null;
  }
  let r = parseInt(n, 10);
  if (Number.isFinite(r) && r >= 0) {
    return r;
  } else {
    return null;
  }
}
function r(e, t) {
  let n = e.get(t);
  return n !== "0" && n !== "false" && (n === "1" || n === "true" || null);
}

const __x0 = function () {
  if (t) {
    return t;
  }
  let e = new URLSearchParams(window.location.search);
  let o = parseFloat(e.get("dpr") ?? "");
  return t = {
    books: n(e, "books"),
    covers: n(e, "covers"),
    antialias: r(e, "aa"),
    dpr: Number.isFinite(o) && o >= 0.5 && o <= 3 ? o : null,
    preserveDrawingBuffer: r(e, "pdb"),
    background: r(e, "bg"),
    titles: r(e, "titles"),
    colors: r(e, "colors"),
    shadows: r(e, "shadows"),
    lowPower: r(e, "lowpower")
  };
};
export { __x0 as f };
