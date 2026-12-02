// @ts-nocheck -- mechanical port of stripe.press module 76489 (BookStack: the canvas and its render driver),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
// lazy-exports: done
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import dynamic from "next/dynamic";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import Tempus from "tempus";
import * as THREE from "three";
import * as sceneFlags from "../scene-flags";
import * as debugScroll from "../stand-ins/debug-scroll";
import * as debugProbe from "../stand-ins/debug-probe";
import * as zineAssets from "../stand-ins/zine-assets";
import * as artifactsTuning from "../artifacts-tuning";
import * as catalogue from "../catalogue";
import * as soundBridge from "../sound-bridge";
import * as velocityTracker from "../velocity-tracker";
import * as sceneMath from "../scene-math";
import * as hub from "../hub";
import { __ns } from "./ns";
import { m11743$, m17736$, m21344$, m22530$, m22866$, m23958$, m26221$, m27166$, m30239$, m43261$, m7244$, m72987$, m75015$, m75103$, m76857$, m84725$, m8824$, m91519$, m92784$, m99671$ } from "./m91519";
import { m41585$, m76246$ } from "./m41585";
import { m1364$ } from "./m1364";
import { m17667$ } from "./m17667";
import { m79211$ } from "./m79211";
import { m92209$ } from "./m92209";
import { m3055$ } from "./m3055";
import { m19592$ } from "./m19592";
import { m64691$ } from "./m64691";
import { m48585$ } from "./m48585";
import { m94086$ } from "./m94086";
import { m82747$ } from "./m82747";
import { m10174$, m39710$, m4098$, m41524$, m43137$, m45483$, m49254$, m51449$, m5288$, m64093$, m66487$, m69905$, m70218$, m71998$, m74147$, m75747$, m7603$, m82587$, m8779$, m89978$ } from "./m10174";
import { m50883$ } from "./m50883";
import { m64284$, m99205$ } from "./m64284";
import { m2449$ } from "./m2449";
import { m72889$ } from "./m72889";
import { m60444$ } from "./m60444";
import { m98203$ } from "./m98203";
import { m88739$ } from "./m88739";
import { m97967$ } from "./m97967";
import { m36205$ } from "./m36205";
import { m68529$ } from "./m68529";
import { m63862$ } from "./m63862";
var s = __ns(m91519$);
var u = __ns(m43261$);
var c = __ns(m8824$);
var d = __ns(m41585$);
var f = __ns(m1364$);
var m = __ns(m17667$);
var g = __ns(m79211$);
var v = __ns(m21344$);
var y = __ns(m11743$);
var b = __ns(m99671$);
var w = __ns(m92209$);
var M = __ns(m3055$);
var S = __ns(m7244$);
var R = __ns(m26221$);
var k = __ns(m72987$);
var E = __ns(m92784$);
var C = __ns(m27166$);
var P = __ns(m76857$);
var L = __ns(m23958$);
var I = __ns(m75015$);
var _ = __ns(m30239$);
var F = __ns(m22530$);
var j = __ns(m19592$);
var T = __ns(m64691$);
var A = __ns(m48585$);
var D = __ns(m75103$);
var B = __ns(m94086$);
var z = __ns(m82747$);
var H = __ns(m10174$);
var X = __ns(m82587$);
var W = __ns(m22866$);
var U = __ns(m50883$);
var V = __ns(m49254$);
var $ = __ns(m39710$);
var G = __ns(m71998$);
var K = __ns(m4098$);
var Z = __ns(m69905$);
var q = __ns(m43137$);
var Q = __ns(m64284$);
var J = __ns(m99205$);
var ee = __ns(m8779$);
var et = __ns(m64093$);
var er = __ns(m5288$);
var en = __ns(m51449$);
var ea = __ns(m66487$);
var ei = __ns(m74147$);
var el = __ns(m84725$);
var eo = __ns(m75747$);
var es = __ns(m70218$);
var eu = __ns(m76246$);
var ec = __ns(m7603$);
var ed = __ns(m41524$);
var ep = __ns(m89978$);
var eh = __ns(m2449$);
var ef = __ns(m72889$);
var em = __ns(m60444$);
var eg = __ns(m98203$);
var ex = __ns(m17736$);
var ev = __ns(m88739$);
var ey = __ns(m97967$);
let CART_ZINE_QUATERNION = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (90 - z.k) * Math.PI / 180, 0)).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)));
let CART_REVEAL_RATE = 3 / hub.CART_REVEAL_RISE_S;
let ZineCopies = ({
  geometry,
  materials,
  copyRefs
}) => jsx(Fragment, {
  children: Array.from({
    length: 10
  }, (a, i) => jsx("mesh", {
    ref: e => {
      copyRefs.current[i] = e;
    },
    geometry,
    material: materials,
    castShadow: true,
    receiveShadow: true,
    visible: false
  }, i))
});
let PagedZineCopies = ({
  pages,
  geometry,
  stock,
  threadColor,
  copyRefs
}) => {
  let [frontTexture, backTexture] = (0, ef.f)([pages[0], pages[pages.length - 1]]);
  let zineMaterials = useMemo(() => (0, ev.m)({
    front: frontTexture,
    back: backTexture
  }, stock, threadColor), [frontTexture, backTexture, stock, threadColor]);
  useEffect(() => () => {
    zineMaterials.dispose();
  }, [zineMaterials]);
  return jsx(ZineCopies, {
    geometry,
    materials: zineMaterials.materials,
    copyRefs
  });
};
let makePose = () => ({
  position: new THREE.Vector3(),
  quaternion: new THREE.Quaternion(),
  scale: new THREE.Vector3(1, 1, 1)
});
let CartZineStack = ({
  bookId,
  pages,
  fallbackColor,
  line,
  cartLayoutBlend,
  cartStackExitProgress,
  cartMotionRef,
  catalogIndex = -1,
  cartEntry = null,
  cartEntryClockRef
}) => {
  let groupRef = useRef(null);
  let copyRefs = useRef([]);
  let geometry = useMemo(() => (0, ex.r)((0, ex.t)(bookId)), [bookId]);
  let stock = useMemo(() => (0, ev.k)(), []);
  let threadColor = (0, ex.w)(bookId);
  let fallbackMaterials = useMemo(() => (0, ev.m)({
    color: fallbackColor ?? "#ece6da"
  }, stock, threadColor), [fallbackColor, stock, threadColor]);
  useEffect(() => () => {
    geometry.dispose();
  }, [geometry]);
  useEffect(() => () => {
    stock.forEach(e => e.dispose());
  }, [stock]);
  useEffect(() => () => {
    fallbackMaterials.dispose();
  }, [fallbackMaterials]);
  let lastLineRef = useRef(null);
  let copyRevealRef = useRef(Array(10).fill(0));
  let revealYRef = useRef(null);
  let anchoredRef = useRef(null);
  let lastPose = useMemo(() => makePose(), []);
  let handoff = useMemo(() => ({
    active: false,
    position: new THREE.Vector3(),
    quaternion: new THREE.Quaternion()
  }), []);
  let identityQuaternion = useMemo(() => new THREE.Quaternion(), []);
  let scratchQuaternion = useMemo(() => new THREE.Quaternion(), []);
  let scratchEuler = useMemo(() => new THREE.Euler(), []);
  let scratchVector = useMemo(() => new THREE.Vector3(), []);
  let anchorMatrix = useMemo(() => new THREE.Matrix4(), []);
  let scratchMatrix = useMemo(() => new THREE.Matrix4(), []);
  let targetPose = useMemo(() => makePose(), []);
  let solitaireRef = useRef((0, eg.f)());
  let wasSolitaireRef = useRef(false);
  useFrame((state, delta) => {
    let n;
    let group = groupRef.current;
    if (!group) {
      return;
    }
    let dt = Math.min(delta || 0.016, 0.064);
    let follow = 1 - Math.exp(-CART_REVEAL_RATE * dt);
    let cartMotion = cartMotionRef?.current;
    let cartMotionActive = cartMotion != null && cartMotion.active;
    let layout = cartMotionActive ? cartMotion.shelfSlide != null ? 0 : cartMotion.layout : cartLayoutBlend;
    let stackExit = cartMotionActive ? cartMotion.stackExit : cartStackExitProgress;
    let revealedCount = line?.revealed ? Math.min(line.qty, 10) : 0;
    if (line) {
      lastLineRef.current = line;
    }
    let shownLine = lastLineRef.current;
    let layoutEased = (n = Math.min(1, Math.max(0, layout))) < 0.5 ? n * 2 * n : 1 - (n * -2 + 2) ** 2 / 2;
    let copyReveal = copyRevealRef.current;
    let anyRevealed = false;
    for (let e = 0; e < 10; e += 1) {
      let t = +(e < revealedCount);
      copyReveal[e] += (t - copyReveal[e]) * follow;
      if (Math.abs(t - copyReveal[e]) < 0.002) {
        copyReveal[e] = t;
      }
      if (copyReveal[e] > 0) {
        anyRevealed = true;
      }
    }
    if (shownLine == null || !anyRevealed || layoutEased <= 0.001) {
      group.visible = false;
      revealYRef.current = null;
      anchoredRef.current = null;
      handoff.active = false;
      return;
    }
    if (hub.solitaireCartModeLiveRef.current && line != null && revealedCount > 0) {
      let e = Math.max(0, catalogIndex) + 0.5;
      let t = (performance.now() - hub.solitaireStartTimeLiveRef.current) / 1000;
      revealYRef.current = null;
      anchoredRef.current = null;
      handoff.active = false;
      wasSolitaireRef.current = true;
      markActivity();
      if (t < e * eg.B) {
        group.visible = false;
        return;
      }
      let r = (0, eg.q)(solitaireRef.current, e, line.topY + hub.cartPanYLiveRef.current, dt);
      group.position.set(r.x, r.y, (0, eg.e)(r, hub.BROWSE_PLANE_Z));
      group.quaternion.setFromEuler(scratchEuler.set(0, -Math.PI / 2 + (0, eg.k)(e), 0, "XYZ"));
      group.scale.setScalar(eg.m);
      group.visible = true;
      for (let e = 0; e < 10; e += 1) {
        let t = copyRefs.current[e];
        if (t) {
          t.visible = e === 0;
          if (e === 0) {
            t.position.set(0, 0, 0);
            t.scale.setScalar(1);
          }
        }
      }
      return;
    }
    if (wasSolitaireRef.current) {
      wasSolitaireRef.current = false;
      solitaireRef.current.started = false;
    }
    let anchor = hub.cartZineAnchorsLiveRef.current.get(bookId);
    let anchorBlock = anchor?.block;
    let anchorGroup = anchor?.group;
    let anchorBook = anchorBlock?.children[0];
    let onShelf = !!anchor && !!anchorBlock && !!anchorGroup && !hub.solitaireCartModeLiveRef.current && (anchor.cartPose === "shelf" ? !!line && line.bookQty > 0 : anchor.cartPose === "removing" && !!anchorBook && anchorBook.scale.x > 0.002);
    if (!onShelf && line && line.bookQty > 0 && !hub.solitaireCartModeLiveRef.current) {
      group.visible = false;
      revealYRef.current = null;
      anchoredRef.current = null;
      handoff.active = false;
      return;
    }
    let planeZ = hub.BROWSE_PLANE_Z;
    let cartOffsets = hub.bookPoseOffsetsLiveRef.current.cart.all;
    if (onShelf) {
      if (!anchorGroup.visible) {
        group.visible = false;
        return;
      }
      anchorBlock.updateWorldMatrix(true, false);
      let e = anchorBook ? anchorBook.position.x - anchor.renderedThickness / 2 * anchorBook.scale.x : 0;
      anchorMatrix.copy(anchorBlock.matrixWorld).multiply(scratchMatrix.makeTranslation(e, 0, 0));
      if (group.parent) {
        anchorMatrix.premultiply(scratchMatrix.copy(group.parent.matrixWorld).invert());
      }
      anchorMatrix.decompose(targetPose.position, targetPose.quaternion, targetPose.scale);
      revealYRef.current = null;
    } else {
      let e = state.viewport.getCurrentViewport(state.camera, scratchVector.set(0, 0, planeZ));
      let r = state.camera.position.x - e.width / 2 - ey.Z / 2 - 2 - hub.sceneShiftXWorldLiveRef.current;
      let n = 0;
      if (stackExit != null) {
        n -= Math.max(-r, e.width) * stackExit * layoutEased;
      }
      let a = shownLine.topY + hub.cartPanYLiveRef.current;
      let i = cartEntry && catalogIndex >= 0 ? (0, em.x)(cartEntry, catalogIndex, cartEntryClockRef?.current ?? null) : null;
      let l = shownLine.revealSide > 0 ? 1 : -1;
      let s = Math.min(shownLine.qty, 10) * B.s;
      let u = l > 0 ? Math.max(a, state.camera.position.y + e.height / 2 + s + 1) : Math.min(a, state.camera.position.y - e.height / 2 - 1);
      if (revealYRef.current == null) {
        let e = !anchoredRef.current && shownLine.revealSide !== 0;
        if (e && i == null) {
          revealYRef.current = a + l * shownLine.revealRise;
        } else {
          revealYRef.current = a;
        }
        if (e) {
          for (let e = 0; e < 10; e += 1) {
            copyReveal[e] = +(e < revealedCount);
          }
        }
      }
      revealYRef.current += (a - revealYRef.current) * follow;
      if (Math.abs(a - revealYRef.current) < 0.002) {
        revealYRef.current = a;
      }
      let c = state.size.width > 0 ? (0, B.o)(state.size.width) * e.width / state.size.width : 0;
      let m = layoutEased * (0, B.H)(state.camera.position.x, state.camera.position.z, hub.sceneShiftXWorldLiveRef.current, planeZ, hub.BROWSE_PLANE_Z, c);
      let g = revealYRef.current + (u - revealYRef.current) * (1 - (i ?? 1) * layoutEased);
      targetPose.position.set(n + hub.sceneShiftXWorldLiveRef.current + m + cartOffsets.x, g + cartOffsets.y, planeZ + cartOffsets.z);
      targetPose.quaternion.copy(CART_ZINE_QUATERNION).premultiply(scratchQuaternion.setFromEuler(scratchEuler.set(cartOffsets.rx * Math.PI / 180, cartOffsets.ry * Math.PI / 180, cartOffsets.rz * Math.PI / 180, "XYZ")));
      targetPose.scale.setScalar(hub.homeStackIsMobileLiveRef.current ? hub.MOBILE_BOOK_SCALE : 1);
    }
    if (anchoredRef.current != null && anchoredRef.current !== onShelf) {
      handoff.position.add(lastPose.position).sub(targetPose.position);
      handoff.quaternion.premultiply(lastPose.quaternion).multiply(scratchQuaternion.copy(targetPose.quaternion).invert());
      handoff.active = true;
    }
    anchoredRef.current = onShelf;
    group.position.copy(targetPose.position);
    group.quaternion.copy(targetPose.quaternion);
    group.scale.copy(targetPose.scale);
    if (handoff.active) {
      handoff.position.multiplyScalar(1 - follow);
      handoff.quaternion.slerp(identityQuaternion, follow);
      if (handoff.position.lengthSq() < 0.000001 && Math.abs(1 - Math.abs(handoff.quaternion.w)) < 0.000001) {
        handoff.active = false;
        handoff.position.set(0, 0, 0);
        handoff.quaternion.identity();
      } else {
        group.position.add(handoff.position);
        group.quaternion.premultiply(handoff.quaternion);
      }
    }
    lastPose.position.copy(group.position);
    lastPose.quaternion.copy(group.quaternion);
    group.visible = true;
    let copyX = 0;
    for (let e = 0; e < 10; e += 1) {
      let t = copyRefs.current[e];
      if (!t) {
        continue;
      }
      let r = copyReveal[e];
      t.visible = r > 0;
      if (r <= 0) {
        continue;
      }
      let n = B.s * r;
      t.position.set(copyX - n / 2, 0, 0);
      t.scale.setScalar(r);
      copyX -= n;
    }
  });
  return jsx("group", {
    ref: groupRef,
    visible: false,
    children: pages.length > 0 ? jsx(Suspense, {
      fallback: null,
      children: jsx(PagedZineCopies, {
        pages,
        geometry: geometry,
        stock: stock,
        threadColor: threadColor,
        copyRefs: copyRefs
      })
    }) : jsx(ZineCopies, {
      geometry: geometry,
      materials: fallbackMaterials.materials,
      copyRefs: copyRefs
    })
  });
};
var eC = __ns(m36205$);
var eP = __ns(m68529$);
var eL = __ns(m45483$);
var eI = __ns(m63862$);
let lowPowerDevice = null;
let CharlieBalloon = dynamic(() => e.A(8689).then(e => e.CharlieBalloon), {
  loadableGenerated: {
    modules: [75772]
  },
  ssr: false
});
let DEFAULT_SHELF_OFFSET = {
  x: 0,
  y: -z.M
};
let introPlayingRef = {
  current: true
};
let lookInsideActiveRef = {
  current: false
};
let firstBookReadyRef = {
  current: false
};
let shadowsEnabledRef = {
  current: true
};
let bookLimitRef = {
  current: 100
};
let hitRectDivisorRef = {
  current: 6
};
let backgroundEnabledRef = {
  current: true
};
if (typeof globalThis !== "undefined") {
  globalThis.__bgEnabledLiveRef = backgroundEnabledRef;
}
let canvasSettings = {
  antialias: true,
  dpr: 2,
  shadowMapSize: 1024,
  preserveDrawingBuffer: true
};
{
  let flags = (0, sceneFlags.f)();
  if (lowPowerDevice == null) {
    lowPowerDevice = (0, sceneFlags.f)().lowPower ?? /Android/i.test(navigator.userAgent);
  }
  if (lowPowerDevice) {
    shadowsEnabledRef.current = false;
    canvasSettings.dpr = 1.5;
    canvasSettings.preserveDrawingBuffer = false;
  }
  if (flags.shadows != null) {
    shadowsEnabledRef.current = flags.shadows;
  }
  if (flags.books != null) {
    bookLimitRef.current = flags.books;
  }
  if (flags.background === false) {
    backgroundEnabledRef.current = false;
  }
  if (flags.colors === false) {
    (0, g.N)(false);
  }
  if (flags.antialias != null) {
    canvasSettings.antialias = flags.antialias;
  }
  if (flags.dpr != null) {
    canvasSettings.dpr = flags.dpr;
  }
  if (flags.preserveDrawingBuffer != null) {
    canvasSettings.preserveDrawingBuffer = flags.preserveDrawingBuffer;
  }
}
let perfRowStyle = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  margin: "3px 0"
};
let perfSliderStyle = {
  flex: 1,
  minWidth: 60
};
let perfValueStyle = {
  minWidth: 28,
  textAlign: "right",
  opacity: 0.7
};
let PerfPanel = ({
  bookCount,
  onCanvasRemount,
  r3fEnabled,
  bgEnabled,
  onR3fToggle,
  onBgToggle
}) => {
  let [shadows, setShadows] = useState(shadowsEnabledRef.current);
  let [antialias, setAntialias] = useState(canvasSettings.antialias);
  let [dpr, setDpr] = useState(canvasSettings.dpr);
  let [shadowMapSize, setShadowMapSize] = useState(canvasSettings.shadowMapSize);
  let [bookLimit, setBookLimit] = useState(bookLimitRef.current);
  let [hitRectDivisor, setHitRectDivisor] = useState(hitRectDivisorRef.current);
  return jsx(eI.f, {
    title: "Perf",
    placement: "top-right",
    panelWidthPx: 260,
    initialHeightEstimatePx: 300,
    children: jsxs("div", {
      style: {
        padding: "8px 12px",
        fontFamily: "monospace",
        fontSize: 11,
        color: "#f7f7ef"
      },
      children: [jsxs("label", {
        style: perfRowStyle,
        children: [jsx("input", {
          type: "checkbox",
          checked: shadows,
          onChange: e => {
            setShadows(e.target.checked);
            shadowsEnabledRef.current = e.target.checked;
          }
        }), " Shadows"]
      }), jsxs("label", {
        style: perfRowStyle,
        children: [jsx("input", {
          type: "checkbox",
          checked: antialias,
          onChange: e => {
            setAntialias(e.target.checked);
            canvasSettings.antialias = e.target.checked;
            onCanvasRemount();
          }
        }), " Antialias"]
      }), jsxs("label", {
        style: perfRowStyle,
        children: ["DPR: ", jsx("span", {
          style: perfValueStyle,
          children: dpr.toFixed(1)
        }), jsx("input", {
          type: "range",
          min: 0.5,
          max: 2,
          step: 0.1,
          value: dpr,
          style: perfSliderStyle,
          onChange: e => {
            let t = +e.target.value;
            setDpr(t);
            canvasSettings.dpr = t;
            onCanvasRemount();
          }
        })]
      }), jsxs("label", {
        style: perfRowStyle,
        children: ["Shadow map: ", jsx("span", {
          style: perfValueStyle,
          children: shadowMapSize
        }), jsx("input", {
          type: "range",
          min: 256,
          max: 2048,
          step: 256,
          value: shadowMapSize,
          style: perfSliderStyle,
          onChange: e => {
            let t = +e.target.value;
            setShadowMapSize(t);
            canvasSettings.shadowMapSize = t;
            onCanvasRemount();
          }
        })]
      }), jsxs("label", {
        style: perfRowStyle,
        children: ["Books: ", jsx("span", {
          style: perfValueStyle,
          children: bookLimit > bookCount ? "all" : bookLimit
        }), jsx("input", {
          type: "range",
          min: 1,
          max: bookCount,
          step: 1,
          value: Math.min(bookLimit, bookCount),
          style: perfSliderStyle,
          onChange: e => {
            let t = +e.target.value;
            setBookLimit(t);
            bookLimitRef.current = t;
          }
        })]
      }), jsxs("label", {
        style: perfRowStyle,
        children: ["Hit-rect ÷: ", jsx("span", {
          style: perfValueStyle,
          children: hitRectDivisor
        }), jsx("input", {
          type: "range",
          min: 1,
          max: 12,
          step: 1,
          value: hitRectDivisor,
          style: perfSliderStyle,
          onChange: e => {
            let t = +e.target.value;
            setHitRectDivisor(t);
            hitRectDivisorRef.current = t;
          }
        })]
      }), jsxs("label", {
        style: perfRowStyle,
        children: [jsx("input", {
          type: "checkbox",
          checked: r3fEnabled,
          onChange: e => onR3fToggle(e.target.checked)
        }), " R3F Canvas"]
      }), jsxs("label", {
        style: perfRowStyle,
        children: [jsx("input", {
          type: "checkbox",
          checked: bgEnabled,
          onChange: e => onBgToggle(e.target.checked)
        }), " Background"]
      })]
    })
  });
};
let EmptyFallback = () => null;
let LookInsideActivityWatcher = ({
  lipRef,
  coverRef,
  onChange
}) => {
  let activeRef = useRef(false);
  useFrame(() => {
    let active = Math.max(lipRef?.current ?? 0, coverRef?.current ?? 0) > 0.0001;
    if (active !== activeRef.current) {
      activeRef.current = active;
      onChange(active);
    }
  });
  return null;
};
let HoldoutCountdown = ({
  holdoutFramesRef,
  onHoldoutComplete,
  lookInsideCoverProgressRef,
  lookInsideOpenProgressRef
}) => {
  useFrame(() => {
    if (!(holdoutFramesRef.current <= 0) && !(Math.max(lookInsideCoverProgressRef?.current ?? 0, lookInsideOpenProgressRef?.current ?? 0) > 0.001)) {
      holdoutFramesRef.current -= 1;
      if (holdoutFramesRef.current === 0) {
        onHoldoutComplete();
      }
    }
  });
  return null;
};
let GLDebugProbe = ({
  name
}) => {
  let gl = useThree(e => e.gl);
  useEffect(() => (0, debugScroll.o)("books", gl), [gl]);
  useEffect(() => {
    if (!(0, debugProbe.U)()) {
      return;
    }
    (0, debugProbe.F)(`${name}GL:created`, gl, true);
    let stopProbe = (0, debugProbe.t)(name, gl);
    let canvas = gl.domElement;
    let onContextLost = () => (0, debugProbe.E)(`FATAL:${name}GL contextlost`, undefined, true);
    canvas.addEventListener("webglcontextlost", onContextLost);
    return () => {
      canvas.removeEventListener("webglcontextlost", onContextLost);
      stopProbe();
    };
  }, [gl, name]);
  return null;
};
function smoothDampTo(spring, target, dt, smoothTime) {
  if (spring.value === target && spring.vel.v === 0) {
    return false;
  }
  let next = (0, sceneMath.I)(spring.value, target, spring.vel, smoothTime, dt);
  if (Math.abs(next - target) < 0.0001 && Math.abs(spring.vel.v) < 0.001) {
    next = target;
    spring.vel.v = 0;
  }
  spring.value = next;
  return next !== target || spring.vel.v !== 0;
}
let ScrollRowSmoother = ({
  rawRef,
  smoothedRef
}) => {
  let smoothedSpring = useRef({
    value: 0,
    vel: {
      v: 0
    }
  });
  let easedSpring = useRef({
    value: 0,
    vel: {
      v: 0
    }
  });
  let snapFramesRef = useRef(0);
  let lastSnapRef = useRef(0);
  let seededRef = useRef(false);
  let smoothedFilterRef = useRef((0, b.h)());
  let easedFilterRef = useRef((0, b.h)());
  let rowSpeedRef = useRef({
    prevY: 0 / 0,
    speed: 0
  });
  useFrame((0, debugScroll.N)("books.rowSmoother", (state, delta) => {
    let raw = rawRef.current;
    let smoothed = smoothedSpring.current;
    let eased = easedSpring.current;
    let rawEased = Math.min(hub.scrollProgressDirectLiveRef.current || raw, catalogue.K + 1);
    if (!seededRef.current) {
      seededRef.current = true;
      smoothed.value = raw;
      eased.value = rawEased;
      (0, b.F)(smoothedFilterRef.current, raw);
      (0, b.F)(easedFilterRef.current, rawEased);
      smoothedRef.current = raw;
      hub.scrollProgressEasedLiveRef.current = rawEased;
      hub.scrollProgressBridgedLiveRef.current = rawEased;
      return;
    }
    let dt = Math.min(Math.max(delta, 1 / 240), 1 / 30);
    let snap = hub.backgroundSnapScrollLiveRef.current;
    if (snap > lastSnapRef.current) {
      snapFramesRef.current = 6;
    }
    lastSnapRef.current = snap;
    let filterTime = (0, b.P)(state.clock.elapsedTime);
    let smoothedTarget = raw;
    let easedTarget = rawEased;
    if (hub.bookRowSeedLiveRef.current > 0 || snap > 0 || snapFramesRef.current > 0) {
      (0, b.F)(smoothedFilterRef.current, raw);
      (0, b.F)(easedFilterRef.current, rawEased);
    } else {
      smoothedTarget = (0, b.j)(smoothedFilterRef.current, raw, dt, filterTime);
      easedTarget = (0, b.j)(easedFilterRef.current, rawEased, dt, filterTime);
    }
    hub.scrollProgressBridgedLiveRef.current = easedTarget;
    let rowSpeed = rowSpeedRef.current;
    let scrollY = (0, f.j)();
    if (Number.isNaN(rowSpeed.prevY) || hub.bookRowSeedLiveRef.current > 0 || snap > 0 || snapFramesRef.current > 0) {
      rowSpeed.prevY = scrollY;
    } else {
      let e = Math.min(20000, Math.abs(scrollY - rowSpeed.prevY) / dt);
      rowSpeed.prevY = scrollY;
      rowSpeed.speed += (e - rowSpeed.speed) * (1 - Math.exp(-dt / hub.SCROLL_ROW_SPEED_SMOOTH_S));
    }
    let easedSmoothTime = (0, sceneMath.v)(rowSpeed.speed, hub.SCROLL_ROW_MAX_LAG_PX, hub.SCROLL_ROW_FAST_SMOOTH_TIME, (0, hub.bookFollowTime)(hub.SCROLL_ROW_SMOOTH_TIME));
    let smoothedSmoothTime = (0, hub.bookFollowTime)(hub.SCROLL_ROW_POSITION_SMOOTH_TIME);
    let easedMoving = false;
    if (snapFramesRef.current > 0 && Math.abs(easedTarget - eased.value) > 0.05 || hub.bookRowSeedLiveRef.current > 0) {
      eased.value = easedTarget;
      eased.vel.v = 0;
    } else {
      easedMoving = smoothDampTo(eased, easedTarget, dt, easedSmoothTime);
    }
    if (snapFramesRef.current > 0) {
      snapFramesRef.current -= 1;
    }
    hub.scrollProgressEasedLiveRef.current = eased.value;
    if (easedMoving) {
      markActivity();
    }
    if (hub.bookRowSeedLiveRef.current > 0) {
      hub.bookRowSeedLiveRef.current -= 1;
      smoothed.value = smoothedTarget;
      smoothed.vel.v = 0;
      smoothedRef.current = smoothedTarget;
      return;
    }
    if (hub.backgroundSnapScrollLiveRef.current > 0 && Math.abs(smoothedTarget - smoothed.value) > 0.5) {
      smoothed.value = smoothedTarget;
      smoothed.vel.v = 0;
      smoothedRef.current = smoothedTarget;
      return;
    }
    let smoothedMoving = smoothDampTo(smoothed, smoothedTarget, dt, smoothedSmoothTime);
    smoothedRef.current = smoothed.value;
    if (smoothedMoving) {
      markActivity();
    }
  }, {
    after: () => {
      (0, debugScroll.T)("books.smoothed", smoothedRef.current);
      (0, debugScroll.T)("books.rawEased", hub.scrollProgressEasedLiveRef.current);
    }
  }), -2);
  return null;
};
let hudsOpenRef = {
  current: false
};
let canvasInViewRef = {
  current: true
};
let renderRequestedRef = {
  current: true
};
let lastActivityAt = performance.now();
let ShadowMapSync = () => {
  useFrame(e => {
    let gl = e.gl;
    if (gl.shadowMap.enabled !== shadowsEnabledRef.current) {
      gl.shadowMap.enabled = shadowsEnabledRef.current;
      gl.shadowMap.needsUpdate = true;
    }
  });
  return null;
};
let ShaderWarmup = () => {
  let gl = useThree(e => e.gl);
  let scene = useThree(e => e.scene);
  let camera = useThree(e => e.camera);
  let startedRef = useRef(false);
  useFrame(() => {
    if (startedRef.current || !firstBookReadyRef.current || introPlayingRef.current || (0, P.f)() || (0, M.N)()) {
      return;
    }
    startedRef.current = true;
    let compile = () => {
      if ((0, M.N)()) {
        startedRef.current = false;
        return;
      }
      if (typeof gl.compileAsync == "function") {
        gl.compileAsync(scene, camera);
      } else {
        gl.compile(scene, camera);
      }
    };
    let requestIdle = window.requestIdleCallback;
    if (requestIdle) {
      requestIdle(compile);
    } else {
      setTimeout(compile, 1);
    }
  });
  return null;
};
let MAGNIFIER_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
let MAGNIFIER_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tDiffuse;
  uniform vec2 uMousePosition;
  uniform float uMagnification, uRadius, uEdgeFalloff, uAspectRatio, uBarrelStrength;
  uniform float uRingRadius, uRingThickness, uRingOpacity;
  void main() {
    vec2 center = uMousePosition;
    vec2 toCenter = vUv - center;
    toCenter.x *= uAspectRatio;
    float dist = length(toCenter);
    float innerRadius = uRadius - uEdgeFalloff;
    float amount;
    if (dist < innerRadius) { amount = 1.0; }
    else if (dist < uRadius) { amount = 1.0 - smoothstep(0.0, 1.0, (dist - innerRadius) / max(uEdgeFalloff, 1e-5)); }
    else { amount = 0.0; }
    float barrel = 1.0 + uBarrelStrength * amount * dist * dist;
    float scaleFactor = (1.0 - uMagnification * amount) * barrel;
    toCenter.x /= uAspectRatio;
    vec2 sampleUv = center + toCenter * scaleFactor;
    vec4 color = texture2D(tDiffuse, sampleUv);
    float ringInner = uRingRadius - uRingThickness * 0.5;
    float ringOuter = uRingRadius + uRingThickness * 0.5;
    float aa = uRingRadius * 0.02;
    float aaSmall = aa * 0.5;
    float ringAlpha = smoothstep(ringInner - aa, ringInner, dist) * (1.0 - smoothstep(ringOuter, ringOuter + aa, dist));
    vec3 ringColor = vec3(0.0);
    float whiteInner = ringInner + uRingThickness * 0.7;
    float whiteAlpha = smoothstep(whiteInner - aaSmall, whiteInner, dist) * (1.0 - smoothstep(ringOuter - aaSmall, ringOuter, dist));
    ringColor = mix(ringColor, vec3(1.0), whiteAlpha * 0.8);
    vec3 rgb = mix(color.rgb, ringColor, ringAlpha * uRingOpacity);
    gl_FragColor = vec4(rgb, color.a);
  }
`;
let Magnifier = () => {
  let {
    gl,
    scene,
    camera
  } = useThree();
  let {
    quadScene,
    quadCamera,
    mat,
    dbSize,
    readOrigin
  } = useMemo(() => {
    let material = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: {
          value: null
        },
        uMousePosition: {
          value: new THREE.Vector2(0.5, 0.5)
        },
        uMagnification: {
          value: 0
        },
        uRadius: {
          value: 0.16
        },
        uEdgeFalloff: {
          value: 0.05
        },
        uAspectRatio: {
          value: 16 / 9
        },
        uBarrelStrength: {
          value: -1
        },
        uRingRadius: {
          value: 0.16
        },
        uRingThickness: {
          value: 0.004
        },
        uRingOpacity: {
          value: 1
        }
      },
      vertexShader: MAGNIFIER_VERTEX_SHADER,
      fragmentShader: MAGNIFIER_FRAGMENT_SHADER,
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false
    });
    material.toneMapped = false;
    let quad = new THREE.Scene();
    let orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    let plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    plane.frustumCulled = false;
    quad.add(plane);
    return {
      quadScene: quad,
      quadCamera: orthoCamera,
      mat: material,
      dbSize: new THREE.Vector2(),
      readOrigin: new THREE.Vector2(0, 0)
    };
  }, []);
  let captureRef = useRef(null);
  useEffect(() => {
    (0, el.E)();
    return () => {
      mat.dispose();
      quadScene.children[0].geometry.dispose();
      captureRef.current?.dispose();
    };
  }, [mat, quadScene]);
  useFrame(() => {
    let uniforms = mat.uniforms;
    let pointer = el.A.current;
    uniforms.uMousePosition.value.set(pointer.x, pointer.y);
    uniforms.uMagnification.value = el.W.magnification;
    uniforms.uRadius.value = el.W.radius;
    uniforms.uEdgeFalloff.value = el.W.edgeFalloff;
    uniforms.uAspectRatio.value = (0, el.d)();
    uniforms.uBarrelStrength.value = el.W.barrelStrength;
    uniforms.uRingRadius.value = el.W.ringRadius;
    uniforms.uRingThickness.value = el.W.ringThickness;
    uniforms.uRingOpacity.value = el.W.ringOpacity;
    gl.getDrawingBufferSize(dbSize);
    let capture = captureRef.current;
    if (!capture || capture.image.width !== dbSize.x || capture.image.height !== dbSize.y) {
      capture?.dispose();
      (capture = new THREE.FramebufferTexture(dbSize.x, dbSize.y)).minFilter = THREE.LinearFilter;
      capture.magFilter = THREE.LinearFilter;
      captureRef.current = capture;
      uniforms.tDiffuse.value = capture;
    }
    let autoClear = gl.autoClear;
    gl.autoClear = true;
    gl.setRenderTarget(null);
    gl.render(scene, camera);
    gl.copyFramebufferToTexture(capture, readOrigin);
    gl.render(quadScene, quadCamera);
    gl.autoClear = autoClear;
    markActivity();
  }, 1);
  return null;
};
function markActivity() {
  renderRequestedRef.current = true;
  lastActivityAt = performance.now();
}
let CartClipBlendDriver = ({
  motionRef,
  containerRef,
  cartMode,
  layoutBlend,
  onRest
}) => {
  let lastBlendRef = useRef(null);
  useLayoutEffect(() => {
    let t = motionRef?.current;
    if (t && t.active && onRest && cartMode === t.layout >= 1 && layoutBlend === t.layout) {
      onRest();
    }
  });
  useFrame(() => {
    let motion = motionRef?.current;
    if (!motion || !motion.active) {
      lastBlendRef.current = null;
      return;
    }
    markActivity();
    let container = containerRef.current;
    if (!container) {
      return;
    }
    let blend = cartMode && motion.shelfSlide == null ? Math.max(0, Math.min(1, motion.layout)) : 0;
    if (lastBlendRef.current !== blend) {
      lastBlendRef.current = blend;
      container.style.setProperty("--cart-scene-clip-blend", String(blend));
    }
  }, -2);
  return null;
};
let RenderDriver = ({
  lookInsideOpenRef,
  detailOpenRef
}) => {
  let advance = useThree(e => e.advance);
  useEffect(() => {
    let r = 0;
    let wake = () => markActivity();
    let lastPointerTick = 0;
    let onPointerMove = () => {
      markActivity();
      let e = performance.now();
      if (e - lastPointerTick >= 33) {
        lastPointerTick = e;
        U.d.current += 1;
      }
    };
    window.addEventListener("scroll", wake, {
      passive: true
    });
    window.addEventListener("touchstart", wake, {
      passive: true
    });
    window.addEventListener("pointermove", onPointerMove, {
      passive: true
    });
    window.addEventListener("pointerdown", wake, {
      passive: true
    });
    window.addEventListener("pointerup", wake, {
      passive: true
    });
    window.addEventListener("click", wake, {
      passive: true
    });
    window.addEventListener("keydown", wake, {
      passive: true
    });
    // Our change: their own requestAnimationFrame loop runs on Tempus, the page clock (components/shell/site-scroll), at
    // order 1: after Lenis moves the scroll (order -10) and after the other loops Tempus folds in (order 0), so the book
    // draws from the scroll of this frame. The timestamp stays in requestAnimationFrame's domain (performance.now(),
    // ms); the idle skip below is theirs.
    let tick = now => {
      (0, f.i)();
      (0, m.x)();
      let shifting = now < hub.canvasShiftAnimatingUntilRef.current;
      let reading = (lookInsideOpenRef?.current ?? 0) > 0.001 || (detailOpenRef?.current ?? false);
      if (!canvasInViewRef.current && !reading && !shifting && !hudsOpenRef.current && !ea.o.active) {
        return;
      }
      hub.bookTexApplyAllowedRef.current = !introPlayingRef.current && !(0, P.f)() && !hub.pageTurnActiveLiveRef.current && !lookInsideActiveRef.current && !reading && !shifting && now - lastActivityAt > hub.bookTexApplySettleMsLiveRef.current;
      let endProbe = (0, debugScroll.e)("books.advance");
      advance(now / 1000, true);
      endProbe();
    };
    let offTempus = Tempus.add(() => tick(performance.now()), {
      order: 1,
      label: "stripe-books"
    });
    return () => {
      offTempus();
      window.removeEventListener("scroll", wake);
      window.removeEventListener("touchstart", wake);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("pointerup", wake);
      window.removeEventListener("click", wake);
      window.removeEventListener("keydown", wake);
    };
  }, [advance, lookInsideOpenRef, detailOpenRef]);
  return null;
};
let DEG2RAD = Math.PI / 180;
let cameraOffsetQuaternion = new THREE.Quaternion();
let cameraOffsetEuler = new THREE.Euler();
let PoseStateSync = ({
  stackMode,
  detailOpenRef,
  lookInsideRefs,
  zineOpen,
  activeBookIndex,
  detailBookIndex
}) => {
  useFrame(() => {
    let reading = zineOpen || lookInsideRefs.some(e => (e?.current ?? 0) > 0.5);
    let coverflow = stackMode === "spine" || hub.spineViewProgressLiveRef.current > 0.5;
    let poseState = hub.bookPoseStateLiveRef.current;
    poseState.state = stackMode === "cart" ? "cart" : reading ? "lookInside" : detailOpenRef.current ? "details" : coverflow ? "coverflow" : "browse";
    poseState.activeIndex = poseState.state === "details" || poseState.state === "lookInside" ? detailBookIndex ?? activeBookIndex : poseState.state === "coverflow" ? hub.spineSelectionLiveRef.current.to : activeBookIndex;
  }, -3);
  return null;
};
let CameraRig = ({
  parallaxDisabled = false,
  skipIntro = false,
  introDuration = z.s,
  cartHoveredLine = null
}) => {
  let camera = useThree(e => e.camera);
  let gl = useThree(e => e.gl);
  let introElapsedRef = useRef(skipIntro ? introDuration : 0);
  let restZRef = useRef(null);
  let pointerRef = useRef({
    x: 0,
    y: 0
  });
  let yawRef = useRef(0);
  let pitchRef = useRef(0);
  let scratchVectorRef = useRef(new THREE.Vector3());
  useLayoutEffect(() => {
    restZRef.current = camera.position.z;
    if (skipIntro) {
      introPlayingRef.current = false;
      return;
    }
    camera.position.z = restZRef.current - 120;
    camera.updateProjectionMatrix();
  }, [camera]);
  useEffect(() => {
    let canvas = gl.domElement;
    let onPointerMove = event => {
      if (event.pointerType === "touch") {
        return;
      }
      let rect = canvas.getBoundingClientRect();
      let pointerX = (event.clientX - rect.left) / Math.max(1, rect.width) * 2 - 1;
      let pointerY = -((event.clientY - rect.top) / Math.max(1, rect.height) * 2 - 1);
      pointerRef.current.x = pointerX;
      pointerRef.current.y = pointerY;
      let shiftX = hub.detailCanvasShiftVwLiveRef.current / 50;
      hub.homeStackPointerLiveRef.current.x = pointerX - shiftX;
      hub.homeStackPointerLiveRef.current.y = pointerY;
    };
    let onPointerDown = () => {
      hub.pointerDownLiveRef.current = true;
    };
    let onPointerUp = () => {
      hub.pointerDownLiveRef.current = false;
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [gl]);
  useFrame((state, delta) => {
    let restZ = restZRef.current ?? camera.position.z;
    let cameraZ = restZ;
    if (introElapsedRef.current < introDuration) {
      introElapsedRef.current = Math.min(introDuration, introElapsedRef.current + delta);
      let progress = introElapsedRef.current / introDuration;
      cameraZ = restZ - (1 - (progress < 0.5 ? progress * 2 * progress : 1 - (progress * -2 + 2) ** 2 / 2)) * 120;
      if (introElapsedRef.current >= introDuration) {
        introPlayingRef.current = false;
      }
    }
    let tuning = hub.cameraParallaxTuningLiveRef.current;
    let parallax = parallaxDisabled ? 0 : tuning.amount;
    yawRef.current += (pointerRef.current.x * parallax - yawRef.current) * tuning.ease;
    pitchRef.current += (pointerRef.current.y * parallax - pitchRef.current) * tuning.ease;
    let yaw = yawRef.current;
    let pitch = pitchRef.current;
    let pivotX = tuning.pivotX;
    let pivotY = tuning.pivotY;
    let pivotZ = tuning.pivotZ;
    let radius = cameraZ - pivotZ;
    camera.position.set(pivotX + Math.sin(yaw) * radius, pivotY + Math.sin(pitch) * radius, pivotZ + Math.cos(yaw) * Math.cos(pitch) * radius);
    camera.lookAt(pivotX, pivotY, pivotZ);
    let offset = hub.cameraPoseOffsetLiveRef.current;
    if (offset.x || offset.y || offset.z || offset.rx || offset.ry || offset.rz) {
      camera.position.x += offset.x;
      camera.position.y += offset.y;
      camera.position.z += offset.z;
      camera.quaternion.premultiply(cameraOffsetQuaternion.setFromEuler(cameraOffsetEuler.set(offset.rx * DEG2RAD, offset.ry * DEG2RAD, offset.rz * DEG2RAD, "XYZ")));
    }
    camera.updateProjectionMatrix();
    let panExtents = hub.cartPanExtentsLiveRef.current;
    let panY = 0;
    if (panExtents.active && !hub.homeStackIsMobileLiveRef.current) {
      let viewport = state.viewport.getCurrentViewport(camera, scratchVectorRef.current.set(0, 0, hub.BROWSE_PLANE_Z));
      let halfHeight = viewport.height / 2;
      let margin = (state.size.height > 0 ? viewport.height / state.size.height : 0) * 80;
      let topLimit = halfHeight - margin - panExtents.topHalf;
      let bottomLimit = -halfHeight + margin + panExtents.bottomHalf;
      let topOverflow = Math.max(0, panExtents.topCenterY - topLimit) + 1.5;
      let bottomOverflow = Math.max(0, bottomLimit - panExtents.bottomCenterY) + 1.5;
      let pointerY = (hub.homeStackPointerLiveRef.current.y + 1) / 2;
      panY = bottomOverflow * (1 - pointerY) - topOverflow * pointerY;
      if (cartHoveredLine) {
        let pivotViewport = state.viewport.getCurrentViewport(camera, scratchVectorRef.current.set(0, pivotY, hub.BROWSE_PLANE_Z));
        let pivotMargin = state.size.height > 0 ? pivotViewport.height * 80 / state.size.height : 0;
        panY = (0, B.X)(cartHoveredLine, panY, pivotY - pivotViewport.height / 2 + pivotMargin, pivotY + pivotViewport.height / 2 - pivotMargin);
      }
    }
    hub.cartPanYLiveRef.current += (panY - hub.cartPanYLiveRef.current) * (1 - Math.exp((delta || 0.016) * -8));
  });
  return null;
};
let ts = ({
  books,
  bookmarkSurface,
  getPencilBookRect,
  skipIntro = false,
  frameloopPaused = false,
  footerInView = false,
  productionViewerActive = false,
  productionViewerCanvasRaised = false,
  productionViewerView = 0,
  scrollProgress,
  scrollProgressLiveRef,
  activeBookIndex,
  onRotationChange,
  rotationVelocityRef,
  onBookDragStart,
  onBookDragEnd,
  isDetailOpen = false,
  detailBookIndex = null,
  cartDetailBookIndex = null,
  onBookOpen,
  onBrowseBookGrab,
  onDetailBookClick,
  onBookHoverChange,
  onDetailBookHoverChange,
  cartFlyTrigger,
  cartFlyBookIndex,
  cartRemoveTrigger,
  cartRemoveBookIndex,
  cartQuantitiesByBookId = {},
  activeBookInCart = false,
  stackMode = "browse",
  cartLayoutBlend = 0,
  cartNonCartSlideBlend = 0,
  veilNonCartBooks = false,
  cartStackExitProgress = null,
  cartShelfSlideProgress = null,
  cartReturning = false,
  cartTransitioning = false,
  cartEntry = null,
  cartEntryClockRef,
  cartMotionRef,
  onCartMotionRest,
  clearDrawingBufferNonce = 0,
  lookInsideOpenProgressRef,
  lookInsideCoverProgressRef,
  onLookInsideTopTexturesReady,
  onLookInsidePageSettled,
  lookInsidePreparePages = false,
  lookInsidePageInteractionOpen = false,
  lookInsidePeekOpen = false,
  coverPeekHovered = false,
  coverflowPeekHovered = false,
  zineHovered = false,
  zineOpen = false,
  homeLookInside = false,
  zinePages,
  onFirstBookReady,
  lookInsidePageIndex,
  setLookInsidePageIndex,
  zinePageIndex,
  setZinePageIndex,
  onLookInsideDragClose,
  onLookInsideDragOpen,
  invertBackCoverOpenDirection,
  invertBackCoverFlapLimit,
  backCoverFlapBackMaxRad,
  cartPanelOpen = false,
  cartHoverHighlightIndex = null,
  onCartStackBookHover,
  onCartStackBookClick,
  onCartCanvasPointerMissed,
  onLookInsideCanvasPointerMissed,
  ebookHover = false,
  audiobookHover = false,
  magnifierActive = false,
  orderConfirmationActive = false
}) => {
  let tY;
  let tV;
  let t$ = useRef({
    x: 0,
    y: 0,
    moved: false
  });
  useEffect(() => {
    let e = e => {
      t$.current = {
        x: e.clientX,
        y: e.clientY,
        moved: false
      };
    };
    let t = e => {
      let t = t$.current;
      if (!t.moved && Math.hypot(e.clientX - t.x, e.clientY - t.y) > 6) {
        t.moved = true;
      }
    };
    window.addEventListener("pointerdown", e);
    window.addEventListener("pointermove", t);
    return () => {
      window.removeEventListener("pointerdown", e);
      window.removeEventListener("pointermove", t);
    };
  }, []);
  let tG = useMemo(() => Object.values(cartQuantitiesByBookId).some(e => (e ?? 0) > 0), [cartQuantitiesByBookId]);
  let tK = useMemo(() => books.map(e => e.material?.palette?.backgroundColor), [books]);
  let tZ = useMemo(() => {
    let t = books.map(e => e.material.material.thickness).map(e => (0, B.y)(e, 1, 0));
    let r = t.reduce((e, t) => e + t, 0) + (books.length - 1) * 0;
    let n = B.V + r / 2;
    let a = new Map();
    books.forEach((r, i) => {
      let l = t[i];
      n -= l / 2;
      a.set(r.id, n);
      n -= l / 2;
      if (i < books.length - 1) {
        n -= 0;
      }
    });
    return a;
  }, [books]);
  let tq = useMemo(() => {
    let t = books.map(e => (0, B.y)(e.material.material.thickness, 1, 0)).reduce((e, t) => e + t, 0) + (books.length - 1) * 0;
    return (0, B.m)(t);
  }, [books]);
  let [tQ, tJ] = useState(0);
  let t0 = useRef({
    done: false,
    seen: new Set(),
    inPlace: new Set()
  });
  let t1 = useRef([]);
  let t2 = useRef(new Set());
  useEffect(() => {
    if (stackMode !== "cart") {
      tJ(0);
      return;
    }
    if (hub.homeStackIsMobileLiveRef.current) {
      tJ(t1.current.length || 999);
      return;
    }
    let e = 0;
    let t = 0;
    let r = () => {
      let n = t1.current;
      tJ(e => {
        if (e >= n.length) {
          return e;
        }
        let r = n[e];
        let a = hub.coverAppliedLiveRef.current.has(r) || t2.current.has(r);
        let i = performance.now();
        if (t === 0) {
          t = i;
        }
        if (a || i - t > hub.CART_REVEAL_MAX_WAIT_MS) {
          t = 0;
          return e + 1;
        } else {
          return e;
        }
      });
      e = requestAnimationFrame(r);
    };
    e = requestAnimationFrame(r);
    return () => cancelAnimationFrame(e);
  }, [stackMode]);
  let t5 = useCallback(e => {
    hub.coverAppliedLiveRef.current.add(e);
  }, []);
  let t4 = useCallback(e => {
    hub.coverLoadedLiveRef.current.add(e);
  }, []);
  let t3 = useRef(new Map());
  let t8 = e => {
    let t = t3.current.get(e);
    if (!t) {
      t = {
        applied: () => t5(e),
        loaded: () => t4(e)
      };
      t3.current.set(e, t);
    }
    return t;
  };
  useEffect(() => {
    if (hub.spineRowCoverBatchReleasedLiveRef.current) {
      return;
    }
    let t = [];
    for (let r = catalogue.m; r < books.length; r += 1) {
      t.push(r);
    }
    if (t.length === 0) {
      (0, hub.releaseSpineRowCoverBatch)();
      return;
    }
    let r = 0;
    let n = 0;
    let a = () => {
      if (hub.deferLoadAllowedLiveRef.current) {
        let e = performance.now();
        if (n === 0) {
          n = e;
        }
        let r = hub.coverLoadedLiveRef.current;
        if (t.every(e => r.has(e)) || e - n > hub.SPINE_ROW_COVER_BATCH_MAX_WAIT_MS) {
          (0, hub.releaseSpineRowCoverBatch)();
          return;
        }
      }
      r = requestAnimationFrame(a);
    };
    r = requestAnimationFrame(a);
    return () => cancelAnimationFrame(r);
  }, [books.length]);
  let t6 = useMemo(() => {
    let t = new Map();
    if (stackMode !== "cart") {
      t0.current = {
        done: false,
        seen: new Set(),
        inPlace: new Set()
      };
      return {
        centersById: new Map(),
        boundsById: t,
        fitZ: 0,
        lineCount: 0,
        extents: null,
        zineLines: [],
        inPlaceIds: new Set(),
        revealRiseById: new Map()
      };
    }
    let r = books.map((e, t) => {
      let r = cartQuantitiesByBookId[e.id] ?? 0;
      let n = Math.min(cartQuantitiesByBookId[(0, eC.w)(e.id)] ?? 0, 10);
      return {
        book: e,
        catalogIndex: t,
        qty: r,
        zineQty: n,
        thickness: e.material.material.thickness
      };
    }).filter(e => e.qty > 0 || e.zineQty > 0);
    let n = t0.current;
    let a = new Set(r.map(e => e.book.id));
    for (let e of [...n.seen]) {
      if (!a.has(e)) {
        n.seen.delete(e);
        n.inPlace.delete(e);
      }
    }
    for (let e of a) {
      if (!n.seen.has(e)) {
        n.seen.add(e);
        if (n.done) {
          n.inPlace.add(e);
        }
      }
    }
    if (tQ >= r.length) {
      n.done = true;
    }
    let i = new Set(n.inPlace);
    let l = r.map(B.M);
    let o = (0, B.t)(r, tQ, cartEntry?.bookIndex ?? null);
    let s = o.finalCenters;
    let u = new Map();
    let c = [];
    let d = new Map();
    r.forEach((e, r) => {
      let n = (0, B.L)(e, hub.CART_REVEAL_ENTER_BELOW_WORLD);
      d.set(e.book.id, n);
      let {
        bookCenterY,
        zineCenterY
      } = (0, B.f)(o.centers[r], e);
      if (e.qty > 0) {
        u.set(e.book.id, bookCenterY + (0, B.B)(e.thickness, e.qty));
      }
      if (e.zineQty > 0) {
        let t = i.has(e.book.id) ? 0 : cartEntry?.bookIndex != null && e.catalogIndex < cartEntry.bookIndex ? 1 : -1;
        c.push({
          bookId: e.book.id,
          qty: e.zineQty,
          bookQty: e.qty,
          topY: zineCenterY + e.zineQty * B.s / 2,
          revealed: o.revealedIndices.has(r),
          revealSide: t,
          revealRise: n
        });
      }
      t.set(e.book.id, {
        centerY: o.centers[r],
        halfHeight: l[r] / 2
      });
    });
    t1.current = o.revealOrder.map(e => r[e].catalogIndex);
    t2.current = new Set(r.filter(e => e.qty === 0).map(e => e.catalogIndex));
    let h = new Set([...o.revealedIndices].map(e => r[e].book.id));
    let f = s.length ? {
      topCenterY: s[0],
      bottomCenterY: s[s.length - 1],
      topHalf: l[0] / 2,
      bottomHalf: l[l.length - 1] / 2
    } : null;
    return {
      centersById: u,
      boundsById: t,
      fitZ: 0,
      lineCount: r.length,
      extents: f,
      revealedIds: h,
      zineLines: c,
      inPlaceIds: i,
      revealRiseById: d
    };
  }, [books, cartQuantitiesByBookId, stackMode, tQ, cartEntry]);
  let t7 = useRef([]);
  let t9 = useMemo(() => {
    if (stackMode !== "cart") {
      return t7.current = [];
    }
    let e = t6.zineLines.map(e => e.bookId).filter(e => !t7.current.includes(e));
    if (e.length > 0) {
      t7.current = [...t7.current, ...e];
    }
    return t7.current;
  }, [stackMode, t6.zineLines]);
  let re = cartHoverHighlightIndex == null ? null : books[cartHoverHighlightIndex];
  let rt = cartPanelOpen && re ? t6.boundsById.get(re.id) ?? null : null;
  useEffect(() => {
    let e = t6.extents;
    hub.cartPanExtentsLiveRef.current = e ? {
      active: stackMode === "cart",
      ...e
    } : {
      active: false,
      topCenterY: 0,
      bottomCenterY: 0,
      topHalf: 0,
      bottomHalf: 0
    };
  }, [t6, stackMode]);
  let rr = detailBookIndex != null && detailBookIndex >= 0 && detailBookIndex < books.length;
  let [rn, ra] = useState(null);
  useEffect(() => {
    if (rr) {
      ra(detailBookIndex);
    }
  }, [detailBookIndex, rr]);
  let ri = rr ? detailBookIndex : rn;
  let rl = useRef(null);
  let ro = useRef(null);
  if (ri != null) {
    books[ri];
  }
  let rs = useMemo(() => {
    if (ri != null && !(ri < 0) && !(ri >= books.length)) {
      return books[ri].material.material;
    }
  }, [books, ri]);
  let ru = useMemo(() => {
    if (ri == null || ri < 0 || ri >= books.length) {
      return null;
    }
    let t = books[ri];
    if (t.pageImages && t.pageImages.length !== 0) {
      return {
        pageCount: t.pageCount ?? t.pageImages.length,
        images: t.pageImages
      };
    } else {
      return null;
    }
  }, [books, ri]);
  useEffect(() => {
    if (!coverPeekHovered) {
      return;
    }
    let t = ri != null ? books[ri] : undefined;
    if (!ru || !t) {
      return;
    }
    let r = (0, j.d)(ru.images);
    let n = r.length;
    if (n <= 1) {
      return;
    }
    let a = Math.floor((n - 1) / 2);
    let i = (0, hub.getSavedLookInsidePage)(t.id);
    let l = i != null ? Math.min(Math.max(0, i), n) : a;
    let o = Math.min(j.w, n);
    let s = Math.max(0, Math.min(Math.max(0, n - o), l - 2));
    let u = [];
    for (let e = s; e < s + o; e++) {
      let t = r[e];
      if (t) {
        if (t.front && !t.front.startsWith("#")) {
          u.push(t.front);
        }
        if (t.back && !t.back.startsWith("#")) {
          u.push(t.back);
        }
      }
    }
    if (u.length) {
      u.forEach(e => (0, T.l)(e, () => {}));
    }
  }, [coverPeekHovered, ri, books, ru]);
  let rc = useMemo(() => {
    if (ri == null || ri < 0 || ri >= books.length) {
      return 1;
    }
    let t = books[ri].material.material.thickness;
    if (t) {
      return t / d.O;
    } else {
      return 1;
    }
  }, [books, ri]);
  let rd = useMemo(() => rs ? {
    diffuseMapBase: (0, A.K)("shared_diffuse_overlay"),
    diffuseMapCustom: (0, A.K)(rs.diffuseMapCustom),
    bumpMapBase: (0, A.K)(rs.bumpMapBase),
    bumpMapCustom: (0, A.K)(rs.bumpMapCustom),
    bumpScaleBase: rs.bumpScaleBase,
    bumpScaleCustom: rs.bumpScaleCustom
  } : null, [rs]);
  useEffect(() => {
    if (lookInsidePageInteractionOpen || lookInsidePeekOpen) {
      (0, L.f)(rd);
    }
  }, [rd, lookInsidePageInteractionOpen, lookInsidePeekOpen]);
  let rp = useRef(false);
  let rh = useCallback(() => {
    if (!rp.current) {
      rp.current = true;
      firstBookReadyRef.current = true;
      onFirstBookReady?.();
    }
  }, [onFirstBookReady]);
  let rf = useRef(null);
  if (detailBookIndex == null) {
    rf.current = null;
  } else if (rs && detailBookIndex !== rf.current) {
    rf.current = detailBookIndex;
    hub.lookInsidePhysicsShaderTuningLiveRef.current = {
      ...hub.lookInsidePhysicsShaderTuningLiveRef.current,
      shininess: 0.5,
      reflectiveness: rs.reflectiveness
    };
  }
  let rm = useRef(null);
  useEffect(() => {
    let e = rm.current;
    if (!e || typeof IntersectionObserver === "undefined") {
      return;
    }
    let t = new IntersectionObserver(([e]) => {
      canvasInViewRef.current = e.isIntersecting;
    }, {
      rootMargin: "200px"
    });
    t.observe(e);
    return () => t.disconnect();
  }, []);
  let rg = useRef(null);
  let [rx, rv] = useState(false);
  let ry = useRef({
    front: 0,
    back: 0
  });
  let rb = useRef({
    x: 0,
    y: 0
  });
  let rw = useRef(false);
  let rM = useRef(scrollProgress);
  rM.current = scrollProgress;
  let rS = scrollProgressLiveRef ?? rM;
  let rR = useRef(scrollProgress);
  let rk = useRef(activeBookIndex);
  let rE = useRef((tY = (0, w.v)(), tY?.kind === "book" ? tY.index : activeBookIndex));
  let rC = useRef((tV = (0, w.v)(), tV?.kind !== "book" || tV.zine || tV.page == null ? z.s : z.e));
  useEffect(() => {
    (0, d.$)(detailBookIndex ?? activeBookIndex);
  }, [detailBookIndex, activeBookIndex]);
  useEffect(() => {
    let e = 0;
    let t = () => {
      if ((!introPlayingRef.current || stackMode === "cart") && (firstBookReadyRef.current || stackMode === "cart")) {
        (0, hub.allowDeferLoad)();
      } else {
        e = requestAnimationFrame(t);
      }
    };
    e = requestAnimationFrame(t);
    return () => cancelAnimationFrame(e);
  }, [stackMode]);
  let [rP, rL] = useState(false);
  let [rI, r_] = useState(null);
  useEffect(() => {
    hub.bookHoverIndexLiveRef.current = rI ?? -1;
  }, [rI]);
  useEffect(() => {
    onBookHoverChange?.(rP);
  }, [rP, onBookHoverChange]);
  let [rF, rj] = useState(false);
  useEffect(() => {
    onDetailBookHoverChange?.(rF);
  }, [rF, onDetailBookHoverChange]);
  let [rT, rA] = useState(false);
  let [rO, rD] = useState(1);
  let rB = useRef(null);
  let rz = useRef(null);
  useEffect(() => {
    rB.current = setTimeout(() => {
      let e = performance.now();
      let t = r => {
        let n = Math.min(1, (r - e) / 1500);
        rD(1 - (n < 0.5 ? n * 2 * n : 1 - (n * -2 + 2) ** 2 / 2));
        markActivity();
        if (n < 1) {
          rz.current = requestAnimationFrame(t);
        } else {
          rz.current = null;
        }
      };
      rz.current = requestAnimationFrame(t);
    }, 2000);
    return () => {
      if (rB.current) {
        clearTimeout(rB.current);
      }
      if (rz.current) {
        cancelAnimationFrame(rz.current);
      }
    };
  }, []);
  useEffect(() => {
    if (scrollProgress > 0.01 && rO > 0) {
      if (rB.current) {
        clearTimeout(rB.current);
        rB.current = null;
      }
      if (rz.current) {
        cancelAnimationFrame(rz.current);
        rz.current = null;
      }
      rD(0);
    }
  }, [scrollProgress, rO]);
  let [rN, rH] = useState(false);
  useEffect(() => {
    let e = "";
    let t = t => {
      let r = t.target;
      if ((!r || r.tagName !== "INPUT" && r.tagName !== "TEXTAREA" && !r.isContentEditable) && !(t.key < "0") && !(t.key > "9")) {
        if ((e = (e + t.key).slice(-4)) === "4242") {
          rH(e => !e);
          e = "";
        }
      }
    };
    window.addEventListener("keydown", t);
    return () => window.removeEventListener("keydown", t);
  }, []);
  let rX = orderConfirmationActive || rN;
  useEffect(() => {
    hub.solitaireCartModeLiveRef.current = orderConfirmationActive;
    if (orderConfirmationActive) {
      hub.solitaireStartTimeLiveRef.current = performance.now();
    }
  }, [orderConfirmationActive]);
  useEffect(() => {
    markActivity();
  }, [rX, orderConfirmationActive]);
  let [rW, rU] = useState(false);
  let [rY, rV] = useState(false);
  let [r$, rG] = useState(false);
  let rK = useSyncExternalStore(ea.n, ea.Z, () => false);
  hudsOpenRef.current = r$;
  let [rZ, rq] = useState(0);
  let rQ = useCallback(() => rq(e => e + 1), []);
  let [rJ, r0] = useState(true);
  let [r1, r2] = useState(true);
  let r5 = useCallback(e => {
    r2(e);
    backgroundEnabledRef.current = e;
  }, []);
  let r4 = useCallback(() => hudsOpenRef.current ? "huds" : hub.pageTurnActiveLiveRef.current || lookInsideActiveRef.current ? "reading" : Math.max(lookInsideCoverProgressRef?.current ?? 0, lookInsideOpenProgressRef?.current ?? 0) > 0.001 ? "lookInside" : Q.e.intensity > 0.001 || J.l.intensity > 0.001 ? "effect" : hub.bookOpenTransitionLiveRef.current.active ? "openTransition" : null, [lookInsideCoverProgressRef, lookInsideOpenProgressRef]);
  let r3 = useRef(-1);
  let r8 = useCallback(() => {
    let e = renderRequestedRef.current;
    renderRequestedRef.current = false;
    if (hub.bookTexAppliedNonceRef.current !== r3.current) {
      r3.current = hub.bookTexAppliedNonceRef.current;
      e = true;
    }
    return e;
  }, []);
  let r6 = useMemo(() => (0, ei.R)(), []);
  let r7 = useCallback(e => e.startsWith("uHologram") && Q.e.intensity <= 0.001 || e.startsWith("uRadio") && J.l.intensity <= 0.001, []);
  let r9 = useRef(null);
  let [ne, nt] = useState(false);
  useEffect(() => {
    let e = "";
    let t = null;
    let r = r => {
      let n = r.target;
      if ((!n || n.tagName !== "INPUT" && n.tagName !== "TEXTAREA" && !n.isContentEditable) && r.key.length === 1 && /[a-zA-Z]/.test(r.key)) {
        e = (e + r.key.toLowerCase()).slice(-8);
        if (t) {
          clearTimeout(t);
        }
        t = setTimeout(() => {
          e = "";
          t = null;
        }, 1200);
        if (e.endsWith("hud")) {
          e = "";
          if (t) {
            clearTimeout(t);
          }
          t = null;
          nt(e => !e);
        }
      }
    };
    window.addEventListener("keydown", r);
    return () => {
      window.removeEventListener("keydown", r);
      if (t) {
        clearTimeout(t);
      }
    };
  }, []);
  let nr = useMemo(() => books.some((e, t) => t === activeBookIndex || isDetailOpen && detailBookIndex != null && detailBookIndex === t), [books, activeBookIndex, isDetailOpen, detailBookIndex]) && (hub.SHOW_BOOK_COVER_DIAGNOSTICS_HUD || ne);
  useEffect(() => {
    hub.productionViewerActiveLiveRef.current = !!productionViewerActive;
    return () => {
      hub.productionViewerActiveLiveRef.current = false;
    };
  }, [productionViewerActive]);
  useEffect(() => {
    let e = e => {};
    window.addEventListener("keydown", e);
    return () => window.removeEventListener("keydown", e);
  }, []);
  useEffect(() => {}, []);
  useEffect(() => {
    let e = e => {
      if (e.key !== "L" || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      let t = e.target;
      let r = t?.tagName;
      if (r !== "INPUT" && r !== "TEXTAREA" && r !== "SELECT" && !t.isContentEditable) {
        rv(e => {
          U.o.current = !e;
          return !e;
        });
      }
    };
    window.addEventListener("keydown", e);
    return () => window.removeEventListener("keydown", e);
  }, []);
  let [nn, na] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_BEND);
  let [ni, nl] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_GRAVITY_MUL);
  let [no, ns] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_BEND_FALLOFF);
  let [nu, nc] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_STRETCH);
  let [nd, np] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_SPINE_ROT_DEG);
  let [nh, nf] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_DAMPING);
  let [nm, ng] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_CURL_STRENGTH);
  let [nx, nv] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_CURL_FALLOFF);
  let [ny, nb] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_GROUND_OPEN_DEG);
  let [nw, nM] = useState(false);
  let [nS, nR] = useState(hub.ZINE_PHYSICS_DEFAULTS.stiffness);
  let [nk, nE] = useState(hub.ZINE_PHYSICS_DEFAULTS.gravity);
  let [nC, nP] = useState(hub.ZINE_PHYSICS_DEFAULTS.damping);
  let [nL, nI] = useState(hub.ZINE_PHYSICS_DEFAULTS.bendFalloff);
  let [n_, nF] = useState(hub.ZINE_PHYSICS_DEFAULTS.curlStrength);
  let [nj, nT] = useState(hub.ZINE_PHYSICS_DEFAULTS.curlFalloff);
  let [nA, nO] = useState(hub.ZINE_PHYSICS_DEFAULTS.tipFoldStrength);
  let [nD, nB] = useState(hub.ZINE_PHYSICS_DEFAULTS.tipFoldFalloff);
  let [nz, nN] = useState(hub.ZINE_PHYSICS_DEFAULTS.groundOpenDeg);
  let [nH, nX] = useState(false);
  let nW = useRef(null);
  let nU = useRef(false);
  let nY = useCallback(() => {
    rA(true);
    if (nW.current) {
      clearTimeout(nW.current);
    }
    nW.current = setTimeout(() => {
      rA(false);
      nW.current = null;
    }, 150);
  }, []);
  useEffect(() => {
    if (nU.current) {
      nY();
    } else {
      nU.current = true;
    }
    return () => {
      if (nW.current) {
        clearTimeout(nW.current);
      }
    };
  }, [scrollProgress, nY]);
  useEffect(() => {
    if (stackMode !== "cart") {
      window.addEventListener("scroll", nY, {
        passive: true
      });
      return () => window.removeEventListener("scroll", nY);
    }
  }, [stackMode, nY]);
  useEffect(() => {
    if (cartFlyTrigger !== undefined && cartFlyTrigger !== 0) {
      rA(false);
      if (nW.current) {
        clearTimeout(nW.current);
        nW.current = null;
      }
    }
  }, [cartFlyTrigger]);
  let nV = useRef(new Map());
  let [n$, nG] = useState(new Map(books.map(e => [e.id, 0])));
  useEffect(() => {
    let t = books[rk.current];
    if (t && rk.current !== activeBookIndex) {
      nV.current.delete(t.id);
    }
    rk.current = activeBookIndex;
  }, [activeBookIndex, books]);
  let nK = useCallback(e => nV.current.get(e) || DEFAULT_SHELF_OFFSET, []);
  let nZ = useCallback(t => {
    let r = books[activeBookIndex];
    if (r) {
      nV.current.set(r.id, t);
      onRotationChange?.(t);
    }
  }, [activeBookIndex, books, onRotationChange]);
  let nq = useRef(stackMode);
  useEffect(() => {
    if (nq.current === "cart" && stackMode === "browse") {
      nV.current.clear();
    }
    nq.current = stackMode;
  }, [stackMode]);
  let nQ = books[activeBookIndex]?.id || "";
  let nJ = stackMode !== "cart";
  let n0 = invertBackCoverOpenDirection ?? hub.BACK_COVER_OPEN_DIRECTION_INVERT;
  let n1 = invertBackCoverFlapLimit ?? hub.BACK_COVER_FLAP_LIMIT_INVERT;
  let n2 = backCoverFlapBackMaxRad !== undefined ? backCoverFlapBackMaxRad : hub.BACK_COVER_FLAP_BACK_MAX_RAD;
  let n5 = useMemo(() => n2, [n2]);
  let {
    rotation,
    isDragging,
    isBookDrag,
    handlers,
    commitBookRotation,
    spinTargetRef
  } = (0, D.f)({
    isActive: nJ,
    bookId: nQ,
    initialRotation: nK(nQ),
    onRotationChange: nZ,
    velocityRef: rotationVelocityRef,
    visibleVelocityRef: rb,
    coverBoneLagRadRef: ry,
    invertBackCoverFlapLimit: n1,
    backCoverFlapBackMaxRad: n5,
    coverFlapStackCoupleRef: rw,
    containerRef: rm
  });
  useEffect(() => {
    let t;
    let r = performance.now();
    let n = () => {
      let a = performance.now();
      let i = (a - r) / 300;
      r = a;
      let l = true;
      nG(t => {
        let r = new Map(t);
        let n = false;
        books.forEach((e, a) => {
          let o = t.get(e.id) || 0;
          let s = +(a === activeBookIndex);
          if (Math.abs(o - s) > 0.01) {
            let t = o + (s - o) * Math.min(i * 3, 1);
            r.set(e.id, t);
            n = true;
            l = false;
          } else if (o !== s) {
            r.set(e.id, s);
            n = true;
          }
        });
        if (n) {
          return r;
        } else {
          return t;
        }
      });
      if (l) {
        t = 0;
        return;
      }
      t = requestAnimationFrame(n);
    };
    t = requestAnimationFrame(n);
    return () => {
      if (t) {
        cancelAnimationFrame(t);
      }
    };
  }, [activeBookIndex, books]);
  let ae = useCallback(e => {
    commitBookRotation(e);
  }, [commitBookRotation]);
  useEffect(() => {
    if (isDetailOpen) {
      rL(false);
    }
  }, [isDetailOpen]);
  let [at, ar] = useState(false);
  let [an, aa] = useState(false);
  useEffect(() => {
    let e = () => ar(false);
    window.addEventListener("pointerup", e);
    window.addEventListener("pointercancel", e);
    return () => {
      window.removeEventListener("pointerup", e);
      window.removeEventListener("pointercancel", e);
    };
  }, []);
  let ai = useRef(false);
  useEffect(() => {
    if (!ai.current && isDragging) {
      onBookDragStart?.();
    } else if (ai.current && !isDragging) {
      onBookDragEnd?.();
    }
    ai.current = isDragging;
  }, [isDragging, onBookDragStart, onBookDragEnd]);
  useEffect(() => {
    if (typeof window.matchMedia == "function" && window.matchMedia("(hover: none)").matches) {
      return;
    }
    let e = isDragging || at || an;
    let t = document.body.style;
    t.userSelect = e ? "none" : "";
    t.webkitUserSelect = e ? "none" : "";
    t.cursor = e ? "grabbing" : "";
    return () => {
      t.userSelect = "";
      t.webkitUserSelect = "";
      t.cursor = "";
    };
  }, [isDragging, at, an]);
  let al = useRef(isDetailOpen);
  useEffect(() => {
    al.current = isDetailOpen;
  }, [isDetailOpen]);
  let ao = useRef(0);
  let as = useSyncExternalStore(eP.y, () => eP.$.current.nonce, () => 0);
  let [au, ac] = useState(false);
  let ad = useRef(isDetailOpen);
  let ap = useRef(false);
  useEffect(() => {
    if (lookInsidePageInteractionOpen || au) {
      ap.current = true;
    }
  }, [lookInsidePageInteractionOpen, au]);
  useMemo(() => {
    if (isDetailOpen) {
      ao.current = 0;
    } else if (ad.current) {
      ao.current = ap.current ? hub.LOOK_INSIDE_PHYSICS_PORTAL_CLOSE_HOLD_FRAMES : 0;
      ap.current = false;
    }
    ad.current = isDetailOpen;
    return 0;
  }, [isDetailOpen]);
  let [ah, af] = useState(null);
  let [am, ag] = useState(false);
  let ax = useRef(isDetailOpen);
  ax.current = isDetailOpen;
  let av = useCallback(() => {
    af(null);
  }, []);
  let ay = useCallback(e => {
    if (e !== null || !ax.current && !(ao.current > 0)) {
      af(e);
    }
  }, []);
  let [ab, aw] = useState(false);
  let [aM, aS] = useState(false);
  let aR = useRef(null);
  let ak = useRef(null);
  useEffect(() => {
    if (lookInsidePageInteractionOpen) {
      aR.current = setTimeout(() => {
        aw(true);
      }, 300);
      ak.current = setTimeout(() => {
        aS(true);
      }, 700);
    } else {
      aS(false);
      if (ak.current) {
        clearTimeout(ak.current);
        ak.current = null;
      }
      if (aR.current) {
        clearTimeout(aR.current);
        aR.current = null;
      }
      let e = 0;
      let t = () => {
        if (Math.max(lookInsideCoverProgressRef?.current ?? 0, lookInsideOpenProgressRef?.current ?? 0) <= 0.001) {
          aw(false);
        } else {
          e = requestAnimationFrame(t);
        }
      };
      t();
      return () => cancelAnimationFrame(e);
    }
    return () => {
      if (aR.current) {
        clearTimeout(aR.current);
      }
    };
  }, [lookInsidePageInteractionOpen, lookInsideCoverProgressRef, lookInsideOpenProgressRef]);
  let aE = useRef(lookInsidePageIndex);
  useEffect(() => {
    aE.current = lookInsidePageIndex;
  }, [lookInsidePageIndex]);
  let aC = useRef(0.5);
  let aP = useRef(0.5);
  let aL = useRef(0);
  useEffect(() => {
    let t = detailBookIndex != null ? books[detailBookIndex] : undefined;
    let r = t?.pageCount ? Math.ceil(t.pageCount / 2) : 0;
    aP.current = r > 0 ? Math.min(1, Math.max(0, lookInsidePageIndex / r)) : 0.5;
    if (!aL.current) {
      let e = () => {
        let t = aC.current;
        let r = aP.current;
        let n = t + (r - t) * 0.14;
        if (Math.abs(r - n) < 0.0004) {
          aC.current = r;
          aL.current = 0;
          return;
        }
        aC.current = n;
        aL.current = requestAnimationFrame(e);
      };
      aL.current = requestAnimationFrame(e);
    }
  }, [lookInsidePageIndex, detailBookIndex, books]);
  useEffect(() => () => {
    if (aL.current) {
      cancelAnimationFrame(aL.current);
    }
  }, []);
  let aI = useRef(0);
  let a_ = useRef(0);
  useEffect(() => {
    let e = e => {
      if (e.key === "]") {
        aI.current += Math.PI / 2;
      } else {
        if (e.key !== "[") {
          return;
        }
        aI.current -= Math.PI / 2;
      }
      console.log("[book rot] yaw =", Math.round(aI.current * 180 / Math.PI), "  pitch =", Math.round(a_.current * 180 / Math.PI), "deg");
      markActivity();
    };
    window.addEventListener("keydown", e);
    return () => window.removeEventListener("keydown", e);
  }, []);
  let aF = useRef([]);
  let aj = useRef((0, j.Y)());
  let aT = useRef(null);
  let [aA, aO] = useState([]);
  useEffect(() => {
    let e = zinePages ?? [];
    if (e.length !== 0 && zineOpen) {
      aO((0, S.S)(e));
      setZinePageIndex(0);
      az.current = 0;
    } else {
      aO([]);
    }
  }, [zinePages, zineOpen, setZinePageIndex]);
  let aD = isDetailOpen && zineOpen && aA.length > 0;
  useEffect(() => {
    markActivity();
  }, [zineHovered, zineOpen]);
  let aB = useRef([]);
  let az = useRef(0);
  az.current = zinePageIndex;
  let aN = useRef(0);
  aN.current = aA.length;
  let aH = useRef(null);
  let aX = useRef(null);
  let [aW, aU] = useState(null);
  let aY = ri != null && books[ri] ? `${books[ri].id}:zine` : undefined;
  let aV = useCallback(() => {
    let e = U.n.current;
    if (e) {
      return {
        left: e.leftPx,
        top: e.topPx,
        width: e.widthPx,
        height: e.heightPx
      };
    } else {
      return null;
    }
  }, []);
  let a$ = useCallback((e, t) => {
    let r = aN.current;
    if (e === "forward" && az.current < r) {
      (0, soundBridge.z)("forward", t);
      setZinePageIndex(e => Math.min(r, e + 1));
    } else if (e === "backward" && az.current > 0) {
      (0, soundBridge.z)("backward", t);
      setZinePageIndex(e => Math.max(0, e - 1));
    }
  }, []);
  let aG = (0, _.f)({
    pageWidth: j.c,
    dragCanvasElRef: aH,
    spineScreenXRef: U.j
  }, aB, a$);
  (0, F.l)({
    active: aD,
    pageTurnReady: aD,
    dragController: aG,
    bookRectElRef: aH,
    canvasContainerRef: rm,
    markDirty: markActivity,
    surface: F.o
  });
  useEffect(() => {
    let e = e => {
      if (!e.type.startsWith("touch") && e.pointerType !== "touch") {
        if (aG.isDragging) {
          aG.onPointerUp(e);
        }
        aa(false);
      }
    };
    let t = e => {
      if (e.pointerType !== "touch") {
        if (aG.isDragging) {
          aG.onPointerMove(e);
        } else if (zineOpen) {
          aG.onHover(e);
        }
      }
    };
    window.addEventListener("pointerup", e);
    window.addEventListener("mouseup", e);
    window.addEventListener("pointermove", t);
    return () => {
      window.removeEventListener("pointerup", e);
      window.removeEventListener("mouseup", e);
      window.removeEventListener("pointermove", t);
      aG.onHoverEnd();
    };
  }, [aG, zineOpen]);
  useEffect(() => {
    if (!zineOpen) {
      return;
    }
    let e = e => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (az.current < aN.current) {
          (0, soundBridge.z)("forward", 0);
          setZinePageIndex(e => Math.min(aN.current, e + 1));
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (az.current > 0) {
          (0, soundBridge.z)("backward", 0);
          setZinePageIndex(e => Math.max(0, e - 1));
        }
      }
    };
    window.addEventListener("keydown", e);
    return () => window.removeEventListener("keydown", e);
  }, [zineOpen]);
  useEffect(() => {
    let e = 0;
    let t = () => {
      let r = aH.current;
      if (r) {
        let e = U.n.current;
        if (e && zineOpen) {
          r.style.display = "block";
          r.style.transform = `translate(${e.leftPx}px, ${e.topPx}px)`;
          r.style.width = `${Math.max(0, e.widthPx)}px`;
          r.style.height = `${Math.max(0, e.heightPx)}px`;
        } else {
          r.style.display = "none";
        }
      }
      e = requestAnimationFrame(t);
    };
    e = requestAnimationFrame(t);
    return () => cancelAnimationFrame(e);
  }, [zineOpen]);
  let [aK, aZ] = useState(0);
  let aq = useCallback(() => {
    aZ(e => e + 1);
  }, []);
  let aQ = useRef(false);
  useEffect(() => {
    if (lookInsidePageInteractionOpen && !aQ.current) {
      aZ(e => e + 1);
    }
    aQ.current = lookInsidePageInteractionOpen;
  }, [lookInsidePageInteractionOpen]);
  let aJ = useCallback((t, r) => {
    let n = detailBookIndex != null ? books[detailBookIndex] : undefined;
    let a = n?.pageCount ? Math.ceil(n.pageCount / 2) : 0;
    if (t === "forward" && aE.current < a) {
      console.log(`[PGDBG] handleLookInsideTurnComplete forward: index ${aE.current}→${aE.current + 1} (lastLeaf=${a})`);
      (0, soundBridge.z)("forward", r);
      setLookInsidePageIndex(e => e + 1);
    } else if (t === "backward" && aE.current > 0) {
      console.log(`[PGDBG] handleLookInsideTurnComplete backward: index ${aE.current}→${aE.current - 1}`);
      (0, soundBridge.z)("backward", r);
      setLookInsidePageIndex(e => e - 1);
    } else {
      console.log(`[PGDBG] handleLookInsideTurnComplete BLOCKED dir=${t} index=${aE.current} lastLeaf=${a}`);
    }
  }, [setLookInsidePageIndex, detailBookIndex, books]);
  let a0 = useCallback((t, r) => {
    let n = detailBookIndex != null ? books[detailBookIndex] : undefined;
    let a = n?.pageCount ? Math.ceil(n.pageCount / 2) : 0;
    if (r <= I.f) {
      (0, soundBridge.z)(t, 1);
    }
    setLookInsidePageIndex(e => Math.max(0, Math.min(a, e + (t === "forward" ? r : -r))));
  }, [setLookInsidePageIndex, detailBookIndex, books]);
  let a1 = (0, _.f)({
    pageWidth: j.c,
    dragCanvasElRef: rg,
    spineScreenXRef: U.c,
    chunkGestureRef: aj
  }, aF, aJ);
  let a2 = useRef(lookInsidePageInteractionOpen);
  useEffect(() => {
    a2.current = lookInsidePageInteractionOpen;
  }, [lookInsidePageInteractionOpen]);
  let a5 = useCallback(t => {
    let r = U.c.current;
    if (r == null) {
      return false;
    }
    let n = detailBookIndex != null ? books[detailBookIndex] : undefined;
    let a = n?.pageCount ? Math.ceil(n.pageCount / 2) : 0;
    let i = aE.current;
    return !!(t < r ? i <= 0 : a > 0 && i >= a) && (onLookInsideDragClose?.(), true);
  }, [detailBookIndex, books, onLookInsideDragClose]);
  (0, F.l)({
    active: lookInsidePageInteractionOpen,
    pageTurnReady: aM && ah != null,
    dragController: a1,
    bookRectElRef: rg,
    canvasContainerRef: rm,
    markDirty: markActivity,
    onTap: a5
  });
  useEffect(() => {
    if (lookInsidePageInteractionOpen) {
      let t = detailBookIndex != null ? books[detailBookIndex] : undefined;
      let r = t?.pageCount ? Math.ceil(t.pageCount / 2) : 0;
      let n = Math.max(0, t?.startPage ?? catalogue.S);
      let a = t ? (0, hub.getSavedLookInsidePage)(t.id) : null;
      setLookInsidePageIndex(r > 0 ? Math.min(a != null ? Math.max(0, a) : n, r) : a != null ? Math.max(0, a) : n);
    }
  }, [lookInsidePageInteractionOpen, detailBookIndex, books, setLookInsidePageIndex]);
  useEffect(() => {
    if (!lookInsidePageInteractionOpen || detailBookIndex == null) {
      return;
    }
    let t = books[detailBookIndex];
    if (t) {
      (0, hub.setSavedLookInsidePage)(t.id, lookInsidePageIndex);
    }
  }, [lookInsidePageIndex, lookInsidePageInteractionOpen, detailBookIndex, books]);
  useEffect(() => {
    if (!lookInsidePageInteractionOpen) {
      return;
    }
    let e = requestAnimationFrame(() => a1.refreshHoverToTop());
    return () => cancelAnimationFrame(e);
  }, [lookInsidePageIndex, lookInsidePageInteractionOpen, a1]);
  let a4 = useCallback(e => {
    if (nJ && !lookInsidePageInteractionOpen) {
      handlers.onMouseDown(e);
    }
  }, [nJ, lookInsidePageInteractionOpen, handlers]);
  let a3 = useCallback(e => !!lookInsidePageInteractionOpen && !!aM && !!ah && (a1.onPointerDown(e, undefined, {
    allowGather: e.pointerType !== "touch"
  }), a1.isDragging), [lookInsidePageInteractionOpen, aM, ah, a1]);
  useEffect(() => {
    let e = e => {
      if (!e.type.startsWith("touch") && e.pointerType !== "touch" && a1.isDragging) {
        a1.onPointerUp(e);
      }
    };
    let t = e => {
      if (e.pointerType !== "touch") {
        if (a1.isDragging) {
          a1.onPointerMove(e);
        } else if (lookInsidePageInteractionOpen && aM && ah) {
          a1.onHover(e);
        }
      }
    };
    window.addEventListener("pointerup", e);
    window.addEventListener("mouseup", e);
    window.addEventListener("pointercancel", e);
    window.addEventListener("touchend", e);
    window.addEventListener("touchcancel", e);
    window.addEventListener("pointermove", t);
    return () => {
      window.removeEventListener("pointerup", e);
      window.removeEventListener("mouseup", e);
      window.removeEventListener("pointercancel", e);
      window.removeEventListener("touchend", e);
      window.removeEventListener("touchcancel", e);
      window.removeEventListener("pointermove", t);
      a1.onHoverEnd();
    };
  }, [a1, lookInsidePageInteractionOpen, aM, ah]);
  useEffect(() => {
    let e = 0;
    let t = 0;
    let r = false;
    let n = false;
    let a = 0;
    let i = 0;
    let l = (0, velocityTracker.f)();
    let o = hub.spineTouchGestureLiveRef.current;
    let s = () => {
      o.tracking = r;
      o.horizontal = n;
      o.startX = e;
      o.startY = t;
    };
    let u = (0, v.x)(() => (0, y.n)() === "shelf");
    let c = l => {
      if (l.touches.length !== 1 && r && n) {
        (0, hub.endSpineDrag)(0);
      }
      r = false;
      s();
      if (l.touches.length !== 1) {
        return;
      }
      if ((0, hub.spineViewProgressFor)(hub.scrollProgressDirectLiveRef.current) <= 0) {
        (0, debugScroll.T)("books.touchGate", "no-spine-view");
        return;
      }
      if (artifactsTuning.jZ.current) {
        (0, debugScroll.T)("books.touchGate", "artifacts");
        return;
      }
      if (a2.current) {
        (0, debugScroll.T)("books.touchGate", "look-inside");
        return;
      }
      let o = rm?.current;
      if (o) {
        let e = o.getBoundingClientRect();
        if (e.bottom < 0 || e.top > window.innerHeight) {
          (0, debugScroll.T)("books.touchGate", "canvas-offscreen");
          return;
        }
      }
      let u = l.touches[0];
      if (!u) {
        return;
      }
      if ((0, el.r)(u.clientX, u.clientY)) {
        (0, debugScroll.T)("books.touchGate", "magnifier");
        return;
      }
      let c = hub.spineRowTouchBandLiveRef.current;
      if (u.clientY < c.top || u.clientY > c.bottom) {
        (0, debugScroll.T)("books.touchGate", `off-band y=${Math.round(u.clientY)} band=${Math.round(c.top)}..${Math.round(c.bottom)}`);
      } else if ((0, hub.spineRowTakesSwipe)()) {
        (0, debugScroll.T)("books.touchGate", `took assemble=${hub.spineRowAssembleLiveRef.current.toFixed(2)}`);
        e = u.clientX;
        t = u.clientY;
        a = u.clientX;
        i = u.clientY;
        r = true;
        n = false;
        s();
      } else {
        (0, debugScroll.T)("books.touchGate", `row-held assemble=${hub.spineRowAssembleLiveRef.current.toFixed(2)}`);
      }
    };
    let d = o => {
      if (!r) {
        return;
      }
      let u = o.touches[0];
      if (!u) {
        return;
      }
      let c = u.clientX - e;
      let d = u.clientY - t;
      if (!n) {
        if (Math.hypot(c, d) < 8) {
          return;
        }
        n = Math.abs(c) > Math.abs(d);
        (0, debugScroll.T)("books.touchAxis", n ? "horizontal" : `vertical dx=${Math.round(c)} dy=${Math.round(d)}`);
        if (!n) {
          r = false;
          s();
          return;
        }
        s();
        (0, hub.beginSpineDrag)();
        l.reset(u.clientX, performance.now());
        a = u.clientX;
      }
      (0, hub.moveSpineDrag)(u.clientX - a);
      l.add(u.clientX, performance.now());
      if (rotationVelocityRef?.current) {
        let e = u.clientY - i;
        rotationVelocityRef.current.y += e * 0.003;
      }
      a = u.clientX;
      i = u.clientY;
    };
    let h = e => {
      if (r) {
        r = false;
        s();
        if (n) {
          (0, hub.endSpineDrag)(e.type === "touchcancel" ? 0 : l.release(performance.now()));
        }
      }
    };
    window.addEventListener("touchstart", c, {
      passive: true
    });
    window.addEventListener("touchmove", d, {
      passive: true
    });
    window.addEventListener("touchend", h);
    window.addEventListener("touchcancel", h);
    return () => {
      u();
      window.removeEventListener("touchstart", c);
      window.removeEventListener("touchmove", d);
      window.removeEventListener("touchend", h);
      window.removeEventListener("touchcancel", h);
      if (r && n) {
        (0, hub.endSpineDrag)(0);
      }
    };
  }, [books.length]);
  let a8 = !!lookInsideOpenProgressRef && ah != null && (isDetailOpen && detailBookIndex != null && lookInsidePageInteractionOpen || ao.current > 0 || detailBookIndex != null && au);
  useEffect(() => {
    lookInsideActiveRef.current = a8;
    if (a8) {
      markActivity();
    }
  }, [a8]);
  return jsxs(Fragment, {
    children: [r$ ? jsxs(es.f, {
      children: [jsx(PerfPanel, {
        bookCount: books.length,
        onCanvasRemount: rQ,
        r3fEnabled: rJ,
        bgEnabled: r1,
        onR3fToggle: r0,
        onBgToggle: r5
      }), jsx(eL.x, {
        bookConfig: books[activeBookIndex]
      }), hub.SHOW_HOME_STACK_LIGHTS_HUD && jsx(V.f, {
        inline: true
      }), jsx($.f, {
        inline: true
      }), jsx(G.f, {
        inline: true
      }), jsx(K.f, {
        inline: true
      }), productionViewerActive && jsx(Z.f, {
        inline: true,
        currentView: productionViewerView
      }), jsx(eo.f, {
        inline: true,
        activeBookId: nQ,
        activeBookTitle: books[activeBookIndex]?.title,
        ebookHover,
        hologramForceOn: rW,
        onHologramForceToggle: rU,
        audiobookHover,
        radioForceOn: rY,
        onRadioForceToggle: rV,
        bend: nn,
        gravityMul: ni,
        bendFalloff: no,
        stretch: nu,
        spineRotDeg: nd,
        damping: nh,
        curlStrength: nm,
        curlFalloff: nx,
        groundOpenDeg: ny,
        wireframe: nw,
        onBendChange: na,
        onGravityMulChange: nl,
        onBendFalloffChange: ns,
        onStretchChange: nc,
        onSpineRotDegChange: np,
        onDampingChange: nf,
        onCurlStrengthChange: ng,
        onCurlFalloffChange: nv,
        onGroundOpenDegChange: nb,
        onWireframeChange: nM
      }), jsx(k.f, {
        inline: true,
        stiffness: nS,
        gravity: nk,
        damping: nC,
        bendFalloff: nL,
        curlStrength: n_,
        curlFalloff: nj,
        tipFoldStrength: nA,
        tipFoldFalloff: nD,
        groundOpenDeg: nz,
        wireframe: nH,
        onStiffnessChange: nR,
        onGravityChange: nE,
        onDampingChange: nP,
        onBendFalloffChange: nI,
        onCurlStrengthChange: nF,
        onCurlFalloffChange: nT,
        onTipFoldStrengthChange: nO,
        onTipFoldFalloffChange: nB,
        onGroundOpenDegChange: nN,
        onWireframeChange: nX
      }), jsx(E.f, {
        inline: true
      }), nr && jsx(s.f, {
        snapshotRef: r9,
        inline: true
      })]
    }) : null, jsx(X.f, {
      bookCount: books.length,
      debug: rx,
      lookInsidePageInteractionOpen: !!lookInsidePageInteractionOpen,
      lookInsidePeekOpen,
      isDragging,
      startBookRotate: a4,
      lookInsideOnPointerDown: a3,
      onLookInsideCoverClick: a5,
      onDetailHover: e => {
        if (e != null || !isDragging && !a1.isDragging) {
          rj(e != null && e === detailBookIndex);
        }
      },
      onBookOpen,
      onBrowseBookGrab,
      onDetailBookClick,
      onCartHover: onCartStackBookHover,
      onCartClick: onCartStackBookClick,
      onBrowseHover: r_,
      onBookPointerDown: () => {
        if (!hub.homeStackIsMobileLiveRef.current) {
          ar(true);
        }
      },
      setBookHovered: rL,
      detailRectElRef: rg,
      canvasContainerRef: rm,
      cartOpen: stackMode === "cart",
      isScrolling: rT
    }), jsx(H.f, {
      ref: rm,
      style: {
        display: rJ ? undefined : "none",
        clipPath: cartTransitioning && !orderConfirmationActive ? "none" : undefined,
        "--cart-scene-clip-blend": stackMode === "cart" ? Math.max(0, Math.min(1, cartLayoutBlend)) : 0
      },
      $receiptCard: orderConfirmationActive,
      $isDetailOpen: isDetailOpen,
      $stackAboveCartBackdrop: stackMode === "cart" && cartPanelOpen && !cartTransitioning && cartLayoutBlend >= 1,
      $hologramActive: ebookHover || audiobookHover || rW,
      $productionViewer: false,
      $footerInView: footerInView,
      children: jsxs(Canvas, {
        dpr: [1, canvasSettings.dpr],
        resize: {
          scroll: false,
          debounce: {
            scroll: 50,
            resize: 0
          }
        },
        frameloop: "never",
        onPointerMissed: () => {
          if (stackMode === "cart" && cartPanelOpen) {
            onCartCanvasPointerMissed?.();
          } else if (!t$.current.moved && Math.max(lookInsideCoverProgressRef?.current ?? 0, lookInsideOpenProgressRef?.current ?? 0) > 0.001) {
            onLookInsideCanvasPointerMissed?.();
          }
        },
        shadows: "percentage",
        camera: {
          fov: 18,
          near: 1,
          far: 1000,
          position: [0, 0, 54]
        },
        gl: {
          antialias: canvasSettings.antialias,
          alpha: true,
          powerPreference: "high-performance",
          preserveDrawingBuffer: canvasSettings.preserveDrawingBuffer
        },
        onCreated: e => {
          let t = e.gl;
          t.shadowMap.enabled = true;
          t.shadowMap.type = THREE.PCFShadowMap;
        },
        children: [jsx(GLDebugProbe, {
          name: "bookstack"
        }), !frameloopPaused && jsx(RenderDriver, {
          lookInsideOpenRef: lookInsideCoverProgressRef ?? lookInsideOpenProgressRef,
          detailOpenRef: al
        }), r6.enabled && jsx(ee.f, {
          leased: r4,
          takeDirty: r8,
          suspended: magnifierActive || rK,
          debug: r6.debug,
          ignoreUniform: r7
        }), jsx(ScrollRowSmoother, {
          rawRef: rS,
          smoothedRef: rR
        }), jsx(CartClipBlendDriver, {
          motionRef: cartMotionRef,
          containerRef: rm,
          cartMode: stackMode === "cart",
          layoutBlend: cartLayoutBlend,
          onRest: onCartMotionRest
        }), jsx(ShadowMapSync, {}), r$ && jsx(ep.f, {}), jsx(PoseStateSync, {
          stackMode,
          detailOpenRef: al,
          lookInsideRefs: [lookInsideCoverProgressRef, lookInsideOpenProgressRef],
          zineOpen: !!zineOpen,
          activeBookIndex,
          detailBookIndex: detailBookIndex ?? null
        }), jsx(CameraRig, {
          parallaxDisabled: productionViewerActive || stackMode === "cart",
          skipIntro,
          introDuration: rC.current,
          cartHoveredLine: rt
        }), jsx(q.f, {
          cartSmearAllowed: !tG,
          activeBookInCart: activeBookInCart && stackMode !== "cart",
          trailMode: rX,
          isScrolling: rT,
          clearDrawingBufferNonce
        }), jsx(eu.f, {
          lookInsideOpenProgressRef,
          lookInsideCoverProgressRef,
          bookBackgroundColor: books[detailBookIndex ?? activeBookIndex]?.material.palette.backgroundColor,
          bookPaletteColors: tK,
          zineOpen
        }), jsx(HoldoutCountdown, {
          holdoutFramesRef: ao,
          onHoldoutComplete: av,
          lookInsideCoverProgressRef,
          lookInsideOpenProgressRef
        }), jsx(LookInsideActivityWatcher, {
          lipRef: lookInsideOpenProgressRef,
          coverRef: lookInsideCoverProgressRef,
          onChange: ac
        }), as > 0 && jsx(Suspense, {
          fallback: null,
          children: jsx(CharlieBalloon, {})
        }), jsx(ShaderWarmup, {}), jsx(C.f, {
          active: a8,
          warmKey: rd?.diffuseMapCustom
        }), jsx(ed.f, {}), !productionViewerActive && !productionViewerCanvasRaised && !rX && jsx(ec.f, {
          isDetailOpen,
          lookInsideProgressRef: lookInsideOpenProgressRef
        }), jsxs(Suspense, {
          fallback: jsx(EmptyFallback, {}),
          children: [books.map((n, a) => {
            let i = stackMode === "cart" && cartShelfSlideProgress != null ? "browse" : stackMode;
            let o = n$.get(n.id) || 0;
            let s = a === activeBookIndex;
            let u = s ? rotation : nK(n.id);
            let c = cartQuantitiesByBookId[n.id] ?? 0;
            let d = isDetailOpen && detailBookIndex != null && detailBookIndex === a;
            let h = (d || aT.current === a) && ab || productionViewerActive && d || d && homeLookInside;
            let f = i === "cart" || isDetailOpen ? i : (0, catalogue.R)(a, rR.current) ? "spine" : i;
            let x = a === catalogue.J && c > 1 && !h && !isDetailOpen && scrollProgress - a > 0;
            let v = (h || f === "spine") && !x ? 1 : Math.min(Math.max(c, 1), 10);
            let y = rO > 0.001 && stackMode !== "cart";
            let w = i === "cart" && c > 0 || y;
            let S = y ? tZ.get(n.id) ?? B.V : t6.centersById.get(n.id) ?? B.V;
            let R = Math.max(lookInsideCoverProgressRef?.current ?? 0, lookInsideOpenProgressRef?.current ?? 0);
            if (d && R > 0.01 && aT.current === null) {
              aT.current = a;
            }
            let k = aT.current === a && R > 0.000001;
            let E = d || k;
            if (R <= 0.000001) {
              aT.current = null;
            }
            return jsx(Suspense, {
              fallback: null,
              children: jsx(eh.U, {
                config: n,
                index: a,
                onReady: a === rE.current ? rh : undefined,
                deferTextures: a !== rE.current,
                bookTexPriority: a,
                scrollProgressRef: rR,
                isActive: s,
                userRotation: u,
                blendFactor: o,
                lookInsidePortalMounted: a8 && am && ri === a,
                lookInsideWireframe: hub.FORCE_ALL_BOOKS_WIREFRAME || nw && d,
                detailHovered: rF || coverPeekHovered,
                coverflowPeekHovered,
                isDetailOpen,
                homeLookInside,
                lookInsidePageInteractionOpen,
                detailBookIndex,
                cartDetailBookIndex,
                productionViewerActive,
                productionViewerCanvasRaised,
                productionViewerView,
                introBookIndex: rE.current,
                introDuration: rC.current,
                skipIntro,
                stackedMeshCount: v,
                cartFlyTrigger,
                cartFlyBookIndex,
                cartRemoveTrigger,
                cartRemoveBookIndex,
                stackMode: i === "cart" || isDetailOpen && !homeLookInside ? i : (0, catalogue.R)(a, rR.current) ? "spine" : i,
                zineOpen: zineOpen && d,
                cartLineCount: i === "cart" ? t6.lineCount : y ? books.length : 0,
                catalogShelfIndex: a,
                cartLayoutBlend: cartShelfSlideProgress != null ? 0 : Math.max(cartLayoutBlend, y ? rO : 0),
                cartNonCartSlideBlend: cartShelfSlideProgress != null ? 0 : cartNonCartSlideBlend,
                cartStackExitProgress,
                cartShelfSlideProgress,
                cartReturning,
                cartEntry,
                cartEntryClockRef,
                cartMotionRef,
                cartInShelf: w,
                veiled: veilNonCartBooks && c === 0,
                cartLineCenterY: S,
                cartRevealed: i !== "cart" || (cartEntry?.visibleBookIndices.includes(a) ?? false) || (t6.revealedIds?.has(n.id) ?? false),
                cartRevealInPlace: t6.inPlaceIds.has(n.id),
                cartRevealRiseWorld: t6.revealRiseById.get(n.id),
                onCoverApplied: t8(a).applied,
                onCoverLoaded: t8(a).loaded,
                cartStackFitZ: y ? tq : t6.fitZ,
                cartHoverHighlightIndex,
                browseHoverIndex: rI,
                activeStackHovered: rP,
                coverBoneLagRadRef: ry,
                visibleRotVelRef: s ? rb : undefined,
                spinTargetRef: s ? spinTargetRef : undefined,
                invertBackCoverOpenDirection: n0,
                lookInsideCollapseStack: d && !!lookInsidePageInteractionOpen,
                lookInsideOpenProgressRef: E ? lookInsideCoverProgressRef : undefined,
                lookInsidePageProgressRef: E ? lookInsideOpenProgressRef : undefined,
                lookInsideReadProgressRef: E ? aC : undefined,
                lookInsideExtraYawRadRef: E ? aI : undefined,
                lookInsideExtraPitchRadRef: E ? a_ : undefined,
                onLookInsideRotationSettled: E ? ae : undefined,
                onPages2HostForLookInside: E ? ay : undefined,
                shelfPointerDown: isBookDrag,
                dragLiftActive: (s || d || stackMode === "spine" && rI === a) && at,
                coverFlapStackCoupleRef: rw,
                coverDiagHudKb: ne,
                coverDiagnosticsSnapshotOutRef: r9
              })
            }, n.id);
          }), t9.map(r => {
            let n = books.find(e => e.id === r);
            return jsx(CartZineStack, {
              bookId: r,
              pages: (0, zineAssets.f)(r),
              fallbackColor: n?.backgroundColor,
              line: t6.zineLines.find(e => e.bookId === r) ?? null,
              cartLayoutBlend: cartShelfSlideProgress != null ? 0 : cartLayoutBlend,
              cartStackExitProgress,
              cartMotionRef,
              catalogIndex: n ? books.indexOf(n) : -1,
              cartEntry,
              cartEntryClockRef
            }, `zine:${r}`);
          }), a8 ? jsxs(Suspense, {
            fallback: null,
            children: [jsx(u.f, {
              host: ah,
              lookInsideOpenProgressRef,
              lookInsideCoverProgressRef,
              lookInsidePageInteractionOpen,
              onPhysicsPortalAfterClose: aq,
              onDrawnChange: ag,
              physicsResetNonce: aK,
              currentPage: lookInsidePageIndex,
              onTopTexturesReady: onLookInsideTopTexturesReady,
              onPageSettled: onLookInsidePageSettled,
              preparePages: lookInsidePreparePages,
              markerBookId: ri != null ? books[ri]?.id : undefined,
              onTurnComplete: aJ,
              chunkGestureRef: aj,
              onChunkTurnComplete: a0,
              allPageStatesRef: aF,
              stiffness: nn * ni,
              gravity: nd,
              damping: nh,
              bendFalloff: no,
              curlStrength: nm,
              curlFalloff: nx,
              stretch: nu,
              wireframe: nw,
              groundOpenDeg: ny,
              interiorShadingFromBook: rd,
              useBookMatchedInteriorShading: rd != null,
              pageAssets: ru,
              bookThicknessRatio: rc,
              stackThicknessPct: ri != null ? books[ri]?.stackThicknessPct : undefined,
              pageColor: ri != null ? books[ri]?.pageColor : undefined,
              pageFrameProbeRef: rl,
              spineAnchorRef: ro
            }), jsx(W.f, {
              targetRef: ro
            })]
          }) : null, getPencilBookRect && lookInsidePageInteractionOpen && ah && ri != null ? jsx(c.f, {
            visible: true,
            tool: "highlighter",
            host: ah,
            bookId: books[ri]?.id ?? null,
            getBookRect: getPencilBookRect
          }) : null, aD ? jsx(Suspense, {
            fallback: null,
            children: jsx(R.f, {
              hovered: zineHovered,
              zoomed: zineOpen,
              pageTexturePairs: aA,
              allPageStatesRef: aB,
              currentPage: zinePageIndex,
              setCurrentPage: setZinePageIndex,
              onTurnComplete: a$,
              stiffness: nS,
              gravity: nk,
              damping: nC,
              bendFalloff: nL,
              curlStrength: n_,
              curlFalloff: nj,
              tipFoldStrength: nA,
              tipFoldFalloff: nD,
              groundOpenDeg: nz,
              wireframe: nH,
              markerBookId: aY,
              onMarkerHost: aU
            }, aA.length)
          }) : null, aD && aW && aY ? jsx(c.f, {
            visible: true,
            tool: "highlighter",
            host: aW,
            bookId: aY,
            getBookRect: aV
          }) : null]
        }), jsx(Q.U, {
          active: ebookHover || audiobookHover || rW
        }), jsx(J.U, {
          active: audiobookHover || rY
        }), magnifierActive && !rK && jsx(Magnifier, {}), jsx(et.j, {}), rK && jsx(et.G, {})]
      }, `gl-${rZ}`)
    }), jsx(er.f, {}), jsx(en.f, {
      books,
      bookIndex: rr ? detailBookIndex : activeBookIndex
    }), aD ? jsx("div", {
      ref: aH,
      className: "zine-hit-rect",
      style: {
        position: "fixed",
        top: 0,
        left: 0,
        display: "none",
        zIndex: 10310,
        cursor: "grab",
        touchAction: "none"
      },
      onPointerDown: e => {
        e.stopPropagation();
        if (e.pointerType !== "touch") {
          e.preventDefault();
          aa(true);
          if (az.current <= 0 || az.current >= aN.current) {
            aX.current = {
              x: e.clientX,
              y: e.clientY,
              t: performance.now()
            };
            if (az.current <= 0) {
              a4(e);
            }
            return;
          }
          aG.onPointerDown(e);
        }
      },
      onPointerUp: e => {
        let t = aX.current;
        aX.current = null;
        if (t && e.pointerType !== "touch" && !(performance.now() - t.t > 500) && !(Math.hypot(e.clientX - t.x, e.clientY - t.y) > hub.POINTER_OPEN_DETAIL_MAX_PX)) {
          if (az.current <= 0) {
            (0, soundBridge.z)("forward", 0);
            setZinePageIndex(e => Math.min(aN.current, e + 1));
          } else if (az.current >= aN.current) {
            (0, soundBridge.z)("backward", 0);
            setZinePageIndex(e => Math.max(0, e - 1));
          }
        }
      }
    }) : null]
  });
};
export function m76489$(name) {
  switch (name) {
    case "I":
      return ts;
    case "J":
      return markActivity;
    case "G":
      return bookLimitRef;
  }
  return undefined;
}
export const m76489 = __ns(m76489$);
