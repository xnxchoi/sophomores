// @ts-nocheck -- mechanical port of stripe.press module 62178 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { m1364 } from "./m1364";

export const m62178 = {};

var t = m1364;
let r = null;
function n(e) {
  let t = e.resolve();
  if (Number.isFinite(t)) {
    return Math.max(0, Math.min(Math.max(0, document.documentElement.scrollHeight - window.innerHeight), t));
  } else {
    return null;
  }
}
let i = ["wheel", "touchstart", "pointerdown", "keydown"];
let o = e => {
  if (e.type !== "keydown" || ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Spacebar"].includes(e.key)) {
    l("input");
  }
};
function a(e) {
  for (let t of i) {
    if (e) {
      window.addEventListener(t, o, {
        passive: true,
        capture: true
      });
    } else {
      window.removeEventListener(t, o, {
        capture: true
      });
    }
  }
}
function s() {
  let e = r;
  if (!e) {
    return;
  }
  e.attempts += 1;
  let i = n(e);
  if (i == null) {
    l("timeout");
  } else {
    if (Math.abs(window.scrollY - i) >= 1) {
      window.scrollTo(0, i);
      (0, t.u)();
      e.agree = 0;
    } else {
      e.agree += 1;
    }
    if (e.agree >= 2) {
      l("settled");
    } else if (e.attempts >= 60) {
      l("timeout");
    } else {
      e.raf = requestAnimationFrame(s);
    }
  }
}
function l(e) {
  let t = r;
  if (t) {
    r = null;
    cancelAnimationFrame(t.raf);
    a(false);
    t.onRelease?.(e);
  }
}
const _x = function () {
  if (r) {
    let e = n(r);
    if (e != null) {
      return e;
    }
  }
  return (0, t.j)();
};
const _x2 = function () {
  if (r) {
    let e = n(r);
    if (e != null) {
      return e;
    }
  }
  return window.scrollY;
};
const _x3 = function (e, t, n) {
  if (r) {
    l("superseded");
  }
  r = {
    label: e,
    resolve: t,
    onRelease: n,
    agree: 0,
    attempts: 0,
    raf: 0
  };
  a(true);
  r.raf = requestAnimationFrame(s);
};
const _x4 = l;
const _x5 = function () {
  return r?.label ?? null;
};
const _x6 = function () {
  if (!r) {
    return 0;
  }
  let e = n(r);
  if (e == null) {
    return 0;
  } else {
    return window.scrollY - e;
  }
};
Object.defineProperties(m62178, {
  j: {
    enumerable: true,
    get: () => _x
  },
  r: {
    enumerable: true,
    get: () => _x2
  },
  U: {
    enumerable: true,
    get: () => _x3
  },
  L: {
    enumerable: true,
    get: () => _x4
  },
  n: {
    enumerable: true,
    get: () => _x5
  },
  R: {
    enumerable: true,
    get: () => _x6
  }
});
