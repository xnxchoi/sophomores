// @ts-nocheck -- mechanical port of stripe.press modules 76471, 77368, 8571 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91398 from "react/jsx-runtime";
import * as m91788 from "react";
import * as m31810 from "../lib/r3f-create-portal";
import * as m82936 from "../lib/r3f-use-frame";
import { m63320$ } from "./m63320";
import { m73726$ } from "./m73726";
import { m45610$ } from "./m73726";
import { m23736$ } from "./m23736";
import { m19592$ } from "./m19592";
import * as m50016 from "../hub";
var t = m91398;
var A = m91788;
var a = m31810;
var i = m82936;
var o = __ns(m63320$);
var r = __ns(m73726$);
var n = __ns(m45610$);
var l = __ns(m23736$);
var s = __ns(m19592$);
var g = m50016;
const _x = ({
  host: e,
  leafCount: u,
  bookThicknessRatio: c = 1,
  stackThicknessPct: f,
  coverFlapOpenRef: d,
  backCoverFlapOpenRef: h,
  centerFrontUrl: I,
  centerBackUrl: p,
  wireframe: C = false,
  pageColor: m,
  edgeArtMap: B,
  tintedLeaves: E
}) => {
  let v = (0, A.useRef)(null);
  let Q = (0, A.useRef)(null);
  let y = (0, A.useRef)(0);
  let w = (0, A.useRef)(0);
  let S = (0, A.useRef)(0.5);
  let x = (0, A.useRef)(0.5);
  let [D] = (0, A.useState)(() => new Set());
  (0, i.f)(() => {
    let t = v.current;
    if (t) {
      t.scale.setScalar(Math.max(0.0001, g.lookInsidePhysicsPortalScaleLiveRef.current));
      let A = e ? (0, r.Q)(e) : null;
      if (e && A) {
        (0, r.M)(t, e, A);
      }
    }
    let A = Q.current;
    if (A) {
      let e = g.lookInsidePhysicsPortalOffsetLiveRef.current;
      A.position.set(e.x, e.y, e.z - g.LOOK_INSIDE_STACK_SPINE_OUT_Z);
      A.rotation.set(0, g.lookInsidePhysicsPortalRotYLiveRef.current, 0);
    }
    let a = Math.min(1, Math.max(0, (d ?? g.coverFlapOpenLiveRef).current));
    let i = Math.min(1, Math.max(0, h?.current ?? 0));
    w.current = a;
    y.current = i;
    D.forEach(e => e());
  });
  let M = (0, A.useSyncExternalStore)(g.subscribeLookInsideStackTune, () => g.lookInsideStackTuneLiveRef.current, () => g.lookInsideStackTuneLiveRef.current);
  let b = Math.max(0.0001, c);
  let R = s.c * g.LOOK_INSIDE_PHYSICS_PORTAL_PAGE_SCALE_X + g.LOOK_INSIDE_PAGE_WIDTH_EXTEND;
  let F = s.V * g.LOOK_INSIDE_PHYSICS_PORTAL_PAGE_SCALE_Y;
  let k = (0, A.useMemo)(() => {
    let e = {
      nodeCount: l.c,
      pageWidth: R,
      gravity: 34,
      stiffness: 1.35,
      damping: 0.4,
      iterations: 8,
      bendFalloff: 0.49,
      groundOpenRad: 0,
      flatRest: true,
      curlTurn: false,
      curlFrontPower: M.curlFrontPower,
      curlEndReverse: M.curlEndReverse,
      curlReversePower: M.curlReversePower
    };
    return (0, o.Y)(e, 1, 0.45, 0);
  }, [R, M.curlFrontPower, M.curlEndReverse, M.curlReversePower]);
  if (!e || u <= 0) {
    return null;
  }
  let L = (f ?? M.thicknessPct) * b;
  let U = 0.5 + Math.min(1, Math.max(0, (b - 0.57) / 0.5400000000000001)) * 1.5;
  let N = [g.LOOK_INSIDE_STACK_X_OFFSET * g.LOOK_INSIDE_PHYSICS_PORTAL_PAGE_SCALE_X, 0, 0];
  let P = Math.floor((u - 1) / 2);
  return (0, a.f)((0, t.jsx)("group", {
    ref: v,
    scale: Math.max(0.0001, g.LOOK_INSIDE_PHYSICS_PORTAL_SCALE),
    userData: {
      [n.N]: true,
      [r.y]: true
    },
    children: (0, t.jsx)("group", {
      ref: Q,
      position: [g.LOOK_INSIDE_PHYSICS_PORTAL_OFFSET[0], g.LOOK_INSIDE_PHYSICS_PORTAL_OFFSET[1], g.LOOK_INSIDE_PHYSICS_PORTAL_OFFSET[2] - g.LOOK_INSIDE_STACK_SPINE_OUT_Z],
      rotation: [0, g.LOOK_INSIDE_PHYSICS_PORTAL_ROT_Y_RAD, 0],
      children: (0, t.jsx)("group", {
        position: N,
        children: (0, t.jsx)(A.Suspense, {
          fallback: null,
          children: (0, t.jsx)(o.F, {
            restProfileRight: k,
            restNodeCount: l.c,
            leafCount: u,
            splitLeaf: P,
            rightLeaves: u - P,
            rightBottomLeaf: u - 1,
            rightTopLeaf: P,
            leftLeaves: P,
            leftBottomLeaf: P - 1,
            bendScale: 1,
            morphFrames: 7,
            openAmountRef: y,
            rightOpenAmountRef: y,
            leftOpenAmountRef: w,
            rightCoverOpenRef: y,
            leftCoverOpenRef: w,
            dropBendRef: S,
            poseRegistry: D,
            thicknessPct: L,
            leftZShiftStacks: M.leftZShiftStacks,
            pageWidth: R,
            pageHeight: F,
            curlStiffness: 1.35,
            curlFrontPower: M.stackCurlFrontPower,
            curlEndReverse: M.curlEndReverse,
            curlReversePower: M.curlReversePower,
            fanShearGain: M.fanShearGain,
            fanPower: M.fanPower,
            curlSweepMax: M.curlSweepMaxDeg * Math.PI / 180,
            curlStretchGain: M.curlStretchGain,
            thinCurlEase: M.thinCurlEase,
            foreTaperDeg: M.foreTaperDeg,
            thinHeadStart: M.thinHeadStart,
            thinTurnStart: M.thinTurnStart,
            thinTurnEnd: M.thinTurnEnd,
            thinRampStart: M.thinRampStart,
            thinFrontRelax: M.thinFrontRelax,
            easedReadingPRef: x,
            xShiftThicknessMul: U,
            rightDecoyUrl: I,
            leftDecoyUrl: p,
            pageCastShadow: true,
            wireframe: C,
            pageColor: m,
            edgeArtMap: B,
            tintedLeaves: E
          })
        })
      })
    })
  }), e);
};
let u = {
  shared_bump_buckram: {
    gloss: 0.3,
    sheen: 0.6,
    weave: 0.3,
    fibre: 0.05,
    sheenRough: 0.55,
    wrap: 0.3
  },
  shared_bump_cardboard: {
    gloss: 0.6,
    sheen: 0.2,
    weave: 0.18,
    fibre: 0.03,
    sheenRough: 0.75,
    wrap: 0.2
  },
  shared_bump_paper: {
    gloss: 0.7,
    sheen: 0.15,
    weave: 0.12,
    fibre: 0.02,
    sheenRough: 0.8,
    wrap: 0.15
  }
};
let c = {
  gloss: 1,
  sheen: 0,
  weave: 0,
  fibre: 0,
  sheenRough: 0.6,
  wrap: 0
};
const _x2 = function (e) {
  let t = u[e.bumpMapBase] ?? c;
  return {
    ...t,
    gloss: e.clothGloss ?? t.gloss,
    sheen: e.clothSheen ?? t.sheen,
    weave: e.clothWeave ?? t.weave,
    fibre: e.clothFibre ?? t.fibre
  };
};
const _x3 = function ({
  shellRef: e,
  devCoverDrag: a,
  onDragHandlePointerDown: i,
  bookPageStackFanMode: o,
  devShelfFlapGainPct: r,
  setDevShelfFlapGainPct: n,
  devShelfFlapMaxDeg: l,
  setDevShelfFlapMaxDeg: s,
  devPageFanAxis: u,
  setDevPageFanAxis: c
}) {
  let [f, d] = (0, A.useState)(g.PAGE_STACK_SPRING_DEFAULT.stiffness);
  let [h, I] = (0, A.useState)(g.PAGE_STACK_SPRING_DEFAULT.damping);
  let [p, C] = (0, A.useState)(g.PAGE_STACK_SPRING_DEFAULT.curveMul);
  let [m, B] = (0, A.useState)(g.PAGE_STACK_SPRING_DEFAULT.rotationFollow);
  let [E, v] = (0, A.useState)(g.PAGE_STACK_SPRING_DEFAULT.dragCurl);
  let [Q, y] = (0, A.useState)(g.PAGE_STACK_SPRING_DEFAULT.tipFold);
  return (0, t.jsx)("div", {
    style: {
      position: "fixed",
      inset: 0,
      pointerEvents: "none",
      zIndex: g.BOOK_STACK_DEV_HUD_Z_INDEX
    },
    children: (0, t.jsxs)("div", {
      ref: e,
      style: {
        position: "absolute",
        right: 16,
        bottom: 16,
        width: 340,
        maxWidth: "calc(100vw - 32px)",
        maxHeight: "min(560px, calc(100vh - 32px))",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        borderRadius: 10,
        background: "rgba(12,12,14,0.92)",
        border: "1px solid rgba(255,255,255,0.12)",
        boxShadow: "0 8px 32px rgba(0,0,0,0.45)",
        pointerEvents: "auto",
        fontFamily: "system-ui, sans-serif",
        color: "#e8e8ec",
        overflow: "hidden",
        transform: `translate(${a.x}px, ${a.y}px)`
      },
      children: [(0, t.jsxs)("div", {
        onPointerDown: i,
        style: {
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 14px",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          cursor: "grab",
          touchAction: "none",
          userSelect: "none"
        },
        children: [(0, t.jsx)("span", {
          style: {
            fontSize: 12,
            letterSpacing: -1,
            color: "#666",
            opacity: 0.95
          },
          "aria-hidden": true,
          children: "⋮⋮"
        }), (0, t.jsx)("span", {
          style: {
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: "0.04em",
            color: "#888",
            flex: 1,
            minWidth: 0
          },
          children: "COVERS & PAGE STACK — / to hide"
        })]
      }), (0, t.jsxs)("div", {
        style: {
          overflowY: "auto",
          flex: 1,
          minHeight: 0,
          padding: "12px 14px"
        },
        children: [(0, t.jsxs)("div", {
          style: {
            fontSize: 10,
            color: "#5a5d66",
            marginBottom: 8
          },
          children: ["Stack fan mode: ", (0, t.jsx)("strong", {
            style: {
              color: "#98a4b8"
            },
            children: o
          }), " — ", (0, t.jsx)("code", {
            style: {
              fontSize: 9
            },
            children: "off"
          }), " = GLB clip only · ", (0, t.jsx)("code", {
            style: {
              fontSize: 9
            },
            children: "rigid"
          }), " /", " ", (0, t.jsx)("code", {
            style: {
              fontSize: 9
            },
            children: "shader"
          }), " add extra procedural tilt (legacy). Set in Book.tsx."]
        }), (0, t.jsxs)("div", {
          style: {
            fontSize: 11,
            color: "#7a7d88",
            lineHeight: 1.4,
            marginBottom: 12
          },
          children: ["Opening this panel does ", (0, t.jsx)("strong", {
            style: {
              color: "#aeb4c4"
            },
            children: "not"
          }), " change cover or page-stack open amounts — those follow shelf drag / refs. Use the sliders below for flap tuning and procedural fan axis only."]
        }), (0, t.jsx)("div", {
          style: {
            fontSize: 11,
            fontWeight: 600,
            color: "#888",
            marginBottom: 6
          },
          children: "Shelf cover flap (ω → bones)"
        }), (0, t.jsxs)("div", {
          style: {
            fontSize: 10,
            color: "#5a5d66",
            lineHeight: 1.35,
            marginBottom: 8
          },
          children: ["Drag / twirl / scroll drive ", (0, t.jsx)("code", {
            style: {
              fontSize: 9
            },
            children: "coverBoneLagRadRef"
          }), " in", " ", (0, t.jsx)("code", {
            style: {
              fontSize: 9
            },
            children: "useBookInteraction"
          }), " — these sliders tune gain and max open for that path."]
        }), (0, t.jsxs)("label", {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 8,
            fontSize: 12
          },
          children: [(0, t.jsx)("span", {
            style: {
              flex: "0 0 118px"
            },
            children: "Floppiness (gain %)"
          }), (0, t.jsx)("input", {
            type: "range",
            min: 15,
            max: 300,
            step: 5,
            value: r,
            onChange: e => {
              let t = Number(e.target.value);
              n(t);
              g.coverShelfFlapInteractionTuneRef.current.gainMul = t / 100;
            },
            style: {
              flex: 1,
              minWidth: 0
            }
          }), (0, t.jsxs)("span", {
            style: {
              flex: "0 0 44px",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums"
            },
            children: [r, "%"]
          })]
        }), (0, t.jsxs)("label", {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 12,
            fontSize: 12
          },
          children: [(0, t.jsx)("span", {
            style: {
              flex: "0 0 118px"
            },
            children: "Max rotation (°)"
          }), (0, t.jsx)("input", {
            type: "range",
            min: 5,
            max: 120,
            step: 1,
            value: l,
            onChange: e => {
              let t = Number(e.target.value);
              s(t);
              g.coverShelfFlapInteractionTuneRef.current.maxOpenRad = t * Math.PI / 180;
            },
            style: {
              flex: 1,
              minWidth: 0
            }
          }), (0, t.jsxs)("span", {
            style: {
              flex: "0 0 44px",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums"
            },
            children: [l, "°"]
          })]
        }), (0, t.jsx)("div", {
          style: {
            fontSize: 11,
            fontWeight: 600,
            color: "#888",
            marginBottom: 6,
            marginTop: 12
          },
          children: "Page stack spring"
        }), (0, t.jsxs)("label", {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 8,
            fontSize: 12
          },
          children: [(0, t.jsx)("span", {
            style: {
              flex: "0 0 118px"
            },
            children: "Stiffness"
          }), (0, t.jsx)("input", {
            type: "range",
            min: 2,
            max: 60,
            step: 1,
            value: f,
            onChange: e => {
              let t = Number(e.target.value);
              d(t);
              g.pageStackSpringTuneRef.current.stiffness = t;
            },
            style: {
              flex: 1,
              minWidth: 0
            }
          }), (0, t.jsx)("span", {
            style: {
              flex: "0 0 44px",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums"
            },
            children: f
          })]
        }), (0, t.jsxs)("label", {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 12,
            fontSize: 12
          },
          children: [(0, t.jsx)("span", {
            style: {
              flex: "0 0 118px"
            },
            children: "Damping"
          }), (0, t.jsx)("input", {
            type: "range",
            min: 1,
            max: 30,
            step: 0.5,
            value: h,
            onChange: e => {
              let t = Number(e.target.value);
              I(t);
              g.pageStackSpringTuneRef.current.damping = t;
            },
            style: {
              flex: 1,
              minWidth: 0
            }
          }), (0, t.jsx)("span", {
            style: {
              flex: "0 0 44px",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums"
            },
            children: h
          })]
        }), (0, t.jsxs)("label", {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 8,
            fontSize: 12
          },
          children: [(0, t.jsx)("span", {
            style: {
              flex: "0 0 118px"
            },
            children: "Rotation follow"
          }), (0, t.jsx)("input", {
            type: "range",
            min: 0,
            max: 2,
            step: 0.01,
            value: m,
            onChange: e => {
              let t = Number(e.target.value);
              B(t);
              g.pageStackSpringTuneRef.current.rotationFollow = t;
            },
            style: {
              flex: 1,
              minWidth: 0
            }
          }), (0, t.jsx)("span", {
            style: {
              flex: "0 0 44px",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums"
            },
            children: m.toFixed(2)
          })]
        }), (0, t.jsxs)("label", {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 8,
            fontSize: 12
          },
          children: [(0, t.jsx)("span", {
            style: {
              flex: "0 0 118px"
            },
            children: "Tip fold"
          }), (0, t.jsx)("input", {
            type: "range",
            min: 0,
            max: 1,
            step: 0.01,
            value: Q,
            onChange: e => {
              let t = Number(e.target.value);
              y(t);
              g.pageStackSpringTuneRef.current.tipFold = t;
            },
            style: {
              flex: 1,
              minWidth: 0
            }
          }), (0, t.jsx)("span", {
            style: {
              flex: "0 0 44px",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums"
            },
            children: Q.toFixed(2)
          })]
        }), (0, t.jsxs)("label", {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 8,
            fontSize: 12
          },
          children: [(0, t.jsx)("span", {
            style: {
              flex: "0 0 118px"
            },
            children: "Drag curl"
          }), (0, t.jsx)("input", {
            type: "range",
            min: 0,
            max: 3,
            step: 0.05,
            value: E,
            onChange: e => {
              let t = Number(e.target.value);
              v(t);
              g.pageStackSpringTuneRef.current.dragCurl = t;
            },
            style: {
              flex: 1,
              minWidth: 0
            }
          }), (0, t.jsx)("span", {
            style: {
              flex: "0 0 44px",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums"
            },
            children: E.toFixed(2)
          })]
        }), (0, t.jsxs)("label", {
          style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 12,
            fontSize: 12
          },
          children: [(0, t.jsx)("span", {
            style: {
              flex: "0 0 118px"
            },
            children: "Curve mul"
          }), (0, t.jsx)("input", {
            type: "range",
            min: 0,
            max: 3,
            step: 0.05,
            value: p,
            onChange: e => {
              let t = Number(e.target.value);
              C(t);
              g.pageStackSpringTuneRef.current.curveMul = t;
            },
            style: {
              flex: 1,
              minWidth: 0
            }
          }), (0, t.jsx)("span", {
            style: {
              flex: "0 0 44px",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums"
            },
            children: p.toFixed(2)
          })]
        }), (0, t.jsx)("div", {
          style: {
            fontSize: 11,
            fontWeight: 600,
            color: "#888",
            marginBottom: 6
          },
          children: "Page fan axis (local)"
        }), (0, t.jsx)("div", {
          style: {
            display: "flex",
            gap: 6,
            flexWrap: "wrap",
            marginBottom: 10
          },
          children: ["x", "y", "z"].map(e => (0, t.jsx)("button", {
            type: "button",
            onClick: () => c(e),
            style: {
              padding: "6px 12px",
              fontSize: 11,
              fontWeight: 600,
              borderRadius: 6,
              border: u === e ? "1px solid rgba(120,180,255,0.55)" : "1px solid rgba(255,255,255,0.15)",
              background: u === e ? "rgba(80,140,255,0.22)" : "rgba(255,255,255,0.06)",
              color: "#e8e8ec",
              cursor: "pointer"
            },
            children: e.toUpperCase()
          }, e))
        }), (0, t.jsx)("button", {
          type: "button",
          onClick: () => {
            c("y");
            let e = g.coverShelfFlapInteractionTuneRef.current;
            e.gainMul = 1.2;
            e.smoothMul = 1;
            e.maxOpenRad = g.COVER_FLAP_OPEN_MAX_RAD;
            n(220);
            s(Math.round(g.COVER_FLAP_OPEN_MAX_RAD * 180 / Math.PI));
          },
          style: {
            padding: "6px 10px",
            fontSize: 11,
            fontWeight: 600,
            borderRadius: 6,
            border: "1px solid rgba(255,255,255,0.2)",
            background: "rgba(255,255,255,0.06)",
            color: "#aaa",
            cursor: "pointer"
          },
          children: "Reset defaults"
        })]
      })]
    })
  });
};

export function m76471$(name) {
  switch (name) {
    case "f":
      return _x;
  }
  return undefined;
}

export const m76471 = __ns(m76471$);

export function m77368$(name) {
  switch (name) {
    case "f":
      return _x2;
  }
  return undefined;
}

export const m77368 = __ns(m77368$);

export function m8571$(name) {
  switch (name) {
    case "f":
      return _x3;
  }
  return undefined;
}

export const m8571 = __ns(m8571$);
