// @ts-nocheck -- mechanical port of stripe.press modules 10174, 82587, 49254, 39710, 71998, 4098, 69905, 43137, 74147, 8779, 66487, 64093, 5288, 45483, 51449, 75747, 70218, 7603, 41524, 89978 (the book),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import * as m60814 from "../stand-ins/styled";
import * as m91398 from "react/jsx-runtime";
import * as m91788 from "react";
import * as m50016 from "../hub";
import { m50883 } from "./m50883";
import { m76765 } from "./m50883";
import * as m63913 from "../sound-bridge";
import { m63862 } from "./m63862";
import { m84725 } from "./m91519";
import * as m82936 from "../lib/r3f-use-frame";
import * as m92381 from "../lib/r3f-use-three";
import * as m32369 from "../lib/three-core";
import * as m78424 from "../lib/three-renderer";
import * as m30943 from "react-dom";
import { m76489 } from "./m76489";
import { m48585 } from "./m48585";
import * as m99891 from "../lib/ktx2";
import { m77368 } from "./m76471";
import { m64284 } from "./m64284";
import { m99205 } from "./m64284";
import { m94086 } from "./m94086";
import * as m97564 from "../stand-ins/debug-scroll";
import { m32770 } from "./m32770";
import { m1895 } from "./m32770";
import * as m60522 from "../lib/r3f";
import { m58010 } from "./m91519";
import * as m86011 from "../stand-ins/stats";

export const m10174 = {};
export const m82587 = {};
export const m49254 = {};
export const m39710 = {};
export const m71998 = {};
export const m4098 = {};
export const m69905 = {};
export const m43137 = {};
export const m74147 = {};
export const m8779 = {};
export const m66487 = {};
export const m64093 = {};
export const m5288 = {};
export const m45483 = {};
export const m51449 = {};
export const m75747 = {};
export const m70218 = {};
export const m7603 = {};
export const m41524 = {};
export const m89978 = {};

Object.defineProperties(m51449, {
  f: {
    enumerable: true,
    get: () => rb
  }
});
Object.defineProperties(m45483, {
  x: {
    enumerable: true,
    get: () => t0
  },
  u: {
    enumerable: true,
    get: () => t$
  }
});
var t = m60814;
let r = t.U.div.withConfig({
  displayName: "BookStack.styles__CanvasContainer",
  componentId: "sc-1c18628a-0"
})`
  position: fixed;
  /* Mobile-cart-only vertical offset: --cart-canvas-y-shift (px, set imperatively per scroll frame in
   * pages/index.tsx) shifts the whole canvas UP via top. 0px everywhere else. */
  top: calc(-1 * var(--cart-canvas-y-shift, 0px));
  left: 0;
  width: 100vw;
  height: 100vh;
  height: 100lvh;
  @media (min-width: 900px) {
    /* Keep the full-size camera, but contain the settled cart at its 60/40 split.
       BookStack disables this crop throughout entry/exit; mobile retains its full-width scene. */
    clip-path: ${e => e.$receiptCard ? "inset(76px calc(100vw - 16px - (100vw - 32px) * 0.6) 24px 16px round 8px)" : "inset(0 calc(40vw * var(--cart-scene-clip-blend, 0)) 0 0)"};
  }
  background: transparent;
  z-index: ${e => e.$productionViewer ? 20200 : e.$footerInView ? 20100 : e.$isDetailOpen ? 10300 : e.$stackAboveCartBackdrop ? 10050 : 10300};
  pointer-events: none;
  opacity: ${e => e.$hologramActive ? 0.9 : 1};
  transition: opacity 400ms ease-in-out;

  * {
    pointer-events: none !important;
  }

  /* 4-up light instrument (components/instruments/fourUp): lift the canvas over the whole page, uncropped. */
  html[data-four-up] & {
    z-index: 2147483000;
    top: 0;
    clip-path: none;
    opacity: 1;
  }
`;
const _x = r;
Object.defineProperties(m10174, {
  f: {
    enumerable: true,
    get: () => _x
  }
});
var n = m91398;
var a = m91788;
var i = m50016;
var l = m50883;
var o = m76765;
var s = m63913;
let u = t.U.div.withConfig({
  displayName: "BookHitRectsOverlay__Layer",
  componentId: "sc-33174238-0"
})`
  position: fixed;
  inset: 0;
  z-index: 10300;
  pointer-events: none;

  /* Closed "grabbing" hand from mousedown through the whole drag. */
  &[data-dragging='true'] > .book-hit-rect {
    cursor: grabbing !important;
  }
`;
let c = t.U.div.withConfig({
  displayName: "BookHitRectsOverlay__SpineBackdrop",
  componentId: "sc-33174238-1"
})`
  position: fixed;
  pointer-events: auto;
  touch-action: pan-y;
  display: none;
`;
let d = t.U.div.withConfig({
  displayName: "BookHitRectsOverlay__HitRect",
  componentId: "sc-33174238-2"
})`
  position: fixed;
  top: 0;
  left: 0;
  display: none;
  background: transparent;
  outline: none;
  /* Touch: normally keep vertical panning (page scroll / book navigation) while horizontal gestures spin the closed
     book. But while look-inside is OPEN, capture ALL touch gestures (none) so a horizontal page-turn/pan drag is never
     stolen by the browser for scroll — otherwise it fires pointercancel mid-drag and the page freezes. */
  touch-action: ${e => e.$captureTouch ? "none" : "pan-y"};

  .book-hit-label {
    display: none;
  }

  /* Debug mode (toggled by the parent layer) — outline + label so alignment is visible. */
  ${u}[data-debug='true'] & {
    background: rgba(255, 64, 64, 0.12);
    outline: 1px solid rgba(255, 64, 64, 0.9);
    outline-offset: -1px;
  }
  ${u}[data-debug='true'] & .book-hit-label {
    display: block;
    position: absolute;
    top: 2px;
    left: 4px;
    font: 600 11px/1.2 ui-monospace, monospace;
    color: #fff;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.9);
    pointer-events: none;
  }
`;
let p = t.U.div.withConfig({
  displayName: "BookHitRectsOverlay__PanelSplitLine",
  componentId: "sc-33174238-3"
})`
  position: fixed;
  top: 0;
  bottom: 0;
  left: 60vw;
  width: 0;
  border-left: 1px dashed rgba(64, 160, 255, 0.9);
  pointer-events: none;
`;
let h = t.U.div.withConfig({
  displayName: "BookHitRectsOverlay__CanvasOutline",
  componentId: "sc-33174238-4"
})`
  position: fixed;
  top: 0;
  left: 0;
  display: none;
  border: 1px dashed rgba(120, 255, 160, 0.8);
  pointer-events: none;
  will-change: transform, width, height;
`;
const _x2 = ({
  bookCount: e,
  debug: t,
  lookInsidePageInteractionOpen: r,
  lookInsidePeekOpen: f = false,
  isDragging: m,
  startBookRotate: g,
  lookInsideOnPointerDown: x,
  onLookInsideCoverClick: v,
  onDetailHover: y,
  onBookOpen: b,
  onDetailBookClick: w,
  onCartHover: M,
  onCartClick: S,
  onBrowseHover: R,
  onBrowseBookGrab: k,
  onBookPointerDown: E,
  setBookHovered: C,
  detailRectElRef: P,
  canvasContainerRef: L,
  cartOpen: I = false,
  isScrolling: _ = false
}) => {
  let F = (0, a.useRef)(false);
  let j = (0, a.useRef)(false);
  if (_ && !j.current) {
    F.current = true;
  }
  j.current = _;
  let T = (0, a.useRef)([]);
  let A = (0, a.useRef)(null);
  let O = (0, a.useRef)(null);
  let D = (0, a.useRef)(null);
  let B = (0, a.useRef)(null);
  let z = (0, a.useRef)(0);
  let N = (0, a.useRef)(I);
  (0, a.useEffect)(() => {
    N.current = I;
  }, [I]);
  let H = (0, a.useRef)(m);
  (0, a.useEffect)(() => {
    H.current = m;
  }, [m]);
  let X = (0, a.useRef)(t);
  (0, a.useEffect)(() => {
    X.current = t;
  }, [t]);
  (0, a.useEffect)(() => {
    let t = 0;
    let r = Array.from({
      length: e
    }, () => ({
      display: "",
      transform: "",
      width: "",
      height: "",
      zIndex: "",
      pointerEvents: "",
      cursor: "",
      kind: "",
      selected: "",
      ready: "",
      label: ""
    }));
    let n = null;
    let a = {
      display: "",
      top: "",
      height: ""
    };
    let s = e => {
      let t = i.spineTouchGestureLiveRef.current;
      if (!t.tracking || !e.cancelable) {
        return;
      }
      if (t.horizontal) {
        e.preventDefault();
        return;
      }
      let r = e.touches[0];
      if (r && Math.abs(r.clientX - t.startX) > Math.abs(r.clientY - t.startY)) {
        e.preventDefault();
      }
    };
    let u = null;
    let c = e => {
      let t = e ? D.current : null;
      if (t !== u) {
        u?.removeEventListener("touchmove", s);
        t?.addEventListener("touchmove", s, {
          passive: false
        });
        u = t;
      }
    };
    let d = () => {
      let s = N.current;
      let u = H.current;
      let p = l.i.current;
      let h = null;
      if (!n?.isConnected) {
        n = L.current?.querySelector("canvas") ?? null;
      }
      let f = n ? (0, o.Z)(n) : undefined;
      let m = f ? f.left + f.width / 2 : window.innerWidth / 2;
      for (let t = 0; t < e; t += 1) {
        let e = T.current[t];
        if (!e) {
          continue;
        }
        let n = r[t];
        let a = p.get(t);
        if (!a) {
          if (n.display !== "none") {
            n.display = "none";
            e.style.display = "none";
          }
          continue;
        }
        if (n.display !== "block") {
          n.display = "block";
          e.style.display = "block";
        }
        if (a.kind !== "detail" || !u) {
          let t = `translate(${a.leftPx}px, ${a.topPx}px)`;
          if (t !== n.transform) {
            e.style.transform = n.transform = t;
          }
          let r = `${Math.max(0, a.widthPx)}px`;
          if (r !== n.width) {
            e.style.width = n.width = r;
          }
          let i = `${Math.max(0, a.heightPx)}px`;
          if (i !== n.height) {
            e.style.height = n.height = i;
          }
        }
        let o = String(100000 - Math.round(Math.abs(a.leftPx + a.widthPx / 2 - m)));
        if (o !== n.zIndex) {
          e.style.zIndex = n.zIndex = o;
        }
        let c = !a.interactive || l.R.current || s || a.kind === "cart" ? "none" : "auto";
        if (c !== n.pointerEvents) {
          e.style.pointerEvents = n.pointerEvents = c;
        }
        let d = s || a.kind === "cart" ? "auto" : "grab";
        if (d !== n.cursor) {
          e.style.cursor = n.cursor = d;
        }
        if (a.kind !== n.kind) {
          n.kind = a.kind;
          e.dataset.kind = a.kind;
          e.dataset.bookIndex = String(t);
        }
        let f = t === i.spineSelectionLiveRef.current.to;
        let g = i.spineYawBySlotLiveRef.current[t] ?? 0;
        let x = f ? "true" : "false";
        if (x !== n.selected) {
          e.dataset.selected = n.selected = x;
        }
        let v = f && g >= 0.85 ? "true" : "false";
        if (v !== n.ready) {
          e.dataset.coverflowReady = n.ready = v;
        }
        if (X.current) {
          let r = `${a.kind}:${t}`;
          let i = e.firstElementChild;
          if (i && r !== n.label) {
            i.textContent = n.label = r;
          }
        }
        if (a.kind === "detail") {
          h = e;
        }
      }
      P.current = h;
      let g = A.current;
      let x = n;
      if (g && x) {
        let e = x.getBoundingClientRect();
        g.style.display = "block";
        g.style.transform = `translate(${e.left}px, ${e.top}px)`;
        g.style.width = `${e.width}px`;
        g.style.height = `${e.height}px`;
      }
      let v = O.current;
      if (v) {
        let t = Infinity;
        let r = -Infinity;
        let n = (0, i.spineRowTakesSwipe)() ? i.spineSelectionLiveRef.current.to : -1;
        for (let a = 0; a < e; a += 1) {
          let e = p.get(a);
          if (e && (e.spineRow || a === n && e.kind === "browse")) {
            t = Math.min(t, e.topPx);
            r = Math.max(r, e.topPx + e.heightPx);
          }
        }
        let l = Math.max(80, t);
        let o = i.spineRowTouchBandLiveRef.current;
        if (l < r) {
          o.top = l;
          o.bottom = r;
          c(true);
          if (a.display !== "block") {
            a.display = "block";
            v.style.display = "block";
            v.style.left = "0px";
            v.style.width = "100vw";
          }
          let e = `${l}px`;
          if (e !== a.top) {
            v.style.top = a.top = e;
          }
          let t = `${r - l}px`;
          if (t !== a.height) {
            v.style.height = a.height = t;
          }
        } else {
          o.top = 0;
          o.bottom = -1;
          if (!i.spineTouchGestureLiveRef.current.tracking) {
            c(false);
          }
          if (a.display !== "none") {
            a.display = "none";
            v.style.display = "none";
          }
        }
      }
      t = requestAnimationFrame(d);
    };
    t = requestAnimationFrame(d);
    return () => {
      cancelAnimationFrame(t);
      c(false);
      P.current = null;
    };
  }, [e, P, L]);
  let W = (0, a.useRef)(null);
  (0, a.useEffect)(() => {
    let e = e => {
      if (!e.pointerType || e.pointerType === "mouse") {
        W.current = {
          x: e.clientX,
          y: e.clientY
        };
      }
    };
    let t = e => {
      if (!e.relatedTarget) {
        W.current = null;
      }
    };
    window.addEventListener("pointermove", e, {
      passive: true
    });
    document.addEventListener("pointerout", t, {
      passive: true
    });
    return () => {
      window.removeEventListener("pointermove", e);
      document.removeEventListener("pointerout", t);
    };
  }, []);
  let U = (0, a.useRef)(() => () => {});
  (0, a.useEffect)(() => {
    let e = 0;
    let t = l.R.current;
    let r = 0;
    let n = () => {
      let a = l.R.current;
      if (t && !a) {
        r = 4;
      }
      t = a;
      if (r > 0) {
        r -= 1;
        let e = W.current;
        if (e && !m && !I) {
          let t = document.elementFromPoint(e.x, e.y);
          let n = t?.closest(".book-hit-rect");
          let a = n?.dataset.bookIndex;
          if (a != null) {
            r = 0;
            F.current = false;
            U.current(Number(a))();
          }
        }
      }
      e = requestAnimationFrame(n);
    };
    e = requestAnimationFrame(n);
    return () => cancelAnimationFrame(e);
  }, [m, I]);
  (0, a.useEffect)(() => {
    let e = () => {
      if (V.current) {
        document.body.style.userSelect = "";
        V.current = false;
      }
      Y.current = null;
    };
    let t = e => {
      let t = Y.current;
      if (!t) {
        return;
      }
      let r = B.current;
      if (r) {
        if (Math.hypot(e.clientX - r.x, e.clientY - r.y) > (f ? 1 : i.POINTER_OPEN_DETAIL_MAX_PX)) {
          g(t);
          Y.current = null;
        }
      }
    };
    window.addEventListener("pointerup", e);
    window.addEventListener("pointercancel", e);
    window.addEventListener("pointermove", t);
    return () => {
      window.removeEventListener("pointerup", e);
      window.removeEventListener("pointercancel", e);
      window.removeEventListener("pointermove", t);
      document.body.style.userSelect = "";
    };
  }, [g]);
  let Y = (0, a.useRef)(null);
  let V = (0, a.useRef)(false);
  let $ = e => {
    if (e.pointerType !== "touch") {
      document.body.style.userSelect = "none";
      V.current = true;
    }
  };
  let G = (0, a.useRef)(0);
  let K = (0, a.useRef)(false);
  let Z = e => () => {
    if (F.current) {
      return;
    }
    let t = l.i.current.get(e)?.kind;
    if (t === "cart") {
      cancelAnimationFrame(z.current);
      M?.(e);
    } else if (t === "browse") {
      C(true);
      R?.(e);
    } else if (t === "detail") {
      y?.(e);
    }
  };
  (0, a.useEffect)(() => {
    U.current = Z;
  });
  let q = (0, a.useRef)(null);
  let Q = (0, a.useCallback)(e => {
    e.preventDefault();
    let t = e.currentTarget;
    t.style.pointerEvents = "none";
    let r = L.current;
    let n = r?.querySelector("canvas");
    if (n) {
      n.style.pointerEvents = "auto";
      let r = () => {
        n.style.pointerEvents = "";
        t.style.pointerEvents = "";
        window.removeEventListener("pointermove", r);
        window.removeEventListener("pointerdown", r);
      };
      window.addEventListener("pointermove", r, {
        once: true
      });
      window.addEventListener("pointerdown", r, {
        once: true
      });
      n.dispatchEvent(new MouseEvent("contextmenu", {
        bubbles: true,
        cancelable: true,
        clientX: e.clientX,
        clientY: e.clientY
      }));
    } else {
      t.style.pointerEvents = "";
    }
  }, [L]);
  return (0, n.jsxs)(u, {
    ref: D,
    "data-debug": t ? "true" : "false",
    "data-dragging": m ? "true" : "false",
    "aria-hidden": true,
    children: [(0, n.jsx)(c, {
      ref: O,
      onPointerDown: e => {
        e.preventDefault();
        e.stopPropagation();
      }
    }), Array.from({
      length: e
    }).map((t, a) => (0, n.jsx)(d, {
      className: "book-hit-rect",
      $captureTouch: !!r,
      ref: e => {
        T.current[a] = e;
      },
      onPointerDown: e => {
        let t = l.i.current.get(a)?.kind;
        B.current = {
          x: e.clientX,
          y: e.clientY
        };
        G.current = performance.now();
        if (t === "detail") {
          $(e);
          E?.();
          if (r) {
            if (e.pointerType === "touch") {
              return;
            }
            K.current = x(e);
          } else {
            Y.current = e;
          }
        } else if (t === "browse") {
          $(e);
          E?.();
          let t = k?.(a) === true;
          if (!l.i.current.get(a)?.spineRow || t) {
            g(e);
          }
          C(true);
        }
      },
      onPointerUp: t => {
        let n = B.current;
        B.current = null;
        if (!n || performance.now() - G.current > 500 || Math.hypot(t.clientX - n.x, t.clientY - n.y) > i.POINTER_OPEN_DETAIL_MAX_PX) {
          return;
        }
        let o = l.i.current.get(a);
        let s = o?.kind;
        if (s === "browse") {
          if (o?.spineRow && a !== i.spineSelectionLiveRef.current.to) {
            if ((0, i.selectSpineBook)(a, e)) {
              (0, i.glideSpineRowToSelection)();
            }
          } else {
            b?.(a);
          }
        } else if (s !== "detail" || r) {
          if (s !== "detail" || t.pointerType === "touch" || K.current) {
            if (s === "cart") {
              S?.(a);
            }
          } else {
            v?.(t.clientX);
          }
        } else {
          w?.();
        }
      },
      onPointerEnter: Z(a),
      onPointerLeave: () => {
        if (l.i.current.get(a)?.kind === "cart") {
          z.current = requestAnimationFrame(() => M?.(null));
        } else {
          C(false);
          R?.(null);
          y?.(null);
        }
        q.current = null;
      },
      onPointerMove: e => {
        if (F.current) {
          F.current = false;
          Z(a)();
        }
        let t = l.i.current.get(a)?.kind;
        if (t !== "browse" && t !== "detail" || t === "detail" && r) {
          return;
        }
        let n = performance.now();
        let i = q.current;
        q.current = {
          x: e.clientX,
          y: e.clientY,
          t: n
        };
        if (!i) {
          return;
        }
        let o = Math.max(1, n - i.t);
        let u = Math.hypot(e.clientX - i.x, e.clientY - i.y);
        (0, s.G)(Math.min(1, u / o / 2), "cover");
      },
      onContextMenu: Q,
      children: (0, n.jsx)("span", {
        className: "book-hit-label"
      })
    }, a)), t && (0, n.jsx)(p, {}), t && (0, n.jsx)(h, {
      ref: A
    })]
  });
};
Object.defineProperties(m82587, {
  f: {
    enumerable: true,
    get: () => _x2
  }
});
var f = m63862;
let m = t.U.div.withConfig({
  displayName: "HomeStackLightsHud__PanelBody",
  componentId: "sc-ce4b6377-0"
})`
  width: 276px;
  max-height: min(560px, 88vh);
  overflow-y: auto;
  padding: 4px 10px 10px;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.85);
`;
let g = t.U.div.withConfig({
  displayName: "HomeStackLightsHud__SectionLabel",
  componentId: "sc-ce4b6377-1"
})`
  margin-top: 8px;
  margin-bottom: 2px;
  font-size: 9px;
  color: rgba(255, 255, 255, 0.42);
  letter-spacing: 0.06em;
`;
let x = t.U.div.withConfig({
  displayName: "HomeStackLightsHud__HintText",
  componentId: "sc-ce4b6377-2"
})`
  margin-top: 2px;
  margin-bottom: 4px;
  font-size: 9px;
  font-weight: 500;
  line-height: 1.35;
  text-transform: none;
  letter-spacing: 0;
  color: rgba(255, 255, 255, 0.48);
`;
let v = t.U.div.withConfig({
  displayName: "HomeStackLightsHud__Row",
  componentId: "sc-ce4b6377-3"
})`
  display: grid;
  grid-template-columns: 72px 1fr 72px;
  gap: 6px;
  align-items: center;
  margin-top: 4px;
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
  color: rgba(255, 255, 255, 0.78);
`;
let y = t.U.input.withConfig({
  displayName: "HomeStackLightsHud__Slider",
  componentId: "sc-ce4b6377-4"
})`
  width: 100%;
  height: 10px;
  appearance: none;
  -webkit-appearance: none;
  background: transparent;

  &::-webkit-slider-runnable-track {
    height: 3px;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.18);
  }
  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 10px;
    height: 10px;
    margin-top: -3.5px;
    border-radius: 50%;
    border: 1px solid rgba(0, 0, 0, 0.35);
    background: #f2f2f2;
  }
  &::-moz-range-track {
    height: 3px;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.18);
  }
  &::-moz-range-thumb {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1px solid rgba(0, 0, 0, 0.35);
    background: #f2f2f2;
  }
`;
let b = t.U.div.withConfig({
  displayName: "HomeStackLightsHud__ShadowCatcherBlock",
  componentId: "sc-ce4b6377-5"
})`
  margin-top: 4px;
  padding: 6px 0 2px 8px;
  border-left: 2px solid rgba(220, 72, 72, 0.75);
  background: linear-gradient(
    90deg,
    rgba(120, 24, 24, 0.22) 0%,
    rgba(120, 24, 24, 0) 100%
  );
`;
(0, t.U)(g).withConfig({
  displayName: "HomeStackLightsHud__ShadowCatcherSectionLabel",
  componentId: "sc-ce4b6377-6"
})`
  margin-top: 0;
  color: rgba(255, 130, 130, 0.95);
`;
(0, t.U)(x).withConfig({
  displayName: "HomeStackLightsHud__ShadowCatcherHintText",
  componentId: "sc-ce4b6377-7"
})`
  color: rgba(255, 170, 165, 0.52);

  a {
    color: rgba(255, 200, 190, 0.92);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
`;
let w = (0, t.U)(v).withConfig({
  displayName: "HomeStackLightsHud__ShadowCatcherRow",
  componentId: "sc-ce4b6377-8"
})`
  color: rgba(255, 210, 210, 0.88);
`;
let M = (0, t.U)(y).withConfig({
  displayName: "HomeStackLightsHud__ShadowCatcherSlider",
  componentId: "sc-ce4b6377-9"
})`
  &::-webkit-slider-runnable-track {
    background: rgba(200, 56, 56, 0.42);
  }
  &::-webkit-slider-thumb {
    background: #ff6b6b;
    border-color: rgba(60, 0, 0, 0.55);
  }
  &::-moz-range-track {
    background: rgba(200, 56, 56, 0.42);
  }
  &::-moz-range-thumb {
    background: #ff6b6b;
    border-color: rgba(60, 0, 0, 0.55);
  }
`;
let S = t.U.input.withConfig({
  displayName: "HomeStackLightsHud__ColorSwatch",
  componentId: "sc-ce4b6377-10"
})`
  width: 100%;
  height: 22px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 3px;
  cursor: pointer;
  background: transparent;
`;
let R = t.U.button.withConfig({
  displayName: "HomeStackLightsHud__ResetBtn",
  componentId: "sc-ce4b6377-11"
})`
  margin-top: 8px;
  width: 100%;
  padding: 5px 8px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.75);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 4px;
  cursor: pointer;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
  }
`;
function k(e) {
  return `#${(e >>> 0 & 16777215).toString(16).padStart(6, "0")}`;
}
function E(e) {
  let t = e.trim();
  if (!t.startsWith("#")) {
    return 16777215;
  }
  let r = parseInt(t.slice(1), 16);
  if (Number.isFinite(r)) {
    return r;
  } else {
    return 16777215;
  }
}
const _x3 = ({
  inline: e
}) => {
  let [t, r] = (0, a.useState)(false);
  let [l, o] = (0, a.useState)(false);
  let [s, u] = (0, a.useState)(false);
  let [c, d] = (0, a.useState)(() => ({
    ...i.homeStackLightsTuningLiveRef.current
  }));
  let [p, h] = (0, a.useState)(() => ({
    ...i.homeStackShadowReceiverTuningLiveRef.current
  }));
  let [C, P] = (0, a.useState)(() => ({
    ...i.mouseSpotShadowTuningLiveRef.current
  }));
  let [L, I] = (0, a.useState)(() => ({
    ...i.pageShadowQualityTuningLiveRef.current
  }));
  let [_, F] = (0, a.useState)(() => i.lookInsidePhysicsShaderTuningLiveRef.current.shadowGrain);
  let [j, T] = (0, a.useState)({
    planeDeltaZ: 0,
    distT: 0,
    valid: false
  });
  (0, a.useEffect)(() => {
    let e = window.setInterval(() => {
      let e = i.homeStackActiveBookShadowPlaneDistanceLiveRef.current;
      T({
        planeDeltaZ: e.planeDeltaZ,
        distT: e.distTApplied,
        valid: e.valid
      });
      let n = i.homeStackLookInsideActiveLiveRef.current;
      if (n !== t) {
        r(n);
      }
      let a = i.homeStackDarkThemeActiveLiveRef.current;
      if (a !== l) {
        o(a);
      }
      let c = i.spineViewProgressLiveRef.current > 0.5;
      if (c !== s) {
        u(c);
      }
    }, 120);
    return () => window.clearInterval(e);
  }, [t, l, s]);
  let A = (0, a.useCallback)(() => s ? i.homeStackLightsSpineTuningLiveRef : l ? i.homeStackLightsDarkTuningLiveRef : t ? i.homeStackLightsLookInsideTuningLiveRef : i.homeStackLightsTuningLiveRef, [s, l, t]);
  (0, a.useLayoutEffect)(() => {
    d({
      ...A().current
    });
    h({
      ...i.homeStackShadowReceiverTuningLiveRef.current
    });
  }, [A]);
  let O = (0, a.useCallback)(e => {
    h(t => {
      let r = {
        ...t,
        ...e
      };
      if (r.shadowBookPlaneFarWorld <= r.shadowBookPlaneNearWorld) {
        r = {
          ...r,
          shadowBookPlaneFarWorld: r.shadowBookPlaneNearWorld + 0.5
        };
      }
      i.homeStackShadowReceiverTuningLiveRef.current = r;
      (0, i.notifyHomeStackLightsTuning)();
      return r;
    });
  }, []);
  let D = (0, a.useCallback)(e => {
    P(t => {
      let r = {
        ...t,
        ...e
      };
      i.mouseSpotShadowTuningLiveRef.current = r;
      (0, i.notifyHomeStackLightsTuning)();
      return r;
    });
  }, []);
  let B = (0, a.useCallback)(e => {
    I(t => {
      let r = {
        ...t,
        ...e
      };
      i.pageShadowQualityTuningLiveRef.current = r;
      (0, i.notifyHomeStackLightsTuning)();
      return r;
    });
  }, []);
  let z = (0, a.useCallback)(e => {
    d(t => {
      let r = {
        ...t,
        ...e
      };
      A().current = r;
      if (e.shadowRadius !== undefined) {
        let t = e.shadowRadius;
        for (let e of [i.homeStackSunLightLiveRef.current, i.homeStackKeyLightLiveRef.current]) {
          if (e?.shadow) {
            e.shadow.radius = t;
          }
        }
      }
      (0, i.notifyHomeStackLightsTuning)();
      return r;
    });
  }, [A]);
  return (0, n.jsx)(f.f, {
    title: s ? "Spine-view lights" : l ? "Dark-mode lights" : t ? "Look-inside lights" : "Shelf lights (canvas)",
    placement: "bottom-right",
    panelWidthPx: 276,
    initialHeightEstimatePx: 1080,
    dragOptions: {
      initialOffsetTopPx: -i.BOOK_STACK_DEV_HUD_CLEAR_BOTTOM_ZONE_PX
    },
    inline: e,
    children: (0, n.jsxs)(m, {
      children: [(0, n.jsx)(g, {
        children: "Ambient"
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Color"
        }), (0, n.jsx)(S, {
          type: "color",
          "aria-label": "Ambient color",
          value: k(c.ambientColor),
          onChange: e => z({
            ambientColor: E(e.target.value)
          })
        }), (0, n.jsx)("span", {})]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Int"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 6,
          step: "any",
          value: c.ambientIntensity,
          onChange: e => z({
            ambientIntensity: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.ambientIntensity.toFixed(2)
        })]
      }), (0, n.jsx)(g, {
        children: "Key (fill)"
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Color"
        }), (0, n.jsx)(S, {
          type: "color",
          "aria-label": "Key light color",
          value: k(c.keyColor),
          onChange: e => z({
            keyColor: E(e.target.value)
          })
        }), (0, n.jsx)("span", {})]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Int"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 6,
          step: "any",
          value: c.keyIntensity,
          onChange: e => z({
            keyIntensity: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.keyIntensity.toFixed(2)
        })]
      }), (0, n.jsx)(g, {
        children: "Key position (world)"
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "X"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: c.keyPositionX,
          onChange: e => z({
            keyPositionX: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.keyPositionX.toFixed(1)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Y"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: c.keyPositionY,
          onChange: e => z({
            keyPositionY: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.keyPositionY.toFixed(1)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Z"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: c.keyPositionZ,
          onChange: e => z({
            keyPositionZ: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.keyPositionZ.toFixed(1)
        })]
      }), (0, n.jsx)(g, {
        children: "Sun (shadow)"
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Color"
        }), (0, n.jsx)(S, {
          type: "color",
          "aria-label": "Sun light color",
          value: k(c.sunColor),
          onChange: e => z({
            sunColor: E(e.target.value)
          })
        }), (0, n.jsx)("span", {})]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Int"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 6,
          step: "any",
          value: c.sunIntensity,
          onChange: e => z({
            sunIntensity: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.sunIntensity.toFixed(2)
        })]
      }), (0, n.jsx)(g, {
        children: "Sun position (world)"
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "X"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: c.sunPositionX,
          onChange: e => z({
            sunPositionX: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.sunPositionX.toFixed(1)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Y"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: c.sunPositionY,
          onChange: e => z({
            sunPositionY: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.sunPositionY.toFixed(1)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Z"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: c.sunPositionZ,
          onChange: e => z({
            sunPositionZ: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.sunPositionZ.toFixed(1)
        })]
      }), (0, n.jsx)(g, {
        children: "Shadow frustum (key + sun)"
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "½ frust"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 8,
          max: 96,
          step: "any",
          value: c.shadowFrustumHalf,
          onChange: e => z({
            shadowFrustumHalf: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.shadowFrustumHalf.toFixed(1)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Near"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0.001,
          max: 40,
          step: "any",
          value: c.shadowCameraNear,
          onChange: e => z({
            shadowCameraNear: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.shadowCameraNear.toFixed(3)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Far"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 5,
          max: 280,
          step: "any",
          value: c.shadowCameraFar,
          onChange: e => z({
            shadowCameraFar: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.shadowCameraFar.toFixed(1)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Bias"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -0.006,
          max: 0.006,
          step: "any",
          value: c.shadowBias,
          onChange: e => z({
            shadowBias: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.shadowBias.toFixed(5)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "N bias"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 0.08,
          step: "any",
          value: c.shadowNormalBias,
          onChange: e => z({
            shadowNormalBias: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.shadowNormalBias.toFixed(4)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Radius"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 48,
          step: "any",
          value: c.shadowRadius,
          onChange: e => z({
            shadowRadius: parseFloat(e.target.value)
          }),
          onInput: e => z({
            shadowRadius: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.shadowRadius.toFixed(2)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Map px"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 512,
          max: 4096,
          step: 512,
          value: c.shadowMapSize,
          onChange: e => z({
            shadowMapSize: parseInt(e.target.value, 10)
          })
        }), (0, n.jsx)("span", {
          children: c.shadowMapSize
        })]
      }), (0, n.jsx)(g, {
        children: "Page shadow (received)"
      }), (0, n.jsx)(x, {
        children: "Softens + colors the shadow the book PAGES + stacks receive. Passes = extra super-sample taps averaged; Blur = PCF radius ×; Grain = COLORED film grain in the shadow. The shadow ramps dark → mid → light: MID + DARK are derived from the active book's theme color (mid = its hue @ 33% sat / 50% brightness; dark = hue+30% @ 15% / 30%). Only Light (the lit end, keep ~white) is manual."
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Passes"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 1,
          max: 8,
          step: 1,
          value: L.passes,
          onChange: e => B({
            passes: parseInt(e.target.value, 10)
          })
        }), (0, n.jsx)("span", {
          children: L.passes
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Blur"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 4,
          step: "any",
          value: L.blurMul,
          onChange: e => B({
            blurMul: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: L.blurMul.toFixed(2)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Grain"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 0.5,
          step: "any",
          value: _,
          onChange: e => {
            let t = parseFloat(e.target.value);
            F(t);
            i.lookInsidePhysicsShaderTuningLiveRef.current.shadowGrain = t;
          }
        }), (0, n.jsx)("span", {
          children: _.toFixed(3)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Light"
        }), (0, n.jsx)(S, {
          type: "color",
          "aria-label": "Shadow gradient light (lit-end) color",
          value: k(L.colorLight),
          onChange: e => B({
            colorLight: E(e.target.value)
          })
        }), (0, n.jsx)("span", {})]
      }), (0, n.jsx)(g, {
        children: "Mouse spot (shadow)"
      }), (0, n.jsx)(x, {
        children: "The pointer-following spotlight's shadow — independent of the key/sun above. Penumbra is the real edge-softness control here (PCF radius has no effect under the canvas's plain-PCF shadow map)."
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Penumbra"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 1,
          step: "any",
          value: C.penumbra,
          onChange: e => D({
            penumbra: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: C.penumbra.toFixed(2)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Bias"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -0.01,
          max: 0.006,
          step: "any",
          value: C.bias,
          onChange: e => D({
            bias: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: C.bias.toFixed(5)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "N bias"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 0.08,
          step: "any",
          value: C.normalBias,
          onChange: e => D({
            normalBias: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: C.normalBias.toFixed(4)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Radius"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 48,
          step: "any",
          value: C.radius,
          onChange: e => D({
            radius: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: C.radius.toFixed(2)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Near"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0.5,
          max: 40,
          step: "any",
          value: C.cameraNear,
          onChange: e => D({
            cameraNear: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: C.cameraNear.toFixed(2)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Far"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 20,
          max: 400,
          step: "any",
          value: C.cameraFar,
          onChange: e => D({
            cameraFar: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: C.cameraFar.toFixed(0)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Map px"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 512,
          max: 4096,
          step: 512,
          value: C.mapSize,
          onChange: e => D({
            mapSize: parseInt(e.target.value, 10)
          })
        }), (0, n.jsx)("span", {
          children: C.mapSize
        })]
      }), (0, n.jsxs)(b, {
        children: [(0, n.jsxs)(w, {
          children: [(0, n.jsx)("span", {
            children: "Blur (PCF)"
          }), (0, n.jsx)(M, {
            type: "range",
            min: 0,
            max: 72,
            step: "any",
            value: p.shadowReceiverBlurTexels,
            onChange: e => O({
              shadowReceiverBlurTexels: parseFloat(e.target.value)
            }),
            onInput: e => O({
              shadowReceiverBlurTexels: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: p.shadowReceiverBlurTexels.toFixed(2)
          })]
        }), (0, n.jsxs)(w, {
          children: [(0, n.jsx)("span", {
            children: "Grain (UV)"
          }), (0, n.jsx)(M, {
            type: "range",
            min: 0,
            max: 40,
            step: "any",
            value: p.shadowReceiverNoiseTexels,
            onChange: e => O({
              shadowReceiverNoiseTexels: parseFloat(e.target.value)
            }),
            onInput: e => O({
              shadowReceiverNoiseTexels: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: p.shadowReceiverNoiseTexels.toFixed(2)
          })]
        })]
      }), (0, n.jsx)(g, {
        children: "Shadow catcher vs book (Δz)"
      }), (0, n.jsx)(x, {
        children: "Blur/opacity ramp needs the Z proxy to move. Thin books spinning on Y often barely change it—check live values. Softer ink on the catcher: raise Blur (PCF) or the directional Radius in the section above."
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Live"
        }), (0, n.jsxs)("span", {
          style: {
            gridColumn: "2 / span 2",
            fontFamily: "ui-monospace, monospace",
            fontSize: 10,
            fontWeight: 500,
            textTransform: "none",
            letterSpacing: 0
          },
          children: ["Δz ", j.valid ? j.planeDeltaZ.toFixed(2) : "—", " · t", " ", j.distT.toFixed(2)]
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Δz mode"
        }), (0, n.jsxs)("div", {
          style: {
            gridColumn: "2 / span 2",
            display: "flex",
            flexDirection: "column",
            gap: 4,
            fontSize: 10,
            fontWeight: 500,
            textTransform: "none",
            letterSpacing: 0
          },
          children: [(0, n.jsxs)("label", {
            style: {
              display: "flex",
              alignItems: "center",
              gap: 6,
              cursor: "pointer"
            },
            children: [(0, n.jsx)("input", {
              type: "radio",
              name: "shadowBookPlaneMetric",
              checked: p.shadowBookPlaneDistanceMetric === "far_extent",
              onChange: () => O({
                shadowBookPlaneDistanceMetric: "far_extent"
              })
            }), "Far extent"]
          }), (0, n.jsxs)("label", {
            style: {
              display: "flex",
              alignItems: "center",
              gap: 6,
              cursor: "pointer"
            },
            children: [(0, n.jsx)("input", {
              type: "radio",
              name: "shadowBookPlaneMetric",
              checked: p.shadowBookPlaneDistanceMetric === "near_gap",
              onChange: () => O({
                shadowBookPlaneDistanceMetric: "near_gap"
              })
            }), "Near gap"]
          })]
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Manual t"
        }), (0, n.jsxs)("label", {
          style: {
            gridColumn: "2 / span 2",
            display: "flex",
            alignItems: "center",
            gap: 8,
            cursor: "pointer",
            fontWeight: 500,
            textTransform: "none",
            letterSpacing: 0
          },
          children: [(0, n.jsx)("input", {
            type: "checkbox",
            checked: p.shadowBookDistUseManualT,
            onChange: e => O({
              shadowBookDistUseManualT: e.target.checked
            })
          }), (0, n.jsx)("span", {
            children: "Ignore geometry"
          })]
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "T value"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 1,
          step: 0.01,
          value: p.shadowBookDistManualT,
          onChange: e => O({
            shadowBookDistManualT: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: p.shadowBookDistManualT.toFixed(2)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Ramp near"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 48,
          step: "any",
          value: p.shadowBookPlaneNearWorld,
          onChange: e => O({
            shadowBookPlaneNearWorld: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: p.shadowBookPlaneNearWorld.toFixed(1)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Ramp far"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 1,
          max: 120,
          step: "any",
          value: p.shadowBookPlaneFarWorld,
          onChange: e => O({
            shadowBookPlaneFarWorld: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: p.shadowBookPlaneFarWorld.toFixed(1)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Blur near ×"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0.05,
          max: 3,
          step: "any",
          value: p.shadowBookDistBlurNearMul,
          onChange: e => O({
            shadowBookDistBlurNearMul: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: p.shadowBookDistBlurNearMul.toFixed(2)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Blur +far"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 16,
          step: "any",
          value: p.shadowBookDistBlurScale,
          onChange: e => O({
            shadowBookDistBlurScale: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: p.shadowBookDistBlurScale.toFixed(2)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Alpha fade"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 1,
          step: "any",
          value: p.shadowBookDistOpacityFade,
          onChange: e => O({
            shadowBookDistOpacityFade: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: p.shadowBookDistOpacityFade.toFixed(2)
        })]
      }), (0, n.jsx)(g, {
        children: "Spot"
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Color"
        }), (0, n.jsx)(S, {
          type: "color",
          "aria-label": "Spot color",
          value: k(c.spotColor),
          onChange: e => z({
            spotColor: E(e.target.value)
          })
        }), (0, n.jsx)("span", {})]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Int"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 20,
          step: "any",
          value: c.spotIntensity,
          onChange: e => z({
            spotIntensity: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.spotIntensity.toFixed(2)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Angle"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0.08,
          max: 1.2,
          step: "any",
          value: c.spotAngle,
          onChange: e => z({
            spotAngle: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.spotAngle.toFixed(2)
        })]
      }), (0, n.jsx)(g, {
        children: "Spot position (world)"
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "X"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: c.spotPositionX,
          onChange: e => z({
            spotPositionX: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.spotPositionX.toFixed(1)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Y"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: c.spotPositionY,
          onChange: e => z({
            spotPositionY: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.spotPositionY.toFixed(1)
        })]
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Z"
        }), (0, n.jsx)(y, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: c.spotPositionZ,
          onChange: e => z({
            spotPositionZ: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: c.spotPositionZ.toFixed(1)
        })]
      }), (0, n.jsx)(g, {
        children: "Page Stack"
      }), (0, n.jsxs)(v, {
        children: [(0, n.jsx)("span", {
          children: "Darken"
        }), (0, n.jsx)(y, {
          type: "range",
          min: 0,
          max: 1,
          step: "any",
          value: i.pageStackShaderTuningLiveRef.current.pageDarken,
          onChange: e => {
            i.pageStackShaderTuningLiveRef.current.pageDarken = parseFloat(e.target.value);
            z({});
          }
        }), (0, n.jsx)("span", {
          children: i.pageStackShaderTuningLiveRef.current.pageDarken.toFixed(2)
        })]
      }), (0, n.jsx)(R, {
        type: "button",
        onPointerDown: e => e.stopPropagation(),
        onClick: () => {
          let e = s ? {
            ...i.HOME_STACK_LIGHTS_SPINE_TUNING
          } : t ? {
            ...i.HOME_STACK_LIGHTS_LOOK_INSIDE_TUNING
          } : {
            ...i.HOME_STACK_LIGHTS_TUNING_DEFAULT
          };
          A().current = e;
          for (let t of [i.homeStackSunLightLiveRef.current, i.homeStackKeyLightLiveRef.current]) {
            if (t?.shadow) {
              t.shadow.radius = e.shadowRadius;
            }
          }
          d(e);
          let r = {
            ...i.HOME_STACK_SHADOW_RECEIVER_TUNING_DEFAULT
          };
          i.homeStackShadowReceiverTuningLiveRef.current = r;
          h(r);
          let n = {
            ...i.MOUSE_SPOT_SHADOW_TUNING_DEFAULT
          };
          i.mouseSpotShadowTuningLiveRef.current = n;
          P(n);
          let a = {
            ...i.PAGE_SHADOW_QUALITY_TUNING_DEFAULT
          };
          i.pageShadowQualityTuningLiveRef.current = a;
          I(a);
          (0, i.notifyHomeStackLightsTuning)();
        },
        children: "Reset defaults"
      })]
    })
  });
};
Object.defineProperties(m49254, {
  f: {
    enumerable: true,
    get: () => _x3
  }
});
let C = t.U.div.withConfig({
  displayName: "HatLightsHud__PanelBody",
  componentId: "sc-8c72ab31-0"
})`
  width: 260px;
  max-height: min(560px, 88vh);
  overflow-y: auto;
  padding: 4px 10px 10px;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.85);
`;
let P = t.U.div.withConfig({
  displayName: "HatLightsHud__SectionLabel",
  componentId: "sc-8c72ab31-1"
})`
  margin-top: 8px;
  margin-bottom: 2px;
  font-size: 9px;
  color: rgba(255, 255, 255, 0.42);
  letter-spacing: 0.06em;
`;
let L = t.U.div.withConfig({
  displayName: "HatLightsHud__Row",
  componentId: "sc-8c72ab31-2"
})`
  display: grid;
  grid-template-columns: 64px 1fr 44px;
  gap: 6px;
  align-items: center;
  margin-top: 4px;
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
  color: rgba(255, 255, 255, 0.78);
`;
let I = t.U.input.withConfig({
  displayName: "HatLightsHud__Slider",
  componentId: "sc-8c72ab31-3"
})`
  width: 100%;
  height: 10px;
  appearance: none;
  -webkit-appearance: none;
  background: transparent;

  &::-webkit-slider-runnable-track {
    height: 3px;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.18);
  }
  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 10px;
    height: 10px;
    margin-top: -3.5px;
    border-radius: 50%;
    border: 1px solid rgba(0, 0, 0, 0.35);
    background: #f2f2f2;
  }
  &::-moz-range-track {
    height: 3px;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.18);
  }
  &::-moz-range-thumb {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1px solid rgba(0, 0, 0, 0.35);
    background: #f2f2f2;
  }
`;
let _ = t.U.input.withConfig({
  displayName: "HatLightsHud__ColorSwatch",
  componentId: "sc-8c72ab31-4"
})`
  width: 100%;
  height: 22px;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 3px;
  cursor: pointer;
  background: transparent;
`;
let F = t.U.button.withConfig({
  displayName: "HatLightsHud__ResetBtn",
  componentId: "sc-8c72ab31-5"
})`
  margin-top: 8px;
  width: 100%;
  padding: 5px 8px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.75);
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 4px;
  cursor: pointer;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
  }
`;
function j(e) {
  return `#${(e >>> 0 & 16777215).toString(16).padStart(6, "0")}`;
}
function T(e) {
  let t = e.trim();
  if (!t.startsWith("#")) {
    return 16777215;
  }
  let r = parseInt(t.slice(1), 16);
  if (Number.isFinite(r)) {
    return r;
  } else {
    return 16777215;
  }
}
const _x4 = ({
  inline: e
}) => {
  let [t, r] = (0, a.useState)(() => ({
    ...i.homeStackHatLightsTuningLiveRef.current
  }));
  let [l, o] = (0, a.useState)(() => ({
    ...i.homeStackHatShadowTuningLiveRef.current
  }));
  let s = (0, a.useCallback)(e => {
    r(t => {
      let r = {
        ...t,
        ...e
      };
      i.homeStackHatLightsTuningLiveRef.current = r;
      return r;
    });
  }, []);
  let u = (0, a.useCallback)(e => {
    o(t => {
      let r = {
        ...t,
        ...e
      };
      i.homeStackHatShadowTuningLiveRef.current = r;
      return r;
    });
  }, []);
  return (0, n.jsx)(f.f, {
    title: "Hat lights",
    placement: "bottom-right",
    panelWidthPx: 260,
    initialHeightEstimatePx: 520,
    dragOptions: {
      initialOffsetTopPx: -i.BOOK_STACK_DEV_HUD_CLEAR_BOTTOM_ZONE_PX
    },
    inline: e,
    children: (0, n.jsxs)(C, {
      children: [(0, n.jsx)(P, {
        children: "Ambient"
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Color"
        }), (0, n.jsx)(_, {
          type: "color",
          "aria-label": "Ambient color",
          value: j(t.ambientColor),
          onChange: e => s({
            ambientColor: T(e.target.value)
          })
        }), (0, n.jsx)("span", {})]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Int"
        }), (0, n.jsx)(I, {
          type: "range",
          min: 0,
          max: 6,
          step: "any",
          value: t.ambientIntensity,
          onChange: e => s({
            ambientIntensity: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: t.ambientIntensity.toFixed(2)
        })]
      }), (0, n.jsx)(P, {
        children: "Key (fill)"
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Color"
        }), (0, n.jsx)(_, {
          type: "color",
          "aria-label": "Key light color",
          value: j(t.keyColor),
          onChange: e => s({
            keyColor: T(e.target.value)
          })
        }), (0, n.jsx)("span", {})]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Int"
        }), (0, n.jsx)(I, {
          type: "range",
          min: 0,
          max: 6,
          step: "any",
          value: t.keyIntensity,
          onChange: e => s({
            keyIntensity: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: t.keyIntensity.toFixed(2)
        })]
      }), (0, n.jsx)(P, {
        children: "Key position (world)"
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "X"
        }), (0, n.jsx)(I, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: t.keyPositionX,
          onChange: e => s({
            keyPositionX: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: t.keyPositionX.toFixed(1)
        })]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Y"
        }), (0, n.jsx)(I, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: t.keyPositionY,
          onChange: e => s({
            keyPositionY: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: t.keyPositionY.toFixed(1)
        })]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Z"
        }), (0, n.jsx)(I, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: t.keyPositionZ,
          onChange: e => s({
            keyPositionZ: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: t.keyPositionZ.toFixed(1)
        })]
      }), (0, n.jsx)(P, {
        children: "Sun"
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Color"
        }), (0, n.jsx)(_, {
          type: "color",
          "aria-label": "Sun light color",
          value: j(t.sunColor),
          onChange: e => s({
            sunColor: T(e.target.value)
          })
        }), (0, n.jsx)("span", {})]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Int"
        }), (0, n.jsx)(I, {
          type: "range",
          min: 0,
          max: 6,
          step: "any",
          value: t.sunIntensity,
          onChange: e => s({
            sunIntensity: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: t.sunIntensity.toFixed(2)
        })]
      }), (0, n.jsx)(P, {
        children: "Sun position (world)"
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "X"
        }), (0, n.jsx)(I, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: t.sunPositionX,
          onChange: e => s({
            sunPositionX: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: t.sunPositionX.toFixed(1)
        })]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Y"
        }), (0, n.jsx)(I, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: t.sunPositionY,
          onChange: e => s({
            sunPositionY: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: t.sunPositionY.toFixed(1)
        })]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Z"
        }), (0, n.jsx)(I, {
          type: "range",
          min: -80,
          max: 80,
          step: "any",
          value: t.sunPositionZ,
          onChange: e => s({
            sunPositionZ: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: t.sunPositionZ.toFixed(1)
        })]
      }), (0, n.jsx)(P, {
        children: "Shadow / ground"
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Color"
        }), (0, n.jsx)(_, {
          type: "color",
          "aria-label": "Shadow color",
          value: j(l.colorHex),
          onChange: e => u({
            colorHex: T(e.target.value)
          })
        }), (0, n.jsx)("span", {})]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Dark"
        }), (0, n.jsx)(I, {
          type: "range",
          min: 0,
          max: 1,
          step: "any",
          value: l.opacity,
          onChange: e => u({
            opacity: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: l.opacity.toFixed(2)
        })]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Blur"
        }), (0, n.jsx)(I, {
          type: "range",
          min: 0,
          max: 48,
          step: "any",
          value: l.blurRadius,
          onChange: e => u({
            blurRadius: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: l.blurRadius.toFixed(1)
        })]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Grain"
        }), (0, n.jsx)(I, {
          type: "range",
          min: 0,
          max: 1,
          step: "any",
          value: l.grain,
          onChange: e => u({
            grain: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: l.grain.toFixed(2)
        })]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Pitch°"
        }), (0, n.jsx)(I, {
          type: "range",
          min: -90,
          max: 30,
          step: "any",
          value: l.pitchDeg,
          onChange: e => u({
            pitchDeg: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: l.pitchDeg.toFixed(0)
        })]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Y off"
        }), (0, n.jsx)(I, {
          type: "range",
          min: -1.5,
          max: 1.5,
          step: "any",
          value: l.yFrac,
          onChange: e => u({
            yFrac: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: l.yFrac.toFixed(2)
        })]
      }), (0, n.jsxs)(L, {
        children: [(0, n.jsx)("span", {
          children: "Z off"
        }), (0, n.jsx)(I, {
          type: "range",
          min: -4,
          max: 1.5,
          step: "any",
          value: l.zFrac,
          onChange: e => u({
            zFrac: parseFloat(e.target.value)
          })
        }), (0, n.jsx)("span", {
          children: l.zFrac.toFixed(2)
        })]
      }), (0, n.jsx)(F, {
        onClick: () => {
          let e = {
            ...i.HAT_LIGHTS_TUNING_DEFAULT
          };
          i.homeStackHatLightsTuningLiveRef.current = e;
          r(e);
          let t = {
            ...i.HAT_SHADOW_TUNING_DEFAULT
          };
          i.homeStackHatShadowTuningLiveRef.current = t;
          o(t);
        },
        children: "Reset to light-mode default"
      })]
    })
  });
};
Object.defineProperties(m39710, {
  f: {
    enumerable: true,
    get: () => _x4
  }
});
let A = t.U.div.withConfig({
  displayName: "SceneFxHud__PanelBody",
  componentId: "sc-595cb73-0"
})`
  width: 260px;
  padding: 4px 10px 10px;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.85);
`;
let O = t.U.div.withConfig({
  displayName: "SceneFxHud__SectionLabel",
  componentId: "sc-595cb73-1"
})`
  margin-top: 8px;
  margin-bottom: 2px;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.5);
`;
let D = t.U.label.withConfig({
  displayName: "SceneFxHud__Row",
  componentId: "sc-595cb73-2"
})`
  display: grid;
  grid-template-columns: 66px 1fr 46px;
  gap: 6px;
  align-items: center;
  margin-top: 3px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.78);
`;
let B = t.U.label.withConfig({
  displayName: "SceneFxHud__CheckRow",
  componentId: "sc-595cb73-3"
})`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.78);
  cursor: pointer;
`;
let z = t.U.input.withConfig({
  displayName: "SceneFxHud__Slider",
  componentId: "sc-595cb73-4"
})`
  width: 100%;
`;
let N = t.U.span.withConfig({
  displayName: "SceneFxHud__Value",
  componentId: "sc-595cb73-5"
})`
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.6);
`;
const _x5 = ({
  inline: e
}) => {
  let [t, r] = (0, a.useState)(() => ({
    ...i.cloudsTuningLiveRef.current
  }));
  let l = (0, a.useCallback)(e => {
    r(t => {
      let r = {
        ...t,
        ...e
      };
      i.cloudsTuningLiveRef.current = r;
      return r;
    });
  }, []);
  let [o, s] = (0, a.useState)(() => ({
    ...i.cameraParallaxTuningLiveRef.current
  }));
  let u = (0, a.useCallback)(e => {
    s(t => {
      let r = {
        ...t,
        ...e
      };
      i.cameraParallaxTuningLiveRef.current = r;
      return r;
    });
  }, []);
  return (0, n.jsx)(f.f, {
    title: "Clouds + camera",
    placement: "bottom-right",
    panelWidthPx: 280,
    initialHeightEstimatePx: 220,
    inline: e,
    children: (0, n.jsxs)(A, {
      children: [(0, n.jsx)(O, {
        children: "Clouds (light drift)"
      }), (0, n.jsxs)(B, {
        children: [(0, n.jsx)("input", {
          type: "checkbox",
          checked: t.enabled,
          onChange: e => l({
            enabled: e.target.checked
          })
        }), (0, n.jsx)("span", {
          children: "Enabled"
        })]
      }), (0, n.jsxs)(D, {
        children: [(0, n.jsx)("span", {
          children: "Intensity"
        }), (0, n.jsx)(z, {
          type: "range",
          min: 0,
          max: 0.8,
          step: "any",
          value: t.intensityAmount,
          onChange: e => l({
            intensityAmount: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(N, {
          children: t.intensityAmount.toFixed(2)
        })]
      }), (0, n.jsxs)(D, {
        children: [(0, n.jsx)("span", {
          children: "Position"
        }), (0, n.jsx)(z, {
          type: "range",
          min: 0,
          max: 8,
          step: "any",
          value: t.positionAmount,
          onChange: e => l({
            positionAmount: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(N, {
          children: t.positionAmount.toFixed(1)
        })]
      }), (0, n.jsxs)(D, {
        children: [(0, n.jsx)("span", {
          children: "Speed"
        }), (0, n.jsx)(z, {
          type: "range",
          min: 0,
          max: 1,
          step: "any",
          value: t.speed,
          onChange: e => l({
            speed: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(N, {
          children: t.speed.toFixed(2)
        })]
      }), (0, n.jsx)(O, {
        children: "Camera orbit"
      }), (0, n.jsxs)(D, {
        children: [(0, n.jsx)("span", {
          children: "Angle"
        }), (0, n.jsx)(z, {
          type: "range",
          min: 0,
          max: 0.4,
          step: "any",
          value: o.amount,
          onChange: e => u({
            amount: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(N, {
          children: o.amount.toFixed(3)
        })]
      }), (0, n.jsxs)(D, {
        children: [(0, n.jsx)("span", {
          children: "Ease"
        }), (0, n.jsx)(z, {
          type: "range",
          min: 0.01,
          max: 0.3,
          step: "any",
          value: o.ease,
          onChange: e => u({
            ease: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(N, {
          children: o.ease.toFixed(2)
        })]
      }), (0, n.jsx)(O, {
        children: "Camera pivot (mouse orbit center)"
      }), (0, n.jsxs)(D, {
        children: [(0, n.jsx)("span", {
          children: "Pivot X"
        }), (0, n.jsx)(z, {
          type: "range",
          min: -20,
          max: 20,
          step: "any",
          value: o.pivotX,
          onChange: e => u({
            pivotX: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(N, {
          children: o.pivotX.toFixed(2)
        })]
      }), (0, n.jsxs)(D, {
        children: [(0, n.jsx)("span", {
          children: "Pivot Y"
        }), (0, n.jsx)(z, {
          type: "range",
          min: -20,
          max: 20,
          step: "any",
          value: o.pivotY,
          onChange: e => u({
            pivotY: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(N, {
          children: o.pivotY.toFixed(2)
        })]
      }), (0, n.jsxs)(D, {
        children: [(0, n.jsx)("span", {
          children: "Pivot Z"
        }), (0, n.jsx)(z, {
          type: "range",
          min: -60,
          max: 40,
          step: "any",
          value: o.pivotZ,
          onChange: e => u({
            pivotZ: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(N, {
          children: o.pivotZ.toFixed(2)
        })]
      })]
    })
  });
};
Object.defineProperties(m71998, {
  f: {
    enumerable: true,
    get: () => _x5
  }
});
var H = m84725;
let X = t.U.div.withConfig({
  displayName: "MagnifierHud__PanelBody",
  componentId: "sc-2fa0b1-0"
})`
  width: 260px;
  padding: 4px 10px 10px;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.85);
`;
let W = t.U.label.withConfig({
  displayName: "MagnifierHud__Row",
  componentId: "sc-2fa0b1-1"
})`
  display: grid;
  grid-template-columns: 84px 1fr 46px;
  gap: 6px;
  align-items: center;
  margin-top: 3px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.78);
`;
let U = t.U.input.withConfig({
  displayName: "MagnifierHud__Slider",
  componentId: "sc-2fa0b1-2"
})`
  width: 100%;
`;
let Y = t.U.span.withConfig({
  displayName: "MagnifierHud__Value",
  componentId: "sc-2fa0b1-3"
})`
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.6);
`;
const _x6 = ({
  inline: e
}) => {
  let [t, r] = (0, a.useState)(() => ({
    ...H.W
  }));
  let i = (0, a.useCallback)(e => {
    r(t => {
      let r = {
        ...t,
        ...e
      };
      Object.assign(H.W, e);
      return r;
    });
  }, []);
  return (0, n.jsx)(f.f, {
    title: "Magnifier",
    placement: "bottom-right",
    panelWidthPx: 280,
    initialHeightEstimatePx: 200,
    inline: e,
    children: (0, n.jsxs)(X, {
      children: [(0, n.jsxs)(W, {
        children: [(0, n.jsx)("span", {
          children: "Magnification"
        }), (0, n.jsx)(U, {
          type: "range",
          min: 0,
          max: 1,
          step: "any",
          value: t.magnification,
          onChange: e => i({
            magnification: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(Y, {
          children: t.magnification.toFixed(2)
        })]
      }), (0, n.jsxs)(W, {
        children: [(0, n.jsx)("span", {
          children: "Radius"
        }), (0, n.jsx)(U, {
          type: "range",
          min: 0,
          max: 0.5,
          step: "any",
          value: t.radius,
          onChange: e => i({
            radius: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(Y, {
          children: t.radius.toFixed(3)
        })]
      }), (0, n.jsxs)(W, {
        children: [(0, n.jsx)("span", {
          children: "Edge falloff"
        }), (0, n.jsx)(U, {
          type: "range",
          min: 0,
          max: 0.3,
          step: "any",
          value: t.edgeFalloff,
          onChange: e => i({
            edgeFalloff: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(Y, {
          children: t.edgeFalloff.toFixed(3)
        })]
      }), (0, n.jsxs)(W, {
        children: [(0, n.jsx)("span", {
          children: "Barrel"
        }), (0, n.jsx)(U, {
          type: "range",
          min: -3,
          max: 1,
          step: "any",
          value: t.barrelStrength,
          onChange: e => i({
            barrelStrength: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(Y, {
          children: t.barrelStrength.toFixed(2)
        })]
      }), (0, n.jsxs)(W, {
        children: [(0, n.jsx)("span", {
          children: "Ring radius"
        }), (0, n.jsx)(U, {
          type: "range",
          min: 0,
          max: 0.5,
          step: "any",
          value: t.ringRadius,
          onChange: e => i({
            ringRadius: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(Y, {
          children: t.ringRadius.toFixed(3)
        })]
      }), (0, n.jsxs)(W, {
        children: [(0, n.jsx)("span", {
          children: "Ring thickness"
        }), (0, n.jsx)(U, {
          type: "range",
          min: 0,
          max: 0.05,
          step: "any",
          value: t.ringThickness,
          onChange: e => i({
            ringThickness: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(Y, {
          children: t.ringThickness.toFixed(3)
        })]
      }), (0, n.jsxs)(W, {
        children: [(0, n.jsx)("span", {
          children: "Ring opacity"
        }), (0, n.jsx)(U, {
          type: "range",
          min: 0,
          max: 1,
          step: "any",
          value: t.ringOpacity,
          onChange: e => i({
            ringOpacity: parseFloat(e.target.value)
          })
        }), (0, n.jsx)(Y, {
          children: t.ringOpacity.toFixed(2)
        })]
      })]
    })
  });
};
Object.defineProperties(m4098, {
  f: {
    enumerable: true,
    get: () => _x6
  }
});
let V = t.U.div.withConfig({
  displayName: "ProductionViewerHud__PanelBody",
  componentId: "sc-a92478f0-0"
})`
  width: 280px;
  padding: 4px 10px 10px;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.85);
`;
let $ = t.U.div.withConfig({
  displayName: "ProductionViewerHud__SectionLabel",
  componentId: "sc-a92478f0-1"
})`
  margin-top: 10px;
  margin-bottom: 2px;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: ${e => e.$active ? "rgba(120, 200, 255, 0.95)" : "rgba(255, 255, 255, 0.5)"};
`;
let G = t.U.label.withConfig({
  displayName: "ProductionViewerHud__Row",
  componentId: "sc-a92478f0-2"
})`
  display: grid;
  grid-template-columns: 40px 1fr 52px;
  gap: 6px;
  align-items: center;
  margin-top: 3px;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.78);
`;
let K = t.U.input.withConfig({
  displayName: "ProductionViewerHud__Slider",
  componentId: "sc-a92478f0-3"
})`
  width: 100%;
`;
let Z = t.U.span.withConfig({
  displayName: "ProductionViewerHud__Value",
  componentId: "sc-a92478f0-4"
})`
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: rgba(255, 255, 255, 0.6);
`;
let q = 180 / Math.PI;
const _x7 = ({
  inline: e,
  currentView: t = 0
}) => {
  let [r, l] = (0, a.useState)(() => i.productionViewerTuningLiveRef.current.map(e => ({
    ...e
  })));
  let o = (0, a.useCallback)((e, t, r) => {
    l(n => {
      let a = n.map((n, a) => a === e ? {
        ...n,
        [t]: r
      } : n);
      i.productionViewerTuningLiveRef.current = a.map(e => ({
        ...e
      }));
      return a;
    });
  }, []);
  let s = (e, t, a) => (0, n.jsxs)(G, {
    children: [(0, n.jsx)("span", {
      children: a
    }), (0, n.jsx)(K, {
      type: "range",
      min: -40,
      max: 40,
      step: "any",
      value: r[e][t],
      onChange: r => o(e, t, parseFloat(r.target.value))
    }), (0, n.jsx)(Z, {
      children: r[e][t].toFixed(1)
    })]
  }, `${e}-${t}`);
  let u = (e, t, a) => (0, n.jsxs)(G, {
    children: [(0, n.jsx)("span", {
      children: a
    }), (0, n.jsx)(K, {
      type: "range",
      min: -Math.PI,
      max: Math.PI,
      step: "any",
      value: r[e][t],
      onChange: r => o(e, t, parseFloat(r.target.value))
    }), (0, n.jsxs)(Z, {
      children: [Math.round(r[e][t] * q), "°"]
    })]
  }, `${e}-${t}`);
  return (0, n.jsx)(f.f, {
    title: "Production viewer",
    placement: "top-right",
    panelWidthPx: 300,
    initialHeightEstimatePx: 520,
    inline: e,
    children: (0, n.jsx)(V, {
      children: r.map((e, r) => (0, n.jsxs)(a.default.Fragment, {
        children: [(0, n.jsxs)($, {
          $active: r === t,
          children: ["View ", r, r === t ? "  ◂ active" : ""]
        }), s(r, "x", "Pos X"), s(r, "y", "Pos Y"), s(r, "z", "Pos Z"), u(r, "rx", "Rot X"), u(r, "ry", "Rot Y"), u(r, "rz", "Rot Z")]
      }, r))
    })
  });
};
Object.defineProperties(m69905, {
  f: {
    enumerable: true,
    get: () => _x7
  }
});
var Q = m82936;
var J = m92381;
const _x8 = ({
  cartSmearAllowed: e,
  activeBookInCart: t,
  trailMode: r,
  isScrolling: n,
  clearDrawingBufferNonce: i
}) => {
  let {
    gl: l
  } = (0, J.f)();
  let o = (0, a.useRef)(i);
  (0, Q.f)(() => {
    if (i !== o.current) {
      o.current = i;
      l.autoClear = true;
      l.clear(true, true, true);
    }
    if ((r || e && t) && !n) {
      l.autoClear = false;
      l.clearDepth();
    } else {
      l.autoClear = true;
    }
  });
  return null;
};
Object.defineProperties(m43137, {
  f: {
    enumerable: true,
    get: () => _x8
  }
});
var ee = m32369;
var et = m78424;
let er = new Set(["uuid", "name", "type", "userData", "defines", "extensions", "uniforms", "uniformsGroups", "vertexShader", "fragmentShader", "glslVersion", "onBeforeCompile", "onBuild", "onBeforeRender", "_listeners", "id", "version"]);
let en = {
  MeshDepthMaterial: "depth",
  MeshDistanceMaterial: "distance",
  MeshNormalMaterial: "normal",
  MeshBasicMaterial: "basic",
  MeshLambertMaterial: "lambert",
  MeshPhongMaterial: "phong",
  MeshToonMaterial: "toon",
  MeshStandardMaterial: "physical",
  MeshPhysicalMaterial: "physical",
  MeshMatcapMaterial: "matcap",
  LineBasicMaterial: "basic",
  LineDashedMaterial: "dashed",
  PointsMaterial: "points",
  ShadowMaterial: "shadow",
  SpriteMaterial: "sprite"
};
let ea = new Set([...Object.keys(et.O.lights), "clippingPlanes"]);
let ei = new Map();
function el(e, t) {
  if (typeof t == "number" || typeof t == "boolean") {
    return 0;
  } else if (t == null) {
    if (/map$/i.test(e)) {
      return 3;
    } else {
      return 4;
    }
  } else if (t.isColor) {
    return 1;
  } else if (t.isVector2 || t.isVector3 || t.isVector4 || t.isEuler || t.isQuaternion) {
    return 2;
  } else if (t.isTexture) {
    return 3;
  } else {
    return 4;
  }
}
let eo = [0.71, 1.37, 0.53, 1.91, 1.13, 0.67, 1.59, 0.89, 1.29, 0.97, 1.73, 0.59, 1.43, 0.79, 1.07, 1.61];
let es = [1.83, 0.61, 1.19, 0.73, 1.47, 1.01, 0.57, 1.67, 0.83, 1.53, 0.69, 1.23, 0.51, 1.97, 0.93, 1.31];
let eu = new ee.wq();
let ec = new ee.Es();
class ed {
  ignoreUniform;
  cur;
  last;
  n;
  lastLen;
  frame;
  writtenThisFrame;
  fieldKeys;
  uniformKeys;
  labels;
  renderer;
  visit;
  counts;
  counting;
  constructor(e = false, t = () => false) {
    this.ignoreUniform = t;
    this.cur = new Float64Array(16384);
    this.last = new Float64Array(16384);
    this.n = 0;
    this.lastLen = -1;
    this.frame = 0;
    this.writtenThisFrame = new WeakMap();
    this.fieldKeys = new WeakMap();
    this.uniformKeys = new WeakMap();
    this.labels = null;
    this.renderer = null;
    this.visit = e => this.writeObject(e);
    this.counts = {
      objects: 0,
      meshes: 0,
      bones: 0,
      materials: 0,
      fieldValues: 0,
      uniformValues: 0
    };
    this.counting = false;
    if (e) {
      this.labels = [];
    }
  }
  invalidate() {
    this.lastLen = -1;
  }
  capture(e, t, r) {
    this.n = 0;
    this.frame += 1;
    this.renderer = e;
    if (this.labels) {
      this.labels.length = 0;
    }
    if (this.counting) {
      let e = this.counts;
      e.objects = e.meshes = e.bones = e.materials = e.fieldValues = e.uniformValues = 0;
    }
    this.label("renderer");
    e.getDrawingBufferSize(eu);
    this.num(eu.x);
    this.num(eu.y);
    e.getClearColor(ec);
    this.num(ec.r);
    this.num(ec.g);
    this.num(ec.b);
    this.num(e.getClearAlpha());
    this.num(+!!e.autoClear);
    this.num(e.toneMapping);
    this.num(e.toneMappingExposure);
    this.num(+!!e.shadowMap.enabled);
    this.num(+!!e.localClippingEnabled);
    this.write(e.clippingPlanes, 0);
    this.label("camera");
    this.mat16(r.matrixWorld.elements);
    this.mat16(r.projectionMatrix.elements);
    this.label("scene");
    this.write(t.background, 0);
    this.write(t.environment, 0);
    this.num(t.backgroundIntensity ?? 1);
    this.num(t.environmentIntensity ?? 1);
    let n = t.fog;
    if (n) {
      this.write(n.color, 0);
      this.num(n.near ?? n.density ?? 0);
      this.num(n.far ?? 0);
    } else {
      this.num(-1);
    }
    this.num(t.overrideMaterial ? t.overrideMaterial.id : -1);
    t.traverseVisible(this.visit);
    this.renderer = null;
  }
  differs() {
    return this.firstDifference() >= 0;
  }
  firstDifference() {
    if (this.n !== this.lastLen) {
      return Math.min(this.n, Math.max(0, this.lastLen));
    }
    let e = this.cur;
    let t = this.last;
    for (let r = 0; r < this.n; r += 1) {
      let n = e[r];
      let a = t[r];
      if (n === a) {
        continue;
      }
      let i = n - a;
      if (i > 0.00001 || i < -0.00001 || i != i && (n == n || a == a)) {
        return r;
      }
    }
    return -1;
  }
  describeFirstDifference() {
    let e = this.firstDifference();
    if (e < 0) {
      return "none";
    }
    let t = "?";
    for (let [r, n] of this.labels ?? []) {
      if (r > e) {
        break;
      }
      t = n;
    }
    if (this.n !== this.lastLen) {
      return `length ${this.lastLen} → ${this.n} (first segment: ${t})`;
    } else {
      return `${t} [${e}] ${this.last[e]} → ${this.cur[e]}`;
    }
  }
  commit() {
    let e = this.last;
    this.last = this.cur;
    this.cur = e;
    this.lastLen = this.n;
  }
  get length() {
    return this.n;
  }
  grow() {
    let e = this.cur.length * 2;
    let t = new Float64Array(e);
    t.set(this.cur);
    this.cur = t;
    if (this.last.length < e) {
      let t = new Float64Array(e);
      t.set(this.last);
      this.last = t;
    }
  }
  num(e) {
    if (this.n >= this.cur.length) {
      this.grow();
    }
    this.cur[this.n++] = e;
  }
  mat16(e) {
    while (this.n + 16 > this.cur.length) {
      this.grow();
    }
    let t = this.cur;
    let r = this.n;
    for (let n = 0; n < 16; n += 1) {
      t[r + n] = e[n];
    }
    this.n = r + 16;
  }
  label(e) {
    if (this.labels) {
      this.labels.push([this.n, e]);
    }
  }
  write(e, t) {
    if (typeof e == "number") {
      this.num(e);
      return;
    }
    if (typeof e == "boolean") {
      this.num(+!!e);
      return;
    }
    if (e == null || typeof e != "object") {
      this.num(0);
      return;
    }
    if (e.isColor) {
      this.num(e.r);
      this.num(e.g);
      this.num(e.b);
      return;
    }
    if (e.isVector3 || e.isVector2 || e.isVector4 || e.isQuaternion || e.isEuler) {
      this.num(e.x);
      this.num(e.y);
      if (e.z !== undefined) {
        this.num(e.z);
      }
      if (e.w !== undefined) {
        this.num(e.w);
      }
      return;
    }
    if (e.isTexture) {
      this.num(e.id);
      this.num(e.version);
      this.num(e.offset.x);
      this.num(e.offset.y);
      this.num(e.repeat.x);
      this.num(e.repeat.y);
      this.num(e.rotation);
      return;
    }
    if (e.isMatrix4) {
      this.mat16(e.elements);
      return;
    }
    if (e.isMatrix3) {
      let t = e.elements;
      for (let e = 0; e < 9; e += 1) {
        this.num(t[e]);
      }
      return;
    }
    if (e.isPlane) {
      this.num(e.normal.x);
      this.num(e.normal.y);
      this.num(e.normal.z);
      this.num(e.constant);
      return;
    }
    if (Array.isArray(e) || ArrayBuffer.isView(e)) {
      this.num(e.length);
      if (t > 1) {
        return;
      }
      let r = Math.min(e.length, 256);
      for (let n = 0; n < r; n += 1) {
        this.write(e[n], t + 1);
      }
      return;
    }
    this.num(-1);
  }
  writeSlot(e, t) {
    switch (e) {
      case 0:
        if (typeof t == "number") {
          this.num(t);
          return;
        }
        if (typeof t == "boolean") {
          this.num(+!!t);
          return;
        }
        break;
      case 1:
        if (t && t.isColor) {
          this.num(t.r);
          this.num(t.g);
          this.num(t.b);
          return;
        }
        break;
      case 2:
        if (t && typeof t.x == "number") {
          this.num(t.x);
          this.num(t.y);
          if (t.z !== undefined) {
            this.num(t.z);
          }
          if (t.w !== undefined) {
            this.num(t.w);
          }
          return;
        }
        break;
      case 3:
        if (t == null) {
          this.num(0);
          return;
        }
        if (t.isTexture) {
          this.num(t.id);
          this.num(t.version);
          this.num(t.offset.x);
          this.num(t.offset.y);
          this.num(t.repeat.x);
          this.num(t.repeat.y);
          this.num(t.rotation);
          return;
        }
    }
    this.write(t, 1);
  }
  materialFieldSlots(e) {
    let t = this.fieldKeys.get(e);
    if (t && t.version === e.version) {
      return t.slots;
    }
    let r = [];
    for (let t in e) {
      if (er.has(t)) {
        continue;
      }
      let n = e[t];
      if (typeof n != "function" && typeof n != "string") {
        r.push({
          key: t,
          kind: el(t, n)
        });
      }
    }
    this.fieldKeys.set(e, {
      version: e.version,
      slots: r
    });
    return r;
  }
  appUniformSlots(e, t) {
    let r = this.uniformKeys.get(t);
    if (r && r.version === e.version) {
      return r.slots;
    }
    let n = function (e) {
      let t = en[e];
      if (!t) {
        return null;
      }
      let r = ei.get(t);
      if (!r) {
        r = new Set(Object.keys(et._[t]?.uniforms ?? {}));
        ei.set(t, r);
      }
      return r;
    }(e.type);
    let a = [];
    for (let e in t) {
      if (!ea.has(e) && !n?.has(e) && !/time/i.test(e)) {
        a.push({
          key: e,
          kind: el(e, t[e]?.value)
        });
      }
    }
    this.uniformKeys.set(t, {
      version: e.version,
      slots: a
    });
    return a;
  }
  writeMaterial(e) {
    this.num(e.id);
    this.num(e.version);
    if (this.writtenThisFrame.get(e) === this.frame) {
      return;
    }
    this.writtenThisFrame.set(e, this.frame);
    let t = this.labels ? `material ${e.type} ${e.name || e.id}` : "";
    let r = this.materialFieldSlots(e);
    if (this.counting) {
      this.counts.materials += 1;
      this.counts.fieldValues += r.length;
    }
    for (let n = 0; n < r.length; n += 1) {
      let a = r[n];
      if (this.labels) {
        this.label(`${t} .${a.key}`);
      }
      this.writeSlot(a.kind, e[a.key]);
    }
    let n = this.renderer?.properties.get(e);
    let a = n?.uniforms ?? e.uniforms;
    if (!a) {
      return;
    }
    let i = this.appUniformSlots(e, a);
    if (this.counting) {
      this.counts.uniformValues += i.length;
    }
    for (let e = 0; e < i.length; e += 1) {
      let r = i[e];
      if (!this.ignoreUniform(r.key)) {
        if (this.labels) {
          this.label(`${t} uniform ${r.key}`);
        }
        this.writeSlot(r.kind, a[r.key]?.value);
      }
    }
  }
  matHash(e) {
    let t = 0;
    let r = 0;
    for (let n = 0; n < 16; n += 1) {
      let a = e[n];
      t += a * eo[n];
      r += a * es[n];
    }
    this.num(t);
    this.num(r);
  }
  writeObject(e) {
    if (this.counting) {
      this.counts.objects += 1;
      if (e.isBone) {
        this.counts.bones += 1;
      }
      if (e.isMesh) {
        this.counts.meshes += 1;
      }
    }
    this.num(e.id);
    this.matHash(e.matrixWorld.elements);
    if (e.isMesh || e.isPoints || e.isLine || e.isSprite) {
      if (this.labels) {
        this.label(`object ${e.type} ${e.name || e.id}`);
      }
      this.num(e.renderOrder);
      this.num(+!!e.castShadow + !!e.receiveShadow * 2 + !!e.frustumCulled * 4);
      this.num(e.layers.mask);
      let t = e.geometry;
      if (t) {
        this.num(t.id);
        this.num(t.index ? t.index.version : -1);
        for (let e in t.attributes) {
          this.num(t.attributes[e].version);
        }
        this.num(t.drawRange.start);
        this.num(t.drawRange.count);
      }
      if (e.morphTargetInfluences) {
        this.write(e.morphTargetInfluences, 0);
      }
      if (e.isInstancedMesh) {
        this.num(e.count ?? 0);
        this.num(e.instanceMatrix?.version ?? -1);
        this.num(e.instanceColor ? e.instanceColor.version : -1);
      }
      let r = e.material;
      if (Array.isArray(r)) {
        for (let e = 0; e < r.length; e += 1) {
          this.writeMaterial(r[e]);
        }
      } else if (r) {
        this.writeMaterial(r);
      }
      return;
    }
    if (e.isLight) {
      this.label(`light ${e.type} ${e.name || e.id}`);
      this.write(e.color, 0);
      this.num(e.intensity ?? 0);
      this.num(e.distance ?? 0);
      this.num(e.angle ?? 0);
      this.num(e.penumbra ?? 0);
      this.num(e.decay ?? 0);
      this.write(e.groundColor, 0);
      this.num(+!!e.castShadow);
      if (e.target) {
        this.write(e.target.position, 0);
        this.mat16(e.target.matrixWorld.elements);
      }
      if (e.shadow) {
        this.num(e.shadow.bias);
        this.num(e.shadow.normalBias);
        this.num(e.shadow.radius);
        this.write(e.shadow.mapSize, 0);
        this.mat16(e.shadow.camera.projectionMatrix.elements);
      }
    }
  }
}
function ep(e, t, r, n, a) {
  let i = e.getRenderTarget();
  let l = t.matrixWorldAutoUpdate;
  t.matrixWorldAutoUpdate = false;
  e.setRenderTarget(n);
  e.clear();
  e.render(t, r);
  e.readRenderTargetPixels(n, 0, 0, n.width, n.height, a);
  e.setRenderTarget(i);
  t.matrixWorldAutoUpdate = l;
}
const _x9 = ed;
const _x0 = function () {
  let e = new URLSearchParams(window.location.search);
  let t = e.get("gatedbg");
  return {
    enabled: e.get("gate") !== "0",
    debug: t == null ? 0 : t === "2" ? 2 : 1
  };
};
Object.defineProperties(m74147, {
  T: {
    enumerable: true,
    get: () => _x9
  },
  R: {
    enumerable: true,
    get: () => _x0
  }
});
const _x1 = ({
  leased: e,
  takeDirty: t,
  suspended: r,
  debug: n,
  ignoreUniform: i
}) => {
  let l = n > 0;
  let o = (0, J.f)(e => e.gl);
  let s = (0, a.useMemo)(() => {
    let e = new ed(n >= 2, i);
    e.counting = n >= 1;
    return e;
  }, [n, i]);
  let u = (0, a.useRef)(0);
  let c = (0, a.useRef)(true);
  let d = (0, a.useRef)({
    draws: 0,
    skips: 0,
    reasons: {},
    lastChange: "",
    blindSpots: [],
    captureMs: 0,
    matrixMs: 0,
    signatureLength: 0
  });
  let p = (0, a.useRef)(null);
  (0, a.useEffect)(() => {
    let e = () => {
      c.current = true;
    };
    let t = () => {
      if (document.visibilityState === "visible") {
        e();
      }
    };
    let r = o.domElement;
    document.addEventListener("visibilitychange", t);
    window.addEventListener("pageshow", e);
    window.addEventListener("resize", e);
    r.addEventListener("webglcontextrestored", e);
    return () => {
      document.removeEventListener("visibilitychange", t);
      window.removeEventListener("pageshow", e);
      window.removeEventListener("resize", e);
      r.removeEventListener("webglcontextrestored", e);
    };
  }, [o]);
  (0, a.useEffect)(() => {
    if (l) {
      window.__renderGate = d.current;
      return () => {
        p.current?.target.dispose();
        p.current = null;
      };
    }
  }, [l]);
  (0, Q.f)(n => {
    let {
      scene: a,
      camera: i
    } = n;
    if (r) {
      s.invalidate();
      return;
    }
    let h = performance.now();
    let f = t();
    let m = null;
    if (!(m = c.current ? "forced" : f ? "dirty" : e()) && !o.autoClear) {
      m = "accumulate";
    }
    a.updateMatrixWorld();
    if (i.parent === null) {
      i.updateMatrixWorld();
    }
    let g = false;
    if (!m) {
      let e = l ? performance.now() : 0;
      s.capture(o, a, i);
      g = true;
      if (l) {
        let t = d.current;
        t.captureMs += (performance.now() - e - t.captureMs) * 0.05;
        t.matrixMs += (e - h - t.matrixMs) * 0.05;
        t.signatureLength = s.length;
        t.counts = {
          ...s.counts
        };
      }
      if (s.differs()) {
        m = "changed";
      } else if (h - u.current >= 1000) {
        m = "heartbeat";
      }
    }
    let x = d.current;
    if (m) {
      if (l && m === "changed") {
        x.lastChange = s.describeFirstDifference();
      }
      c.current = false;
      let e = a.matrixWorldAutoUpdate;
      a.matrixWorldAutoUpdate = false;
      o.render(a, i);
      a.matrixWorldAutoUpdate = e;
      if (g) {
        s.commit();
      } else {
        s.invalidate();
      }
      u.current = h;
      if (l) {
        x.draws += 1;
        x.reasons[m] = (x.reasons[m] ?? 0) + 1;
        (function (e, t, r, n, a) {
          let i;
          let l;
          i = Math.max(8, Math.round(e.domElement.height / Math.max(1, e.domElement.width) * 96));
          if (!(l = n.current) || l.target.height !== i) {
            l?.target.dispose();
            n.current = l = {
              target: new ee.qL(96, i),
              ref: new Uint8Array(i * 96 * 4),
              probe: new Uint8Array(i * 96 * 4),
              lastMs: 0
            };
          }
          let o = l;
          ep(e, t, r, o.target, o.ref);
          o.lastMs = a;
        })(o, a, i, p, h);
      }
      return;
    }
    if (l) {
      x.skips += 1;
      (function (e, t, r, n, a, i, l) {
        let o = n.current;
        if (!o || a - o.lastMs < 1000) {
          return;
        }
        o.lastMs = a;
        ep(e, t, r, o.target, o.probe);
        let s = 0;
        let u = -1;
        for (let e = 0; e < o.ref.length; e += 1) {
          let t = Math.abs(o.ref[e] - o.probe[e]);
          if (t > s) {
            s = t;
            u = e;
          }
        }
        if (s <= 12) {
          return;
        }
        let c = Math.floor(u / 4);
        let d = `blind spot: pixels changed by ${s} at (${c % o.target.width}, ${Math.floor(c / o.target.width)}) with no signature change (${l.describeFirstDifference()})`;
        i.blindSpots.push(d);
        if (i.blindSpots.length > 20) {
          i.blindSpots.shift();
        }
        console.warn(`[renderGate] ${d}`);
        o.ref.set(o.probe);
        e.render(t, r);
      })(o, a, i, p, h, x, s);
    }
  }, 1);
  return null;
};
Object.defineProperties(m8779, {
  f: {
    enumerable: true,
    get: () => _x1
  }
});
let eh = ["top", "front", "persp", "right"];
let ef = {
  top: "Top",
  front: "Front",
  right: "Right",
  persp: "Persp"
};
let em = {
  active: false,
  maximized: null,
  selected: null,
  hover: "persp",
  cursorX: 0,
  cursorY: 0,
  shift: false,
  ctrl: false,
  modal: null,
  undo: [],
  redo: [],
  undoTarget: "",
  toast: null,
  ortho: {
    top: {
      center: [0, 0, -10],
      half: 55
    },
    front: {
      center: [0, 0, -10],
      half: 55
    },
    right: {
      center: [0, 0, -10],
      half: 55
    }
  },
  persp: {
    target: [0, 0, -20],
    yaw: 0.65,
    pitch: 0.38,
    dist: 190,
    fov: 35,
    throughCamera: false
  },
  website: {
    open: true,
    x: 0,
    y: 0,
    w: 0
  }
};
let eg = new Set();
function ex(e) {
  eg.add(e);
  return () => eg.delete(e);
}
function ev() {
  return em.active;
}
function ey(e, t = true) {
  if (em.active !== e) {
    em.active = e;
    if (!e) {
      em.modal = null;
    }
    if (typeof document !== "undefined") {
      if (e) {
        document.documentElement.setAttribute("data-four-up", "1");
      } else {
        document.documentElement.removeAttribute("data-four-up");
      }
    }
    if (t) {
      ew();
    }
    eg.forEach(e => e());
  }
}
function eb(e, t = 2200) {
  em.toast = {
    text: e,
    untilMs: performance.now() + t
  };
}
function ew() {}
function eM() {
  return false;
}
function eS(e, t) {
  if (em.maximized) {
    return {
      [em.maximized]: {
        x: 0,
        y: 0,
        w: e,
        h: t
      }
    };
  }
  let r = Math.floor(e / 2);
  let n = Math.floor(t / 2);
  return {
    top: {
      x: 0,
      y: 0,
      w: r,
      h: n
    },
    front: {
      x: r,
      y: 0,
      w: e - r,
      h: n
    },
    persp: {
      x: 0,
      y: n,
      w: r,
      h: t - n
    },
    right: {
      x: r,
      y: n,
      w: e - r,
      h: t - n
    }
  };
}
function eR(e, t, r, n) {
  let a = eS(r, n);
  for (let r of eh) {
    let n = a[r];
    if (n && e >= n.x && e < n.x + n.w && t >= n.y && t < n.y + n.h) {
      return r;
    }
  }
  return null;
}
let ek = {
  top: {
    offset: [0, 600, 0],
    up: [0, 0, -1]
  },
  front: {
    offset: [0, 0, 600],
    up: [0, 1, 0]
  },
  right: {
    offset: [600, 0, 0],
    up: [0, 1, 0]
  }
};
let eE = {
  top: new ee.Sc(),
  front: new ee.Sc(),
  right: new ee.Sc(),
  persp: new ee.zm(35, 1, 0.5, 4000)
};
function eC(e, t, r) {
  let n = t.w / Math.max(1, t.h);
  if (e === "persp") {
    let e = em.persp;
    if (e.throughCamera) {
      return r;
    }
    let t = eE.persp;
    let a = Math.cos(e.pitch);
    t.position.set(e.target[0] + e.dist * a * Math.sin(e.yaw), e.target[1] + e.dist * Math.sin(e.pitch), e.target[2] + e.dist * a * Math.cos(e.yaw));
    t.up.set(0, 1, 0);
    t.lookAt(e.target[0], e.target[1], e.target[2]);
    t.fov = e.fov;
    t.aspect = n;
    t.updateProjectionMatrix();
    t.updateMatrixWorld();
    return t;
  }
  let a = em.ortho[e];
  let i = ek[e];
  let l = eE[e];
  l.position.set(a.center[0] + i.offset[0], a.center[1] + i.offset[1], a.center[2] + i.offset[2]);
  l.up.set(i.up[0], i.up[1], i.up[2]);
  l.lookAt(a.center[0], a.center[1], a.center[2]);
  l.left = -a.half * n;
  l.right = a.half * n;
  l.top = a.half;
  l.bottom = -a.half;
  l.near = 1;
  l.far = 1400;
  l.updateProjectionMatrix();
  l.updateMatrixWorld();
  return l;
}
function eP(e) {
  let t = em.persp;
  let r = new ee.cE();
  e.getWorldDirection(r);
  let n = new ee.cE();
  e.getWorldPosition(n);
  let a = Math.max(10, Math.abs((n.z + 36) / (r.z || -1)));
  let i = n.clone().addScaledVector(r, a);
  let l = n.clone().sub(i);
  t.target = [i.x, i.y, i.z];
  t.dist = l.length();
  t.pitch = Math.asin(Math.max(-1, Math.min(1, l.y / t.dist)));
  t.yaw = Math.atan2(l.x, l.z);
  if (e.fov) {
    t.fov = e.fov;
  }
  t.throughCamera = false;
}
const _x10 = true;
const _x11 = eh;
const _x12 = ef;
const _x13 = eC;
const _x14 = em;
const _x15 = ev;
const _x16 = eP;
const _x17 = eM;
const _x18 = ew;
const _x19 = ey;
const _x20 = eb;
const _x21 = ex;
const _x22 = eR;
const _x23 = eS;
Object.defineProperties(m66487, {
  d: {
    enumerable: true,
    get: () => _x10
  },
  w: {
    enumerable: true,
    get: () => _x11
  },
  y: {
    enumerable: true,
    get: () => _x12
  },
  H: {
    enumerable: true,
    get: () => _x13
  },
  o: {
    enumerable: true,
    get: () => _x14
  },
  Z: {
    enumerable: true,
    get: () => _x15
  },
  j: {
    enumerable: true,
    get: () => _x16
  },
  p: {
    enumerable: true,
    get: () => _x17
  },
  L: {
    enumerable: true,
    get: () => _x18
  },
  N: {
    enumerable: true,
    get: () => _x19
  },
  _: {
    enumerable: true,
    get: () => _x20
  },
  n: {
    enumerable: true,
    get: () => _x21
  },
  K: {
    enumerable: true,
    get: () => _x22
  },
  M: {
    enumerable: true,
    get: () => _x23
  }
});
let eL = {
  WebGLRenderer: et.T,
  Vector2: ee.wq
};
let eI = "fourUpWindow";
let e_ = null;
let eF = null;
function ej() {
  let e = function () {
    try {
      return eF?.contentWindow?.__pressSceneBridge ?? null;
    } catch {
      return null;
    }
  }();
  let t = e?.handle();
  if (e && t) {
    return {
      C: e.C,
      THREE: e.THREE,
      scene: t.scene,
      camera: t.camera,
      gl: t.gl,
      website: true
    };
  } else {
    return {
      C: i,
      THREE: eL,
      scene: e_?.scene ?? null,
      camera: e_?.camera ?? null,
      gl: e_?.gl ?? null,
      website: false
    };
  }
}
function eT() {
  return ej().C;
}
let eA = ["key", "sun", "spot", "ambient"];
let eO = {
  key: "Key",
  sun: "Sun",
  spot: "Spot",
  ambient: "Ambient"
};
let eD = new ee.cE(0, -20, -36);
let eB = new ee.cE();
let ez = {
  key: {
    x: "keyPositionX",
    y: "keyPositionY",
    z: "keyPositionZ"
  },
  sun: {
    x: "sunPositionX",
    y: "sunPositionY",
    z: "sunPositionZ"
  },
  spot: {
    x: "spotPositionX",
    y: "spotPositionY",
    z: "spotPositionZ"
  }
};
let eN = {
  key: "keyIntensity",
  sun: "sunIntensity",
  spot: "spotIntensity",
  ambient: "ambientIntensity"
};
function eH(e) {
  return eA.includes(e);
}
function eX(e) {
  let t = eT().homeStackLightPosesLiveRef.current;
  if (e === "key") {
    return t.keyIntensity;
  } else if (e === "sun") {
    return t.sunIntensity;
  } else if (e === "spot") {
    return t.spotIntensity;
  } else {
    return t.ambientIntensity;
  }
}
function eW(e, t = new ee.cE()) {
  let r = eT().homeStackLightPosesLiveRef.current;
  if (e === "key") {
    return t.fromArray(r.keyAim);
  } else if (e === "sun") {
    return t.fromArray(r.sunPos);
  } else if (e === "spot") {
    return t.fromArray(r.spotGoal);
  } else {
    return t.copy(eD);
  }
}
function eU(e, t) {
  let r = eT();
  let n = r.activeHomeStackLightsPreset();
  n.ref.current = {
    ...e[n.name],
    ...t
  };
  r.notifyHomeStackLightsTuning();
}
let eY = e => Math.round(e);
let eV = new ee.as();
let e$ = new ee.cE();
let eG = (e, t = 1) => (Math.round(e * 10 ** t) / 10 ** t).toFixed(t);
let eK = Math.PI / 180;
function eZ() {
  return eT().bookPoseStateLiveRef.current.state;
}
function eq(e, t = new ee.cE()) {
  if (e === "camera") {
    let e = ej().camera;
    if (e) {
      return t.setFromMatrixPosition(e.matrixWorld);
    } else {
      return null;
    }
  }
  let r = eT();
  let n = r.bookWorldPosesLiveRef.current;
  if (e === "active") {
    let e = n[r.bookPoseStateLiveRef.current.activeIndex];
    if (e) {
      return t.set(e.x, e.y, e.z);
    } else {
      return null;
    }
  }
  let a = 0;
  t.set(0, 0, 0);
  for (let e of n) {
    if (e?.visible) {
      t.x += e.x;
      t.y += e.y;
      t.z += e.z;
      a++;
    }
  }
  if (a) {
    return t.divideScalar(a);
  } else {
    return null;
  }
}
function eQ() {
  let e = eT();
  let t = {};
  e.BOOK_POSE_STATES.forEach(r => {
    let n = e.bookPoseOffsetsLiveRef.current[r];
    t[r] = {
      all: {
        ...n.all
      },
      active: {
        ...n.active
      }
    };
  });
  return {
    camera: {
      ...e.cameraPoseOffsetLiveRef.current
    },
    books: t
  };
}
function eJ(e, t) {
  if (t === "camera") {
    return e.camera;
  } else {
    return e.books[eZ()][t === "books" ? "all" : "active"];
  }
}
function e0(e, t) {
  let r = eT();
  if (e === "camera") {
    r.cameraPoseOffsetLiveRef.current = t;
    return;
  }
  let n = r.bookPoseOffsetsLiveRef.current[eZ()];
  r.bookPoseOffsetsLiveRef.current[eZ()] = {
    ...n,
    [e === "books" ? "all" : "active"]: t
  };
}
let e1 = e => Math.round(e * 2) / 2;
let e2 = new ee.as();
let e5 = new ee.as();
let e4 = new ee.FS();
let e3 = (e, t) => (Math.round(e * 10 ** t) / 10 ** t).toFixed(t);
let e8 = [...eA, "camera", "books", "active"];
let e6 = {
  ...eO,
  camera: "Camera",
  books: "All books",
  active: "Active book"
};
function e7() {
  let e;
  return {
    lights: {
      browse: {
        ...(e = eT().homeStackLightsPresets()).browse.ref.current
      },
      dark: {
        ...e.dark.ref.current
      },
      lookInside: {
        ...e.lookInside.ref.current
      },
      darkLookInside: {
        ...e.darkLookInside.ref.current
      }
    },
    poses: eQ()
  };
}
function e9(e) {
  var t;
  var r;
  let n;
  let a;
  let i;
  t = e.lights;
  a = (n = eT()).homeStackLightsPresets();
  Object.keys(t).forEach(e => {
    a[e].ref.current = {
      ...t[e]
    };
  });
  n.notifyHomeStackLightsTuning();
  r = e.poses;
  (i = eT()).cameraPoseOffsetLiveRef.current = {
    ...r.camera
  };
  i.BOOK_POSE_STATES.forEach(e => {
    i.bookPoseOffsetsLiveRef.current[e] = {
      all: {
        ...r.books[e].all
      },
      active: {
        ...r.books[e].active
      }
    };
  });
}
function te(e, t = new ee.cE()) {
  if (eH(e)) {
    return eW(e, t);
  } else {
    return eq(e, t);
  }
}
function tt(e, t = new ee.cE()) {
  if (eH(e)) {
    return function (e, t = new ee.cE()) {
      if (e === "spot" || e === "ambient") {
        return eW(e, t);
      } else {
        return t.copy(eB);
      }
    }(e, t);
  } else {
    return eq(e, t);
  }
}
let tr = {
  siteCamera: null,
  width: 1,
  height: 1,
  canvasRect: null,
  ctx: null,
  keyStrip: ""
};
let tn = new ee.cE();
let ta = new ee.cE();
function ti(e, t, r) {
  tn.copy(e).project(t);
  if (tn.z > 1 || tn.z < -1) {
    return null;
  } else {
    return {
      x: r.x + (tn.x + 1) / 2 * r.w,
      y: r.y + (1 - tn.y) / 2 * r.h,
      z: tn.z
    };
  }
}
function tl(e, t, r, n, a, i = new ee.cE()) {
  return i.set((e - a.x) / a.w * 2 - 1, -((t - a.y) / a.h * 2 - 1), r).unproject(n);
}
function to(e, t) {
  if (tr.siteCamera) {
    return eC(e, t, tr.siteCamera);
  } else {
    return null;
  }
}
let ts = e => `#${(e >>> 0).toString(16).padStart(6, "0").slice(-6)}`;
let tu = {
  x: "#e5484d",
  y: "#7ccf4f",
  z: "#4f8ef7"
};
let tc = {
  x: new ee.cE(1, 0, 0),
  y: new ee.cE(0, 1, 0),
  z: new ee.cE(0, 0, 1)
};
let td = {
  top: ["x", "z"],
  front: ["x", "y"],
  right: ["z", "y"]
};
let tp = {
  x: 0,
  y: 1,
  z: 2
};
function th(e, t, r, n, a, i = 1) {
  let l = ti(n, t, r);
  for (let o = 1; o <= i; o++) {
    let s = ti(ta.copy(n).lerp(a, o / i), t, r);
    if (l && s) {
      e.moveTo(l.x, l.y);
      e.lineTo(s.x, s.y);
    }
    l = s;
  }
}
let tf = {
  grab: "GRAB",
  rotate: "ROTATE",
  scale: "SCALE"
};
let tm = null;
let tg = null;
let tx = null;
let tv = null;
function ty(e) {
  tv = e;
  if (!e) {
    tb();
  }
}
function tb() {
  tm?.dispose();
  tm?.forceContextLoss();
  tm = null;
  tg = null;
  tx = null;
}
let tw = new ee.wq();
let tM = new ee.Es();
function tS(e, t, r, n, a) {
  e.setRenderTarget(null);
  e.setScissorTest(true);
  e.autoClear = true;
  let i = true;
  for (let l of eh) {
    let o = n[l];
    if (!o) {
      continue;
    }
    let s = eC(l, o, r);
    let u = a - o.y - o.h;
    e.setViewport(o.x, u, o.w, o.h);
    e.setScissor(o.x, u, o.w, o.h);
    e.setClearColor(l === "persp" ? em.persp.throughCamera ? 3815734 : 2763306 : 2236962, 1);
    e.shadowMap.autoUpdate = i;
    e.render(t, s);
    i = false;
  }
  e.shadowMap.autoUpdate = true;
  e.setScissorTest(false);
}
const _x24 = () => {
  let e = (0, J.f)(e => e.gl);
  (0, Q.f)(t => {
    let r = ej();
    e.getSize(tw);
    let n = eS(tw.x, tw.y);
    tr.width = tw.x;
    tr.height = tw.y;
    tr.canvasRect = e.domElement.getBoundingClientRect();
    let a = tv;
    let i = r.website && r.scene && r.camera && r.gl ? function (e, t, r, n) {
      if (!tv) {
        return null;
      }
      if (!tm || tg !== e || tx !== tv) {
        tb();
        tm = new e.WebGLRenderer({
          canvas: tv,
          antialias: true,
          alpha: false,
          powerPreference: "high-performance"
        });
        tg = e;
        tx = tv;
      }
      tm.outputColorSpace = t.outputColorSpace;
      tm.toneMapping = t.toneMapping;
      tm.toneMappingExposure = t.toneMappingExposure;
      tm.shadowMap.enabled = t.shadowMap.enabled;
      tm.shadowMap.type = t.shadowMap.type;
      let a = Math.min(2, window.devicePixelRatio || 1);
      if (tm.getPixelRatio() !== a) {
        tm.setPixelRatio(a);
      }
      let i = tm.getSize(new e.Vector2());
      if (i.x !== r || i.y !== n) {
        tm.setSize(r, n, false);
      }
      return tm;
    }(r.THREE, r.gl, tw.x, tw.y) : null;
    if (a) {
      a.style.display = i ? "block" : "none";
      let e = tr.canvasRect;
      if (i && e) {
        a.style.left = `${e.left}px`;
        a.style.top = `${e.top}px`;
        a.style.width = `${e.width}px`;
        a.style.height = `${e.height}px`;
      }
    }
    if (i) {
      tr.siteCamera = r.camera;
      r.scene.updateMatrixWorld();
      tS(i, r.scene, r.camera, n, tw.y);
    } else {
      let r = t.scene;
      let a = t.camera;
      tr.siteCamera = a;
      let i = e.autoClear;
      let l = e.shadowMap.autoUpdate;
      e.getClearColor(tM);
      let o = e.getClearAlpha();
      r.updateMatrixWorld();
      if (a.parent === null) {
        a.updateMatrixWorld();
      }
      tS(e, r, a, n, tw.y);
      e.shadowMap.autoUpdate = l;
      e.setViewport(0, 0, tw.x, tw.y);
      e.setScissor(0, 0, tw.x, tw.y);
      e.setClearColor(tM, o);
      e.autoClear = i;
    }
    (function (e) {
      let t = tr.ctx;
      let r = tr.siteCamera;
      if (!t || !r) {
        return;
      }
      let n = t.canvas;
      let a = tr.width;
      let i = tr.height;
      let l = window.devicePixelRatio || 1;
      if (n.width !== Math.round(a * l) || n.height !== Math.round(i * l)) {
        n.width = Math.round(a * l);
        n.height = Math.round(i * l);
      }
      let o = tr.canvasRect;
      if (o) {
        n.style.left = `${o.left}px`;
        n.style.top = `${o.top}px`;
        n.style.width = `${o.width}px`;
        n.style.height = `${o.height}px`;
      }
      t.setTransform(l, 0, 0, l, 0, 0);
      t.clearRect(0, 0, a, i);
      for (let s of eh) {
        let n = e[s];
        if (!n) {
          continue;
        }
        let a = eC(s, n, r);
        t.save();
        t.beginPath();
        t.rect(n.x, n.y, n.w, n.h);
        t.clip();
        t.lineWidth = 1;
        if (s !== "persp" || !em.persp.throughCamera) {
          (function (e, t, r, n) {
            if (t === "persp") {
              let t = new ee.cE();
              let a = new ee.cE();
              for (let i = -12; i <= 12; i++) {
                e.beginPath();
                e.strokeStyle = i === 0 ? tu.z : "rgba(255,255,255,0.07)";
                th(e, r, n, t.set(i * 10, 0, -120), a.set(i * 10, 0, 120), 12);
                e.stroke();
                e.beginPath();
                e.strokeStyle = i === 0 ? tu.x : "rgba(255,255,255,0.07)";
                th(e, r, n, t.set(-120, 0, i * 10), a.set(120, 0, i * 10), 12);
                e.stroke();
              }
              return;
            }
            let a = em.ortho[t];
            let [i, l] = td[t];
            let o = n.w / n.h;
            let s = a.center[tp[i]];
            let u = a.center[tp[l]];
            let c = a.half * o;
            let d = a.half;
            let p = (e, t) => {
              let r = new ee.cE(a.center[0], a.center[1], a.center[2]);
              r.setComponent(tp[i], e);
              r.setComponent(tp[l], t);
              return r;
            };
            let h = a.half > 120 ? 5 : 1;
            for (let t = Math.floor((s - c) / 10); t <= Math.ceil((s + c) / 10); t++) {
              if (!(t % h)) {
                e.beginPath();
                e.strokeStyle = t === 0 ? tu[l] : t % 5 == 0 ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.045)";
                th(e, r, n, p(t * 10, u - d), p(t * 10, u + d));
                e.stroke();
              }
            }
            for (let t = Math.floor((u - d) / 10); t <= Math.ceil((u + d) / 10); t++) {
              if (!(t % h)) {
                e.beginPath();
                e.strokeStyle = t === 0 ? tu[i] : t % 5 == 0 ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.045)";
                th(e, r, n, p(s - c, t * 10), p(s + c, t * 10));
                e.stroke();
              }
            }
          })(t, s, a, n);
        }
        (function (e, t, r) {
          let n = tr.siteCamera;
          if (!n || t === n) {
            return;
          }
          let a = new ee.cE().setFromMatrixPosition(n.matrixWorld);
          let i = n.getWorldDirection(new ee.cE());
          let l = Math.max(10, Math.abs((a.z + 36) / (i.z || -1)));
          let o = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([e, t]) => {
            let r = new ee.cE(e, t, 0.5).unproject(n).sub(a).normalize();
            return a.clone().addScaledVector(r, l / Math.max(0.001, r.dot(i)));
          });
          let s = em.selected === "camera";
          e.strokeStyle = s ? "rgba(255, 236, 170, 1)" : "rgba(232, 195, 90, 0.8)";
          e.lineWidth = s ? 2 : 1;
          e.beginPath();
          o.forEach((n, i) => {
            th(e, t, r, a, n, 8);
            th(e, t, r, n, o[(i + 1) % 4], 8);
          });
          e.stroke();
          e.lineWidth = 1;
          let u = ti(a, t, r);
          if (u) {
            e.fillStyle = "rgba(232, 195, 90, 0.95)";
            e.fillRect(u.x - 6, u.y - 4, 12, 8);
            if (s) {
              e.strokeStyle = "#ffffff";
              e.lineWidth = 2;
              e.strokeRect(u.x - 7, u.y - 5, 14, 10);
              e.lineWidth = 1;
            }
            e.font = `${s ? "bold " : ""}11px ui-monospace, Menlo, monospace`;
            e.fillStyle = s ? "#ffffff" : "rgba(232, 195, 90, 0.95)";
            e.fillText("Camera", u.x + 10, u.y + 4);
          }
        })(t, a, n);
        if (em.selected === "key") {
          (function (e, t, r) {
            let n = eT().homeStackKeyLightLiveRef.current?.shadow?.camera;
            if (!n) {
              return;
            }
            let a = [-1, 1].flatMap(e => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([t, r]) => new ee.cE(t, r, e).unproject(n)));
            e.strokeStyle = "rgba(255, 255, 255, 0.22)";
            e.setLineDash([3, 4]);
            e.beginPath();
            for (let n = 0; n < 4; n++) {
              th(e, t, r, a[n], a[(n + 1) % 4], 6);
              th(e, t, r, a[n + 4], a[(n + 1) % 4 + 4], 6);
              th(e, t, r, a[n], a[n + 4], 12);
            }
            e.stroke();
            e.setLineDash([]);
          })(t, a, n);
        }
        (function (e, t, r) {
          let n;
          let a;
          let i;
          let l = new ee.cE();
          let o = em.selected === "books";
          a = (n = eT()).bookPoseStateLiveRef.current.activeIndex;
          i = [];
          n.bookWorldPosesLiveRef.current.forEach((e, t) => {
            if (e?.visible) {
              i.push({
                x: e.x,
                y: e.y,
                z: e.z,
                active: t === a
              });
            }
          });
          for (let s of i) {
            let n = ti(l.set(s.x, s.y, s.z), t, r);
            if (n) {
              e.beginPath();
              e.arc(n.x, n.y, o ? 3.5 : 2.5, 0, Math.PI * 2);
              e.fillStyle = o ? "rgba(140, 220, 255, 0.95)" : "rgba(140, 220, 255, 0.45)";
              e.fill();
            }
          }
          let s = eq("books", l);
          let u = s && ti(s, t, r);
          if (u) {
            e.beginPath();
            e.moveTo(u.x, u.y - 7);
            e.lineTo(u.x + 7, u.y);
            e.lineTo(u.x, u.y + 7);
            e.lineTo(u.x - 7, u.y);
            e.closePath();
            e.fillStyle = "rgba(140, 220, 255, 0.85)";
            e.fill();
            e.lineWidth = o ? 2.5 : 1;
            e.strokeStyle = o ? "#ffffff" : "rgba(0,0,0,0.8)";
            e.stroke();
            e.lineWidth = 1;
            e.font = `${o ? "bold " : ""}11px ui-monospace, Menlo, monospace`;
            e.fillStyle = o ? "#ffffff" : "rgba(170, 230, 255, 0.85)";
            e.fillText("All books", u.x + 7 + 4, u.y + 4);
          }
          let c = em.selected === "active";
          let d = eq("active", l);
          let p = d && ti(d, t, r);
          if (p) {
            e.beginPath();
            e.arc(p.x, p.y, 9, 0, Math.PI * 2);
            e.lineWidth = c ? 3 : 2;
            e.strokeStyle = c ? "#ffffff" : "rgba(255, 140, 200, 0.95)";
            e.stroke();
            e.lineWidth = 1;
            e.font = `${c ? "bold " : ""}11px ui-monospace, Menlo, monospace`;
            e.fillStyle = c ? "#ffffff" : "rgba(255, 170, 215, 0.95)";
            e.fillText("Active book", p.x + 13, p.y - 8);
          }
        })(t, a, n);
        (function (e, t, r) {
          let n = new ee.cE();
          let a = new ee.cE();
          for (let i of eA) {
            eW(i, n);
            let l = ti(n, t, r);
            let o = ts(function (e) {
              let t = eT().homeStackLightPosesLiveRef.current;
              if (e === "key") {
                return t.keyColor;
              } else if (e === "sun") {
                return t.sunColor;
              } else if (e === "spot") {
                return t.spotColor;
              } else {
                return t.ambientColor;
              }
            }(i));
            let s = em.selected === i;
            let u = function (e, t = new ee.cE()) {
              let r = eT().homeStackLightPosesLiveRef.current;
              if (e === "key") {
                return t.fromArray(r.keyTarget);
              } else if (e === "sun") {
                return t.copy(eB);
              } else if (e === "spot") {
                return t.fromArray(r.spotTarget);
              } else {
                return null;
              }
            }(i, a);
            if (l && u && (e.strokeStyle = s ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.3)", e.setLineDash([4, 4]), e.beginPath(), th(e, t, r, n, u, 10), e.stroke(), e.setLineDash([]), i === "spot")) {
              let a = u.clone().sub(n);
              let i = a.length();
              a.normalize();
              let l = a.clone().cross(t.getWorldDirection(new ee.cE())).normalize();
              let c = eT().homeStackLightPosesLiveRef.current.spotAngle;
              e.strokeStyle = s ? o : "rgba(255,250,219,0.35)";
              e.beginPath();
              for (let u of [-1, 1]) {
                let o = n.clone().addScaledVector(a, Math.cos(c) * i).addScaledVector(l, u * Math.sin(c) * i);
                th(e, t, r, n, o, 10);
              }
              e.stroke();
            }
            if (!l) {
              continue;
            }
            let c = 5 + Math.sqrt(Math.max(0, eX(i))) * 3;
            e.beginPath();
            if (i === "ambient") {
              e.rect(l.x - c, l.y - c, c * 2, c * 2);
            } else {
              e.arc(l.x, l.y, c, 0, Math.PI * 2);
            }
            e.fillStyle = o;
            e.fill();
            e.lineWidth = s ? 2.5 : 1;
            e.strokeStyle = s ? "#ffffff" : "rgba(0,0,0,0.8)";
            e.stroke();
            e.lineWidth = 1;
            e.font = `${s ? "bold " : ""}11px ui-monospace, Menlo, monospace`;
            e.fillStyle = s ? "#ffffff" : "rgba(255,255,255,0.7)";
            e.fillText(`${eO[i]} ${eX(i).toFixed(2)}`, l.x + c + 4, l.y + 4);
          }
        })(t, a, n);
        (function (e, t, r, n) {
          let a = em.modal;
          if (a) {
            if (a.axis && (a.mode === "grab" || a.mode === "rotate")) {
              let t = a.mode === "grab" ? te(a.item, new ee.cE()) : tt(a.item, new ee.cE());
              if (!t) {
                return;
              }
              let i = tc[a.axis];
              e.strokeStyle = tu[a.axis];
              e.beginPath();
              th(e, r, n, t.clone().addScaledVector(i, -400), t.clone().addScaledVector(i, 400), 40);
              e.stroke();
            }
            if (t === a.view && (a.mode === "rotate" || a.mode === "scale")) {
              let t = a.mode === "rotate" ? tt(a.item, new ee.cE()) : te(a.item, new ee.cE());
              let i = t && ti(t, r, n);
              if (i) {
                e.strokeStyle = "rgba(255,255,255,0.6)";
                e.setLineDash([2, 3]);
                e.beginPath();
                e.moveTo(i.x, i.y);
                e.lineTo(em.cursorX, em.cursorY);
                e.stroke();
                e.setLineDash([]);
              }
            }
          }
        })(t, s, a, n);
        t.font = "12px ui-monospace, Menlo, monospace";
        t.fillStyle = "rgba(255,255,255,0.85)";
        let i = s === "persp" && em.persp.throughCamera ? "Camera" : ef[s];
        t.fillText(i, n.x + 10, n.y + 20);
        t.restore();
        t.strokeStyle = em.hover !== s || em.maximized ? "rgba(0,0,0,0.9)" : "rgba(255,255,255,0.35)";
        t.strokeRect(n.x + 0.5, n.y + 0.5, n.w - 1, n.h - 1);
      }
      (function (e, t, r) {
        let n;
        let a = eT();
        let i = a.homeStackLightPosesLiveRef.current;
        let l = em.modal;
        let o = [];
        let s = em.selected;
        let u = ej().website ? "website" : "this page";
        let c = `${u} \xb7 ${a.BOOK_POSE_STATE_LABELS[a.bookPoseStateLiveRef.current.state]} \xb7 dark ${Math.round(i.darkBlend * 100)}% \xb7 inside ${Math.round(i.lookInsideBlend * 100)}%`;
        o.push(`Editing ${function (e) {
          if (e && !eH(e)) {
            if (e === "camera") {
              return "Camera (every state)";
            } else {
              return `${eT().BOOK_POSE_STATE_LABELS[eZ()]} \xb7 ${e === "books" ? "all books" : `active book (#${eT().bookPoseStateLiveRef.current.activeIndex})`}`;
            }
          }
          return `${eT().activeHomeStackLightsPreset().label} lights`;
        }(s)}  (${c})${s ? `   —   ${e6[s]}: ${eH(s) ? function (e) {
          let t = eT().activeHomeStackLightsPreset().ref.current;
          if (e === "ambient") {
            return `intensity ${eG(t.ambientIntensity, 2)}`;
          }
          let r = ez[e];
          let n = e === "spot" ? `${eG(t.spotPositionX)}, ${eG(t.spotPositionY)}  (z pinned)` : `${eG(t[r.x])}, ${eG(t[r.y])}, ${eG(t[r.z])}`;
          let a = e === "spot" ? `   cone ${eG(t.spotAngle, 2)}` : "";
          return `pos ${n}   intensity ${eG(t[eN[e]], 2)}${a}`;
        }(s) : (n = eJ(eQ(), s), `nudge pos ${e3(n.x, 2)}, ${e3(n.y, 2)}, ${e3(n.z, 2)}   rot ${e3(n.rx, 1)}\xb0, ${e3(n.ry, 1)}\xb0, ${e3(n.rz, 1)}\xb0`)}` : "   —   click something or press Tab"}`);
        if (l) {
          let e = eA.includes(l.item);
          let t = l.mode === "rotate" ? l.item === "spot" ? "cone" : e ? "direction" : "rotation" : l.mode === "scale" ? "intensity" : l.item === "spot" ? "position (z pinned)" : "position";
          o.push(`${tf[l.mode]} ${t}${l.axis ? ` \xb7 ${l.axis.toUpperCase()}` : ""}    X Y Z axis \xb7 Shift fine \xb7 Ctrl snap \xb7 click/Enter keep \xb7 Esc/right-click cancel`);
        } else {
          o.push(tr.keyStrip);
        }
        e.font = "11px ui-monospace, Menlo, monospace";
        let d = [];
        o.forEach((r, n) => {
          let a = "";
          for (let i of r.split(/(?<= · |   )/)) {
            if (a && e.measureText(a + i).width > t - 16) {
              d.push({
                text: a,
                first: n === 0
              });
              a = "";
            }
            a += i;
          }
          d.push({
            text: a,
            first: n === 0
          });
        });
        let p = d.length * 16 + 16 - 4;
        e.fillStyle = "rgba(12,12,12,0.82)";
        e.fillRect(0, r - p, t, p);
        d.forEach((t, n) => {
          e.fillStyle = t.first ? "#f2f2f2" : l ? "#ffd27a" : "rgba(255,255,255,0.6)";
          e.fillText(t.text, 8, r - p + 8 + 8 + n * 16);
        });
        let h = em.toast;
        if (h && performance.now() < h.untilMs) {
          e.font = "13px ui-monospace, Menlo, monospace";
          let r = e.measureText(h.text).width;
          e.fillStyle = "rgba(12,12,12,0.9)";
          e.fillRect(t / 2 - r / 2 - 12, 14, r + 24, 28);
          e.fillStyle = "#ffffff";
          e.fillText(h.text, t / 2 - r / 2, 33);
        }
      })(t, a, i);
    })(n);
  }, 1);
  return null;
};
const _x25 = () => {
  let e = (0, J.f)(e => e.scene);
  let t = (0, J.f)(e => e.camera);
  let r = (0, J.f)(e => e.gl);
  (0, a.useEffect)(() => {
    e_ = {
      scene: e,
      camera: t,
      gl: r
    };
    return () => void (e_ = null);
  }, [e, t, r]);
  return null;
};
Object.defineProperties(m64093, {
  G: {
    enumerable: true,
    get: () => _x24
  },
  j: {
    enumerable: true,
    get: () => _x25
  }
});
var tR = m30943;
let tk = "press_tools_v1";
let tE = null;
function tC() {
  if (tE != null) {
    return tE;
  }
  let e = false;
  try {
    let t = new URLSearchParams(window.location.search).get("tools");
    if (t === "0") {
      window.localStorage.removeItem(tk);
    } else if (t != null) {
      window.localStorage.setItem(tk, "1");
    }
    if (t === "0") {
      e = false;
    } else if (window.localStorage.getItem(tk) === "1") {
      e = true;
    }
  } catch {}
  tE = e;
  return e;
}
function tP(e, t) {
  let r = (0, a.useRef)(t);
  r.current = t;
  (0, a.useEffect)(() => {
    if (!e) {
      return;
    }
    let t = e => {
      var t;
      let n;
      t = e.target;
      if ((n = t?.tagName) === "INPUT" || n === "TEXTAREA" || n === "SELECT" || t?.isContentEditable) {
        return;
      }
      let a = r.current.find(t => function (e, t) {
        if ((t.key.length === 1 ? t.key.toLowerCase() : t.key) !== (e.key.length === 1 ? e.key.toLowerCase() : e.key)) {
          return false;
        }
        let r = e.mods ?? {};
        return !!r.meta === t.metaKey && !!r.ctrl === t.ctrlKey && (!r.shift || !!t.shiftKey) && (!r.alt || !!t.altKey);
      }(t, e));
      if (a) {
        if (!a.passThrough) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
        a.run(e);
      }
    };
    window.addEventListener("keydown", t, {
      capture: true
    });
    return () => window.removeEventListener("keydown", t, {
      capture: true
    });
  }, [e]);
}
function tL(e) {
  let t = Math.max(1, window.innerWidth);
  let r = Math.max(1, window.innerHeight);
  let n = e && Number.isFinite(e.w) && Number.isFinite(e.x) && Number.isFinite(e.y) && e.w >= 240;
  let a = Math.min(Math.max(240, n ? e.w : Math.round(t * 0.4)), Math.max(240, t));
  let i = 24 + Math.round(a * r / t);
  let l = n ? e.x : t - a - 16;
  let o = n ? e.y : r - i - 64;
  return {
    w: a,
    x: Math.max(80 - a, Math.min(t - 80, l)),
    y: Math.max(0, Math.min(r - 24, o))
  };
}
let tI = ({
  onClose: e
}) => {
  let [t, r] = (0, a.useState)(() => ({
    w: window.innerWidth,
    h: window.innerHeight
  }));
  let [i, l] = (0, a.useState)(() => tL(em.website));
  let [o, s] = (0, a.useState)(false);
  let u = (0, a.useRef)(null);
  let c = (0, a.useRef)(null);
  let [d] = (0, a.useState)(() => `/?${eI}=1&dpr=1`);
  (0, a.useEffect)(() => {
    let e = () => {
      r({
        w: window.innerWidth,
        h: window.innerHeight
      });
      l(e => tL(e));
    };
    window.addEventListener("resize", e);
    return () => window.removeEventListener("resize", e);
  }, []);
  (0, a.useEffect)(() => {
    eF = c.current;
    return () => void (eF = null);
  }, []);
  (0, a.useEffect)(() => {
    em.website = {
      open: true,
      x: i.x,
      y: i.y,
      w: i.w
    };
    if (!o) {
      ew();
    }
  }, [i, o]);
  let p = i.w / Math.max(1, t.w);
  let h = Math.round(t.h * p);
  let f = (0, a.useCallback)(e => t => {
    if (t.button === 0) {
      t.stopPropagation();
      t.preventDefault();
      t.currentTarget.setPointerCapture(t.pointerId);
      u.current = {
        kind: e,
        px: t.clientX,
        py: t.clientY,
        x: i.x,
        y: i.y,
        w: i.w
      };
      s(true);
    }
  }, [i]);
  let m = (0, a.useCallback)(e => {
    e.stopPropagation();
    let t = u.current;
    if (!t) {
      return;
    }
    let r = e.clientX - t.px;
    let n = e.clientY - t.py;
    l(tL(t.kind === "move" ? {
      x: t.x + r,
      y: t.y + n,
      w: t.w
    } : {
      x: t.x,
      y: t.y,
      w: t.w + r
    }));
  }, []);
  let g = (0, a.useCallback)(e => {
    e.stopPropagation();
    u.current = null;
    s(false);
  }, []);
  return (0, n.jsxs)("div", {
    "data-four-up-website": "",
    onPointerDown: e => e.stopPropagation(),
    onWheel: e => e.stopPropagation(),
    style: {
      position: "fixed",
      left: i.x,
      top: i.y,
      width: i.w,
      height: 24 + h,
      zIndex: 2147483002,
      background: "#111",
      borderRadius: 6,
      overflow: "hidden",
      boxShadow: "0 12px 40px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.14)"
    },
    children: [(0, n.jsxs)("div", {
      onPointerDown: f("move"),
      onPointerMove: m,
      onPointerUp: g,
      onPointerCancel: g,
      style: {
        height: 24,
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "0 6px 0 10px",
        background: "#2b2b2b",
        color: "rgba(255,255,255,0.8)",
        font: "11px ui-monospace, Menlo, monospace",
        cursor: o ? "grabbing" : "grab",
        userSelect: "none",
        touchAction: "none"
      },
      children: [(0, n.jsx)("span", {
        style: {
          flex: 1,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis"
        },
        children: "Website · W hides · click in to use it"
      }), (0, n.jsx)("button", {
        type: "button",
        "aria-label": "Close website window",
        onPointerDown: e => e.stopPropagation(),
        onClick: e,
        style: {
          all: "unset",
          cursor: "pointer",
          padding: "0 6px",
          fontSize: 14,
          lineHeight: "24px",
          color: "rgba(255,255,255,0.7)"
        },
        children: "×"
      })]
    }), (0, n.jsx)("div", {
      style: {
        position: "relative",
        width: i.w,
        height: h,
        overflow: "hidden"
      },
      children: (0, n.jsx)("iframe", {
        ref: c,
        src: d,
        title: "Website",
        style: {
          width: t.w,
          height: t.h,
          border: 0,
          transform: `scale(${p})`,
          transformOrigin: "0 0",
          pointerEvents: o ? "none" : "auto",
          background: "#fff"
        }
      })
    }), (0, n.jsx)("div", {
      "aria-hidden": true,
      onPointerDown: f("size"),
      onPointerMove: m,
      onPointerUp: g,
      onPointerCancel: g,
      style: {
        position: "absolute",
        right: 0,
        bottom: 0,
        width: 16,
        height: 16,
        cursor: "nwse-resize",
        touchAction: "none",
        background: "linear-gradient(135deg, transparent 50%, rgba(255,255,255,0.45) 50%, rgba(255,255,255,0.45) 60%, transparent 60%, transparent 72%, rgba(255,255,255,0.45) 72%, rgba(255,255,255,0.45) 82%, transparent 82%)"
      }
    })]
  });
};
let t_ = {
  x: new ee.cE(1, 0, 0),
  y: new ee.cE(0, 1, 0),
  z: new ee.cE(0, 0, 1)
};
let tF = {
  effX: 0,
  effY: 0,
  lastX: 0,
  lastY: 0,
  base: null,
  startWorld: new ee.cE(),
  angle: 0,
  lastAngle: 0
};
function tj(e) {
  return eS(tr.width, tr.height)[e] ?? null;
}
function tT() {
  let e = ej().website ? "website" : "page";
  if (em.undoTarget !== e) {
    em.undoTarget = e;
    em.undo = [];
    em.redo = [];
  }
}
function tA(e) {
  let t = em.selected;
  if (!t) {
    eb("Select something first — click it, or press Tab");
    return;
  }
  if (!(e === "grab" || e === "rotate" ? t !== "ambient" : eH(t))) {
    eb(e === "scale" ? `S scales light intensity — ${e6[t]} has G and R` : `${e6[t]} has no ${e === "grab" ? "position" : "direction"} — S scales it`);
    return;
  }
  if (!te(t, tF.startWorld)) {
    eb(`${e6[t]} isn't on screen in this state`);
    return;
  }
  tT();
  let r = e7();
  if (em.modal) {
    em.modal = {
      ...em.modal,
      mode: e,
      axis: null,
      startX: em.cursorX,
      startY: em.cursorY
    };
  } else {
    let n = em.hover;
    em.modal = {
      mode: e,
      axis: null,
      item: t,
      view: n,
      startX: em.cursorX,
      startY: em.cursorY,
      before: r
    };
  }
  tF.base = r;
  tF.effX = tF.lastX = em.cursorX;
  tF.effY = tF.lastY = em.cursorY;
  tF.angle = 0;
  tF.lastAngle = 0 / 0;
}
function tO() {
  let e = em.modal;
  if (e) {
    em.undo.push(e.before);
    if (em.undo.length > 100) {
      em.undo.shift();
    }
    em.redo = [];
    em.modal = null;
  }
}
function tD() {
  let e = em.modal;
  if (e) {
    e9(e.before);
    em.modal = null;
  }
}
function tB(e) {
  let t = em.modal;
  if (t) {
    t.axis = t.axis === e ? null : e;
    tz(false, false);
  }
}
function tz(e, t) {
  let r = em.modal;
  let n = tF.base;
  if (!r || !n) {
    return;
  }
  let a = em.cursorX - tF.lastX;
  let i = em.cursorY - tF.lastY;
  tF.lastX = em.cursorX;
  tF.lastY = em.cursorY;
  let l = e ? 0.1 : 1;
  tF.effX += a * l;
  tF.effY += i * l;
  let o = tj(r.view);
  let s = o && to(r.view, o);
  if (o && s) {
    if (r.mode === "grab") {
      let e = tF.startWorld;
      let a = ti(e, s, o);
      let i = a?.z ?? 0;
      let l = new ee.cE();
      if (r.axis) {
        let t = t_[r.axis];
        let n = (r, n) => {
          let a = tl(r, n, -1, s, o);
          let i = tl(r, n, 1, s, o).sub(a).normalize();
          let l = new ee.cE().subVectors(e, a);
          let u = t.dot(i);
          let c = 1 - u * u;
          if (c < 0.02) {
            return null;
          } else {
            return (u * i.dot(l) - t.dot(l)) / c;
          }
        };
        let a = n(r.startX, r.startY);
        let i = n(tF.effX, tF.effY);
        if (a != null && i != null) {
          l.copy(t).multiplyScalar(i - a);
        } else {
          l.copy(t).multiplyScalar(-(tF.effY - r.startY) * (100 / o.h));
        }
      } else {
        let e = tl(r.startX, r.startY, i, s, o);
        let t = tl(tF.effX, tF.effY, i, s, o);
        l.subVectors(t, e);
      }
      (function (e, t, r, n) {
        if (eH(e)) {
          (function (e, t, r, n) {
            let a = ez[e];
            if (!a) {
              return;
            }
            let i = t[eT().activeHomeStackLightsPreset().name];
            let l = n ? eY : e => e;
            let o = {
              [a.x]: l(i[a.x] + r.x),
              [a.y]: l(i[a.y] + r.y)
            };
            if (e !== "spot") {
              o[a.z] = l(i[a.z] + r.z);
            }
            eU(t, o);
          })(e, t.lights, r, n);
        } else {
          var a;
          let i;
          let l;
          a = t.poses;
          i = eJ(a, e);
          l = n ? e1 : e => e;
          e0(e, {
            ...i,
            x: l(i.x + r.x),
            y: l(i.y + r.y),
            z: l(i.z + r.z)
          });
        }
      })(r.item, n, l, t);
    } else if (r.mode === "rotate") {
      let e = tt(r.item, new ee.cE());
      let a = e && ti(e, s, o);
      if (!a) {
        return;
      }
      let i = Math.atan2(tF.effY - a.y, tF.effX - a.x);
      if (Number.isNaN(tF.lastAngle)) {
        tF.lastAngle = Math.atan2(r.startY - a.y, r.startX - a.x);
      }
      let l = i - tF.lastAngle;
      if (l > Math.PI) {
        l -= Math.PI * 2;
      }
      if (l < -Math.PI) {
        l += Math.PI * 2;
      }
      tF.angle += l;
      tF.lastAngle = i;
      let u = -tF.angle;
      if (t) {
        u = Math.PI / 36 * Math.round(u / (Math.PI / 36));
      }
      let c = s.getWorldDirection(new ee.cE()).negate();
      let d = c;
      if (r.axis && (d = t_[r.axis].clone()).dot(c) < 0) {
        d.negate();
      }
      (function (e, t, r, n) {
        if (eH(e)) {
          (function (e, t, r, n) {
            let a = t[eT().activeHomeStackLightsPreset().name];
            if (e === "spot") {
              return eU(t, {
                spotAngle: Math.max(0.02, Math.min(1.45, a.spotAngle - n * 0.25))
              });
            }
            let i = ez[e];
            if (i && e !== "ambient") {
              e$.set(a[i.x], a[i.y], a[i.z]).applyQuaternion(eV.setFromAxisAngle(r, n));
              eU(t, {
                [i.x]: e$.x,
                [i.y]: e$.y,
                [i.z]: e$.z
              });
            }
          })(e, t.lights, r, n);
        } else {
          var a;
          let i;
          a = t.poses;
          i = eJ(a, e);
          e5.setFromEuler(e4.set(i.rx * eK, i.ry * eK, i.rz * eK, "XYZ"));
          e5.premultiply(e2.setFromAxisAngle(r, n));
          e4.setFromQuaternion(e5, "XYZ");
          e0(e, {
            ...i,
            rx: e4.x / eK,
            ry: e4.y / eK,
            rz: e4.z / eK
          });
        }
      })(r.item, n, d, u);
    } else {
      var u;
      var c;
      var d;
      let e;
      let a;
      let i = ti(tF.startWorld, s, o);
      if (!i) {
        return;
      }
      let l = Math.max(40, Math.hypot(r.startX - i.x, r.startY - i.y));
      let p = Math.hypot(tF.effX - i.x, tF.effY - i.y) / l;
      if (t) {
        p = Math.max(0, Math.round(p * 10) / 10);
      }
      u = r.item;
      c = p;
      if (eH(u)) {
        d = n.lights;
        e = eN[u];
        a = d[eT().activeHomeStackLightsPreset().name];
        eU(d, {
          [e]: Math.max(0, a[e] * c)
        });
      }
    }
  }
}
function tN() {
  em.ortho.top = {
    center: [0, 0, -10],
    half: 55
  };
  em.ortho.front = {
    center: [0, 0, -10],
    half: 55
  };
  em.ortho.right = {
    center: [0, 0, -10],
    half: 55
  };
  em.persp = {
    target: [0, 0, -20],
    yaw: 0.65,
    pitch: 0.38,
    dist: 190,
    fov: 35,
    throughCamera: false
  };
  ew();
}
function tH() {
  em.maximized = em.maximized ? null : em.hover;
  ew();
}
function tX() {
  let e = em.persp;
  if (e.throughCamera) {
    if (tr.siteCamera) {
      eP(tr.siteCamera);
    }
  } else {
    e.throughCamera = true;
  }
  ew();
}
function tW() {
  if (em.persp.throughCamera && tr.siteCamera) {
    eP(tr.siteCamera);
  }
}
function tU(e, t) {
  tW();
  let r = em.persp;
  r.yaw -= e * 0.006;
  r.pitch = Math.max(-1.5, Math.min(1.5, r.pitch + t * 0.006));
}
function tY(e, t, r) {
  let n = tj(e);
  let a = n && to(e, n);
  if (!n || !a) {
    return;
  }
  let i = new ee.cE().setFromMatrixColumn(a.matrixWorld, 0);
  let l = new ee.cE().setFromMatrixColumn(a.matrixWorld, 1);
  if (e === "persp") {
    tW();
    let e = em.persp;
    let a = e.dist * 2 * Math.tan(e.fov * Math.PI / 360) / n.h;
    let o = new ee.cE().fromArray(e.target).addScaledVector(i, -t * a).addScaledVector(l, r * a);
    e.target = [o.x, o.y, o.z];
    return;
  }
  let o = em.ortho[e];
  let s = o.half * 2 / n.h;
  let u = new ee.cE().fromArray(o.center).addScaledVector(i, -t * s).addScaledVector(l, r * s);
  o.center = [u.x, u.y, u.z];
}
const _x26 = () => {
  let [e, t] = (0, a.useState)(false);
  let [r, l] = (0, a.useState)(true);
  let o = (e = !em.website.open) => {
    em.website.open = e;
    ew();
    l(e);
  };
  let s = (0, a.useSyncExternalStore)(ex, ev, () => false);
  let [u, c] = (0, a.useState)(null);
  (0, a.useEffect)(() => {
    if (window.parent !== window && new URLSearchParams(window.location.search).has(eI)) {
      let e;
      (e = window).__pressSceneBridge = {
        C: i,
        THREE: eL,
        handle: () => e_
      };
      return () => {
        delete e.__pressSceneBridge;
      };
    }
    let e = tC() || true;
    t(e);
    l(em.website.open);
    if (e) {
      window.__fourUp = em;
    }
    if (e && eM()) {
      ey(true);
    }
    return () => ey(false, false);
  }, []);
  let d = (0, a.useCallback)(e => {
    tr.keyStrip = "click/Tab select · G grab · R rotate · S scale · ⌘Z undo · 0 camera view · W website · ` or Ctrl+Space maximize · Home reset views · wheel orbit/pan · pinch zoom · 4 / Esc exit";
    tr.ctx = e?.getContext("2d") ?? null;
  }, []);
  tP(e, [{
    key: "4",
    passThrough: true,
    run: e => {
      if (!e.repeat) {
        tD();
        ey(!em.active);
      }
    }
  }]);
  let p = e => t => {
    if (!t.repeat) {
      e();
    }
  };
  tP(e && s, [{
    key: "g",
    run: p(() => tA("grab"))
  }, {
    key: "r",
    run: p(() => tA("rotate"))
  }, {
    key: "s",
    run: p(() => tA("scale"))
  }, {
    key: "x",
    run: () => tB("x")
  }, {
    key: "y",
    run: () => tB("y")
  }, {
    key: "z",
    run: () => tB("z")
  }, {
    key: "Enter",
    run: tO
  }, {
    key: "Escape",
    run: () => {
      if (em.modal) {
        tD();
      } else if (em.selected) {
        em.selected = null;
        ew();
      } else {
        ey(false);
      }
    }
  }, {
    key: "Tab",
    run: e => {
      var t;
      let r;
      return !em.modal && (t = e.shiftKey ? -1 : 1, r = em.selected ? e8.indexOf(em.selected) : -1, void (em.selected = e8[(r + t + e8.length) % e8.length], ew()));
    }
  }, {
    key: "z",
    mods: {
      meta: true
    },
    run: e => !em.modal && (e.shiftKey ? function () {
      tT();
      let e = em.redo.pop();
      if (!e) {
        return eb("Nothing to redo");
      }
      em.undo.push(e7());
      e9(e);
    }() : function () {
      tT();
      let e = em.undo.pop();
      if (!e) {
        return eb("Nothing to undo");
      }
      em.redo.push(e7());
      e9(e);
    }())
  }, {
    key: "0",
    run: tX
  }, {
    key: "`",
    run: tH
  }, {
    key: " ",
    mods: {
      ctrl: true
    },
    run: tH
  }, {
    key: "Home",
    run: tN
  }, {
    key: "w",
    run: () => o()
  }]);
  (0, a.useEffect)(() => {
    if (!s || !u) {
      return;
    }
    let e = null;
    let t = t => {
      let r;
      r = tr.canvasRect;
      let {
        x: n,
        y: a
      } = {
        x: t.clientX - (r?.left ?? 0),
        y: t.clientY - (r?.top ?? 0)
      };
      em.cursorX = n;
      em.cursorY = a;
      if (!em.modal && !e) {
        em.hover = eR(n, a, tr.width, tr.height) ?? em.hover;
      }
    };
    let r = r => {
      r.stopPropagation();
      t(r);
      if (em.modal) {
        tz(r.shiftKey, r.ctrlKey);
      } else if (e) {
        let t = em.cursorX - e.x;
        let r = em.cursorY - e.y;
        e.x = em.cursorX;
        e.y = em.cursorY;
        if (e.view !== "persp" || e.shift) {
          tY(e.view, t, r);
        } else {
          tU(t, r);
        }
      }
    };
    let n = r => {
      if (document.activeElement instanceof HTMLIFrameElement) {
        document.activeElement.blur();
      }
      r.stopPropagation();
      r.preventDefault();
      t(r);
      if (em.modal) {
        if (r.button === 2) {
          tD();
        } else {
          tO();
        }
        return;
      }
      if (r.button === 1 || r.button === 0 && r.altKey) {
        e = {
          button: r.button,
          shift: r.shiftKey,
          view: em.hover,
          x: em.cursorX,
          y: em.cursorY
        };
        u.setPointerCapture(r.pointerId);
        return;
      }
      if (r.button === 0) {
        let e = tj(em.hover);
        em.selected = e ? function (e, t, r, n) {
          let a = to(e, n);
          if (!a) {
            return null;
          }
          let i = null;
          let l = 24;
          for (let e of e8) {
            let o = te(e, ta);
            let s = o && ti(o, a, n);
            if (!s) {
              continue;
            }
            let u = Math.hypot(s.x - t, s.y - r);
            if (u < l) {
              l = u;
              i = e;
            }
          }
          return i;
        }(em.hover, em.cursorX, em.cursorY, e) : null;
        ew();
      }
    };
    let a = t => {
      t.stopPropagation();
      if (e) {
        e = null;
        ew();
      }
    };
    let i = e => {
      e.preventDefault();
      e.stopPropagation();
      t(e);
      if (em.modal) {
        return;
      }
      let r = em.hover;
      if (e.ctrlKey) {
        (function (e, t, r, n) {
          if (e === "persp") {
            tW();
            em.persp.dist = Math.max(5, Math.min(3000, em.persp.dist * t));
            return;
          }
          let a = tj(e);
          let i = a && to(e, a);
          if (!a || !i) {
            return;
          }
          let l = em.ortho[e];
          let o = tl(r, n, 0, i, a);
          let s = new ee.cE().fromArray(l.center);
          let u = i.getWorldDirection(new ee.cE());
          o.addScaledVector(u, s.clone().sub(o).dot(u));
          l.half = Math.max(2, Math.min(2000, l.half * t));
          s.sub(o).multiplyScalar(t).add(o);
          l.center = [s.x, s.y, s.z];
        })(r, Math.exp(e.deltaY * 0.01), em.cursorX, em.cursorY);
      } else if (r !== "persp" || e.shiftKey) {
        tY(r, -e.deltaX, -e.deltaY);
      } else {
        tU(e.deltaX, e.deltaY);
      }
      ew();
    };
    let l = e => {
      e.stopPropagation();
      e.preventDefault();
    };
    u.addEventListener("pointermove", r);
    u.addEventListener("pointerdown", n);
    u.addEventListener("pointerup", a);
    u.addEventListener("wheel", i, {
      passive: false
    });
    u.addEventListener("contextmenu", l);
    u.addEventListener("click", l);
    return () => {
      u.removeEventListener("pointermove", r);
      u.removeEventListener("pointerdown", n);
      u.removeEventListener("pointerup", a);
      u.removeEventListener("wheel", i);
      u.removeEventListener("contextmenu", l);
      u.removeEventListener("click", l);
    };
  }, [s, u]);
  if (e && s && typeof document !== "undefined") {
    return (0, tR.createPortal)((0, n.jsxs)(n.Fragment, {
      children: [(0, n.jsxs)("div", {
        ref: c,
        "data-four-up-layer": "",
        style: {
          position: "fixed",
          inset: 0,
          zIndex: 2147483001,
          cursor: "crosshair",
          touchAction: "none",
          overscrollBehavior: "none"
        },
        children: [(0, n.jsx)("canvas", {
          ref: ty,
          style: {
            position: "fixed",
            left: 0,
            top: 0,
            width: "100vw",
            height: "100vh",
            pointerEvents: "none",
            display: "none"
          }
        }), (0, n.jsx)("canvas", {
          ref: d,
          style: {
            position: "fixed",
            left: 0,
            top: 0,
            width: "100vw",
            height: "100vh",
            pointerEvents: "none"
          }
        })]
      }), r && (0, n.jsx)(tI, {
        onClose: () => o(false)
      })]
    }), document.body);
  } else {
    return null;
  }
};
Object.defineProperties(m5288, {
  f: {
    enumerable: true,
    get: () => _x26
  }
});
var tV = m76489;
let t$ = {
  current: new Map()
};
if (typeof globalThis !== "undefined") {
  globalThis.__bookMaterialOverrideLiveRef = t$;
}
let tG = {
  shininess: [0, 36, 0.1],
  reflectiveness: [0, 2.4, 0.01],
  bumpScaleBase: [0, 0.18, 0.001],
  bumpScaleCustom: [0, 0.75, 0.001],
  foilSpecular: [-0.9, 3, 0.01],
  foilDetail: [0, 12, 0.1],
  foilOpacity: [-3, 4.5, 0.01],
  glossSpecular: [0, 1.8, 0.01],
  glossOpacity: [0, 0.15, 0.001],
  diffuseR: [0, 1, 0.01],
  diffuseG: [0, 1, 0.01],
  diffuseB: [0, 1, 0.01]
};
function tK(e) {
  let t = e.material.material;
  return {
    shininess: t.shininess,
    reflectiveness: t.reflectiveness,
    bumpScaleBase: t.bumpScaleBase,
    bumpScaleCustom: t.bumpScaleCustom,
    foilSpecular: t.foilSpecular,
    foilDetail: t.foilDetail,
    foilOpacity: t.foilOpacity,
    glossSpecular: t.glossSpecular ?? 0,
    glossOpacity: t.glossOpacity ?? 0,
    diffuseR: t.diffuseBaseColor[0],
    diffuseG: t.diffuseBaseColor[1],
    diffuseB: t.diffuseBaseColor[2]
  };
}
let tZ = {
  display: "flex",
  alignItems: "center",
  gap: 4,
  margin: "2px 0"
};
let tq = {
  minWidth: 90,
  fontSize: 10,
  opacity: 0.7
};
let tQ = {
  flex: 1,
  minWidth: 50
};
let tJ = {
  minWidth: 38,
  textAlign: "right",
  fontSize: 10,
  opacity: 0.7
};
let t0 = ({
  bookConfig: e
}) => {
  let [t, r] = (0, a.useState)(() => tK(e));
  let i = (0, a.useRef)(e.id);
  (0, a.useEffect)(() => {
    r(tK(e));
    if (i.current !== e.id) {
      t$.current.delete(i.current);
      i.current = e.id;
      (0, tV.J)();
    }
  }, [e.id]);
  let l = (0, a.useCallback)((t, n) => {
    r(r => {
      let a = {
        ...r,
        [t]: n
      };
      let i = t$.current;
      let l = i.get(e.id) ?? {};
      l[t] = n;
      if (t === "diffuseR" || t === "diffuseG" || t === "diffuseB") {
        l.diffuseR = t === "diffuseR" ? n : a.diffuseR ?? r.diffuseR;
        l.diffuseG = t === "diffuseG" ? n : a.diffuseG ?? r.diffuseG;
        l.diffuseB = t === "diffuseB" ? n : a.diffuseB ?? r.diffuseB;
      }
      i.set(e.id, l);
      (0, tV.J)();
      return a;
    });
  }, [e.id]);
  return (0, n.jsx)(f.f, {
    title: `Material: ${e.material.title}`,
    placement: "bottom-right",
    panelWidthPx: 300,
    initialHeightEstimatePx: 420,
    children: (0, n.jsx)("div", {
      style: {
        padding: "8px 12px",
        fontFamily: "monospace",
        fontSize: 11,
        color: "#f7f7ef"
      },
      children: Object.keys(tG).map(e => {
        let [r, a, i] = tG[e];
        return (0, n.jsxs)("div", {
          style: tZ,
          children: [(0, n.jsx)("span", {
            style: tq,
            children: e
          }), (0, n.jsx)("input", {
            type: "range",
            min: r,
            max: a,
            step: i,
            value: t[e],
            style: tQ,
            onChange: t => l(e, +t.target.value)
          }), (0, n.jsx)("span", {
            style: tJ,
            children: t[e].toFixed(3)
          })]
        }, e);
      })
    })
  });
};
let t1 = e => !!e && typeof e == "object" && !Array.isArray(e);
function t2(e, t) {
  if (e === t) {
    return true;
  }
  if (Array.isArray(e) && Array.isArray(t)) {
    return e.length === t.length && e.every((e, r) => t2(e, t[r]));
  }
  if (t1(e) && t1(t)) {
    let r = Object.keys(e);
    return r.length === Object.keys(t).length && r.every(r => r in t && t2(e[r], t[r]));
  }
  return false;
}
var t5 = m48585;
var t4 = m99891;
let t3 = {
  current: new Map()
};
if (typeof globalThis !== "undefined") {
  globalThis.__bookTextureOverrideLiveRef = t3;
}
let t8 = {
  diffuse: "diffuseMapCustom",
  foil: "foilMap",
  gloss: "glossMap",
  bump: "bumpMapCustom"
};
let t6 = new ee.H5();
let t7 = null;
function t9(e, t) {
  let r = t3.current;
  let n = {
    ...(r.get(e) ?? {})
  };
  for (let [e, r] of Object.entries(t)) {
    let t = n[e];
    if (r) {
      n[e] = r;
    } else {
      delete n[e];
    }
    if (t && t !== r && t.userData.coverMapsOwned) {
      setTimeout(() => t.dispose(), 500);
    }
  }
  if (Object.keys(n).length) {
    r.set(e, n);
  } else {
    r.delete(e);
  }
}
var re = m77368;
let rt = (e, t, r, n, a) => ({
  key: e,
  label: t,
  min: r,
  max: n,
  step: a
});
let rr = [{
  id: "surface",
  label: "surface",
  slots: [rt("shininess", "shininess", 0, 36, 0.1), rt("reflectiveness", "reflectiveness", 0, 2.4, 0.01), rt("bumpScaleBase", "bump · grain", 0, 0.18, 0.001), rt("bumpScaleCustom", "bump · art", 0, 0.75, 0.001)]
}, {
  id: "cloth",
  label: "cloth",
  slots: [rt("clothGloss", "gloss", 0, 1.5, 0.01), rt("clothSheen", "sheen", 0, 2, 0.01), rt("clothWeave", "weave shadow", 0, 0.8, 0.01), rt("clothFibre", "fibre", 0, 0.25, 0.001)]
}, {
  id: "foil",
  label: "foil",
  slots: [rt("foilOpacity", "opacity", -3, 4.5, 0.01), rt("foilSpecular", "specular", -0.9, 3, 0.01), rt("foilDetail", "detail", 0, 12, 0.1), rt("foilOffset", "offset", 0, 6.28, 0.01), rt("foilSilver", "silver", 0, 1, 0.01)]
}, {
  id: "gloss",
  label: "gloss",
  slots: [rt("glossOpacity", "gloss opacity", 0, 0.15, 0.001), rt("glossSpecular", "gloss specular", 0, 1.8, 0.01), rt("glitterOpacity", "glitter opacity", 0, 1, 0.01)]
}, {
  id: "colour",
  label: "colour",
  slots: [rt("diffuseR", "base R", 0, 1, 0.001), rt("diffuseG", "base G", 0, 1, 0.001), rt("diffuseB", "base B", 0, 1, 0.001)]
}, {
  id: "plates",
  label: "plates",
  slots: []
}];
let rn = rr.flatMap(e => e.slots.filter(e => "key" in e));
let ra = ["diffuseR", "diffuseG", "diffuseB"];
function ri(e) {
  let t = (0, re.f)(e);
  return {
    shininess: e.shininess,
    reflectiveness: e.reflectiveness,
    bumpScaleBase: e.bumpScaleBase,
    bumpScaleCustom: e.bumpScaleCustom,
    foilOpacity: e.foilOpacity,
    foilSpecular: e.foilSpecular,
    foilDetail: e.foilDetail,
    foilOffset: e.foilOffset ?? 0,
    foilSilver: e.foilSilver ?? 0,
    glossOpacity: e.glossOpacity ?? 0,
    glossSpecular: e.glossSpecular ?? 0,
    glitterOpacity: e.glitterOpacity ?? 0,
    clothGloss: t.gloss,
    clothSheen: t.sheen,
    clothWeave: t.weave,
    clothFibre: t.fibre,
    diffuseR: e.diffuseBaseColor[0],
    diffuseG: e.diffuseBaseColor[1],
    diffuseB: e.diffuseBaseColor[2]
  };
}
let rl = e => Math.round(e * 10000) / 10000;
let ro = (e, t) => Math.abs(e - t) > 1e-9;
function rs(e, t) {
  let r = {};
  for (let n of rn) {
    if (!ra.includes(n.key) && ro(e[n.key], t[n.key])) {
      r[n.key] = rl(e[n.key]);
    }
  }
  if (ra.some(r => ro(e[r], t[r]))) {
    r.diffuseBaseColor = ra.map(t => rl(e[t]));
  }
  return r;
}
let ru = ["diffuse", "foil", "gloss", "bump"];
let rc = {
  diffuse: "diffuseMapCustom",
  foil: "foilMap",
  gloss: "glossMap",
  bump: "bumpMapCustom"
};
let rd = {
  foil: "shared_foil_none",
  gloss: "shared_diffuse_none"
};
let rp = [["paper", "shared_bump_paper"], ["buckram", "shared_bump_buckram"], ["cardboard", "shared_bump_cardboard"], ["none", "shared_bump_none"]];
let rh = new Map();
let rf = new Map();
function rm(e, t) {
  let r = {};
  let n = rf.get(e);
  if (n && n !== t.bumpMapBase) {
    r.bumpMapBase = n;
  }
  let a = rh.get(e);
  if (a) {
    for (let e of ru) {
      let n = rc[e];
      let i = `${a.code}_${e}`;
      let l = a.kinds.includes(e) ? i : t[n] === i ? rd[e] : undefined;
      if (l && l !== t[n]) {
        r[n] = l;
      }
    }
  }
  return r;
}
let rg = "press_material_panel_v1";
let rx = "press_material_panel_pos_v2";
let rv = {
  corner: {
    dx: 0,
    bottom: 17
  },
  book: {
    dx: 0,
    bottom: 17
  }
};
let ry = "ease-in-out";
let rb = ({
  books: e,
  bookIndex: t
}) => {
  let [r, l] = (0, a.useState)(false);
  let [o, s] = (0, a.useState)(false);
  let [u, c] = (0, a.useState)("surface");
  let [d, p] = (0, a.useState)(null);
  let [, h] = (0, a.useState)(0);
  let f = (0, a.useCallback)(() => h(e => e + 1), []);
  let {
    panelRef: m,
    style: g,
    handle: x,
    coverflowIndex: v
  } = function (e) {
    let t = (0, a.useRef)(null);
    let [r, n] = (0, a.useState)(rv);
    let [l, o] = (0, a.useState)("corner");
    let [s, u] = (0, a.useState)(null);
    let [c, d] = (0, a.useState)({
      vw: 0,
      vh: 0,
      w: 420,
      h: 300
    });
    let [p, h] = (0, a.useState)(null);
    let [f, m] = (0, a.useState)(false);
    (0, a.useEffect)(() => n(function () {
      try {
        let e = JSON.parse(window.localStorage.getItem(rx) ?? "null");
        let t = e => !!e && Number.isFinite(e.dx) && Number.isFinite(e.bottom);
        if (e) {
          return {
            corner: t(e.corner) ? e.corner : rv.corner,
            book: t(e.book) ? e.book : rv.book
          };
        }
      } catch {}
      return rv;
    }()), []);
    let g = e => {
      try {
        window.localStorage.setItem(rx, JSON.stringify(e));
      } catch {}
    };
    (0, a.useEffect)(() => {
      if (!e) {
        return;
      }
      let r = 0;
      let n = "";
      let a = () => {
        r = requestAnimationFrame(a);
        let e = i.bookPoseStateLiveRef.current;
        let l = i.spineSelectedSettledLiveRef.current;
        let s = e.state === "coverflow" && e.activeIndex >= 0;
        h(s ? e.activeIndex : null);
        let c = s && l.valid && l.to === e.activeIndex ? "book" : "corner";
        let p = window.innerWidth;
        let f = window.innerHeight;
        let m = t.current?.offsetWidth ?? 420;
        let g = t.current?.offsetHeight ?? 300;
        let x = `${c}|${c === "book" ? l.nonce : ""}|${p}|${f}|${m}|${g}`;
        if (x !== n) {
          n = x;
          o(c);
          d({
            vw: p,
            vh: f,
            w: m,
            h: g
          });
          if (c === "corner") {
            u(p - 17 - m);
          } else {
            let e = l.rightPx + 24;
            let t = l.leftPx - 24 - m;
            let r = e + m <= p - 17;
            let n = p - l.rightPx >= l.leftPx;
            u(r || !(t >= 17) && n ? Math.min(e, p - 17 - m) : Math.max(t, 17));
          }
        }
      };
      r = requestAnimationFrame(a);
      return () => cancelAnimationFrame(r);
    }, [e]);
    let x = e => Math.round(Math.min(Math.max(0, e), Math.max(0, c.vw - c.w)));
    let v = e => Math.round(Math.min(Math.max(0, e), Math.max(0, c.vh - c.h)));
    let y = s != null && c.vw >= 900;
    let b = r[l];
    return {
      panelRef: t,
      style: y ? {
        left: x((s ?? 0) + b.dx),
        right: "auto",
        bottom: v(b.bottom),
        transition: f ? "none" : `left 1000ms ${ry}, bottom 1000ms ${ry}`
      } : undefined,
      handle: {
        onPointerDown: e => {
          if (e.button !== 0 || !y || e.target.closest("button, input, select")) {
            return;
          }
          e.preventDefault();
          let t = e.currentTarget;
          let a = s ?? 0;
          let i = {
            x: e.clientX,
            y: e.clientY,
            ...r[l]
          };
          let o = r;
          t.setPointerCapture(e.pointerId);
          m(true);
          let u = e => {
            e.stopPropagation();
            let t = x(a + i.dx + (e.clientX - i.x));
            n(o = {
              ...o,
              [l]: {
                dx: t - a,
                bottom: v(i.bottom - (e.clientY - i.y))
              }
            });
          };
          let c = e => {
            e.stopPropagation();
            t.removeEventListener("pointermove", u);
            t.removeEventListener("pointerup", c);
            t.removeEventListener("pointercancel", c);
            m(false);
            g(o);
          };
          t.addEventListener("pointermove", u);
          t.addEventListener("pointerup", c);
          t.addEventListener("pointercancel", c);
        },
        onDoubleClick: () => {
          let e = {
            ...r,
            [l]: rv[l]
          };
          n(e);
          g(e);
        }
      },
      coverflowIndex: p
    };
  }(o);
  let y = e[v ?? t];
  let b = (0, a.useRef)(null);
  (0, a.useEffect)(() => {
    let e = tC();
    l(e);
    if (!e) {
      return;
    }
    let t = function () {
      try {
        let e = JSON.parse(window.sessionStorage.getItem(rg) ?? "null");
        if (e && rr.some(t => t.id === e.cluster)) {
          return {
            open: !!e.open,
            cluster: e.cluster
          };
        }
      } catch {}
      return {
        open: false,
        cluster: "surface"
      };
    }();
    s(t.open);
    c(t.cluster);
  }, []);
  (0, a.useEffect)(() => {
    if (r) {
      (function (e, t) {
        try {
          window.sessionStorage.setItem(rg, JSON.stringify({
            open: e,
            cluster: t
          }));
        } catch {}
      })(o, u);
    }
  }, [r, o, u]);
  let w = y?.material.id ?? "";
  let M = y?.material.material;
  let [S, R] = (0, a.useState)(null);
  let [k, E] = (0, a.useState)(null);
  (0, a.useEffect)(() => {
    if (M) {
      R(ri(M));
      E(function (e, t) {
        let r = ri(t);
        let n = t$.current.get(e);
        if (n) {
          for (let e of rn) {
            if (typeof n[e.key] == "number") {
              r[e.key] = n[e.key];
            }
          }
        }
        return r;
      }(w, M));
    }
  }, [w, M]);
  let C = (0, a.useCallback)((e, t = 2600) => {
    p(e);
    if (b.current) {
      clearTimeout(b.current);
    }
    b.current = setTimeout(() => p(null), t);
  }, []);
  let P = (0, a.useCallback)(e => {
    if (!w) {
      return;
    }
    E(t => t ? {
      ...t,
      ...e
    } : t);
    let t = t$.current;
    t.set(w, {
      ...(t.get(w) ?? {}),
      ...e
    });
    (0, tV.J)();
  }, [w]);
  let L = (0, a.useCallback)(() => {
    if (w && M) {
      t$.current.delete(w);
      rf.delete(w);
      t9(w, {
        bumpMapBase: null
      });
      f();
      (0, tV.J)();
      E(ri(M));
      C("Back to BookMaterials.ts");
    }
  }, [w, M, C, f]);
  let I = (0, a.useCallback)(async () => {
    if (!k || !S || !y) {
      return;
    }
    let e = {
      ...rs(k, S),
      ...rm(w, y.material.material)
    };
    let t = Object.keys(e);
    if (!t.length) {
      return C("Nothing differs from BookMaterials.ts");
    }
    try {
      let r = await fetch("/api/dev/book-material", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          id: w,
          fields: e
        })
      });
      if (r.ok) {
        let e = await r.json();
        return C(e.changed ? `Saved ${t.join(", ")} → BookMaterials.ts` : "Source already matches", 3600);
      }
      if (r.status !== 404) {
        let e = await r.json().catch(() => ({}));
        return C(`Save refused: ${e.error ?? r.status}`, 4000);
      }
    } catch {}
    let r = `// ${y.material.title} — id: "${w}", material: {
${Object.entries(e).map(([e, t]) => `      ${e}: ${Array.isArray(t) ? `[${t.join(", ")}]` : typeof t == "string" ? JSON.stringify(t) : t},`).join("\n")}`;
    try {
      await navigator.clipboard.writeText(r);
      C("No dev server — copied the changed values to the clipboard", 3600);
    } catch {
      console.info("[material panel]\n" + r);
      C("No dev server — values logged to the console", 3600);
    }
  }, [k, S, y, w, C]);
  tP(r, [{
    key: "c",
    mods: {
      shift: true
    },
    run: e => {
      if (!e.repeat) {
        s(e => !e);
      }
    }
  }]);
  tP(r && o, [{
    key: "s",
    mods: {
      meta: true
    },
    run: () => void I()
  }, {
    key: "s",
    mods: {
      ctrl: true
    },
    run: () => void I()
  }, {
    key: "Escape",
    run: () => s(false)
  }]);
  if (!r || !o || !y || !k || !S || typeof document === "undefined") {
    return null;
  }
  let {
    palette: _,
    title: F
  } = y.material;
  let j = rr.find(e => e.id === u) ?? rr[0];
  let T = Object.keys(rs(k, S)).length + Object.keys(rm(w, y.material.material)).length;
  return (0, tR.createPortal)((0, n.jsxs)(rL, {
    ref: m,
    style: {
      background: _.backgroundColor,
      color: _.color,
      ...g
    },
    "data-material-panel": "",
    onPointerDown: e => e.stopPropagation(),
    onClick: e => e.stopPropagation(),
    onWheel: e => e.stopPropagation(),
    onKeyDown: e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        I();
      } else if (e.key === "Escape") {
        s(false);
      }
      e.stopPropagation();
    },
    children: [(0, n.jsxs)(rI, {
      ...x,
      title: "Drag to move · double-click to send back to the corner",
      children: [(0, n.jsx)(r_, {
        children: F
      }), (0, n.jsx)(rF, {
        children: T ? `${T} unsaved` : "saved"
      })]
    }), (0, n.jsx)(rT, {
      role: "tablist",
      children: rr.map(e => (0, n.jsxs)(rj, {
        type: "button",
        role: "tab",
        "aria-selected": e.id === u,
        "data-active": e.id === u || undefined,
        onClick: () => c(e.id),
        children: [(0, n.jsx)("span", {
          "aria-hidden": true,
          children: "["
        }), e.label, (0, n.jsx)("span", {
          "aria-hidden": true,
          children: "]"
        })]
      }, e.id))
    }), u === "plates" ? (0, n.jsx)(rC, {
      id: w,
      material: y.material.material,
      onTextures: f,
      flash: C
    }, w) : (0, n.jsx)(rA, {
      children: [0, 1, 2, 3].map(e => {
        let t = j.slots[e];
        if (t) {
          if ("key" in t) {
            return (0, n.jsx)(rw, {
              param: t,
              value: k[t.key],
              source: S[t.key],
              onChange: e => P({
                [t.key]: e
              })
            }, t.key);
          } else {
            return (0, n.jsxs)(rO, {
              "data-stub": "",
              children: [(0, n.jsx)(rD, {
                children: t.stub
              }), (0, n.jsx)(rF, {
                children: t.note
              })]
            }, e);
          }
        } else {
          return (0, n.jsx)(rO, {
            "aria-hidden": true
          }, e);
        }
      })
    }), u === "colour" && (0, n.jsx)(rX, {
      style: {
        background: `rgb(${ra.map(e => Math.round(k[e] * 255)).join(",")})`
      },
      title: "diffuseBaseColor (shows where the diffuse is pure black)"
    }), (0, n.jsxs)(rW, {
      children: [(0, n.jsxs)(rj, {
        type: "button",
        onClick: L,
        disabled: !T && !t$.current.has(w),
        children: [(0, n.jsx)("span", {
          "aria-hidden": true,
          children: "["
        }), "reset", (0, n.jsx)("span", {
          "aria-hidden": true,
          children: "]"
        })]
      }), (0, n.jsxs)(rj, {
        type: "button",
        onClick: () => void I(),
        children: [(0, n.jsx)("span", {
          "aria-hidden": true,
          children: "["
        }), "⌘S save", (0, n.jsx)("span", {
          "aria-hidden": true,
          children: "]"
        })]
      }), (0, n.jsx)(rU, {
        children: d
      }), (0, n.jsxs)(rj, {
        type: "button",
        onClick: () => s(false),
        "aria-label": "Close material panel",
        "data-edge": "end",
        children: [(0, n.jsx)("span", {
          "aria-hidden": true,
          children: "["
        }), "X", (0, n.jsx)("span", {
          "aria-hidden": true,
          children: "]"
        })]
      })]
    })]
  }), document.body);
};
let rw = ({
  param: e,
  value: t,
  source: r,
  onChange: i
}) => {
  let l = Math.min(e.min, r);
  let o = Math.max(e.max, r);
  let s = o > l ? (r - l) / (o - l) : 0;
  let [u, c] = (0, a.useState)(null);
  return (0, n.jsxs)(rO, {
    "data-changed": ro(t, r) || undefined,
    children: [(0, n.jsx)(rD, {
      title: "Double-click to put back the saved value",
      onDoubleClick: () => i(r),
      children: e.label
    }), (0, n.jsxs)(rB, {
      children: [(0, n.jsx)(rz, {
        style: {
          left: `calc(${rP / 2}px + (100% - ${rP}px) * ${s})`
        },
        title: `saved: ${r}`
      }), (0, n.jsx)(rN, {
        type: "range",
        min: l,
        max: o,
        step: e.step,
        value: t,
        onChange: e => i(+e.target.value),
        "aria-label": e.label
      })]
    }), (0, n.jsx)(rH, {
      value: u ?? t.toFixed(Math.max(0, Math.ceil(-Math.log10(e.step) - 1e-9))),
      onChange: e => c(e.target.value),
      onFocus: e => e.target.select(),
      onBlur: () => {
        let e = u == null ? 0 / 0 : Number(u);
        if (Number.isFinite(e)) {
          i(e);
        }
        c(null);
      },
      onKeyDown: e => {
        if (e.key === "Enter") {
          e.target.blur();
        }
      },
      inputMode: "decimal",
      "aria-label": `${e.label} value`
    })]
  });
};
let rM = [["paint", "paint"], ["foil", "foil"], ["gloss", "gloss"], ["bumpFoil", "bump"], ["deboss", "deboss"]];
let rS = e => e.replace(/^-/, "").replace(/\+fill$/, "");
function rR(e, t) {
  if (t !== "bumpFoil" || Array.isArray(e.bumpFoil)) {
    if (Array.isArray(e[t])) {
      return e[t];
    } else {
      return [];
    }
  } else {
    return [...(e.foil ?? []), ...(e.gloss ?? [])].filter(e => !e.startsWith("-"));
  }
}
let rk = [{
  k: "hue",
  label: "hue",
  min: -180,
  max: 180,
  step: 1,
  dflt: 0
}, {
  k: "sat",
  label: "sat",
  min: 0,
  max: 2,
  step: 0.01,
  dflt: 1
}, {
  k: "bright",
  label: "bright",
  min: 0,
  max: 2,
  step: 0.01,
  dflt: 1
}, {
  k: "contrast",
  label: "contrast",
  min: 0,
  max: 2,
  step: 0.01,
  dflt: 1
}, {
  k: "blur",
  label: "blur",
  min: 0,
  max: 40,
  step: 0.5,
  dflt: 0
}];
let rE = [{
  k: "base",
  label: "level · base",
  min: 0,
  max: 255,
  step: 1,
  dflt: 128
}, {
  k: "foil",
  label: "level · foil",
  min: 0,
  max: 255,
  step: 1,
  dflt: 48
}, {
  k: "deboss",
  label: "level · deboss",
  min: 0,
  max: 255,
  step: 1,
  dflt: 10
}, {
  k: "debossDepth",
  label: "deboss depth",
  min: 0,
  max: 128,
  step: 1,
  dflt: 40
}, {
  k: "debossPillow",
  label: "deboss pillow",
  min: 0,
  max: 8,
  step: 0.1,
  dflt: 0
}, {
  k: "debossWeight",
  label: "deboss weight",
  min: 0,
  max: 3,
  step: 0.1,
  dflt: 0
}, {
  k: "blur",
  label: "bump blur",
  min: 0,
  max: 4,
  step: 0.1,
  dflt: 1
}, {
  k: "threshold",
  label: "threshold",
  min: 1,
  max: 254,
  step: 1,
  dflt: 128
}, {
  k: "debossTint",
  label: "deboss tint",
  min: 0,
  max: 1,
  step: 0.01,
  dflt: 0.12
}];
let rC = ({
  id: e,
  material: t,
  onTextures: r,
  flash: i
}) => {
  let l = function (e, t) {
    for (let e of [t.diffuseMapCustom, t.bumpMapCustom, t.foilMap, t.glossMap]) {
      let t = e && /^([A-Z0-9]+)_(diffuse|bump|depth|foil|gloss)$/.exec(e);
      if (t) {
        return t[1];
      }
    }
    return e.toUpperCase().replace(/[^A-Z0-9_]/g, "");
  }(e, t);
  let [o, s] = (0, a.useState)("plates");
  let [u, c] = (0, a.useState)(null);
  let [d, p] = (0, a.useState)(null);
  let [h, f] = (0, a.useState)(null);
  let [m, g] = (0, a.useState)(false);
  let x = (0, a.useRef)(null);
  let v = (0, a.useRef)(null);
  let y = (0, a.useRef)(null);
  let b = (0, a.useRef)(false);
  let w = (0, a.useRef)(null);
  (0, a.useEffect)(() => {
    let e = true;
    fetch(`/api/dev/cover-maps?code=${l}`).then(async t => {
      let r = await t.json().catch(() => ({}));
      if (e) {
        if (!t.ok) {
          return p(r.error ?? `HTTP ${t.status}`);
        }
        c(r);
        f(r.mapping);
        x.current = r.mapping;
        v.current = r.mapping;
      }
    }).catch(() => e && p("needs the dev server"));
    return () => {
      e = false;
      if (w.current) {
        clearTimeout(w.current);
      }
    };
  }, [l]);
  let M = (0, a.useCallback)(async () => {
    let t = y.current;
    if (!b.current && t) {
      y.current = null;
      b.current = true;
      g(true);
      try {
        let n = await fetch("/api/dev/cover-maps", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            code: l,
            base: v.current,
            mapping: t
          })
        });
        let a = await n.json().catch(() => ({}));
        if (!n.ok) {
          i(`Build failed: ${a.error ?? n.status}`, 8000);
          return;
        }
        if (a.mapping) {
          v.current = a.mapping;
          y.current &&= function e(t, r, n) {
            if (t2(r, t)) {
              return n;
            }
            if (t2(n, t) || !t1(t) || !t1(r) || !t1(n)) {
              return r;
            }
            let a = {};
            for (let i of [...new Set([...Object.keys(n), ...Object.keys(r), ...Object.keys(t)])]) {
              let l = e(t[i], r[i], n[i]);
              if (l !== undefined) {
                a[i] = l;
              }
            }
            return a;
          }(t, y.current, a.mapping);
          x.current = y.current ?? a.mapping;
          f(x.current);
        }
        let o = a.written;
        let s = ru.filter(e => o[e]);
        let u = await Promise.all(s.map(e => {
          var t;
          t = o[e];
          return new Promise((e, r) => {
            if (!t6) {
              return r(Error("no window"));
            }
            t6.load(t, t => {
              t.colorSpace = ee.Ik;
              t.minFilter = ee.Q4;
              t.magFilter = ee.VV;
              t.userData.coverMapsOwned = true;
              e(t);
            }, undefined, r);
          });
        }));
        (0, t5.x)();
        t9(e, Object.fromEntries(ru.map(e => [t8[e], s.includes(e) ? u[s.indexOf(e)] : e === "foil" || e === "gloss" ? (t7 || ((t7 = new ee.U7(new Uint8Array([0, 0, 0, 255]), 1, 1, ee.W1)).needsUpdate = true), t7) : null])));
        (0, tV.J)();
        rh.set(e, {
          code: l,
          kinds: s
        });
        r();
        i(`Rebuilt ${s.join(" · ")} in ${(a.ms / 1000).toFixed(1)}s`, 3600);
      } catch (e) {
        i(`Build failed: ${e.message}`, 8000);
      } finally {
        b.current = false;
        g(false);
        if (y.current) {
          S.current();
        }
      }
    }
  }, [l, e, i, r]);
  let S = (0, a.useRef)(M);
  (0, a.useEffect)(() => {
    S.current = M;
  }, [M]);
  let R = !!u;
  (0, a.useEffect)(() => {
    if (!R) {
      return;
    }
    let e = () => b.current || !!y.current;
    let t = window.setInterval(() => {
      if (!document.hidden && !e()) {
        fetch(`/api/dev/cover-maps?code=${l}&only=mapping`).then(e => e.ok ? e.json() : null).then(t => {
          if (!!t?.mapping && !e() && !t2(t.mapping, v.current)) {
            v.current = t.mapping;
            x.current = t.mapping;
            f(t.mapping);
            i("mapping.json changed outside the panel — picked up; [rebuild] to see it on the cover", 4000);
          }
        }).catch(() => undefined);
      }
    }, 2000);
    return () => window.clearInterval(t);
  }, [R, l, i]);
  let k = (0, a.useCallback)((e, t = 120) => {
    let r = x.current;
    if (!r) {
      return;
    }
    let n = structuredClone(r);
    let a = e(n) || n;
    x.current = a;
    y.current = a;
    f(a);
    if (w.current) {
      clearTimeout(w.current);
    }
    w.current = setTimeout(() => void M(), t);
  }, [M]);
  let E = rf.get(e) ?? t.bumpMapBase;
  let C = (0, n.jsxs)(rO, {
    "data-changed": E !== t.bumpMapBase || undefined,
    children: [(0, n.jsx)(rD, {
      children: "grain"
    }), (0, n.jsx)(rV, {
      children: rp.map(([a, i]) => (0, n.jsx)(r$, {
        type: "button",
        "data-state": E === i ? "on" : "off",
        onClick: () => {
          if (i === t.bumpMapBase) {
            rf.delete(e);
            t9(e, {
              bumpMapBase: null
            });
            (0, tV.J)();
          } else {
            rf.set(e, i);
            (0, t4.w)().load((0, t5.K)(i), t => {
              if (rf.get(e) !== i) {
                t.dispose();
              } else {
                t.userData.coverMapsOwned = true;
                t9(e, {
                  bumpMapBase: t
                });
                (0, tV.J)();
              }
            });
          }
          r();
        },
        children: a
      }, i))
    })]
  });
  if (d || !u || !h) {
    return (0, n.jsxs)(rA, {
      children: [C, (0, n.jsx)(rF, {
        style: {
          padding: "6px 0 2px",
          whiteSpace: "normal"
        },
        children: d ? `Plates: ${d}` : "Loading plates…"
      })]
    });
  }
  let P = e => `/api/dev/cover-maps?code=${l}&file=${encodeURIComponent(e)}`;
  let L = u.mapping;
  let I = h.swatch;
  return (0, n.jsxs)(rA, {
    children: [(0, n.jsxs)(rY, {
      children: [["plates", "swatch", "levels"].map(e => (0, n.jsx)(r$, {
        type: "button",
        "data-state": e === o ? "on" : "off",
        onClick: () => s(e),
        children: e
      }, e)), (0, n.jsx)(rF, {
        style: {
          flex: 1,
          textAlign: "right"
        },
        title: `${u.workDir}/mapping.json → public/images/covers/${l}`,
        children: m ? "building…" : l
      }), (0, n.jsx)(r$, {
        type: "button",
        "data-state": "off",
        onClick: () => k(e => e, 0),
        disabled: m,
        title: "Rebuild the maps from mapping.json as it is",
        children: "rebuild"
      })]
    }), o === "plates" && (0, n.jsx)(rG, {
      children: u.spreads.map(e => {
        let t = h.diffuse === `${e.ref}:render` ? "render" : h.diffuse === `${e.ref}:cmyk` ? "cmyk" : null;
        let r = e.plates.some(e => e.process);
        return (0, n.jsxs)(a.default.Fragment, {
          children: [(0, n.jsxs)(rK, {
            children: [(0, n.jsx)(rZ, {
              src: P(e.render),
              alt: "",
              loading: "lazy"
            }), (0, n.jsxs)(rq, {
              children: [e.ref, " render"]
            }), (0, n.jsx)(rV, {
              children: (0, n.jsx)(r$, {
                type: "button",
                "data-state": t ? "on" : "off",
                title: r ? "diffuse: the full render, or click again for the process (CMYK) plates only" : "diffuse: this spread’s render",
                onClick: () => k(n => void (n.diffuse = t === "render" && r ? `${e.ref}:cmyk` : `${e.ref}:render`)),
                children: t === "cmyk" ? "diffuse · cmyk" : "diffuse"
              })
            })]
          }), e.plates.map(t => {
            let r;
            let a = (h.paint ?? []).find(e => rS(e.plate) === t.ref);
            return (0, n.jsxs)(rK, {
              children: [(0, n.jsx)(rZ, {
                src: P(t.file),
                alt: "",
                loading: "lazy"
              }), (0, n.jsxs)(rq, {
                title: t.coveragePct != null ? `${t.ref} \xb7 ${t.coveragePct}% coverage` : t.ref,
                children: [e.ref, " ", t.ink]
              }), (0, n.jsxs)(rV, {
                children: [rM.map(([e, r]) => {
                  let a = function (e, t, r) {
                    if (t === "paint") {
                      if ((e.paint ?? []).some(e => rS(e.plate) === r)) {
                        return "on";
                      } else {
                        return "off";
                      }
                    }
                    let n = rR(e, t).find(e => rS(e) === r);
                    if (n) {
                      if (n.startsWith("-")) {
                        return "knock";
                      } else {
                        return "on";
                      }
                    } else {
                      return "off";
                    }
                  }(h, e, t.ref);
                  return (0, n.jsx)(r$, {
                    type: "button",
                    "data-state": a,
                    title: e === "paint" ? "paint a flat colour into the diffuse" : `${e}: off → on → knocked out`,
                    onClick: () => k(r => function (e, t, r) {
                      if (t === "paint") {
                        let t = e.paint ?? [];
                        e.paint = t.some(e => rS(e.plate) === r) ? t.filter(e => rS(e.plate) !== r) : [...t, {
                          plate: r,
                          rgb: [24, 25, 27]
                        }];
                        return e;
                      }
                      let n = [...rR(e, t)];
                      let a = n.findIndex(e => rS(e) === r);
                      if (a < 0) {
                        n.push(r);
                      } else if (n[a].startsWith("-")) {
                        n.splice(a, 1);
                      } else {
                        n[a] = `-${n[a]}`;
                      }
                      e[t] = n;
                      return e;
                    }(r, e, t.ref)),
                    children: a === "knock" ? `−${r}` : r
                  }, e);
                }), a && (0, n.jsx)(rQ, {
                  type: "color",
                  value: (r = a.rgb, `#${r.map(e => Math.max(0, Math.min(255, Math.round(e))).toString(16).padStart(2, "0")).join("")}`),
                  "aria-label": `${t.ref} paint colour`,
                  onChange: e => {
                    let r;
                    r = e.target.value;
                    let n = [1, 3, 5].map(e => parseInt(r.slice(e, e + 2), 16));
                    k(e => void e.paint.forEach(e => rS(e.plate) === t.ref && (e.rgb = n)), 450);
                  }
                })]
              })]
            }, t.ref);
          })]
        }, e.ref);
      })
    }), o === "swatch" && (0, n.jsxs)(n.Fragment, {
      children: [(0, n.jsxs)(rJ, {
        children: [(0, n.jsx)(r0, {
          type: "button",
          "data-active": !I || undefined,
          onClick: () => k(e => void delete e.swatch),
          title: "No swatch: the diffuse keeps its own corner",
          children: "none"
        }), u.swatches.map(e => (0, n.jsxs)(r0, {
          type: "button",
          "data-active": I?.from === e || undefined,
          disabled: !!I?.file,
          title: I?.file ? `mapping.json uses swatch.file (${I.file})` : e,
          onClick: () => k(t => void (t.swatch = {
            hue: 0,
            sat: 1,
            bright: 1,
            contrast: 1,
            blur: 0,
            ...(t.swatch ?? {}),
            from: e
          })),
          children: [(0, n.jsx)(r1, {
            src: P(`swatches/${e}.png`),
            alt: "",
            loading: "lazy"
          }), (0, n.jsx)("span", {
            children: e
          })]
        }, e))]
      }), rk.map(e => (0, n.jsx)(rw, {
        param: e,
        value: h.swatch?.[e.k] ?? e.dflt,
        source: L.swatch?.[e.k] ?? e.dflt,
        onChange: t => h.swatch && k(r => void (r.swatch = {
          ...r.swatch,
          [e.k]: t
        }), 450)
      }, e.k))]
    }), o === "levels" && (0, n.jsxs)(n.Fragment, {
      children: [C, rE.filter(e => e.k !== "deboss" || h.levels?.debossDepth == null).map(e => (0, n.jsx)(rw, {
        param: e,
        value: h.levels?.[e.k] ?? e.dflt,
        source: L.levels?.[e.k] ?? e.dflt,
        onChange: t => k(r => void (r.levels = {
          ...(r.levels ?? {}),
          [e.k]: e.step >= 1 ? Math.round(t) : t
        }), 450)
      }, e.k))]
    })]
  });
};
let rP = 11;
let rL = t.U.div.withConfig({
  displayName: "MaterialPanel__Panel",
  componentId: "sc-57870b51-0"
})`
  position: fixed;
  right: 17px;
  bottom: 17px;
  z-index: 10360;
  width: 420px;
  box-sizing: border-box;
  padding: 12px 18px 12px;
  border-radius: 8px;
  box-shadow: 0 0 0 1px color-mix(in srgb, currentColor 18%, transparent);
  font-family: ${"'Suisse Mono', 'SF Mono', monospace"};
  font-size: 12px;
  letter-spacing: 0.02em;
  user-select: none;

  @media (max-width: 899px) {
    right: 16px;
    left: 16px;
    width: auto;
  }
`;
let rI = t.U.div.withConfig({
  displayName: "MaterialPanel__Header",
  componentId: "sc-57870b51-1"
})`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 2px 4px 8px;
  cursor: grab;
  touch-action: none;

  &:active {
    cursor: grabbing;
  }

  @media (max-width: 899px) {
    cursor: default;
  }
`;
let r_ = t.U.span.withConfig({
  displayName: "MaterialPanel__Title",
  componentId: "sc-57870b51-2"
})`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
let rF = t.U.span.withConfig({
  displayName: "MaterialPanel__Dim",
  componentId: "sc-57870b51-3"
})`
  opacity: 0.55;
  font-size: 11px;
  white-space: nowrap;
`;
let rj = t.U.button.withConfig({
  displayName: "MaterialPanel__Button",
  componentId: "sc-57870b51-4"
})`
  display: inline-flex;
  align-items: center;
  gap: 1ch;
  padding: 5px 10px 7px;
  border: none;
  border-radius: 40px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
  transition: opacity 150ms ease;

  &:hover {
    opacity: 0.7;
  }
  &:disabled {
    opacity: 0.3;
    cursor: default;
  }
  &[role='tab']:not([data-active]) {
    opacity: 0.45;
  }
  &[role='tab']:not([data-active]):hover {
    opacity: 0.75;
  }
  &:first-child {
    padding-left: 4px;
  }
  &[data-edge='end'] {
    padding-right: 4px;
  }
`;
let rT = t.U.div.withConfig({
  displayName: "MaterialPanel__Tabs",
  componentId: "sc-57870b51-5"
})`
  display: flex;
  flex-wrap: wrap;
  margin: 0 0 6px;
`;
let rA = t.U.div.withConfig({
  displayName: "MaterialPanel__Slots",
  componentId: "sc-57870b51-6"
})`
  display: flex;
  flex-direction: column;
  padding: 0 4px;
`;
let rO = t.U.div.withConfig({
  displayName: "MaterialPanel__SlotRow",
  componentId: "sc-57870b51-7"
})`
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 30px;

  &[data-stub] {
    opacity: 0.45;
    justify-content: space-between;
  }
`;
let rD = t.U.span.withConfig({
  displayName: "MaterialPanel__Label",
  componentId: "sc-57870b51-8"
})`
  flex: 0 0 120px;
  opacity: 0.75;
  white-space: nowrap;
  cursor: default;

  [data-changed] > & {
    opacity: 1;
  }
  [data-changed] > &::after {
    content: ' •';
  }
`;
let rB = t.U.div.withConfig({
  displayName: "MaterialPanel__Track",
  componentId: "sc-57870b51-9"
})`
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
`;
let rz = t.U.span.withConfig({
  displayName: "MaterialPanel__SourceTick",
  componentId: "sc-57870b51-10"
})`
  position: absolute;
  top: 50%;
  width: 1px;
  height: 9px;
  margin: -4.5px 0 0 -0.5px;
  background: currentColor;
  opacity: 0.5;
  pointer-events: none;
`;
let rN = t.U.input.withConfig({
  displayName: "MaterialPanel__Range",
  componentId: "sc-57870b51-11"
})`
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 20px;
  margin: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;

  &::-webkit-slider-runnable-track {
    height: 1px;
    background: color-mix(in srgb, currentColor 40%, transparent);
  }
  &::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: ${rP}px;
    height: ${rP}px;
    margin-top: -${(rP - 1) / 2}px;
    border-radius: 50%;
    background: currentColor;
  }
  &::-moz-range-track {
    height: 1px;
    background: color-mix(in srgb, currentColor 40%, transparent);
  }
  &::-moz-range-thumb {
    width: ${rP}px;
    height: ${rP}px;
    border: none;
    border-radius: 50%;
    background: currentColor;
  }
  &:focus-visible {
    outline: none;
  }
  &:focus-visible::-webkit-slider-thumb {
    box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 30%, transparent);
  }
`;
let rH = t.U.input.withConfig({
  displayName: "MaterialPanel__Value",
  componentId: "sc-57870b51-12"
})`
  flex: 0 0 56px;
  width: 56px;
  padding: 2px 0;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  font-variant-numeric: tabular-nums;
  text-align: right;

  &:focus {
    outline: none;
    box-shadow: 0 1px 0 currentColor;
  }
`;
let rX = t.U.div.withConfig({
  displayName: "MaterialPanel__ColourChip",
  componentId: "sc-57870b51-13"
})`
  height: 6px;
  margin: 6px 4px 0;
  border-radius: 3px;
  box-shadow: 0 0 0 1px color-mix(in srgb, currentColor 25%, transparent);
`;
let rW = t.U.div.withConfig({
  displayName: "MaterialPanel__Footer",
  componentId: "sc-57870b51-14"
})`
  display: flex;
  align-items: center;
  margin-top: 8px;
`;
let rU = t.U.span.withConfig({
  displayName: "MaterialPanel__Status",
  componentId: "sc-57870b51-15"
})`
  flex: 1;
  min-width: 0;
  padding: 0 6px;
  font-size: 11px;
  opacity: 0.7;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
let rY = t.U.div.withConfig({
  displayName: "MaterialPanel__SubTabs",
  componentId: "sc-57870b51-16"
})`
  display: flex;
  align-items: center;
  gap: 4px;
  padding-bottom: 6px;
`;
let rV = t.U.div.withConfig({
  displayName: "MaterialPanel__Chips",
  componentId: "sc-57870b51-17"
})`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 3px;
`;
let r$ = t.U.button.withConfig({
  displayName: "MaterialPanel__Chip",
  componentId: "sc-57870b51-18"
})`
  padding: 1px 6px 2px;
  border: 1px solid color-mix(in srgb, currentColor 28%, transparent);
  border-radius: 40px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 10.5px;
  line-height: 14px;
  white-space: nowrap;
  cursor: pointer;
  opacity: 0.6;

  &:hover {
    opacity: 0.9;
  }
  &:disabled {
    opacity: 0.3;
    cursor: default;
  }
  &[data-state='on'] {
    opacity: 1;
    border-color: currentColor;
    background: color-mix(in srgb, currentColor 20%, transparent);
  }
  &[data-state='knock'] {
    opacity: 1;
    border-style: dashed;
    border-color: currentColor;
    text-decoration: line-through;
  }
`;
let rG = t.U.div.withConfig({
  displayName: "MaterialPanel__PlateList",
  componentId: "sc-57870b51-19"
})`
  max-height: min(46vh, 430px);
  overflow-y: auto;
  margin: 0 -4px;
  padding: 0 4px;
  overscroll-behavior: contain;
`;
let rK = t.U.div.withConfig({
  displayName: "MaterialPanel__PlateRow",
  componentId: "sc-57870b51-20"
})`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 3px 0;
`;
let rZ = t.U.img.withConfig({
  displayName: "MaterialPanel__Thumb",
  componentId: "sc-57870b51-21"
})`
  flex: 0 0 auto;
  width: 56px;
  height: 40px;
  object-fit: contain;
  background: #000;
  border-radius: 2px;
`;
let rq = t.U.span.withConfig({
  displayName: "MaterialPanel__PlateName",
  componentId: "sc-57870b51-22"
})`
  flex: 0 0 74px;
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;
let rQ = t.U.input.withConfig({
  displayName: "MaterialPanel__ColourInput",
  componentId: "sc-57870b51-23"
})`
  width: 22px;
  height: 16px;
  padding: 0;
  border: 1px solid currentColor;
  border-radius: 3px;
  background: transparent;
  cursor: pointer;

  &::-webkit-color-swatch-wrapper {
    padding: 0;
  }
  &::-webkit-color-swatch {
    border: none;
  }
`;
let rJ = t.U.div.withConfig({
  displayName: "MaterialPanel__SwatchGrid",
  componentId: "sc-57870b51-24"
})`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(44px, 1fr));
  gap: 4px;
  max-height: 150px;
  overflow-y: auto;
  padding-bottom: 6px;
`;
let r0 = t.U.button.withConfig({
  displayName: "MaterialPanel__SwatchTile",
  componentId: "sc-57870b51-25"
})`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: 2px;
  border: 1px solid transparent;
  border-radius: 3px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 9px;
  cursor: pointer;
  opacity: 0.7;
  min-height: 56px;
  justify-content: center;

  &:hover {
    opacity: 1;
  }
  &:disabled {
    opacity: 0.3;
    cursor: default;
  }
  &[data-active] {
    opacity: 1;
    border-color: currentColor;
  }
`;
let r1 = t.U.img.withConfig({
  displayName: "MaterialPanel__SwatchImg",
  componentId: "sc-57870b51-26"
})`
  width: 100%;
  aspect-ratio: 269 / 304;
  object-fit: cover;
  border-radius: 2px;
`;
var r2 = m64284;
var r5 = m99205;
let r4 = t.U.div.withConfig({
  displayName: "BookEffectsHud__PanelBody",
  componentId: "sc-5d3a7ce8-0"
})`
  max-height: min(75vh, 680px);
  overflow-y: auto;
  padding: 4px 10px 10px;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.85);
`;
let r3 = t.U.button.withConfig({
  displayName: "BookEffectsHud__SectionHeader",
  componentId: "sc-5d3a7ce8-1"
})`
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  margin-top: 8px;
  margin-bottom: 2px;
  padding: 4px 0;
  border: none;
  background: none;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.55);
  cursor: pointer;
  &:hover { color: rgba(255, 255, 255, 0.8); }
`;
let r8 = t.U.span.withConfig({
  displayName: "BookEffectsHud__SectionChevron",
  componentId: "sc-5d3a7ce8-2"
})`
  font-size: 8px;
  transition: transform 0.15s ease;
  transform: rotate(${e => e.$open ? "90deg" : "0deg"});
`;
let r6 = t.U.div.withConfig({
  displayName: "BookEffectsHud__Row",
  componentId: "sc-5d3a7ce8-3"
})`
  display: grid;
  grid-template-columns: 72px 1fr 52px;
  gap: 6px;
  align-items: center;
  margin-top: 3px;
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
  color: rgba(255, 255, 255, 0.78);
  font-size: 10px;
`;
let r7 = t.U.input.withConfig({
  displayName: "BookEffectsHud__Slider",
  componentId: "sc-5d3a7ce8-4"
})`
  width: 100%;
  height: 10px;
  appearance: none;
  -webkit-appearance: none;
  background: transparent;
  &::-webkit-slider-runnable-track { height: 3px; border-radius: 2px; background: rgba(255, 255, 255, 0.18); }
  &::-webkit-slider-thumb { -webkit-appearance: none; width: 10px; height: 10px; margin-top: -3.5px; border-radius: 50%; border: 1px solid rgba(0, 0, 0, 0.35); background: #f2f2f2; }
  &::-moz-range-track { height: 3px; border-radius: 2px; background: rgba(255, 255, 255, 0.18); }
  &::-moz-range-thumb { width: 10px; height: 10px; border-radius: 50%; border: 1px solid rgba(0, 0, 0, 0.35); background: #f2f2f2; }
`;
let r9 = t.U.label.withConfig({
  displayName: "BookEffectsHud__CheckRow",
  componentId: "sc-5d3a7ce8-5"
})`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  cursor: pointer;
  font-weight: 500;
  font-size: 10px;
  text-transform: none;
  letter-spacing: 0;
  color: rgba(255, 255, 255, 0.78);
  input { cursor: pointer; }
`;
let ne = t.U.span.withConfig({
  displayName: "BookEffectsHud__StatusDot",
  componentId: "sc-5d3a7ce8-6"
})`
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: ${e => e.$on ? "#4ade80" : "rgba(255,255,255,0.2)"};
  margin-left: auto;
`;
let nt = t.U.button.withConfig({
  displayName: "BookEffectsHud__ResetBtn",
  componentId: "sc-5d3a7ce8-7"
})`
  margin-top: 6px;
  width: 100%;
  padding: 4px 8px;
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.6);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 4px;
  cursor: pointer;
  &:hover { background: rgba(255, 255, 255, 0.1); }
`;
let nr = t.U.div.withConfig({
  displayName: "BookEffectsHud__BookLabel",
  componentId: "sc-5d3a7ce8-8"
})`
  padding: 2px 0 4px;
  font-size: 9px;
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
  color: rgba(255, 255, 255, 0.38);
`;
let nn = new Map();
function na() {
  return {
    hologram: {
      ...r2._
    },
    shader: {
      ...i.LOOK_INSIDE_PHYSICS_SHADER_TUNING_DEFAULT
    },
    offsetX: i.LOOK_INSIDE_PHYSICS_PORTAL_OFFSET[0],
    offsetY: i.LOOK_INSIDE_PHYSICS_PORTAL_OFFSET[1],
    offsetZ: i.LOOK_INSIDE_PHYSICS_PORTAL_OFFSET[2],
    scale: i.LOOK_INSIDE_PHYSICS_PORTAL_SCALE,
    pageScaleX: i.LOOK_INSIDE_PHYSICS_PORTAL_PAGE_SCALE_X,
    pageScaleY: i.LOOK_INSIDE_PHYSICS_PORTAL_PAGE_SCALE_Y,
    rotYDeg: i.LOOK_INSIDE_PHYSICS_PORTAL_ROT_Y_RAD * 180 / Math.PI,
    spinePivotX: 0,
    spinePivotY: 0,
    spinePivotZ: 0,
    bend: 1.8,
    gravityMul: 1,
    bendFalloff: 1,
    stretch: 0,
    spineRotDeg: 0,
    damping: 0.12,
    curlStrength: 0.5,
    curlFalloff: 1,
    groundOpenDeg: 0,
    wireframe: false
  };
}
function ni(e) {
  return nn.get(e) ?? na();
}
const _x27 = ({
  inline: e,
  activeBookId: t,
  activeBookTitle: r,
  ebookHover: l = false,
  hologramForceOn: o = false,
  onHologramForceToggle: s,
  audiobookHover: u = false,
  radioForceOn: c = false,
  onRadioForceToggle: d,
  bend: p,
  gravityMul: h,
  bendFalloff: m,
  stretch: g,
  spineRotDeg: x,
  damping: v,
  curlStrength: y,
  curlFalloff: b,
  groundOpenDeg: w,
  wireframe: M,
  onBendChange: S,
  onGravityMulChange: R,
  onBendFalloffChange: k,
  onStretchChange: E,
  onSpineRotDegChange: C,
  onDampingChange: P,
  onCurlStrengthChange: L,
  onCurlFalloffChange: I,
  onGroundOpenDegChange: _,
  onWireframeChange: F
}) => {
  let [j, T] = (0, a.useState)(true);
  let [A, O] = (0, a.useState)(false);
  let [D, B] = (0, a.useState)(false);
  let [z, N] = (0, a.useState)(false);
  let [H, X] = (0, a.useState)(true);
  let [W, U] = (0, a.useState)(true);
  let [Y, V] = (0, a.useState)(true);
  let [$, G] = (0, a.useState)(true);
  let [K, Z] = (0, a.useState)(() => ({
    ...r5.V.current
  }));
  let q = (0, a.useCallback)(e => {
    Z(t => {
      let r = {
        ...t,
        ...e
      };
      r5.V.current = r;
      return r;
    });
  }, []);
  let [Q, J] = (0, a.useState)(() => ({
    ...i.pageCurlTuningLiveRef.current
  }));
  let ee = (0, a.useCallback)(e => {
    J(t => {
      let r = {
        ...t,
        ...e
      };
      i.pageCurlTuningLiveRef.current = r;
      return r;
    });
  }, []);
  let [et, er] = (0, a.useState)(() => Math.round(i.coverShelfFlapInteractionTuneRef.current.gainMul * 100));
  let [en, ea] = (0, a.useState)(() => i.coverShelfFlapInteractionTuneRef.current.smoothMul);
  let [ei, el] = (0, a.useState)(() => Math.round(i.coverShelfFlapInteractionTuneRef.current.maxOpenRad * 180 / Math.PI));
  let eo = Math.round(i.COVER_FLAP_INTERACTION_TUNE_DEV_CAP_RAD * 180 / Math.PI);
  let [es, eu] = (0, a.useState)(() => i.pageStackSpringTuneRef.current.maxRotMul);
  let [ec, ed] = (0, a.useState)(() => i.pageStackSpringTuneRef.current.maxRotMulClosed);
  let [ep, eh] = (0, a.useState)(() => i.pageStackSpringTuneRef.current.curlCap);
  let [ef, em] = (0, a.useState)(() => i.pageStackSpringTuneRef.current.curlSatMul);
  let [eg, ex] = (0, a.useState)(() => ni(t).hologram);
  let [ev, ey] = (0, a.useState)(() => ni(t).shader);
  let [eb, ew] = (0, a.useState)(() => ({
    ...i.physicsPageBounceLiveRef.current
  }));
  let [eM, eS] = (0, a.useState)(() => ni(t).offsetX);
  let [eR, ek] = (0, a.useState)(() => ni(t).offsetY);
  let [eE, eC] = (0, a.useState)(() => ni(t).offsetZ);
  let [eP, eL] = (0, a.useState)(() => ni(t).scale);
  let [eI, e_] = (0, a.useState)(() => ni(t).pageScaleX);
  let [eF, ej] = (0, a.useState)(() => ni(t).pageScaleY);
  let [eT, eA] = (0, a.useState)(() => ni(t).rotYDeg);
  let [eO, eD] = (0, a.useState)(() => i.lookInsideBookCenterXLiveRef.current);
  let eB = (0, a.useRef)(t);
  (0, a.useEffect)(() => {
    var e;
    var r;
    if (eB.current === t) {
      return;
    }
    e = eB.current;
    r = {
      hologram: {
        ...eg
      },
      shader: {
        ...ev
      },
      offsetX: eM,
      offsetY: eR,
      offsetZ: eE,
      scale: eP,
      pageScaleX: eI,
      pageScaleY: eF,
      rotYDeg: eT,
      spinePivotX: i.lookInsideSpinePivotLiveRef.current.x,
      spinePivotY: i.lookInsideSpinePivotLiveRef.current.y,
      spinePivotZ: i.lookInsideSpinePivotLiveRef.current.z,
      bend: p,
      gravityMul: h,
      bendFalloff: m,
      stretch: g,
      spineRotDeg: x,
      damping: v,
      curlStrength: y,
      curlFalloff: b,
      groundOpenDeg: w,
      wireframe: M
    };
    nn.set(e, {
      ...r
    });
    let n = ni(t);
    ex(n.hologram);
    r2.V.current = n.hologram;
    ey(n.shader);
    i.lookInsidePhysicsShaderTuningLiveRef.current = n.shader;
    eS(n.offsetX);
    ek(n.offsetY);
    eC(n.offsetZ);
    i.lookInsidePhysicsPortalOffsetLiveRef.current = {
      x: n.offsetX,
      y: n.offsetY,
      z: n.offsetZ
    };
    eL(n.scale);
    i.lookInsidePhysicsPortalScaleLiveRef.current = n.scale;
    e_(n.pageScaleX);
    i.lookInsidePhysicsPortalPageScaleXLiveRef.current = n.pageScaleX;
    ej(n.pageScaleY);
    i.lookInsidePhysicsPortalPageScaleYLiveRef.current = n.pageScaleY;
    eA(n.rotYDeg);
    i.lookInsidePhysicsPortalRotYLiveRef.current = n.rotYDeg * Math.PI / 180;
    i.lookInsideSpinePivotLiveRef.current = {
      x: n.spinePivotX,
      y: n.spinePivotY,
      z: n.spinePivotZ
    };
    S(n.bend);
    R(n.gravityMul);
    k(n.bendFalloff);
    E(n.stretch);
    C(n.spineRotDeg);
    P(n.damping);
    L(n.curlStrength);
    I(n.curlFalloff);
    _(n.groundOpenDeg);
    F(n.wireframe);
    eB.current = t;
  }, [t]);
  let ez = (0, a.useCallback)(e => {
    ex(t => {
      let r = {
        ...t,
        ...e
      };
      r2.V.current = r;
      return r;
    });
  }, []);
  let eN = (0, a.useCallback)(e => {
    ey(t => {
      let r = {
        ...t,
        ...e
      };
      i.lookInsidePhysicsShaderTuningLiveRef.current = r;
      return r;
    });
  }, []);
  let eH = (0, a.useCallback)(e => {
    ew(t => {
      let r = {
        ...t,
        ...e
      };
      i.physicsPageBounceLiveRef.current = r;
      return r;
    });
  }, []);
  let eX = (0, a.useCallback)(() => {
    s?.(!o);
  }, [o, s]);
  return (0, n.jsx)(f.f, {
    title: "Book effects",
    placement: "bottom-right",
    panelWidthPx: 296,
    initialHeightEstimatePx: 640,
    dragOptions: {
      initialOffsetTopPx: -i.BOOK_STACK_DEV_HUD_CLEAR_BOTTOM_ZONE_PX
    },
    inline: e,
    children: (0, n.jsxs)(r4, {
      children: [(0, n.jsx)(nr, {
        children: r || t
      }), (0, n.jsxs)(r3, {
        type: "button",
        onClick: () => T(e => !e),
        children: [(0, n.jsx)(r8, {
          $open: j,
          children: "▶"
        }), "Hologram", (0, n.jsx)(ne, {
          $on: o || l
        })]
      }), j && (0, n.jsxs)(n.Fragment, {
        children: [(0, n.jsxs)(r9, {
          children: [(0, n.jsx)("input", {
            type: "checkbox",
            checked: o,
            onChange: eX
          }), (0, n.jsx)("span", {
            children: "Force on"
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Chrom str"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 0.06,
            step: "any",
            value: eg.chromaticStrength,
            onChange: e => ez({
              chromaticStrength: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.chromaticStrength.toFixed(4)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Radial pow"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.2,
            max: 3,
            step: "any",
            value: eg.chromaticRadialFalloff,
            onChange: e => ez({
              chromaticRadialFalloff: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.chromaticRadialFalloff.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Scanline f"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 100,
            max: 2000,
            step: 1,
            value: eg.scanlineFrequency,
            onChange: e => ez({
              scanlineFrequency: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.scanlineFrequency.toFixed(0)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Scan spd"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 10,
            step: "any",
            value: eg.scanlineSpeed,
            onChange: e => ez({
              scanlineSpeed: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.scanlineSpeed.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Scan str"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 0.1,
            step: "any",
            value: eg.scanlineStrength,
            onChange: e => ez({
              scanlineStrength: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.scanlineStrength.toFixed(3)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Wave freq"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 1,
            max: 60,
            step: "any",
            value: eg.waveFrequency,
            onChange: e => ez({
              waveFrequency: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.waveFrequency.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Wave amp"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 0.02,
            step: "any",
            value: eg.waveAmplitude,
            onChange: e => ez({
              waveAmplitude: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.waveAmplitude.toFixed(4)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Wave spd"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 15,
            step: "any",
            value: eg.waveSpeed,
            onChange: e => ez({
              waveSpeed: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.waveSpeed.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Wave dir"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 6.283,
            step: "any",
            value: eg.waveDirection,
            onChange: e => ez({
              waveDirection: parseFloat(e.target.value)
            })
          }), (0, n.jsxs)("span", {
            children: [(eg.waveDirection * 57.3).toFixed(0), "°"]
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Tint R"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: -0.1,
            max: 0.1,
            step: "any",
            value: eg.tintR,
            onChange: e => ez({
              tintR: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.tintR.toFixed(3)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Tint G"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: -0.1,
            max: 0.1,
            step: "any",
            value: eg.tintG,
            onChange: e => ez({
              tintG: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.tintG.toFixed(3)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Tint B"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: -0.1,
            max: 0.1,
            step: "any",
            value: eg.tintB,
            onChange: e => ez({
              tintB: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.tintB.toFixed(3)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Fade in"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 1,
            max: 20,
            step: "any",
            value: eg.fadeInSpeed,
            onChange: e => ez({
              fadeInSpeed: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.fadeInSpeed.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Fade out"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 1,
            max: 20,
            step: "any",
            value: eg.fadeOutSpeed,
            onChange: e => ez({
              fadeOutSpeed: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.fadeOutSpeed.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Mouse lrp"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 1,
            max: 20,
            step: "any",
            value: eg.mouseLerpSpeed,
            onChange: e => ez({
              mouseLerpSpeed: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eg.mouseLerpSpeed.toFixed(1)
          })]
        })]
      }), (0, n.jsxs)(r3, {
        type: "button",
        onClick: () => O(e => !e),
        children: [(0, n.jsx)(r8, {
          $open: A,
          children: "▶"
        }), "Radio waves", (0, n.jsx)(ne, {
          $on: c || u
        })]
      }), A && (0, n.jsxs)(n.Fragment, {
        children: [(0, n.jsxs)(r9, {
          children: [(0, n.jsx)("input", {
            type: "checkbox",
            checked: c,
            onChange: () => d?.(!c)
          }), (0, n.jsx)("span", {
            children: "Force on"
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Ring freq"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 2,
            max: 80,
            step: "any",
            value: K.ringFrequency,
            onChange: e => q({
              ringFrequency: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.ringFrequency.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Ring spd"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 5,
            step: "any",
            value: K.ringSpeed,
            onChange: e => q({
              ringSpeed: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.ringSpeed.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Brightness"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: K.ringStrength,
            onChange: e => q({
              ringStrength: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.ringStrength.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Center X"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: K.centerX,
            onChange: e => q({
              centerX: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.centerX.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Center Y"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: K.centerY,
            onChange: e => q({
              centerY: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.centerY.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Displace"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: K.displaceAmp,
            onChange: e => q({
              displaceAmp: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.displaceAmp.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Normal amp"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 3,
            step: "any",
            value: K.normalAmp,
            onChange: e => q({
              normalAmp: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.normalAmp.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Noise amp"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: K.noiseAmp,
            onChange: e => q({
              noiseAmp: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.noiseAmp.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Noise scale"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 4,
            max: 120,
            step: "any",
            value: K.noiseScale,
            onChange: e => q({
              noiseScale: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.noiseScale.toFixed(0)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Noise spd"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 20,
            step: "any",
            value: K.noiseSpeed,
            onChange: e => q({
              noiseSpeed: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.noiseSpeed.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Tint R"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 0.3,
            step: "any",
            value: K.tintR,
            onChange: e => q({
              tintR: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.tintR.toFixed(3)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Tint G"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 0.3,
            step: "any",
            value: K.tintG,
            onChange: e => q({
              tintG: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.tintG.toFixed(3)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Tint B"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 0.3,
            step: "any",
            value: K.tintB,
            onChange: e => q({
              tintB: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.tintB.toFixed(3)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Fade in"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 1,
            max: 20,
            step: "any",
            value: K.fadeInSpeed,
            onChange: e => q({
              fadeInSpeed: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.fadeInSpeed.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Fade out"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 1,
            max: 20,
            step: "any",
            value: K.fadeOutSpeed,
            onChange: e => q({
              fadeOutSpeed: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: K.fadeOutSpeed.toFixed(1)
          })]
        })]
      }), (0, n.jsxs)(r3, {
        type: "button",
        onClick: () => B(e => !e),
        children: [(0, n.jsx)(r8, {
          $open: D,
          children: "▶"
        }), "Cover flap (floppiness)"]
      }), D && (0, n.jsxs)(n.Fragment, {
        children: [(0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Floppiness"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 15,
            max: 300,
            step: 5,
            value: et,
            onChange: e => {
              let t = parseFloat(e.target.value);
              er(t);
              i.coverShelfFlapInteractionTuneRef.current.gainMul = t / 100;
            }
          }), (0, n.jsxs)("span", {
            children: [et, "%"]
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Snappiness"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.05,
            max: 3,
            step: "any",
            value: en,
            onChange: e => {
              let t = parseFloat(e.target.value);
              ea(t);
              i.coverShelfFlapInteractionTuneRef.current.smoothMul = t;
            }
          }), (0, n.jsx)("span", {
            children: en.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Max rot"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 5,
            max: eo,
            step: 1,
            value: ei,
            onChange: e => {
              let t = parseFloat(e.target.value);
              el(t);
              i.coverShelfFlapInteractionTuneRef.current.maxOpenRad = t * Math.PI / 180;
            }
          }), (0, n.jsxs)("span", {
            children: [ei, "°"]
          })]
        })]
      }), (0, n.jsxs)(r3, {
        type: "button",
        onClick: () => N(e => !e),
        children: [(0, n.jsx)(r8, {
          $open: z,
          children: "▶"
        }), "Page shader (Phong)"]
      }), z && (0, n.jsxs)(n.Fragment, {
        children: [(0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Shininess"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.5,
            max: 64,
            step: "any",
            value: ev.shininess,
            onChange: e => eN({
              shininess: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: ev.shininess.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Reflect"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1.5,
            step: "any",
            value: ev.reflectiveness,
            onChange: e => eN({
              reflectiveness: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: ev.reflectiveness.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Spec R"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: ev.specularR,
            onChange: e => eN({
              specularR: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: ev.specularR.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Spec G"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: ev.specularG,
            onChange: e => eN({
              specularG: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: ev.specularG.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Spec B"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: ev.specularB,
            onChange: e => eN({
              specularB: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: ev.specularB.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Bump Scale"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 0.15,
            step: "any",
            value: ev.bumpScale,
            onChange: e => eN({
              bumpScale: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: ev.bumpScale.toFixed(4)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Shadow Grain"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 0.5,
            step: "any",
            value: ev.shadowGrain,
            onChange: e => eN({
              shadowGrain: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: ev.shadowGrain.toFixed(3)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Curl refl — Strength"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 5,
            step: "any",
            value: eb.intensity,
            onChange: e => eH({
              intensity: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eb.intensity.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Curl refl — Reach"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.1,
            max: 2,
            step: "any",
            value: eb.scale,
            onChange: e => eH({
              scale: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eb.scale.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Curl refl — Falloff"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.25,
            max: 4,
            step: "any",
            value: eb.variation,
            onChange: e => eH({
              variation: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eb.variation.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Curl refl — Tint R"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: eb.colorR,
            onChange: e => eH({
              colorR: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eb.colorR.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Curl refl — Tint G"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: eb.colorG,
            onChange: e => eH({
              colorG: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eb.colorG.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Curl refl — Tint B"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: eb.colorB,
            onChange: e => eH({
              colorB: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: eb.colorB.toFixed(2)
          })]
        }), (0, n.jsxs)(r9, {
          children: [(0, n.jsx)("input", {
            type: "checkbox",
            checked: ev.physicsPageBookMatchedMapsEnabled,
            onChange: e => eN({
              physicsPageBookMatchedMapsEnabled: e.target.checked
            })
          }), (0, n.jsx)("span", {
            children: "Cover bump + diffuse"
          })]
        }), (0, n.jsxs)(r9, {
          children: [(0, n.jsx)("input", {
            type: "checkbox",
            checked: ev.physicsPageCustomDepthPassEnabled,
            onChange: e => eN({
              physicsPageCustomDepthPassEnabled: e.target.checked
            })
          }), (0, n.jsx)("span", {
            children: "Chain depth (shadows)"
          })]
        })]
      }), (0, n.jsxs)(r3, {
        type: "button",
        onClick: () => X(e => !e),
        children: [(0, n.jsx)(r8, {
          $open: H,
          children: "▶"
        }), "Page transform"]
      }), H && (0, n.jsxs)(n.Fragment, {
        children: [(0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Offset X"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: -4,
            max: 4,
            step: "any",
            value: eM,
            onChange: e => {
              let t = parseFloat(e.target.value);
              eS(t);
              i.lookInsidePhysicsPortalOffsetLiveRef.current = {
                ...i.lookInsidePhysicsPortalOffsetLiveRef.current,
                x: t
              };
            }
          }), (0, n.jsx)("span", {
            children: eM.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Offset Y"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: -4,
            max: 4,
            step: "any",
            value: eR,
            onChange: e => {
              let t = parseFloat(e.target.value);
              ek(t);
              i.lookInsidePhysicsPortalOffsetLiveRef.current = {
                ...i.lookInsidePhysicsPortalOffsetLiveRef.current,
                y: t
              };
            }
          }), (0, n.jsx)("span", {
            children: eR.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Offset Z"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: -4,
            max: 4,
            step: "any",
            value: eE,
            onChange: e => {
              let t = parseFloat(e.target.value);
              eC(t);
              i.lookInsidePhysicsPortalOffsetLiveRef.current = {
                ...i.lookInsidePhysicsPortalOffsetLiveRef.current,
                z: t
              };
            }
          }), (0, n.jsx)("span", {
            children: eE.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Scale"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 1,
            max: 30,
            step: "any",
            value: eP,
            onChange: e => {
              let t = parseFloat(e.target.value);
              eL(t);
              i.lookInsidePhysicsPortalScaleLiveRef.current = t;
            }
          }), (0, n.jsx)("span", {
            children: eP.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Scale X"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.2,
            max: 4,
            step: "any",
            value: eI,
            onChange: e => {
              let t = parseFloat(e.target.value);
              e_(t);
              i.lookInsidePhysicsPortalPageScaleXLiveRef.current = t;
            }
          }), (0, n.jsx)("span", {
            children: eI.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Scale Y"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.2,
            max: 4,
            step: "any",
            value: eF,
            onChange: e => {
              let t = parseFloat(e.target.value);
              ej(t);
              i.lookInsidePhysicsPortalPageScaleYLiveRef.current = t;
            }
          }), (0, n.jsx)("span", {
            children: eF.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Rot Y"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: -180,
            max: 180,
            step: "any",
            value: eT,
            onChange: e => {
              let t = parseFloat(e.target.value);
              eA(t);
              i.lookInsidePhysicsPortalRotYLiveRef.current = t * Math.PI / 180;
            }
          }), (0, n.jsxs)("span", {
            children: [eT.toFixed(1), "°"]
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Book X (spine center)"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: -20,
            max: 20,
            step: "any",
            value: eO,
            onChange: e => {
              let t = parseFloat(e.target.value);
              eD(t);
              i.lookInsideBookCenterXLiveRef.current = t;
            }
          }), (0, n.jsx)("span", {
            children: eO.toFixed(2)
          })]
        })]
      }), (0, n.jsxs)(r3, {
        type: "button",
        onClick: () => U(e => !e),
        children: [(0, n.jsx)(r8, {
          $open: W,
          children: "▶"
        }), "Page physics"]
      }), W && (0, n.jsxs)(n.Fragment, {
        children: [(0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Bend"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 6,
            step: "any",
            value: p,
            onChange: e => S(parseFloat(e.target.value))
          }), (0, n.jsx)("span", {
            children: p.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Gravity"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 3,
            step: "any",
            value: h,
            onChange: e => R(parseFloat(e.target.value))
          }), (0, n.jsx)("span", {
            children: h.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Falloff"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.1,
            max: 3,
            step: "any",
            value: m,
            onChange: e => k(parseFloat(e.target.value))
          }), (0, n.jsx)("span", {
            children: m.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Stretch"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: g,
            onChange: e => E(parseFloat(e.target.value))
          }), (0, n.jsx)("span", {
            children: g.toFixed(3)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Spine rot"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 90,
            step: "any",
            value: x,
            onChange: e => C(parseFloat(e.target.value))
          }), (0, n.jsxs)("span", {
            children: [x.toFixed(1), "°"]
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Damping"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 0.5,
            step: "any",
            value: v,
            onChange: e => P(parseFloat(e.target.value))
          }), (0, n.jsx)("span", {
            children: v.toFixed(3)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Ground"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 75,
            step: "any",
            value: w,
            onChange: e => _(parseFloat(e.target.value))
          }), (0, n.jsxs)("span", {
            children: [w.toFixed(1), "°"]
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Curl str"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 3,
            step: "any",
            value: y,
            onChange: e => L(parseFloat(e.target.value))
          }), (0, n.jsx)("span", {
            children: y.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Curl fall"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 3,
            step: "any",
            value: b,
            onChange: e => I(parseFloat(e.target.value))
          }), (0, n.jsx)("span", {
            children: b.toFixed(2)
          })]
        }), (0, n.jsxs)(r9, {
          children: [(0, n.jsx)("input", {
            type: "checkbox",
            checked: M,
            onChange: e => F(e.target.checked)
          }), (0, n.jsx)("span", {
            children: "Wireframe"
          })]
        })]
      }), (0, n.jsxs)(r3, {
        type: "button",
        onClick: () => V(e => !e),
        children: [(0, n.jsx)(r8, {
          $open: Y,
          children: "▶"
        }), "Page stack open"]
      }), Y && (0, n.jsxs)(n.Fragment, {
        children: [(0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Max rot open"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.4,
            max: 1.2,
            step: "any",
            value: es,
            onChange: e => {
              let t = parseFloat(e.target.value);
              eu(t);
              i.pageStackSpringTuneRef.current.maxRotMul = t;
            }
          }), (0, n.jsx)("span", {
            children: es.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Max rot flap"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.4,
            max: 1.2,
            step: "any",
            value: ec,
            onChange: e => {
              let t = parseFloat(e.target.value);
              ed(t);
              i.pageStackSpringTuneRef.current.maxRotMulClosed = t;
            }
          }), (0, n.jsx)("span", {
            children: ec.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Curl cap"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.3,
            max: 0.9,
            step: "any",
            value: ep,
            onChange: e => {
              let t = parseFloat(e.target.value);
              eh(t);
              i.pageStackSpringTuneRef.current.curlCap = t;
            }
          }), (0, n.jsx)("span", {
            children: ep.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Curl sat"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.5,
            max: 2,
            step: "any",
            value: ef,
            onChange: e => {
              let t = parseFloat(e.target.value);
              em(t);
              i.pageStackSpringTuneRef.current.curlSatMul = t;
            }
          }), (0, n.jsx)("span", {
            children: ef.toFixed(2)
          })]
        })]
      }), (0, n.jsxs)(r3, {
        type: "button",
        onClick: () => G(e => !e),
        children: [(0, n.jsx)(r8, {
          $open: $,
          children: "▶"
        }), "Curl"]
      }), $ && (0, n.jsxs)(n.Fragment, {
        children: [(0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Drag amt"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 6.283,
            step: "any",
            value: Q.dragCurlRad,
            onChange: e => ee({
              dragCurlRad: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: Q.dragCurlRad.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Drag pow"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.2,
            max: 6,
            step: "any",
            value: Q.dragCurlPower,
            onChange: e => ee({
              dragCurlPower: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: Q.dragCurlPower.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Fold tilt"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 45,
            step: "any",
            value: Q.foldTiltDeg,
            onChange: e => ee({
              foldTiltDeg: parseFloat(e.target.value)
            })
          }), (0, n.jsxs)("span", {
            children: [Q.foldTiltDeg.toFixed(0), "°"]
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Pivot U"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: Q.pivotU,
            onChange: e => ee({
              pivotU: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: Q.pivotU.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Pivot V"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: Q.pivotV,
            onChange: e => ee({
              pivotV: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: Q.pivotV.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Span"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 1,
            max: 40,
            step: "any",
            value: Q.span,
            onChange: e => ee({
              span: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: Q.span.toFixed(1)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Stretch"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 2,
            step: "any",
            value: Q.stretch,
            onChange: e => ee({
              stretch: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: Q.stretch.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Ease"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0.02,
            max: 0.5,
            step: "any",
            value: Q.easeDrag,
            onChange: e => ee({
              easeDrag: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: Q.easeDrag.toFixed(2)
          })]
        }), (0, n.jsxs)(r6, {
          children: [(0, n.jsx)("span", {
            children: "Hover lift"
          }), (0, n.jsx)(r7, {
            type: "range",
            min: 0,
            max: 1,
            step: "any",
            value: Q.hoverFrac,
            onChange: e => ee({
              hoverFrac: parseFloat(e.target.value)
            })
          }), (0, n.jsx)("span", {
            children: Q.hoverFrac.toFixed(2)
          })]
        })]
      }), (0, n.jsx)(nt, {
        type: "button",
        onClick: () => {
          let e = na();
          ex(e.hologram);
          r2.V.current = e.hologram;
          ey(e.shader);
          i.lookInsidePhysicsShaderTuningLiveRef.current = e.shader;
          eS(e.offsetX);
          ek(e.offsetY);
          eC(e.offsetZ);
          i.lookInsidePhysicsPortalOffsetLiveRef.current = {
            x: e.offsetX,
            y: e.offsetY,
            z: e.offsetZ
          };
          eL(e.scale);
          i.lookInsidePhysicsPortalScaleLiveRef.current = e.scale;
          e_(e.pageScaleX);
          i.lookInsidePhysicsPortalPageScaleXLiveRef.current = e.pageScaleX;
          ej(e.pageScaleY);
          i.lookInsidePhysicsPortalPageScaleYLiveRef.current = e.pageScaleY;
          eA(e.rotYDeg);
          i.lookInsidePhysicsPortalRotYLiveRef.current = e.rotYDeg * Math.PI / 180;
          S(e.bend);
          R(e.gravityMul);
          k(e.bendFalloff);
          E(e.stretch);
          C(e.spineRotDeg);
          P(e.damping);
          L(e.curlStrength);
          I(e.curlFalloff);
          _(e.groundOpenDeg);
          F(e.wireframe);
          eu(i.PAGE_STACK_SPRING_DEFAULT.maxRotMul);
          i.pageStackSpringTuneRef.current.maxRotMul = i.PAGE_STACK_SPRING_DEFAULT.maxRotMul;
          ed(i.PAGE_STACK_SPRING_DEFAULT.maxRotMulClosed);
          i.pageStackSpringTuneRef.current.maxRotMulClosed = i.PAGE_STACK_SPRING_DEFAULT.maxRotMulClosed;
          eh(i.PAGE_STACK_SPRING_DEFAULT.curlCap);
          i.pageStackSpringTuneRef.current.curlCap = i.PAGE_STACK_SPRING_DEFAULT.curlCap;
          em(i.PAGE_STACK_SPRING_DEFAULT.curlSatMul);
          i.pageStackSpringTuneRef.current.curlSatMul = i.PAGE_STACK_SPRING_DEFAULT.curlSatMul;
          J({
            ...i.PAGE_CURL_TUNING_DEFAULT
          });
          i.pageCurlTuningLiveRef.current = {
            ...i.PAGE_CURL_TUNING_DEFAULT
          };
          ew({
            ...i.PHYSICS_PAGE_BOUNCE_DEFAULT
          });
          i.physicsPageBounceLiveRef.current = {
            ...i.PHYSICS_PAGE_BOUNCE_DEFAULT
          };
          nn.delete(t);
        },
        children: "Reset all to defaults"
      })]
    })
  });
};
Object.defineProperties(m75747, {
  f: {
    enumerable: true,
    get: () => _x27
  }
});
let nl = t.U.div.withConfig({
  displayName: "DevHudGrid__GridRoot",
  componentId: "sc-f93e23da-0"
})`
  position: fixed;
  top: 8px;
  right: 8px;
  bottom: 8px;
  width: calc(50vw - 16px);
  z-index: ${i.BOOK_STACK_DEV_HUD_Z_INDEX};
  pointer-events: none;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  grid-auto-rows: min-content;
  gap: 8px;
  align-content: start;
  overflow-y: auto;
  padding: 4px;

  & > * {
    pointer-events: auto;
  }
`;
const _x28 = ({
  children: e
}) => typeof document === "undefined" ? null : (0, tR.createPortal)((0, n.jsx)(nl, {
  children: e
}), document.body);
Object.defineProperties(m70218, {
  f: {
    enumerable: true,
    get: () => _x28
  }
});
var no = m94086;
var ns = m97564;
var nu = m32770;
var nc = m1895;
new ee.Es(i.BOOK_STACK_SHADOW_CATCHER_COLOR);
new ee.Es();
const _x29 = ({
  isDetailOpen: e = false,
  lookInsideProgressRef: t
}) => {
  let r = (0, a.useMemo)(() => new ee.CQ(i.BOOK_STACK_SHADOW_CATCHER_PLANE_SIZE, i.BOOK_STACK_SHADOW_CATCHER_PLANE_SIZE), []);
  let l = (0, a.useRef)({});
  let o = (0, a.useRef)(0);
  let s = (0, a.useRef)(null);
  let u = (0, a.useRef)(1);
  let c = (0, a.useRef)(null);
  let d = (0, a.useRef)(null);
  let p = (0, a.useMemo)(() => {
    if (!i.BOOK_STACK_SHADOW_CATCHER_USE_VERT_HEAT_IN_SHADOW) {
      return null;
    }
    let e = new ee.U7(nc.W.current.array, nc.R, nc.R, ee.W1, ee.h5);
    e.magFilter = ee.r8;
    e.minFilter = ee.r8;
    e.needsUpdate = true;
    return e;
  }, []);
  let h = (0, a.useMemo)(() => {
    let e = new ee.r7({
      color: new ee.Es(i.BOOK_STACK_SHADOW_CATCHER_COLOR),
      opacity: i.BOOK_STACK_SHADOW_CATCHER_OPACITY
    });
    e.transparent = true;
    e.onBeforeCompile = (e, t) => {
      (0, nu.f)(e, t, p, i.BOOK_STACK_SHADOW_CATCHER_USE_VERT_HEAT_IN_SHADOW);
      let r = e.uniforms;
      l.current.keyWeight = r.uBookStackShadowKeyWeight;
      l.current.sunWeight = r.uBookStackShadowSunWeight;
      l.current.pcfRadiusMul = r.uShadowRecvPcfRadiusMul;
      l.current.uvJitter = r.uShadowRecvUvJitter;
      l.current.opacityDistMul = r.uShadowRecvOpacityDistMul;
      l.current.bookVertCount = r.uBookVertCount;
      l.current.grainTint = r.uGrainTint;
      l.current.time = r.uTime;
    };
    e.needsUpdate = true;
    return e;
  }, [p]);
  (0, Q.f)((0, ns.N)("books.shadow", (r, n) => {
    let a = i.bookOpenTransitionLiveRef.current;
    if (s.current && (0, ns.F)("books.shadow")) {
      let t = a.active ? 1 - Math.min(1, Math.max(0, a.activeProgress)) : +!e;
      u.current += (t - u.current) * (1 - Math.exp(n * -8));
      let l = Math.min(1, Math.max(0, i.spineViewProgressLiveRef.current * 2));
      if (c.current == null) {
        c.current = l;
      } else {
        c.current += (l - c.current) * (1 - Math.exp(n * -8));
      }
      let o = c.current * u.current;
      let d = o * o * (3 - o * 2);
      let p = (r.camera.position.z - i.BROWSE_PLANE_Z) * (1 / i.SPINE_SHELF_BOOK_SCALE - 1) * i.SPINE_SHELF_CLOSER_FACTOR * d;
      s.current.position.z = i.BOOK_STACK_SHADOW_CATCHER_PLANE_Z - p - i.activeBookZBackLiveRef.current;
      h.opacity = i.BOOK_STACK_SHADOW_CATCHER_OPACITY * (1 - d * 0.5);
      (0, ns.T)("shadow.z", s.current.position.z);
      (0, ns.T)("shadow.opacity", h.opacity);
    }
    let f = i.homeStackShadowReceiverTuningLiveRef.current;
    let m = i.homeStackActiveBookShadowPlaneDistanceLiveRef.current;
    let g = o.current;
    if (f.shadowBookDistUseManualT) {
      g = Math.min(1, Math.max(0, f.shadowBookDistManualT));
    } else if (m.valid) {
      let e = f.shadowBookPlaneNearWorld;
      let t = Math.max(f.shadowBookPlaneFarWorld, e + 0.001);
      g = ee.rB.smoothstep(m.planeDeltaZ, e, t);
    }
    (0, ns.T)("shadow.planeDeltaZ", m.valid ? m.planeDeltaZ : null);
    (0, ns.T)("shadow.distT", g);
    let x = Math.min(0.05, Math.max(0, n || 0.016));
    if (a.active) {
      let e = Math.min(1, Math.max(0, a.returning ? 1 - a.activeProgress : a.activeProgress));
      let t = f.shadowBookDistUseManualT || m.valid;
      if (d.current == null || !t) {
        d.current = {
          t: o.current,
          progress: e
        };
      }
      let r = d.current;
      let n = r.progress >= 1 ? 1 : Math.min(1, Math.max(0, (e - r.progress) / (1 - r.progress)));
      o.current = r.t + (g - r.t) * n;
    } else {
      d.current = null;
      o.current += (g - o.current) * (1 - Math.exp(x * -10));
    }
    let v = o.current;
    m.distTApplied = v;
    let y = 1 - f.shadowBookDistOpacityFade * v;
    let b = f.shadowBookDistBlurNearMul + f.shadowBookDistBlurScale * v;
    let w = i.homeStackLightsTuningLiveRef.current;
    let {
      keyWeight: M,
      sunWeight: S,
      pcfRadiusMul: R,
      uvJitter: k,
      opacityDistMul: E,
      bookVertCount: C
    } = l.current;
    if (M) {
      M.value = Math.max(0.001, w.keyIntensity);
    }
    if (S) {
      S.value = Math.max(0.001, w.sunIntensity);
    }
    if (R) {
      R.value = 1 + f.shadowReceiverBlurTexels * b * 0.06;
    }
    if (k) {
      k.value = f.shadowReceiverNoiseTexels;
    }
    let P = Math.min(1, Math.max(0, t?.current ?? 0));
    if (E) {
      E.value = y * (1 - P * 0.5);
    }
    let {
      grainTint: L,
      time: I
    } = l.current;
    if (L) {
      L.value = i.shadowCatcherGrainTintLiveRef.current;
    }
    if (I) {
      I.value = performance.now() / 1000;
    }
    if (i.BOOK_STACK_SHADOW_CATCHER_USE_VERT_HEAT_IN_SHADOW) {
      let e = nc.W.current.count;
      if (C) {
        C.value = e;
      }
      if (e > 0 && p) {
        p.needsUpdate = true;
      }
    }
  }, {
    toggle: false
  }));
  (0, a.useLayoutEffect)(() => {
    h.opacity = i.BOOK_STACK_SHADOW_CATCHER_OPACITY;
  }, [h]);
  let f = (0, a.useMemo)(() => new ee.p$({
    color: 58792,
    wireframe: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  }), []);
  let m = no.V + i.BOOK_STACK_SHADOW_CATCHER_CENTER_Y_BIAS;
  let g = i.BOOK_STACK_SHADOW_CATCHER_PLANE_Z;
  return (0, n.jsxs)("group", {
    ref: s,
    position: [0, m, g],
    children: [(0, n.jsx)("mesh", {
      geometry: r,
      material: h,
      receiveShadow: true,
      frustumCulled: false
    }), i.SHOW_BOOK_STACK_SHADOW_CATCHER_DEBUG ? (0, n.jsx)("mesh", {
      geometry: r,
      material: f,
      frustumCulled: false
    }) : null]
  });
};
Object.defineProperties(m7603, {
  f: {
    enumerable: true,
    get: () => _x29
  }
});
const _x30 = function () {
  (0, Q.f)(() => {
    i.homeStackActiveBookShadowPlaneDistanceLiveRef.current = {
      planeDeltaZ: 0,
      valid: false,
      distTApplied: 0
    };
    nc.W.current.count = 0;
  }, -2);
  return null;
};
Object.defineProperties(m41524, {
  f: {
    enumerable: true,
    get: () => _x30
  }
});
var nd = m60522;
var nd = nd;
var np = m58010;
var nh = m86011;
function nf(e, t) {
  if (typeof e == "function") {
    e(t);
  } else if (e != null) {
    e.current = t;
  }
}
const _x31 = function ({
  showPanel: e = 0,
  className: t,
  parent: r
}) {
  let n = function (e, t = []) {
    let [r, n] = a.useState();
    a.useLayoutEffect(() => {
      let t = e();
      n(t);
      nf(undefined, t);
      return () => nf(undefined, null);
    }, t);
    return r;
  }(() => new nh.default(), []);
  a.useEffect(() => {
    if (n) {
      let a = r && r.current || document.body;
      n.showPanel(e);
      if (a != null) {
        a.appendChild(n.dom);
      }
      let i = (t ?? "").split(" ").filter(e => e);
      if (i.length) {
        n.dom.classList.add(...i);
      }
      let l = (0, nd.j)(() => n.begin());
      let o = (0, np.f)(() => n.end());
      return () => {
        if (i.length) {
          n.dom.classList.remove(...i);
        }
        if (a != null) {
          a.removeChild(n.dom);
        }
        l();
        o();
      };
    }
  }, [r, n, t, e]);
  return null;
};
Object.defineProperties(m89978, {
  f: {
    enumerable: true,
    get: () => _x31
  }
});
