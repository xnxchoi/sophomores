// @ts-nocheck -- mechanical port of stripe.press module 63320 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91398 from "react/jsx-runtime";
import * as m91788 from "react";
import * as m82936 from "../lib/r3f-use-frame";
import * as m32369 from "../lib/three-core";
import { m11566$ } from "./m11566";
import { m67291$ } from "./m67291";
import { m23736$ } from "./m23736";
import * as m50016 from "../hub";
var t = m91398;
var A = m91788;
var a = m82936;
var i = m32369;
var o = __ns(m11566$);
var r = __ns(m67291$);
var n = __ns(m23736$);
var l = m50016;
let s = 1 / 60;
let g = new i.cE(1, 0, 0);
let u = new i.cE(0, 1, 0);
let c = new i.cE(0, 0, 1);
let f = new i.as();
n.c;
const _x = ({
  restProfileRight: e,
  restNodeCount: r,
  leafCount: n,
  splitLeaf: s,
  rightLeaves: d,
  rightBottomLeaf: h,
  rightTopLeaf: I,
  leftLeaves: p,
  leftBottomLeaf: C,
  bendScale: m,
  morphFrames: B,
  openAmountRef: E,
  rightOpenAmountRef: v,
  leftOpenAmountRef: Q,
  rightCoverOpenRef: y,
  leftCoverOpenRef: w,
  leftInvertDroop: S = false,
  dropBendRef: x,
  thicknessPct: D,
  leftZShiftStacks: M = 0,
  pageWidth: b,
  pageHeight: R,
  curlStiffness: F,
  curlFrontPower: k,
  curlEndReverse: L,
  curlReversePower: U,
  fanShearGain: N,
  fanPower: P,
  curlSweepMax: _,
  curlStretchGain: T,
  thinCurlEase: G,
  foreTaperDeg: H,
  thinHeadStart: O = 0,
  thinTurnStart: q = 0,
  thinTurnEnd: Y = 1,
  thinRampStart: J = 0.5,
  thinFrontRelax: W = 0,
  poseRegistry: K,
  splitLeafRef: V,
  easedReadingPRef: X,
  xShiftThicknessMul: z,
  rightDecoyUrl: j,
  leftDecoyUrl: Z,
  pageCastShadow: $ = true,
  wireframe: ee = false,
  pageColor: et,
  edgeArtMap: eA,
  tintedLeaves: ea
}) => {
  let ei = (0, A.useRef)(null);
  let eo = (0, A.useRef)(null);
  (0, a.f)(() => {
    if (eo.current) {
      let e = eo.current;
      let t = l.lookInsideLeftFlipLiveRef.current;
      e.quaternion.identity();
      let A = (t, A, a) => {
        let i = A * Math.PI * (a ? -1 : 1) / 180;
        if (!(Math.abs(i) < 0.000001)) {
          f.setFromAxisAngle(t, i);
          e.quaternion.multiply(f);
        }
      };
      A(g, t.xDeg, t.reverseX);
      A(u, t.yDeg, t.reverseY);
      A(c, t.zDeg, t.reverseZ);
      e.scale.set(1, 1, -1);
      let a = X.current;
      e.position.set(t.offsetXPW * b * (1 - a) * z, t.offsetYPW * b, t.offsetZPW * b);
    }
    if (ei.current) {
      let e = l.lookInsideLeftFlipLiveRef.current;
      ei.current.position.x = -e.offsetXPW * b * X.current * z;
    }
  });
  return (0, t.jsxs)(t.Fragment, {
    children: [(0, t.jsx)("group", {
      ref: ei,
      children: (0, t.jsx)(o.h, {
        side: "right",
        leaves: d,
        bottomLeaf: h,
        topLeaf: I,
        leafCount: n,
        restProfile: e,
        restNodeCount: r,
        bendScale: m,
        morphFrames: B,
        openAmountRef: v ?? E,
        dropBendRef: x,
        splitLeaf: s,
        thicknessPct: D,
        leftZShiftStacks: M,
        pageWidth: b,
        pageHeight: R,
        curlStiffness: F,
        curlFrontPower: k,
        curlEndReverse: L,
        curlReversePower: U,
        fanShearGain: N,
        fanPower: P,
        curlSweepMax: _,
        curlStretchGain: T,
        thinCurlEase: G,
        foreTaperDeg: H,
        thinHeadStart: O,
        thinTurnStart: q,
        thinTurnEnd: Y,
        thinRampStart: J,
        thinFrontRelax: W,
        poseRegistry: K,
        splitLeafRef: V,
        materialSide: i.Vs,
        topFaceImageUrl: j,
        castShadow: $,
        wireframe: ee,
        pageColor: et,
        edgeArtMap: eA,
        tintedLeaves: ea,
        coverOpenRef: y
      })
    }), (0, t.jsx)("group", {
      ref: eo,
      children: (0, t.jsx)(o.h, {
        side: "right",
        leaves: p,
        bottomLeaf: C,
        topLeaf: 0,
        leafCount: n,
        restProfile: e,
        restNodeCount: r,
        bendScale: m,
        morphFrames: B,
        openAmountRef: Q ?? E,
        dropBendRef: x,
        dropBendInvert: true,
        invertDroop: S,
        splitLeaf: s,
        thicknessPct: D,
        pageWidth: b,
        pageHeight: R,
        curlStiffness: F,
        curlFrontPower: k,
        curlEndReverse: L,
        curlReversePower: U,
        fanShearGain: N,
        fanPower: P,
        curlSweepMax: _,
        curlStretchGain: T,
        thinCurlEase: G,
        foreTaperDeg: H,
        thinHeadStart: O,
        thinTurnStart: q,
        thinTurnEnd: Y,
        thinRampStart: J,
        thinFrontRelax: W,
        poseRegistry: K,
        splitLeafRef: V,
        negateBaseZ: true,
        materialSide: i.Vs,
        topFaceImageUrl: Z,
        castShadow: $,
        wireframe: ee,
        pageColor: et,
        edgeArtMap: eA,
        tintedLeaves: ea,
        coverOpenRef: w
      })
    })]
  });
};
const _x2 = function (e, t, A, a) {
  let i = {
    rightStackZ: 0,
    leftStackZ: 0,
    spineX: 0
  };
  let o = {
    ...e,
    tipFold: t,
    tipFoldFalloff: A
  };
  let n = (0, r.K)(o);
  (0, r.Q)(n, a);
  let l = a < Math.PI / 2 ? Math.PI : 0;
  for (let e = 0; e < 90; e++) {
    (0, r.P)(n, o, i, a, l, s);
  }
  return Float32Array.from(n.positions);
};

export function m63320$(name) {
  switch (name) {
    case "F":
      return _x;
    case "Y":
      return _x2;
  }
  return undefined;
}

export const m63320 = __ns(m63320$);
