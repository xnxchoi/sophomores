// @ts-nocheck -- mechanical port of stripe.press modules 91519, 75015, 43261, 8824, 21344, 15124, 11743, 99671, 7244, 58010, 22866, 17736, 26221, 72987, 92784, 27166, 76857, 23958, 30239, 22530, 84725, 75103 (the scene's parts, gestures among them),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91398 from "react/jsx-runtime";
import * as m91788 from "react";
import * as m30943 from "react-dom";
import * as m50016 from "../hub";
import * as m31810 from "../lib/r3f-create-portal";
import * as m82936 from "../lib/r3f-use-frame";
import * as m32369 from "../lib/three-core";
import { m73726$ } from "./m73726";
import { m45610$ } from "./m73726";
import * as m92381 from "../lib/r3f-use-three";
import * as m77964 from "../lib/r3f-use-loader";
import * as m99891 from "../lib/ktx2";
import { m48585$ } from "./m48585";
import * as m78424 from "../lib/three-renderer";
import { m64284$ } from "./m64284";
import { m99205$ } from "./m64284";
import { m69444$ } from "./m69444";
import { m48180$ } from "./m69444";
import { m49322$ } from "./m69444";
import { m28137$ } from "./m69444";
import { m14013$ } from "./m69444";
import { m12312$ } from "./m69444";
import { m23736$ } from "./m23736";
import { m55946$ } from "./m55946";
import { m28810$ } from "./m28810";
import * as m59915 from "../stand-ins/zine-assets";
import * as m87736 from "../scene-math";
import { m19592$ } from "./m19592";
import { m64691$ } from "./m64691";
import { m11566$ } from "./m11566";
import { m63320$ } from "./m63320";
import { m67291$ } from "./m67291";
import * as m63913 from "../sound-bridge";
import { m47525$ } from "./m69444";
import * as m44535 from "../velocity-tracker";
import * as m97564 from "../stand-ins/debug-scroll";
import { m1364$ } from "./m1364";
import * as m45312 from "../artifacts-tuning";
import * as m67168 from "../catalogue";
import { m50883$ } from "./m50883";
import * as m60522 from "../lib/r3f";
import { m72889$ } from "./m72889";
import * as m63142 from "../lib/geometry-utils";
import { m97967$ } from "./m97967";
import * as m60814 from "../stand-ins/styled";
import { m63862$ } from "./m63862";
var t = m91398;
var r = m91788;
var n = m30943;
var a = m50016;
function i({
  size: e = 52
}) {
  let r = e / 2;
  let n = e * 0.38;
  return (0, t.jsxs)("svg", {
    width: e,
    height: e,
    viewBox: `0 0 ${e} ${e}`,
    style: {
      flexShrink: 0
    },
    "aria-hidden": true,
    children: [(0, t.jsx)("text", {
      x: r,
      y: 11,
      textAnchor: "middle",
      fill: "#8b909e",
      fontSize: 9,
      fontFamily: "ui-monospace, monospace",
      children: "World axes (+)"
    }), (0, t.jsx)("line", {
      x1: r,
      y1: r,
      x2: r + n,
      y2: r,
      stroke: "#e06666",
      strokeWidth: 2.2,
      strokeLinecap: "round"
    }), (0, t.jsx)("text", {
      x: r + n + 4,
      y: r + 4,
      fill: "#e06666",
      fontSize: 11,
      fontWeight: 700,
      fontFamily: "ui-monospace, monospace",
      children: "X"
    }), (0, t.jsx)("line", {
      x1: r,
      y1: r,
      x2: r,
      y2: r - n,
      stroke: "#5cb85c",
      strokeWidth: 2.2,
      strokeLinecap: "round"
    }), (0, t.jsx)("text", {
      x: r + 3,
      y: r - n - 4,
      fill: "#5cb85c",
      fontSize: 11,
      fontWeight: 700,
      fontFamily: "ui-monospace, monospace",
      children: "Y"
    }), (0, t.jsx)("line", {
      x1: r,
      y1: r,
      x2: r + n * 0.65,
      y2: r + n * 0.65,
      stroke: "#6b9bd1",
      strokeWidth: 2.2,
      strokeLinecap: "round"
    }), (0, t.jsx)("text", {
      x: r + n * 0.65 + 5,
      y: r + n * 0.65 + 5,
      fill: "#6b9bd1",
      fontSize: 11,
      fontWeight: 700,
      fontFamily: "ui-monospace, monospace",
      children: "Z"
    }), (0, t.jsx)("circle", {
      cx: r,
      cy: r,
      r: 3,
      fill: "#a8acb8"
    })]
  });
}
function l(e, r) {
  return (0, t.jsxs)("div", {
    style: {
      display: "grid",
      gridTemplateColumns: "1fr auto",
      gap: 8,
      fontSize: 11,
      lineHeight: 1.35,
      fontVariantNumeric: "tabular-nums"
    },
    children: [(0, t.jsx)("span", {
      style: {
        color: "#8f94a0"
      },
      children: e
    }), (0, t.jsx)("span", {
      style: {
        color: "#e8eaef",
        textAlign: "right"
      },
      children: r
    })]
  });
}
const _x = function ({
  snapshotRef: e,
  inline: o
}) {
  let [s, u] = (0, r.useState)(null);
  (0, r.useEffect)(() => {
    let t = 0;
    let r = () => {
      u(e.current);
      t = requestAnimationFrame(r);
    };
    t = requestAnimationFrame(r);
    return () => cancelAnimationFrame(t);
  }, [e]);
  if (typeof document === "undefined") {
    return null;
  }
  let c = (0, t.jsxs)("div", {
    style: {
      maxWidth: "min(420px, calc(100vw - 28px))",
      padding: "10px 12px",
      borderRadius: 10,
      background: "rgba(10, 11, 14, 0.88)",
      border: "1px solid rgba(255,255,255,0.1)",
      boxShadow: "0 8px 28px rgba(0,0,0,0.45)",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, monospace",
      color: "#d4d7de"
    },
    children: [(0, t.jsxs)("div", {
      style: {
        display: "flex",
        gap: 12,
        alignItems: "flex-start"
      },
      children: [(0, t.jsx)(i, {}), (0, t.jsxs)("div", {
        style: {
          flex: 1,
          minWidth: 0
        },
        children: [(0, t.jsx)("div", {
          style: {
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.06em",
            color: "#6d7380",
            marginBottom: 8
          },
          children: "COVER / PAGES1 / PAGES2 — local bone & node (deg)"
        }), s ? (0, t.jsxs)("div", {
          style: {
            display: "flex",
            flexDirection: "column",
            gap: 5
          },
          children: [s.pages1HudInteriorMesh ? l(`pages1.rotation.y (−${s.pages1CoverChainRotationGain}\xd7 Σ front-cover chain swing)`, s.pages1RotationYDeg.toFixed(2)) : (0, t.jsxs)(t.Fragment, {
            children: [l("pages1 rotation.y", s.pages1RotationYDeg.toFixed(2)), l("pages1 euler Y (from quat)", s.pages1EulerYDeg.toFixed(2))]
          }), (0, t.jsx)("div", {
            style: {
              fontSize: 10,
              color: "#7a808c",
              marginBottom: 2
            },
            children: "pages1 euler XYZ"
          }), (0, t.jsx)("div", {
            style: {
              fontSize: 10,
              color: "#aeb4c4",
              marginBottom: 2
            },
            children: `${s.pages1EulerDeg.x.toFixed(1)} \xb7 ${s.pages1EulerDeg.y.toFixed(1)} \xb7 ${s.pages1EulerDeg.z.toFixed(1)}`
          }), (0, t.jsx)("div", {
            style: {
              height: 1,
              background: "rgba(255,255,255,0.08)",
              margin: "4px 0"
            }
          }), s.pages2HudInteriorMesh ? l(`pages2.rotation.y (+${s.pages2CoverChainRotationGain.toFixed(2)}\xd7 back hinge rad)`, s.pages2RotationYDeg.toFixed(2)) : (0, t.jsxs)(t.Fragment, {
            children: [l("pages2 rotation.y", s.pages2RotationYDeg.toFixed(2)), l("pages2 euler Y (from quat)", s.pages2EulerYDeg.toFixed(2))]
          }), l("frontcover1 euler Z", s.frontCoverEulerZDeg.toFixed(2)), l("backcover1 euler Z (Δ bind)", s.backCoverEulerZDeltaDeg.toFixed(2)), l("backcover1 euler Z (raw)", s.backCoverEulerZDeg.toFixed(2)), l("backcover1 euler Z bind", s.backCoverEulerZBindDeg.toFixed(2)), (0, t.jsx)("div", {
            style: {
              height: 1,
              background: "rgba(255,255,255,0.08)",
              margin: "4px 0"
            }
          }), l("front Δ (drive)", s.frontDeltaDeg.toFixed(2)), l("back swing (root hinge)", s.backSwingDeg.toFixed(2)), l("back chain Σ euler (drive)", s.backChainEulerSwingSumDeg.toFixed(2)), (0, t.jsx)("div", {
            style: {
              height: 1,
              background: "rgba(255,255,255,0.08)",
              margin: "4px 0"
            }
          }), (0, t.jsx)("div", {
            style: {
              fontSize: 10,
              color: "#7a808c",
              marginBottom: 2
            },
            children: "frontcover1 euler XYZ"
          }), (0, t.jsx)("div", {
            style: {
              fontSize: 10,
              color: "#aeb4c4"
            },
            children: `${s.frontEulerDeg.x.toFixed(1)} \xb7 ${s.frontEulerDeg.y.toFixed(1)} \xb7 ${s.frontEulerDeg.z.toFixed(1)}`
          }), (0, t.jsx)("div", {
            style: {
              fontSize: 10,
              color: "#7a808c",
              marginBottom: 2
            },
            children: "backcover1 euler XYZ"
          }), (0, t.jsx)("div", {
            style: {
              fontSize: 10,
              color: "#aeb4c4"
            },
            children: `${s.backEulerDeg.x.toFixed(1)} \xb7 ${s.backEulerDeg.y.toFixed(1)} \xb7 ${s.backEulerDeg.z.toFixed(1)}`
          }), (0, t.jsx)("div", {
            style: {
              height: 1,
              background: "rgba(255,255,255,0.08)",
              margin: "4px 0"
            }
          }), l("open axis", s.axisKey), l("premultiply open", s.premultiply ? "true" : "false"), l("invert back dir", s.invertBack ? "true" : "false"), l("drive pages2", s.drivePages2 ? "true" : "false"), l("pages2 tilt axis", `[${s.pages2TiltAxis.map(e => e.toFixed(2)).join(", ")}]`), l("pages2 tilt max (prop)", `${s.pages2TiltFullRadDeg.toFixed(1)}\xb0`), l("pages2 tilt gain", s.pages2TiltGain.toFixed(2)), l("page stack fan", s.pageStackFanMode), l("stack clip ↔ covers", s.pageStackCoupleToCovers ? "true" : "false")]
        }) : (0, t.jsx)("div", {
          style: {
            fontSize: 11,
            color: "#666"
          },
          children: "…"
        })]
      })]
    }), (0, t.jsxs)("div", {
      style: {
        fontSize: 9,
        color: "#5c616d",
        marginTop: 8,
        lineHeight: 1.3
      },
      children: ["Euler components use each bone/node ", (0, t.jsx)("strong", {
        style: {
          color: "#7d8699"
        },
        children: "rotation.order"
      }), " after pose. Raw euler **Z** often ≠ 0 at bind (glTF rest pose). **Δ bind** is the swing relative to that rest."]
    })]
  });
  if (o) {
    return c;
  } else {
    return (0, n.createPortal)((0, t.jsx)("div", {
      style: {
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: a.BOOK_STACK_DEV_HUD_Z_INDEX
      },
      children: (0, t.jsx)("div", {
        style: {
          position: "absolute",
          left: 14,
          bottom: a.BOOK_STACK_DEV_HUD_CLEAR_BOTTOM_ZONE_PX
        },
        children: c
      })
    }), document.body);
  }
};
var o = m31810;
var s = m82936;
var u = m32369;
let c = Math.PI / 2;
function d(e) {
  if (e.brakeStartMs != null) {
    e.brakeStartMs = null;
    e.sleeping = false;
    if (e.snapTarget !== null) {
      e.spineAngularVelocity = Math.sign(e.snapTarget - e.spineAngle) * 0.08;
    }
  }
}
class p {
  gravityDropScales;
  tipFoldBlends;
  gravityDropStartMs = null;
  lastDraggedId = null;
  turnFiredForId = null;
  currentPageChangedFrame = false;
  constructor(e) {
    this.gravityDropScales = Array(e).fill(0);
    this.tipFoldBlends = Array(e).fill(0);
  }
  resetGravityDrop() {
    this.gravityDropStartMs = null;
    this.gravityDropScales.fill(0);
    this.tipFoldBlends.fill(0);
  }
  resetAll(e) {
    this.lastDraggedId = null;
    this.turnFiredForId = null;
    this.currentPageChangedFrame = false;
    this.gravityDropStartMs = null;
    this.gravityDropScales.fill(0);
    this.tipFoldBlends.fill(0);
  }
  onCurrentPageChanged() {
    this.currentPageChangedFrame = true;
  }
  clearSettledState() {
    this.lastDraggedId = null;
    this.turnFiredForId = null;
  }
  step(e, t) {
    let r;
    let n;
    let {
      totalPages: a,
      damping: i,
      currentPage: l,
      closing: o,
      rawLip: s,
      holdUprightPhase: u,
      exitedHoldUpright: d,
      tipFoldSetting: p,
      allowTurnEvents: h,
      dtNorm: f
    } = e;
    if (!u && !o && s > 0.01 && this.gravityDropStartMs === null || o && s > 0) {
      this.gravityDropStartMs = performance.now();
      this.gravityDropScales.fill(0);
      this.tipFoldBlends.fill(0);
    } else if (s <= 0.01) {
      this.gravityDropStartMs = null;
      this.gravityDropScales.fill(0);
      this.tipFoldBlends.fill(0);
    }
    if (this.gravityDropStartMs !== null) {
      let e = performance.now() - this.gravityDropStartMs;
      for (let t = 0; t < a; t++) {
        if (o) {
          this.gravityDropScales[t] += (0 - this.gravityDropScales[t]) * (1 - Math.pow(0.98, f));
          if (this.gravityDropScales[t] < 0.001) {
            this.gravityDropScales[t] = 0;
          }
        } else {
          let r = Math.max(0, Math.min(1, (e - (50 + (a - 1 - t) * 50)) / 400));
          let n = r * r * (3 - r * 2);
          this.gravityDropScales[t] = n;
        }
      }
    }
    let m = 0;
    for (let e = 0; e < a; e++) {
      let r = t[e];
      if (!r.isDragging && r.brakeStartMs == null && r.snapTarget !== null && r.snapTarget !== c && Math.abs(r.spineAngle - r.snapTarget) > 0.15) {
        m++;
      }
    }
    for (let e = 0; e < a; e++) {
      let a = t[e];
      if (a.wasDraggingPrev && !a.isDragging && (this.lastDraggedId = a.id, this.turnFiredForId = null, h)) {
        let t = a.snapTarget === Math.PI && a.spineAngle >= Math.PI / 2 && e === l;
        let i = a.snapTarget === 0 && a.spineAngle <= Math.PI / 2 && e === l - 1;
        if (t) {
          this.turnFiredForId = a.id;
          r = "forward";
          n = Math.min(1, Math.abs(a.spineAngularVelocity) / 0.15);
        } else if (i) {
          this.turnFiredForId = a.id;
          r = "backward";
          n = Math.min(1, Math.abs(a.spineAngularVelocity) / 0.15);
        }
      }
      let g = !a.isDragging && a.snapTarget === null && Math.abs(a.spineAngularVelocity) > 0.0001;
      let x = this.lastDraggedId === a.id;
      let v = a.snapTarget !== null && a.snapTarget !== c && Math.abs(a.spineAngle - a.snapTarget) > 0.1 && Math.abs(a.spineAngularVelocity) > 0.001;
      let y = !o && !u && a.snapTarget !== null && a.snapTarget !== c && a.spineAngle > 0.1 && a.spineAngle < Math.PI - 0.1;
      let b = g || x || v || y || a.brakeStartMs != null || this.currentPageChangedFrame;
      if (!a.isDragging && !b) {
        a.snapTarget;
        if (o && s < 0.995 || u) {
          a.snapTarget = c;
        } else {
          if (d) {
            if (e < l) {
              a.snapTarget = Math.PI;
            } else {
              a.snapTarget = 0;
            }
          }
          if (e < l) {
            a.snapTarget = Math.PI;
          } else if (e > l) {
            a.snapTarget = 0;
          } else if (e === l) {
            if (a.snapTarget !== c || u || o) {
              if (a.spineAngle > Math.PI * 0.75 && a.snapTarget === Math.PI) {
                a.snapTarget = 0;
              }
            } else {
              a.snapTarget = 0;
            }
          }
        }
      }
      if (a.isDragging) {
        let e = a.spineAngle;
        let t = 1 - Math.pow(0.4, f);
        a.spineAngle += (a.dragTargetAngle - a.spineAngle) * t;
        a.spineAngularVelocity = (a.spineAngle - e) / Math.max(f, 0.0001);
      }
      if (!a.isDragging && (a.snapTarget !== null || Math.abs(a.spineAngularVelocity) > 0.0001 || a.brakeStartMs != null)) {
        let t = a.spineAngle;
        let o = a.brakeStartMs != null ? Math.min(1, Math.max(0, (performance.now() - a.brakeStartMs) / 400)) : null;
        let s = o === null ? 1 : 1 - o;
        let u = o === null ? 0 : 0.035 + o * 0.46499999999999997;
        if (a.snapTarget === null) {
          let e = (a.spineAngle > Math.PI / 2 ? Math.PI : 0) - a.spineAngle;
          let t = Math.sign(e) * 0.003 * Math.sin(Math.min(Math.abs(e), Math.PI / 2)) * f * s;
          a.spineAngularVelocity += t;
          a.spineAngularVelocity *= Math.pow(Math.max(0, 0.985 - u), f);
          if (o !== null && o >= 1) {
            a.spineAngularVelocity = 0;
          }
          a.spineAngle += a.spineAngularVelocity * f;
          if (a.spineAngle <= 0) {
            a.spineAngle = 0;
            a.spineAngularVelocity = 0;
          } else if (a.spineAngle >= Math.PI) {
            a.spineAngle = Math.PI;
            a.spineAngularVelocity = 0;
          }
          if (Math.abs(a.spineAngularVelocity) < 0.001 && (a.spineAngle < 0.05 || a.spineAngle > Math.PI - 0.05)) {
            a.snapTarget = a.spineAngle > Math.PI / 2 ? Math.PI : 0;
            a.trailOrigin = a.snapTarget === Math.PI ? 0 : Math.PI;
          }
        } else {
          let e = a.snapTarget - a.spineAngle;
          let t = Math.abs(e);
          let r = Math.sign(e);
          if (m > 1 && o === null) {
            let e = f * 0.18;
            if (t <= e) {
              a.spineAngle = a.snapTarget;
              a.spineAngularVelocity = 0;
            } else {
              a.spineAngle += r * e;
              a.spineAngularVelocity = r * 0.18;
            }
          } else {
            let e = r * 0.008 * Math.sin(Math.min(t, Math.PI / 2)) * f * s;
            let n = 1 - Math.min(t / (Math.PI * 0.3), 1);
            let l = Math.min(0.98, i * 0.4 + n * n * 0.55 + u);
            a.spineAngularVelocity += e;
            a.spineAngularVelocity *= Math.pow(1 - l, f);
            if (o !== null && o >= 1) {
              a.spineAngularVelocity = 0;
            }
            a.spineAngle += a.spineAngularVelocity * f;
          }
          if (a.spineAngle < 0) {
            a.spineAngle = 0;
            a.spineAngularVelocity = 0;
          }
          if (a.spineAngle > Math.PI) {
            a.spineAngle = Math.PI;
            a.spineAngularVelocity = 0;
          }
          if (t < 0.005 && Math.abs(a.spineAngularVelocity) < 0.0005) {
            a.spineAngle = a.snapTarget;
            a.spineAngularVelocity = 0;
            if (a.id === this.lastDraggedId) {
              this.lastDraggedId = null;
            }
          }
        }
        if (h && a.id === this.lastDraggedId && this.turnFiredForId !== a.id) {
          let i = a.snapTarget === Math.PI && a.spineAngle >= Math.PI / 2 && t < Math.PI / 2;
          let o = a.snapTarget === 0 && a.spineAngle <= Math.PI / 2 && t >= Math.PI / 2 && e === l - 1;
          if (i) {
            this.turnFiredForId = a.id;
            r = "forward";
            n = Math.min(1, Math.abs(a.spineAngularVelocity) / 0.15);
          } else if (o) {
            this.turnFiredForId = a.id;
            r = "backward";
            n = Math.min(1, Math.abs(a.spineAngularVelocity) / 0.15);
          }
        }
      }
      let w = this.gravityDropScales[e] ?? 1;
      let M = Math.max(0, Math.min(1, 1 - (1 - Math.min(a.spineAngle, Math.PI - a.spineAngle) / (Math.PI * 0.15))));
      let S = w > 0.01 ? p * w * M : 0;
      let R = 1 - Math.pow(0.98, f);
      this.tipFoldBlends[e] += (S - this.tipFoldBlends[e]) * R;
      a.wasDraggingPrev = a.isDragging;
    }
    for (let e = 0; e < a - 1; e++) {
      let r = t[e];
      let n = t[e + 1];
      let a = Math.max(this.tipFoldBlends[e] ?? 0, this.tipFoldBlends[e + 1] ?? 0);
      let i = Math.min(1, Math.max(0, (Math.PI - r.spineAngle) / 0.15));
      let l = (0.02 + a * 0.04) * i * i * (3 - i * 2);
      let o = r.spineAngle - l;
      if (n.spineAngle > o) {
        n.spineAngle = Math.max(0, o);
        n.spineAngularVelocity = Math.min(n.spineAngularVelocity, r.spineAngularVelocity);
      }
    }
    this.currentPageChangedFrame = false;
    return {
      turnCompleted: r,
      turnSpeed: n,
      gravityDropScales: this.gravityDropScales,
      tipFoldBlends: this.tipFoldBlends
    };
  }
}
var h = __ns(m73726$);
var f = __ns(m45610$);
var m = m92381;
var g = m77964;
var x = m99891;
var v = __ns(m48585$);
var y = m78424;
var b = __ns(m64284$);
var w = __ns(m99205$);
var M = __ns(m69444$);
var S = __ns(m48180$);
var R = __ns(m49322$);
var k = __ns(m28137$);
var E = __ns(m14013$);
let C = `
#define PHONG

varying vec2 vUv;
${E.h}
varying vec3 vNormal;

uniform sampler2D uPageMap;
uniform sampler2D uMarkerMap; // pencil black ink layer for this leaf/side (transparent where unmarked)
uniform sampler2D uHighlightMap; // highlighter layer: rgb = multiply color (yellow), a = coverage
uniform vec2 uPageMapRepeat; // albedo tiling (1,1 = normal page art; >1 tiles the repeated Press-logo endpaper page)
uniform float uBackBleedScale; // 1 = normal show-through of the back page; 0 = opaque (thick endpaper leaves: first/last)
uniform sampler2D uPageMapBack;
uniform sampler2D uBuckramMap;
uniform float uPageTurnProgress;
uniform sampler2D diffuseMapBase;
uniform sampler2D diffuseMapCustom;
uniform sampler2D bumpMapBase;
uniform sampler2D bumpMapCustom;
uniform float bumpScaleBase;
uniform float bumpScaleCustom;
uniform float uBookDiffuseTintMix;
/** 1 = sample bump + cover diffuse overlays; 0 = spread only, geometric normal (no cover maps). */
uniform float uBookMatchedMapsEnabled;
uniform vec3 specular;
uniform float shininess;
uniform float reflectiveness;
uniform float uOpacity;
uniform float uShadowGrain;
uniform float uTime;
uniform float uBounceScale;
uniform float uBounceIntensity;
uniform float uBounceVariation;
uniform vec3 uBounceColor;
uniform float uUvFlipX; // 1 on turned (mirrored) pages — flips vUv.x, so recover the true spine coord below

#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
${S.f}
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
${R.T}
${k.w}
${k.m}
float blendOverlay(float base, float blend) {
  return base < 0.5
    ? 2.0 * base * blend
    : 1.0 - 2.0 * (1.0 - base) * (1.0 - blend);
}

vec4 blendOverlay(vec4 base, vec4 blend) {
  return vec4(
    blendOverlay(base.r, blend.r),
    blendOverlay(base.g, blend.g),
    blendOverlay(base.b, blend.b),
    (base.a + blend.a) / 2.0
  );
}

vec2 dHdxy_fwd() {
  vec2 dSTdx = dFdx( vUv );
  vec2 dSTdy = dFdy( vUv );
  float scaleMax = max(bumpScaleBase, bumpScaleCustom);
  float scaleBaseNorm = bumpScaleBase / scaleMax;
  float scaleCustomNorm = bumpScaleCustom / scaleMax;

  float Hll = scaleMax * blendOverlay(
    0.5 + (texture2D( bumpMapBase,   vUv ).x - 0.5) * scaleBaseNorm,
    0.5 + (texture2D( bumpMapCustom, vUv ).x - 0.5) * scaleCustomNorm
  );

  float dBx = scaleMax * blendOverlay(
    0.5 + (texture2D( bumpMapBase,   vUv + dSTdx ).x - 0.5) * scaleBaseNorm,
    0.5 + (texture2D( bumpMapCustom, vUv + dSTdx ).x - 0.5) * scaleCustomNorm
  ) - Hll;

  float dBy = scaleMax * blendOverlay(
    0.5 + (texture2D( bumpMapBase,   vUv + dSTdy ).x - 0.5) * scaleBaseNorm,
    0.5 + (texture2D( bumpMapCustom, vUv + dSTdy ).x - 0.5) * scaleCustomNorm
  ) - Hll;

  return vec2( dBx, dBy );
}

vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
  vec3 vSigmaX = vec3( dFdx( surf_pos.x ), dFdx( surf_pos.y ), dFdx( surf_pos.z ) );
  vec3 vSigmaY = vec3( dFdy( surf_pos.x ), dFdy( surf_pos.y ), dFdy( surf_pos.z ) );
  vec3 vN = surf_norm;
  vec3 R1 = cross( vSigmaY, vN );
  vec3 R2 = cross( vN, vSigmaX );
  float fDet = dot( vSigmaX, R1 ) * faceDirection;
  vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
  return normalize( abs( fDet ) * surf_norm - vGrad );
}

vec2 dHdxy_buckramOnly(vec2 uv) {
  vec2 dSTdx = dFdx( uv );
  vec2 dSTdy = dFdy( uv );
  float Hll = bumpScaleBase * texture2D( uBuckramMap, uv ).x;
  float dBx = bumpScaleBase * texture2D( uBuckramMap, uv + dSTdx ).x - Hll;
  float dBy = bumpScaleBase * texture2D( uBuckramMap, uv + dSTdy ).x - Hll;
  return vec2( dBx, dBy );
}

void main() {
  vec3 normal;
  vec4 diffuseColor;

  if ( uBookMatchedMapsEnabled > 0.5 ) {
    normal = perturbNormalArb( -vViewPosition, normalize(vNormal), dHdxy_fwd(), 1.0 );
    vec2 pageUv = vec2(vUv.x, 1.0 - vUv.y);
    vec3 albedo = texture2D( uPageMap, pageUv * uPageMapRepeat ).rgb;
    float p = uPageTurnProgress;
    float edgeFade = 1.0 - clamp((p - 0.85) / 0.15, 0.0, 1.0);
    float outerBleed = mix(0.1, 0.3, clamp(p / 0.5, 0.0, 1.0)) * edgeFade * clamp(p * 50.0, 0.0, 1.0);
    float innerRise = clamp(p / 0.5, 0.0, 1.0) * 0.3;
    float innerFall = clamp((p - 0.5) / 0.2, 0.0, 1.0);
    float innerBleed = innerRise * (1.0 - innerFall) * edgeFade;
    float bleedStrength = mix(innerBleed, outerBleed, pageUv.x) * uBackBleedScale;
    vec2 backUv = vec2(1.0 - pageUv.x, pageUv.y);
    vec3 backBleed = texture2D(uPageMapBack, backUv, 1.0).rgb;
    albedo = mix(albedo, backBleed * 0.5 + albedo * 0.5, bleedStrength);
    // Blur reduced ~50% (mip bias 3.5→2.5 = half the footprint radius; jitter offsets halved).
    vec3 ghostBleed = (
        texture2D(uPageMapBack, backUv, 2.5).rgb
      + texture2D(uPageMapBack, backUv + vec2( 0.005,  0.0035), 2.5).rgb
      + texture2D(uPageMapBack, backUv + vec2(-0.004,  0.0045), 2.5).rgb
      + texture2D(uPageMapBack, backUv + vec2( 0.0035, -0.005), 2.5).rgb
      + texture2D(uPageMapBack, backUv + vec2(-0.0045, -0.0035), 2.5).rgb
    ) * 0.2;
    float ghostMix = (0.0672 + 0.126 * sin(p * PI)) * uBackBleedScale * 0.6;
    albedo = mix(albedo, ghostBleed, ghostMix);
    // Marker-tool ink: composite black over the page art where the user drew (alpha = ink coverage).
    vec4 highlightInk = texture2D(uHighlightMap, pageUv);
    albedo *= mix(vec3(1.0), highlightInk.rgb, highlightInk.a); // highlighter MULTIPLIES onto the art
    vec4 markerInk = texture2D(uMarkerMap, pageUv);
    albedo = mix(albedo, vec3(0.0), markerInk.a); // pencil ink over the top
    diffuseColor = vec4(albedo, uOpacity);
  } else {
    vec2 pageUv = vec2(vUv.x, 1.0 - vUv.y);
    // Shared paper bump: top 1/4 of the source is blank — scale the sampled region up 25% to crop it.
    normal = perturbNormalArb( -vViewPosition, normalize(vNormal), dHdxy_buckramOnly(pageUv * 0.75), 1.0 );
    vec3 albedo = texture2D( uPageMap, pageUv * uPageMapRepeat ).rgb;
    float p = uPageTurnProgress;
    float edgeFade = 1.0 - clamp((p - 0.85) / 0.15, 0.0, 1.0);
    float outerBleed = mix(0.1, 0.3, clamp(p / 0.5, 0.0, 1.0)) * edgeFade * clamp(p * 50.0, 0.0, 1.0);
    float innerRise = clamp(p / 0.5, 0.0, 1.0) * 0.3;
    float innerFall = clamp((p - 0.5) / 0.2, 0.0, 1.0);
    float innerBleed = innerRise * (1.0 - innerFall) * edgeFade;
    float bleedStrength = mix(innerBleed, outerBleed, pageUv.x) * uBackBleedScale;
    vec2 backUv = vec2(1.0 - pageUv.x, pageUv.y);
    vec3 backBleed = texture2D(uPageMapBack, backUv, 1.0).rgb;
    albedo = mix(albedo, backBleed * 0.5 + albedo * 0.5, bleedStrength);
    // Blur reduced ~50% (mip bias 3.5→2.5 = half the footprint radius; jitter offsets halved).
    vec3 ghostBleed = (
        texture2D(uPageMapBack, backUv, 2.5).rgb
      + texture2D(uPageMapBack, backUv + vec2( 0.005,  0.0035), 2.5).rgb
      + texture2D(uPageMapBack, backUv + vec2(-0.004,  0.0045), 2.5).rgb
      + texture2D(uPageMapBack, backUv + vec2( 0.0035, -0.005), 2.5).rgb
      + texture2D(uPageMapBack, backUv + vec2(-0.0045, -0.0035), 2.5).rgb
    ) * 0.2;
    float ghostMix = (0.0672 + 0.126 * sin(p * PI)) * uBackBleedScale * 0.6;
    albedo = mix(albedo, ghostBleed, ghostMix);
    // Marker-tool ink: composite black over the page art where the user drew (alpha = ink coverage).
    vec4 highlightInk = texture2D(uHighlightMap, pageUv);
    albedo *= mix(vec3(1.0), highlightInk.rgb, highlightInk.a); // highlighter MULTIPLIES onto the art
    vec4 markerInk = texture2D(uMarkerMap, pageUv);
    albedo = mix(albedo, vec3(0.0), markerInk.a); // pencil ink over the top
    diffuseColor = vec4(albedo, uOpacity);
  }
${k.H}

  float specularStrength = reflectiveness;

  ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );

  #include <lights_phong_fragment>
  #include <lights_fragment_begin>
  #include <lights_fragment_maps>
  #include <lights_fragment_end>

  vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse
                     + reflectedLight.directSpecular + reflectedLight.indirectSpecular;

  // Inter-page bounce reflection: brighten the curl where its normal turns toward the facing page (near the
  // gutter), with a broad grazing sheen so it reads as a reflection, not a flat wash. Geometry-driven, keyed to
  // the curl-aware vNormal + gutter proximity. uBounce*: Intensity = strength, Scale = reach, Variation = sharpness.
  vec2 pageUvB = vec2(vUv.x, 1.0 - vUv.y);   // pageUv is block-scoped above; recompute for the gutter gradient
  vec3 Nb = normalize(vNormal);
  vec3 viewDirB = normalize(vViewPosition);
  // Distance from the spine, flip-independent: turned pages mirror vUv.x, so the spine sits at x=1 there.
  float spineCoord = mix(pageUvB.x, 1.0 - pageUvB.x, uUvFlipX);
  float gutterFall = pow(1.0 - smoothstep(0.0, max(0.05, uBounceScale), spineCoord), max(0.25, uBounceVariation));
  float curlLift = pow(clamp(1.0 - abs(dot(Nb, viewDirB)), 0.0, 1.0), 1.5);   // extra on the tilted/curled surface
  float refl = gutterFall * (0.8 + 0.6 * curlLift);
  outgoingLight += uBounceColor * refl * uBounceIntensity * 0.6;
  // Gutter contact shade: a narrow band where the spread dives into the spine, deeper where the page curls away from
  // view. Quadratic falloff so it stays a crease shade rather than a wash over the bounce glow above; it leans toward
  // the lights' hue as it deepens so it isn't grey.
  float gutterBand = 1.0 - smoothstep(0.0, 0.14, spineCoord);
  float gutterShade = 0.18 * gutterBand * gutterBand * (0.6 + 0.4 * curlLift);
  // The crease itself: a much narrower, darker core down the very middle of the gutter, on top of the band, so the
  // spread reads as diving into the spine rather than just dimming toward it (Nick, 2026-11-13). Cubed, so it is gone
  // within a few percent of the page width and never reaches the text column.
  float gutterCore = 1.0 - smoothstep(0.0, 0.045, spineCoord);
  gutterShade = min(0.6, gutterShade + 0.34 * gutterCore * gutterCore * gutterCore);
  outgoingLight *= (1.0 - gutterShade) * mix(vec3(1.0), occlusionLightHue(), clamp(gutterShade * 3.3, 0.0, 0.6));

  // Film grain — stronger in shadows, animated like shadow catcher. COLORED (not monochromatic): each channel gets
  // its own independent noise (different seeds) so it reads like real film grain, not a grey luminance dither.
  vec2 grainCoord = gl_FragCoord.xy + fract(uTime * 7.13) * 100.0;
  vec3 grain = vec3(
    fract(sin(dot(grainCoord, vec2(12.9898, 78.233))) * 43758.5453),
    fract(sin(dot(grainCoord, vec2(39.3467, 11.1357))) * 24634.6345),
    fract(sin(dot(grainCoord, vec2(63.7264, 92.1234))) * 19928.1863)
  ) - 0.5;
  float grainLum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
  float grainShadowMask = 0.3 + 0.7 * (1.0 - smoothstep(0.3, 1.2, grainLum));
  outgoingLight += grain * grainShadowMask * uShadowGrain * 0.75;
${k.K}

  // Page-edge thickness illusion — only reveals when that edge rotates toward the camera.
  {
    float edgeBand = 0.006;
    vec3 viewDir = normalize(vViewPosition);
    vec3 N = normalize(vNormal);
    vec3 T = normalize(dFdx(vViewPosition));
    vec3 B = normalize(dFdy(vViewPosition));
    float foreVis = max(0.0, dot(viewDir, T));
    float topVis = max(0.0, dot(viewDir, B));
    float botVis = max(0.0, dot(viewDir, -B));
    float foreEdge = smoothstep(1.0 - edgeBand, 1.0, vUv.x) * foreVis;
    float topEdge = smoothstep(1.0 - edgeBand, 1.0, vUv.y) * topVis;
    float botEdge = smoothstep(edgeBand, 0.0, vUv.y) * botVis;
    float edge = max(foreEdge, max(topEdge, botEdge));
    float facingCamera = abs(dot(N, viewDir));
    float edgeLighting = mix(1.4, 0.7, facingCamera);
    outgoingLight = mix(outgoingLight, outgoingLight * edgeLighting, edge);
  }

${E.T}
  gl_FragColor = vec4( outgoingLight, diffuseColor.a );
}
`;
var P = __ns(m12312$);
var L = __ns(m23736$);
var I = __ns(m55946$);
var _ = __ns(m28810$);
var F = m59915;
var j = m87736;
var T = __ns(m19592$);
let A = {
  derivatives: true
};
let O = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4////fwAJ+wP9KobjigAAAABJRU5ErkJggg==";
function D(e, t, r, n, a, i, l, o, s) {
  return {
    uUvFlipX: {
      value: i
    },
    uChainData: {
      value: t
    },
    uPageWidth: {
      value: r
    },
    uPageHeight: {
      value: n
    },
    uStretchDebug: E.x,
    uNormalSign: {
      value: a
    },
    uPageMap: {
      value: e
    },
    uPageMapBack: {
      value: e
    },
    uPageMapRepeat: {
      value: new u.wq(1, 1)
    },
    uBackBleedScale: {
      value: 1
    },
    uFoilMap: {
      value: null
    },
    uFoilAmount: {
      value: 0
    },
    uBuckramMap: {
      value: e
    },
    uMarkerMap: {
      value: (0, P.E)()
    },
    uHighlightMap: {
      value: (0, P.E)()
    },
    bumpScaleBase: {
      value: 0.0416
    },
    uShadowGrain: {
      value: 0.15
    },
    uTime: {
      value: 0
    },
    uPageTurnProgress: {
      value: 0
    },
    uCurlAmount: {
      value: 0
    },
    uCurlPower: {
      value: 0.77
    },
    uCurlAngle: {
      value: 0
    },
    uCurlPivotU: {
      value: 0.25
    },
    uCurlPivotV: {
      value: 0.5
    },
    uCurlSpan: {
      value: 40
    },
    uCurlStretch: {
      value: 0
    },
    uCurlLiftSign: {
      value: 1
    },
    specular: {
      value: s.clone()
    },
    shininess: {
      value: l
    },
    reflectiveness: {
      value: o
    },
    uOpacity: {
      value: 1
    },
    uBounceScale: {
      value: 0.5
    },
    uBounceIntensity: {
      value: 1
    },
    uBounceVariation: {
      value: 1
    },
    uBounceColor: {
      value: new u.Es(1, 0.92, 0.8)
    },
    uPhysicsShadowPcfRadiusMul: {
      value: 1
    },
    uPhysicsShadowPasses: {
      value: 1
    },
    uPhysicsShadowColorDark: {
      value: new u.Es(0, 0, 0)
    },
    uPhysicsShadowColorMid: {
      value: new u.Es(0.5, 0.5, 0.5)
    },
    uPhysicsShadowColorLight: {
      value: new u.Es(1, 1, 1)
    },
    uHologramIntensity: {
      value: 0
    },
    uHologramTime: {
      value: 0
    },
    uHologramMouse: {
      value: new u.wq(0, 0)
    },
    uHologramScanlineFreq: {
      value: 817
    },
    uHologramScanlineSpeed: {
      value: 10
    },
    uHologramScanlineStrength: {
      value: 0.055
    },
    uHologramChromaticStrength: {
      value: 0.0147
    },
    uHologramLightBoost: {
      value: 0
    },
    uHologramWaveAmpMul: {
      value: 1
    },
    uHologramChromaticTimeMul: {
      value: 0
    },
    uHologramTint: {
      value: new u.cE(0.004, 0.015, 0.087)
    },
    uRadioIntensity: {
      value: 0
    },
    uRadioTime: {
      value: 0
    },
    uRadioRingFreq: {
      value: 44
    },
    uRadioRingSpeed: {
      value: 1.6
    },
    uRadioRingStrength: {
      value: 0.16
    },
    uRadioDisplaceAmp: {
      value: 0.12
    },
    uRadioNormalAmp: {
      value: 0.6
    },
    uRadioNoiseAmp: {
      value: 0.16
    },
    uRadioNoiseScale: {
      value: 42
    },
    uRadioNoiseSpeed: {
      value: 7
    },
    uRadioCenter: {
      value: new u.wq(0.78, 0.72)
    },
    uRadioTint: {
      value: new u.cE(0.02, 0.06, 0.09)
    },
    ...y.O.lights
  };
}
function B(e, t, r, n, a, i, l, o, s, u, c, d, p) {
  return {
    ...D(e, t, r, n, a, i, l, o, s),
    diffuseMapBase: {
      value: u.diffuseMapBase
    },
    diffuseMapCustom: {
      value: u.diffuseMapCustom
    },
    bumpMapBase: {
      value: u.bumpMapBase
    },
    bumpMapCustom: {
      value: u.bumpMapCustom
    },
    bumpScaleBase: {
      value: c
    },
    bumpScaleCustom: {
      value: d
    },
    uBookDiffuseTintMix: {
      value: p
    },
    uBookMatchedMapsEnabled: {
      value: 1
    }
  };
}
let z = T.O * 0.5;
let N = ({
  chain: e,
  width: n,
  height: i,
  frontTexture: l,
  bookId: o,
  backTexture: c,
  wireframe: d = false,
  segments: p = 96,
  curlStrength: h = 0.8,
  curlFalloff: f = 1.5,
  pageState: y,
  physicsEnvBlendRef: S,
  useBookMatchedInteriorShading: k = false,
  interiorShadingTextures: N,
  rawPageColor: H = false,
  interiorBumpScaleBase: X = 0.03,
  interiorBumpScaleCustom: W = 0.1,
  bookDiffuseTintMix: U = 0.22,
  castShadow: Y = true,
  suppressCoverEffects: V = false,
  splitRef: $
}) => {
  let {
    gl: G
  } = (0, m.f)();
  let K = !!k && !!N;
  let Z = (0, r.useRef)(null);
  let q = (0, r.useRef)(null);
  let Q = (0, r.useRef)(null);
  let J = (0, r.useMemo)(() => {
    let e;
    let t;
    e = new Float32Array(L.c * 2 * 4);
    (t = new u.U7(e, L.c, 2, u.W1, u.h5)).minFilter = u.r8;
    t.magFilter = u.r8;
    t.wrapS = u.Jr;
    t.wrapT = u.Jr;
    t.flipY = false;
    t.needsUpdate = true;
    return t;
  }, []);
  let ee = (0, r.useCallback)(() => {
    (function (e, t, r) {
      let n = L.c * 4;
      let a = Math.min(L.c, e.nodeCount);
      let i = t.zOffset;
      let l = t.foreZ ?? i;
      let o = t.normalStackOffset ?? 0;
      for (let n = 0; n < a; n++) {
        let s = n / (a - 1);
        let u = e.positions[n * 2 + 1] + o + i + (l - i) * s;
        r[n * 4] = e.positions[n * 2];
        r[n * 4 + 1] = u < t.zFloor ? t.zFloor : u;
        r[n * 4 + 2] = 0;
        r[n * 4 + 3] = 1;
      }
      for (let e = a; e < L.c; e++) {
        r[e * 4] = r[(a - 1) * 4];
        r[e * 4 + 1] = r[(a - 1) * 4 + 1];
        r[e * 4 + 2] = 0;
        r[e * 4 + 3] = 1;
      }
      for (let e = 0; e < L.c; e++) {
        let t;
        let i;
        if (e === 0) {
          t = r[4] - r[0];
          i = r[5] - r[1];
        } else if (e >= a - 1) {
          t = r[e * 4] - r[(e - 1) * 4];
          i = r[e * 4 + 1] - r[(e - 1) * 4 + 1];
        } else {
          t = r[(e + 1) * 4] - r[(e - 1) * 4];
          i = r[(e + 1) * 4 + 1] - r[(e - 1) * 4 + 1];
        }
        let l = Math.sqrt(t * t + i * i);
        if (l > 1e-8) {
          t /= l;
          i /= l;
        } else {
          t = 1;
          i = 0;
        }
        r[n + e * 4] = t;
        r[n + e * 4 + 1] = i;
        r[n + e * 4 + 2] = 0;
        r[n + e * 4 + 3] = 1;
      }
    })(e, y, J.image.data);
    J.needsUpdate = true;
  }, [e, y, J]);
  let et = (0, r.useMemo)(() => ({
    chain: J.image.data,
    width: n,
    height: i
  }), [J, n, i]);
  let er = (0, r.useMemo)(() => new u.CQ(n, i, 48, Math.floor(i * 48 / n)), [n, i]);
  let en = !l || l.startsWith("#") ? O : l;
  let ea = !c || c.startsWith("#") ? O : c;
  let ei = (0, r.useMemo)(() => (0, v.K)("shared_bump_paper"), []);
  let el = (0, r.useCallback)(e => {
    e.setTranscoderPath("/basis/");
    (0, x.w)(G);
  }, [G]);
  let eo = (0, g.f)(x.R, ei, el);
  let es = (0, _.x)(en, ea);
  let eu = (0, r.useMemo)(() => ({
    ...es,
    buckram: eo
  }), [es, eo]);
  (0, r.useLayoutEffect)(() => {
    let e = (0, I.k)();
    let t = G.capabilities.getMaxAnisotropy();
    let r = e ? 1 : Math.min(16, Math.max(1, t));
    let n = (t, n) => {
      if (t) {
        if (t.colorSpace !== n) {
          t.colorSpace = n;
          t.needsUpdate = true;
        }
        t.minFilter = e ? u.VV : u.Q4;
        t.magFilter = u.VV;
        t.generateMipmaps = !e;
        t.anisotropy = r;
        try {
          G.initTexture(t);
        } catch {}
      }
    };
    let a = H ? u.Ik : u.nj;
    n(eu.pageFront, a);
    n(eu.pageBack, a);
    if (eu.buckram) {
      n(eu.buckram, u.Ik);
      eu.buckram.wrapS = u.FP;
      eu.buckram.wrapT = u.FP;
    }
    if (N) {
      n(N.diffuseMapBase, u.nj);
      n(N.diffuseMapCustom, u.nj);
      n(N.bumpMapBase, u.Ik);
      n(N.bumpMapCustom, u.Ik);
    }
  }, [G, eu, N, H]);
  let ec = (0, r.useMemo)(() => {
    let e = a.lookInsidePhysicsShaderTuningLiveRef.current;
    let t = new u.Es(e.specularR, e.specularG, e.specularB);
    return new u.Zg(K && N ? {
      polygonOffset: true,
      polygonOffsetFactor: -1.5,
      polygonOffsetUnits: -1.5,
      vertexShader: L.I,
      fragmentShader: C,
      uniforms: B(eu.pageFront, J, n, i, 1, 0, e.shininess, e.reflectiveness, t, N, X, W, U),
      side: u.de,
      wireframe: d,
      lights: true,
      defines: {
        USE_UV: ""
      },
      extensions: A,
      onBeforeCompile: R.d
    } : {
      polygonOffset: true,
      polygonOffsetFactor: -1.5,
      polygonOffsetUnits: -1.5,
      vertexShader: L.I,
      fragmentShader: M.f,
      uniforms: D(eu.pageFront, J, n, i, 1, 0, e.shininess, e.reflectiveness, t),
      side: u.de,
      wireframe: d,
      lights: true,
      defines: {
        USE_UV: ""
      },
      extensions: A,
      onBeforeCompile: R.d
    });
  }, [K, N, eu.pageFront, J, n, i, d, X, W, U]);
  let ed = (0, r.useRef)(null);
  let ep = (0, r.useRef)(null);
  let eh = (0, r.useMemo)(() => {
    let e = new u.QQ({
      depthPacking: u.Wq
    });
    let t = (0, L.g)(J, n, i);
    e.onBeforeCompile = e => {
      t(e);
      ed.current = e.uniforms;
    };
    return e;
  }, [J, n, i]);
  let ef = (0, r.useMemo)(() => {
    let e = new u.JA();
    let t = (0, L.N)(J, n, i);
    e.onBeforeCompile = e => {
      t(e);
      ep.current = e.uniforms;
    };
    return e;
  }, [J, n, i]);
  (0, r.useEffect)(() => () => {
    eh.dispose();
    ef.dispose();
  }, [eh, ef]);
  let em = (0, r.useMemo)(() => {
    let e = a.lookInsidePhysicsShaderTuningLiveRef.current;
    let t = new u.Es(e.specularR, e.specularG, e.specularB);
    return new u.Zg(K && N ? {
      polygonOffset: true,
      polygonOffsetFactor: -1.5,
      polygonOffsetUnits: -1.5,
      vertexShader: L.I,
      fragmentShader: C,
      uniforms: B(eu.pageBack, J, n, i, -1, 1, e.shininess, e.reflectiveness, t, N, X, W, U),
      side: u.tw,
      wireframe: d,
      lights: true,
      defines: {
        USE_UV: ""
      },
      extensions: A,
      onBeforeCompile: R.d
    } : {
      polygonOffset: true,
      polygonOffsetFactor: -1.5,
      polygonOffsetUnits: -1.5,
      vertexShader: L.I,
      fragmentShader: M.f,
      uniforms: D(eu.pageBack, J, n, i, -1, 1, e.shininess, e.reflectiveness, t),
      side: u.tw,
      wireframe: d,
      lights: true,
      defines: {
        USE_UV: ""
      },
      extensions: A,
      onBeforeCompile: R.d
    });
  }, [K, N, eu.pageBack, J, n, i, d, X, W, U]);
  let eg = (0, m.f)(e => e.invalidate);
  let ex = (0, F.A)(en);
  let ev = (0, F.A)(ea);
  (0, r.useEffect)(() => {
    let e = [];
    let t = (t, r) => {
      r.uFoilAmount.value = 0;
      r.uFoilMap.value = null;
      if (!t) {
        return;
      }
      let n = false;
      let a = null;
      new u.H5().load(t, e => {
        if (n) {
          e.dispose();
        } else {
          e.colorSpace = u.Ik;
          e.minFilter = u.Q4;
          e.magFilter = u.VV;
          a = e;
          r.uFoilMap.value = e;
          r.uFoilAmount.value = 1;
          eg();
        }
      });
      e.push(() => {
        n = true;
        r.uFoilAmount.value = 0;
        r.uFoilMap.value = null;
        a?.dispose();
      });
    };
    t(ex, ec.uniforms);
    t(ev, em.uniforms);
    return () => e.forEach(e => e());
  }, [ec, em, ex, ev, eg]);
  (0, r.useEffect)(() => {
    let e = ec.uniforms;
    e.uPageMap.value = eu.pageFront;
    e.uPageMapBack.value = eu.pageBack;
    e.uBuckramMap.value = eu.buckram;
    let t = em.uniforms;
    t.uPageMap.value = eu.pageBack;
    t.uPageMapBack.value = eu.pageFront;
    t.uBuckramMap.value = eu.buckram;
    let r = "/assets/three/book/shared/blank.png";
    let n = en === r;
    let a = ea === r;
    e.uPageMapRepeat.value.set(n ? 25 : 1, n ? 15 : 1);
    t.uPageMapRepeat.value.set(a ? 25 : 1, a ? 15 : 1);
    let i = n || a;
    e.uBackBleedScale.value = +!i;
    t.uBackBleedScale.value = +!i;
    if (n && eu.pageFront.wrapS !== u.FP) {
      eu.pageFront.wrapS = eu.pageFront.wrapT = u.FP;
      eu.pageFront.needsUpdate = true;
    }
    if (a && eu.pageBack.wrapS !== u.FP) {
      eu.pageBack.wrapS = eu.pageBack.wrapT = u.FP;
      eu.pageBack.needsUpdate = true;
    }
    if (K && N) {
      e.diffuseMapBase.value = N.diffuseMapBase;
      e.diffuseMapCustom.value = N.diffuseMapCustom;
      e.bumpMapBase.value = N.bumpMapBase;
      e.bumpMapCustom.value = N.bumpMapCustom;
      t.diffuseMapBase.value = N.diffuseMapBase;
      t.diffuseMapCustom.value = N.diffuseMapCustom;
      t.bumpMapBase.value = N.bumpMapBase;
      t.bumpMapCustom.value = N.bumpMapCustom;
    }
  }, [ec, em, eu.pageFront, eu.pageBack, eu.buckram, K, N, en, ea]);
  let ey = (0, r.useRef)(0);
  let eb = (0, r.useRef)("idle");
  let ew = (0, r.useRef)(0);
  let eM = (0, r.useRef)(y.leaf);
  let eS = (0, r.useRef)(false);
  let eR = (0, r.useRef)(false);
  let ek = (0, r.useRef)(0);
  let eE = (0, r.useRef)({
    v: 0
  });
  let eC = (0, r.useRef)(false);
  let eP = (0, r.useRef)(0);
  (0, s.f)((e, t) => {
    let r;
    let n;
    let i = Math.min(1, Math.max(0, S?.current ?? 1));
    if (!(i <= 0.0005) || y.isDragging || y.isHovered) {
      eC.current = false;
    } else {
      if (eC.current) {
        return;
      }
      eC.current = true;
    }
    let l = y.spineAngle ?? 0;
    let s = $?.current ?? y.leaf;
    let u = y.leaf < s;
    let c = Math.min(14, u ? s - 1 - y.leaf : y.leaf - s);
    let d = -2 - (14 - Math.max(0, c)) * 8;
    if (u) {
      d -= 0.5;
    }
    if (l > 0.0001 && l < Math.PI - 0.0001) {
      d -= (c === 0 ? 24 : 6) * Math.abs(Math.cos(l));
    }
    if (y.chunkHandoff) {
      d = Math.min(d, -220);
    }
    ec.polygonOffsetFactor = -1.5;
    ec.polygonOffsetUnits = d;
    em.polygonOffsetFactor = -1.5;
    em.polygonOffsetUnits = d;
    let p = a.homeStackPointerLiveRef.current.x < 0 === u;
    let h = 1 - Math.min(1, Math.abs(Math.sin(l)));
    eP.current += ((p && c === 0 ? i * h : 0) - eP.current) * (1 - Math.exp(t * -9));
    y.cursorLiftOffset = (u ? -1 : 1) * z * eP.current;
    let f = a.lookInsidePhysicsShaderTuningLiveRef.current;
    let m = ec.uniforms;
    m.uTime.value = e.clock.elapsedTime;
    m.shininess.value = f.shininess;
    m.reflectiveness.value = f.reflectiveness;
    m.bumpScaleBase.value = f.bumpScale;
    m.uShadowGrain.value = f.shadowGrain;
    m.specular.value.setRGB(f.specularR, f.specularG, f.specularB);
    let g = y.renderAngle / Math.PI;
    m.uPageTurnProgress.value = g;
    let x = em.uniforms;
    x.uTime.value = e.clock.elapsedTime;
    x.shininess.value = f.shininess;
    x.reflectiveness.value = f.reflectiveness;
    x.bumpScaleBase.value = f.bumpScale;
    x.uShadowGrain.value = f.shadowGrain;
    x.specular.value.setRGB(f.specularR, f.specularG, f.specularB);
    x.uPageTurnProgress.value = 1 - g;
    m.uPageMap.value = eu.pageFront;
    m.uPageMapBack.value = eu.pageBack;
    x.uPageMap.value = eu.pageBack;
    x.uPageMapBack.value = eu.pageFront;
    if (o) {
      m.uHighlightMap.value = (0, P.t)(o, y.leaf, "front", "highlighter").texture;
      x.uHighlightMap.value = (0, P.t)(o, y.leaf, "back", "highlighter").texture;
    }
    let v = a.pageShadowQualityTuningLiveRef.current;
    let M = e => {
      let t = e.uPhysicsShadowPcfRadiusMul;
      let r = e.uPhysicsShadowPasses;
      if (t) {
        t.value = v.blurMul;
      }
      if (r) {
        r.value = v.passes;
      }
      let n = (0, a.shadowGradientColorsFromTheme)(a.activeBookThemeColorLiveRef.current);
      e.uPhysicsShadowColorMid?.value.setRGB(n.mid[0], n.mid[1], n.mid[2]);
      e.uPhysicsShadowColorDark?.value.setRGB(n.dark[0], n.dark[1], n.dark[2]);
      let i = v.colorLight;
      e.uPhysicsShadowColorLight?.value.setRGB((i >> 16 & 255) / 255, (i >> 8 & 255) / 255, (i & 255) / 255);
    };
    M(m);
    M(x);
    let R = a.physicsPageBounceLiveRef.current;
    let k = e => {
      if (e.uBounceScale) {
        e.uBounceScale.value = R.scale;
      }
      if (e.uBounceIntensity) {
        e.uBounceIntensity.value = R.intensity;
      }
      if (e.uBounceVariation) {
        e.uBounceVariation.value = R.variation;
      }
      if (e.uBounceColor) {
        e.uBounceColor.value.setRGB(R.colorR, R.colorG, R.colorB);
      }
    };
    k(m);
    k(x);
    let C = b.V.current;
    let L = w.V.current;
    let I = e => {
      if (e.uHologramIntensity) {
        if (V) {
          e.uHologramIntensity.value = 0;
          e.uRadioIntensity.value = 0;
          return;
        }
        e.uHologramIntensity.value = b.e.intensity;
        e.uHologramTime.value = b.e.time;
        e.uHologramMouse.value.copy(b.e.mouse);
        e.uHologramScanlineFreq.value = C.scanlineFrequency;
        e.uHologramScanlineSpeed.value = C.scanlineSpeed;
        e.uHologramScanlineStrength.value = C.scanlineStrength;
        e.uHologramChromaticStrength.value = C.chromaticStrength;
        e.uHologramLightBoost.value = b.e.lightBoost;
        e.uHologramWaveAmpMul.value = b.e.waveAmpMul;
        e.uHologramChromaticTimeMul.value = b.e.chromaticTimeMul;
        e.uHologramTint.value.set(C.tintR, C.tintG, C.tintB);
        e.uRadioIntensity.value = w.l.intensity;
        e.uRadioTime.value = w.l.time;
        e.uRadioRingFreq.value = L.ringFrequency;
        e.uRadioRingSpeed.value = L.ringSpeed;
        e.uRadioRingStrength.value = L.ringStrength;
        e.uRadioDisplaceAmp.value = L.displaceAmp;
        e.uRadioNormalAmp.value = L.normalAmp;
        e.uRadioNoiseAmp.value = L.noiseAmp;
        e.uRadioNoiseScale.value = L.noiseScale;
        e.uRadioNoiseSpeed.value = L.noiseSpeed;
        e.uRadioCenter.value.set(L.centerX, L.centerY);
        e.uRadioTint.value.set(L.tintR, L.tintG, L.tintB);
      }
    };
    I(m);
    I(x);
    if (K && N) {
      let e = +!!f.physicsPageBookMatchedMapsEnabled;
      let t = m.uBookMatchedMapsEnabled;
      let r = x.uBookMatchedMapsEnabled;
      if (t) {
        t.value = e;
      }
      if (r) {
        r.value = e;
      }
    }
    let _ = a.lookInsidePhysicsShaderTuningLiveRef.current.physicsPageCustomDepthPassEnabled ? eh : null;
    if (Z.current && Z.current.customDepthMaterial !== _) {
      Z.current.customDepthMaterial = _;
    }
    if (Q.current && Q.current.customDepthMaterial !== _) {
      Q.current.customDepthMaterial = _;
    }
    let F = a.lookInsidePhysicsShaderTuningLiveRef.current.physicsPageCustomDepthPassEnabled ? ef : null;
    if (Z.current && Z.current.customDistanceMaterial !== F) {
      Z.current.customDistanceMaterial = F;
    }
    if (Q.current && Q.current.customDistanceMaterial !== F) {
      Q.current.customDistanceMaterial = F;
    }
    let T = J.image.data;
    let A = a.pageCurlTuningLiveRef.current;
    let O = Math.min(1, Math.max(0, S?.current ?? 1));
    let D = A.dragCurlRad * O;
    let B = D * A.hoverFrac * 2;
    let H = D * 1.82;
    if (y.leaf !== eM.current) {
      eM.current = y.leaf;
      ey.current = 0;
      ew.current = 0;
      eS.current = false;
      eR.current = false;
      ek.current = 0;
      eE.current.v = 0;
      eP.current = 0;
      y.cursorLiftOffset = 0;
    }
    let X = O > 0.98 && !y.isDragging && !y.isHovered;
    let W = y.snapTarget !== null && y.snapTarget !== Math.PI / 2;
    let U = (y.spineAngle < 0.05 || y.spineAngle > Math.PI - 0.05) && Math.abs(y.spineAngularVelocity) < 0.01;
    let Y = eS.current;
    if (X && W && y.spineAngle > 0.15 && y.spineAngle < Math.PI - 0.15 && Math.abs(y.spineAngularVelocity) > 0.02) {
      eS.current = true;
    }
    if (U || !X) {
      eS.current = false;
    }
    let G = eS.current && X;
    if (y.isDragging) {
      eR.current = true;
    } else if (U) {
      eR.current = false;
    }
    if (!!Y && !eS.current && !y.isDragging && !y.isHovered) {
      ey.current = 0;
      ew.current = 0;
    }
    if (y.isDragging) {
      ey.current += (H - ey.current) * 0.04;
    } else if (y.isHovered) {
      eb.current = "idle";
      r = B;
      n = 0.06;
      if (ey.current > B) {
        ey.current = B;
      } else {
        ey.current += (r - ey.current) * n;
      }
    } else if (G) {
      eb.current = "idle";
      ey.current += (H - ey.current) * 0.1;
    } else {
      eb.current = "idle";
      r = 0;
      n = y.chunkHandoff ? 0.18 : 0.05;
      ey.current += (r - ey.current) * n;
      if (Math.abs(ey.current) < 0.01) {
        ey.current = 0;
      }
    }
    let et = ((a.homeStackPointerLiveRef.current.y + 1) / 2 - 0.5) * 2 * A.foldTiltDeg;
    let er = (et >= 0 ? 1 : -1) * Math.max(30, Math.abs(et));
    let en = G ? er * Math.PI / 180 : (y.grabV - 0.5) * 2 * A.foldTiltDeg * Math.PI / 180;
    ew.current += (en - ew.current) * (y.isDragging ? 0.15 : 0.3);
    let ea = Math.cos(y.renderAngle);
    let ei = y.snapTarget === Math.PI || y.snapTarget == null && y.spineAngle < Math.PI / 2 ? y.renderAngle / Math.PI : (Math.PI - y.renderAngle) / Math.PI;
    let el = (e, t, r) => {
      let n = Math.min(1, Math.max(0, (r - e) / (t - e)));
      return n * n * (3 - n * 2);
    };
    let eo = (1 - el(0.6, 0.9, ei)) * 0.84;
    let es = 1 - Math.max(0, Math.min(1, G ? 1 : y.grabU));
    let eg = 1 + (1 - el(0.35, 0.5, ei)) * 0.5;
    y.cornerCurlShown = ey.current;
    if (G) {
      let e = ey.current * eo * eg;
      if (e > ek.current) {
        ek.current = (0, j.I)(ek.current, e, eE.current, 0.1, Math.min(t, 1 / 30));
      } else {
        ek.current = e;
        eE.current.v = 0;
      }
    } else {
      ek.current = ey.current * (1 - es * 0.55);
      eE.current.v = 0;
    }
    let ex = G && !eR.current ? Math.abs(ea) : el(0, 0.17, Math.abs(ea));
    let ev = {
      uCurlAmount: ek.current * ex,
      uCurlPower: Math.max(0.01, A.dragCurlPower),
      uCurlAngle: ew.current,
      uCurlPivotU: A.pivotU,
      uCurlPivotV: A.pivotV,
      uCurlSpan: Math.max(0.001, A.span * (1 + es * 1.2000000000000002)),
      uCurlStretch: A.stretch,
      uCurlLiftSign: ea >= 0 ? 1 : -1
    };
    for (let e of [m, x]) {
      for (let t in ev) {
        e[t].value = ev[t];
      }
    }
    {
      let e = y.curlShape ??= {
        amount: 0,
        power: 1,
        angle: 0,
        pivotU: 0,
        pivotV: 0,
        span: 1,
        width: 1,
        height: 1
      };
      e.amount = ev.uCurlAmount;
      e.power = ev.uCurlPower;
      e.angle = ev.uCurlAngle;
      e.pivotU = ev.uCurlPivotU;
      e.pivotV = ev.uCurlPivotV;
      e.span = ev.uCurlSpan;
      e.width = m.uPageWidth.value;
      e.height = m.uPageHeight.value;
    }
    let eL = ed.current;
    let eI = ep.current;
    if (eL) {
      for (let e in ev) {
        if (eL[e]) {
          eL[e].value = ev[e];
        }
      }
    }
    if (eI) {
      for (let e in ev) {
        if (eI[e]) {
          eI[e].value = ev[e];
        }
      }
    }
    y.uploadChain = ee;
    ee();
    let e_ = y.normalStackOffset ?? 0;
    if (E.m.enabled) {
      E.m.pages.set(y.id, {
        leaf: y.leaf,
        data: T,
        mesh: Z.current,
        stackOff: e_,
        angle: y.renderAngle,
        visible: () => {
          for (let e = q.current; e; e = e.parent) {
            if (!e.visible) {
              return false;
            }
          }
          return !!q.current;
        }
      });
    }
    if (q.current) {
      let e = y.recycledHideFrames ?? 0;
      if (e > 0) {
        y.recycledHideFrames = e - 1;
        q.current.visible = false;
      } else if (y.hiddenByChunk) {
        q.current.visible = false;
      } else {
        q.current.visible ||= true;
      }
    }
  });
  return (0, t.jsxs)("group", {
    ref: q,
    visible: false,
    children: [(0, t.jsx)("mesh", {
      ref: Z,
      geometry: er,
      material: ec,
      position: [0, 0, T.x],
      castShadow: Y,
      receiveShadow: true,
      frustumCulled: false,
      renderOrder: 2,
      userData: {
        pencilSurface: true,
        markerLeaf: y.leaf,
        markerSide: "front",
        markerSurface: et
      }
    }), (0, t.jsx)("mesh", {
      ref: Q,
      geometry: er,
      material: em,
      position: [0, 0, -T.x],
      castShadow: Y,
      receiveShadow: true,
      frustumCulled: false,
      renderOrder: 2,
      userData: {
        pencilSurface: true,
        markerLeaf: y.leaf,
        markerSide: "back",
        markerSurface: et
      }
    })]
  });
};
var H = __ns(m64691$);
var X = __ns(m11566$);
let W = ({
  lo: e,
  hi: n,
  leafCount: a,
  pageWidth: i,
  pageHeight: l,
  thicknessPct: o,
  frontUrl: s,
  backUrl: c,
  handleRef: d,
  castShadow: p = true,
  wireframe: h = false,
  pageColor: f,
  edgeArtMap: m,
  tintedLeaves: g
}) => {
  let x = Math.max(1, n - e);
  let v = (0, r.useMemo)(() => (0, X.M)(x, "right", {
    bottomLeaf: n - 1,
    topLeaf: e,
    leafCount: a,
    restProfile: new Float32Array(0),
    restNodeCount: 0,
    bendScale: 1,
    splitLeaf: e,
    thicknessPct: o,
    pageWidth: i,
    pageHeight: l,
    morphFrames: 2,
    minThicknessWorld: 0,
    heightSegments: 12
  }), [x, e, n, a, o, i, l]);
  (0, r.useEffect)(() => () => v.dispose(), [v]);
  let {
    edgeX: y,
    edgeY: b
  } = (0, H.C)(a > 0 ? x / a : 1, false, f, false, m, g);
  let w = (0, H.J)(u.de, 1, s, f);
  let M = (0, H.J)(u.de, 1, c, f);
  let S = (0, H.J)(u.de, 1, undefined, f);
  (0, r.useEffect)(() => {
    S.uniforms.uPageWidth.value = i;
    S.polygonOffset = true;
    S.polygonOffsetFactor = -1.5;
    S.polygonOffsetUnits = -160;
  }, [S, i]);
  (0, r.useEffect)(() => {
    w.uniforms.uPageWidth.value = i;
    M.uniforms.uPageWidth.value = i;
    M.uniforms.uUvFlipX.value = 0;
    for (let e of [w, M]) {
      e.polygonOffset = true;
      e.polygonOffsetFactor = -1.5;
      e.polygonOffsetUnits = -160;
    }
  }, [w, M, i]);
  let R = (0, r.useMemo)(() => [y, y, b, b, w, M], [y, b, w, M]);
  (0, r.useEffect)(() => {
    for (let e of [w, M]) {
      e.wireframe = h;
    }
  }, [w, M, h]);
  let k = (0, r.useRef)(null);
  (0, r.useLayoutEffect)(() => {
    let e = d.current;
    e.geometry = v;
    e.mesh = k.current;
    e.topMaterial = w;
    e.underMaterial = M;
    e.blankMaterial = S;
    return () => {
      if (e.geometry === v) {
        e.geometry = null;
        e.mesh = null;
        e.topMaterial = null;
        e.underMaterial = null;
        e.blankMaterial = null;
      }
    };
  }, [v, d, w, M, S]);
  return (0, t.jsx)("mesh", {
    ref: k,
    geometry: v,
    material: R,
    position: [i / 2, 0, 0],
    visible: false,
    castShadow: p,
    receiveShadow: true,
    frustumCulled: false,
    userData: {
      pencilSurface: true
    }
  });
};
var U = __ns(m63320$);
var Y = __ns(m67291$);
var V = m63913;
let $ = 1 / 60;
globalThis.__PAGE_PHYSICS_TIME_SCALE = 1;
let G = Math.PI / 2;
let K = Math.PI * 7 / 180;
let Z = Math.PI * 16 / 180;
let q = Math.PI * 26 / 180;
function Q(e) {
  let t = Math.min(1, Math.max(0, (e - 0.03) / 0.87));
  return t * t * (3 - t * 2);
}
function J(e) {
  return (e.forward ? e.progress : 1 - e.progress) * Math.PI;
}
function ee(e, t, r, n) {
  let a = t > e;
  let i = Math.abs(t - e);
  return {
    from: e,
    to: t,
    lo: Math.min(e, t),
    hi: Math.max(e, t),
    forward: a,
    source: r,
    phase: r === "auto" ? "turn" : "gather",
    progress: 0,
    lift: 0,
    startMs: n,
    durationMs: Math.min(1100, Math.max(700, 700 + Math.log2(Math.max(1, i)) * 45)),
    releaseTarget: 0,
    landedFrames: 0,
    ready: false,
    createdMs: n,
    warmed: false,
    handoffLeaf: r === "gesture" ? a ? Math.min(e, t) : Math.max(e, t) - 1 : null,
    returned: false
  };
}
let et = ({
  currentPage: e,
  stiffness: n,
  gravity: i,
  damping: l,
  curlStrength: o = 0.8,
  curlFalloff: c = 1.5,
  tipFoldStrength: d = 1,
  tipFoldFalloff: h = 0.45,
  stretch: f = 0,
  bendFalloff: y = 1,
  wireframe: b = false,
  pageColor: w,
  edgeArtMap: M,
  tintedLeaves: S,
  groundOpenDeg: R = 0,
  onTurnComplete: k,
  onPageSettled: C,
  chunkGestureRef: P,
  onChunkTurnComplete: I,
  previewAngleRef: F,
  allPageStatesRef: j,
  pageScaleX: A = 1,
  pageScaleY: O = 1,
  pageWidthExtend: D = 0,
  onTopTexturesReady: B,
  preparePages: z = false,
  markerBookId: X,
  physicsEnvBlendRef: et,
  physicsResetNonce: er = 0,
  interiorShadingFromBook: en = null,
  useBookMatchedInteriorShading: ea = false,
  bookDiffuseTintMix: ei = 0.22,
  pageCastShadow: el = true,
  pageTexturePairs: eo,
  pageAssets: es = null,
  suppressCoverEffects: eu = false,
  hideLivePagesRef: ec,
  enablePush: ed = false,
  revealCollapse: ep = false,
  pageBendScale: eh = 1,
  allPagesLive: ef = false,
  rawPageColor: em = false,
  turnRollDeg: eg = 0,
  bookThicknessRatio: ex = 1,
  stackThicknessPct: ev,
  spineAnchorRef: ey,
  gutterDecor: eb
}) => {
  let ew = (0, r.useMemo)(() => es ? es.images && es.images.length > 0 ? (0, T.d)(es.images) : es.pageImageBase ? (0, T.v)(es.pageCount, es.pageImageBase) : null : null, [es]);
  let eM = ew && ew.length > 0 ? ew : eo && eo.length > 0 ? eo : T.X;
  let eS = eM.length;
  let eR = ef ? eS : Math.min(T.w, eS);
  let ek = ef ? eS > 1 : eS > eR;
  let eE = T.T;
  let eC = (0, r.useRef)(null);
  let eP = (0, r.useRef)({
    geometry: null,
    mesh: null,
    topMaterial: null,
    underMaterial: null,
    blankMaterial: null
  });
  let eL = (0, r.useRef)(false);
  let eI = (0, r.useRef)(e);
  let e_ = (e, t) => {
    let r = e => {
      if (e && !e.startsWith("#")) {
        (0, H.l)(e, () => {});
      }
    };
    let n = eM[e.lo]?.front;
    let a = eM[e.hi - 1]?.back;
    r(e.forward ? n : a);
    if (!t) {
      return;
    }
    r(e.forward ? a : n);
    let i = Math.max(0, e.to - eE - 1);
    let l = Math.min(eS - 1, e.to + eR);
    for (let e = i; e <= l; e++) {
      let t = eM[e];
      if (t?.front && !t.front.startsWith("#")) {
        (0, _.o)(t.front);
      }
      if (t?.back && !t.back.startsWith("#")) {
        (0, _.o)(t.back);
      }
    }
  };
  let eF = (0, r.useRef)(e);
  let [ej, eT] = (0, r.useReducer)((e, t) => t, e);
  let [eA, eO] = (0, r.useReducer)(e => e + 1, 0);
  let eD = (0, r.useRef)(e);
  let eB = (0, r.useRef)(1);
  let [, ez] = (0, r.useReducer)(e => e + 1, 0);
  let {
    clock: eN,
    gl: eH,
    camera: eX,
    scene: eW
  } = (0, m.f)();
  let eU = (0, r.useRef)(null);
  eU.current ||= new p(eR);
  let eY = (0, r.useRef)(false);
  let eV = (0, r.useRef)(0);
  let e$ = (0, r.useRef)(0);
  let eG = (0, r.useRef)(false);
  (0, r.useRef)(Array(eR).fill(0));
  let eK = (0, r.useRef)(0);
  let eZ = (0, r.useRef)(false);
  let eq = (0, r.useRef)(true);
  let eQ = (0, r.useRef)(e);
  let eJ = (0, r.useRef)(null);
  let e0 = (0, v.K)("shared_diffuse_none");
  let e1 = (0, v.K)("shared_bump_none");
  let e2 = (0, r.useMemo)(() => ea && en ? {
    diffuseMapBase: en.diffuseMapBase,
    diffuseMapCustom: en.diffuseMapCustom,
    bumpMapBase: en.bumpMapBase,
    bumpMapCustom: en.bumpMapCustom
  } : {
    diffuseMapBase: e0,
    diffuseMapCustom: e0,
    bumpMapBase: e1,
    bumpMapCustom: e1
  }, [ea, en, e0, e1]);
  let e5 = (0, r.useCallback)(e => {
    e.setTranscoderPath("/basis/");
    (0, x.w)(eH);
  }, [eH]);
  let e4 = (0, r.useMemo)(() => Object.keys(e2), [e2]);
  let e3 = (0, r.useMemo)(() => Object.values(e2), [e2]);
  let e8 = (0, g.f)(x.R, e3, e5);
  let e6 = (0, r.useMemo)(() => {
    let e = {};
    e4.forEach((t, r) => {
      e[t] = e8[r];
    });
    return e;
  }, [e4, e8]);
  let e7 = !!ea && !!en;
  let e9 = en?.bumpScaleBase ?? 0.03;
  let te = en?.bumpScaleCustom ?? 0.1;
  let tt = T.c * A + D;
  let tr = T.V * O;
  let tn = (0, r.useSyncExternalStore)(a.subscribeLookInsideStackTune, () => a.lookInsideStackTuneLiveRef.current, () => a.lookInsideStackTuneLiveRef.current);
  let ta = (0, r.useMemo)(() => ({
    nodeCount: L.c,
    pageWidth: tt,
    gravity: i,
    stiffness: n,
    damping: l,
    iterations: 8,
    bendFalloff: y,
    groundOpenRad: R * Math.PI / 180,
    flatRest: ek,
    curlTurn: false,
    curlFrontPower: tn.curlFrontPower,
    curlEndReverse: tn.curlEndReverse,
    curlReversePower: tn.curlReversePower
  }), [i, n, l, y, R, ek, tt, tn.curlFrontPower, tn.curlEndReverse, tn.curlReversePower]);
  let ti = (0, r.useMemo)(() => {
    let e = {
      rightStackZ: 0,
      leftStackZ: 0,
      spineX: 0
    };
    let t = {
      ...ta,
      tipFold: d,
      tipFoldFalloff: h
    };
    let r = r => {
      let n = (0, Y.K)(t);
      (0, Y.Q)(n, r);
      let a = r < Math.PI / 2 ? Math.PI : 0;
      for (let i = 0; i < 90; i++) {
        (0, Y.P)(n, t, e, r, a, $);
      }
      return Float32Array.from(n.positions);
    };
    return {
      right: r(0),
      left: r(Math.PI),
      nodeCount: L.c
    };
  }, [ta, d, h]);
  let tl = (0, r.useRef)([]);
  if (tl.current.length === 0) {
    for (let e = 0; e < eR; e++) {
      let t = (0, Y.K)(ta);
      let r = G - Math.PI * 140 / 180 + (-10 + e / Math.max(1, eR - 1) * 15) * Math.PI / 180;
      (0, Y.Q)(t, r);
      tl.current.push({
        chain: t,
        spineAngle: r,
        renderAngle: r,
        spineAngularVelocity: 0,
        dragTargetAngle: r,
        sleeping: false,
        isDragging: false,
        isHovered: false,
        dragConstraint: null,
        snapTarget: 0,
        trailOrigin: Math.PI,
        grabV: 0.5,
        grabU: 1,
        dragVertical: 0,
        zOffset: T.G + (eR - e) * T.O,
        foreZ: T.G + (eR - e) * T.O,
        zFloor: T.G + (eR - e - 1) * T.O,
        id: e,
        leaf: e
      });
    }
  }
  if (e !== eD.current) {
    if (e > eD.current) {
      eB.current = 1;
    } else if (e < eD.current) {
      eB.current = -1;
    }
    let t = eD.current;
    let r = eC.current;
    if (r) {
      if (r.source === "gesture" && r.phase === "gather") {
        r.phase = "release";
        r.releaseTarget = 0;
      }
    } else {
      let r = (et?.current ?? 1) >= 0.94;
      if (ek && !ef && r && Math.abs(e - t) > 3) {
        eC.current = ee(t, e, "auto", performance.now());
        e_(eC.current, true);
      }
    }
    eD.current = e;
  }
  let to = eC.current;
  let ts = to ? to.phase === "landed" ? to.to : to.from : e;
  if (ek && tl.current.length === eR) {
    let e = tl.current;
    let t = Math.max(0, Math.min(Math.max(0, eS - eR), eB.current >= 0 ? ts - eE : ts - (eR - 1) + eE));
    let r = 0;
    let n = (e, t) => Math.abs(e.spineAngle - t) < 0.12 && Math.abs(e.spineAngularVelocity) < 0.03;
    let a = eS > 1 ? Math.min(1, Math.max(0, ts / (eS - 1))) : 0.5;
    let i = {
      rightStackZ: 0,
      leftStackZ: 0,
      spineX: 0
    };
    let l = (e, t, r) => (0, Y.P)(e.chain, {
      ...ta,
      curlTurn: false,
      liveTurn: true,
      liveCurl: r
    }, i, t, t < Math.PI / 2 ? Math.PI : 0, $);
    let o = t => {
      for (let r of e) {
        let e = r.leaf < t ? Math.PI : 0;
        r.hiddenByChunk = false;
        if (r.snapTarget !== e || !(Math.abs(r.spineAngle - e) < 0.001) || !(Math.abs(r.spineAngularVelocity) < 0.0001)) {
          r.spineAngle = e;
          r.renderAngle = e;
          r.snapTarget = e;
          r.spineAngularVelocity = 0;
          r.isDragging = false;
          r.dragConstraint = null;
          r.brakeStartMs = null;
          r.wasDraggingPrev = false;
          r.trailOrigin = e < Math.PI / 2 ? Math.PI : 0;
          (0, Y.Q)(r.chain, e);
          l(r, e, e > Math.PI / 2 ? 1 - a : -a);
          r.recycledHideFrames = Math.max(r.recycledHideFrames ?? 0, 1);
        }
      }
    };
    let s = eL.current;
    for (s && o(ts); r++ <= eS && e[0].leaf !== t;) {
      if (e[0].leaf < t) {
        let t = e[0];
        let r = ts - t.leaf > eR - 1;
        if (!n(t, Math.PI) && !r) {
          break;
        }
        let i = e.shift();
        i.leaf = e[eR - 2].leaf + 1;
        i.spineAngle = 0;
        i.renderAngle = 0;
        i.snapTarget = 0;
        i.spineAngularVelocity = 0;
        i.isDragging = false;
        i.dragConstraint = null;
        i.trailOrigin = Math.PI;
        i.brakeStartMs = null;
        i.recycledHideFrames = 3;
        (0, Y.Q)(i.chain, 0);
        l(i, 0, -a);
        e.push(i);
      } else {
        let t = e[eR - 1];
        let r = t.leaf - ts > eR - 1;
        if (!n(t, 0) && !r) {
          break;
        }
        let i = e.pop();
        i.leaf = e[0].leaf - 1;
        i.spineAngle = Math.PI;
        i.renderAngle = Math.PI;
        i.snapTarget = Math.PI;
        i.spineAngularVelocity = 0;
        i.isDragging = false;
        i.dragConstraint = null;
        i.trailOrigin = 0;
        i.brakeStartMs = null;
        i.recycledHideFrames = 3;
        (0, Y.Q)(i.chain, Math.PI);
        l(i, Math.PI, 1 - a);
        e.unshift(i);
      }
    }
    if (s) {
      o(ts);
      eL.current = false;
    }
  }
  let tu = ek ? tl.current[0]?.leaf ?? 0 : 0;
  let tc = ts - tu;
  let td = to && to.phase !== "landed" ? to : null;
  let tp = tu + eR;
  let th = td && td.forward ? Math.max(td.hi, tp) : tp;
  let tf = td && !td.forward ? Math.min(td.lo, tu) : tu;
  let tm = Math.max(0, eS - th);
  let tg = tf - 1;
  let tx = (0, r.useRef)(0.5);
  let [tv, ty] = (0, r.useReducer)((e, t) => t, 0.5);
  let tb = (0, r.useRef)(0);
  let tw = (0, r.useRef)(0);
  let tM = (0, r.useRef)(0);
  let tS = (0, r.useRef)(0);
  let [tR, tk] = (0, r.useReducer)((e, t) => t, 0);
  let tE = (0, r.useRef)(0.5);
  let tC = eg * Math.PI / 180;
  let tP = tn.thicknessPct;
  let tL = tn.leftZShiftStacks;
  let tI = tn.curlSweepMaxDeg * Math.PI / 180;
  let t_ = (0, r.useMemo)(() => ({
    headStart: tn.thinHeadStart,
    turnStart: tn.thinTurnStart,
    turnEnd: tn.thinTurnEnd,
    rampStart: tn.thinRampStart
  }), [tn.thinHeadStart, tn.thinTurnStart, tn.thinTurnEnd, tn.thinRampStart]);
  let tF = (0, r.useRef)(null);
  let tj = (0, r.useRef)(null);
  (0, s.f)(e => {
    if (E.m.enabled && ek && tj.current) {
      E.m.frame = tj.current;
      E.m.camera = e.camera;
    }
  });
  let tT = (0, r.useRef)(null);
  let tA = (0, r.useRef)(null);
  let tO = (0, r.useCallback)((e, t) => {
    if (!ek || ef || eC.current || (et?.current ?? 1) < 0.985) {
      return null;
    }
    let r = eH.domElement.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      return null;
    }
    let n = new u.wq((e - r.left) / r.width * 2 - 1, -((t - r.top) / r.height * 2 - 1));
    tA.current ||= new u.zx();
    let a = tA.current;
    a.setFromCamera(n, eX);
    tF.current?.traverse(e => {
      if (!e.userData?.blockPickSide) {
        return;
      }
      let t = e.geometry;
      t?.computeBoundingSphere();
      t?.computeBoundingBox();
    });
    let i = tT.current;
    let l = a.intersectObject(eW, true).find(e => e.object.isMesh && (e => {
      for (let t = e; t; t = t.parent) {
        if (!t.visible || t === i) {
          return false;
        }
      }
      let t = e.material;
      let r = Array.isArray(t) ? t : t ? [t] : [];
      return r.length === 0 || r.some(e => e.visible !== false && e.colorWrite !== false);
    })(e.object));
    if (!l) {
      return null;
    }
    let o = l.object.userData?.blockPickSide;
    let s = l.object.geometry?.userData?.leafAtF;
    if (!o || !s || l.face?.materialIndex !== 0 || !l.uv) {
      return null;
    }
    let c = Math.round(s(1 - l.uv.x));
    let d = eF.current;
    let p = o === "right" ? c - d + 1 : d - c;
    if (p >= 2) {
      return {
        side: o,
        count: p
      };
    } else {
      return null;
    }
  }, [ek, ef, et, eH, eX, eW]);
  let tD = (0, r.useCallback)((e, t) => {
    let r = eC.current;
    if (!r || r.source !== "gesture" || r.phase !== "gather") {
      return null;
    }
    let n = eH.domElement.getBoundingClientRect();
    if (n.width <= 0 || n.height <= 0) {
      return null;
    }
    let a = r.forward ? "right" : "left";
    let i = [];
    let l = e => {
      if (!e || !e.isMesh) {
        return;
      }
      for (let t = e; t; t = t.parent) {
        if (!t.visible) {
          return;
        }
      }
      let t = e.geometry;
      t?.computeBoundingSphere();
      t?.computeBoundingBox();
      i.push(e);
    };
    tF.current?.traverse(e => {
      if (e.userData?.blockPickSide === a) {
        l(e);
      }
    });
    let o = eP.current.mesh;
    l(o);
    if (!i.length) {
      return null;
    }
    tA.current ||= new u.zx();
    let s = tA.current;
    s.setFromCamera(new u.wq((e - n.left) / n.width * 2 - 1, -((t - n.top) / n.height * 2 - 1)), eX);
    let c = s.intersectObjects(i, false)[0];
    let d = c?.object?.geometry?.userData?.leafAtF;
    if (!c || !d || c.face?.materialIndex !== 0 || !c.uv) {
      return null;
    }
    let p = Math.round(d(1 - c.uv.x));
    let h = c.object === o;
    let f = r.forward ? p - r.from + +!!h : r.from - p - !h;
    return Math.min(r.forward ? eS - r.from : r.from, Math.max(2, f));
  }, [eH, eX, eS]);
  (0, r.useEffect)(() => {
    if (!P) {
      return;
    }
    let e = P.current;
    e.pickEdge = tO;
    e.regrab = tD;
    return () => {
      if (e.pickEdge === tO) {
        e.pickEdge = null;
      }
      if (e.regrab === tD) {
        e.regrab = null;
      }
    };
  }, [P, tO, tD]);
  let tB = (0, r.useRef)(0);
  let tz = (0, r.useRef)(0.5);
  let tN = (0, r.useRef)(0);
  let [tH] = (0, r.useState)(() => new Set());
  let tX = (0, r.useRef)(0);
  let [tW, tU] = (0, r.useReducer)((e, t) => t, false);
  let tY = (0, r.useRef)(null);
  let tV = (0, r.useRef)(null);
  let t$ = !tW || to?.phase === "landed" && !to.returned;
  let tG = t$ ? ts : th;
  let tK = ek ? eM[Math.min(eS - 1, Math.max(0, tG))]?.front : undefined;
  let tZ = ek ? eM[Math.min(eS - 1, Math.max(0, t$ ? ts - 1 : tg))]?.back : undefined;
  let tq = tn.bookStackThicknessPct || (ev ?? tP);
  (0, r.useEffect)(() => {
    (0, a.setLookInsideStackTune)({
      bookStackThicknessPct: ev ?? a.LOOK_INSIDE_STACK_TUNE_DEFAULT.bookStackThicknessPct
    });
  }, [ev]);
  let tQ = Math.max(0.0001, ex);
  let tJ = tq * tQ;
  let t0 = 0.5 + Math.min(1, Math.max(0, (tQ - 0.57) / 0.5400000000000001)) * 1.5;
  (0, s.f)(() => {
    let t = et?.current ?? 1;
    tB.current = t * t;
    let r = t >= 0.25;
    tX.current = t;
    if (r !== tW && (tU(r), ep ? (tV.current = r ? performance.now() : null, tY.current = null) : (tY.current = r ? performance.now() : null, tV.current = null), r && ek)) {
      for (let t = 0; t < eR; t++) {
        let r = tl.current[t];
        if (!r) {
          continue;
        }
        let n = r.leaf < e ? Math.PI : 0;
        r.spineAngle = n;
        r.renderAngle = n;
        r.snapTarget = n;
        r.spineAngularVelocity = 0;
        r.isDragging = false;
        r.dragConstraint = null;
        r.brakeStartMs = null;
        r.trailOrigin = n < Math.PI / 2 ? Math.PI : 0;
      }
    }
  });
  (0, r.useEffect)(() => {
    j.current = tl.current;
  }, [j]);
  (0, r.useEffect)(() => () => {
    a.pageTurnActiveLiveRef.current = false;
  }, []);
  (0, r.useEffect)(() => {
    if (eC.current) {
      eQ.current = e;
      return;
    }
    if (eQ.current !== e) {
      eU.current.onCurrentPageChanged();
      let t = eQ.current;
      if (e > t) {
        let e = tl.current.find(e => e.leaf === t);
        if (e) {
          e.snapTarget = Math.PI;
          e.sleeping = false;
          e.dragConstraint = null;
          e.spineAngularVelocity = 0.08;
        }
      }
      if (e < t) {
        let t = tl.current.find(t => t.leaf === e);
        if (t) {
          t.snapTarget = 0;
          t.sleeping = false;
          t.dragConstraint = null;
          t.spineAngularVelocity = -0.08;
        }
      }
      eQ.current = e;
    }
  }, [e, tu, eR, ek]);
  (0, r.useEffect)(() => {
    if (!ek || eS <= 1 || !tW) {
      return;
    }
    let e = eB.current >= 0 ? 2 : 1;
    let t = Math.max(0, tu - (eB.current >= 0 ? 1 : 2));
    let r = Math.min(eS - 1, tu + eR - 1 + e);
    for (let e = t; e <= r; e++) {
      let t = eM[e];
      if (t) {
        if (t.front && !t.front.startsWith("#")) {
          (0, _.o)(t.front);
        }
        if (t.back && !t.back.startsWith("#")) {
          (0, _.o)(t.back);
        }
      }
    }
  }, [tu, eR, ek, eS, eM, tW]);
  let t1 = (0, r.useRef)(-1);
  let t2 = (0, r.useRef)(-1);
  (0, r.useEffect)(() => {
    if (!et || er <= 0) {
      return;
    }
    let t = er !== t1.current;
    let r = e !== t2.current && (et.current ?? 0) < 0.05;
    if (!t && !r) {
      return;
    }
    t1.current = er;
    t2.current = e;
    let n = Math.max(0, Math.min(Math.max(0, eS - eR), e - eE));
    for (let e = 0; e < eR; e++) {
      let t = tl.current[e];
      if (t) {
        t.spineAngle = G - Math.PI * 140 / 180;
        t.renderAngle = t.spineAngle;
        t.spineAngularVelocity = 0;
        t.snapTarget = 0;
        t.isDragging = false;
        t.dragConstraint = null;
        t.trailOrigin = Math.PI;
        t.brakeStartMs = null;
        (0, Y.Q)(t.chain, G);
        t.zOffset = T.G + (eR - e) * T.O;
        t.foreZ = t.zOffset;
        t.zFloor = T.G + (eR - e - 1) * T.O;
        t.leaf = n + e;
        t.wasDraggingPrev = false;
      }
    }
    eU.current.resetAll(tc);
    eK.current = 0;
    eq.current = true;
    eZ.current = false;
    eV.current = 0;
    eC.current = null;
    eL.current = false;
    for (let e of tl.current) {
      e.hiddenByChunk = false;
    }
    if (P) {
      P.current.phase = "idle";
      P.current.busy = false;
    }
    eQ.current = e;
    eD.current = e;
    eF.current = e;
    eT(e);
    eO();
  }, [er, et, e]);
  let t5 = (0, r.useRef)([]);
  let t4 = (0, r.useRef)(false);
  (0, r.useEffect)(() => {
    if (!ek || eS <= 1) {
      B?.();
      return;
    }
    let t = false;
    let r = setTimeout(() => {
      if (t) {
        return;
      }
      let r = (0, T.l)(eM, e, eR);
      if (r.length === 0) {
        B?.();
        return;
      }
      t5.current = [];
      t4.current = false;
      let n = 0;
      r.forEach(e => (0, H.l)(e, e => {
        if (!t) {
          t5.current.push(e);
          if ((n += 1) >= r.length) {
            B?.();
          }
        }
      }));
    }, 120);
    return () => {
      t = true;
      clearTimeout(r);
    };
  }, [e, eM, ek, eS, eR, er, B]);
  (0, s.f)(() => {
    if (!z) {
      t4.current = false;
      return;
    }
    if (!t4.current) {
      t4.current = true;
      t5.current.forEach(e => {
        try {
          eH.initTexture(e);
        } catch {}
      });
    }
  });
  let t3 = e => {
    e.handoffLeaf = null;
    e.phase = "landed";
    e.progress = 1;
    e.lift = 0;
    e.landedFrames = 0;
    eB.current = e.forward ? 1 : -1;
    eF.current = e.to;
    eT(e.to);
    eI.current = e.to;
    eL.current = true;
    if (e.hi - e.lo > 3) {
      (0, V.J)(0);
    }
    if (e.source === "gesture") {
      I?.(e.forward ? "forward" : "backward", e.hi - e.lo);
    }
    ez();
  };
  (0, s.f)((t, r) => {
    let o;
    let s;
    let u = Math.min(r, 0.05) * (globalThis.__PAGE_PHYSICS_TIME_SCALE ?? 1);
    let c = u * 60;
    let p = u / 2;
    if (et) {
      s = o = Math.min(1, Math.max(0, et.current ?? 0));
    } else {
      o = Math.min(1, e$.current + eN.getDelta() * 0.95);
      e$.current = o;
      s = o;
    }
    eK.current = s;
    let f = eV.current;
    if (o > f + 0.00001 && f < 0.12) {
      eZ.current = false;
    }
    if (f > 0.82 && o < f - 0.00001) {
      eZ.current = true;
    }
    if (o > 0.985) {
      eZ.current = false;
    }
    eV.current = o;
    let m = eZ.current;
    if (m && o < 0.5 && tl.current.every(e => e.snapTarget !== null && Math.abs(e.spineAngle - e.snapTarget) < 0.05 && Math.abs(e.spineAngularVelocity) < 0.001)) {
      eU.current.clearSettledState();
    }
    let g = !m && o < 0.2;
    let x = eq.current && !g && !m;
    eq.current = g;
    let v = o > 0.30000000000000004 && (!m || !(o < 0.96));
    {
      let t = P?.current;
      let n = performance.now();
      let a = Math.min(r, 0.05);
      if (t && t.phase === "gather" && !eC.current && ek && !ef && o >= 0.985) {
        let r = t.side === "right" ? eS - e : e;
        let a = t.fixedCount != null ? Math.min(r, t.fixedCount) : 0;
        if (a >= 2) {
          eC.current = ee(e, t.side === "right" ? e + a : e - a, "gesture", n);
          e_(eC.current, false);
          ez();
        }
      }
      if (t && t.phase === "release" && (!eC.current || eC.current.source !== "gesture" || eC.current.phase !== "gather")) {
        t.phase = "idle";
      }
      let i = eC.current;
      if (i) {
        if (!i.ready) {
          let e = i.forward ? eM[i.lo]?.front : eM[i.hi - 1]?.back;
          i.ready = !e || e.startsWith("#") || (0, H.F)(e) || n - i.createdMs > 1200;
          if (!i.ready) {
            i.startMs = n;
          }
        }
        if (!i.warmed && (i.source === "auto" || t?.countLocked || i.phase === "release" && i.releaseTarget === 1)) {
          i.warmed = true;
          e_(i, true);
        }
        let r = (e, t, r) => e + (t - e) * (1 - Math.exp(-r * a));
        if (i.phase === "gather" && t) {
          if (t.phase === "release") {
            i.phase = "release";
            i.releaseTarget = +!!t.commit;
            t.phase = "idle";
          } else if (i.ready) {
            let e = i.forward ? eS - i.from : i.from;
            let n = t.fixedCount != null ? Math.min(e, t.fixedCount) : 0;
            if (n >= 2 && n !== i.hi - i.lo) {
              i.to = i.forward ? i.from + n : i.from - n;
              i.lo = Math.min(i.from, i.to);
              i.hi = Math.max(i.from, i.to);
              i.warmed = false;
              ez();
            }
            i.lift = r(i.lift, 1, 12);
            i.progress = r(i.progress, Math.min(1, Math.max(0, t.turnAngle / Math.PI)), 14);
          }
        } else if (i.phase === "turn" && i.ready) {
          let e = n - i.startMs;
          let t = Math.min(1, Math.max(0, (e - 120) / i.durationMs));
          i.progress = t >= 1 ? 1 : 0.03 + (0.5 - Math.sin(Math.asin(1 - Math.min(1, Math.max(0, 0.5 - Math.cos(Math.PI * t) * 0.5)) * 2) / 3)) * 0.87;
          i.lift = (0, Y.j)(0, 150, e) * (1 - (0, Y.j)(0.65, 1, i.progress));
          if (t >= 1) {
            t3(i);
          }
        } else if (i.phase === "release") {
          let e = i.releaseTarget;
          let t = e - i.progress;
          let n = Math.max(Math.abs(t) * (1 - Math.exp(a * -7)), a * 0.9);
          i.progress = Math.abs(t) <= n ? e : i.progress + Math.sign(t) * n;
          let l = e === 1 ? 1 - (0, Y.j)(0.55, 0.95, i.progress) : 0;
          i.lift = r(i.lift, l, 10);
          if (i.progress === e && (e === 1 || i.lift < 0.01)) {
            if (e === 1) {
              t3(i);
            } else {
              var y;
              var b;
              i.handoffLeaf = null;
              i.phase = "landed";
              i.returned = true;
              i.to = i.from;
              i.progress = 0;
              i.lift = 0;
              i.landedFrames = 0;
              for (let e of tl.current) {
                e.hiddenByChunk = false;
              }
              eI.current = i.from;
              ez();
            }
          }
        } else if (i.phase === "landed") {
          i.landedFrames += 1;
          let t = i.source === "auto" || i.returned || e === i.to || i.landedFrames >= 90;
          if (i.landedFrames >= 4 && t && !eL.current) {
            (() => {
              let t = eC.current;
              eC.current = null;
              if (eP.current.mesh) {
                eP.current.mesh.visible = false;
              }
              if (t && t.phase !== "landed") {
                for (let e of tl.current) {
                  e.hiddenByChunk = false;
                }
              }
              let r = t ? t.phase === "landed" ? t.to : t.from : e;
              if (t && ek && Math.abs(e - r) > 3) {
                eC.current = ee(r, e, "auto", performance.now());
                e_(eC.current, true);
              }
              ez();
            })();
          }
        }
      }
      let l = eC.current;
      if (l && l.phase !== "landed") {
        if (l.handoffLeaf !== null) {
          let e = tl.current.find(e => e.leaf === l.handoffLeaf);
          let t = l.source === "gesture" && l.phase === "gather" && l.progress < 0.02;
          if (!e || !t && !!((e.cornerCurlShown ?? 0) < 0.02)) {
            l.handoffLeaf = null;
          }
        }
        for (let e of tl.current) {
          e.hiddenByChunk = l.ready && e.leaf >= l.lo && e.leaf < l.hi && e.leaf !== l.handoffLeaf;
        }
      }
      let s = l && l.phase !== "landed" && l.ready ? l.handoffLeaf : null;
      for (let e of tl.current) {
        e.chunkHandoff = s !== null && e.leaf === s;
      }
      if (t) {
        t.busy = !!eC.current;
      }
    }
    let {
      turnCompleted: w,
      turnSpeed: M,
      gravityDropScales: S,
      tipFoldBlends: R
    } = eU.current.step({
      totalPages: eR,
      damping: l,
      currentPage: tc,
      closing: m,
      rawLip: o,
      holdUprightPhase: g,
      exitedHoldUpright: x,
      tipFoldSetting: d * a.pageStackSpringTuneRef.current.tipFold,
      allowTurnEvents: v,
      dtNorm: c
    }, tl.current);
    {
      let e = 1 - Math.pow(0.15000000000000002, c);
      for (let t = 0; t < eR; t++) {
        let r = tl.current[t];
        r.renderAngle += (r.spineAngle - r.renderAngle) * e;
      }
    }
    let E = tl.current.some(e => e.isDragging || Math.abs(e.spineAngularVelocity) > 0.0008 || e.snapTarget !== null && Math.abs(e.spineAngle - e.snapTarget) > 0.01);
    a.pageTurnActiveLiveRef.current = E || o > 0.02 && o < 0.98;
    if (w && k) {
      k(w, M ?? 0);
    }
    if (ek && !eC.current) {
      let e = tl.current[0];
      let t = 0;
      for (let e of tl.current) {
        if (e.spineAngle > Math.PI / 2) {
          t++;
        }
      }
      let r = (e?.leaf ?? 0) + t;
      eF.current = r;
      if (!ef) {
        T.M.current.split = r;
        T.M.current.ms = performance.now();
      }
      if (r !== ej) {
        eT(r);
      }
    }
    let L = tl.current.some(e => e.isDragging || Math.abs(e.spineAngularVelocity) > 0.0008);
    if (!!(o >= 0.985) && eC.current === null && tY.current === null && tV.current === null && !L && (!ek || eF.current === e) && eJ.current !== e) {
      eJ.current = e;
      C?.(e);
    }
    {
      let e = S.some(e => (e ?? 0) > 0.03);
      if (!m && o > 0.15 && e && !eG.current) {
        eG.current = true;
        (0, V.r)();
      } else if (o <= 0.02) {
        eG.current = false;
      }
    }
    let I = F?.current ?? null;
    if (I !== null) {
      let t = tl.current[e];
      if (t) {
        t.spineAngle = I;
        t.renderAngle = I;
        t.spineAngularVelocity = 0;
        t.snapTarget = null;
        t.isDragging = true;
      }
      R[e] = d * (S[e] ?? 1);
      eY.current = true;
    } else if (eY.current) {
      eY.current = false;
      let t = tl.current[e];
      if (t) {
        t.isDragging = false;
        t.snapTarget = 0;
      }
    }
    let _ = eS > 1 ? Math.min(1, Math.max(0, e / (eS - 1))) : 0;
    eI.current = eC.current ? (y = eC.current).phase === "landed" ? y.to : y.lo + (y.hi - y.lo) * Q(J(y) / Math.PI) : ej;
    tz.current = Math.min(1, Math.max(0, tE.current));
    tN.current = tB.current;
    if (ek && !ef) {
      a.lookInsideSideDroopLiveRef.current.right = tz.current;
      a.lookInsideSideDroopLiveRef.current.left = 1 - tz.current;
    }
    tH.forEach(e => e());
    let j = null;
    let A = 0;
    let O = 0;
    {
      let e = eC.current;
      let t = eP.current;
      let r = t.geometry?.userData;
      let a = r?.blockPoseCurve;
      let i = r?.blockPoseTwist;
      if (e && t.mesh && a) {
        let r;
        let l = J(e);
        let o = e.source === "gesture" && i != null;
        let s = tz.current;
        let u = (t, r) => {
          let a = Q(t / Math.PI);
          let i = (1 - a * 2) * r * e.lift * tB.current;
          let l = (1 - a) * s + a * (1 - s);
          return {
            lift: i,
            curve: (0, Y.J)({
              ...ta,
              stiffness: n,
              curlFrontPower: (0, Y.M)(l, tn.pageCurlFrontPower, tn.thinFrontRelax),
              curlThin: (0, Y.m)(l, t_.rampStart),
              curlThinShape: t_,
              curlSweepMax: tI,
              liveTurn: true,
              liveCurl: (-((1 - a) * s) + a * (1 - s)) * tB.current * eh,
              liveFlop: tn.curlFlop,
              liveTurnRoll: 0,
              liveLift: i,
              liveLiftSpanU: 0.2
            }, t)
          };
        };
        if (o && i) {
          let t = e.forward ? 0 : Math.PI;
          let n = Math.min(1, Math.max(0, (e.progress - 0.04) / 0.46));
          let a = n * n * (3 - n * 2);
          let o = Math.min(1, Math.max(0, e.progress / 0.15));
          let s = o * o * (3 - o * 2);
          let c = e.handoffLeaf !== null ? tl.current.find(t => t.leaf === e.handoffLeaf) : undefined;
          let d = c?.curlShape;
          let p = d && d.amount > 0.001 ? e.lift * tB.current * (1 - Q(l / Math.PI) * 2) : 0;
          let h = d ? Math.cos(d.angle) : 1;
          let f = d ? Math.sin(d.angle) : 0;
          i(e => {
            let r = Math.min(1, Math.max(0, e / 0.7));
            let n = e * e * (3 - e * 2);
            let i = Math.abs(l - t);
            let o = u(t + (l - t) * Math.max(1 - (1 - a) * n, i > 0.000001 ? 1 - n * 0.42 / i : 1), q * (1 - r * r * (3 - r * 2)) * s).curve;
            if (p === 0) {
              return o;
            } else {
              return t => o(t) + ((e, t) => {
                if (!d || p === 0) {
                  return 0;
                }
                let r = (e - d.pivotU) * d.width * h + (t - d.pivotV) * d.height * f;
                if (r <= 0) {
                  return 0;
                } else {
                  return Math.asin(Math.sin(Math.min(d.amount * Math.pow(Math.min(1, r / d.span), d.power), Math.PI / 2)) * Math.abs(h)) * p;
                }
              })(t, e);
            }
          }, eI.current);
          r = u(l, q * 0.15 * s).lift;
        } else {
          let t = u(l, e.source === "gesture" ? Z : K);
          r = t.lift;
          a(t.curve, eI.current);
        }
        t.mesh.visible = e.ready;
        let c = e.handoffLeaf !== null;
        let d = t.mesh.material;
        if (Array.isArray(d) && t.topMaterial && t.underMaterial && t.blankMaterial) {
          d[4] = c && e.forward ? t.blankMaterial : t.topMaterial;
          d[5] = c && !e.forward ? t.blankMaterial : t.underMaterial;
        }
        if (c) {
          j = e.handoffLeaf;
          A = l;
          O = r;
        }
      } else if (t.mesh) {
        t.mesh.visible = false;
      }
    }
    for (let e = 0; e < eR; e++) {
      let t = tl.current[e];
      b = e;
      let r = {
        rightStackZ: T.G + (eR - 1 - b) * T.O,
        leftStackZ: T.G + b * T.O,
        spineX: 0
      };
      let a = S[e] ?? 1;
      let l = j !== null && t.leaf === j;
      let s = l ? A : t.renderAngle;
      let u = Math.min(1, Math.max(0, s / Math.PI));
      let d = Math.min(1, Math.max(0, (u - 0.03) / 0.87));
      let f = d * d * (3 - d * 2);
      let m = 1;
      let g = 0;
      if (tV.current !== null) {
        let t = Math.max(1, eR - 1);
        let r = (t - e) / t;
        let n = r * 1200;
        let a = performance.now() - tV.current;
        let i = Math.min(1, Math.max(0, (a - n) / 800));
        g = r * (1 - i * i * (3 - i * 2));
        if (a >= 2000) {
          tV.current = null;
        }
      } else if (tY.current !== null) {
        let t = e < tc ? e : eR - 1 - e;
        let r = performance.now() - tY.current;
        let n = Math.min(1, Math.max(0, (r - t * 90) / 420));
        m = n * n * (3 - n * 2);
        if (r >= (eR - 1) * 90 + 420) {
          tY.current = null;
        }
      }
      let x = Math.min(1, Math.max(0, tE.current));
      let v = ((-((1 - f) * x) + f * (1 - x)) * m + g) * tB.current * eh;
      let y = Math.min(1, Math.max(0, tE.current));
      let w = (1 - f) * y + f * (1 - y);
      let M = ef ? 0 : (0, Y.m)(w, t_.rampStart);
      let k = (ek ? (eI.current - t.leaf) * T.O * tJ : 0) + (t.cursorLiftOffset ?? 0);
      if (ek) {
        t.normalStackOffset = ((eS - 1) / 2 - eI.current) * T.O * tJ;
      }
      let E = Math.max(0.02, tn.tipFlopBand);
      if (t.isDragging) {
        t.dragFlopArmed = true;
        t.dragFlopReleaseAt = null;
        let e = Math.min(1, Math.abs(u - 0.5) / E);
        let r = 1 - e * e * (3 - e * 2);
        let n = Math.tanh((t.dragTargetAngle - Math.PI / 2) * 6);
        let a = 1 - Math.pow(0.8200000000000001, c);
        t.dragFlop = (t.dragFlop ?? 0) + (r * n - (t.dragFlop ?? 0)) * a;
      } else if (t.dragFlopArmed) {
        if (t.dragFlopReleaseAt == null) {
          t.dragFlopReleaseAt = u;
          t.dragFlopReleaseMs = performance.now();
          t.dragFlopHeld = t.dragFlop ?? 0;
          let e = t.snapTarget ?? (t.spineAngle > Math.PI / 2 ? Math.PI : 0);
          t.dragFlopExit = e > Math.PI / 2 ? 0.75 : 0.25;
        }
        let e = t.dragFlopReleaseAt ?? u;
        let r = t.dragFlopExit ?? 0.75;
        let n = r - e;
        let a = (r === 0.75 ? e >= r - 0.001 : e <= r + 0.001) ? Math.min(1, (performance.now() - (t.dragFlopReleaseMs ?? 0)) / 140) : Math.min(1, Math.max(0, (u - e) / n));
        t.dragFlop = (t.dragFlopHeld ?? 0) * (1 - a * a * (3 - a * 2));
        if (a >= 1 || Math.abs(t.dragFlop) < 0.002) {
          t.dragFlop = 0;
          t.dragFlopArmed = false;
          t.dragFlopReleaseAt = null;
        }
      } else {
        t.dragFlop = 0;
      }
      let C = {
        ...ta,
        stiffness: n,
        gravity: i * a,
        tipFold: R[e],
        tipFoldFalloff: h,
        readingProgress: _,
        curlFrontPower: ef ? tn.pageCurlFrontPower : (0, Y.M)(w, tn.pageCurlFrontPower, tn.thinFrontRelax),
        curlThin: M,
        curlThinShape: t_,
        leafOffset: k,
        curlSweepMax: tI,
        curlTurn: false,
        liveTurn: true,
        liveCurl: v,
        liveFlop: tn.curlFlop,
        liveTipFlop: (t.dragFlop ?? 0) * (0, Y.j)(0.08, 0.3, Math.min(u, 1 - u)) * tn.tipFlopRad,
        liveTipFlopFromU: tn.tipFlopFromU,
        liveTipFlopFalloff: tn.tipFlopFalloff,
        liveTurnRoll: tC !== 0 ? -(tC * Math.cos(s)) * tB.current : 0,
        liveLift: l ? O : 0,
        liveLiftSpanU: 0.2
      };
      for (let e = 0; e < 2; e++) {
        (0, Y.P)(t.chain, C, r, s, t.trailOrigin, p);
      }
      let P = Math.min(1, Math.max(0, t.renderAngle / Math.PI));
      let L = Math.min(1, Math.max(0, tE.current));
      let I = (L + (1 - L * 2) * P) * o * eh;
      if (ek && !ek && I < 0.999) {
        let e = t.chain;
        let r = e.segmentLength;
        let n = Math.cos(t.renderAngle);
        let a = Math.sin(t.renderAngle);
        for (let t = 0; t < e.nodeCount; t++) {
          let i = n * t * r;
          let l = a * t * r;
          e.positions[t * 2] = i + (e.positions[t * 2] - i) * I;
          e.positions[t * 2 + 1] = l + (e.positions[t * 2 + 1] - l) * I;
        }
      }
      t.uploadChain?.();
    }
    if (o <= 0.01 && f <= 0.01) {
      for (let e = 0; e < eR; e++) {
        let t = tl.current[e];
        if (t.snapTarget !== null && (Math.abs(t.spineAngle - t.snapTarget) > 0.01 || Math.abs(t.spineAngularVelocity) > 0.001)) {
          t.spineAngle = t.snapTarget;
          t.renderAngle = t.snapTarget;
          t.spineAngularVelocity = 0;
          (0, Y.Q)(t.chain, t.spineAngle);
        }
      }
    }
  });
  let t8 = T.O * (eR + 4);
  T.O;
  T.O;
  (0, s.f)(() => {
    if (ek) {
      let e = T.O * tJ;
      for (let t = 0; t < eR; t++) {
        let r = tl.current[t];
        r.normalStackOffset = ((eS - 1) / 2 - eI.current) * e;
        r.zOffset = T.G;
        r.foreZ = r.zOffset;
        r.zFloor = -1000000;
      }
      return;
    }
    let e = 0;
    for (let t = 0; t < eR; t++) {
      if (!(tl.current[t].spineAngle > Math.PI / 2)) {
        e++;
      }
    }
    let t = 0;
    let r = 0;
    for (let n = 0; n < eR; n++) {
      let a;
      let i = tl.current[n];
      if (i.spineAngle > Math.PI / 2) {
        a = T.G + (tf + t + 1) * T.O;
        t++;
      } else {
        a = T.G + (tm + e - r) * T.O;
        r++;
      }
      let l = Math.sin(i.spineAngle);
      let o = Math.min(1, Math.max(0, (Math.abs(l) - 0.01) / 0.15));
      i.zOffset = a + l * o * t8;
      i.foreZ = i.zOffset;
      i.zFloor = a - T.O;
    }
  });
  (0, s.f)((e, t) => {
    let r = tT.current;
    if (r) {
      r.visible = !ec?.current;
      let e = r.children;
      for (let t = 0; t < e.length; t++) {
        e[t].position.x = 0;
      }
    }
    {
      let e = eC.current ? eI.current : eF.current;
      let t = ek && eS > 1 ? Math.min(1, Math.max(0, e / (eS - 1))) : 0.5;
      let r = tx.current;
      let n = Math.abs(t - r) < 0.0005 ? t : r + (t - r) * 0.25;
      tx.current = n;
      if (Math.abs(n - tv) > 0.0008) {
        ty(n);
      }
    }
    {
      let e = Math.min(t, 0.05);
      let r = 0;
      let n = a.lookInsideReadViewSideLiveRef.current;
      if (ed && ek && n !== null) {
        let e = tx.current;
        let t = Math.abs(n);
        r = n < 0 ? t * Math.min(1, e / a.LOOK_INSIDE_READ_SIDE_PUSH_FULL_AT) * Math.max(0, a.LOOK_INSIDE_READ_SIDE_PUSH_TO - e) : -t * Math.min(1, (1 - e) / a.LOOK_INSIDE_READ_SIDE_PUSH_FULL_AT) * Math.max(0, e - (1 - a.LOOK_INSIDE_READ_SIDE_PUSH_TO));
        tw.current = 0;
      } else if (ed && ek) {
        let e = a.homeStackPointerLiveRef.current.x;
        let t = e < 0 ? -1 : 1;
        let n = Math.min(1, Math.abs(e));
        let i = 1 - Math.pow(1 - n, a.LOOK_INSIDE_PUSH_EDGE_EASE_POWER);
        let l = tx.current;
        let o = Math.max(0, a.LOOK_INSIDE_PUSH_EDGE_CURL - (t > 0 ? l : 1 - l));
        let s = -t * (1 - n) * (1 - i) * a.LOOK_INSIDE_PUSH_MAX_READING + t * i * o;
        let u = performance.now();
        if (t !== tw.current && tw.current !== 0) {
          tM.current = u;
          tS.current = tb.current;
        }
        tw.current = t;
        let c = u - tM.current;
        if (c < 400) {
          let e = c / 400;
          s = tS.current + (s - tS.current) * (e * e * (3 - e * 2));
        }
        r = s;
      }
      if (eC.current?.source === "gesture" || a.lookInsidePushHeldLiveRef.current) {
        r = tb.current;
      }
      tb.current += (r - tb.current) * (1 - Math.exp(-a.LOOK_INSIDE_PUSH_EASE * e));
      if (Math.abs(tb.current) < 0.0001) {
        tb.current = r === 0 ? 0 : tb.current;
      }
      a.lookInsidePagePushLiveRef.current = tb.current;
      tE.current = Math.min(1, Math.max(0, tx.current + tb.current));
      if (Math.abs(tb.current - tR) > 0.0008) {
        tk(tb.current);
      }
    }
    if (ek && eS > 1 && eC.current) {
      a.lookInsideReadingProgressLiveRef.current = Math.min(1, Math.max(0, eI.current / (eS - 1)));
    } else if (ek && eS > 1) {
      let e = tl.current[0]?.leaf ?? 0;
      for (let t of tl.current) {
        e += Math.min(1, Math.max(0, (t.snapTarget !== null && (t.snapTarget >= Math.PI - 0.01 && t.spineAngle > Math.PI / 2 || t.snapTarget <= 0.01 && t.spineAngle < Math.PI / 2) ? t.snapTarget : t.spineAngle) / Math.PI));
      }
      a.lookInsideReadingProgressLiveRef.current = Math.min(1, Math.max(0, e / (eS - 1)));
    }
    let n = tF.current;
    if (!n) {
      return;
    }
    if (!ek || eS <= 1) {
      n.position.set(0, 0, 0);
      if (tj.current) {
        tj.current.rotation.set(0, 0, 0);
      }
      return;
    }
    let i = tx.current * (eS - 1);
    if (tj.current) {
      tj.current.quaternion.identity();
    }
    let l = (eS - 1) / 2;
    let o = l > 0 ? (i - l) / l : 0;
    let s = o < 0 ? -o : 0;
    let u = o > 0 ? o : 0;
    let c = 1 - Math.abs(o);
    let d = a.lookInsideCreasePinLiveRef.current;
    n.position.set((a.LOOK_INSIDE_STACK_X_OFFSET + 0.2 + d.firstX * s + d.centerX * c + d.lastX * u) * A, (d.firstY * s + d.centerY * c + d.lastY * u) * O, d.firstZ * s + d.centerZ * c + d.lastZ * u);
  });
  return (0, t.jsx)("group", {
    children: (0, t.jsx)("group", {
      ref: e => {
        tF.current = e;
        if (ey) {
          ey.current = e;
        }
      },
      children: (0, t.jsxs)("group", {
        ref: tj,
        children: [!ef && (0, t.jsx)(U.F, {
          restProfileRight: ti.right,
          restNodeCount: ti.nodeCount,
          leafCount: eS,
          splitLeaf: ej,
          rightLeaves: tm,
          rightBottomLeaf: eS - 1,
          rightTopLeaf: th,
          leftLeaves: tf,
          leftBottomLeaf: tg,
          bendScale: eh,
          morphFrames: 7,
          openAmountRef: tN,
          dropBendRef: tz,
          poseRegistry: tH,
          thicknessPct: tJ,
          leftZShiftStacks: tL,
          pageWidth: tt,
          pageHeight: tr,
          curlStiffness: n,
          curlFrontPower: tn.stackCurlFrontPower,
          curlEndReverse: tn.curlEndReverse,
          curlReversePower: tn.curlReversePower,
          fanShearGain: tn.fanShearGain,
          fanPower: tn.fanPower,
          curlSweepMax: tI,
          curlStretchGain: tn.curlStretchGain,
          thinCurlEase: tn.thinCurlEase,
          foreTaperDeg: tn.foreTaperDeg,
          thinHeadStart: tn.thinHeadStart,
          thinTurnStart: tn.thinTurnStart,
          thinTurnEnd: tn.thinTurnEnd,
          thinRampStart: tn.thinRampStart,
          thinFrontRelax: tn.thinFrontRelax,
          easedReadingPRef: tx,
          xShiftThicknessMul: t0,
          rightDecoyUrl: tK,
          leftDecoyUrl: tZ,
          splitLeafRef: eI,
          pageCastShadow: el,
          wireframe: b,
          pageColor: w,
          edgeArtMap: M,
          tintedLeaves: S
        }), to && (0, t.jsx)(W, {
          lo: to.lo,
          hi: to.hi,
          leafCount: eS,
          pageWidth: tt,
          pageHeight: tr,
          thicknessPct: tJ,
          frontUrl: eM[to.lo]?.front,
          backUrl: eM[to.hi - 1]?.back,
          handleRef: eP,
          castShadow: el,
          wireframe: b,
          pageColor: w,
          edgeArtMap: M,
          tintedLeaves: S
        }), (!ek || tW || z || ef) && (0, t.jsx)("group", {
          ref: tT,
          children: tl.current.map(e => (0, t.jsx)("group", {
            children: (0, t.jsx)(r.default.Suspense, {
              fallback: null,
              children: (0, t.jsx)(N, {
                chain: e.chain,
                width: tt,
                height: tr,
                frontTexture: eM[Math.min(eM.length - 1, e.leaf)].front,
                backTexture: eM[Math.min(eM.length - 1, e.leaf)].back,
                bookId: X,
                wireframe: b,
                curlStrength: o,
                curlFalloff: c,
                bend: n,
                stretch: f,
                pageState: e,
                physicsEnvBlendRef: eK,
                useBookMatchedInteriorShading: e7,
                interiorShadingTextures: e6,
                rawPageColor: em,
                interiorBumpScaleBase: e9,
                interiorBumpScaleCustom: te,
                bookDiffuseTintMix: ei,
                castShadow: el,
                suppressCoverEffects: eu,
                splitRef: eF
              })
            })
          }, e.id))
        }), eb]
      })
    })
  });
};
function er(e, t, r) {
  let n = Math.min(1, Math.max(0, (r - e) / (t - e)));
  return n * n * (3 - n * 2);
}
const _x2 = 3;
const _x3 = et;
const _x4 = 2000;
const _x5 = ({
  host: e,
  lookInsideOpenProgressRef: n,
  lookInsideCoverProgressRef: i,
  currentPage: l,
  onTopTexturesReady: c,
  preparePages: d = false,
  markerBookId: p,
  onTurnComplete: m,
  onPageSettled: g,
  chunkGestureRef: x,
  onChunkTurnComplete: v,
  allPageStatesRef: y,
  stiffness: b = 1.35,
  gravity: w = 34,
  damping: M = 0.4,
  bendFalloff: S = 0.49,
  curlStrength: R = 0.48,
  curlFalloff: k = 0.18,
  tipFoldStrength: E = 1,
  tipFoldFalloff: C = 0.45,
  stretch: P = 0,
  wireframe: L = false,
  groundOpenDeg: I = 0,
  physicsResetNonce: _ = 0,
  lookInsidePageInteractionOpen: F = true,
  onPhysicsPortalAfterClose: j,
  onDrawnChange: T,
  interiorShadingFromBook: A = null,
  useBookMatchedInteriorShading: O = false,
  bookDiffuseTintMix: D = 0.22,
  pageAssets: B = null,
  bookThicknessRatio: z = 1,
  stackThicknessPct: N,
  pageColor: H,
  pageFrameProbeRef: X,
  spineAnchorRef: W
}) => {
  let U = (0, r.useRef)(null);
  let Y = (0, r.useRef)(null);
  let V = (0, r.useRef)(null);
  let $ = (0, r.useRef)(null);
  let G = (0, r.useRef)(null);
  let K = (0, r.useRef)(new u.as());
  let Z = (0, r.useRef)(false);
  let q = (0, r.useRef)(null);
  let [Q, J] = (0, r.useState)(a.lookInsidePhysicsPortalPageScaleXLiveRef.current);
  let [ee, en] = (0, r.useState)(a.lookInsidePhysicsPortalPageScaleYLiveRef.current);
  let ea = (0, r.useRef)(true);
  let ei = (0, r.useRef)(T);
  ei.current = T;
  let el = (0, r.useRef)(false);
  let eo = (0, r.useRef)(null);
  (0, r.useEffect)(() => () => {
    let e = eo.current;
    if (e) {
      for (let t of e.children) {
        if (t.userData[h.y]) {
          t.visible = true;
        }
      }
    }
    if (el.current) {
      ei.current?.(false);
    }
  }, []);
  let es = (0, r.useRef)(j);
  (0, r.useEffect)(() => {
    es.current = j;
  }, [j]);
  let eu = (0, r.useRef)(false);
  (0, r.useRef)(null);
  let ec = (0, r.useRef)({
    current: 0
  });
  let ed = (0, r.useRef)(null);
  let ep = (0, r.useRef)(null);
  let eh = (0, r.useRef)(null);
  let ef = (0, r.useRef)(false);
  (0, s.f)(() => {
    let e = U.current;
    let t = Y.current;
    let r = q.current;
    if (!e || !t) {
      return;
    }
    let l = Math.min(1, Math.max(0, n.current ?? 0));
    let o = F ?? true;
    let s = eh.current;
    if (o) {
      if (o && s !== true) {
        ep.current = performance.now() + 200;
      }
    } else {
      ep.current = null;
    }
    eh.current = o;
    let u = !o || ep.current === null || performance.now() >= ep.current;
    if (o) {
      ed.current = null;
    } else if (ed.current === null) {
      ed.current = performance.now();
    }
    if (r) {
      r.visible = true;
    }
    let c = u && l > 0.03 && (!o || l >= 0.12);
    ef.current = c;
    e.visible = true;
    ea.current = !c;
    if (o) {
      eu.current = false;
    } else if (l <= 0.03 && !eu.current) {
      eu.current = true;
      es.current?.();
    }
    let d = Math.max(0.0001, a.lookInsidePhysicsPortalScaleLiveRef.current);
    e.scale.setScalar(d);
    let p = e.parent;
    if (p) {
      eo.current = p;
      for (let e of p.children) {
        if (e.userData[h.y]) {
          e.visible = false;
        }
      }
    }
    if (!el.current) {
      el.current = true;
      ei.current?.(true);
    }
    if (p) {
      let t = (0, h.Q)(p);
      let r = Math.min(1, Math.max(0, i?.current ?? l));
      if (t) {
        K.current.copy(t);
        Z.current = true;
      } else if (!Z.current || r <= 0.02) {
        K.current.copy(p.quaternion);
        Z.current = true;
      }
      (0, h.M)(e, p, K.current);
    }
    let f = a.lookInsidePhysicsPortalOffsetLiveRef.current;
    let m = Math.min(1, Math.max(0, i?.current ?? 0));
    let g = er(0, a.LOOK_INSIDE_STACK_COVER_CLEAR_IN, m) * (1 - er(a.LOOK_INSIDE_STACK_COVER_CLEAR_OUT_FROM, a.LOOK_INSIDE_STACK_COVER_CLEAR_OUT_TO, m));
    t.position.set(f.x - a.LOOK_INSIDE_STACK_COVER_CLEAR_X * g, f.y, f.z - a.LOOK_INSIDE_STACK_SPINE_OUT_Z * (1 - l));
    t.rotation.set(0, a.lookInsidePhysicsPortalRotYLiveRef.current, 0);
    let x = a.lookInsideSpinePivotLiveRef.current;
    if ($.current) {
      $.current.position.set(x.x, x.y, x.z);
      $.current.rotation.set(0, 0, 0);
    }
    if (G.current) {
      G.current.position.set(-x.x, -x.y, -x.z);
    }
    ec.current.current = l;
    let v = Math.max(0.05, a.lookInsidePhysicsPortalPageScaleXLiveRef.current);
    let y = Math.max(0.05, a.lookInsidePhysicsPortalPageScaleYLiveRef.current);
    if (v !== Q) {
      J(v);
    }
    if (y !== ee) {
      en(y);
    }
  });
  if (e) {
    return (0, o.f)((0, t.jsx)("group", {
      ref: U,
      frustumCulled: false,
      userData: {
        [f.N]: true
      },
      children: (0, t.jsx)("group", {
        ref: Y,
        children: (0, t.jsx)("group", {
          ref: $,
          children: (0, t.jsx)("group", {
            ref: G,
            children: (0, t.jsx)("group", {
              ref: q,
              children: (0, t.jsxs)("group", {
                ref: V,
                children: [X ? (0, t.jsx)("group", {
                  ref: e => {
                    X.current = e ?? null;
                  }
                }) : null, (0, t.jsx)(et, {
                  enablePush: true,
                  currentPage: l,
                  onTopTexturesReady: c,
                  preparePages: d,
                  markerBookId: p,
                  pageScaleX: Q,
                  pageScaleY: ee,
                  pageWidthExtend: a.LOOK_INSIDE_PAGE_WIDTH_EXTEND,
                  stiffness: b,
                  gravity: w,
                  damping: M,
                  bendFalloff: S,
                  curlStrength: R,
                  curlFalloff: k,
                  tipFoldStrength: E,
                  tipFoldFalloff: C,
                  stretch: P,
                  wireframe: L,
                  groundOpenDeg: I,
                  onTurnComplete: m,
                  onPageSettled: g,
                  chunkGestureRef: x,
                  onChunkTurnComplete: v,
                  allPageStatesRef: y,
                  physicsEnvBlendRef: ec.current,
                  hideLivePagesRef: ea,
                  physicsResetNonce: _,
                  interiorShadingFromBook: A,
                  pageAssets: B,
                  useBookMatchedInteriorShading: O,
                  bookDiffuseTintMix: D,
                  bookThicknessRatio: z,
                  stackThicknessPct: N,
                  pageColor: H,
                  edgeArtMap: (0, h.P)(e),
                  tintedLeaves: (0, h.N)(e),
                  spineAnchorRef: W
                })]
              })
            })
          })
        })
      })
    }), e);
  } else {
    return null;
  }
};
var en = u;
class ea extends en.P6 {
  constructor() {
    super();
    this.name = "RoomEnvironment";
    this.position.y = -3.5;
    let e = new en.kG();
    e.deleteAttribute("uv");
    let t = new en.aV({
      side: en.tw
    });
    let r = new en.aV();
    let n = new en.SN(16777215, 900, 28, 2);
    n.position.set(0.418, 16.199, 0.3);
    this.add(n);
    let a = new en.kE(e, t);
    a.position.set(-0.757, 13.219, 0.717);
    a.scale.set(31.713, 28.305, 28.591);
    this.add(a);
    let i = new en.YJ(e, r, 6);
    let l = new en.t();
    l.position.set(-10.906, 2.009, 1.846);
    l.rotation.set(0, -0.195, 0);
    l.scale.set(2.328, 7.905, 4.651);
    l.updateMatrix();
    i.setMatrixAt(0, l.matrix);
    l.position.set(-5.607, -0.754, -0.758);
    l.rotation.set(0, 0.994, 0);
    l.scale.set(1.97, 1.534, 3.955);
    l.updateMatrix();
    i.setMatrixAt(1, l.matrix);
    l.position.set(6.167, 0.857, 7.803);
    l.rotation.set(0, 0.561, 0);
    l.scale.set(3.927, 6.285, 3.687);
    l.updateMatrix();
    i.setMatrixAt(2, l.matrix);
    l.position.set(-2.017, 0.018, 6.124);
    l.rotation.set(0, 0.333, 0);
    l.scale.set(2.002, 4.566, 2.064);
    l.updateMatrix();
    i.setMatrixAt(3, l.matrix);
    l.position.set(2.291, -0.756, -2.621);
    l.rotation.set(0, -0.286, 0);
    l.scale.set(1.546, 1.552, 1.496);
    l.updateMatrix();
    i.setMatrixAt(4, l.matrix);
    l.position.set(-2.193, -0.369, -5.547);
    l.rotation.set(0, 0.516, 0);
    l.scale.set(3.875, 3.487, 2.986);
    l.updateMatrix();
    i.setMatrixAt(5, l.matrix);
    this.add(i);
    let o = new en.kE(e, ei(50));
    o.position.set(-16.116, 14.37, 8.208);
    o.scale.set(0.1, 2.428, 2.739);
    this.add(o);
    let s = new en.kE(e, ei(50));
    s.position.set(-16.109, 18.021, -8.207);
    s.scale.set(0.1, 2.425, 2.751);
    this.add(s);
    let u = new en.kE(e, ei(17));
    u.position.set(14.904, 12.198, -1.832);
    u.scale.set(0.15, 4.265, 6.331);
    this.add(u);
    let c = new en.kE(e, ei(43));
    c.position.set(-0.462, 8.89, 14.52);
    c.scale.set(4.38, 5.441, 0.088);
    this.add(c);
    let d = new en.kE(e, ei(20));
    d.position.set(3.235, 11.486, -12.541);
    d.scale.set(2.5, 2, 0.1);
    this.add(d);
    let p = new en.kE(e, ei(100));
    p.position.set(0, 20, 0);
    p.scale.set(1, 0.1, 1);
    this.add(p);
  }
  dispose() {
    let e = new Set();
    this.traverse(t => {
      if (t.isMesh) {
        e.add(t.geometry);
        e.add(t.material);
      }
    });
    for (let t of e) {
      t.dispose();
    }
  }
}
function ei(e) {
  return new en.ht({
    color: 0,
    emissive: 16777215,
    emissiveIntensity: e
  });
}
var el = __ns(m47525$);
let eo = 5.619999999999999;
let es = {
  roughness: 0.3,
  metalness: 0,
  clearcoat: 1,
  clearcoatRoughness: 0.04,
  envMapIntensity: 0.3
};
let eu = {
  roughness: 0.35,
  metalness: 0,
  clearcoat: 0.8,
  clearcoatRoughness: 0.1,
  envMapIntensity: 0.25
};
let ec = new WeakMap();
let ed = 0.061200000000000004;
let ep = {
  halfW: 0.1292,
  halfD: 0.061200000000000004,
  taper: 0.275,
  len: 0.5
};
let eh = 0.37400000000000005;
function ef(e, t) {
  let r = new u.QQ();
  r.onBeforeCompile = r => {
    r.uniforms.scatterY = {
      value: new u.wq(e, t)
    };
    r.vertexShader = r.vertexShader.replace("void main() {", `uniform vec2 scatterY;
varying float vScatter;
varying float vScatterFacing;
void main() {`).replace("#include <begin_vertex>", `#include <begin_vertex>
	float scatterT = clamp( ( position.y * scatterY.x + scatterY.y ) / ${eo.toFixed(4)}, 0.0, 1.0 );
	vScatter = smoothstep( 0.1000, 1.0, scatterT );
	transformed += normal * ( ${eh.toFixed(4)} * vScatter );
	// How squarely this point of the barrel faces the light, ACROSS the barrel only: 1 on its center line as the light sees
	// it, 0 at its silhouette, whatever angle the light makes with the marker's axis.
	vec3 scatterAxis = normalize( mat3( modelViewMatrix ) * vec3( 0.0, 1.0, 0.0 ) );
	vec3 scatterAcross = vec3( 0.0, 0.0, 1.0 ) - scatterAxis * scatterAxis.z;
	vec3 scatterRadial = mat3( modelViewMatrix ) * vec3( normal.x, 0.0, normal.z );
	float scatterAcrossLen = length( scatterAcross );
	float scatterRadialLen = length( scatterRadial );
	vScatterFacing = scatterAcrossLen > 1e-4 && scatterRadialLen > 1e-4 ? dot( scatterRadial / scatterRadialLen, scatterAcross / scatterAcrossLen ) : 0.0;`);
    r.fragmentShader = r.fragmentShader.replace("void main() {", `varying float vScatter;
varying float vScatterFacing;
void main() {
	float scatterFacing = abs( vScatterFacing );
	float scatterEdge = mix( 1.0, smoothstep( 0.0, 1.0, scatterFacing * scatterFacing ), vScatter );
	float scatterCoverage = mix( 1.0, 0.6000, vScatter ) * scatterEdge;
	float scatterDither = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
	if ( scatterCoverage < 0.999 && scatterDither >= scatterCoverage ) discard;`);
  };
  return r;
}
let em = ({
  castShadow: e = false,
  ghost: n = false,
  color: a = "yellow"
}) => {
  let i = n ? {
    transparent: true,
    opacity: 0.26,
    depthWrite: false
  } : {};
  let l = e && !n;
  let o = (0, r.useMemo)(() => function (e) {
    let t;
    let r;
    let n;
    let a;
    let i;
    let l;
    let o;
    let s;
    let c;
    let d;
    let p = [[-0.1292, 0, e], [0.1292, 0, e], [0.1292, 0.275, -e], [-0.1292, 0.275, -e], [-0.1292, 0.5, e], [0.1292, 0.5, e], [0.1292, 0.5, -e], [-0.1292, 0.5, -e]];
    let h = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [1, 2, 6], [1, 6, 5]];
    let f = [(t = p[1][0] - p[0][0], r = p[1][1] - p[0][1], n = p[1][2] - p[0][2], a = p[3][0] - p[0][0], i = p[3][1] - p[0][1], o = r * (l = p[3][2] - p[0][2]) - n * i, d = Math.sqrt(o * o + (s = n * a - t * l) * s + (c = t * i - r * a) * c) || 1, [o / d, s / d, c / d]), [0, 1, 0], [0, 0, 1], [0, 0, -1], [-1, 0, 0], [1, 0, 0]];
    let m = [];
    let g = [];
    for (let e = 0; e < h.length; e++) {
      let [t, r, n] = h[e];
      let a = f[Math.floor(e / 2)];
      for (let e of [t, r, n]) {
        m.push(p[e][0], p[e][1], p[e][2]);
        g.push(a[0], a[1], a[2]);
      }
    }
    let x = new u.ld();
    x.setAttribute("position", new u.ki(m, 3));
    x.setAttribute("normal", new u.ki(g, 3));
    return x;
  }(ed), []);
  let s = (0, r.useMemo)(() => l ? {
    tip: ef(1, 0),
    collar: ef(1, 0.61),
    barrel: ef(1, 2.82),
    shoulder: ef(0.55, 4.92),
    cap: ef(1, (4.52 + eo) / 2),
    dome: ef(0.6, eo)
  } : null, [l]);
  (0, r.useEffect)(() => () => {
    if (s) {
      for (let e of Object.values(s)) {
        e.dispose();
      }
    }
  }, [s]);
  let c = el.u[a];
  let d = (0, m.f)(e => e.gl);
  let p = (0, r.useMemo)(() => function (e) {
    let t = ec.get(e);
    if (!t) {
      let r = new y.c(e);
      let n = new ea();
      t = r.fromScene(n, 0.04).texture;
      n.dispose();
      r.dispose();
      ec.set(e, t);
    }
    return t;
  }(d), [d]);
  let h = (0, g.f)(u.H5, "/assets/three/book/shared/blank.png");
  let f = (0, r.useMemo)(() => {
    let e;
    let t = new u.Nk(((e = document.createElement("canvas")).width = 128, e.height = 128, e));
    t.colorSpace = u.nj;
    return t;
  }, []);
  (0, r.useEffect)(() => () => f.dispose(), [f]);
  (0, r.useLayoutEffect)(() => {
    let e = h.image;
    if (e) {
      var t;
      var r;
      let n;
      t = f.image;
      r = c.body;
      (n = t.getContext("2d")).clearRect(0, 0, 128, 128);
      n.fillStyle = r;
      n.fillRect(0, 0, 128, 128);
      n.globalAlpha = 0.45;
      n.drawImage(e, 25.6, 25.6, 76.8, 76.8);
      n.globalAlpha = 1;
      f.needsUpdate = true;
    }
  }, [h, c.body, f]);
  return (0, t.jsxs)("group", {
    children: [(0, t.jsx)("mesh", {
      position: [0, 0, 0],
      geometry: o,
      castShadow: l,
      customDepthMaterial: s?.tip,
      children: (0, t.jsx)("meshStandardMaterial", {
        color: c.nib,
        roughness: 0.8,
        ...i
      })
    }), (0, t.jsxs)("mesh", {
      position: [0, 0.61, 0],
      castShadow: l,
      customDepthMaterial: s?.collar,
      children: [(0, t.jsx)("cylinderGeometry", {
        args: [0.2788, 0.24480000000000002, 0.22, 28, 1]
      }), (0, t.jsx)("meshPhysicalMaterial", {
        color: c.collar,
        ...eu,
        envMap: p,
        ...i
      })]
    }), (0, t.jsxs)("mesh", {
      position: [0, 2.82, 0],
      castShadow: l,
      customDepthMaterial: s?.barrel,
      children: [(0, t.jsx)("cylinderGeometry", {
        args: [0.34, 0.34, 4.2, 32, 1]
      }), (0, t.jsx)("meshPhysicalMaterial", {
        color: c.body,
        ...es,
        envMap: p,
        ...i
      })]
    }), (0, t.jsxs)("mesh", {
      position: [0, 4.92, 0],
      scale: [1, 0.55, 1],
      castShadow: l,
      customDepthMaterial: s?.shoulder,
      children: [(0, t.jsx)("sphereGeometry", {
        args: [0.34, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]
      }), (0, t.jsx)("meshPhysicalMaterial", {
        color: c.body,
        ...es,
        envMap: p,
        ...i
      })]
    }), (0, t.jsxs)("mesh", {
      position: [0, (4.52 + eo) / 2, 0],
      castShadow: l,
      customDepthMaterial: s?.cap,
      children: [(0, t.jsx)("cylinderGeometry", {
        args: [0.3672, 0.3672, 1.1, 32, 1]
      }), (0, t.jsx)("meshPhysicalMaterial", {
        color: c.body,
        ...es,
        envMap: p,
        side: u.Vs,
        ...i
      })]
    }), (0, t.jsxs)("mesh", {
      position: [0, eo, 0],
      scale: [1, 0.6, 1],
      castShadow: l,
      customDepthMaterial: s?.dome,
      children: [(0, t.jsx)("sphereGeometry", {
        args: [0.3672, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]
      }), (0, t.jsx)("meshPhysicalMaterial", {
        color: "#ffffff",
        ...es,
        envMap: p,
        map: f,
        ...i
      })]
    })]
  });
};
let eg = new u.nd();
let ex = new u.Wk();
let ev = new u.cE();
let ey = new u.cE();
function eb(e, t, r, n, a) {
  let i = Math.min(1, Math.max(0, n)) * (t - 1);
  let l = Math.min(Math.floor(i), t - 2);
  let o = i - l;
  let s = t * 4;
  let u = r / (t - 1);
  let c = e[l * 4];
  let d = e[l * 4 + 1];
  let p = e[(l + 1) * 4];
  let h = e[(l + 1) * 4 + 1];
  let f = e[s + l * 4] * u;
  let m = e[s + l * 4 + 1] * u;
  let g = e[s + (l + 1) * 4] * u;
  let x = e[s + (l + 1) * 4 + 1] * u;
  let v = o * o;
  let y = v * o;
  let b = y * 2 - v * 3 + 1;
  let w = y - v * 2 + o;
  let M = y * -2 + v * 3;
  let S = y - v;
  a.x = b * c + w * f + M * p + S * g;
  a.z = b * d + w * m + M * h + S * x;
  let R = v * 6 - o * 6;
  let k = v * 3 - o * 4 + 1;
  let E = v * -6 + o * 6;
  let C = v * 3 - o * 2;
  let P = R * c + k * f + E * p + C * g;
  let L = R * d + k * m + E * h + C * x;
  let I = Math.hypot(P, L);
  a.tx = I > 0.0001 ? P / I : 1;
  a.tz = I > 0.0001 ? L / I : 0;
}
let ew = {
  x: 0,
  z: 0,
  tx: 1,
  tz: 0
};
let eM = {
  x: 0,
  z: 0,
  tx: 1,
  tz: 0
};
function eS(e) {
  for (let t = e; t; t = t.parent) {
    if (!t.visible) {
      return false;
    }
  }
  return true;
}
function eR(e) {
  let t = e.userData;
  if (!t?.markerSurface || t.markerLeaf == null || !t.markerSide) {
    return null;
  }
  let r = e.material;
  let n = (Array.isArray(r) ? r[0]?.side : r?.side) ?? u.de;
  return {
    surface: t.markerSurface,
    leaf: t.markerLeaf,
    side: t.markerSide,
    drawSide: n
  };
}
function ek(e, t, r, n, a, i) {
  let {
    surface: l,
    side: o
  } = t;
  eb(l.chain, l.chain.length / 8, l.width, r, ew);
  let s = e.matrixWorld;
  let c = new u.cE(ew.x, n, ew.z).applyMatrix4(s);
  let d = ev.set(ew.tx, 0, ew.tz).transformDirection(s);
  let p = new u.cE(0, 1, 0).transformDirection(s);
  let h = new u.cE().crossVectors(d, p).normalize();
  if (h.dot(a) > 0) {
    h.negate();
  }
  p.addScaledVector(h, -p.dot(h)).normalize();
  let f = ey.setFromMatrixColumn(s, 0).length();
  let m = ey.setFromMatrixColumn(s, 1).length();
  return {
    object: e,
    distance: i,
    point: c,
    normal: h,
    up: p,
    worldWidth: l.width * f,
    worldHeight: l.height * m,
    leaf: t.leaf,
    side: o,
    u: o === "back" ? 1 - r : r,
    v: n / l.height + 0.5
  };
}
function eE(e, t) {
  if (!e || !eS(e)) {
    return null;
  }
  e.updateWorldMatrix(true, true);
  let r = null;
  e.traverseVisible(e => {
    let n = eR(e);
    if (!n) {
      return;
    }
    eg.copy(e.matrixWorld).invert();
    ex.origin.copy(t.origin).applyMatrix4(eg);
    ev.copy(t.origin).add(t.direction).applyMatrix4(eg);
    ex.direction.copy(ev).sub(ex.origin);
    let a = function (e, t, r, n, a) {
      let {
        chain: i,
        width: l,
        height: o
      } = e;
      let s = i.length / 8;
      if (s < 2 || !(l > 0) || !(o > 0)) {
        return null;
      }
      let c = o / 2;
      let d = (s - 1) * 8;
      let p = null;
      let h = a;
      eb(i, s, l, 0, ew);
      for (let e = 1; e <= d; e++) {
        eb(i, s, l, e / d, eM);
        let a = eM.x - ew.x;
        let o = eM.z - ew.z;
        let f = n.x * o - n.z * a;
        if ((t === u.Vs || (t === u.tw ? f < 0 : f > 0)) && Math.abs(f) > 1e-12) {
          let t = ew.x - r.x;
          let i = ew.z - r.z;
          let l = (t * o - i * a) / f;
          let s = (t * n.z - i * n.x) / f;
          if (s >= 0 && s <= 1 && l > 0 && l < h) {
            let t = r.y + l * n.y;
            if (t >= -c && t <= c) {
              h = l;
              p = {
                t: l,
                s: (e - 1 + s) / d,
                y: t
              };
            }
          }
        }
        ew.x = eM.x;
        ew.z = eM.z;
      }
      return p;
    }(n.surface, n.drawSide, ex.origin, ex.direction, r ? r.t : Infinity);
    if (a) {
      r = {
        obj: e,
        face: n,
        ...a
      };
    }
  });
  let n = r;
  if (n) {
    return ek(n.obj, n.face, n.s, n.y, t.direction, n.t);
  } else {
    return null;
  }
}
let eC = new u.cE();
let eP = new u.cE();
let eL = new u.cE();
let eI = new u.cE();
let e_ = "a, button, select, input, textarea, [role=\"button\"]";
let eF = {
  highlighter: eo
};
let ej = {
  highlighter: 0.42
};
let eT = {
  highlighter: {
    freqMul: 2.6,
    gainMul: 2,
    qMul: 8
  }
};
let eA = (() => {
  let {
    halfW: e,
    halfD: t,
    taper: r,
    len: n
  } = ep;
  let a = r / 2;
  return [[-e, -a, t], [e, -a, t], [e, r - a, -t], [-e, r - a, -t], [-e, n - a, t], [e, n - a, t], [e, n - a, -t], [-e, n - a, -t]].map(([e, t, r]) => new u.cE(e, t, r));
})();
function eO(e) {
  if (typeof document === "undefined") {
    return;
  }
  let t = document.body.style;
  t.userSelect = e ? "none" : "";
  t.webkitUserSelect = e ? "none" : "";
}
let eD = "data-press-marker-cursor";
let eB = "press-marker-cursor-style";
function ez(e) {
  if (typeof document === "undefined") {
    return;
  }
  let t = document.documentElement;
  if (!e) {
    t.removeAttribute(eD);
    return;
  }
  if (!document.getElementById(eB)) {
    let e = document.createElement("style");
    e.id = eB;
    let t = `:is(${e_})`;
    e.textContent = `html[${eD}], html[${eD}] * { cursor: none !important; }
html[${eD}] ${t}, html[${eD}] ${t} * { cursor: pointer !important; }`;
    document.head.appendChild(e);
  }
  t.setAttribute(eD, "");
}
let eN = new u.wq();
let eH = new u.cE();
let eX = new u.as();
let eW = new u.cE();
let eU = new u.cE();
let eY = new u.cE();
let eV = new u.cE();
let e$ = new u.cE();
let eG = new u.cE();
let eK = new u.cE();
let eZ = new u.nd();
let eq = new u.as();
let eQ = new u.as().setFromAxisAngle(new u.cE(0, 1, 0), -0.35);
let eJ = new u.as();
let e0 = new u.cE();
let e1 = new u.cE();
let e2 = new u.cE();
let e5 = new u.cE();
let e4 = new u.cE();
let e3 = new u.cE();
let e8 = new u.cE();
const _x6 = ({
  visible: e,
  bookId: n,
  tool: a,
  host: i,
  getBookRect: l
}) => {
  let {
    camera: o,
    gl: c,
    size: d
  } = (0, m.f)();
  let p = (0, r.useRef)(null);
  let h = (0, r.useRef)(null);
  let f = (0, r.useSyncExternalStore)(el.t, el.z, () => "yellow");
  let g = (0, r.useRef)(false);
  let x = (0, r.useRef)(false);
  let v = (0, r.useRef)(null);
  let y = (0, r.useRef)({
    x: 0,
    y: 0,
    seen: false,
    inWindow: true,
    overUi: false
  });
  let b = (0, r.useRef)(null);
  let w = (0, r.useRef)(null);
  let M = (0, r.useRef)({
    v: 0
  });
  let S = (0, r.useRef)({
    value: 1,
    vel: {
      v: 0
    }
  });
  let R = (0, r.useRef)({
    roll: 0,
    rollVel: 0,
    pitch: 0,
    pitchVel: 0
  });
  let k = (0, r.useRef)({
    vx: 0,
    vy: 0,
    px: 0,
    py: 0,
    has: false
  });
  let E = (0, r.useRef)(0);
  let C = (0, r.useRef)(false);
  let L = (0, r.useRef)(e);
  L.current = e;
  let I = (0, r.useRef)(n);
  I.current = n;
  let _ = (0, r.useRef)(i);
  _.current = i;
  let F = (0, r.useRef)(l);
  F.current = l;
  let T = (0, r.useRef)({
    camera: o,
    gl: c,
    size: d
  });
  T.current = {
    camera: o,
    gl: c,
    size: d
  };
  let A = (0, r.useRef)(new u.zx()).current;
  let O = (e, t) => {
    let {
      gl: r,
      camera: n
    } = T.current;
    let a = r.domElement.getBoundingClientRect();
    eN.set((e - a.left) / a.width * 2 - 1, -((t - a.top) / a.height * 2 - 1));
    n.updateMatrixWorld();
    A.setFromCamera(eN, n);
    return A.ray;
  };
  let D = (e, t) => eE(_.current, O(e, t));
  let B = (0, r.useRef)(O);
  B.current = O;
  let z = (0, r.useRef)(D);
  z.current = D;
  (0, r.useEffect)(() => {
    let e = () => {
      let e = (0, el.s)() === a;
      if (e !== g.current) {
        g.current = e;
        if (e) {
          w.current = null;
          M.current.v = 0;
          S.current = {
            value: 1,
            vel: {
              v: 0
            }
          };
          R.current = {
            roll: 0,
            rollVel: 0,
            pitch: 0,
            pitchVel: 0
          };
          k.current.has = false;
          E.current = 0;
          b.current = null;
          eO(true);
        } else {
          if (v.current) {
            (0, el.$)(v.current);
          }
          v.current = null;
          x.current = false;
          b.current = null;
          eO(false);
          C.current = false;
          ez(false);
        }
      }
    };
    let t = (0, el.t)(e);
    e();
    return () => {
      t();
      if (g.current) {
        if (v.current) {
          (0, el.$)(v.current);
        }
        v.current = null;
        x.current = false;
        g.current = false;
        eO(false);
      }
      C.current = false;
      ez(false);
    };
  }, [a]);
  (0, r.useEffect)(() => {
    if (!e && (0, el.s)() === a) {
      (0, el.e)(null);
    }
  }, [e, a]);
  (0, s.f)((e, t) => {
    let r = p.current;
    let n = h.current;
    if (!r) {
      return;
    }
    let i = y.current;
    let l = L.current && g.current;
    let o = () => {
      r.visible = false;
      if (n) {
        n.visible = false;
      }
      E.current = 0;
      k.current.has = false;
    };
    let s = e => {
      if (C.current !== e) {
        C.current = e;
        ez(e);
      }
    };
    if (!l || !i.inWindow) {
      o();
      if (l) {
        s(false);
      }
      return;
    }
    let c = Math.min(t, 0.05);
    let {
      camera: d,
      gl: f,
      size: m
    } = T.current;
    let v = F.current();
    let b = i.x;
    let I = i.y;
    if (!i.seen) {
      if (!v) {
        o();
        return;
      }
      b = v.left + v.width / 2;
      I = v.top + v.height / 2;
    }
    let A = B.current(b, I);
    let O = eE(_.current, A);
    d.getWorldPosition(eH);
    d.getWorldQuaternion(eX);
    eW.set(0, 1, 0).applyQuaternion(eX);
    eU.set(0, 0, -1).applyQuaternion(eX);
    let D = O != null && !i.overUi;
    let z = O;
    let N = b;
    let H = I;
    e1.copy(A.origin);
    e2.copy(A.direction);
    if (!O) {
      let e = f.domElement.getBoundingClientRect();
      let t = function (e, t, r, n, a) {
        if (!e || !eS(e)) {
          return null;
        }
        let i = null;
        e.traverseVisible(e => {
          let l = eR(e);
          if (!l) {
            return;
          }
          let {
            surface: o,
            drawSide: s
          } = l;
          let {
            chain: c,
            width: d,
            height: p
          } = o;
          let h = c.length / 8;
          if (h < 2 || !(d > 0) || !(p > 0)) {
            return;
          }
          eg.copy(e.matrixWorld).invert();
          eC.copy(t).applyMatrix4(eg);
          let f = p / 2;
          [e => [e / 48, f], e => [e / 48, -f], e => [0, -f + e / 12 * p], e => [1, -f + e / 12 * p]].forEach((t, o) => {
            let p = o < 2 ? 48 : 12;
            let f = null;
            for (let o = 0; o <= p; o++) {
              let [p, m] = t(o);
              eb(c, h, d, p, eM);
              eP.set(eM.x, m, eM.z);
              let g = -eM.tz * (eP.x - eC.x) + eM.tx * (eP.z - eC.z);
              let x = s === u.Vs || (s === u.tw ? g > 0 : g < 0) ? r(eL.copy(eP).applyMatrix4(e.matrixWorld)) : null;
              if (!x) {
                f = null;
                continue;
              }
              if (f) {
                let t = x.x - f.x;
                let r = x.y - f.py;
                let o = t * t + r * r;
                let s = o > 1e-9 ? Math.min(1, Math.max(0, ((n - f.x) * t + (a - f.py) * r) / o)) : 0;
                let u = f.x + t * s;
                let c = f.py + r * s;
                let d = (n - u) ** 2 + (a - c) ** 2;
                if (!i || d < i.d2) {
                  i = {
                    obj: e,
                    face: l,
                    s: f.s + (p - f.s) * s,
                    y: f.y + (m - f.y) * s,
                    d2: d,
                    sx: u,
                    sy: c
                  };
                }
              }
              f = {
                s: p,
                y: m,
                x: x.x,
                py: x.y
              };
            }
          });
        });
        let l = i;
        if (!l) {
          return null;
        }
        eb(l.face.surface.chain, l.face.surface.chain.length / 8, l.face.surface.width, l.s, eM);
        let o = eL.set(eM.x, l.y, eM.z).applyMatrix4(l.obj.matrixWorld);
        eI.copy(o).sub(t);
        let s = eI.length();
        return {
          hit: ek(l.obj, l.face, l.s, l.y, eI.normalize(), s),
          x: l.sx,
          y: l.sy
        };
      }(_.current, eH, t => (e5.copy(t).project(d), e5.z > 1) ? null : {
        x: e.left + (e5.x + 1) / 2 * e.width,
        y: e.top + (1 - e5.y) / 2 * e.height
      }, b, I);
      if (t) {
        z = t.hit;
        N = t.x;
        H = t.y;
        e1.copy(eH);
        e2.copy(t.hit.point).sub(eH).normalize();
      }
    }
    s(D);
    if (!z || O && i.overUi) {
      o();
      return;
    }
    r.visible = true;
    let X = _.current;
    let W = d.fov;
    let U = X ? X.getWorldPosition(e3).sub(eH).dot(eU) : 0;
    let Y = W != null && U > 0 ? Math.tan(W * Math.PI / 360) * 2 * U / m.height : 0;
    let V = v && Y > 0 ? Math.max(0.001, ej[a] * v.height * Y / eF[a]) : 1;
    let $ = V * eF[a];
    let G = k.current;
    if (G.has && c > 0.0001) {
      let e = 1 - Math.exp(-c / 0.05);
      G.vx += ((N - G.px) / c - G.vx) * e;
      G.vy += ((H - G.py) / c - G.vy) * e;
    } else {
      G.vx = 0;
      G.vy = 0;
    }
    G.px = N;
    G.py = H;
    G.has = true;
    let K = R.current;
    let Z = Math.max(-0.4, Math.min(0.4, G.vx * 0.00025));
    K.rollVel += (Z - K.roll) * 120 * c;
    K.rollVel *= Math.exp(c * -13);
    K.roll += K.rollVel * c;
    let q = Math.max(-0.2, Math.min(0.2, G.vy * -0.00012));
    K.pitchVel += (q - K.pitch) * 120 * c;
    K.pitchVel *= Math.exp(c * -13);
    K.pitch += K.pitchVel * c;
    let Q = x.current && D;
    let J = S.current;
    J.value = (0, j.I)(J.value, +!Q, J.vel, Q ? 0.03 : 0.09, c);
    eY.copy(e2).negate();
    eV.copy(eW).addScaledVector(eY, -eW.dot(eY)).normalize();
    e$.crossVectors(eV, eY);
    let ee = Math.max(0.05, 0.42 + (1 - J.value) * 0.12 + K.pitch);
    eG.copy(eV).multiplyScalar(Math.cos(ee)).addScaledVector(eY, Math.sin(ee));
    eK.copy(eV).multiplyScalar(-Math.sin(ee)).addScaledVector(eY, Math.cos(ee));
    eZ.makeBasis(e$, eG, eK);
    eq.setFromRotationMatrix(eZ);
    eJ.setFromAxisAngle(eY, K.roll);
    r.quaternion.copy(eJ).multiply(eq).multiply(eQ);
    r.scale.setScalar(V);
    e0.copy(z.normal);
    let et = Infinity;
    for (let e of eA) {
      e4.copy(e).multiplyScalar(V).applyQuaternion(r.quaternion);
      et = Math.min(et, e4.dot(e0));
    }
    let er = eY.dot(e0);
    let en = z.distance - (er > 0.05 ? Math.max(0, 0.03 - et) / er : 0);
    if (w.current == null || x.current || en < w.current) {
      M.current.v = 0;
    } else {
      en = (0, j.I)(w.current, en, M.current, 0.06, c);
    }
    w.current = en;
    let ea = J.value * 0.07 * $;
    r.position.copy(e1).addScaledVector(e2, en).addScaledVector(eG, ea);
    if (n) {
      let e = D && !Q ? 0.9 : 0;
      E.current += (e - E.current) * (1 - Math.exp(c * -30));
      n.material.opacity = E.current;
      n.visible = E.current > 0.01;
      if (D) {
        let e = +(0, P.F)(a);
        n.position.copy(e1).addScaledVector(e2, z.distance - 0.01);
        e8.crossVectors(z.up, z.normal).normalize();
        eZ.makeBasis(e8, z.up, z.normal);
        n.quaternion.setFromRotationMatrix(eZ);
        n.scale.set(e * z.worldWidth, e * z.worldHeight, 1);
      }
    }
  });
  (0, r.useEffect)(() => {
    let e = e => {
      var t;
      let r = y.current;
      r.x = e.clientX;
      r.y = e.clientY;
      r.seen = true;
      r.inWindow = true;
      r.overUi = (t = e.target) instanceof Element && t.closest(e_) != null;
    };
    let t = t => {
      e(t);
      if (!g.current || y.current.overUi) {
        return;
      }
      let r = I.current;
      let n = r ? z.current(t.clientX, t.clientY) : null;
      if (n) {
        t.stopImmediatePropagation();
        t.preventDefault();
        x.current = true;
        b.current = t.clientX;
        v.current = (0, el.l)(r, n.leaf, n.side, a);
        (0, el.Z)(v.current, n.u, n.v, (0, el.z)());
      }
    };
    let r = t => {
      e(t);
      if (!g.current) {
        return;
      }
      let r = b.current != null ? t.clientX - b.current : 0;
      b.current = t.clientX;
      if (!x.current) {
        return;
      }
      let n = I.current;
      let i = n ? z.current(t.clientX, t.clientY) : null;
      if (!i) {
        if (v.current) {
          (0, el.$)(v.current);
        }
        v.current = null;
        return;
      }
      let l = (0, el.l)(n, i.leaf, i.side, a);
      if (v.current !== l) {
        if (v.current) {
          (0, el.$)(v.current);
        }
        v.current = l;
        (0, el.Z)(l, i.u, i.v, (0, el.z)());
      } else {
        (0, el.g)(l, i.u, i.v);
      }
      (0, V.G)(Math.min(1, Math.abs(r) / 22), "paper", eT[a]);
    };
    let n = () => {
      if (x.current) {
        x.current = false;
        if (v.current) {
          (0, el.$)(v.current);
        }
        v.current = null;
      }
    };
    let i = e => {
      if (e.pointerType === "mouse" && !e.relatedTarget) {
        y.current.inWindow = false;
      }
    };
    window.addEventListener("pointerdown", t, true);
    window.addEventListener("pointermove", r, true);
    window.addEventListener("pointerup", n, true);
    window.addEventListener("pointercancel", n, true);
    window.addEventListener("pointerout", i, true);
    return () => {
      window.removeEventListener("pointerdown", t, true);
      window.removeEventListener("pointermove", r, true);
      window.removeEventListener("pointerup", n, true);
      window.removeEventListener("pointercancel", n, true);
      window.removeEventListener("pointerout", i, true);
    };
  }, [a]);
  return (0, t.jsxs)(t.Fragment, {
    children: [(0, t.jsx)("group", {
      ref: p,
      visible: false,
      children: (0, t.jsx)("group", {
        position: [0, -ep.taper / 2, 0],
        children: (0, t.jsx)(em, {
          castShadow: true,
          color: f
        })
      })
    }), (0, t.jsxs)("mesh", {
      ref: h,
      visible: false,
      renderOrder: 3,
      frustumCulled: false,
      children: [(0, t.jsx)("planeGeometry", {
        args: [1, 1]
      }), (0, t.jsx)("meshBasicMaterial", {
        color: el.u[f].body,
        transparent: true,
        opacity: 0,
        blending: u.HU,
        premultipliedAlpha: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -300,
        toneMapped: false,
        fog: false
      })]
    })]
  });
};
var e6 = m44535;
var e7 = m97564;
var e9 = __ns(m1364$);
let te = "data-touch-momentum-cut";
let tt = "data-shelf-scroll-lock";
let tr = 0;
function tn() {
  if (tr) {
    cancelAnimationFrame(tr);
    tr = 0;
    (0, e7.T)("touch.momentum", "stopped");
  }
}
const _x7 = function (e) {
  if (!function () {
    if (typeof navigator === "undefined") {
      return false;
    }
    let e = navigator.userAgent;
    return /iPhone|iPad|iPod/.test(e) || /Macintosh/.test(e) && navigator.maxTouchPoints > 1;
  }()) {
    return () => {};
  }
  let t = document.documentElement;
  if (!document.getElementById("touch-momentum-cut-style")) {
    let e = document.createElement("style");
    e.id = "touch-momentum-cut-style";
    e.textContent = `html[${te}] { overflow: hidden !important; }`;
    document.head.appendChild(e);
  }
  let r = (0, e6.f)();
  let n = false;
  let a = null;
  let i = 0;
  let l = 0;
  let o = 0;
  let s = 0;
  let u = 0;
  let c = false;
  let d = -Infinity;
  let p = 0;
  let h = e => {
    o = tr ? u : window.scrollY;
    if (tr) {
      tn();
      c = true;
    }
    n = e.touches.length === 1;
    a = null;
    let t = e.touches[0];
    if (n && t) {
      i = t.clientX;
      l = t.clientY;
      s = t.clientY;
      r.reset(t.clientY, e.timeStamp);
    }
  };
  let f = e => {
    let t = e.touches[0];
    if (n && t && e.touches.length === 1) {
      if (a === null) {
        let e = t.clientX - i;
        let r = t.clientY - l;
        if (Math.hypot(e, r) < 8) {
          return;
        }
        a = Math.abs(e) > Math.abs(r) ? "x" : "y";
      }
      r.add(t.clientY, e.timeStamp);
      s = t.clientY;
    }
  };
  let m = i => {
    if (i.touches.length > 0) {
      return;
    }
    let h = c;
    c = false;
    if (h && a === null) {
      d = performance.now() + 500;
    }
    if (!n || (n = false, a !== "y" || i.type === "touchcancel")) {
      return;
    }
    let f = -r.release(i.timeStamp);
    if (!(Math.abs(f) < 8)) {
      if (!t.hasAttribute(tt) && e()) {
        t.setAttribute(te, "");
        if (p) {
          cancelAnimationFrame(p);
        }
        p = requestAnimationFrame(() => {
          p = 0;
          t.removeAttribute(te);
        });
        ((e, r, n) => {
          tn();
          let a = Math.log(0.998);
          let i = Math.log(8 / Math.abs(e)) / a;
          if (!(i > 0)) {
            return;
          }
          let l = Math.sign(e);
          (0, e7.T)("touch.momentum", `glide v=${Math.round(e)} from=${Math.round(r)} ${Math.round(i)}ms`);
          let o = 0;
          let s = r;
          let c = [];
          let d = p => {
            if ((o += 1) > 6) {
              let e = (0, e9.j)();
              let t = o <= 12 ? [r, ...c] : c;
              let n = Math.min(...t) - 2;
              let a = Math.max(...t) + 2;
              if (e < n || e > a) {
                tr = 0;
                (0, e7.T)("touch.momentum", `yield sy=${Math.round(e)} wrote=${Math.round(n)}..${Math.round(a)}`);
                return;
              }
            }
            if (t.hasAttribute(tt)) {
              tr = 0;
              (0, e7.T)("touch.momentum", "yield shelf");
              return;
            }
            let h = Math.max(0, Math.min(p - n, i));
            let f = r + e / 1000 * (0.998 ** h - 1) / a;
            let m = Math.max(0, (0, e9.a)() - window.innerHeight);
            let g = Math.min(m, Math.max(0, l > 0 ? Math.max(f, s) : Math.min(f, s)));
            window.scrollTo(0, g);
            s = g;
            u = g;
            c.push(g);
            if (c.length > 6) {
              c.shift();
            }
            let x = g <= 0 || g >= m;
            tr = h < i && !x ? requestAnimationFrame(d) : 0;
          };
          tr = requestAnimationFrame(d);
        })(f, o + (l - s), performance.now());
      }
    }
  };
  let g = e => {
    if (!(performance.now() > d)) {
      d = -Infinity;
      e.preventDefault();
      e.stopPropagation();
    }
  };
  let x = () => tn();
  window.addEventListener("touchstart", h, {
    capture: true,
    passive: true
  });
  window.addEventListener("touchmove", f, {
    capture: true,
    passive: true
  });
  window.addEventListener("touchend", m, {
    capture: true,
    passive: true
  });
  window.addEventListener("touchcancel", m, {
    capture: true,
    passive: true
  });
  window.addEventListener("click", g, {
    capture: true
  });
  window.addEventListener("wheel", x, {
    capture: true,
    passive: true
  });
  return () => {
    tn();
    if (p) {
      cancelAnimationFrame(p);
    }
    t.removeAttribute(te);
    window.removeEventListener("touchstart", h, {
      capture: true
    });
    window.removeEventListener("touchmove", f, {
      capture: true
    });
    window.removeEventListener("touchend", m, {
      capture: true
    });
    window.removeEventListener("touchcancel", m, {
      capture: true
    });
    window.removeEventListener("click", g, {
      capture: true
    });
    window.removeEventListener("wheel", x, {
      capture: true
    });
  };
};
const _x8 = tn;
const _x9 = function () {
  return tr !== 0;
};
var ta = m45312;
var ti = m67168;
function tl(e = 50) {
  let t = -Infinity;
  let r = -Infinity;
  let n = 0;
  let a = 0;
  let i = 0;
  let l = 0;
  let o = 0;
  let s = Infinity;
  let u = Infinity;
  let c = 0;
  let d = 0;
  let p = false;
  let h = () => {
    s = Infinity;
    u = Infinity;
    c = 0;
    d = 0;
    p = false;
  };
  let f = e => {
    if (n) {
      a += 1;
    }
    n = e;
    if (performance.now() < l) {
      i = requestAnimationFrame(f);
    } else {
      i = 0;
      n = 0;
    }
  };
  return {
    next(m) {
      let g = m.timeStamp || performance.now();
      let x = g - t;
      let v = Math.abs(m.deltaX);
      let y = v >= 0.5 && v > Math.abs(m.deltaY);
      let b = 16 / Math.min(50, Math.max(8, g - r)) * v;
      if (y) {
        r = g;
      }
      let w = x > 1000;
      if (w || o !== 0) {
        if (!w && y) {
          if ((m.deltaX > 0 ? 1 : -1) !== o) {
            w = true;
          } else if (p) {
            if (v >= s * 1.5 + 3 && b >= u * 1.5 + 3) {
              if ((c += 1) >= 3) {
                w = true;
              }
            } else {
              c = 0;
              s = Math.min(s, v);
              u = Math.min(u, b);
            }
          } else {
            d = Math.max(d, v);
            if (v < d * 0.6) {
              p = true;
              s = v;
              u = b;
            }
          }
        }
      } else {
        w = x > e && a >= 3;
      }
      if (w) {
        o = 0;
        h();
      }
      t = g;
      a = 0;
      l = performance.now() + 1000;
      if (!i) {
        n = 0;
        i = requestAnimationFrame(f);
      }
      return w;
    },
    spend(e) {
      o = e;
      h();
    },
    spent: () => o !== 0,
    idle: () => performance.now() - t > e && a >= 3,
    dispose() {
      if (i) {
        cancelAnimationFrame(i);
      }
      i = 0;
    }
  };
}
const _x0 = 50;
const _x1 = tl;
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
const _x10 = tp;
const _x11 = function (e) {
  let t = tg(e);
  return !!t && tx(t) !== null;
};
const _x12 = td;
const _x13 = tm;
const _x14 = function (e) {
  return tm() === e && tc.has(e);
};
const _x15 = function () {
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
const _x16 = function (e, t) {
  tc.set(e, t);
  return () => {
    if (tc.get(e) === t) {
      tc.delete(e);
    }
  };
};
const _x17 = th;
let tv = {
  prevY: 0 / 0,
  prevDy: 0,
  lastNotchT: -Infinity,
  intervalS: 0.1,
  rampS: 0.1,
  active: false,
  frameT: 0 / 0
};
let ty = -Infinity;
let tb = false;
function tw(e, t) {
  e.out = t;
  e.target = t;
  e.rate = 0;
  e.init = true;
}
const _x18 = () => ({
  out: 0,
  target: 0,
  rate: 0,
  init: false
});
const _x19 = tw;
const _x20 = function (e) {
  if (!tb) {
    tb = true;
    window.addEventListener("wheel", () => {
      ty = performance.now();
    }, {
      passive: true,
      capture: true
    });
  }
  if (tv.frameT === e) {
    return tv;
  }
  tv.frameT = e;
  let t = (0, e9.j)();
  if (Number.isNaN(tv.prevY)) {
    tv.prevY = t;
    return tv;
  }
  let r = t - tv.prevY;
  tv.prevY = t;
  let n = Math.abs(r) >= 24 && tv.prevDy === 0 && performance.now() - ty <= 120;
  tv.prevDy = r;
  if (n) {
    let t = e - tv.lastNotchT;
    if (t <= 0.3) {
      tv.intervalS = tv.active ? tv.intervalS + (t - tv.intervalS) * 0.5 : t;
    } else {
      tv.intervalS = 0.1;
    }
    tv.rampS = Math.max(0.06, Math.min(0.16, tv.intervalS * 1.15));
    tv.lastNotchT = e;
    tv.active = true;
  } else if (tv.active && e - tv.lastNotchT > Math.max(0.35, tv.rampS)) {
    tv.active = false;
  }
  return tv;
};
const _x21 = function (e, t, r, n) {
  if (!e.init || !n.active && e.out === e.target) {
    tw(e, t);
    return t;
  }
  if (t !== e.target) {
    e.target = t;
    e.rate = Math.abs(t - e.out) / n.rampS;
  }
  let a = t - e.out;
  let i = e.rate * r;
  e.out = Math.abs(a) <= i ? t : e.out + Math.sign(a) * i;
  return e.out;
};
const _x22 = function (e) {
  let t = [];
  for (let r = 0; r < e.length; r += 2) {
    t.push({
      front: e[r],
      back: e[r + 1] ?? e[r]
    });
  }
  return t;
};
const _x23 = function (e) {
  return Math.ceil(e.length / 2);
};
var tM = a;
var tS = __ns(m50883$);
var tR = m60522;
var tR = tR;
var tk = tS;
var tE = a;
let tC = () => ({
  w: T.c * tE.lookInsidePhysicsPortalPageScaleXLiveRef.current + tE.LOOK_INSIDE_PAGE_WIDTH_EXTEND,
  h: T.V * tE.lookInsidePhysicsPortalPageScaleYLiveRef.current
});
let tP = new u.cE();
let tL = new u.cE();
let tI = new u.cE();
let t_ = new u.cE();
let tF = new u.cE();
function tj(e, t, r, n) {
  tP.copy(tL).addScaledVector(t_, r).addScaledVector(tI, n).project(e);
  if (!Number.isFinite(tP.x) || !Number.isFinite(tP.y) || Math.abs(tP.x) > 100 || Math.abs(tP.y) > 100) {
    return null;
  } else {
    return {
      x: (tP.x * 0.5 + 0.5) * t.width + t.left,
      y: (0.5 - tP.y * 0.5) * t.height + t.top
    };
  }
}
let tT = ({
  targetRef: e,
  spineXRef: t = tk.c,
  frameRef: n = tE.lookInsideReadFrameLiveRef,
  pageSize: a = tC
}) => {
  let i = (0, m.f)(e => e.camera);
  let l = (0, m.f)(e => e.gl);
  (0, r.useEffect)(() => {
    let r = () => {
      t.current = null;
      n.current = null;
    };
    let o = (0, tR.k)(() => {
      let o = e.current;
      let s = l.domElement.getBoundingClientRect();
      if (!o || s.width < 1 || s.height < 1) {
        r();
        return;
      }
      let u = o.matrixWorld;
      tL.setFromMatrixPosition(u);
      tI.setFromMatrixColumn(u, 1);
      let c = tI.length();
      i.getWorldDirection(tF);
      t_.crossVectors(tI, tF);
      if (c < 0.000001 || t_.lengthSq() < 1e-10) {
        r();
        return;
      }
      tI.divideScalar(c);
      t_.normalize();
      let d = tj(i, s, 0, 0);
      t.current = d ? d.x : null;
      let p = a();
      let h = p.w * c;
      let f = p.h * c;
      let m = tj(i, s, h, 0);
      let g = tj(i, s, -h, 0);
      let x = tj(i, s, 0, f / 2);
      let v = tj(i, s, 0, -f / 2);
      if (!d || !m || !g || !x || !v) {
        n.current = null;
        return;
      }
      let y = Math.min(m.x, g.x);
      let b = Math.max(m.x, g.x);
      let w = Math.min(x.y, v.y);
      let M = Math.max(x.y, v.y);
      for (let e = 0; e < 4; e += 1) {
        let t = tj(i, s, e & 1 ? h : -h, e & 2 ? f / 2 : -f / 2);
        if (t) {
          y = Math.min(y, t.x);
          b = Math.max(b, t.x);
          w = Math.min(w, t.y);
          M = Math.max(M, t.y);
        }
      }
      n.current = {
        spineX: d.x,
        pageW: Math.abs(m.x - g.x) / 2,
        top: Math.min(x.y, v.y),
        bottom: Math.max(x.y, v.y),
        box: {
          left: y,
          top: w,
          right: b,
          bottom: M
        }
      };
    });
    return () => {
      o();
      r();
    };
  }, [i, l, e, t, n, a]);
  return null;
};
const _x24 = tT;
var tA = __ns(m72889$);
var tO = m63142;
var tD = __ns(m97967$);
let tB = [0.2, 0.24];
let tz = [0.34, 0.4];
function tN(e) {
  let t = 2166136261;
  for (let r = 0; r < e.length; r += 1) {
    t = Math.imul(t ^ e.charCodeAt(r), 16777619);
  }
  return (t >>> 0) % 100000 + 1;
}
let tH = ["#f4f1ea", "#f1ede4", "#f6f4ef", "#ece7dc", "#f1ede4"];
function tX(e) {
  return tH[tN(e) % tH.length];
}
function tW(e, t) {
  let r = tY(t * 104729 + 3);
  let n = (e, t) => e + (t - e) * r();
  let a = [];
  let i = [];
  let l = [];
  let o = -e / 2 + 0.05;
  let s = e / 2 - n(0.05, 0.3);
  while (s - o > tB[0] * 0.5) {
    let e = Math.min(n(...tB), s - o);
    let t = n(-0.005, 0.005);
    let r = n(-0.015, 0.015);
    let c = new u.o1(0.024, 0.024, e, 6);
    c.rotateZ(r);
    c.translate(t, s - e / 2, 0.009600000000000001);
    a.push(c);
    l.push([s, s - e]);
    for (let n of [s, s - e]) {
      let e = new u.kG(0.04, 0.04, 0.02);
      e.translate(t, n, -0.006);
      i.push(e);
    }
    s -= e + n(...tz);
  }
  return {
    thread: a,
    holes: i,
    stitches: l
  };
}
function tU(e, t) {
  let r = [];
  for (let e = 0; e + 1 < t.length; e += 1) {
    r.push([t[e][1], t[e + 1][0]]);
  }
  let n = new Set([-e / 2, e / 2]);
  for (let [e, r] of t) {
    n.add(e);
    n.add(r);
  }
  for (let [e, t] of r) {
    for (let r = 1; r < 4; r += 1) {
      n.add(e + (t - e) * r / 4);
    }
  }
  return {
    at: e => {
      for (let [t, n] of r) {
        if (e <= t && e >= n) {
          let r = t - n;
          if (r <= 0.000001) {
            break;
          }
          let a = (t - e) / r;
          let i = Math.sin(Math.PI * a);
          return {
            h: i * i,
            slope: -Math.PI * Math.sin(Math.PI * 2 * a) / r
          };
        }
      }
      return {
        h: 0,
        slope: 0
      };
    },
    rows: [...n].sort((e, t) => e - t)
  };
}
function tY(e) {
  let t = e >>> 0;
  return () => {
    let e = t = t + 1831565813 >>> 0;
    e = Math.imul(e ^ e >>> 15, e | 1);
    return (((e ^= e + Math.imul(e ^ e >>> 7, e | 61)) ^ e >>> 14) >>> 0) / 4294967296;
  };
}
let tV = e => {
  let t = Math.max(0, Math.min(1, e));
  return t * t * (3 - t * 2);
};
const _x25 = 0.05;
const _x26 = function (e = 1) {
  let t = tY(e * 7919 + 17);
  let r = (e, r) => e + (r - e) * t();
  let n = tD.Z;
  let a = tD.u;
  let i = -a / 2;
  let l = 3 + Math.floor(t() * 2);
  let o = r(0.85, 1.15) * 0.035;
  let s = r(0.97, 1.03) * 3.6;
  let c = r(0.4, 1.6) * 0.4;
  let d = r(0.3, 0.8);
  let p = r(0, Math.PI * 2);
  let h = Array.from({
    length: l
  }, (e, t) => (t + 0.5) * 0.014);
  let f = l * 0.014 + 0.015;
  let m = a / 2 - 0.006 - f - 0.015;
  let g = m - s;
  let x = [];
  for (let e = 0; e <= 6; e += 1) {
    let t = i + Math.min(3.5, g - i) * e / 6;
    x.push({
      x: 0,
      z: t,
      open: false
    });
  }
  for (let e = 1; e <= 20; e += 1) {
    let t = e / 20;
    let r = (t * 4 * (1 - t)) ** 1.4;
    x.push({
      x: tV(t) * 0.006 + o * r,
      z: g + s * t,
      open: true
    });
  }
  let v = [];
  for (let e of x) {
    v.push({
      x: e.x,
      z: e.z,
      side: 1,
      open: e.open
    });
  }
  for (let e = 1; e < 12; e += 1) {
    let t = e / 12 * Math.PI;
    v.push({
      x: Math.cos(t) * 0.006,
      z: m + Math.sin(t) * 0.006,
      side: 0,
      open: true
    });
  }
  for (let e = x.length - 1; e >= 0; e -= 1) {
    v.push({
      x: -x[e].x,
      z: x[e].z,
      side: -1,
      open: x[e].open
    });
  }
  let y = v.map((e, t) => {
    let r = v[Math.max(0, t - 1)];
    let n = v[Math.min(v.length - 1, t + 1)];
    let a = n.x - r.x;
    let i = n.z - r.z;
    let l = Math.hypot(a, i) || 1;
    return {
      ...e,
      nx: i / l,
      nz: -a / l
    };
  });
  let b = [];
  let w = [];
  let M = [];
  let S = Array.from({
    length: 8
  }, () => []);
  let R = (e, t, r, n, a = 0, i = 0) => {
    b.push(e, t, r);
    w.push(n.x, n.y, n.z);
    M.push(a, i);
    return b.length / 3 - 1;
  };
  let k = new u.cE();
  let E = new u.cE();
  let C = e => new u.cE(b[e * 3], b[e * 3 + 1], b[e * 3 + 2]);
  let P = (e, t, r, n, a) => {
    let i = C(t);
    k.subVectors(C(r), i);
    E.subVectors(C(n), i);
    let l = k.cross(E);
    if (l.x * a.x + l.y * a.y + l.z * a.z >= 0) {
      S[e].push(t, r, n);
    } else {
      S[e].push(t, n, r);
    }
  };
  let L = (e, t) => {
    let r = e.attributes.position;
    let n = e.attributes.normal;
    let a = b.length / 3;
    for (let e = 0; e < r.count; e += 1) {
      R(r.getX(e), r.getY(e), r.getZ(e), {
        x: n.getX(e),
        y: n.getY(e),
        z: n.getZ(e)
      });
    }
    let i = e.index;
    for (let e = 0; e < i.count; e += 1) {
      S[t].push(a + i.getX(e));
    }
    e.dispose();
  };
  let I = Array.from({
    length: 9
  }, (e, t) => -n / 2 + n * t / 8);
  let _ = tW(n, e);
  let F = tU(n, _.stitches);
  let j = e => y[e].side === 0 ? 1 : tV((y[e].z - (m - 0.45)) / 0.45);
  let T = (e, t, r, l, o) => {
    let s = y.length - 1;
    let h = (e, t, a) => {
      var l;
      let o;
      let u = y[e];
      return {
        x: (u.x + u.nx * t) * (l = u.z, 1 + c * (o = tV((i + 3.5 - l) / 3.5)) * o * (1 + d * Math.sin(a / n * Math.PI * 2 + p))),
        z: u.z + u.nz * t - (e === 0 || e === s ? r : 0)
      };
    };
    let f = t / 2;
    let m = (e, t) => e === "fold" ? tD.h : e === "front" ? Math.min(1, Math.max(0, 1 - (t / a + 0.5))) : Math.min(1, Math.max(0, t / a + 0.5));
    for (let t of [1, -1]) {
      let r = e + f * t;
      for (let e = 0; e < s; e += 1) {
        let a = y[e];
        let i = y[e + 1];
        let s = a.side === 1 && i.side === 1 ? "front" : a.side === -1 && i.side === -1 ? "back" : "fold";
        let c = l && t === 1 ? j(e) : 0;
        let d = l && t === 1 ? j(e + 1) : 0;
        let p = c > 0 || d > 0;
        let f = 2;
        if (l && t === 1) {
          f = (s === "back") * 1;
        } else if (o && t === -1 && a.open && i.open) {
          f = 5;
        }
        let g = {
          x: (a.nx + i.nx) * t,
          y: 0,
          z: (a.nz + i.nz) * t
        };
        let x = null;
        for (let o of p ? F.rows : I) {
          let v = o / n + 0.5;
          let y = h(e, r, o);
          let b = h(e + 1, r, o);
          let w = l && t === 1;
          let M = p ? F.at(o) : {
            h: 0,
            slope: 0
          };
          let S = M.h * 0.05 * c;
          let k = M.h * 0.05 * d;
          let E = new u.cE(a.nx * t, -(M.slope * 0.05) * c, a.nz * t).normalize();
          let C = new u.cE(i.nx * t, -(M.slope * 0.05) * d, i.nz * t).normalize();
          let L = R(y.x + a.nx * S, o, y.z + a.nz * S, E, w ? m(s, a.z) : 0, v);
          let I = R(b.x + i.nx * k, o, b.z + i.nz * k, C, w ? m(s, i.z) : 0, v);
          if (x) {
            P(f, x[0], x[1], I, g);
            P(f, x[0], I, L, g);
          }
          x = [L, I];
        }
      }
    }
    let g = l ? 6 : 3;
    for (let t of [n / 2, -n / 2]) {
      let r = {
        x: 0,
        y: Math.sign(t),
        z: 0
      };
      let n = t > 0 ? 0.995 : 0.005;
      let a = y.map((r, n) => h(n, e + f, t)).map(e => R(e.x, t, e.z, r, tD.h, n));
      let i = y.map((r, n) => h(n, e - f, t)).map(e => R(e.x, t, e.z, r, tD.h, n));
      for (let e = 0; e < s; e += 1) {
        P(g, a[e], i[e], a[e + 1], r);
        P(g, i[e], i[e + 1], a[e + 1], r);
      }
    }
    for (let t of [0, s]) {
      let r = {
        x: 0,
        y: 0,
        z: -1
      };
      let a = null;
      for (let i of I) {
        let l = i / n + 0.5;
        let o = h(t, e + f, i);
        let s = h(t, e - f, i);
        let u = R(o.x, i, o.z, r, tD.h, l);
        let c = R(s.x, i, s.z, r, tD.h, l);
        if (a) {
          P(g, a[0], a[1], c, r);
          P(g, a[0], c, u, r);
        }
        a = [u, c];
      }
    }
  };
  h.forEach((e, t) => T(e, 0.011200000000000002, (l - t) * 0.025 * r(0.6, 1.4), false, t === 0));
  T(f, 0.03, 0, true, false);
  for (let e of _.thread) {
    L(e.translate(0, 0, a / 2), 4);
  }
  for (let e of _.holes) {
    L(e.translate(0, 0, a / 2), 7);
  }
  let A = new u.ld();
  A.setAttribute("position", new u.ki(b, 3));
  A.setAttribute("normal", new u.ki(w, 3));
  A.setAttribute("uv", new u.ki(M, 2));
  let O = [];
  S.forEach((e, t) => {
    A.addGroup(O.length, e.length, t);
    O.push(...e);
  });
  A.setIndex(O);
  A.computeBoundingBox();
  A.computeBoundingSphere();
  return A;
};
const _x27 = tW;
const _x28 = tU;
const _x29 = tN;
const _x30 = tX;
let t$ = ({
  frontTexture: e,
  bookId: n,
  height: a,
  statesRef: i
}) => {
  let l = (0, tA.f)(e);
  let o = (0, r.useRef)(null);
  let c = (0, r.useRef)(null);
  let d = (0, r.useMemo)(() => function (e, t) {
    let r = [];
    let n = [];
    let a = [];
    let i = [];
    let l = tU(e, t);
    let o = l.rows;
    let s = 0.05 / 0.09;
    for (let t = 0; t <= 16; t += 1) {
      let u = t / 16;
      let c = Math.PI / 2 + u * Math.PI;
      let d = Math.sin(Math.PI * u) ** 2;
      for (let u = 0; u < o.length; u += 1) {
        let p = o[u];
        let h = l.at(p);
        let f = 1 + h.h * s * d;
        r.push(Math.cos(c) * f, p, Math.sin(c) * f);
        let m = -(h.slope * 0.05) * d;
        let g = Math.hypot(1, m);
        n.push(Math.cos(c) / g, m / g, Math.sin(c) / g);
        a.push(tD.h, p / e + 0.5);
        if (t > 0 && u > 0) {
          let e = t * o.length + u;
          let r = e - o.length;
          i.push(r - 1, e - 1, r, r, e - 1, e);
        }
      }
    }
    let c = new u.ld();
    c.setAttribute("position", new u.ki(r, 3));
    c.setAttribute("normal", new u.ki(n, 3));
    c.setAttribute("uv", new u.ki(a, 2));
    c.setIndex(i);
    return c;
  }(a, tW(a, tN(n)).stitches), [a, n]);
  let p = (0, r.useMemo)(() => {
    let e = l.clone();
    e.colorSpace = u.nj;
    e.needsUpdate = true;
    return new u.aV({
      map: e,
      roughness: 0.8,
      side: u.Vs
    });
  }, [l]);
  let h = (0, r.useMemo)(() => {
    let {
      thread: e,
      holes: t
    } = tW(a, tN(n));
    let r = e => {
      let t = (0, tO.M)(e.map(e => e.index ? e.toNonIndexed() : e), false);
      e.forEach(e => e.dispose());
      return t.rotateY(-Math.PI / 2);
    };
    return {
      thread: r(e),
      holes: r(t),
      threadMaterial: new u.aV({
        color: tX(n),
        roughness: 0.85
      }),
      holeMaterial: new u.aV({
        color: "#1f1c19",
        roughness: 1
      })
    };
  }, [a, n]);
  (0, r.useEffect)(() => () => {
    d.dispose();
  }, [d]);
  (0, r.useEffect)(() => () => {
    p.map?.dispose();
    p.dispose();
  }, [p]);
  (0, r.useEffect)(() => () => {
    h.thread.dispose();
    h.holes.dispose();
    h.threadMaterial.dispose();
    h.holeMaterial.dispose();
  }, [h]);
  (0, s.f)(() => {
    let e;
    let t = o.current;
    let r = c.current;
    if (!t || !r) {
      return;
    }
    let n = i.current;
    let a = Infinity;
    let l = -Infinity;
    for (let t of n) {
      if (t.zOffset < a) {
        a = t.zOffset;
      }
      if (t.zOffset > l) {
        l = t.zOffset;
      }
      if (!e || t.leaf < e.leaf) {
        e = t;
      }
    }
    let s = !!e && Math.abs(e.spineAngle) < 0.3;
    t.visible = s;
    r.visible = s;
    if (!s) {
      return;
    }
    let u = (l - a) / 2 + 0.012;
    let d = Math.max(0.09, u);
    let p = (l + a) / 2;
    t.scale.set(d, 1, u);
    t.position.set(0, 0, p);
    r.position.set(-d, 0, p);
  });
  return (0, t.jsxs)(t.Fragment, {
    children: [(0, t.jsx)("mesh", {
      ref: o,
      geometry: d,
      material: p,
      castShadow: true,
      receiveShadow: true,
      visible: false
    }), (0, t.jsxs)("group", {
      ref: c,
      visible: false,
      children: [(0, t.jsx)("mesh", {
        geometry: h.thread,
        material: h.threadMaterial
      }), (0, t.jsx)("mesh", {
        geometry: h.holes,
        material: h.holeMaterial
      })]
    })]
  });
};
let tG = new u.as();
let tK = new u.as();
let tZ = new u.as();
let tq = new u.FS();
let tQ = new u.as();
let tJ = new u.as();
let t0 = new u.cE();
let t1 = new u.cE(0, 1, 0);
let t2 = 2 / 3 * (T.V / T.c);
let t5 = T.c * t2;
let t4 = t5 / 2;
let t3 = new u.cE(-t5, -T.V / 2, -2);
let t8 = new u.cE(t5, T.V / 2, 2);
let t6 = tM.LOOK_INSIDE_STACK_X_OFFSET * t2;
let t7 = -(Math.PI * 45) / 180;
let t9 = -(Math.PI * 0.8);
let re = Math.PI * 3 / 180;
let rt = -Math.PI / 2;
let rr = t5 * 2;
let rn = T.V;
let ra = () => ({
  w: t5,
  h: T.V
});
let ri = new u.cE();
let rl = new u.cE();
const _x31 = ({
  hovered: e,
  zoomed: n,
  pageTexturePairs: a,
  allPageStatesRef: i,
  currentPage: l,
  setCurrentPage: o,
  onTurnComplete: u,
  stiffness: c = tM.ZINE_PHYSICS_DEFAULTS.stiffness,
  gravity: d = tM.ZINE_PHYSICS_DEFAULTS.gravity,
  damping: p = tM.ZINE_PHYSICS_DEFAULTS.damping,
  bendFalloff: h = tM.ZINE_PHYSICS_DEFAULTS.bendFalloff,
  curlStrength: f = tM.ZINE_PHYSICS_DEFAULTS.curlStrength,
  curlFalloff: m = tM.ZINE_PHYSICS_DEFAULTS.curlFalloff,
  tipFoldStrength: g = tM.ZINE_PHYSICS_DEFAULTS.tipFoldStrength,
  tipFoldFalloff: x = tM.ZINE_PHYSICS_DEFAULTS.tipFoldFalloff,
  groundOpenDeg: v = tM.ZINE_PHYSICS_DEFAULTS.groundOpenDeg,
  wireframe: y = false,
  markerBookId: b,
  onMarkerHost: w
}) => {
  let M = (0, r.useRef)(null);
  (0, r.useEffect)(() => {
    w?.(M.current);
    return () => w?.(null);
  }, [w]);
  let S = (0, r.useRef)(0);
  let R = (0, r.useRef)(tM.LOOK_INSIDE_BACK_PITCH_RAD);
  let k = (0, r.useRef)(0);
  let E = (0, r.useRef)(0);
  let C = (0, r.useRef)(true);
  let P = (0, r.useRef)(l);
  let L = (0, r.useRef)(l);
  L.current = l;
  let I = (0, r.useRef)(false);
  let _ = (0, r.useRef)(0);
  let F = (0, r.useRef)(0);
  let j = (0, r.useRef)(null);
  let A = (0, r.useRef)(undefined);
  let O = (0, r.useRef)(null);
  (0, r.useEffect)(() => () => {
    tS.n.current = null;
    tM.zineReadAnchorLiveRef.current = null;
    tM.zineReadAppliedLiveRef.current = {
      zoom: 1,
      panX: 0,
      panY: 0,
      openP: 0
    };
  }, []);
  (0, s.f)((t, r) => {
    let l = M.current;
    if (!l) {
      return;
    }
    let s = Math.min(3, r * 60);
    let u = e || n;
    let c = performance.now();
    if (u) {
      if (j.current === null) {
        j.current = c;
        C.current = true;
      }
    } else {
      j.current = null;
    }
    if (L.current !== P.current) {
      P.current = L.current;
      C.current = true;
    }
    let d = u && j.current !== null && c - j.current >= 0;
    let p = d && c - (j.current ?? c) >= 2000;
    let h = +!!d;
    S.current += (h - S.current) * Math.min(1, s * 0.12);
    if (Math.abs(h - S.current) < 0.001) {
      S.current = h;
    }
    let f = S.current;
    l.visible = f > 0.02;
    let m = tM.zineFrontPortalOffsetLiveRef.current;
    let g = Math.max(0.0001, tM.zineFrontPortalScaleLiveRef.current);
    let x = t.camera;
    let v = g;
    if (tM.homeStackIsMobileLiveRef.current && x.isPerspectiveCamera) {
      let e = x.position.z - m.z;
      if (e > 1) {
        let t = e * 2 * Math.tan(x.fov * Math.PI / 180 / 2);
        v = Math.min(g, t * x.aspect * 1.25 / rr, t / rn);
      }
    }
    let y = t4 * v;
    let b = e => {
      let t = Math.min(1, Math.max(0, e));
      return t * t * (3 - t * 2);
    };
    let w = i.current;
    let T = a.length;
    let O = 0;
    let D = tM.homeStackIsMobileLiveRef.current;
    tM.zineReadPagesLiveRef.current = {
      left: L.current > 0,
      right: L.current < T
    };
    if (D) {
      O = 0;
    } else if (L.current <= 0) {
      O = -y * (1 - b((w[0]?.spineAngle ?? 0) / Math.PI));
    } else if (L.current >= T) {
      let e = w.length > 0 ? w[w.length - 1] : undefined;
      O = y * b((e?.spineAngle ?? Math.PI) / Math.PI);
    }
    _.current += (O - _.current) * Math.min(1, s * 0.12);
    let B = tM.zineBookPoseLiveRef.current;
    let z = B.valid && !D;
    let N = L.current <= 0 ? b((w[0]?.spineAngle ?? 0) / Math.PI) : 1;
    F.current += (N - F.current) * Math.min(1, s * 0.12);
    let H = z ? F.current : 1;
    let X = 1 - (1 - f) * (1 - f);
    if (z) {
      tG.set(B.coverQuat.x, B.coverQuat.y, B.coverQuat.z, B.coverQuat.w).slerp(tJ, H);
    } else {
      tG.identity();
    }
    t0.set(_.current, 0, 0).applyQuaternion(tG);
    let W = z ? B.openYLift * H : 1;
    let U = z ? B.openForwardZ * H : 0;
    l.position.set(m.x + t0.x + (1 - X) * 45 + tM.sceneShiftXWorldLiveRef.current, m.y + t0.y + W, m.z + t0.z + U);
    let Y = t.gl.domElement.getBoundingClientRect();
    rl.copy(l.position).project(t.camera);
    tM.zineReadAnchorLiveRef.current = l.visible ? {
      x: (rl.x * 0.5 + 0.5) * Y.width + Y.left,
      y: (0.5 - rl.y * 0.5) * Y.height + Y.top
    } : null;
    let V = tM.zineReadAppliedLiveRef.current;
    let $ = 1 + (tM.zineReadZoomLiveRef.current - 1) * f;
    let G = tM.zineReadPanPxLiveRef.current;
    V.openP = f;
    V.zoom = $;
    V.panX = G.x * f;
    V.panY = G.y * f;
    if (G.x !== 0 || G.y !== 0) {
      let e = t.viewport.getCurrentViewport(t.camera, ri.set(0, 0, l.position.z)).height / Math.max(1, t.size.height);
      l.position.x += G.x * e * f;
      l.position.y -= G.y * e * f;
    }
    let K = -(tM.LOOK_INSIDE_BACK_PITCH_RAD * 180) / Math.PI;
    let Z = tM.homeStackPointerLiveRef.current.y;
    let q = -((Z >= 0 ? K - Z * tM.LOOK_INSIDE_PITCH_UP_DELTA_DEG : K - Z * tM.LOOK_INSIDE_PITCH_DOWN_DELTA_DEG) * (tM.homeStackIsMobileLiveRef.current ? 0.4 : 1) * Math.PI) / 180;
    R.current += (q - R.current) * (1 - Math.exp(-tM.LOOK_INSIDE_PITCH_MOUSE_EASE * r));
    let Q = rt + (R.current - rt) * X;
    let J = T > 0 ? Math.min(1, Math.max(0, L.current / T)) : 0;
    E.current += (J - E.current) * Math.min(1, s * 0.12);
    let ee = (t7 + (t9 - t7) * E.current) * f;
    let et = tS.n.current;
    let er = 0;
    if (et && et.widthPx > 1) {
      er = Math.max(-1, Math.min(1, ((tM.homeStackPointerLiveRef.current.x + 1) / 2 * Y.width + Y.left - (et.leftPx + et.widthPx / 2)) / (et.widthPx / 2))) * re;
    }
    k.current += (er - k.current) * Math.min(1, s * 0.12);
    l.rotation.set(Q, ee + k.current * f, 0);
    if (z && H < 1) {
      tZ.setFromEuler(tq.copy(l.rotation));
      tK.set(B.coverQuat.x, B.coverQuat.y, B.coverQuat.z, B.coverQuat.w).multiply(tQ.setFromAxisAngle(t1, t7 * f));
      l.quaternion.copy(tZ).slerp(tK, (1 - H) * X);
    }
    let en = x.position.z - m.z;
    let ea = U !== 0 && en > 1 ? Math.max(0.1, (en - U) / en) : 1;
    l.scale.setScalar(v * $ * ea);
    if (A.current === undefined) {
      A.current = (0, tM.claimDeepLinkZineLeaf)();
    }
    if (u && !I.current) {
      if (L.current !== 0) {
        o(0);
      } else {
        I.current = true;
      }
    } else if (p && A.current != null) {
      let e = Math.min(Math.max(0, A.current), T);
      A.current = null;
      if (e !== L.current) {
        o(e);
      }
    } else if (!u && f < 0.02) {
      if (L.current !== 0) {
        o(0);
      }
      I.current = false;
    }
    if (C.current) {
      let e = Infinity;
      let t = -Infinity;
      let r = Infinity;
      let n = -Infinity;
      let a = false;
      for (let i of w) {
        let l = i.chain;
        if (!l) {
          continue;
        }
        if (Math.abs(i.spineAngularVelocity) > 0.02) {
          a = true;
        }
        let o = l.positions;
        for (let a = 0; a < l.nodeCount; a++) {
          let i = o[a * 2];
          let l = o[a * 2 + 1];
          if (i < e) {
            e = i;
          }
          if (i > t) {
            t = i;
          }
          if (l < r) {
            r = l;
          }
          if (l > n) {
            n = l;
          }
        }
      }
      if (e <= t) {
        t3.x = e + t6;
        t8.x = t + t6;
        t3.z = r - 1;
        t8.z = n + 1;
      }
      if (!a && S.current > 0.5) {
        C.current = false;
      }
    }
    tS.n.current = l.visible ? (0, tS.x)(l, t3, t8, t.camera, t.gl.domElement) : null;
  });
  if (a.length) {
    return (0, t.jsxs)("group", {
      ref: M,
      frustumCulled: false,
      children: [(0, t.jsx)(tT, {
        targetRef: O,
        spineXRef: tS.j,
        frameRef: tM.zineReadFrameLiveRef,
        pageSize: ra
      }), (0, t.jsx)(et, {
        spineAnchorRef: O,
        currentPage: l,
        stiffness: c,
        gravity: d,
        damping: p,
        bendFalloff: h,
        curlStrength: f,
        curlFalloff: m,
        groundOpenDeg: v,
        wireframe: y,
        allPageStatesRef: i,
        physicsEnvBlendRef: S,
        onTurnComplete: u,
        pageTexturePairs: a,
        tipFoldStrength: g,
        tipFoldFalloff: x,
        pageScaleX: t2,
        pageCastShadow: true,
        suppressCoverEffects: true,
        revealCollapse: true,
        pageBendScale: 0.5,
        allPagesLive: true,
        rawPageColor: true,
        turnRollDeg: 45,
        disablePageWiden: true,
        markerBookId: b,
        gutterDecor: b ? (0, t.jsx)(t$, {
          frontTexture: a[0].front,
          bookId: b.replace(/:zine$/, ""),
          height: T.V,
          statesRef: i
        }) : null
      })]
    });
  } else {
    return null;
  }
};
var ro = m60814;
var rs = __ns(m63862$);
let ru = ro.U.div.withConfig({
  displayName: "ZinePhysicsHud__PanelBody",
  componentId: "sc-25915e5d-0"
})`
  width: 268px;
  max-height: min(520px, 85vh);
  overflow-y: auto;
  padding: 4px 10px 10px;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.85);
`;
let rc = ro.U.div.withConfig({
  displayName: "ZinePhysicsHud__SectionLabel",
  componentId: "sc-25915e5d-1"
})`
  margin-top: 8px;
  margin-bottom: 2px;
  font-size: 9px;
  color: rgba(255, 255, 255, 0.42);
  letter-spacing: 0.06em;
`;
let rd = ro.U.div.withConfig({
  displayName: "ZinePhysicsHud__Row",
  componentId: "sc-25915e5d-2"
})`
  display: grid;
  grid-template-columns: 62px 1fr 76px;
  gap: 6px;
  align-items: center;
  margin-top: 4px;
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
  color: rgba(255, 255, 255, 0.78);
`;
let rp = ro.U.input.withConfig({
  displayName: "ZinePhysicsHud__Slider",
  componentId: "sc-25915e5d-3"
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
let rh = ro.U.input.withConfig({
  displayName: "ZinePhysicsHud__NumInput",
  componentId: "sc-25915e5d-4"
})`
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
  color: rgba(255, 255, 255, 0.88);
  background: rgba(0, 0, 0, 0.38);
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 3px;
  padding: 3px 5px;
  outline: none;

  &:focus {
    border-color: rgba(120, 180, 255, 0.55);
    background: rgba(0, 0, 0, 0.52);
  }
`;
let rf = (0, ro.U)(rd).withConfig({
  displayName: "ZinePhysicsHud__CheckboxRow",
  componentId: "sc-25915e5d-5"
})``;
let rm = ro.U.input.withConfig({
  displayName: "ZinePhysicsHud__WireCheckbox",
  componentId: "sc-25915e5d-6"
})`
  justify-self: start;
  width: 14px;
  height: 14px;
`;
function rg(e, t) {
  let r = Math.min(12, Math.max(0, t));
  let n = e.toFixed(r);
  if (r > 0) {
    n = n.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
  }
  return n;
}
let rx = ({
  label: e,
  value: n,
  min: a,
  max: i,
  onChange: l,
  title: o
}) => {
  let [s, u] = (0, r.useState)(() => rg(n, 6));
  let c = (0, r.useRef)(false);
  (0, r.useLayoutEffect)(() => {
    if (!c.current) {
      u(rg(n, 6));
    }
  }, [n]);
  let d = (0, r.useCallback)(() => {
    let e = parseFloat(s.trim().replace(/,/g, ""));
    if (!Number.isFinite(e)) {
      u(rg(n, 6));
      return;
    }
    let t = Math.min(i, Math.max(a, e));
    l(t);
    u(rg(t, 6));
  }, [s, a, i, l, n]);
  return (0, t.jsxs)(rd, {
    title: o,
    children: [(0, t.jsx)("span", {
      children: e
    }), (0, t.jsx)(rp, {
      type: "range",
      min: a,
      max: i,
      step: "any",
      value: n,
      onChange: e => l(parseFloat(e.target.value))
    }), (0, t.jsx)(rh, {
      type: "text",
      inputMode: "decimal",
      autoComplete: "off",
      spellCheck: false,
      "aria-label": e,
      value: s,
      onChange: e => u(e.target.value),
      onFocus: () => {
        c.current = true;
      },
      onBlur: () => {
        c.current = false;
        d();
      },
      onKeyDown: e => {
        if (e.key === "Enter") {
          e.target.blur();
        }
      }
    })]
  });
};
const _x32 = ({
  stiffness: e,
  gravity: r,
  damping: n,
  bendFalloff: i,
  curlStrength: l,
  curlFalloff: o,
  tipFoldStrength: s,
  tipFoldFalloff: u,
  groundOpenDeg: c,
  wireframe: d,
  onStiffnessChange: p,
  onGravityChange: h,
  onDampingChange: f,
  onBendFalloffChange: m,
  onCurlStrengthChange: g,
  onCurlFalloffChange: x,
  onTipFoldStrengthChange: v,
  onTipFoldFalloffChange: y,
  onGroundOpenDegChange: b,
  onWireframeChange: w,
  inline: M
}) => (0, t.jsx)(rs.f, {
  title: "Physics pages (zine)",
  placement: "bottom-left",
  panelWidthPx: 268,
  initialHeightEstimatePx: 420,
  dragOptions: {
    initialOffsetTopPx: -a.BOOK_STACK_DEV_HUD_CLEAR_BOTTOM_ZONE_PX
  },
  inline: M,
  children: (0, t.jsxs)(ru, {
    children: [(0, t.jsx)(rc, {
      children: "Bend / gravity"
    }), (0, t.jsx)(rx, {
      label: "Bend",
      value: e,
      min: 0,
      max: 6,
      onChange: p
    }), (0, t.jsx)(rx, {
      label: "Gravity",
      value: r,
      min: 0,
      max: 80,
      onChange: h
    }), (0, t.jsx)(rx, {
      label: "Falloff",
      value: i,
      min: 0.1,
      max: 3,
      onChange: m
    }), (0, t.jsx)(rx, {
      label: "Damping",
      value: n,
      min: 0,
      max: 0.5,
      onChange: f
    }), (0, t.jsx)(rx, {
      label: "Ground",
      value: c,
      min: 0,
      max: 75,
      onChange: b,
      title: "Tilts left/right flat rests symmetrically past 180° (chain xz plane)"
    }), (0, t.jsx)(rc, {
      children: "Curl"
    }), (0, t.jsx)(rx, {
      label: "Strength",
      value: l,
      min: 0,
      max: 3,
      onChange: g
    }), (0, t.jsx)(rx, {
      label: "Falloff",
      value: o,
      min: 0,
      max: 3,
      onChange: x
    }), (0, t.jsx)(rc, {
      children: "Tip fold"
    }), (0, t.jsx)(rx, {
      label: "Strength",
      value: s,
      min: 0,
      max: 2,
      onChange: v
    }), (0, t.jsx)(rx, {
      label: "Falloff",
      value: u,
      min: 0,
      max: 1,
      onChange: y
    }), (0, t.jsx)(rc, {
      children: "Debug"
    }), (0, t.jsxs)(rf, {
      children: [(0, t.jsx)("span", {
        children: "Wireframe"
      }), (0, t.jsx)(rm, {
        type: "checkbox",
        checked: d,
        onChange: e => w(e.target.checked)
      }), (0, t.jsx)("span", {})]
    })]
  })
});
let rv = ro.U.div.withConfig({
  displayName: "LookInsideCreasePinHud__PanelBody",
  componentId: "sc-8abe8d59-0"
})`
  width: 268px;
  max-height: min(520px, 85vh);
  overflow-y: auto;
  padding: 4px 10px 10px;
  font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.85);
`;
let ry = ro.U.div.withConfig({
  displayName: "LookInsideCreasePinHud__SectionLabel",
  componentId: "sc-8abe8d59-1"
})`
  margin-top: 8px;
  margin-bottom: 2px;
  font-size: 9px;
  color: rgba(255, 255, 255, 0.42);
  letter-spacing: 0.06em;
`;
let rb = ro.U.div.withConfig({
  displayName: "LookInsideCreasePinHud__Hint",
  componentId: "sc-8abe8d59-2"
})`
  margin: 4px 0 2px;
  font-size: 9px;
  font-weight: 500;
  line-height: 1.35;
  text-transform: none;
  letter-spacing: 0;
  color: rgba(255, 255, 255, 0.5);
`;
let rw = ro.U.div.withConfig({
  displayName: "LookInsideCreasePinHud__Row",
  componentId: "sc-8abe8d59-3"
})`
  display: grid;
  grid-template-columns: 62px 1fr 76px;
  gap: 6px;
  align-items: center;
  margin-top: 4px;
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
  color: rgba(255, 255, 255, 0.78);
`;
let rM = ro.U.input.withConfig({
  displayName: "LookInsideCreasePinHud__Slider",
  componentId: "sc-8abe8d59-4"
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
let rS = ro.U.input.withConfig({
  displayName: "LookInsideCreasePinHud__NumInput",
  componentId: "sc-8abe8d59-5"
})`
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0;
  text-transform: none;
  color: rgba(255, 255, 255, 0.88);
  background: rgba(0, 0, 0, 0.38);
  border: 1px solid rgba(255, 255, 255, 0.22);
  border-radius: 3px;
  padding: 3px 5px;
  outline: none;

  &:focus {
    border-color: rgba(120, 180, 255, 0.55);
    background: rgba(0, 0, 0, 0.52);
  }
`;
function rR(e, t) {
  let r = Math.min(12, Math.max(0, t));
  let n = e.toFixed(r);
  if (r > 0) {
    n = n.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
  }
  return n;
}
let rk = ({
  label: e,
  value: n,
  min: a,
  max: i,
  onChange: l,
  title: o
}) => {
  let [s, u] = (0, r.useState)(() => rR(n, 6));
  let c = (0, r.useRef)(false);
  (0, r.useLayoutEffect)(() => {
    if (!c.current) {
      u(rR(n, 6));
    }
  }, [n]);
  let d = (0, r.useCallback)(() => {
    let e = parseFloat(s.trim().replace(/,/g, ""));
    if (!Number.isFinite(e)) {
      u(rR(n, 6));
      return;
    }
    let t = Math.min(i, Math.max(a, e));
    l(t);
    u(rR(t, 6));
  }, [s, a, i, l, n]);
  return (0, t.jsxs)(rw, {
    title: o,
    children: [(0, t.jsx)("span", {
      children: e
    }), (0, t.jsx)(rM, {
      type: "range",
      min: a,
      max: i,
      step: "any",
      value: n,
      onChange: e => l(parseFloat(e.target.value))
    }), (0, t.jsx)(rS, {
      type: "text",
      inputMode: "decimal",
      autoComplete: "off",
      spellCheck: false,
      "aria-label": e,
      value: s,
      onChange: e => u(e.target.value),
      onFocus: () => {
        c.current = true;
      },
      onBlur: () => {
        c.current = false;
        d();
      },
      onKeyDown: e => {
        if (e.key === "Enter") {
          e.target.blur();
        }
      }
    })]
  });
};
let rE = ({
  label: e,
  deg: r,
  reverse: n,
  onDeg: a,
  onReverse: i
}) => (0, t.jsxs)(rw, {
  children: [(0, t.jsx)("span", {
    children: e
  }), (0, t.jsx)(rM, {
    type: "range",
    min: 0,
    max: 180,
    step: "any",
    value: r,
    onChange: e => a(parseFloat(e.target.value))
  }), (0, t.jsxs)("label", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 4,
      fontSize: 10,
      whiteSpace: "nowrap"
    },
    children: [(0, t.jsx)("input", {
      type: "checkbox",
      checked: n,
      onChange: e => i(e.target.checked)
    }), Math.round(r), "°", n ? " ⟲" : ""]
  })]
});
const _x33 = ({
  inline: e
}) => {
  let [n, i] = (0, r.useState)(() => ({
    ...a.lookInsideCreasePinLiveRef.current
  }));
  (0, r.useLayoutEffect)(() => {
    i({
      ...a.lookInsideCreasePinLiveRef.current
    });
  }, []);
  let l = (0, r.useCallback)((e, t) => {
    a.lookInsideCreasePinLiveRef.current = {
      ...a.lookInsideCreasePinLiveRef.current,
      [e]: t
    };
    i(r => ({
      ...r,
      [e]: t
    }));
  }, []);
  let [o, s] = (0, r.useState)(() => ({
    ...a.lookInsideStackTuneLiveRef.current
  }));
  (0, r.useLayoutEffect)(() => {
    s({
      ...a.lookInsideStackTuneLiveRef.current
    });
  }, []);
  let u = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      thicknessPct: e
    });
    s(t => ({
      ...t,
      thicknessPct: e
    }));
  }, []);
  let c = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      leftZShiftStacks: e
    });
    s(t => ({
      ...t,
      leftZShiftStacks: e
    }));
  }, []);
  let d = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      bookStackThicknessPct: e
    });
    s(t => ({
      ...t,
      bookStackThicknessPct: e
    }));
  }, []);
  let p = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      curlFrontPower: e,
      pageCurlFrontPower: e,
      stackCurlFrontPower: e
    });
    s(t => ({
      ...t,
      curlFrontPower: e,
      pageCurlFrontPower: e,
      stackCurlFrontPower: e
    }));
  }, []);
  let h = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      curlEndReverse: e
    });
    s(t => ({
      ...t,
      curlEndReverse: e
    }));
  }, []);
  let f = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      curlReversePower: e
    });
    s(t => ({
      ...t,
      curlReversePower: e
    }));
  }, []);
  let m = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      curlFlop: e
    });
    s(t => ({
      ...t,
      curlFlop: e
    }));
  }, []);
  let g = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      tipFlopRad: e
    });
    s(t => ({
      ...t,
      tipFlopRad: e
    }));
  }, []);
  let x = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      tipFlopFromU: e
    });
    s(t => ({
      ...t,
      tipFlopFromU: e
    }));
  }, []);
  let v = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      tipFlopFalloff: e
    });
    s(t => ({
      ...t,
      tipFlopFalloff: e
    }));
  }, []);
  let y = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      tipFlopBand: e
    });
    s(t => ({
      ...t,
      tipFlopBand: e
    }));
  }, []);
  let b = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      pageCurlFrontPower: e
    });
    s(t => ({
      ...t,
      pageCurlFrontPower: e
    }));
  }, []);
  let w = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      stackCurlFrontPower: e
    });
    s(t => ({
      ...t,
      stackCurlFrontPower: e
    }));
  }, []);
  let M = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      fanShearGain: e
    });
    s(t => ({
      ...t,
      fanShearGain: e
    }));
  }, []);
  let S = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      fanPower: e
    });
    s(t => ({
      ...t,
      fanPower: e
    }));
  }, []);
  let R = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      curlSweepMaxDeg: e
    });
    s(t => ({
      ...t,
      curlSweepMaxDeg: e
    }));
  }, []);
  let k = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      curlStretchGain: e
    });
    s(t => ({
      ...t,
      curlStretchGain: e
    }));
  }, []);
  let E = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      nestGapMul: e
    });
    s(t => ({
      ...t,
      nestGapMul: e
    }));
  }, []);
  let C = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      thinCurlEase: e
    });
    s(t => ({
      ...t,
      thinCurlEase: e
    }));
  }, []);
  let P = (0, r.useCallback)(e => {
    (0, a.setLookInsideStackTune)({
      foreTaperDeg: e
    });
    s(t => ({
      ...t,
      foreTaperDeg: e
    }));
  }, []);
  let [L, I] = (0, r.useState)(() => ({
    ...a.lookInsideLeftFlipLiveRef.current
  }));
  (0, r.useLayoutEffect)(() => {
    I({
      ...a.lookInsideLeftFlipLiveRef.current
    });
  }, []);
  let _ = (0, r.useCallback)((e, t) => {
    a.lookInsideLeftFlipLiveRef.current = {
      ...a.lookInsideLeftFlipLiveRef.current,
      [e]: t
    };
    I(r => ({
      ...r,
      [e]: t
    }));
  }, []);
  return (0, t.jsx)(rs.f, {
    title: "Crease pin (look inside)",
    placement: "bottom-left",
    panelWidthPx: 268,
    initialHeightEstimatePx: 300,
    dragOptions: {
      initialOffsetTopPx: -a.BOOK_STACK_DEV_HUD_CLEAR_BOTTOM_ZONE_PX
    },
    inline: e,
    children: (0, t.jsxs)(rv, {
      children: [(0, t.jsx)(rb, {
        children: "Nudges the stack spine at the extremes; middle stays flush. Z = screen L/R, X = depth, Y = vertical."
      }), (0, t.jsx)(ry, {
        children: "First page"
      }), (0, t.jsx)(rk, {
        label: "First X",
        value: n.firstX,
        min: -4,
        max: 4,
        onChange: e => l("firstX", e),
        title: "Depth (behind / in front) at the first page"
      }), (0, t.jsx)(rk, {
        label: "First Y",
        value: n.firstY,
        min: -4,
        max: 4,
        onChange: e => l("firstY", e),
        title: "Vertical at the first page"
      }), (0, t.jsx)(rk, {
        label: "First Z",
        value: n.firstZ,
        min: -4,
        max: 4,
        onChange: e => l("firstZ", e),
        title: "Screen left / right at the first page"
      }), (0, t.jsx)(ry, {
        children: "Center page"
      }), (0, t.jsx)(rk, {
        label: "Center X",
        value: n.centerX,
        min: -4,
        max: 4,
        onChange: e => l("centerX", e),
        title: "Depth (behind / in front) at the middle spread"
      }), (0, t.jsx)(rk, {
        label: "Center Y",
        value: n.centerY,
        min: -4,
        max: 4,
        onChange: e => l("centerY", e),
        title: "Vertical at the middle spread"
      }), (0, t.jsx)(rk, {
        label: "Center Z",
        value: n.centerZ,
        min: -4,
        max: 4,
        onChange: e => l("centerZ", e),
        title: "Screen left / right at the middle spread"
      }), (0, t.jsx)(ry, {
        children: "Last page"
      }), (0, t.jsx)(rk, {
        label: "Last X",
        value: n.lastX,
        min: -4,
        max: 4,
        onChange: e => l("lastX", e),
        title: "Depth (behind / in front) at the last page"
      }), (0, t.jsx)(rk, {
        label: "Last Y",
        value: n.lastY,
        min: -4,
        max: 4,
        onChange: e => l("lastY", e),
        title: "Vertical at the last page"
      }), (0, t.jsx)(rk, {
        label: "Last Z",
        value: n.lastZ,
        min: -4,
        max: 4,
        onChange: e => l("lastZ", e),
        title: "Screen left / right at the last page"
      }), (0, t.jsx)(ry, {
        children: "Stack thickness / mirror"
      }), (0, t.jsx)(rb, {
        children: "Thickness scales the full stack's depth (match it to the cover spine). The turned stack is mirrored about the crease; Left shift seats its inner edge against the unread stack (× its own thickness)."
      }), (0, t.jsx)(rk, {
        label: "Thickness",
        value: o.thicknessPct,
        min: 0.1,
        max: 2,
        onChange: u,
        title: "Stack thickness as a fraction of raw page thickness (full-stack height at the ends)"
      }), (0, t.jsx)(rk, {
        label: "Left shift",
        value: o.leftZShiftStacks,
        min: -4,
        max: 4,
        onChange: c,
        title: "Shift the turned (left) stack by this × its own thickness along screen L/R"
      }), (0, t.jsx)(rk, {
        label: "Book stack",
        value: o.bookStackThicknessPct,
        min: 0.05,
        max: 2,
        onChange: d,
        title: "Per-book page spacing for the OPEN look-inside book (× PAGE_THICKNESS). Dial per book, then bake as config.stackThicknessPct in data/books.ts. Ignored for books that already have a baked value."
      }), (0, t.jsx)(rk, {
        label: "Curl weight",
        value: o.curlFrontPower,
        min: 0.3,
        max: 4,
        onChange: p,
        title: "MASTER curl SHAPE / bend weight — sets BOTH the page and stack curl weight together. LOW (→0.3) spreads the bend into a smooth even arc/spiral; HIGH (>2) packs the sweep near the spine (dramatic at the start), easing mellow toward the tip. Use 'Page curl wt' / 'Stack curl wt' below to offset them individually."
      }), (0, t.jsx)(rk, {
        label: "End reverse",
        value: o.curlEndReverse,
        min: 0,
        max: 1.5,
        onChange: h,
        title: "How much the fore-edge bends BACK the other way near the tip (0 = none). Makes the curl dramatic at the spine and reverse slightly/smoothly by the end."
      }), (0, t.jsx)(rk, {
        label: "Reverse span",
        value: o.curlReversePower,
        min: 0.3,
        max: 8,
        onChange: f,
        title: "Where the end-reversal acts: HIGH confines it to the very tip; LOW spreads it further inward."
      }), (0, t.jsx)(rk, {
        label: "Turn flop",
        value: o.curlFlop,
        min: -2,
        max: 2,
        onChange: m,
        title: "Mid-turn FLOP (radians): a LIVE turning page's fore-edge bends the other way as it crosses the apex (gravity flop), easing to 0 at the settled ends. 0 = none; sign flips the direction. Settled stacks never flop."
      }), (0, t.jsx)(ry, {
        children: "Drag flop-over (outer edge)"
      }), (0, t.jsx)(rb, {
        children: "DRAGGING a page across the 50% threshold flops its outer band over so it hangs down. Dragged pages only — arrow-key turns never flop — and on release it fades out by 75% / 25% of the turn, whichever side you let go toward. \"From u\" sets how much of the page flops (inside → outside edge), \"Falloff\" how the bend spreads across that band, \"Band\" how far either side of the threshold it stays live."
      }), (0, t.jsx)(rk, {
        label: "Flop amount",
        value: o.tipFlopRad,
        min: 0,
        max: 3,
        onChange: g,
        title: "Sweep (radians) the outer edge reaches at full flop, i.e. with the page dragged to the 50% threshold. 1.6 ≈ 90° and reads as a real flop; ~1 is a softer dip; past ~2.2 the edge rolls up into a tube. 0 = no flop."
      }), (0, t.jsx)(rk, {
        label: "Flop from u",
        value: o.tipFlopFromU,
        min: 0.2,
        max: 0.98,
        onChange: x,
        title: "INNER edge of the flopping band, in page-fraction u (0 = spine, 1 = fore-edge). 0.5 flops the outer HALF; 0.75 the outer quarter; 0.3 most of the page. This is the inside → outside falloff START."
      }), (0, t.jsx)(rk, {
        label: "Flop falloff",
        value: o.tipFlopFalloff,
        min: 0.25,
        max: 4,
        onChange: v,
        title: "How the bend is distributed ACROSS the band (exponent on the ramp). 1 = even smoothstep; HIGH (>1) pushes the bend out to the very tip — a crisper hinge with less paper moving; LOW (<1) spreads it inward for a broad, soft bend."
      }), (0, t.jsx)(rk, {
        label: "Flop band",
        value: o.tipFlopBand,
        min: 0.05,
        max: 0.5,
        onChange: y,
        title: "How far either side of the 50% threshold the drag flop stays live, in turn progress. 0.28 = full at 50%, gone by 22% / 78%. WIDER = the flop follows the drag across more of the turn; NARROWER = it only appears right at the crossing."
      }), (0, t.jsx)(ry, {
        children: "Page vs stack curl weight / nest"
      }), (0, t.jsx)(rb, {
        children: "The page-vs-stack mismatch is in curl WEIGHT (shape), not bend amount. \"Curl weight\" above is the master (sets both); these override the LIVE page and the static STACK independently to match them. Nest = how far each live page rides OUTSIDE the one below (larger radius) to avoid z-fighting."
      }), (0, t.jsx)(rk, {
        label: "Page curl wt",
        value: o.pageCurlFrontPower,
        min: 0.3,
        max: 4,
        onChange: b,
        title: "Curl SHAPE (front-load exponent) of the LIVE turning page only. LOW (→0.3) = smooth even arc; HIGH (>2) = sweep packed near the spine. Match it to 'Stack curl wt' so a turning page reads like the stack it lands on."
      }), (0, t.jsx)(rk, {
        label: "Stack curl wt",
        value: o.stackCurlFrontPower,
        min: 0.3,
        max: 4,
        onChange: w,
        title: "Curl SHAPE (front-load exponent) of the static STACK blocks only. Match it to 'Page curl wt'."
      }), (0, t.jsx)(rk, {
        label: "Curl sweep",
        value: o.curlSweepMaxDeg,
        min: 30,
        max: 216,
        onChange: R,
        title: "Max total curl SWEEP at the fore-edge (degrees) — the curl/bend cap for BOTH the stacks and the live pages. Bigger = more dramatic curl/bend, but the outer arm wraps toward the gutter and FORESHORTENS the projected width (worst on the thin side). Past ~216° the curl folds the outer columns."
      }), (0, t.jsx)(rk, {
        label: "Curl stretch",
        value: o.curlStretchGain,
        min: 0,
        max: 2,
        onChange: k,
        title: "EVEN stretch to counter foreshortening: lengthens every column by the SAME factor (equal spacing kept) proportional to how much the page/leaf is curled, so the projected width stays ~full the more it curls. 0 = true arc length. Applies to stacks + live pages together."
      }), (0, t.jsx)(rk, {
        label: "Nest gap",
        value: o.nestGapMul,
        min: -4,
        max: 4,
        onChange: E,
        title: "Per-page NEST offset along the curl normal. POSITIVE = outer pages drape OUTSIDE inner ones (larger radius, avoids z-fight). NEGATIVE = pushes pages the other way (smaller radius / inward). 0 = off."
      }), (0, t.jsx)(rk, {
        label: "Fan shear",
        value: o.fanShearGain,
        min: 0,
        max: 2,
        onChange: M,
        title: "STACK-only fore-edge fan shear (slides each leaf's fore-edge along the tangent ∝ curl angle). It over-curls the block's fore-edge vs the single turning page on the dramatic thin side. Dial toward 0 to match the turning page."
      }), (0, t.jsx)(rk, {
        label: "Fan power",
        value: o.fanPower,
        min: 1,
        max: 8,
        onChange: S,
        title: "Where the fan shear acts along the page: HIGH confines it to the very fore-edge; LOW spreads it inward toward the spine."
      }), (0, t.jsx)(rk, {
        label: "Thin curl ease",
        value: o.thinCurlEase,
        min: 0,
        max: 1,
        onChange: C,
        title: "Softens the curl's START near the spine as a stack/leaf gets THIN (curls harder), so the first columns stay straighter and the bend spreads toward the fore-edge — fixes the bunched/tight radius at the spine on thin stacks. Total fore-edge sweep is unchanged (only the distribution). 0 = off (current front-loaded shape). Blocks only."
      }), (0, t.jsx)(rk, {
        label: "Fore taper",
        value: o.foreTaperDeg,
        min: 0,
        max: 90,
        onChange: P,
        title: "FORE-EDGE TAPER (degrees at FULL curl, measured from the square face). Shears the outside face on a slant — top leaf pulled IN toward the spine, bottom leaf pushed OUT — scaled by the curl bend (0 = square). Distributed LINEARLY across the width columns (spine fixed), so columns keep equal spacing (no per-column stretch), and symmetric about the mid-leaf so the top/bottom faces stay balanced. Blocks only."
      }), (0, t.jsx)(ry, {
        children: "Left block flip (facing)"
      }), (0, t.jsx)(rb, {
        children: "Rotate the LEFT stack about each WORLD axis (0–180°) to flip it from the outside to the inside of the cover spine. Check the box to reverse an axis."
      }), (0, t.jsx)(rE, {
        label: "Flip X",
        deg: L.xDeg,
        reverse: L.reverseX,
        onDeg: e => _("xDeg", e),
        onReverse: e => _("reverseX", e)
      }), (0, t.jsx)(rE, {
        label: "Flip Y",
        deg: L.yDeg,
        reverse: L.reverseY,
        onDeg: e => _("yDeg", e),
        onReverse: e => _("reverseY", e)
      }), (0, t.jsx)(rE, {
        label: "Flip Z",
        deg: L.zDeg,
        reverse: L.reverseZ,
        onDeg: e => _("zDeg", e),
        onReverse: e => _("reverseZ", e)
      }), (0, t.jsx)(rk, {
        label: "Left X",
        value: L.offsetXPW,
        min: -6,
        max: 6,
        onChange: e => _("offsetXPW", e),
        title: "Slide the left block in parent X (page widths)"
      }), (0, t.jsx)(rk, {
        label: "Left Y",
        value: L.offsetYPW,
        min: -6,
        max: 6,
        onChange: e => _("offsetYPW", e),
        title: "Slide the left block in parent Y (page widths)"
      }), (0, t.jsx)(rk, {
        label: "Left Z",
        value: L.offsetZPW,
        min: -6,
        max: 6,
        onChange: e => _("offsetZPW", e),
        title: "Slide the left block in parent Z / depth (page widths)"
      })]
    })
  });
};
const _x34 = ({
  active: e,
  warmKey: t
}) => {
  let n = (0, m.f)(e => e.gl);
  let a = (0, m.f)(e => e.scene);
  let i = (0, m.f)(e => e.camera);
  let l = (0, r.useRef)(null);
  let o = (0, r.useRef)(null);
  (0, r.useEffect)(() => {
    let r = () => {
      if (o.current != null) {
        cancelAnimationFrame(o.current);
        o.current = null;
      }
    };
    if (!e) {
      l.current = null;
      r();
      return r;
    }
    let s = t ?? "";
    if (l.current !== s) {
      l.current = s;
      o.current = requestAnimationFrame(() => {
        o.current = null;
        if (typeof n.compileAsync == "function") {
          n.compileAsync(a, i).catch(() => {});
        } else {
          n.compile(a, i);
        }
      });
    }
    return r;
  }, [e, t, n, a, i]);
  return null;
};
const _x35 = function () {
  if (a.bookOpenTransitionLiveRef.current.active || a.pageTurnActiveLiveRef.current || typeof performance !== "undefined" && performance.now() < a.canvasShiftAnimatingUntilRef.current) {
    return true;
  }
  let e = a.spineViewProgressLiveRef.current;
  return !!(e > 0.001) && !!(e < 0.999);
};
let rC = e => {
  e.setTranscoderPath("/basis/");
};
{
  let e = [(0, v.K)("shared_bump_paper"), (0, v.K)("shared_diffuse_none"), (0, v.K)("shared_bump_none")];
  (0, x.x)(() => g.f.preload(x.R, e, rC));
}
function rP(e, t, r, n) {
  if (!e) {
    return null;
  }
  let a = e.getBoundingClientRect();
  if (a.width < 1 || a.height < 1) {
    return null;
  }
  let i = t - a.left;
  let l = r - a.top;
  let o = i / a.width;
  let s = l / a.height;
  if (o < 0 || o > 1 || s < 0 || s > 1) {
    return null;
  }
  let u = 1 - Math.min(1, Math.max(0, s));
  let c = n != null && n > a.left && n < a.right ? (n - a.left) / a.width : 0.5;
  let d = o < c;
  let p = d ? c : 1 - c;
  return {
    clickLeftHalf: d,
    grabV: u,
    grabU: p > 0.000001 ? Math.min(1, Math.abs(o - c) / p) : 0
  };
}
const _x36 = function (e) {
  if (e) {
    (0, x.x)(() => g.f.preload(x.R, [e.diffuseMapBase, e.diffuseMapCustom, e.bumpMapBase, e.bumpMapCustom], rC));
  }
};
let rL = {
  pageWidth: 15.6,
  flickThreshold: 3
};
function rI(e, t, r) {
  let n = e.snapTarget;
  e.sleeping = false;
  e.snapTarget = null;
  e.dragConstraint = null;
  e.isDragging = true;
  e.isHovered = false;
  e.brakeStartMs = null;
  e.trailOrigin = e.spineAngle < Math.PI / 2 ? 0 : Math.PI;
  e.grabV = t;
  e.grabU = r;
  e.dragVertical = 0;
  e.dragTargetAngle = e.spineAngle;
  return n;
}
function r_(e) {
  if (e.snapTarget === null) {
    return Math.abs(e.spineAngularVelocity) > 0.001;
  } else {
    return Math.abs(e.spineAngle - e.snapTarget) > 0.05;
  }
}
function rF(e, t, r = false) {
  if (r) {
    e = e.filter(e => !r_(e));
  }
  let n = Math.PI * 0.85;
  let a = null;
  let i = -1;
  for (let r = 0; r < e.length; r++) {
    let n = e[r];
    if (n.isDragging || !r_(n)) {
      continue;
    }
    let l = n.snapTarget === Math.PI || n.snapTarget === null && n.spineAngularVelocity > 0;
    let o = n.snapTarget === 0 || n.snapTarget === null && n.spineAngularVelocity < 0;
    let s = n.spineAngle > Math.PI / 2;
    if (!(t ? l || s : (!l || !s) && (o || !s))) {
      continue;
    }
    let u = Math.sin(n.spineAngle);
    if (u > i) {
      a = n;
      i = u;
    }
  }
  if (a) {
    return a;
  }
  if (t) {
    for (let t = e.length - 1; t >= 0; t--) {
      if (e[t].spineAngle > n) {
        return e[t];
      }
    }
    for (let t = e.length - 1; t >= 0; t--) {
      if (e[t].spineAngle > Math.PI / 2) {
        return e[t];
      }
    }
    return null;
  }
  {
    let t = Math.PI * 0.15;
    for (let r = 0; r < e.length; r++) {
      if (e[r].spineAngle < t) {
        return e[r];
      }
    }
    for (let t = 0; t < e.length; t++) {
      if (e[t].spineAngle < Math.PI / 2) {
        return e[t];
      }
    }
    return null;
  }
}
const _x37 = function (e, t, n) {
  let i = {
    ...rL,
    ...e
  };
  let l = (0, r.useRef)({
    isDragging: false,
    startScreenX: 0,
    startScreenY: 0,
    startAngle: 0,
    lastScreenX: 0,
    lastScreenY: 0,
    velocityX: 0,
    dirVelX: 0,
    dirVelY: 0,
    startTime: 0,
    startEventTime: 0,
    lockedState: null,
    brakeStates: null,
    brakeTimer: null,
    clickLeftHalf: false,
    maxMove: 0,
    startSnapTarget: null,
    grabV: 0,
    grabU: 0,
    mode: "page",
    gatherMax: 0,
    gatherVel: 0,
    gatherSide: "right"
  });
  let o = (0, r.useRef)(false);
  let s = (0, r.useRef)(null);
  let u = (0, r.useRef)(() => {});
  let c = (0, r.useRef)(0);
  let p = (0, r.useRef)(0);
  let h = (0, r.useRef)(null);
  let f = (0, r.useRef)(false);
  let m = (0, r.useRef)(0);
  let g = (0, r.useRef)(0);
  let x = (0, r.useRef)(false);
  let v = (0, r.useRef)(0);
  let y = (0, r.useRef)(0);
  let b = (0, r.useRef)(0);
  let w = () => {
    if (h.current) {
      h.current.isHovered = false;
      h.current = null;
    }
  };
  let M = () => {
    let e = i.chunkGestureRef?.current;
    g.current = 0;
    if (e && e.hover) {
      e.hover = false;
      if (e.phase === "gather") {
        e.commit = false;
        e.phase = "release";
      }
    }
  };
  let S = (0, r.useCallback)((e, r, n) => {
    let a;
    let d;
    let f;
    if (el.m.current) {
      return;
    }
    let m = "clientX" in e ? e.clientX : e.touches[0].clientX;
    let g = "clientY" in e ? e.clientY : e.touches[0].clientY;
    let x = i.chunkGestureRef?.current;
    let v = !!x && !!x.hover && x.phase === "gather" && !!n?.allowGather && !r;
    if (!v) {
      M();
    }
    if (i.chunkGestureRef?.current.busy && !v) {
      s.current = {
        forceSide: r,
        opts: n,
        x: m,
        y: g,
        raf: requestAnimationFrame(() => u.current())
      };
      o.current = true;
      return;
    }
    let y = t.current;
    if (!y || y.length === 0) {
      return;
    }
    let b = i.pickResolverRef?.current;
    if (b) {
      let e = b(m, g);
      if (!e) {
        return;
      }
      a = e.clickLeftHalf;
      d = e.grabV;
      f = e.grabU;
    } else {
      let e = rP(i.dragCanvasElRef?.current, m, g, i.spineScreenXRef?.current ?? null);
      if (e) {
        a = e.clickLeftHalf;
        d = e.grabV;
        f = e.grabU;
      } else {
        a = m < window.innerWidth / 2;
        d = 1 - g / window.innerHeight;
        f = Math.min(1, Math.abs(m / window.innerWidth - 0.5) * 2);
      }
    }
    if (r) {
      a = r === "left";
    }
    let w = typeof e.timeStamp == "number" && e.timeStamp > 0 ? e.timeStamp : performance.now();
    let S = y.filter(e => !e.isDragging && e.spineAngle > 0.25 && e.spineAngle < Math.PI - 0.25);
    if (S.length > 0) {
      let e = performance.now();
      for (let t of S) {
        t.brakeStartMs = e;
        t.sleeping = false;
      }
      if (h.current) {
        h.current.isHovered = false;
        h.current = null;
      }
      l.current = {
        ...l.current,
        isDragging: true,
        startScreenX: m,
        startScreenY: g,
        startAngle: S[0].spineAngle,
        lastScreenX: m,
        lastScreenY: g,
        dirVelX: 0,
        dirVelY: 0,
        velocityX: 0,
        startTime: e,
        startEventTime: w,
        lockedState: null,
        brakeStates: S,
        brakeTimer: setTimeout(() => k.current(true), 200),
        clickLeftHalf: a,
        maxMove: 0,
        startSnapTarget: null,
        grabV: d,
        grabU: f,
        mode: "page",
        gatherMax: 0,
        gatherVel: 0,
        gatherSide: "right"
      };
      o.current = true;
      (0, V.X)();
      return;
    }
    let R = i.chunkGestureRef?.current;
    let E = v && R ? {
      side: R.side,
      count: R.fixedCount ?? 2
    } : n?.allowGather && !r && R?.pickEdge ? R.pickEdge(m, g) : null;
    if (R && E) {
      if (h.current && !v) {
        h.current.isHovered = false;
        h.current = null;
      }
      R.hover = false;
      l.current = {
        ...l.current,
        isDragging: true,
        startScreenX: m,
        startScreenY: g,
        startAngle: E.side === "left" ? Math.PI : 0,
        lastScreenX: m,
        lastScreenY: g,
        velocityX: 0,
        dirVelX: 0,
        dirVelY: 0,
        startTime: performance.now(),
        startEventTime: w,
        lockedState: null,
        brakeStates: null,
        brakeTimer: null,
        clickLeftHalf: E.side === "left",
        maxMove: 0,
        startSnapTarget: null,
        grabV: d,
        grabU: f,
        mode: "edge",
        gatherMax: 0,
        gatherVel: 0,
        gatherSide: E.side
      };
      c.current = w;
      R.phase = "gather";
      R.side = E.side;
      R.fixedCount = E.count;
      R.countLocked = true;
      R.gatherPx = 0;
      R.turnAngle = 0;
      R.commit = false;
      o.current = true;
      (0, V.X)();
      return;
    }
    let C = rF(y, a);
    if (!C || !r_(C) && performance.now() < p.current) {
      return;
    }
    if (h.current) {
      h.current.isHovered = false;
      h.current = null;
    }
    let P = rI(C, d, f);
    let L = C.spineAngle > Math.PI / 2 ? "left" : "right";
    l.current = {
      isDragging: true,
      startScreenX: m,
      startScreenY: g,
      startAngle: C.spineAngle,
      lastScreenX: m,
      lastScreenY: g,
      dirVelX: 0,
      dirVelY: 0,
      velocityX: 0,
      startTime: performance.now(),
      startEventTime: w,
      lockedState: C,
      brakeStates: null,
      brakeTimer: null,
      clickLeftHalf: a,
      maxMove: 0,
      startSnapTarget: P,
      grabV: d,
      grabU: f,
      mode: "page",
      gatherMax: 0,
      gatherVel: 0,
      gatherSide: L
    };
    o.current = true;
    (0, V.X)();
  }, [t, i.pickResolverRef, i.dragCanvasElRef, i.spineScreenXRef, i.chunkGestureRef]);
  let R = (0, r.useRef)(S);
  R.current = S;
  let k = (0, r.useRef)(() => false);
  k.current = e => {
    let r = l.current;
    if (!r.brakeStates) {
      return true;
    }
    let n = rF(t.current ?? [], r.clickLeftHalf, e);
    if (!n) {
      return false;
    }
    if (r.brakeTimer) {
      clearTimeout(r.brakeTimer);
    }
    r.brakeTimer = null;
    for (let e of r.brakeStates) {
      if (e !== n) {
        d(e);
      }
    }
    r.brakeStates = null;
    r.startAngle = n.spineAngle;
    r.startSnapTarget = rI(n, r.grabV, r.grabU);
    r.lockedState = n;
    return true;
  };
  let E = (0, r.useCallback)(() => {
    let e = s.current;
    return !e || !i.chunkGestureRef?.current.busy && (s.current = null, o.current = false, R.current({
      clientX: e.x,
      clientY: e.y,
      timeStamp: performance.now()
    }, e.forceSide, e.opts), !!l.current.isDragging || (s.current = e, o.current = true, false));
  }, [i.chunkGestureRef]);
  u.current = () => {
    let e = s.current;
    if (!!e && !E()) {
      e.raf = requestAnimationFrame(() => u.current());
    }
  };
  (0, r.useEffect)(() => () => {
    let e = s.current;
    if (e) {
      cancelAnimationFrame(e.raf);
    }
    let {
      brakeTimer: t
    } = l.current;
    if (t) {
      clearTimeout(t);
    }
  }, []);
  let C = (0, r.useCallback)(e => {
    var t;
    if (el.m.current) {
      return;
    }
    let r = s.current;
    if (r && (r.x = "clientX" in e ? e.clientX : e.touches[0].clientX, r.y = "clientY" in e ? e.clientY : e.touches[0].clientY, !E())) {
      return;
    }
    let n = l.current;
    if (!n.isDragging) {
      return;
    }
    let o = "clientX" in e ? e.clientX : e.touches[0].clientX;
    let u = "clientY" in e ? e.clientY : e.touches[0].clientY;
    if (n.brakeStates && (n.lastScreenX = o, n.lastScreenY = u, n.maxMove = Math.max(n.maxMove, Math.hypot(o - n.startScreenX, u - n.startScreenY)), n.maxMove < 5 || !k.current(false)) || n.mode === "spent") {
      return;
    }
    if (n.mode === "edge") {
      let t = i.chunkGestureRef?.current;
      if (!t) {
        return;
      }
      let r = typeof e.timeStamp == "number" && e.timeStamp > 0 ? e.timeStamp : performance.now();
      let a = Math.max(4, r - c.current);
      c.current = r;
      let l = Math.hypot(o - n.lastScreenX, u - n.lastScreenY);
      n.gatherVel = n.gatherVel * 0.6 + l / a * 0.4;
      n.lastScreenX = o;
      n.lastScreenY = u;
      n.maxMove = Math.max(n.maxMove, Math.hypot(o - n.startScreenX, u - n.startScreenY));
      if (n.maxMove >= 5 && n.gatherVel > 0.7) {
        if (t.phase === "gather") {
          t.commit = true;
          t.phase = "release";
          w();
        }
        n.mode = "spent";
        return;
      }
      let s = n.gatherVel < 0.35 && l <= 12 ? t.regrab?.(o, u) : null;
      if (s != null) {
        t.fixedCount = s;
      }
      return;
    }
    if (!n.lockedState) {
      return;
    }
    let d = n.lockedState;
    let p = o - n.lastScreenX;
    let h = u - n.lastScreenY;
    n.velocityX = n.velocityX * 0.7 + p * 0.3;
    n.lastScreenX = o;
    n.lastScreenY = u;
    n.maxMove = Math.max(n.maxMove, Math.hypot(o - n.startScreenX, u - n.startScreenY));
    n.dirVelX = n.dirVelX * 0.75 + p * 0.25;
    n.dirVelY = n.dirVelY * 0.75 + h * 0.25;
    let f = Math.hypot(n.dirVelX, n.dirVelY);
    if (f > 0.5) {
      d.dragVertical = Math.max(-1, Math.min(1, -(n.dirVelY / f)));
    }
    {
      let e = i.dragCanvasElRef?.current;
      let t = o;
      let r = u;
      if (e && n.isDragging) {
        let n = e.getBoundingClientRect();
        t = Math.max(n.left, Math.min(n.right - 0.001, o));
        r = Math.max(n.top, Math.min(n.bottom - 0.001, u));
      }
      let a = i.pickResolverRef?.current;
      let l = null;
      let s = null;
      let c = a ? a(t, r) : rP(e, t, r, i.spineScreenXRef?.current ?? null);
      if (c) {
        l = c.grabV;
        s = c.grabU;
      } else if (n.isDragging && e) {
        let t = e.getBoundingClientRect();
        l = 1 - Math.max(0, Math.min(1, (r - t.top) / Math.max(1, t.height)));
      }
      if (l !== null) {
        d.grabV = Math.max(0, Math.min(1, l));
      }
      if (s !== null) {
        d.grabU = Math.max(0, Math.min(1, s));
      }
    }
    let m = o - n.startScreenX;
    let g = -Math.sign(m) * Math.PI * Math.min(1, (1 - Math.exp(-(t = Math.abs(m)) / 12)) * 0.08 + Math.min(1, t / Math.max(window.innerWidth * (a.homeStackIsMobileLiveRef.current ? 1.46 : 0.73), 0.000001)) * 0.92);
    let x = Math.max(0, Math.min(Math.PI, n.startAngle + g));
    let v = Math.PI / 2;
    if ((d.dragTargetAngle - v) * (x - v) < 0) {
      (0, V.D)(Math.min(1, Math.abs(n.velocityX) / 30));
    }
    d.dragTargetAngle = x;
  }, [t, i.pickResolverRef, i.dragCanvasElRef, i.spineScreenXRef, i.chunkGestureRef, E]);
  let P = (0, r.useCallback)(e => {
    if (s.current) {
      cancelAnimationFrame(s.current.raf);
      s.current = null;
      o.current = false;
      return;
    }
    let t = l.current;
    if (!t.isDragging) {
      return;
    }
    let r = typeof e?.timeStamp == "number" && e.timeStamp > 0 ? e.timeStamp : null;
    let a = r !== null ? r - t.startEventTime : 0 / 0;
    let u = Number.isFinite(a) && a >= 0 && a < 30000 ? a : performance.now() - t.startTime;
    if (t.brakeTimer) {
      clearTimeout(t.brakeTimer);
      t.brakeTimer = null;
    }
    if (t.brakeStates) {
      let e = t.brakeStates;
      t.brakeStates = null;
      t.isDragging = false;
      o.current = false;
      for (let r of e) {
        d(r);
      }
      if (t.maxMove < 5 && u < 400) {
        n?.(t.clickLeftHalf ? "backward" : "forward", 0);
      }
      return;
    }
    if (t.mode === "edge" || t.mode === "spent") {
      t.isDragging = false;
      t.mode = "page";
      o.current = false;
      p.current = performance.now() + 250;
      let e = i.chunkGestureRef?.current;
      if (e && e.phase === "gather") {
        e.commit = true;
        e.phase = "release";
        w();
      }
      return;
    }
    if (!t.lockedState) {
      return;
    }
    let c = t.lockedState;
    t.isDragging = false;
    t.lockedState = null;
    o.current = false;
    c.isDragging = false;
    c.dragVertical = 0;
    let h = Math.abs(t.lastScreenX - t.startScreenX);
    let f = t.maxMove < 5;
    p.current = performance.now() + (f ? 60 : 250);
    let m = t.startAngle > Math.PI / 2;
    let g = m ? t.lastScreenX - t.startScreenX > 0 : t.lastScreenX - t.startScreenX < 0;
    if (f) {
      c.snapTarget = t.startSnapTarget ?? (m ? Math.PI : 0);
      c.trailOrigin = c.snapTarget > Math.PI / 2 ? 0 : Math.PI;
      c.spineAngularVelocity = 0;
      c.wasDraggingPrev = false;
      n?.(t.clickLeftHalf ? "backward" : "forward", 0);
      return;
    }
    if (h < 5 || !g) {
      c.snapTarget = m ? Math.PI : 0;
      c.trailOrigin = c.snapTarget === Math.PI ? 0 : Math.PI;
      c.spineAngularVelocity = 0;
      if (Math.abs(c.spineAngle - c.snapTarget) < 0.05) {
        c.wasDraggingPrev = false;
      }
    } else {
      c.snapTarget = m ? 0 : Math.PI;
      c.trailOrigin = c.snapTarget === Math.PI ? 0 : Math.PI;
      c.spineAngularVelocity = 0;
    }
  }, [i.flickThreshold, i.chunkGestureRef, n]);
  let L = (0, r.useCallback)(() => {
    if (s.current) {
      cancelAnimationFrame(s.current.raf);
      s.current = null;
      o.current = false;
      return;
    }
    let e = l.current;
    if (!e.isDragging) {
      return;
    }
    if (e.brakeTimer) {
      clearTimeout(e.brakeTimer);
      e.brakeTimer = null;
    }
    if (e.brakeStates) {
      let t = e.brakeStates;
      e.brakeStates = null;
      e.isDragging = false;
      o.current = false;
      for (let r of t) {
        d(r);
      }
      return;
    }
    if (e.mode === "edge" || e.mode === "spent") {
      e.isDragging = false;
      e.mode = "page";
      o.current = false;
      let t = i.chunkGestureRef?.current;
      if (t && t.phase === "gather") {
        t.commit = false;
        t.phase = "release";
      }
      return;
    }
    let t = e.lockedState;
    e.isDragging = false;
    e.lockedState = null;
    o.current = false;
    if (!t) {
      return;
    }
    let r = e.startAngle > Math.PI / 2;
    t.isDragging = false;
    t.dragVertical = 0;
    t.snapTarget = e.startSnapTarget ?? (r ? Math.PI : 0);
    t.trailOrigin = t.snapTarget > Math.PI / 2 ? 0 : Math.PI;
    t.spineAngularVelocity = 0;
    t.wasDraggingPrev = false;
    p.current = performance.now() + 60;
  }, [i.chunkGestureRef]);
  let I = (0, r.useCallback)(e => {
    let r;
    let n;
    let a;
    if (o.current) {
      return;
    }
    if (el.m.current) {
      M();
      if (h.current) {
        h.current.isHovered = false;
        h.current = null;
      }
      f.current = false;
      return;
    }
    let l = "clientX" in e ? e.clientX : 0;
    let s = "clientY" in e ? e.clientY : 0;
    let u = t.current;
    if (!u || u.length === 0) {
      return;
    }
    let c = i.pickResolverRef?.current;
    if (c) {
      let e = c(l, s);
      if (!e) {
        if (h.current && !h.current.isDragging) {
          h.current.isHovered = false;
          h.current = null;
        }
        f.current = false;
        M();
        return;
      }
      r = e.clickLeftHalf;
      n = e.grabV;
      a = e.grabU;
    } else {
      let e = rP(i.dragCanvasElRef?.current, l, s, i.spineScreenXRef?.current ?? null);
      if (e) {
        r = e.clickLeftHalf;
        n = e.grabV;
        a = e.grabU;
      } else {
        if (h.current && !h.current.isDragging) {
          h.current.isHovered = false;
          h.current = null;
        }
        f.current = false;
        M();
        return;
      }
    }
    f.current = true;
    x.current = r;
    let d = rF(u, r);
    if (d !== h.current && (h.current && (h.current.isHovered = false), h.current = d, d)) {
      d.isHovered = true;
      d.sleeping = false;
    }
    if (d) {
      d.grabV = Math.max(0, Math.min(1, n));
      d.grabU = Math.max(0, Math.min(1, a));
    }
    {
      let t = i.chunkGestureRef?.current;
      let n = performance.now();
      let o = "pointerType" in e && e.pointerType === "touch";
      if (t && !o) {
        if (t.hover && t.phase === "gather") {
          let e = t.regrab?.(l, s) ?? null;
          if (e != null) {
            t.fixedCount = e;
            g.current = 0;
          } else if (g.current) {
            if (n - g.current > 90) {
              M();
            }
          } else {
            g.current = n;
          }
        } else if (t.phase === "idle" && !t.busy && d && a > 0.8 && n - m.current > 40) {
          m.current = n;
          let e = t.pickEdge?.(l, s) ?? null;
          if (e && e.side === "left" === r) {
            t.hover = true;
            t.phase = "gather";
            t.side = e.side;
            t.fixedCount = e.count;
            t.countLocked = true;
            t.gatherPx = 0;
            t.turnAngle = 0;
            t.commit = false;
            g.current = 0;
          }
        }
      }
    }
    {
      let e = performance.now();
      let t = Math.max(1, e - b.current);
      let r = Math.hypot(l - v.current, s - y.current);
      v.current = l;
      y.current = s;
      b.current = e;
      (0, V.G)(Math.min(1, r / t / 2), d ? "paper" : "cover");
    }
  }, [t, i.pickResolverRef, i.dragCanvasElRef, i.spineScreenXRef]);
  return {
    onPointerDown: S,
    onPointerMove: C,
    onPointerUp: P,
    cancelDrag: L,
    onHover: I,
    onHoverEnd: (0, r.useCallback)(() => {
      f.current = false;
      M();
      if (h.current && !h.current.isDragging) {
        h.current.isHovered = false;
        h.current = null;
      }
    }, []),
    refreshHoverToTop: (0, r.useCallback)(() => {
      if (o.current || !f.current) {
        return;
      }
      let e = t.current;
      if (!e || e.length === 0) {
        return;
      }
      let r = rF(e, x.current);
      if (r !== h.current) {
        if (h.current) {
          h.current.isHovered = false;
        }
        h.current = r;
        if (r) {
          r.isHovered = true;
          r.sleeping = false;
        }
      }
    }, [t]),
    get isDragging() {
      return o.current;
    }
  };
};
let rj = {
  zoomRef: a.lookInsideReadZoomLiveRef,
  panRef: a.lookInsideReadPanPxLiveRef,
  appliedRef: a.lookInsideReadAppliedLiveRef,
  frameRef: a.lookInsideReadFrameLiveRef,
  viewSideRef: a.lookInsideReadViewSideLiveRef,
  hitSelector: ".book-hit-rect",
  debugKey: "__pressReadDbg",
  memory: {
    framedFitZoom: null,
    settledGutterPageFrac: {
      details: -0.016,
      home: -0.42
    },
    readExitProg: null
  }
};
let rT = {
  zoomRef: a.zineReadZoomLiveRef,
  panRef: a.zineReadPanPxLiveRef,
  appliedRef: a.zineReadAppliedLiveRef,
  frameRef: a.zineReadFrameLiveRef,
  pagesRef: a.zineReadPagesLiveRef,
  anchorRef: a.zineReadAnchorLiveRef,
  hitSelector: ".zine-hit-rect",
  debugKey: "__pressZineReadDbg",
  memory: {
    framedFitZoom: null,
    settledGutterPageFrac: {
      details: 0,
      home: 0
    },
    readExitProg: null
  }
};
function rA(e, t, r, n) {
  if (e < t) {
    return t - (t - e) * n;
  } else if (e > r) {
    return r + (e - r) * n;
  } else {
    return e;
  }
}
function rO(e, t, r) {
  if (e < t) {
    return t;
  } else if (e > r) {
    return r;
  } else {
    return e;
  }
}
function rD(e, t, r) {
  if (!a.homeLookInsideActiveLiveRef.current && a.detailPraiseExitProgressLiveRef.current > 0 || !e) {
    return null;
  }
  let n = e.getBoundingClientRect();
  if (n.width < 1 || n.height < 1) {
    return null;
  }
  let i = n.left - t;
  let l = n.top - r;
  let o = n.width * a.LOOK_INSIDE_READ_PAN_ONSCREEN_FRAC;
  let s = n.height * a.LOOK_INSIDE_READ_PAN_ONSCREEN_FRAC;
  return {
    minX: o - (i + n.width),
    maxX: window.innerWidth - o - i,
    minY: s - (l + n.height),
    maxY: window.innerHeight - s - l
  };
}
function rB() {
  return a.homeStackIsMobileLiveRef.current;
}
let rz = null;
function rN(e) {
  if (a.homeLookInsideActiveLiveRef.current || e.appliedRef.current.openP < 0.999) {
    return false;
  }
  if (tS.R.current) {
    return true;
  }
  let t = e.memory.readExitProg;
  return t != null && a.detailPraiseExitProgressLiveRef.current > t + 0.01;
}
function rH(e, t, r) {
  let n;
  let i;
  let l;
  let o;
  let s;
  if (rN(e)) {
    return null;
  }
  let u = e.frameRef.current;
  if (!u || u.pageW < 1 || u.bottom - u.top < 1) {
    return null;
  }
  let c = e.appliedRef.current;
  let d = Math.max(0.0001, c.zoom);
  let p = window.innerWidth;
  if (!rz?.isConnected) {
    rz = document.querySelector("[data-look-inside-bar]");
  }
  l = rz ? rz.getBoundingClientRect().top : 0;
  s = l > (o = a.LOOK_INSIDE_READ_AREA_TOP_PX) + 1 ? Math.min(l, window.innerHeight) : window.innerHeight;
  let h = {
    top: o,
    bottom: s - a.LOOK_INSIDE_READ_AREA_BOTTOM_GAP_PX
  };
  let f = Math.max(1, h.bottom - h.top);
  let m = u.pageW / d;
  let g = (u.bottom - u.top) / d;
  let x = Math.min(a.LOOK_INSIDE_READ_PAGE_FIT_ZOOM_CAP, a.LOOK_INSIDE_READ_PAGE_FIT_FRAC * Math.min(p / m, f / g));
  let v = t ?? x;
  let y = m * v;
  let b = r ?? u.spineX - c.panX;
  if (y * 2 <= p * a.LOOK_INSIDE_READ_SPREAD_FIT_SLACK) {
    n = p / 2;
    i = p / 2;
  } else if (y <= p) {
    n = p / 2 + y / 2;
    i = p / 2 - y / 2;
  } else {
    n = y;
    i = p - y;
  }
  let w = e.pagesRef?.current;
  if (w && w.left !== w.right) {
    if (w.right) {
      n = i;
    } else {
      i = n;
    }
  }
  let M = 0;
  let S = 0;
  let R = g * v / 2;
  let k = (u.top + u.bottom) / 2 - c.panY;
  if (R * 2 > f) {
    S = h.top - (k - R);
    M = h.bottom - (k + R);
  } else {
    M = S = rO(0, h.top - (k - R), h.bottom - (k + R));
  }
  return {
    fitZoom: x,
    snap: y <= p,
    pageW: y,
    bounds: {
      minX: i - b,
      maxX: n - b,
      minY: M,
      maxY: S
    }
  };
}
let rX = () => a.homeLookInsideActiveLiveRef.current ? "home" : "details";
function rW(e) {
  if (!rB()) {
    return a.LOOK_INSIDE_READ_ZOOM_MAX;
  }
  let t = e.memory.framedFitZoom ?? rH(e, null)?.fitZoom ?? null;
  if (t !== null) {
    return Math.max(a.LOOK_INSIDE_READ_ZOOM_MAX, t * a.LOOK_INSIDE_READ_PAGE_ZOOM_MAX_MULT);
  } else {
    return a.LOOK_INSIDE_READ_ZOOM_MAX;
  }
}
let rU = window.location.search.includes("readdbg");
function rY(e, t, r) {
  let n = window;
  if (rU || n[e.debugKey]) {
    n[e.debugKey] = {
      mode: t,
      zoom: e.zoomRef.current,
      panX: e.panRef.current.x,
      panY: e.panRef.current.y,
      side: rB() ? r : null,
      frame: e.frameRef.current,
      openP: e.appliedRef.current.openP,
      scrolling: rN(e)
    };
  }
}
const _x38 = rT;
const _x39 = function ({
  active: e,
  pageTurnReady: t,
  dragController: n,
  bookRectElRef: i,
  canvasContainerRef: l,
  markDirty: o,
  onTap: s,
  surface: u = rj
}) {
  let c = (0, r.useRef)(n);
  let d = (0, r.useRef)(t);
  let p = (0, r.useRef)(o);
  let h = (0, r.useRef)(s);
  (0, r.useEffect)(() => {
    c.current = n;
    d.current = t;
    p.current = o;
    h.current = s;
  }, [n, t, o, s]);
  let f = (0, r.useRef)("idle");
  let m = (0, r.useRef)(1);
  let g = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let x = (0, r.useRef)(0);
  let v = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let y = (0, r.useRef)("left");
  let b = (0, r.useRef)(true);
  let w = (0, r.useRef)(false);
  let M = (0, r.useRef)("off");
  let S = (0, r.useRef)({
    t: 0,
    zoom: 1,
    panX: 0,
    panY: 0
  });
  let R = (0, r.useRef)({
    x: 0,
    y: 0,
    t: 0
  });
  let k = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let E = (0, r.useRef)({
    zoom: 1,
    panX: 0,
    panY: 0
  });
  let C = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let P = (0, r.useRef)({
    startDist: 1,
    startCx: 0,
    startCy: 0
  });
  let L = (0, r.useRef)(null);
  let I = (0, r.useRef)({
    x: 0,
    y: 0,
    zoom: 0,
    t: 0,
    lastX: 0,
    lastY: 0,
    lastZoom: 1
  });
  let _ = (0, r.useCallback)(() => {
    let e = u.anchorRef?.current;
    if (e) {
      return e;
    }
    let t = l.current?.querySelector("canvas") ?? l.current;
    if (t) {
      let e = t.getBoundingClientRect();
      if (e.width > 1 && e.height > 1) {
        return {
          x: e.left + e.width / 2,
          y: e.top + e.height / 2
        };
      }
    }
    return {
      x: window.innerWidth / 2,
      y: window.innerHeight / 2
    };
  }, [l, u]);
  let F = (0, r.useCallback)(() => {
    let e = rA(m.current, a.LOOK_INSIDE_READ_ZOOM_MIN, rW(u), a.LOOK_INSIDE_READ_ZOOM_RUBBER);
    u.zoomRef.current = e;
    let t = u.panRef.current;
    let r = rB() ? rH(u, e)?.bounds ?? null : rD(i.current, t.x, t.y);
    let n = g.current;
    u.panRef.current = r ? {
      x: rA(n.x, r.minX, r.maxX, a.LOOK_INSIDE_READ_PAN_RUBBER),
      y: rA(n.y, r.minY, r.maxY, a.LOOK_INSIDE_READ_PAN_RUBBER)
    } : {
      x: n.x,
      y: n.y
    };
    rY(u, f.current, y.current);
    p.current?.();
  }, [i, u]);
  let j = (0, r.useCallback)(() => {
    m.current = rO(m.current, a.LOOK_INSIDE_READ_ZOOM_MIN, rW(u));
    let e = u.panRef.current;
    let t = I.current;
    let r = rB() ? rH(u, m.current) : null;
    let n = rB() ? r?.bounds ?? null : rD(i.current, e.x, e.y);
    if (r && r.bounds.maxX - r.bounds.minX >= 1) {
      let n = r.snap ? t.x * a.LOOK_INSIDE_READ_PAGE_SNAP_LOOKAHEAD_S : 0;
      y.current = e.x + n > (r.bounds.minX + r.bounds.maxX) / 2 ? "left" : "right";
    }
    if (n) {
      g.current = {
        x: rO(g.current.x, n.minX, n.maxX),
        y: rO(g.current.y, n.minY, n.maxY)
      };
    }
    w.current = false;
    v.current = {
      x: t.x,
      y: t.y
    };
    x.current = t.zoom;
  }, [i, u]);
  let T = (0, r.useCallback)(() => {
    f.current = "idle";
    m.current = 1;
    g.current = {
      x: 0,
      y: 0
    };
    u.zoomRef.current = 1;
    u.panRef.current = {
      x: 0,
      y: 0
    };
    x.current = 0;
    v.current = {
      x: 0,
      y: 0
    };
    y.current = "left";
    b.current = true;
    w.current = false;
    M.current = "off";
    rY(u, "idle", "left");
  }, [u]);
  let A = (0, r.useCallback)((e, t, r, n) => {
    let a = I.current;
    let i = r - a.t;
    if (a.t > 0 && i > 0 && i < 200) {
      a.x = a.x * 0.4 + (e - a.lastX) / i * 600;
      a.y = a.y * 0.4 + (t - a.lastY) / i * 600;
      if (n !== null) {
        a.zoom = a.zoom * 0.4 + (n - a.lastZoom) / i * 600;
      }
    }
    a.t = r;
    a.lastX = e;
    a.lastY = t;
    if (n !== null) {
      a.lastZoom = n;
    }
  }, []);
  let O = (0, r.useCallback)(() => {
    I.current = {
      x: 0,
      y: 0,
      zoom: 0,
      t: 0,
      lastX: 0,
      lastY: 0,
      lastZoom: m.current
    };
  }, []);
  let D = (0, r.useCallback)(() => {
    if (rB()) {
      m.current = u.zoomRef.current;
      g.current = {
        ...u.panRef.current
      };
    }
  }, [u]);
  let B = (0, r.useCallback)((e, t) => {
    let r = e[0];
    let n = e[1];
    if (r && n) {
      b.current = false;
      M.current = "off";
      if (f.current !== "pan" && f.current !== "pinch") {
        D();
      }
      P.current = {
        startDist: Math.max(1, Math.hypot(n.clientX - r.clientX, n.clientY - r.clientY)),
        startCx: (r.clientX + n.clientX) / 2,
        startCy: (r.clientY + n.clientY) / 2
      };
      E.current = {
        zoom: m.current,
        panX: g.current.x,
        panY: g.current.y
      };
      f.current = "pinch";
      O();
      I.current.t = t;
      I.current.lastX = P.current.startCx;
      I.current.lastY = P.current.startCy;
    }
  }, [O, D]);
  (0, r.useEffect)(() => {
    if (!e) {
      return;
    }
    let t = (e, t, r) => ({
      clientX: e,
      clientY: t,
      timeStamp: r
    });
    let r = () => {
      if (L.current !== null) {
        clearTimeout(L.current);
        L.current = null;
      }
    };
    let n = () => {
      L.current = null;
      if (f.current === "page") {
        c.current.cancelDrag();
        i(k.current.x, k.current.y);
      }
    };
    let i = (e, t) => {
      M.current = "off";
      D();
      f.current = "pan";
      C.current = {
        x: e,
        y: t
      };
      E.current = {
        zoom: m.current,
        panX: g.current.x,
        panY: g.current.y
      };
      O();
    };
    let l = e => {
      var i;
      var l;
      let o;
      let s = e.touches;
      if (s.length >= 2) {
        r();
        if (f.current === "page") {
          c.current.cancelDrag();
        }
        B(s, e.timeStamp);
        e.preventDefault();
        return;
      }
      let p = s[0];
      if (!p || (i = p.clientX, l = p.clientY, o = document.elementFromPoint(i, l), !o?.closest(u.hitSelector)) || (0, el.s)() != null) {
        f.current = "idle";
        return;
      }
      R.current = {
        x: p.clientX,
        y: p.clientY,
        t: e.timeStamp
      };
      k.current = {
        x: p.clientX,
        y: p.clientY
      };
      r();
      O();
      I.current.t = e.timeStamp;
      I.current.lastX = p.clientX;
      I.current.lastY = p.clientY;
      if (rB()) {
        f.current = "pending";
        return;
      }
      f.current = "page";
      L.current = setTimeout(n, a.LOOK_INSIDE_READ_PAGE_HOLD_MS);
      if (d.current) {
        c.current.onPointerDown(t(p.clientX, p.clientY, e.timeStamp));
      }
    };
    let o = e => {
      let r = e.touches;
      if (r.length >= 2) {
        e.preventDefault();
        if (f.current !== "pinch") {
          if (f.current === "page") {
            c.current.cancelDrag();
          }
          B(r, e.timeStamp);
          return;
        }
        let t = r[0];
        let n = r[1];
        if (!t || !n) {
          return;
        }
        let i = Math.max(1, Math.hypot(n.clientX - t.clientX, n.clientY - t.clientY));
        let l = (t.clientX + n.clientX) / 2;
        let o = (t.clientY + n.clientY) / 2;
        let s = E.current;
        let d = P.current;
        m.current = s.zoom * (i / d.startDist);
        let p = rA(m.current, a.LOOK_INSIDE_READ_ZOOM_MIN, rW(u), a.LOOK_INSIDE_READ_ZOOM_RUBBER);
        let h = _();
        let x = (d.startCx - h.x - s.panX) / Math.max(0.0001, s.zoom);
        let v = (d.startCy - h.y - s.panY) / Math.max(0.0001, s.zoom);
        g.current = {
          x: l - h.x - x * p,
          y: o - h.y - v * p
        };
        F();
        A(l, o, e.timeStamp, m.current);
        return;
      }
      let n = f.current;
      if (n !== "pending" && n !== "page" && n !== "pan") {
        return;
      }
      let l = r[0];
      if (!l) {
        return;
      }
      e.preventDefault();
      k.current = {
        x: l.clientX,
        y: l.clientY
      };
      A(l.clientX, l.clientY, e.timeStamp, null);
      if (n === "pending") {
        ((e, r, n) => {
          let l = R.current;
          let o = e - l.x;
          let s = r - l.y;
          if (!(Math.hypot(o, s) < a.LOOK_INSIDE_READ_DRAG_SLOP_PX)) {
            if (Math.abs(o) >= Math.abs(s) && d.current) {
              let i = (() => {
                let e = rH(u, rO(m.current, a.LOOK_INSIDE_READ_ZOOM_MIN, rW(u)));
                if (!e || e.bounds.maxX - e.bounds.minX < 1) {
                  return {
                    left: true,
                    right: true
                  };
                }
                if (e.snap) {
                  return {
                    left: y.current === "left",
                    right: y.current === "right"
                  };
                }
                let t = u.panRef.current.x;
                return {
                  left: t >= e.bounds.maxX - a.LOOK_INSIDE_READ_EDGE_TOLERANCE_PX,
                  right: t <= e.bounds.minX + a.LOOK_INSIDE_READ_EDGE_TOLERANCE_PX
                };
              })();
              let s = o > 0 ? i.left ? "left" : null : i.right ? "right" : null;
              if (s && (c.current.onPointerDown(t(l.x, l.y, l.t), s), c.current.isDragging)) {
                f.current = "page";
                c.current.onPointerMove(t(e, r, n));
                return;
              }
            }
            i(e, r);
          }
        })(l.clientX, l.clientY, e.timeStamp);
        return;
      }
      if (n === "page") {
        c.current.onPointerMove(t(l.clientX, l.clientY, e.timeStamp));
        return;
      }
      let o = E.current;
      g.current = {
        x: o.panX + (l.clientX - C.current.x),
        y: o.panY + (l.clientY - C.current.y)
      };
      F();
    };
    let s = e => {
      let n = e.touches.length;
      let a = f.current;
      if (a === "pinch") {
        if (n >= 2) {
          B(e.touches, e.timeStamp);
          return;
        } else {
          f.current = "idle";
          j();
          return;
        }
      }
      if (!(n > 0)) {
        if (a === "pending") {
          f.current = "idle";
          if (d.current) {
            let r = R.current;
            if (h.current?.(r.x, r.y)) {
              return;
            }
            c.current.onPointerDown(t(r.x, r.y, r.t));
            c.current.onPointerUp(e);
          }
          return;
        }
        if (a === "page") {
          r();
          f.current = "idle";
          c.current.onPointerUp(e);
          return;
        }
        if (a === "pan") {
          f.current = "idle";
          j();
          return;
        }
      }
    };
    let p = () => {
      let e = f.current;
      r();
      f.current = "idle";
      if (e === "page") {
        c.current.cancelDrag();
      } else if (e === "pan" || e === "pinch") {
        j();
      }
    };
    let x = e => e.preventDefault();
    window.addEventListener("touchstart", l, {
      passive: false
    });
    window.addEventListener("touchmove", o, {
      passive: false
    });
    window.addEventListener("touchend", s, {
      passive: false
    });
    window.addEventListener("touchcancel", p, {
      passive: false
    });
    document.addEventListener("gesturestart", x, {
      passive: false
    });
    document.addEventListener("gesturechange", x, {
      passive: false
    });
    document.addEventListener("gestureend", x, {
      passive: false
    });
    return () => {
      window.removeEventListener("touchstart", l);
      window.removeEventListener("touchmove", o);
      window.removeEventListener("touchend", s);
      window.removeEventListener("touchcancel", p);
      document.removeEventListener("gesturestart", x);
      document.removeEventListener("gesturechange", x);
      document.removeEventListener("gestureend", x);
      r();
      if (f.current === "page") {
        c.current.cancelDrag();
      }
      f.current = "idle";
    };
  }, [e, _, B, F, j, O, D, A, u]);
  (0, r.useEffect)(() => {
    if (!e) {
      return;
    }
    let t = 0;
    let r = performance.now();
    let n = rB();
    let l = () => {
      let e;
      let o = performance.now();
      let s = Math.min(0.05, Math.max(0.0001, (o - r) / 1000));
      r = o;
      t = requestAnimationFrame(l);
      rY(u, f.current, y.current);
      let c = rB();
      if (c !== n) {
        n = c;
        u.memory.framedFitZoom = null;
        u.memory.readExitProg = null;
        m.current = 1;
        g.current = {
          x: 0,
          y: 0
        };
        y.current = "left";
        b.current = true;
        w.current = false;
        M.current = "off";
      }
      if (u.memory.readExitProg == null && !a.homeLookInsideActiveLiveRef.current && !!(u.appliedRef.current.openP >= 0.999) && !tS.R.current) {
        u.memory.readExitProg = a.detailPraiseExitProgressLiveRef.current;
      }
      let d = u.viewSideRef;
      if (d) {
        if (c) {
          let e = rH(u, u.zoomRef.current);
          if (e) {
            let t = e.bounds.maxX - e.bounds.minX;
            d.current = t < 1 ? 0 : rO(1 - (u.panRef.current.x - e.bounds.minX) * 2 / t, -1, 1);
          } else if (d.current === null) {
            d.current = 0;
          }
        } else {
          d.current = null;
        }
      }
      if (f.current === "pan" || f.current === "pinch") {
        x.current = 0;
        v.current = {
          x: 0,
          y: 0
        };
        return;
      }
      let h = Math.sqrt(a.LOOK_INSIDE_READ_SPRING_STIFFNESS);
      let R = (e, t, r) => {
        let n = -a.LOOK_INSIDE_READ_SPRING_STIFFNESS * (e - t) - a.LOOK_INSIDE_READ_SPRING_DAMPING * 2 * h * r;
        let i = r + n * s;
        return {
          value: e + i * s,
          vel: i
        };
      };
      let k = u.zoomRef.current;
      let E = u.panRef.current;
      let C = g.current.x;
      let P = g.current.y;
      if (c) {
        let t = rH(u, null);
        if (t && b.current) {
          m.current = t.fitZoom;
          u.memory.framedFitZoom = t.fitZoom;
        }
        e = rO(m.current, a.LOOK_INSIDE_READ_ZOOM_MIN, rW(u));
        let r = t ? rH(u, e) : null;
        if (r) {
          let e = r.bounds;
          C = r.snap ? y.current === "left" ? e.maxX : e.minX : rO(C, e.minX, e.maxX);
          if (!w.current) {
            P = rO(P, e.minY, e.maxY);
          }
          g.current = {
            x: C,
            y: P
          };
        }
        let n = u.appliedRef.current.openP;
        if (M.current === "armed") {
          if (n >= 0.999) {
            M.current = "off";
          } else if (r) {
            M.current = "tracking";
            S.current = {
              t: o,
              zoom: k,
              panX: E.x,
              panY: E.y
            };
          }
        }
        if (M.current === "tracking") {
          let t = S.current;
          let i = rO((o - t.t) / a.LOOK_INSIDE_READ_OPEN_TRACK_RAMP_MS, 0, 1);
          let l = i * i * (3 - i * 2);
          if (n >= 0.999 && l >= 1) {
            M.current = "off";
            x.current = 0;
            v.current = {
              x: 0,
              y: 0
            };
          } else {
            let n = rH(u, e, window.innerWidth / 2 + u.memory.settledGutterPageFrac[rX()] * (r?.pageW ?? 0));
            if (n) {
              let r = y.current === "left" ? n.bounds.maxX : n.bounds.minX;
              u.zoomRef.current = t.zoom + (e - t.zoom) * l;
              u.panRef.current = {
                x: t.panX + (r - t.panX) * l,
                y: t.panY + (P - t.panY) * l
              };
              w.current = false;
              p.current?.();
            }
            return;
          }
        }
      } else {
        e = rO(m.current, a.LOOK_INSIDE_READ_ZOOM_MIN, a.LOOK_INSIDE_READ_ZOOM_MAX);
        let t = rD(i.current, E.x, E.y);
        if (t) {
          C = rO(C, t.minX, t.maxX);
          P = rO(P, t.minY, t.maxY);
        }
      }
      if (Math.abs(k - e) < 0.0001 && Math.abs(x.current) < 0.001 && Math.abs(E.x - C) < 0.05 && Math.abs(v.current.x) < 0.5 && Math.abs(E.y - P) < 0.05 && Math.abs(v.current.y) < 0.5) {
        if (!w.current) {
          w.current = true;
          let t = u.frameRef.current;
          let r = u.appliedRef.current;
          if (c && t && t.pageW > 1 && r.openP >= 0.999 && !rN(u)) {
            u.memory.settledGutterPageFrac[rX()] = (t.spineX - r.panX - window.innerWidth / 2) / t.pageW;
          }
          u.zoomRef.current = e;
          u.panRef.current = {
            x: C,
            y: P
          };
          m.current = e;
          g.current = {
            x: C,
            y: P
          };
          p.current?.();
        }
        x.current = 0;
        v.current = {
          x: 0,
          y: 0
        };
        return;
      }
      w.current = false;
      let L = R(k, e, x.current);
      let I = R(E.x, C, v.current.x);
      let _ = R(E.y, P, v.current.y);
      u.zoomRef.current = L.value;
      u.panRef.current = {
        x: I.value,
        y: _.value
      };
      x.current = L.vel;
      v.current = {
        x: I.vel,
        y: _.vel
      };
      p.current?.();
    };
    t = requestAnimationFrame(l);
    return () => {
      cancelAnimationFrame(t);
      if (u.viewSideRef) {
        u.viewSideRef.current = null;
      }
    };
  }, [e, i, u]);
  let z = (0, r.useRef)(null);
  (0, r.useEffect)(() => {
    if (e) {
      u.memory.framedFitZoom = null;
      u.memory.readExitProg = null;
      m.current = 1;
      g.current = {
        x: 0,
        y: 0
      };
      y.current = "left";
      b.current = true;
      w.current = false;
      M.current = "armed";
      return;
    }
    z.current = setTimeout(() => {
      z.current = null;
      T();
    }, a.LOOK_INSIDE_CLOSE_MS + 250);
    return () => {
      if (z.current !== null) {
        clearTimeout(z.current);
      }
      z.current = null;
    };
  }, [e, T, u]);
  return {
    resetRead: T
  };
};
var rV = a;
let r$ = {
  current: {
    enabled: false,
    pinned: false,
    x: 0.5,
    y: 0.5,
    targetX: 0.5,
    targetY: 0.5
  }
};
let rG = {
  magnification: 0.308,
  radius: 0.31,
  edgeFalloff: 0.022,
  barrelStrength: -0.57,
  ringRadius: 0.31,
  ringThickness: 0.006,
  ringOpacity: 1
};
function rK() {
  return window.innerWidth / Math.max(1, window.innerHeight);
}
let rZ = false;
let rq = 0;
let rQ = 0;
function rJ(e) {
  let t = r$.current;
  let r = rQ ? Math.min(0.05, (e - rQ) / 1000) : 0.016;
  rQ = e;
  let n = 1 - Math.exp(r * -22);
  t.x += (t.targetX - t.x) * n;
  t.y += (t.targetY - t.y) * n;
  let a = Math.abs(t.targetX - t.x) < 0.0001 && Math.abs(t.targetY - t.y) < 0.0001;
  if (t.enabled || !a) {
    rq = requestAnimationFrame(rJ);
  } else {
    rq = 0;
    rQ = 0;
  }
}
let r0 = false;
let r1 = false;
let r2 = 0;
let r5 = 0;
let r4 = 0;
let r3 = false;
let r8 = 0;
let r6 = 0;
let r7 = 0;
let r9 = null;
function ne(e, t) {
  var r;
  var n;
  let a;
  let i = r$.current;
  return !!i.enabled && !!i.pinned && (r = e / (window.innerWidth || 1), n = 1 - t / (window.innerHeight || 1), Math.hypot((r - (a = r$.current).x) * rK(), n - a.y) <= rG.radius + 0.02);
}
let nt = null;
let nr = false;
const _x40 = rG;
const _x41 = 0.8580000000000001;
const _x42 = function () {
  if (!rZ) {
    rZ = true;
    window.addEventListener("pointermove", e => {
      let t = r$.current;
      if (t.pinned) {
        return;
      }
      let r = window.innerWidth || 1;
      let n = window.innerHeight || 1;
      t.targetX = e.clientX / r;
      t.targetY = 1 - e.clientY / n;
      if (t.enabled) {
        if (!rq) {
          rQ = 0;
          rq = requestAnimationFrame(rJ);
        }
      } else {
        t.x = t.targetX;
        t.y = t.targetY;
      }
    }, {
      passive: true
    });
  }
};
const _x43 = function () {
  if (r0) {
    return;
  }
  r0 = true;
  let e = e => {
    r1 = false;
    if (e.touches.length !== 1) {
      return;
    }
    let t = e.touches[0];
    if (!ne(t.clientX, t.clientY)) {
      return;
    }
    let r = performance.now();
    if (r7 && r - r7 <= 320 && Math.hypot(t.clientX - r8, t.clientY - r6) <= 44) {
      r7 = 0;
      if (e.cancelable) {
        e.preventDefault();
      }
      r9?.();
      return;
    }
    r1 = true;
    r2 = t.clientX;
    r5 = t.clientY;
    r4 = r;
    r3 = false;
  };
  let t = () => {
    if (r1 && !r3 && performance.now() - r4 <= 260) {
      r8 = r2;
      r6 = r5;
      r7 = performance.now();
    } else {
      r7 = 0;
    }
    r1 = false;
  };
  nt = e;
  window.addEventListener("touchstart", e, {
    passive: true
  });
  window.addEventListener("touchmove", e => {
    if (!r1) {
      return;
    }
    let t = e.touches[0];
    if (t && !r3 && Math.hypot(t.clientX - r2, t.clientY - r5) > 12) {
      r3 = true;
    }
  }, {
    passive: true
  });
  window.addEventListener("touchend", t, {
    passive: true
  });
  window.addEventListener("touchcancel", t, {
    passive: true
  });
};
const _x44 = r$;
const _x45 = rK;
const _x46 = ne;
const _x47 = function (e) {
  r9 = e;
};
const _x48 = function (e) {
  if (e !== nr && nt) {
    nr = e;
    window.removeEventListener("touchstart", nt);
    window.addEventListener("touchstart", nt, {
      passive: !e
    });
  }
};
let nn = Math.PI * 0.5;
let na = Math.PI * 2;
let ni = Math.PI / 2;
let {
  PI: nl
} = Math;
let no = {
  current: null
};
function ns(e, t) {
  let r = t - e;
  while (r > nl) {
    r -= na;
  }
  while (r < -nl) {
    r += na;
  }
  return r;
}
let nu = {
  x: 0,
  y: -nn
};
const _x49 = ({
  isActive: e,
  bookId: t,
  initialRotation: n = {
    x: 0,
    y: -nn
  },
  onRotationChange: a,
  velocityRef: i,
  visibleVelocityRef: l,
  coverBoneLagRadRef: o,
  invertBackCoverFlapLimit: s = rV.BACK_COVER_FLAP_LIMIT_INVERT,
  backCoverFlapBackMaxRad: u = rV.COVER_FLAP_OPEN_MAX_RAD,
  coverFlapStackCoupleRef: c,
  containerRef: d
}) => {
  let p = (0, r.useRef)(false);
  let h = (0, r.useRef)(false);
  let f = (0, r.useRef)(false);
  let m = (0, r.useRef)({
    ...n
  });
  let g = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let x = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let v = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let y = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let b = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let w = (0, r.useRef)(false);
  let M = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let S = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let R = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let k = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let E = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let C = (0, r.useRef)({
    x: 0,
    y: 0
  });
  let P = (0, r.useRef)({
    front: 0,
    back: 0
  });
  let L = (0, r.useRef)(performance.now() / 1000);
  let I = (0, r.useRef)(1);
  let [_] = (0, r.useState)(() => ({
    x: (0, e6.f)(),
    y: (0, e6.f)()
  }));
  let F = (0, r.useRef)({
    front: {
      prev: 0,
      wasOpen: false,
      closeRate: 0
    },
    back: {
      prev: 0,
      wasOpen: false,
      closeRate: 0
    }
  });
  let j = (0, r.useRef)({
    active: false,
    checked: false,
    startX: 0,
    targetX: 0,
    startTime: 0
  });
  let T = (0, r.useRef)(null);
  let A = (0, r.useRef)(a);
  let O = (0, r.useRef)(n);
  let D = (0, r.useRef)({
    ...n,
    seq: 0
  });
  let [B, z] = (0, r.useState)({
    ...n
  });
  let [N, H] = (0, r.useState)(false);
  let [X, W] = (0, r.useState)(false);
  (0, r.useEffect)(() => {
    A.current = a;
  }, [a]);
  (0, r.useEffect)(() => {
    O.current = n;
  }, [n.x, n.y]);
  let U = (0, r.useCallback)(() => {
    let e = D.current;
    e.x = m.current.x + x.current.x;
    e.y = m.current.y + x.current.y;
    let t = {
      x: (m.current.x + x.current.x) % na,
      y: (m.current.y + x.current.y) % na
    };
    A.current?.(t);
    z(t);
  }, []);
  let Y = (0, r.useCallback)(e => {
    var t;
    var r;
    var n;
    var a;
    x.current = {
      x: 0,
      y: 0
    };
    v.current = {
      x: 0,
      y: 0
    };
    g.current = {
      x: 0,
      y: 0
    };
    m.current = {
      x: (t = e.x, (r = m.current.x) + ns(r, t)),
      y: (n = e.y, (a = m.current.y) + ns(a, n))
    };
    E.current = {
      ...m.current
    };
    k.current = {
      ...m.current
    };
    S.current = {
      x: m.current.x,
      y: nn + m.current.y
    };
    R.current = {
      x: 0,
      y: 0
    };
    D.current.seq += 1;
    U();
  }, [U]);
  (0, r.useEffect)(() => {
    p.current = false;
    h.current = false;
    f.current = false;
    g.current = {
      x: 0,
      y: 0
    };
    m.current = {
      ...nu
    };
    S.current = {
      x: 0,
      y: 0
    };
    R.current = {
      x: 0,
      y: 0
    };
    x.current = {
      x: 0,
      y: 0
    };
    v.current = {
      x: 0,
      y: 0
    };
    k.current = {
      ...nu
    };
    E.current = {
      ...nu
    };
    y.current = {
      x: 0,
      y: 0
    };
    b.current = {
      x: 0,
      y: 0
    };
    j.current.active = false;
    T.current = null;
    w.current = false;
    L.current = performance.now() / 1000;
    D.current = {
      ...nu,
      seq: D.current.seq + 1
    };
    z({
      ...nu
    });
    H(false);
    W(false);
    if (o) {
      let e = o.current;
      e.front = 0;
      e.back = 0;
    }
    C.current = {
      x: 0,
      y: 0
    };
    P.current = {
      front: 0,
      back: 0
    };
    if (c) {
      c.current = false;
    }
  }, [t, o, c]);
  (0, r.useEffect)(() => {
    let t;
    let r = () => {
      let n = false;
      let a = performance.now() / 1000;
      let d = Math.min(0.1, a - L.current);
      L.current = a;
      let y = g.current;
      let b = Math.abs(y.x) + Math.abs(y.y);
      if (e && b > 0.001 && !p.current && !f.current) {
        h.current = true;
        m.current.x += y.x;
        m.current.y += y.y;
        S.current = {
          x: m.current.x,
          y: nn + m.current.y
        };
        R.current = {
          x: 0,
          y: 0
        };
        g.current = {
          x: y.x * 0.95,
          y: y.y * 0.95
        };
        n = true;
      } else if (b <= 0.001) {
        h.current &&= false;
        g.current = {
          x: 0,
          y: 0
        };
      }
      let w = j.current;
      let M = performance.now();
      if (e && w.active && !w.checked && !p.current && M >= w.startTime) {
        w.checked = true;
        w.startX = m.current.x;
        if (Math.abs(ns(w.targetX, w.startX)) <= (w.touch ? 0.01 : ni)) {
          w.active = false;
        }
      }
      if (e && w.active && w.checked && !p.current) {
        let e = Math.min(1, (M - w.startTime) / ((w.touch ? 2.5 : 5) * 1000));
        let t = 1 - Math.pow(1 - e * e * e * e * e, d * 60);
        let r = m.current.x;
        let a = r + ns(r, w.targetX);
        m.current.x = r + (a - r) * t;
        S.current.x = m.current.x;
        n = true;
        if (e >= 1) {
          w.active = false;
          g.current.x = 0;
        }
      }
      if (i && d > 0) {
        let e = m.current;
        let t = E.current;
        let r = ns(t.x, e.x) / d;
        let n = ns(t.y, e.y) / d;
        Object.assign(i.current, {
          x: r,
          y: n
        });
        E.current = {
          ...e
        };
        let a = l ? l.current.x : r;
        let o = l ? l.current.y : n;
        let s = C.current;
        let u = 1 - Math.exp(d * -11);
        s.x += (a - s.x) * u;
        s.y += (o - s.y) * u;
      }
      if (o) {
        if (e && i) {
          let e = C.current;
          if (!p.current && Math.hypot(e.x, e.y) < 0.042) {
            e.x = 0;
            e.y = 0;
          }
          let t = rV.coverShelfFlapInteractionTuneRef.current;
          let r = Math.max(0.05, t.gainMul);
          let n = Math.max(0.05, t.smoothMul);
          let a = Math.max(Number.EPSILON, Math.min(u, Math.max(Number.EPSILON, t.maxOpenRad)));
          let i = r * 0.037;
          let l = (e.x + e.y) * 0.5;
          let h = l;
          if (s) {
            h = -h;
          }
          let m = Math.hypot(e.x, e.y);
          let g = a * 0.35;
          let x = e => Math.max(-g, Math.min(g, e));
          let v = x(i * l);
          let y = x(i * h * rV.BACK_COVER_FLAP_MAGNITUDE_MUL);
          let w = p.current || f.current || b > 0.001 || m > 0.028;
          if (c) {
            c.current = w;
          }
          let M = {
            front: w ? v : 0,
            back: w ? y : 0
          };
          let S = o.current;
          let R = P.current;
          let k = n * 20 * 2;
          let E = Math.exp(-k * d);
          for (let e of ["front", "back"]) {
            let t = S[e] - M[e];
            let r = R[e];
            let n = r + k * t;
            let i = M[e] + (t + n * d) * E;
            let l = (r - k * n * d) * E;
            if (i <= 0 || !w && i < 0.0001) {
              i = 0;
              l = Math.max(0, l);
            } else if (i >= a) {
              i = a;
              l = Math.min(0, l);
            }
            S[e] = i;
            R[e] = l;
          }
          let L = -1;
          for (let e of ["front", "back"]) {
            let t = F.current[e];
            let r = S[e];
            let n = t.prev - r;
            if (n > 0) {
              let e = d > 0 ? n / d / a : 0;
              t.closeRate = Math.max(t.closeRate, e);
            } else if (n < -(a * 0.002)) {
              t.closeRate = 0;
            }
            if (r < a * 0.03) {
              if (t.wasOpen) {
                L = Math.max(L, Math.min(1, t.closeRate / 20));
              }
              t.wasOpen = false;
              t.closeRate = 0;
            } else {
              t.wasOpen = true;
            }
            t.prev = r;
          }
          if (L >= 0) {
            (0, V.t)(L);
          }
        } else {
          let e = o.current;
          e.front = 0;
          e.back = 0;
          C.current = {
            x: 0,
            y: 0
          };
          P.current = {
            front: 0,
            back: 0
          };
          if (c) {
            c.current = false;
          }
          for (let t of Object.values(F.current)) {
            Object.assign(t, {
              prev: 0,
              wasOpen: false,
              closeRate: 0
            });
          }
        }
      } else if (c) {
        c.current = false;
      }
      if (!p.current) {
        let e = x.current.x;
        let t = x.current.y;
        v.current.x *= 0.9;
        v.current.y *= 0.9;
        if (Math.abs(v.current.x) < 0.0001) {
          v.current.x = 0;
        }
        if (Math.abs(v.current.y) < 0.0001) {
          v.current.y = 0;
        }
        x.current.x += (v.current.x - x.current.x) * 0.22;
        x.current.y += (v.current.y - x.current.y) * 0.22;
        if (Math.abs(x.current.x) < 0.0001) {
          x.current.x = 0;
        }
        if (Math.abs(x.current.y) < 0.0001) {
          x.current.y = 0;
        }
        if (Math.abs(e - x.current.x) > 0.00001 || Math.abs(t - x.current.y) > 0.00001) {
          n = true;
        }
      }
      if (n) {
        U();
      }
      t = requestAnimationFrame(r);
    };
    t = requestAnimationFrame(r);
    return () => cancelAnimationFrame(t);
  }, [U, e, i, l, o, c, s, u]);
  (0, r.useEffect)(() => {
    if (!e) {
      return;
    }
    let t = 0.01125;
    let r = false;
    let n = e => {
      let n = d.current;
      if (!n) {
        return;
      }
      let a = n.getBoundingClientRect();
      let i = a.width / 2;
      let l = a.height / 2;
      y.current = {
        x: e.clientX - a.left - i,
        y: e.clientY - a.top - l
      };
      if (h.current && !p.current) {
        return;
      }
      if (!p.current) {
        if (!w.current) {
          b.current = {
            ...y.current
          };
          w.current = true;
          return;
        }
        b.current = {
          ...y.current
        };
        return;
      }
      if (Math.hypot(y.current.x - M.current.x, y.current.y - M.current.y) >= 5) {
        W(e => e || true);
      }
      let o = "pointerType" in e && e.pointerType === "touch";
      let s = (o ? 1 : 0.75) * 0.01125;
      t = s;
      r = o;
      let u = s * I.current;
      _.x.add(y.current.x, e.timeStamp);
      _.y.add(y.current.y, e.timeStamp);
      let c = o ? m.current.x : (y.current.y - M.current.y) * s + S.current.x + R.current.x;
      let f = -nn + (y.current.x - M.current.x) * u + S.current.y + R.current.y;
      k.current = {
        ...m.current
      };
      m.current = {
        x: c,
        y: f
      };
      b.current = {
        ...y.current
      };
      U();
    };
    let a = e => {
      if (!p.current) {
        return;
      }
      p.current = false;
      H(false);
      W(false);
      let n = e?.timeStamp ?? performance.now();
      let a = t;
      let i = r ? 0 : _.y.release(n) * a / 60;
      let l = _.x.release(n) * a * I.current / 60;
      let o = Math.hypot(i, l);
      if (o > 0.42 && o > 0) {
        let e = 0.42 / o;
        i *= e;
        l *= e;
      }
      g.current = {
        x: i,
        y: l
      };
      if (o <= 0.001) {
        g.current = {
          x: 0,
          y: 0
        };
        C.current = {
          x: 0,
          y: 0
        };
        if (c) {
          c.current = false;
        }
      }
      j.current = {
        active: true,
        checked: false,
        startX: m.current.x,
        targetX: nu.x,
        startTime: performance.now() + (r ? 0.6 : 2) * 1000,
        touch: r
      };
      x.current = {
        x: 0,
        y: 0
      };
      v.current = {
        x: 0,
        y: 0
      };
      U();
      R.current = {
        x: 0,
        y: 0
      };
      S.current = {
        x: 0,
        y: 0
      };
      M.current = {
        ...y.current
      };
      b.current = {
        ...y.current
      };
      w.current = true;
    };
    let i = () => {
      let e = T.current;
      T.current = null;
      if (e?.rotated) {
        j.current = {
          active: true,
          checked: false,
          startX: m.current.x,
          targetX: nu.x,
          startTime: performance.now() + 600,
          touch: true
        };
      }
    };
    let l = t => {
      let r = T.current;
      if (!r || !e) {
        return;
      }
      if (t.touches.length !== 1) {
        i();
        return;
      }
      let n = t.touches[0];
      if (!n) {
        return;
      }
      let a = r.prev;
      r.prev = {
        x: n.clientX,
        y: n.clientY
      };
      if (!a) {
        r.originX = n.clientX;
        return;
      }
      let l = n.clientX - a.x;
      let o = n.clientY - a.y;
      if (l === 0 && o === 0) {
        return;
      }
      if (!r.pitchArmed && Math.abs(n.clientX - r.originX) >= 10) {
        r.pitchArmed = true;
      }
      let s = r.pitchArmed ? o * 0.01125 * 0.5 : 0;
      let u = p.current ? 0 : l * 0.01125 * I.current;
      if (s !== 0 || u !== 0) {
        j.current.active = false;
        g.current = {
          x: 0,
          y: 0
        };
        h.current = false;
        k.current = {
          ...m.current
        };
        m.current = {
          x: m.current.x + s,
          y: m.current.y + u
        };
        r.rotated = true;
        U();
      }
    };
    let o = () => {
      if (document.hidden) {
        a();
        i();
      }
    };
    window.addEventListener("pointermove", n);
    window.addEventListener("pointerup", a);
    window.addEventListener("pointercancel", a);
    window.addEventListener("blur", a);
    document.addEventListener("visibilitychange", o);
    window.addEventListener("touchmove", l, {
      passive: true
    });
    window.addEventListener("touchend", i);
    window.addEventListener("touchcancel", i);
    window.addEventListener("blur", i);
    return () => {
      window.removeEventListener("pointermove", n);
      window.removeEventListener("pointerup", a);
      window.removeEventListener("pointercancel", a);
      window.removeEventListener("blur", a);
      document.removeEventListener("visibilitychange", o);
      window.removeEventListener("touchmove", l);
      window.removeEventListener("touchend", i);
      window.removeEventListener("touchcancel", i);
      window.removeEventListener("blur", i);
      T.current = null;
    };
  }, [d, U, e, o, c]);
  (0, r.useEffect)(() => {
    if (!e) {
      return;
    }
    let t = {
      begin: () => {
        if (p.current) {
          return;
        }
        f.current = true;
        h.current = false;
        g.current = {
          x: 0,
          y: 0
        };
        x.current = {
          x: 0,
          y: 0
        };
        v.current = {
          x: 0,
          y: 0
        };
        let e = Math.abs(m.current.x) % na;
        I.current = e > nn && e < na - nn ? -1 : 1;
      },
      move: e => {
        if (f.current) {
          m.current = {
            x: m.current.x,
            y: m.current.y + e * 0.01125 * I.current
          };
          S.current = {
            x: m.current.x,
            y: nn + m.current.y
          };
          R.current = {
            x: 0,
            y: 0
          };
          U();
        }
      },
      end: e => {
        if (f.current) {
          f.current = false;
          g.current = {
            x: 0,
            y: Math.max(-0.42, Math.min(0.42, e * 0.01125 * I.current / 60))
          };
        }
      }
    };
    no.current = t;
    let r = (0, e6.f)();
    let n = null;
    let a = e => {
      if (n?.held) {
        t.end(e);
      }
      n = null;
    };
    let i = e => {
      a(0);
      if (e.touches.length !== 1 || T.current || tm() !== "featured") {
        return;
      }
      let t = e.touches[0];
      if (!!t && !ne(t.clientX, t.clientY)) {
        n = {
          id: t.identifier,
          startX: t.clientX,
          startY: t.clientY,
          lastX: t.clientX,
          held: false
        };
      }
    };
    let l = e => {
      if (!n) {
        return;
      }
      let i = e.touches.length === 1 ? e.touches[0] : null;
      if (!i || i.identifier !== n.id) {
        a(0);
        return;
      }
      if (!n.held) {
        let a = Math.abs(i.clientX - n.startX);
        let l = Math.abs(i.clientY - n.startY);
        if (Math.max(a, l) < 10) {
          return;
        }
        if (l > a * 0.25 || T.current || rV.spineTouchGestureLiveRef.current.tracking || (t.begin(), !f.current)) {
          n = null;
          return;
        }
        n.held = true;
        n.lastX = i.clientX;
        r.reset(i.clientX, e.timeStamp);
        return;
      }
      t.move(i.clientX - n.lastX);
      n.lastX = i.clientX;
      r.add(i.clientX, e.timeStamp);
    };
    let o = e => {
      if (!(e.touches.length > 0)) {
        a(e.type === "touchcancel" ? 0 : r.release(e.timeStamp));
      }
    };
    window.addEventListener("touchstart", i, {
      passive: true
    });
    window.addEventListener("touchmove", l, {
      passive: true
    });
    window.addEventListener("touchend", o, {
      passive: true
    });
    window.addEventListener("touchcancel", o, {
      passive: true
    });
    return () => {
      window.removeEventListener("touchstart", i);
      window.removeEventListener("touchmove", l);
      window.removeEventListener("touchend", o);
      window.removeEventListener("touchcancel", o);
      f.current = false;
      if (no.current === t) {
        no.current = null;
      }
    };
  }, [e, U]);
  return {
    rotation: B,
    isDragging: N,
    isBookDrag: X,
    spinTargetRef: D,
    commitBookRotation: Y,
    handlers: {
      onMouseDown: (0, r.useCallback)(t => {
        if (!e || ne(t.clientX, t.clientY)) {
          return;
        }
        let r = d.current;
        if (!r) {
          return;
        }
        p.current = true;
        h.current = false;
        f.current = false;
        H(true);
        W(false);
        g.current = {
          x: 0,
          y: 0
        };
        j.current.active = false;
        x.current = {
          x: 0,
          y: 0
        };
        v.current = {
          x: 0,
          y: 0
        };
        let n = Math.abs(m.current.x) % na;
        I.current = n > nn && n < na - nn ? -1 : 1;
        let a = r.getBoundingClientRect();
        let i = a.width / 2;
        let l = a.height / 2;
        M.current = {
          x: t.clientX - a.left - i,
          y: t.clientY - a.top - l
        };
        y.current = {
          ...M.current
        };
        b.current = {
          ...M.current
        };
        w.current = true;
        _.x.reset(M.current.x, t.timeStamp);
        _.y.reset(M.current.y, t.timeStamp);
        S.current = {
          x: m.current.x,
          y: nn + m.current.y
        };
        R.current = {
          x: 0,
          y: 0
        };
        T.current = "pointerType" in t && t.pointerType === "touch" ? {
          prev: null,
          originX: 0,
          rotated: false,
          pitchArmed: false
        } : null;
      }, [e, d, _])
    }
  };
};

export function m91519$(name) {
  switch (name) {
    case "f":
      return _x;
  }
  return undefined;
}

export const m91519 = __ns(m91519$);

export function m75015$(name) {
  switch (name) {
    case "f":
      return _x2;
    case "S":
      return _x3;
    case "G":
      return _x4;
  }
  return undefined;
}

export const m75015 = __ns(m75015$);

export function m43261$(name) {
  switch (name) {
    case "f":
      return _x5;
  }
  return undefined;
}

export const m43261 = __ns(m43261$);

export function m8824$(name) {
  switch (name) {
    case "f":
      return _x6;
  }
  return undefined;
}

export const m8824 = __ns(m8824$);

export function m21344$(name) {
  switch (name) {
    case "x":
      return _x7;
    case "u":
      return _x8;
    case "T":
      return _x9;
  }
  return undefined;
}

export const m21344 = __ns(m21344$);

export function m15124$(name) {
  switch (name) {
    case "O":
      return _x0;
    case "M":
      return _x1;
  }
  return undefined;
}

export const m15124 = __ns(m15124$);

export function m11743$(name) {
  switch (name) {
    case "E":
      return _x10;
    case "D":
      return _x11;
    case "_":
      return _x12;
    case "n":
      return _x13;
    case "u":
      return _x14;
    case "e":
      return _x15;
    case "v":
      return _x16;
    case "m":
      return _x17;
  }
  return undefined;
}

export const m11743 = __ns(m11743$);

export function m99671$(name) {
  switch (name) {
    case "h":
      return _x18;
    case "F":
      return _x19;
    case "P":
      return _x20;
    case "j":
      return _x21;
  }
  return undefined;
}

export const m99671 = __ns(m99671$);

export function m7244$(name) {
  switch (name) {
    case "S":
      return _x22;
    case "D":
      return _x23;
  }
  return undefined;
}

export const m7244 = __ns(m7244$);

export function m58010$(name) {
  switch (name) {
    case "f":
      return tR.k;
  }
  return undefined;
}

export const m58010 = __ns(m58010$);

export function m22866$(name) {
  switch (name) {
    case "f":
      return _x24;
  }
  return undefined;
}

export const m22866 = __ns(m22866$);

export function m17736$(name) {
  switch (name) {
    case "D":
      return _x25;
    case "r":
      return _x26;
    case "X":
      return _x27;
    case "e":
      return _x28;
    case "t":
      return _x29;
    case "w":
      return _x30;
  }
  return undefined;
}

export const m17736 = __ns(m17736$);

export function m26221$(name) {
  switch (name) {
    case "f":
      return _x31;
  }
  return undefined;
}

export const m26221 = __ns(m26221$);

export function m72987$(name) {
  switch (name) {
    case "f":
      return _x32;
  }
  return undefined;
}

export const m72987 = __ns(m72987$);

export function m92784$(name) {
  switch (name) {
    case "f":
      return _x33;
  }
  return undefined;
}

export const m92784 = __ns(m92784$);

export function m27166$(name) {
  switch (name) {
    case "f":
      return _x34;
  }
  return undefined;
}

export const m27166 = __ns(m27166$);

export function m76857$(name) {
  switch (name) {
    case "f":
      return _x35;
  }
  return undefined;
}

export const m76857 = __ns(m76857$);

export function m23958$(name) {
  switch (name) {
    case "f":
      return _x36;
  }
  return undefined;
}

export const m23958 = __ns(m23958$);

export function m30239$(name) {
  switch (name) {
    case "f":
      return _x37;
  }
  return undefined;
}

export const m30239 = __ns(m30239$);

export function m22530$(name) {
  switch (name) {
    case "o":
      return _x38;
    case "l":
      return _x39;
  }
  return undefined;
}

export const m22530 = __ns(m22530$);

export function m84725$(name) {
  switch (name) {
    case "W":
      return _x40;
    case "V":
      return _x41;
    case "E":
      return _x42;
    case "g":
      return _x43;
    case "A":
      return _x44;
    case "d":
      return _x45;
    case "r":
      return _x46;
    case "$":
      return _x47;
    case "c":
      return _x48;
  }
  return undefined;
}

export const m84725 = __ns(m84725$);

export function m75103$(name) {
  switch (name) {
    case "f":
      return _x49;
  }
  return undefined;
}

export const m75103 = __ns(m75103$);
