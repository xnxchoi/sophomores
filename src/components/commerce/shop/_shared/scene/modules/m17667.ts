// @ts-nocheck -- mechanical port of stripe.press module 17667 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
let t = "data-vv-follow";
let r = `[${t}]`;
let n = 0;
let o = 0;
let i = false;
let a = null;
const _x = function e() {
  if (typeof document === "undefined" || (a == null && (a = typeof navigator !== "undefined" && /CriOS\//.test(navigator.userAgent)), !a)) {
    return;
  }
  if (!i) {
    (function () {
      if (i) {
        return;
      }
      i = true;
      let t = window.visualViewport;
      if (t) {
        t.addEventListener("scroll", e);
        t.addEventListener("resize", e);
        window.addEventListener("scroll", e, {
          passive: true
        });
      }
    })();
  }
  let s = window.visualViewport;
  let l = 0;
  let u = 0;
  if (s && Math.abs(s.scale - 1) <= 0.01) {
    let e = window.innerHeight - s.height;
    if (e > 1) {
      u = Math.round(((l = Math.round(Math.max(0, Math.min(e, s.offsetTop)) * 3) / 3) - e) * 3) / 3;
    }
  }
  if (l === 0 && u === 0 && n === 0 && o === 0) {
    return;
  }
  n = l;
  o = u;
  let c = l === 0 ? "" : `0 ${l}px`;
  let f = u === 0 ? "" : `0 ${u}px`;
  let d = document.querySelectorAll(r);
  for (let e = 0; e < d.length; e += 1) {
    let r = d[e].getAttribute(t) === "bottom" ? f : c;
    if (d[e].style.translate !== r) {
      d[e].style.translate = r;
    }
  }
};
const _x2 = function () {
  return n;
};

export function m17667$(name) {
  switch (name) {
    case "x":
      return _x;
    case "L":
      return _x2;
  }
  return undefined;
}

export const m17667 = __ns(m17667$);
