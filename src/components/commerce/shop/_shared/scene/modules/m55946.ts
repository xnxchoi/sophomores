// @ts-nocheck -- mechanical port of stripe.press module 55946 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
let t = null;
let i = false;
function n() {
  if (!t) {
    let e = window.innerWidth;
    t = {
      mobile: e < 700,
      portrait: window.innerHeight >= e
    };
    if (!i) {
      i = true;
      window.addEventListener("resize", () => {
        t = null;
      }, {
        passive: true
      });
      window.addEventListener("orientationchange", () => {
        t = null;
      }, {
        passive: true
      });
    }
  }
  return t;
}
let a = null;
function o() {
  return n().mobile || function () {
    if (a == null) {
      let e = navigator.userAgent;
      a = /iPhone|iPad|iPod|Android/i.test(e) || /Macintosh/.test(e) && navigator.maxTouchPoints > 1;
    }
    return a;
  }();
}
function r() {
  return n().mobile && n().portrait;
}
let s = [["/images/backgrounds/", "/images/backgrounds-sm/"], ["/images/covers/", "/images/covers-sm/"], ["/images/home/films/", "/images/home-sm/films/"], ["/images/home/artifacts/", "/images/home-sm/artifacts/"], ["/images/artifacts/", "/images/artifacts-sm/"]];
let l = [["/images/backgrounds/", "/images/backgrounds-sq/"], ["/images/artifacts/", "/images/artifacts-sq/"]];
function d(e) {
  if (!e || !o()) {
    return e ?? "";
  }
  if (e.includes("/images/pages/")) {
    return e.replace("/images/pages/", "/images/pages-sm/").replace(/\.png($|\?)/i, ".jpg$1");
  }
  for (let [t, i] of s) {
    if (e.includes(t)) {
      return e.replace(t, i);
    }
  }
  return e;
}
const _x = r;
const _x2 = o;
const _x3 = d;
const _x4 = function (e) {
  if (!e || !r()) {
    return d(e);
  }
  for (let [t, i] of l) {
    if (e.includes(t)) {
      return e.replace(t, i);
    }
  }
  return d(e);
};

export function m55946$(name) {
  switch (name) {
    case "W":
      return _x;
    case "k":
      return _x2;
    case "A":
      return _x3;
    case "t":
      return _x4;
  }
  return undefined;
}

export const m55946 = __ns(m55946$);
