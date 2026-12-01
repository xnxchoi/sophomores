// @ts-nocheck -- mechanical port of stripe.press module 1364 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m97564 from "../stand-ins/debug-scroll";

export const m1364 = {};

var t = m97564;
let r = 0;
let n = 0;
let i = 0;
let o = false;
let a = new Set();
let s = new Set();
function l() {
  let e = document.scrollingElement ?? document.documentElement;
  r = window.scrollY;
  let t = n;
  let o = i;
  n = e.scrollHeight;
  i = window.visualViewport?.height ?? window.innerHeight;
  if (n !== t || i !== o) {
    for (let e of a) {
      e();
    }
  }
}
let c = 0;
let h = 0 / 0;
function d() {
  if (o || typeof document === "undefined") {
    return;
  }
  o = true;
  l();
  window.addEventListener("scroll", l, {
    capture: true,
    passive: true
  });
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(l).observe(document.documentElement);
  }
  window.addEventListener("resize", l);
  window.visualViewport?.addEventListener("resize", l);
  let e = window.scrollTo.bind(window);
  let r = window.scrollBy.bind(window);
  window.scrollTo = (...r) => {
    e(...r);
    l();
    if (t.D) {
      u("to", r);
    }
  };
  window.scrollBy = (...e) => {
    r(...e);
    l();
    if (t.D) {
      u("by", e);
    }
  };
}
function u(e, r) {
  let n = r[0];
  let i = typeof n == "object" && n ? n.top : typeof n == "number" ? r[1] : undefined;
  let o = typeof n == "object" && n ? n.behavior ?? "auto" : "auto";
  let a = (Error().stack ?? "").split("\n").slice(2, 4).map(e => e.trim().replace(/^at /, "").slice(-60)).join(" < ");
  (0, t.T)("scroll.call", `${e} ${i == null ? "?" : Math.round(i)} ${o} now=${Math.round(window.scrollY)} ${a}`);
}
const _x = function (e) {
  if (!o) {
    d();
  }
  s.add(e);
  return () => {
    s.delete(e);
  };
};
const _x2 = function (e) {
  if (!o) {
    d();
  }
  a.add(e);
  return () => {
    a.delete(e);
  };
};
const _x3 = function () {
  if (!o) {
    d();
  }
  let e = window.scrollY;
  h = e;
  if (e !== r) {
    r = e;
    c += 1;
    for (let t of s) {
      t();
    }
  }
};
const _x4 = function () {
  if (o) {
    l();
  } else {
    d();
  }
};
const _x5 = function () {
  if (!o) {
    d();
  }
  return n;
};
const _x6 = function () {
  return h;
};
const _x7 = function () {
  return c;
};
const _x8 = function () {
  if (!o) {
    d();
  }
  return i;
};
const _x9 = function () {
  if (!o) {
    d();
  }
  return r;
};
Object.defineProperties(m1364, {
  V: {
    enumerable: true,
    get: () => _x
  },
  D: {
    enumerable: true,
    get: () => _x2
  },
  i: {
    enumerable: true,
    get: () => _x3
  },
  u: {
    enumerable: true,
    get: () => _x4
  },
  a: {
    enumerable: true,
    get: () => _x5
  },
  R: {
    enumerable: true,
    get: () => _x6
  },
  g: {
    enumerable: true,
    get: () => _x7
  },
  F: {
    enumerable: true,
    get: () => _x8
  },
  j: {
    enumerable: true,
    get: () => _x9
  }
});
