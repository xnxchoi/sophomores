// @ts-nocheck -- mechanical port of stripe.press module 63862 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91398 from "react/jsx-runtime";
import * as m91788 from "react";
import * as m30943 from "react-dom";
import * as m60814 from "../stand-ins/styled";
import * as m50016 from "../hub";
var t = m91398;
var o = m91788;
var a = m30943;
var r = m60814;
var n = m50016;
let i = r.U.div.withConfig({
  displayName: "DevDraggableBookstackHud__Root",
  componentId: "sc-9a24f2bc-0"
})`
  position: fixed;
  left: ${e => e.$left}px;
  top: ${e => e.$top}px;
  z-index: ${n.BOOK_STACK_DEV_HUD_Z_INDEX};
  background: rgba(22, 22, 24, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 6px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.35);
  overflow: hidden;
  pointer-events: auto;
  max-height: ${e => e.$maxHeight ?? "50vh"};
  display: flex;
  flex-direction: column;
`;
let l = r.U.div.withConfig({
  displayName: "DevDraggableBookstackHud__ScrollBody",
  componentId: "sc-9a24f2bc-1"
})`
  overflow-y: auto;
  flex: 1;
  min-height: 0;
`;
let u = r.U.div.withConfig({
  displayName: "DevDraggableBookstackHud__InlineRoot",
  componentId: "sc-9a24f2bc-2"
})`
  background: rgba(22, 22, 24, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 6px;
  overflow: hidden;
  pointer-events: auto;
  ${e => e.$collapsed && "max-height: 32px;"}
`;
let c = r.U.div.withConfig({
  displayName: "DevDraggableBookstackHud__Header",
  componentId: "sc-9a24f2bc-3"
})`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
  user-select: none;
  ${e => e.$draggable && "cursor: grab; touch-action: none;"}
  &:active { ${e => e.$draggable && "cursor: grabbing;"} }
`;
let s = r.U.span.withConfig({
  displayName: "DevDraggableBookstackHud__DragGrip",
  componentId: "sc-9a24f2bc-4"
})`
  font-size: 11px;
  color: rgba(255, 255, 255, 0.45);
  cursor: grab;
  &:active { cursor: grabbing; }
`;
let d = r.U.span.withConfig({
  displayName: "DevDraggableBookstackHud__HeaderTitle",
  componentId: "sc-9a24f2bc-5"
})`
  flex: 1;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.5);
`;
let h = r.U.button.withConfig({
  displayName: "DevDraggableBookstackHud__HeaderBtn",
  componentId: "sc-9a24f2bc-6"
})`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: rgba(255, 255, 255, 0.45);
  font-size: 11px;
  line-height: 1;
  cursor: pointer;
  &:hover { background: rgba(255, 255, 255, 0.1); color: rgba(255, 255, 255, 0.8); }
`;
const _x = ({
  title: e,
  placement: r,
  panelWidthPx: n,
  initialHeightEstimatePx: f,
  dragOptions: p,
  children: m,
  inline: w = false,
  collapsed: S,
  onCollapse: k,
  onClose: g,
  maxHeight: v
}) => {
  let b = (0, o.useRef)(null);
  let {
    position: x,
    startDrag: M
  } = function (e, t, a, r, n) {
    let [i, l] = (0, o.useState)({
      left: 8,
      top: 8
    });
    let u = (0, o.useRef)(i);
    u.current = i;
    let c = (0, o.useRef)(false);
    let s = n?.initialOffsetLeftPx ?? 0;
    let d = n?.initialOffsetTopPx ?? 0;
    (0, o.useLayoutEffect)(() => {
      if (c.current) {
        return;
      }
      c.current = true;
      let e = window.innerWidth;
      let o = window.innerHeight;
      if (t === "bottom-left") {
        l({
          left: Math.max(8, 8 + s),
          top: Math.max(8, o - r - 8 + d)
        });
      } else if (t === "bottom-right") {
        l({
          left: Math.max(8, e - a - 16 + s),
          top: Math.max(8, o - r - 16 + d)
        });
      } else {
        l({
          left: Math.max(8, e - a - 8 + s),
          top: Math.max(8, 8 + d)
        });
      }
    }, [t, a, r, s, d]);
    let h = (0, o.useCallback)(() => {
      let t = e.current;
      if (!t) {
        return;
      }
      let o = t.offsetWidth;
      let a = t.offsetHeight;
      let r = window.innerWidth;
      let n = window.innerHeight;
      l(e => ({
        left: Math.min(Math.max(8, e.left), Math.max(8, r - o - 8)),
        top: Math.min(Math.max(8, e.top), Math.max(8, n - a - 8))
      }));
    }, [e]);
    (0, o.useLayoutEffect)(() => {
      let e = () => h();
      window.addEventListener("resize", e);
      return () => window.removeEventListener("resize", e);
    }, [h]);
    let f = (0, o.useRef)(null);
    let p = (0, o.useRef)(null);
    let m = (0, o.useCallback)(t => {
      let o = f.current;
      if (!o) {
        return;
      }
      let a = o.origLeft + (t.clientX - o.startX);
      let r = o.origTop + (t.clientY - o.startY);
      let n = e.current;
      if (n) {
        let e = n.offsetWidth;
        let t = n.offsetHeight;
        a = Math.min(Math.max(8, a), Math.max(8, window.innerWidth - e - 8));
        r = Math.min(Math.max(8, r), Math.max(8, window.innerHeight - t - 8));
      }
      l({
        left: a,
        top: r
      });
    }, [e]);
    let w = (0, o.useCallback)(e => {
      let t = p.current;
      p.current = null;
      if (t && t.pointerId === e.pointerId) {
        try {
          t.target.releasePointerCapture(t.pointerId);
        } catch {}
      }
      f.current = null;
      window.removeEventListener("pointermove", m);
      window.removeEventListener("pointerup", w);
      window.removeEventListener("pointercancel", w);
    }, [m]);
    return {
      position: i,
      startDrag: (0, o.useCallback)(e => {
        if (e.button !== 0) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        let t = e.currentTarget;
        if (typeof t.setPointerCapture == "function") {
          try {
            t.setPointerCapture(e.pointerId);
            p.current = {
              target: t,
              pointerId: e.pointerId
            };
          } catch {
            p.current = null;
          }
        }
        let o = u.current;
        f.current = {
          startX: e.clientX,
          startY: e.clientY,
          origLeft: o.left,
          origTop: o.top
        };
        window.addEventListener("pointermove", m);
        window.addEventListener("pointerup", w);
        window.addEventListener("pointercancel", w);
      }, [m, w])
    };
  }(b, r, n, f, p);
  let [D, C] = (0, o.useState)(false);
  let y = S ?? D;
  let _ = k ?? (() => C(e => !e));
  if (typeof document === "undefined") {
    return null;
  } else if (w) {
    return (0, t.jsxs)(u, {
      $collapsed: y,
      onPointerDown: e => e.stopPropagation(),
      children: [(0, t.jsxs)(c, {
        children: [(0, t.jsx)(s, {
          "aria-hidden": true,
          children: "⋮⋮"
        }), (0, t.jsx)(d, {
          children: e
        }), (0, t.jsx)(h, {
          type: "button",
          title: y ? "Expand" : "Collapse",
          onClick: _,
          children: y ? "▸" : "▾"
        }), g && (0, t.jsx)(h, {
          type: "button",
          title: "Close",
          onClick: g,
          children: "✕"
        })]
      }), !y && m]
    });
  } else {
    return (0, a.createPortal)((0, t.jsxs)(i, {
      ref: b,
      $left: x.left,
      $top: x.top,
      $maxHeight: v,
      onPointerDown: e => e.stopPropagation(),
      children: [(0, t.jsxs)(c, {
        $draggable: true,
        onPointerDown: M,
        children: [(0, t.jsx)(s, {
          "aria-hidden": true,
          children: "⋮⋮"
        }), (0, t.jsx)(d, {
          children: e
        }), (0, t.jsx)(h, {
          type: "button",
          title: y ? "Expand" : "Collapse",
          onClick: e => {
            e.stopPropagation();
            _();
          },
          children: y ? "▸" : "▾"
        }), g && (0, t.jsx)(h, {
          type: "button",
          title: "Close",
          onClick: e => {
            e.stopPropagation();
            g();
          },
          children: "✕"
        })]
      }), !y && (0, t.jsx)(l, {
        children: m
      })]
    }), document.body);
  }
};

export function m63862$(name) {
  switch (name) {
    case "f":
      return _x;
  }
  return undefined;
}

export const m63862 = __ns(m63862$);
