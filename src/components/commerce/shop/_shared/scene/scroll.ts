// @ts-nocheck -- mechanical port of stripe.press module 73900 (scroll helpers), unminified with webcrack; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m94787 from "./responsive-sizing";

var t = m94787;
let r = null;
let n = null;
let i = null;
let o = null;
let a = null;
let s = new Set();
let l = false;
function c() {
  if (!o) {
    (o = document.createElement("div")).style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none;z-index:-1;";
    document.body.appendChild(o);
  }
  let e = o.offsetHeight;
  if (e > 0) {
    return e;
  } else {
    return window.innerHeight;
  }
}
function h() {
  if (!a) {
    (a = document.createElement("div")).style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none;z-index:-1;";
    document.body.appendChild(a);
  }
  let e = a.offsetHeight;
  if (e > 0) {
    return e;
  } else {
    return window.innerHeight;
  }
}
function d() {
  return typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 || typeof window.matchMedia == "function" && window.matchMedia("(hover: none)").matches;
}
function u() {
  let e = r;
  let t = n;
  n = window.innerWidth;
  r = c();
  i = h();
  return r !== e || n !== t;
}
function m() {
  let e = window.innerWidth !== n;
  if ((!d() || e) && u()) {
    s.forEach(e => e());
  }
}
function f() {
  window.setTimeout(() => {
    if (u()) {
      s.forEach(e => e());
    }
  }, 300);
}
function p() {
  if (r == null) {
    r = document.body ? c() : window.innerHeight;
  }
  return r;
}

const __x0 = 16;
export { __x0 as z };
const __x1 = 162;
export { __x1 as k };
const __x2 = 0.5;
export { __x2 as K };
const __x3 = 33;
export { __x3 as _ };
const __x4 = 140;
export { __x4 as Q };
const __x5 = 8;
export { __x5 as F };
const __x6 = 380;
export { __x6 as b };
const __x7 = 180;
export { __x7 as I };
const __x8 = 150;
export { __x8 as M };
const __x9 = 50;
export { __x9 as c };
const __x10 = function (e) {
  if (e < 900) {
    return 140;
  } else {
    return Math.max(162, Math.ceil((0, t.O)(e)));
  }
};
export { __x10 as p };
const __x11 = function (e, t = 162) {
  return Math.max(0, e - t - 16);
};
export { __x11 as $ };
const __x12 = function (e) {
  let t = [];
  let r = 0;
  for (let n = 0; n < e.length; n += 1) {
    t.push(r);
    r += e[n];
  }
  return t;
};
export { __x12 as e };
const __x13 = function () {
  return 900;
};
export { __x13 as i };
const __x14 = function () {
  return 1200;
};
export { __x14 as R };
const __x15 = function () {
  let e = p();
  if (i == null && document.body) {
    i = h();
  }
  return Math.min(e, i ?? e);
};
export { __x15 as B };
const __x16 = p;
export { __x16 as C };
const __x17 = function () {
  if (n == null) {
    n = window.innerWidth;
  }
  return n;
};
export { __x17 as X };
const __x18 = d;
export { __x18 as w };
const __x19 = function (e, t, r, n, i, o) {
  let a = t[e] ?? 0;
  let s = r[e] ?? 0;
  return a + (o ?? Math.max(0.01, Math.min(0.99, n)) * s) + i;
};
export { __x19 as A };
const __x20 = function (e, t) {
  if (e <= 0 || t.length === 0) {
    return 0;
  }
  if (e >= t.reduce((e, t) => e + t, 0)) {
    return Math.max(0, t.length - 1) + 0.999;
  }
  let r = 0;
  for (let n = 0; n < t.length; n += 1) {
    let i = t[n];
    let o = r + i;
    if (e < o || n === t.length - 1) {
      return n + Math.min(1, Math.max(0, (e - r) / i));
    }
    r = o;
  }
  return Math.max(0, t.length - 1);
};
export { __x20 as m };
const __x21 = function (e) {
  s.add(e);
  if (!l) {
    l = true;
    if (u()) {
      s.forEach(e => e());
    }
    window.addEventListener("resize", m);
    window.addEventListener("orientationchange", f);
  }
  return () => {
    s.delete(e);
  };
};
export { __x21 as d };
