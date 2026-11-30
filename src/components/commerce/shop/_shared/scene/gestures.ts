// @ts-nocheck -- mechanical port of stripe.press module 11743 (gesture router), unminified with webcrack; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m50016 from "./hub";
import * as m67168 from "./catalogue";
import * as m44535 from "./velocity-tracker";
import * as m15124 from "./gesture-idle";
import * as m45312 from "./artifacts-tuning";

var a = m50016;
var ti = m67168;
var e6 = m44535;
var tl = m15124.M;
var ta = m45312;

let to = ["look-inside", "zine", "cart"];
let ts = ["shelf"];
let tu = ["artifacts"];
let tc = new Map();
let td = {
  current: {
    lookInside: false,
    zine: false,
    cart: false,
    artifactDetail: false,
    bookDetail: false,
    transitioning: false
  }
};
let tp = "below-sections";
let th = {
  current: null
};
let tf = {
  websites: "websites",
  artifacts: "artifacts",
  films: "films",
  podcasts: "podcasts"
};
function tm() {
  let e = td.current;
  if (e.lookInside) {
    return "look-inside";
  }
  if (e.zine) {
    return "zine";
  }
  if (e.cart) {
    return "cart";
  }
  if (e.artifactDetail) {
    return "artifact-detail";
  }
  if (e.transitioning || a.bookOpenTransitionLiveRef.current.active) {
    return null;
  }
  if (e.bookDetail) {
    return "book-detail";
  }
  let t = th.current;
  if (t === tp) {
    return null;
  }
  if (t === null || t === "books") {
    let e = a.scrollProgressDirectLiveRef.current;
    if ((0, ti.X)(e) || (0, ti.E)(e) && a.spineSelectionLiveRef.current.settled && (0, a.spineRowTakesSwipe)()) {
      return "shelf";
    } else {
      return "featured";
    }
  }
  if (t !== "artifacts" || ta.jZ.current) {
    return tf[t] ?? null;
  } else {
    return null;
  }
}
function tg(e) {
  if (e.metaKey || e.ctrlKey || e.altKey) {
    return null;
  }
  switch (e.key) {
    case "ArrowLeft":
      return {
        axis: "horizontal",
        direction: -1,
        source: "arrow"
      };
    case "ArrowRight":
      return {
        axis: "horizontal",
        direction: 1,
        source: "arrow"
      };
    case "ArrowUp":
      return {
        axis: "vertical",
        direction: -1,
        source: "arrow"
      };
    case "ArrowDown":
      return {
        axis: "vertical",
        direction: 1,
        source: "arrow"
      };
    case "h":
      return {
        axis: "horizontal",
        direction: -1,
        source: "vim"
      };
    case "l":
      return {
        axis: "horizontal",
        direction: 1,
        source: "vim"
      };
    case "k":
    case "K":
      return {
        axis: "vertical",
        direction: -1,
        source: "vim"
      };
    case "j":
    case "J":
      return {
        axis: "vertical",
        direction: 1,
        source: "vim"
      };
    default:
      return null;
  }
}
function tx(e) {
  if (td.current.transitioning || a.bookOpenTransitionLiveRef.current.active) {
    return {
      kind: "suspended"
    };
  }
  let t = tm();
  if (t !== null && to.includes(t)) {
    if (e.source === "arrow") {
      return {
        kind: "reserved"
      };
    } else {
      return null;
    }
  }
  let r = t !== null ? tc.get(t) : undefined;
  let n = e.axis === "horizontal" ? r?.horizontal : r?.vertical;
  if (n) {
    return {
      kind: "step",
      axis: e.axis,
      step: n
    };
  } else if (e.axis === "vertical" && e.source === "vim") {
    return {
      kind: "scroll-line"
    };
  } else {
    return null;
  }
}

const __x0 = tp;
export { __x0 as E };
const __x1 = function (e) {
  let t = tg(e);
  return !!t && tx(t) !== null;
};
export { __x1 as D };
const __x2 = td;
export { __x2 as _ };
const __x3 = tm;
export { __x3 as n };
const __x4 = function (e) {
  return tm() === e && tc.has(e);
};
export { __x4 as u };
const __x5 = function () {
  let e;
  let t = document.documentElement;
  let r = [t.style.overscrollBehaviorX, document.body.style.overscrollBehaviorX];
  t.style.overscrollBehaviorX = "none";
  document.body.style.overscrollBehaviorX = "none";
  let n = () => {
    let e = tm();
    if (e === null || to.includes(e)) {
      return null;
    }
    let t = tc.get(e);
    if (t && t.acceptsGesture !== false) {
      return t.horizontal ?? t.vertical ?? null;
    } else {
      return null;
    }
  };
  let a = () => {
    let e = tm();
    if (e === null || to.includes(e)) {
      return null;
    } else {
      return tc.get(e)?.drag ?? null;
    }
  };
  let i = () => {
    let e = tm();
    return e !== null && tc.get(e)?.oneStepPerGesture === true;
  };
  let l = 0;
  let o = "";
  let s = false;
  let u = e => {
    let t;
    let r;
    let n = tg(e);
    if (!n || n.source === "vim" && e.defaultPrevented || (t = e.target, (r = t?.tagName) === "INPUT" || r === "TEXTAREA" || r === "SELECT" || t?.isContentEditable)) {
      return;
    }
    let a = tx(n);
    if (a !== null && a.kind !== "reserved") {
      if (a.kind === "suspended") {
        e.preventDefault();
        return;
      }
      if (a.kind === "scroll-line") {
        e.preventDefault();
        window.scrollBy(0, n.direction * 40);
        return;
      }
      if (a.axis === "horizontal") {
        e.preventDefault();
        a.step(n.direction, {
          repeat: e.repeat
        });
        return;
      }
      if (!e.repeat) {
        l = performance.now();
        o = e.key;
        s = false;
        e.preventDefault();
        return;
      }
      if (performance.now() - l > 500) {
        s = true;
        return;
      }
      e.preventDefault();
    }
  };
  let c = e => {
    let t = tg(e);
    if (!t || t.axis !== "vertical" || e.key !== o || (o = "", s)) {
      return;
    }
    let r = tx(t);
    if (r?.kind === "step" && r.axis === "vertical" && r.step(t.direction) === false) {
      window.scrollBy(0, t.direction * 40);
    }
  };
  let d = 0;
  let p = tl();
  let h = null;
  let f = 0;
  let m = 0;
  let g = [];
  let x = 0;
  let v = 0;
  let y = 0;
  let b = 0;
  let w = 0;
  let M = 0;
  let S = () => {
    window.clearTimeout(f);
    let e = () => {
      if (p.idle() && performance.now() - P >= 150) {
        R();
      } else {
        f = window.setTimeout(e, 50);
      }
    };
    f = window.setTimeout(e, 50);
  };
  let R = (e = false, t = false) => {
    window.clearTimeout(f);
    f = 0;
    let r = h;
    h = null;
    r?.end(e ? v : 0, e || t ? {
      momentumCut: e,
      restart: t
    } : undefined);
  };
  let k = (t, r, n) => {
    h = t;
    e = r;
    m = -1;
    g = [];
    x = n.timeStamp;
    v = 0;
    y = 0;
    b = n.timeStamp;
    w = 0;
    M = 0;
    t.begin({
      maxSteps: r,
      curve: true
    });
  };
  let E = t => {
    var r;
    var n;
    let a = -(r = t.deltaX, (n = t.deltaMode) === 1 ? r * 16 : n === 2 ? r * window.innerWidth : r);
    let i = t.timeStamp;
    for (g.push({
      t: i,
      dx: a
    }); g.length > 1 && g[0].t < i - 120;) {
      g.shift();
    }
    let l = Math.max(60, Math.min(120, i - x + 16)) / 1000;
    let o = 0;
    for (let e of g) {
      o += e.dx;
    }
    let s = 0;
    for (let e of g) {
      s += Math.abs(e.dx);
    }
    let u = m;
    let c = s / l;
    let d = c > w * 1.25 + 30;
    if (d && y >= 250 && w < y * 0.6) {
      let r = h;
      R(false, true);
      k(r, e, t);
      return E(t);
    }
    m = c;
    v = o / l;
    M = u >= 0 && m < u ? M + 1 : 0;
    if (m >= y || d) {
      y = m;
      b = t.timeStamp;
      w = m;
    } else {
      w = Math.min(w, m);
    }
    return h.move(a) === true;
  };
  let C = e => {
    p.spend(e);
    d = 0;
  };
  let P = 0;
  let L = e => {
    P = performance.now();
    let t = p.next(e);
    let r = e.deltaX > 0 ? 1 : -1;
    if (t) {
      d = 0;
    }
    if (h) {
      e.preventDefault();
      if (E(e) && i()) {
        R();
        C(r);
        return;
      }
      if (e.timeStamp - b >= 300 && m < y * 0.6 && M >= 4) {
        R(true);
        C(r);
        return;
      }
      S();
      return;
    }
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) {
      return;
    }
    let l = a();
    let o = l ? null : n();
    if ((l || o) && (e.preventDefault(), !p.spent())) {
      if (l) {
        k(l, i() ? 1 : undefined, e);
        if (E(e) && i()) {
          R();
          C(r);
          return;
        }
        S();
        return;
      }
      if (Math.abs(d += e.deltaX) >= 80) {
        let e = d > 0 ? 1 : -1;
        o(e);
        d = 0;
        if (i()) {
          C(e);
        }
      }
    }
  };
  let I = 0;
  let _ = 0;
  let F = false;
  let j = -1;
  let T = null;
  let A = (0, e6.f)();
  let O = e => {
    if (e.pointerType === "touch" || e.button !== 0) {
      return;
    }
    let t = tm();
    if (t !== null && !!ts.includes(t) && !e.target?.closest("button, a, input, select, textarea")) {
      I = e.clientX;
      _ = 0;
      F = true;
      j = e.pointerId;
      if (T = a()) {
        R();
        T.begin();
        A.reset(e.clientX, e.timeStamp);
      }
      e.target?.setPointerCapture?.(e.pointerId);
    }
  };
  let D = e => {
    if (!F || e.pointerId !== j) {
      return;
    }
    let t = e.clientX - I;
    I = e.clientX;
    if (T) {
      T.move(t);
      A.add(e.clientX, e.timeStamp);
      return;
    }
    if (Math.abs(_ += t) >= 60) {
      n()?.(_ > 0 ? -1 : 1);
      _ = 0;
    }
  };
  let B = e => {
    if (!F || e.pointerId !== j) {
      return;
    }
    F = false;
    _ = 0;
    let t = T;
    T = null;
    t?.end(e.type === "pointercancel" ? 0 : A.release(e.timeStamp));
  };
  let z = null;
  let N = 0;
  let H = 0;
  let X = 0;
  let W = 0;
  let U = "undecided";
  let Y = null;
  let V = e => {
    if (e.touches.length !== 1) {
      z = null;
      return;
    }
    let t = tm();
    if (t === null || !tu.includes(t)) {
      z = null;
      return;
    }
    let r = e.touches[0];
    z = r.identifier;
    Y = t;
    N = r.clientX;
    H = r.clientY;
    X = r.clientX;
    W = 0;
    U = "undecided";
  };
  let $ = e => {
    if (z === null) {
      return;
    }
    let t = null;
    for (let r = 0; r < e.touches.length; r += 1) {
      if (e.touches[r].identifier === z) {
        t = e.touches[r];
      }
    }
    if (t) {
      if (U === "undecided") {
        let e = Math.abs(t.clientX - N);
        let r = Math.abs(t.clientY - H);
        if (Math.max(e, r) < 10) {
          return;
        }
        U = e > r ? "x" : "y";
        X = t.clientX;
      }
      if (U === "x" && (W += t.clientX - X, X = t.clientX, !(Math.abs(W) < 64))) {
        if (tm() !== Y) {
          z = null;
          return;
        }
        n()?.(W > 0 ? -1 : 1);
        W = 0;
      }
    }
  };
  let G = () => {
    z = null;
    U = "undecided";
    W = 0;
  };
  window.addEventListener("keydown", u);
  window.addEventListener("keyup", c);
  window.addEventListener("wheel", L, {
    passive: false
  });
  window.addEventListener("pointerdown", O, {
    capture: true
  });
  window.addEventListener("pointermove", D);
  window.addEventListener("pointerup", B);
  window.addEventListener("pointercancel", B);
  window.addEventListener("touchstart", V, {
    passive: true
  });
  window.addEventListener("touchmove", $, {
    passive: true
  });
  window.addEventListener("touchend", G, {
    passive: true
  });
  window.addEventListener("touchcancel", G, {
    passive: true
  });
  return () => {
    window.removeEventListener("keydown", u);
    window.removeEventListener("keyup", c);
    window.removeEventListener("wheel", L);
    window.removeEventListener("pointerdown", O, {
      capture: true
    });
    window.removeEventListener("pointermove", D);
    window.removeEventListener("pointerup", B);
    window.removeEventListener("pointercancel", B);
    window.removeEventListener("touchstart", V);
    window.removeEventListener("touchmove", $);
    window.removeEventListener("touchend", G);
    window.removeEventListener("touchcancel", G);
    t.style.overscrollBehaviorX = r[0];
    document.body.style.overscrollBehaviorX = r[1];
    R();
    p.dispose();
    if (F) {
      T?.end(0);
    }
  };
};
export { __x5 as e };
const __x6 = function (e, t) {
  tc.set(e, t);
  return () => {
    if (tc.get(e) === t) {
      tc.delete(e);
    }
  };
};
export { __x6 as v };
const __x7 = th;
export { __x7 as m };
