// @ts-nocheck -- mechanical port of stripe.press module 16909 (no-WebGL check),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m91788 from "react";

export const m16909 = {};

var t = m91788;
let r = null;
let n = "press.nowebgl";
function o() {
  if (r != null) {
    return r;
  }
  let e = function (e) {
    let t = e.get("nowebgl");
    if (t != null) {
      let e = t.trim().toLowerCase();
      if (e === "auto") {
        return null;
      } else {
        return e !== "false" && e !== "0" && e !== "off" && e !== "no";
      }
    }
    return !e.has("webgl") && undefined;
  }(new URLSearchParams(window.location.search));
  try {
    if (e === null) {
      sessionStorage.removeItem(n);
    } else if (e !== undefined) {
      sessionStorage.setItem(n, e ? "1" : "0");
    } else {
      let t = sessionStorage.getItem(n);
      e = t === "1" || t !== "0" && null;
    }
  } catch {}
  return r = e ?? !function () {
    if (typeof document === "undefined") {
      return true;
    }
    if (typeof WebAssembly != "object" || typeof WebAssembly.instantiate != "function") {
      return false;
    }
    try {
      let e = document.createElement("canvas");
      let t = e.getContext("webgl2") || e.getContext("webgl") || e.getContext("experimental-webgl");
      if (!t) {
        return false;
      }
      t.getExtension("WEBGL_lose_context")?.loseContext();
      return true;
    } catch {
      return false;
    }
  }();
}
let i = () => () => {};
let a = () => false;
const _x = o;
const _x2 = function () {
  return (0, t.useSyncExternalStore)(i, o, a);
};
Object.defineProperties(m16909, {
  t: {
    enumerable: true,
    get: () => _x
  },
  e: {
    enumerable: true,
    get: () => _x2
  }
});
