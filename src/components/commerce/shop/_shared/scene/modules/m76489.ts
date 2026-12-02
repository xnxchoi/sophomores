// @ts-nocheck -- stripe.press module 76489: BookStack, the shop's 3D book scene (its canvas, render driver, camera rig,
// cart and zine stacks, look-inside and the debug HUDs). Converted by scripts/stripe-press-port/convert-group.js, then
// renamed by scripts/stripe-press-port/rename.js with every pass checked by normalize.js (behaviour unchanged). The
// modules it reads through __ns are still their letters (e.g. bookModule.U); they get names, and this file its types,
// as those modules are rewritten. Plan and status: docs/stripe-port/PLAN.md.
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
var coverDiagnosticsHud = __ns(m91519$);
var lookInsidePortal = __ns(m43261$);
var pencilOverlay = __ns(m8824$);
var bookMaterials = __ns(m41585$);
var scrollPosition = __ns(m1364$);
var iosScrollFix = __ns(m17667$);
var colorTransitions = __ns(m79211$);
var iosSectionWatch = __ns(m21344$);
var scrollSection = __ns(m11743$);
var scrollFilter = __ns(m99671$);
var deepLink = __ns(m92209$);
var scrollActivity = __ns(m3055$);
var zinePagePairs = __ns(m7244$);
var zineReader = __ns(m26221$);
var zinePhysicsHud = __ns(m72987$);
var creasePinHud = __ns(m92784$);
var lookInsideWarmup = __ns(m27166$);
var pageTurnBusy = __ns(m76857$);
var coverMapPreload = __ns(m23958$);
var lookInsideFlipLimits = __ns(m75015$);
var pageDrag = __ns(m30239$);
var pageDragSurface = __ns(m22530$);
var pageTurnState = __ns(m19592$);
var pageTextureCache = __ns(m64691$);
var coverAssets = __ns(m48585$);
var bookRotation = __ns(m75103$);
var cartLayoutMath = __ns(m94086$);
var stackConstants = __ns(m82747$);
var CanvasContainerModule = __ns(m10174$);
var bookHitRects = __ns(m82587$);
var spineAnchor = __ns(m22866$);
var hitRectState = __ns(m50883$);
var lightsHud = __ns(m49254$);
var hatLightsHud = __ns(m39710$);
var cloudsHud = __ns(m71998$);
var shadowHud = __ns(m4098$);
var productionViewerHud = __ns(m69905$);
var trailEffect = __ns(m43137$);
var hologramEffect = __ns(m64284$);
var radioEffect = __ns(m99205$);
var renderGate = __ns(m8779$);
var fourUpView = __ns(m64093$);
var websiteToggleHud = __ns(m5288$);
var bookExportHud = __ns(m51449$);
var fourUpWindow = __ns(m66487$);
var renderGateFlags = __ns(m74147$);
var magnifierState = __ns(m84725$);
var lookInsidePhysicsHud = __ns(m75747$);
var hudPortal = __ns(m70218$);
var lookInsideBackdrop = __ns(m76246$);
var shadowCatcher = __ns(m7603$);
var activeBookShadowPlane = __ns(m41524$);
var statsPanel = __ns(m89978$);
var bookModule = __ns(m2449$);
var texturePair = __ns(m72889$);
var cartEntryTiming = __ns(m60444$);
var solitaireBounce = __ns(m98203$);
var zineGeometry = __ns(m17736$);
var zineMaterialKit = __ns(m88739$);
var zineConstants = __ns(m97967$);
let CART_ZINE_QUATERNION = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (90 - stackConstants.k) * Math.PI / 180, 0)).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)));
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
  let [frontTexture, backTexture] = (0, texturePair.f)([pages[0], pages[pages.length - 1]]);
  let zineMaterials = useMemo(() => (0, zineMaterialKit.m)({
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
  let geometry = useMemo(() => (0, zineGeometry.r)((0, zineGeometry.t)(bookId)), [bookId]);
  let stock = useMemo(() => (0, zineMaterialKit.k)(), []);
  let threadColor = (0, zineGeometry.w)(bookId);
  let fallbackMaterials = useMemo(() => (0, zineMaterialKit.m)({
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
  let solitaireRef = useRef((0, solitaireBounce.f)());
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
      if (t < e * solitaireBounce.B) {
        group.visible = false;
        return;
      }
      let r = (0, solitaireBounce.q)(solitaireRef.current, e, line.topY + hub.cartPanYLiveRef.current, dt);
      group.position.set(r.x, r.y, (0, solitaireBounce.e)(r, hub.BROWSE_PLANE_Z));
      group.quaternion.setFromEuler(scratchEuler.set(0, -Math.PI / 2 + (0, solitaireBounce.k)(e), 0, "XYZ"));
      group.scale.setScalar(solitaireBounce.m);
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
      let r = state.camera.position.x - e.width / 2 - zineConstants.Z / 2 - 2 - hub.sceneShiftXWorldLiveRef.current;
      let n = 0;
      if (stackExit != null) {
        n -= Math.max(-r, e.width) * stackExit * layoutEased;
      }
      let a = shownLine.topY + hub.cartPanYLiveRef.current;
      let i = cartEntry && catalogIndex >= 0 ? (0, cartEntryTiming.x)(cartEntry, catalogIndex, cartEntryClockRef?.current ?? null) : null;
      let l = shownLine.revealSide > 0 ? 1 : -1;
      let s = Math.min(shownLine.qty, 10) * cartLayoutMath.s;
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
      let c = state.size.width > 0 ? (0, cartLayoutMath.o)(state.size.width) * e.width / state.size.width : 0;
      let m = layoutEased * (0, cartLayoutMath.H)(state.camera.position.x, state.camera.position.z, hub.sceneShiftXWorldLiveRef.current, planeZ, hub.BROWSE_PLANE_Z, c);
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
      let n = cartLayoutMath.s * r;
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
var zineIds = __ns(m36205$);
var balloonTrigger = __ns(m68529$);
var bookConfigHud = __ns(m45483$);
var hudPanel = __ns(m63862$);
let lowPowerDevice = null;
let CharlieBalloon = dynamic(() => e.A(8689).then(e => e.CharlieBalloon), {
  loadableGenerated: {
    modules: [75772]
  },
  ssr: false
});
let DEFAULT_SHELF_OFFSET = {
  x: 0,
  y: -stackConstants.M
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
    (0, colorTransitions.N)(false);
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
  return jsx(hudPanel.f, {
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
  let smoothedFilterRef = useRef((0, scrollFilter.h)());
  let easedFilterRef = useRef((0, scrollFilter.h)());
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
      (0, scrollFilter.F)(smoothedFilterRef.current, raw);
      (0, scrollFilter.F)(easedFilterRef.current, rawEased);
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
    let filterTime = (0, scrollFilter.P)(state.clock.elapsedTime);
    let smoothedTarget = raw;
    let easedTarget = rawEased;
    if (hub.bookRowSeedLiveRef.current > 0 || snap > 0 || snapFramesRef.current > 0) {
      (0, scrollFilter.F)(smoothedFilterRef.current, raw);
      (0, scrollFilter.F)(easedFilterRef.current, rawEased);
    } else {
      smoothedTarget = (0, scrollFilter.j)(smoothedFilterRef.current, raw, dt, filterTime);
      easedTarget = (0, scrollFilter.j)(easedFilterRef.current, rawEased, dt, filterTime);
    }
    hub.scrollProgressBridgedLiveRef.current = easedTarget;
    let rowSpeed = rowSpeedRef.current;
    let scrollY = (0, scrollPosition.j)();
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
    if (startedRef.current || !firstBookReadyRef.current || introPlayingRef.current || (0, pageTurnBusy.f)() || (0, scrollActivity.N)()) {
      return;
    }
    startedRef.current = true;
    let compile = () => {
      if ((0, scrollActivity.N)()) {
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
    (0, magnifierState.E)();
    return () => {
      mat.dispose();
      quadScene.children[0].geometry.dispose();
      captureRef.current?.dispose();
    };
  }, [mat, quadScene]);
  useFrame(() => {
    let uniforms = mat.uniforms;
    let pointer = magnifierState.A.current;
    uniforms.uMousePosition.value.set(pointer.x, pointer.y);
    uniforms.uMagnification.value = magnifierState.W.magnification;
    uniforms.uRadius.value = magnifierState.W.radius;
    uniforms.uEdgeFalloff.value = magnifierState.W.edgeFalloff;
    uniforms.uAspectRatio.value = (0, magnifierState.d)();
    uniforms.uBarrelStrength.value = magnifierState.W.barrelStrength;
    uniforms.uRingRadius.value = magnifierState.W.ringRadius;
    uniforms.uRingThickness.value = magnifierState.W.ringThickness;
    uniforms.uRingOpacity.value = magnifierState.W.ringOpacity;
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
        hitRectState.d.current += 1;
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
      (0, scrollPosition.i)();
      (0, iosScrollFix.x)();
      let shifting = now < hub.canvasShiftAnimatingUntilRef.current;
      let reading = (lookInsideOpenRef?.current ?? 0) > 0.001 || (detailOpenRef?.current ?? false);
      if (!canvasInViewRef.current && !reading && !shifting && !hudsOpenRef.current && !fourUpWindow.o.active) {
        return;
      }
      hub.bookTexApplyAllowedRef.current = !introPlayingRef.current && !(0, pageTurnBusy.f)() && !hub.pageTurnActiveLiveRef.current && !lookInsideActiveRef.current && !reading && !shifting && now - lastActivityAt > hub.bookTexApplySettleMsLiveRef.current;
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
  introDuration = stackConstants.s,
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
        panY = (0, cartLayoutMath.X)(cartHoveredLine, panY, pivotY - pivotViewport.height / 2 + pivotMargin, pivotY + pivotViewport.height / 2 - pivotMargin);
      }
    }
    hub.cartPanYLiveRef.current += (panY - hub.cartPanYLiveRef.current) * (1 - Math.exp((delta || 0.016) * -8));
  });
  return null;
};
let BookStack = ({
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
  let restoredTarget;
  let restoredView;
  let pointerDownRef = useRef({
    x: 0,
    y: 0,
    moved: false
  });
  useEffect(() => {
    let onPointerDown = e => {
      pointerDownRef.current = {
        x: e.clientX,
        y: e.clientY,
        moved: false
      };
    };
    let onPointerMove = e => {
      let down = pointerDownRef.current;
      if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) {
        down.moved = true;
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);
  let cartHasItems = useMemo(() => Object.values(cartQuantitiesByBookId).some(e => (e ?? 0) > 0), [cartQuantitiesByBookId]);
  let backgroundColors = useMemo(() => books.map(e => e.material?.palette?.backgroundColor), [books]);
  let introStackCentersById = useMemo(() => {
    let thicknesses = books.map(e => e.material.material.thickness).map(e => (0, cartLayoutMath.y)(e, 1, 0));
    let total = thicknesses.reduce((e, t) => e + t, 0) + (books.length - 1) * 0;
    let cursor = cartLayoutMath.V + total / 2;
    let centers = new Map();
    books.forEach((r, i) => {
      let l = thicknesses[i];
      cursor -= l / 2;
      centers.set(r.id, cursor);
      cursor -= l / 2;
      if (i < books.length - 1) {
        cursor -= 0;
      }
    });
    return centers;
  }, [books]);
  let introStackFitZ = useMemo(() => {
    let t = books.map(e => (0, cartLayoutMath.y)(e.material.material.thickness, 1, 0)).reduce((e, t) => e + t, 0) + (books.length - 1) * 0;
    return (0, cartLayoutMath.m)(t);
  }, [books]);
  let [cartRevealCount, setCartRevealCount] = useState(0);
  let cartRevealStateRef = useRef({
    done: false,
    seen: new Set(),
    inPlace: new Set()
  });
  let cartRevealOrderRef = useRef([]);
  let cartZineOnlyRef = useRef(new Set());
  useEffect(() => {
    if (stackMode !== "cart") {
      setCartRevealCount(0);
      return;
    }
    if (hub.homeStackIsMobileLiveRef.current) {
      setCartRevealCount(cartRevealOrderRef.current.length || 999);
      return;
    }
    let frame = 0;
    let waitStart = 0;
    let step = () => {
      let order = cartRevealOrderRef.current;
      setCartRevealCount(e => {
        if (e >= order.length) {
          return e;
        }
        let r = order[e];
        let ready = hub.coverAppliedLiveRef.current.has(r) || cartZineOnlyRef.current.has(r);
        let now = performance.now();
        if (waitStart === 0) {
          waitStart = now;
        }
        if (ready || now - waitStart > hub.CART_REVEAL_MAX_WAIT_MS) {
          waitStart = 0;
          return e + 1;
        } else {
          return e;
        }
      });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [stackMode]);
  let onCoverApplied = useCallback(e => {
    hub.coverAppliedLiveRef.current.add(e);
  }, []);
  let onCoverLoaded = useCallback(e => {
    hub.coverLoadedLiveRef.current.add(e);
  }, []);
  let coverCallbacksRef = useRef(new Map());
  let coverCallbacksFor = e => {
    let t = coverCallbacksRef.current.get(e);
    if (!t) {
      t = {
        applied: () => onCoverApplied(e),
        loaded: () => onCoverLoaded(e)
      };
      coverCallbacksRef.current.set(e, t);
    }
    return t;
  };
  useEffect(() => {
    if (hub.spineRowCoverBatchReleasedLiveRef.current) {
      return;
    }
    let pending = [];
    for (let r = catalogue.m; r < books.length; r += 1) {
      pending.push(r);
    }
    if (pending.length === 0) {
      (0, hub.releaseSpineRowCoverBatch)();
      return;
    }
    let frame = 0;
    let waitStart = 0;
    let step = () => {
      if (hub.deferLoadAllowedLiveRef.current) {
        let now = performance.now();
        if (waitStart === 0) {
          waitStart = now;
        }
        let loaded = hub.coverLoadedLiveRef.current;
        if (pending.every(e => loaded.has(e)) || now - waitStart > hub.SPINE_ROW_COVER_BATCH_MAX_WAIT_MS) {
          (0, hub.releaseSpineRowCoverBatch)();
          return;
        }
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [books.length]);
  let cartLayout = useMemo(() => {
    let boundsById = new Map();
    if (stackMode !== "cart") {
      cartRevealStateRef.current = {
        done: false,
        seen: new Set(),
        inPlace: new Set()
      };
      return {
        centersById: new Map(),
        boundsById: boundsById,
        fitZ: 0,
        lineCount: 0,
        extents: null,
        zineLines: [],
        inPlaceIds: new Set(),
        revealRiseById: new Map()
      };
    }
    let lines = books.map((e, t) => {
      let r = cartQuantitiesByBookId[e.id] ?? 0;
      let zineQty = Math.min(cartQuantitiesByBookId[(0, zineIds.w)(e.id)] ?? 0, 10);
      return {
        book: e,
        catalogIndex: t,
        qty: r,
        zineQty: zineQty,
        thickness: e.material.material.thickness
      };
    }).filter(e => e.qty > 0 || e.zineQty > 0);
    let revealState = cartRevealStateRef.current;
    let lineIds = new Set(lines.map(e => e.book.id));
    for (let e of [...revealState.seen]) {
      if (!lineIds.has(e)) {
        revealState.seen.delete(e);
        revealState.inPlace.delete(e);
      }
    }
    for (let e of lineIds) {
      if (!revealState.seen.has(e)) {
        revealState.seen.add(e);
        if (revealState.done) {
          revealState.inPlace.add(e);
        }
      }
    }
    if (cartRevealCount >= lines.length) {
      revealState.done = true;
    }
    let inPlaceIds = new Set(revealState.inPlace);
    let heights = lines.map(cartLayoutMath.M);
    let layout = (0, cartLayoutMath.t)(lines, cartRevealCount, cartEntry?.bookIndex ?? null);
    let finalCenters = layout.finalCenters;
    let centersById = new Map();
    let zineLines = [];
    let revealRiseById = new Map();
    lines.forEach((e, r) => {
      let revealRise = (0, cartLayoutMath.L)(e, hub.CART_REVEAL_ENTER_BELOW_WORLD);
      revealRiseById.set(e.book.id, revealRise);
      let {
        bookCenterY,
        zineCenterY
      } = (0, cartLayoutMath.f)(layout.centers[r], e);
      if (e.qty > 0) {
        centersById.set(e.book.id, bookCenterY + (0, cartLayoutMath.B)(e.thickness, e.qty));
      }
      if (e.zineQty > 0) {
        let revealSide = inPlaceIds.has(e.book.id) ? 0 : cartEntry?.bookIndex != null && e.catalogIndex < cartEntry.bookIndex ? 1 : -1;
        zineLines.push({
          bookId: e.book.id,
          qty: e.zineQty,
          bookQty: e.qty,
          topY: zineCenterY + e.zineQty * cartLayoutMath.s / 2,
          revealed: layout.revealedIndices.has(r),
          revealSide: revealSide,
          revealRise: revealRise
        });
      }
      boundsById.set(e.book.id, {
        centerY: layout.centers[r],
        halfHeight: heights[r] / 2
      });
    });
    cartRevealOrderRef.current = layout.revealOrder.map(e => lines[e].catalogIndex);
    cartZineOnlyRef.current = new Set(lines.filter(e => e.qty === 0).map(e => e.catalogIndex));
    let revealedIds = new Set([...layout.revealedIndices].map(e => lines[e].book.id));
    let extents = finalCenters.length ? {
      topCenterY: finalCenters[0],
      bottomCenterY: finalCenters[finalCenters.length - 1],
      topHalf: heights[0] / 2,
      bottomHalf: heights[heights.length - 1] / 2
    } : null;
    return {
      centersById: centersById,
      boundsById: boundsById,
      fitZ: 0,
      lineCount: lines.length,
      extents: extents,
      revealedIds: revealedIds,
      zineLines: zineLines,
      inPlaceIds: inPlaceIds,
      revealRiseById: revealRiseById
    };
  }, [books, cartQuantitiesByBookId, stackMode, cartRevealCount, cartEntry]);
  let cartZineOrderRef = useRef([]);
  let cartZineOrder = useMemo(() => {
    if (stackMode !== "cart") {
      return cartZineOrderRef.current = [];
    }
    let newIds = cartLayout.zineLines.map(e => e.bookId).filter(e => !cartZineOrderRef.current.includes(e));
    if (newIds.length > 0) {
      cartZineOrderRef.current = [...cartZineOrderRef.current, ...newIds];
    }
    return cartZineOrderRef.current;
  }, [stackMode, cartLayout.zineLines]);
  let cartHoverBook = cartHoverHighlightIndex == null ? null : books[cartHoverHighlightIndex];
  let cartHoverBounds = cartPanelOpen && cartHoverBook ? cartLayout.boundsById.get(cartHoverBook.id) ?? null : null;
  useEffect(() => {
    let extents = cartLayout.extents;
    hub.cartPanExtentsLiveRef.current = extents ? {
      active: stackMode === "cart",
      ...extents
    } : {
      active: false,
      topCenterY: 0,
      bottomCenterY: 0,
      topHalf: 0,
      bottomHalf: 0
    };
  }, [cartLayout, stackMode]);
  let hasDetailBook = detailBookIndex != null && detailBookIndex >= 0 && detailBookIndex < books.length;
  let [lastDetailIndex, setLastDetailIndex] = useState(null);
  useEffect(() => {
    if (hasDetailBook) {
      setLastDetailIndex(detailBookIndex);
    }
  }, [detailBookIndex, hasDetailBook]);
  let shownDetailIndex = hasDetailBook ? detailBookIndex : lastDetailIndex;
  let pageFrameProbeRef = useRef(null);
  let spineAnchorRef = useRef(null);
  if (shownDetailIndex != null) {
    books[shownDetailIndex];
  }
  let detailMaterial = useMemo(() => {
    if (shownDetailIndex != null && !(shownDetailIndex < 0) && !(shownDetailIndex >= books.length)) {
      return books[shownDetailIndex].material.material;
    }
  }, [books, shownDetailIndex]);
  let detailPages = useMemo(() => {
    if (shownDetailIndex == null || shownDetailIndex < 0 || shownDetailIndex >= books.length) {
      return null;
    }
    let book = books[shownDetailIndex];
    if (book.pageImages && book.pageImages.length !== 0) {
      return {
        pageCount: book.pageCount ?? book.pageImages.length,
        images: book.pageImages
      };
    } else {
      return null;
    }
  }, [books, shownDetailIndex]);
  useEffect(() => {
    if (!coverPeekHovered) {
      return;
    }
    let book = shownDetailIndex != null ? books[shownDetailIndex] : undefined;
    if (!detailPages || !book) {
      return;
    }
    let leaves = (0, pageTurnState.d)(detailPages.images);
    let leafCount = leaves.length;
    if (leafCount <= 1) {
      return;
    }
    let middle = Math.floor((leafCount - 1) / 2);
    let savedPage = (0, hub.getSavedLookInsidePage)(book.id);
    let page = savedPage != null ? Math.min(Math.max(0, savedPage), leafCount) : middle;
    let windowSize = Math.min(pageTurnState.w, leafCount);
    let start = Math.max(0, Math.min(Math.max(0, leafCount - windowSize), page - 2));
    let urls = [];
    for (let e = start; e < start + windowSize; e++) {
      let leaf = leaves[e];
      if (leaf) {
        if (leaf.front && !leaf.front.startsWith("#")) {
          urls.push(leaf.front);
        }
        if (leaf.back && !leaf.back.startsWith("#")) {
          urls.push(leaf.back);
        }
      }
    }
    if (urls.length) {
      urls.forEach(e => (0, pageTextureCache.l)(e, () => {}));
    }
  }, [coverPeekHovered, shownDetailIndex, books, detailPages]);
  let detailThicknessScale = useMemo(() => {
    if (shownDetailIndex == null || shownDetailIndex < 0 || shownDetailIndex >= books.length) {
      return 1;
    }
    let thickness = books[shownDetailIndex].material.material.thickness;
    if (thickness) {
      return thickness / bookMaterials.O;
    } else {
      return 1;
    }
  }, [books, shownDetailIndex]);
  let detailCoverMaps = useMemo(() => detailMaterial ? {
    diffuseMapBase: (0, coverAssets.K)("shared_diffuse_overlay"),
    diffuseMapCustom: (0, coverAssets.K)(detailMaterial.diffuseMapCustom),
    bumpMapBase: (0, coverAssets.K)(detailMaterial.bumpMapBase),
    bumpMapCustom: (0, coverAssets.K)(detailMaterial.bumpMapCustom),
    bumpScaleBase: detailMaterial.bumpScaleBase,
    bumpScaleCustom: detailMaterial.bumpScaleCustom
  } : null, [detailMaterial]);
  useEffect(() => {
    if (lookInsidePageInteractionOpen || lookInsidePeekOpen) {
      (0, coverMapPreload.f)(detailCoverMaps);
    }
  }, [detailCoverMaps, lookInsidePageInteractionOpen, lookInsidePeekOpen]);
  let firstReadyCalledRef = useRef(false);
  let onFirstBookRendered = useCallback(() => {
    if (!firstReadyCalledRef.current) {
      firstReadyCalledRef.current = true;
      firstBookReadyRef.current = true;
      onFirstBookReady?.();
    }
  }, [onFirstBookReady]);
  let tunedDetailIndexRef = useRef(null);
  if (detailBookIndex == null) {
    tunedDetailIndexRef.current = null;
  } else if (detailMaterial && detailBookIndex !== tunedDetailIndexRef.current) {
    tunedDetailIndexRef.current = detailBookIndex;
    hub.lookInsidePhysicsShaderTuningLiveRef.current = {
      ...hub.lookInsidePhysicsShaderTuningLiveRef.current,
      shininess: 0.5,
      reflectiveness: detailMaterial.reflectiveness
    };
  }
  let canvasWrapperRef = useRef(null);
  useEffect(() => {
    let element = canvasWrapperRef.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      return;
    }
    let observer = new IntersectionObserver(([e]) => {
      canvasInViewRef.current = e.isIntersecting;
    }, {
      rootMargin: "200px"
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  let canvasElementRef = useRef(null);
  let [debugOverlay, setDebugOverlay] = useState(false);
  let coverBoneLagRef = useRef({
    front: 0,
    back: 0
  });
  let visibleVelocityRef = useRef({
    x: 0,
    y: 0
  });
  let coverFlapCoupleRef = useRef(false);
  let scrollProgressPropRef = useRef(scrollProgress);
  scrollProgressPropRef.current = scrollProgress;
  let scrollProgressSource = scrollProgressLiveRef ?? scrollProgressPropRef;
  let smoothedScrollRef = useRef(scrollProgress);
  let lastActiveIndexRef = useRef(activeBookIndex);
  let restoreIndexRef = useRef((restoredTarget = (0, deepLink.v)(), restoredTarget?.kind === "book" ? restoredTarget.index : activeBookIndex));
  let introDurationRef = useRef((restoredView = (0, deepLink.v)(), restoredView?.kind !== "book" || restoredView.zine || restoredView.page == null ? stackConstants.s : stackConstants.e));
  useEffect(() => {
    (0, bookMaterials.$)(detailBookIndex ?? activeBookIndex);
  }, [detailBookIndex, activeBookIndex]);
  useEffect(() => {
    let frame = 0;
    let step = () => {
      if ((!introPlayingRef.current || stackMode === "cart") && (firstBookReadyRef.current || stackMode === "cart")) {
        (0, hub.allowDeferLoad)();
      } else {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [stackMode]);
  let [bookHovered, setBookHovered] = useState(false);
  let [hoverIndex, setHoverIndex] = useState(null);
  useEffect(() => {
    hub.bookHoverIndexLiveRef.current = hoverIndex ?? -1;
  }, [hoverIndex]);
  useEffect(() => {
    onBookHoverChange?.(bookHovered);
  }, [bookHovered, onBookHoverChange]);
  let [detailBookHovered, setDetailBookHovered] = useState(false);
  useEffect(() => {
    onDetailBookHoverChange?.(detailBookHovered);
  }, [detailBookHovered, onDetailBookHoverChange]);
  let [isScrolling, setIsScrolling] = useState(false);
  let [introStackBlend, setIntroStackBlend] = useState(1);
  let introStackTimerRef = useRef(null);
  let introStackFrameRef = useRef(null);
  useEffect(() => {
    introStackTimerRef.current = setTimeout(() => {
      let start = performance.now();
      let step = r => {
        let progress = Math.min(1, (r - start) / 1500);
        setIntroStackBlend(1 - (progress < 0.5 ? progress * 2 * progress : 1 - (progress * -2 + 2) ** 2 / 2));
        markActivity();
        if (progress < 1) {
          introStackFrameRef.current = requestAnimationFrame(step);
        } else {
          introStackFrameRef.current = null;
        }
      };
      introStackFrameRef.current = requestAnimationFrame(step);
    }, 2000);
    return () => {
      if (introStackTimerRef.current) {
        clearTimeout(introStackTimerRef.current);
      }
      if (introStackFrameRef.current) {
        cancelAnimationFrame(introStackFrameRef.current);
      }
    };
  }, []);
  useEffect(() => {
    if (scrollProgress > 0.01 && introStackBlend > 0) {
      if (introStackTimerRef.current) {
        clearTimeout(introStackTimerRef.current);
        introStackTimerRef.current = null;
      }
      if (introStackFrameRef.current) {
        cancelAnimationFrame(introStackFrameRef.current);
        introStackFrameRef.current = null;
      }
      setIntroStackBlend(0);
    }
  }, [scrollProgress, introStackBlend]);
  let [solitaireDebug, setSolitaireDebug] = useState(false);
  useEffect(() => {
    let typed = "";
    let onKeyDown = t => {
      let target = t.target;
      if ((!target || target.tagName !== "INPUT" && target.tagName !== "TEXTAREA" && !target.isContentEditable) && !(t.key < "0") && !(t.key > "9")) {
        if ((typed = (typed + t.key).slice(-4)) === "4242") {
          setSolitaireDebug(e => !e);
          typed = "";
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  let solitaireActive = orderConfirmationActive || solitaireDebug;
  useEffect(() => {
    hub.solitaireCartModeLiveRef.current = orderConfirmationActive;
    if (orderConfirmationActive) {
      hub.solitaireStartTimeLiveRef.current = performance.now();
    }
  }, [orderConfirmationActive]);
  useEffect(() => {
    markActivity();
  }, [solitaireActive, orderConfirmationActive]);
  let [hologramForced, setHologramForced] = useState(false);
  let [radioForced, setRadioForced] = useState(false);
  let [hudsOpen, setHudsOpen] = useState(false);
  let effectSuspended = useSyncExternalStore(fourUpWindow.n, fourUpWindow.Z, () => false);
  hudsOpenRef.current = hudsOpen;
  let [canvasKey, setCanvasKey] = useState(0);
  let remountCanvas = useCallback(() => setCanvasKey(e => e + 1), []);
  let [r3fEnabled, setR3fEnabled] = useState(true);
  let [backgroundEnabled, setBackgroundEnabledState] = useState(true);
  let setBackgroundEnabled = useCallback(e => {
    setBackgroundEnabledState(e);
    backgroundEnabledRef.current = e;
  }, []);
  let activeReason = useCallback(() => hudsOpenRef.current ? "huds" : hub.pageTurnActiveLiveRef.current || lookInsideActiveRef.current ? "reading" : Math.max(lookInsideCoverProgressRef?.current ?? 0, lookInsideOpenProgressRef?.current ?? 0) > 0.001 ? "lookInside" : hologramEffect.e.intensity > 0.001 || radioEffect.l.intensity > 0.001 ? "effect" : hub.bookOpenTransitionLiveRef.current.active ? "openTransition" : null, [lookInsideCoverProgressRef, lookInsideOpenProgressRef]);
  let lastTexNonceRef = useRef(-1);
  let consumeRenderRequest = useCallback(() => {
    let requested = renderRequestedRef.current;
    renderRequestedRef.current = false;
    if (hub.bookTexAppliedNonceRef.current !== lastTexNonceRef.current) {
      lastTexNonceRef.current = hub.bookTexAppliedNonceRef.current;
      requested = true;
    }
    return requested;
  }, []);
  let renderGateConfig = useMemo(() => (0, renderGateFlags.R)(), []);
  let isIdleEffectUniform = useCallback(e => e.startsWith("uHologram") && hologramEffect.e.intensity <= 0.001 || e.startsWith("uRadio") && radioEffect.l.intensity <= 0.001, []);
  let coverDiagnosticsSnapshotRef = useRef(null);
  let [coverHudToggled, setCoverHudToggled] = useState(false);
  useEffect(() => {
    let typed = "";
    let resetTimer = null;
    let onKeyDown = r => {
      let target = r.target;
      if ((!target || target.tagName !== "INPUT" && target.tagName !== "TEXTAREA" && !target.isContentEditable) && r.key.length === 1 && /[a-zA-Z]/.test(r.key)) {
        typed = (typed + r.key.toLowerCase()).slice(-8);
        if (resetTimer) {
          clearTimeout(resetTimer);
        }
        resetTimer = setTimeout(() => {
          typed = "";
          resetTimer = null;
        }, 1200);
        if (typed.endsWith("hud")) {
          typed = "";
          if (resetTimer) {
            clearTimeout(resetTimer);
          }
          resetTimer = null;
          setCoverHudToggled(e => !e);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (resetTimer) {
        clearTimeout(resetTimer);
      }
    };
  }, []);
  let showCoverDiagnostics = useMemo(() => books.some((e, t) => t === activeBookIndex || isDetailOpen && detailBookIndex != null && detailBookIndex === t), [books, activeBookIndex, isDetailOpen, detailBookIndex]) && (hub.SHOW_BOOK_COVER_DIAGNOSTICS_HUD || coverHudToggled);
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
    let onKeyDown = e => {
      if (e.key !== "L" || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      let target = e.target;
      let tag = target?.tagName;
      if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT" && !target.isContentEditable) {
        setDebugOverlay(e => {
          hitRectState.o.current = !e;
          return !e;
        });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  let [portalBend, setPortalBend] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_BEND);
  let [portalGravityMul, setPortalGravityMul] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_GRAVITY_MUL);
  let [portalBendFalloff, setPortalBendFalloff] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_BEND_FALLOFF);
  let [portalStretch, setPortalStretch] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_STRETCH);
  let [portalSpineRotDeg, setPortalSpineRotDeg] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_SPINE_ROT_DEG);
  let [portalDamping, setPortalDamping] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_DAMPING);
  let [portalCurlStrength, setPortalCurlStrength] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_CURL_STRENGTH);
  let [portalCurlFalloff, setPortalCurlFalloff] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_CURL_FALLOFF);
  let [portalGroundOpenDeg, setPortalGroundOpenDeg] = useState(hub.LOOK_INSIDE_PHYSICS_PORTAL_GROUND_OPEN_DEG);
  let [bookWireframe, setBookWireframe] = useState(false);
  let [zineStiffness, setZineStiffness] = useState(hub.ZINE_PHYSICS_DEFAULTS.stiffness);
  let [zineGravity, setZineGravity] = useState(hub.ZINE_PHYSICS_DEFAULTS.gravity);
  let [zineDamping, setZineDamping] = useState(hub.ZINE_PHYSICS_DEFAULTS.damping);
  let [zineBendFalloff, setZineBendFalloff] = useState(hub.ZINE_PHYSICS_DEFAULTS.bendFalloff);
  let [zineCurlStrength, setZineCurlStrength] = useState(hub.ZINE_PHYSICS_DEFAULTS.curlStrength);
  let [zineCurlFalloff, setZineCurlFalloff] = useState(hub.ZINE_PHYSICS_DEFAULTS.curlFalloff);
  let [zineTipFoldStrength, setZineTipFoldStrength] = useState(hub.ZINE_PHYSICS_DEFAULTS.tipFoldStrength);
  let [zineTipFoldFalloff, setZineTipFoldFalloff] = useState(hub.ZINE_PHYSICS_DEFAULTS.tipFoldFalloff);
  let [zineGroundOpenDeg, setZineGroundOpenDeg] = useState(hub.ZINE_PHYSICS_DEFAULTS.groundOpenDeg);
  let [zineWireframe, setZineWireframe] = useState(false);
  let scrollIdleTimerRef = useRef(null);
  let scrollSeenRef = useRef(false);
  let onScrollActivity = useCallback(() => {
    setIsScrolling(true);
    if (scrollIdleTimerRef.current) {
      clearTimeout(scrollIdleTimerRef.current);
    }
    scrollIdleTimerRef.current = setTimeout(() => {
      setIsScrolling(false);
      scrollIdleTimerRef.current = null;
    }, 150);
  }, []);
  useEffect(() => {
    if (scrollSeenRef.current) {
      onScrollActivity();
    } else {
      scrollSeenRef.current = true;
    }
    return () => {
      if (scrollIdleTimerRef.current) {
        clearTimeout(scrollIdleTimerRef.current);
      }
    };
  }, [scrollProgress, onScrollActivity]);
  useEffect(() => {
    if (stackMode !== "cart") {
      window.addEventListener("scroll", onScrollActivity, {
        passive: true
      });
      return () => window.removeEventListener("scroll", onScrollActivity);
    }
  }, [stackMode, onScrollActivity]);
  useEffect(() => {
    if (cartFlyTrigger !== undefined && cartFlyTrigger !== 0) {
      setIsScrolling(false);
      if (scrollIdleTimerRef.current) {
        clearTimeout(scrollIdleTimerRef.current);
        scrollIdleTimerRef.current = null;
      }
    }
  }, [cartFlyTrigger]);
  let rotationByIdRef = useRef(new Map());
  let [activeBlendById, setActiveBlendById] = useState(new Map(books.map(e => [e.id, 0])));
  useEffect(() => {
    let previous = books[lastActiveIndexRef.current];
    if (previous && lastActiveIndexRef.current !== activeBookIndex) {
      rotationByIdRef.current.delete(previous.id);
    }
    lastActiveIndexRef.current = activeBookIndex;
  }, [activeBookIndex, books]);
  let rotationFor = useCallback(e => rotationByIdRef.current.get(e) || DEFAULT_SHELF_OFFSET, []);
  let onActiveRotationChange = useCallback(t => {
    let active = books[activeBookIndex];
    if (active) {
      rotationByIdRef.current.set(active.id, t);
      onRotationChange?.(t);
    }
  }, [activeBookIndex, books, onRotationChange]);
  let lastStackModeRef = useRef(stackMode);
  useEffect(() => {
    if (lastStackModeRef.current === "cart" && stackMode === "browse") {
      rotationByIdRef.current.clear();
    }
    lastStackModeRef.current = stackMode;
  }, [stackMode]);
  let activeBookId = books[activeBookIndex]?.id || "";
  let dragEnabled = stackMode !== "cart";
  let invertBackCoverOpen = invertBackCoverOpenDirection ?? hub.BACK_COVER_OPEN_DIRECTION_INVERT;
  let invertFlapLimit = invertBackCoverFlapLimit ?? hub.BACK_COVER_FLAP_LIMIT_INVERT;
  let flapBackMaxRad = backCoverFlapBackMaxRad !== undefined ? backCoverFlapBackMaxRad : hub.BACK_COVER_FLAP_BACK_MAX_RAD;
  let flapBackMaxRadMemo = useMemo(() => flapBackMaxRad, [flapBackMaxRad]);
  let {
    rotation,
    isDragging,
    isBookDrag,
    handlers,
    commitBookRotation,
    spinTargetRef
  } = (0, bookRotation.f)({
    isActive: dragEnabled,
    bookId: activeBookId,
    initialRotation: rotationFor(activeBookId),
    onRotationChange: onActiveRotationChange,
    velocityRef: rotationVelocityRef,
    visibleVelocityRef: visibleVelocityRef,
    coverBoneLagRadRef: coverBoneLagRef,
    invertBackCoverFlapLimit: invertFlapLimit,
    backCoverFlapBackMaxRad: flapBackMaxRadMemo,
    coverFlapStackCoupleRef: coverFlapCoupleRef,
    containerRef: canvasWrapperRef
  });
  useEffect(() => {
    let frame;
    let last = performance.now();
    let step = () => {
      let now = performance.now();
      let dt = (now - last) / 300;
      last = now;
      let settled = true;
      setActiveBlendById(t => {
        let next = new Map(t);
        let changed = false;
        books.forEach((e, a) => {
          let current = t.get(e.id) || 0;
          let target = +(a === activeBookIndex);
          if (Math.abs(current - target) > 0.01) {
            let blended = current + (target - current) * Math.min(dt * 3, 1);
            next.set(e.id, blended);
            changed = true;
            settled = false;
          } else if (current !== target) {
            next.set(e.id, target);
            changed = true;
          }
        });
        if (changed) {
          return next;
        } else {
          return t;
        }
      });
      if (settled) {
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      if (frame) {
        cancelAnimationFrame(frame);
      }
    };
  }, [activeBookIndex, books]);
  let onCommitRotation = useCallback(e => {
    commitBookRotation(e);
  }, [commitBookRotation]);
  useEffect(() => {
    if (isDetailOpen) {
      setBookHovered(false);
    }
  }, [isDetailOpen]);
  let [bookPointerHeld, setBookPointerHeld] = useState(false);
  let [pagePointerHeld, setPagePointerHeld] = useState(false);
  useEffect(() => {
    let release = () => setBookPointerHeld(false);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, []);
  let wasDraggingRef = useRef(false);
  useEffect(() => {
    if (!wasDraggingRef.current && isDragging) {
      onBookDragStart?.();
    } else if (wasDraggingRef.current && !isDragging) {
      onBookDragEnd?.();
    }
    wasDraggingRef.current = isDragging;
  }, [isDragging, onBookDragStart, onBookDragEnd]);
  useEffect(() => {
    if (typeof window.matchMedia == "function" && window.matchMedia("(hover: none)").matches) {
      return;
    }
    let grabbing = isDragging || bookPointerHeld || pagePointerHeld;
    let bodyStyle = document.body.style;
    bodyStyle.userSelect = grabbing ? "none" : "";
    bodyStyle.webkitUserSelect = grabbing ? "none" : "";
    bodyStyle.cursor = grabbing ? "grabbing" : "";
    return () => {
      bodyStyle.userSelect = "";
      bodyStyle.webkitUserSelect = "";
      bodyStyle.cursor = "";
    };
  }, [isDragging, bookPointerHeld, pagePointerHeld]);
  let detailOpenRef = useRef(isDetailOpen);
  useEffect(() => {
    detailOpenRef.current = isDetailOpen;
  }, [isDetailOpen]);
  let portalHoldFramesRef = useRef(0);
  let balloonNonce = useSyncExternalStore(balloonTrigger.y, () => balloonTrigger.$.current.nonce, () => 0);
  let [lookInsideVisible, setLookInsideVisible] = useState(false);
  let lastDetailOpenRef = useRef(isDetailOpen);
  let lookInsideUsedRef = useRef(false);
  useEffect(() => {
    if (lookInsidePageInteractionOpen || lookInsideVisible) {
      lookInsideUsedRef.current = true;
    }
  }, [lookInsidePageInteractionOpen, lookInsideVisible]);
  useMemo(() => {
    if (isDetailOpen) {
      portalHoldFramesRef.current = 0;
    } else if (lastDetailOpenRef.current) {
      portalHoldFramesRef.current = lookInsideUsedRef.current ? hub.LOOK_INSIDE_PHYSICS_PORTAL_CLOSE_HOLD_FRAMES : 0;
      lookInsideUsedRef.current = false;
    }
    lastDetailOpenRef.current = isDetailOpen;
    return 0;
  }, [isDetailOpen]);
  let [pagesHost, setPagesHost] = useState(null);
  let [portalDrawn, setPortalDrawn] = useState(false);
  let detailOpenNowRef = useRef(isDetailOpen);
  detailOpenNowRef.current = isDetailOpen;
  let clearPagesHost = useCallback(() => {
    setPagesHost(null);
  }, []);
  let offerPagesHost = useCallback(e => {
    if (e !== null || !detailOpenNowRef.current && !(portalHoldFramesRef.current > 0)) {
      setPagesHost(e);
    }
  }, []);
  let [lookInsideMounted, setLookInsideMounted] = useState(false);
  let [pageTurnReady, setPageTurnReady] = useState(false);
  let mountTimerRef = useRef(null);
  let turnReadyTimerRef = useRef(null);
  useEffect(() => {
    if (lookInsidePageInteractionOpen) {
      mountTimerRef.current = setTimeout(() => {
        setLookInsideMounted(true);
      }, 300);
      turnReadyTimerRef.current = setTimeout(() => {
        setPageTurnReady(true);
      }, 700);
    } else {
      setPageTurnReady(false);
      if (turnReadyTimerRef.current) {
        clearTimeout(turnReadyTimerRef.current);
        turnReadyTimerRef.current = null;
      }
      if (mountTimerRef.current) {
        clearTimeout(mountTimerRef.current);
        mountTimerRef.current = null;
      }
      let frame = 0;
      let step = () => {
        if (Math.max(lookInsideCoverProgressRef?.current ?? 0, lookInsideOpenProgressRef?.current ?? 0) <= 0.001) {
          setLookInsideMounted(false);
        } else {
          frame = requestAnimationFrame(step);
        }
      };
      step();
      return () => cancelAnimationFrame(frame);
    }
    return () => {
      if (mountTimerRef.current) {
        clearTimeout(mountTimerRef.current);
      }
    };
  }, [lookInsidePageInteractionOpen, lookInsideCoverProgressRef, lookInsideOpenProgressRef]);
  let lookInsidePageIndexRef = useRef(lookInsidePageIndex);
  useEffect(() => {
    lookInsidePageIndexRef.current = lookInsidePageIndex;
  }, [lookInsidePageIndex]);
  let pageProgressRef = useRef(0.5);
  let pageProgressTargetRef = useRef(0.5);
  let pageProgressFrameRef = useRef(0);
  useEffect(() => {
    let book = detailBookIndex != null ? books[detailBookIndex] : undefined;
    let leafCount = book?.pageCount ? Math.ceil(book.pageCount / 2) : 0;
    pageProgressTargetRef.current = leafCount > 0 ? Math.min(1, Math.max(0, lookInsidePageIndex / leafCount)) : 0.5;
    if (!pageProgressFrameRef.current) {
      let step = () => {
        let current = pageProgressRef.current;
        let target = pageProgressTargetRef.current;
        let next = current + (target - current) * 0.14;
        if (Math.abs(target - next) < 0.0004) {
          pageProgressRef.current = target;
          pageProgressFrameRef.current = 0;
          return;
        }
        pageProgressRef.current = next;
        pageProgressFrameRef.current = requestAnimationFrame(step);
      };
      pageProgressFrameRef.current = requestAnimationFrame(step);
    }
  }, [lookInsidePageIndex, detailBookIndex, books]);
  useEffect(() => () => {
    if (pageProgressFrameRef.current) {
      cancelAnimationFrame(pageProgressFrameRef.current);
    }
  }, []);
  let debugYawRef = useRef(0);
  let debugPitchRef = useRef(0);
  useEffect(() => {
    let onKeyDown = e => {
      if (e.key === "]") {
        debugYawRef.current += Math.PI / 2;
      } else {
        if (e.key !== "[") {
          return;
        }
        debugYawRef.current -= Math.PI / 2;
      }
      console.log("[book rot] yaw =", Math.round(debugYawRef.current * 180 / Math.PI), "  pitch =", Math.round(debugPitchRef.current * 180 / Math.PI), "deg");
      markActivity();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  let lookInsidePageStatesRef = useRef([]);
  let chunkGestureRef = useRef((0, pageTurnState.Y)());
  let lookInsideBookRef = useRef(null);
  let [zineLeaves, setZineLeaves] = useState([]);
  useEffect(() => {
    let pages = zinePages ?? [];
    if (pages.length !== 0 && zineOpen) {
      setZineLeaves((0, zinePagePairs.S)(pages));
      setZinePageIndex(0);
      zinePageIndexRef.current = 0;
    } else {
      setZineLeaves([]);
    }
  }, [zinePages, zineOpen, setZinePageIndex]);
  let zineReading = isDetailOpen && zineOpen && zineLeaves.length > 0;
  useEffect(() => {
    markActivity();
  }, [zineHovered, zineOpen]);
  let zinePageStatesRef = useRef([]);
  let zinePageIndexRef = useRef(0);
  zinePageIndexRef.current = zinePageIndex;
  let zineLeafCountRef = useRef(0);
  zineLeafCountRef.current = zineLeaves.length;
  let zineRectElementRef = useRef(null);
  let zinePressRef = useRef(null);
  let [zineMarkerHost, setZineMarkerHost] = useState(null);
  let zineKey = shownDetailIndex != null && books[shownDetailIndex] ? `${books[shownDetailIndex].id}:zine` : undefined;
  let zineRect = useCallback(() => {
    let rect = hitRectState.n.current;
    if (rect) {
      return {
        left: rect.leftPx,
        top: rect.topPx,
        width: rect.widthPx,
        height: rect.heightPx
      };
    } else {
      return null;
    }
  }, []);
  let onZineTurnComplete = useCallback((e, t) => {
    let lastLeaf = zineLeafCountRef.current;
    if (e === "forward" && zinePageIndexRef.current < lastLeaf) {
      (0, soundBridge.z)("forward", t);
      setZinePageIndex(e => Math.min(lastLeaf, e + 1));
    } else if (e === "backward" && zinePageIndexRef.current > 0) {
      (0, soundBridge.z)("backward", t);
      setZinePageIndex(e => Math.max(0, e - 1));
    }
  }, []);
  let zineDrag = (0, pageDrag.f)({
    pageWidth: pageTurnState.c,
    dragCanvasElRef: zineRectElementRef,
    spineScreenXRef: hitRectState.j
  }, zinePageStatesRef, onZineTurnComplete);
  (0, pageDragSurface.l)({
    active: zineReading,
    pageTurnReady: zineReading,
    dragController: zineDrag,
    bookRectElRef: zineRectElementRef,
    canvasContainerRef: canvasWrapperRef,
    markDirty: markActivity,
    surface: pageDragSurface.o
  });
  useEffect(() => {
    let onPointerUp = e => {
      if (!e.type.startsWith("touch") && e.pointerType !== "touch") {
        if (zineDrag.isDragging) {
          zineDrag.onPointerUp(e);
        }
        setPagePointerHeld(false);
      }
    };
    let onPointerMove = e => {
      if (e.pointerType !== "touch") {
        if (zineDrag.isDragging) {
          zineDrag.onPointerMove(e);
        } else if (zineOpen) {
          zineDrag.onHover(e);
        }
      }
    };
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("mouseup", onPointerUp);
    window.addEventListener("pointermove", onPointerMove);
    return () => {
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("mouseup", onPointerUp);
      window.removeEventListener("pointermove", onPointerMove);
      zineDrag.onHoverEnd();
    };
  }, [zineDrag, zineOpen]);
  useEffect(() => {
    if (!zineOpen) {
      return;
    }
    let onKeyDown = e => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        if (zinePageIndexRef.current < zineLeafCountRef.current) {
          (0, soundBridge.z)("forward", 0);
          setZinePageIndex(e => Math.min(zineLeafCountRef.current, e + 1));
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (zinePageIndexRef.current > 0) {
          (0, soundBridge.z)("backward", 0);
          setZinePageIndex(e => Math.max(0, e - 1));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zineOpen]);
  useEffect(() => {
    let frame = 0;
    let step = () => {
      let element = zineRectElementRef.current;
      if (element) {
        let rect = hitRectState.n.current;
        if (rect && zineOpen) {
          element.style.display = "block";
          element.style.transform = `translate(${rect.leftPx}px, ${rect.topPx}px)`;
          element.style.width = `${Math.max(0, rect.widthPx)}px`;
          element.style.height = `${Math.max(0, rect.heightPx)}px`;
        } else {
          element.style.display = "none";
        }
      }
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [zineOpen]);
  let [physicsResetNonce, setPhysicsResetNonce] = useState(0);
  let resetPhysics = useCallback(() => {
    setPhysicsResetNonce(e => e + 1);
  }, []);
  let wasPageInteractionOpenRef = useRef(false);
  useEffect(() => {
    if (lookInsidePageInteractionOpen && !wasPageInteractionOpenRef.current) {
      setPhysicsResetNonce(e => e + 1);
    }
    wasPageInteractionOpenRef.current = lookInsidePageInteractionOpen;
  }, [lookInsidePageInteractionOpen]);
  let onLookInsideTurnComplete = useCallback((direction, velocity) => {
    let book = detailBookIndex != null ? books[detailBookIndex] : undefined;
    let lastLeaf = book?.pageCount ? Math.ceil(book.pageCount / 2) : 0;
    if (direction === "forward" && lookInsidePageIndexRef.current < lastLeaf) {
      console.log(`[PGDBG] handleLookInsideTurnComplete forward: index ${lookInsidePageIndexRef.current}→${lookInsidePageIndexRef.current + 1} (lastLeaf=${lastLeaf})`);
      (0, soundBridge.z)("forward", velocity);
      setLookInsidePageIndex(e => e + 1);
    } else if (direction === "backward" && lookInsidePageIndexRef.current > 0) {
      console.log(`[PGDBG] handleLookInsideTurnComplete backward: index ${lookInsidePageIndexRef.current}→${lookInsidePageIndexRef.current - 1}`);
      (0, soundBridge.z)("backward", velocity);
      setLookInsidePageIndex(e => e - 1);
    } else {
      console.log(`[PGDBG] handleLookInsideTurnComplete BLOCKED dir=${direction} index=${lookInsidePageIndexRef.current} lastLeaf=${lastLeaf}`);
    }
  }, [setLookInsidePageIndex, detailBookIndex, books]);
  let onLookInsideFlip = useCallback((direction, count) => {
    let book = detailBookIndex != null ? books[detailBookIndex] : undefined;
    let lastLeaf = book?.pageCount ? Math.ceil(book.pageCount / 2) : 0;
    if (count <= lookInsideFlipLimits.f) {
      (0, soundBridge.z)(direction, 1);
    }
    setLookInsidePageIndex(e => Math.max(0, Math.min(lastLeaf, e + (direction === "forward" ? count : -count))));
  }, [setLookInsidePageIndex, detailBookIndex, books]);
  let lookInsideDrag = (0, pageDrag.f)({
    pageWidth: pageTurnState.c,
    dragCanvasElRef: canvasElementRef,
    spineScreenXRef: hitRectState.c,
    chunkGestureRef: chunkGestureRef
  }, lookInsidePageStatesRef, onLookInsideTurnComplete);
  let pageInteractionOpenRef = useRef(lookInsidePageInteractionOpen);
  useEffect(() => {
    pageInteractionOpenRef.current = lookInsidePageInteractionOpen;
  }, [lookInsidePageInteractionOpen]);
  let onLookInsideTap = useCallback(x => {
    let spineX = hitRectState.c.current;
    if (spineX == null) {
      return false;
    }
    let book = detailBookIndex != null ? books[detailBookIndex] : undefined;
    let lastLeaf = book?.pageCount ? Math.ceil(book.pageCount / 2) : 0;
    let index = lookInsidePageIndexRef.current;
    return !!(x < spineX ? index <= 0 : lastLeaf > 0 && index >= lastLeaf) && (onLookInsideDragClose?.(), true);
  }, [detailBookIndex, books, onLookInsideDragClose]);
  (0, pageDragSurface.l)({
    active: lookInsidePageInteractionOpen,
    pageTurnReady: pageTurnReady && pagesHost != null,
    dragController: lookInsideDrag,
    bookRectElRef: canvasElementRef,
    canvasContainerRef: canvasWrapperRef,
    markDirty: markActivity,
    onTap: onLookInsideTap
  });
  useEffect(() => {
    if (lookInsidePageInteractionOpen) {
      let book = detailBookIndex != null ? books[detailBookIndex] : undefined;
      let leafCount = book?.pageCount ? Math.ceil(book.pageCount / 2) : 0;
      let startPage = Math.max(0, book?.startPage ?? catalogue.S);
      let savedPage = book ? (0, hub.getSavedLookInsidePage)(book.id) : null;
      setLookInsidePageIndex(leafCount > 0 ? Math.min(savedPage != null ? Math.max(0, savedPage) : startPage, leafCount) : savedPage != null ? Math.max(0, savedPage) : startPage);
    }
  }, [lookInsidePageInteractionOpen, detailBookIndex, books, setLookInsidePageIndex]);
  useEffect(() => {
    if (!lookInsidePageInteractionOpen || detailBookIndex == null) {
      return;
    }
    let book = books[detailBookIndex];
    if (book) {
      (0, hub.setSavedLookInsidePage)(book.id, lookInsidePageIndex);
    }
  }, [lookInsidePageIndex, lookInsidePageInteractionOpen, detailBookIndex, books]);
  useEffect(() => {
    if (!lookInsidePageInteractionOpen) {
      return;
    }
    let frame = requestAnimationFrame(() => lookInsideDrag.refreshHoverToTop());
    return () => cancelAnimationFrame(frame);
  }, [lookInsidePageIndex, lookInsidePageInteractionOpen, lookInsideDrag]);
  let onCanvasMouseDown = useCallback(e => {
    if (dragEnabled && !lookInsidePageInteractionOpen) {
      handlers.onMouseDown(e);
    }
  }, [dragEnabled, lookInsidePageInteractionOpen, handlers]);
  let onLookInsidePointerDown = useCallback(e => !!lookInsidePageInteractionOpen && !!pageTurnReady && !!pagesHost && (lookInsideDrag.onPointerDown(e, undefined, {
    allowGather: e.pointerType !== "touch"
  }), lookInsideDrag.isDragging), [lookInsidePageInteractionOpen, pageTurnReady, pagesHost, lookInsideDrag]);
  useEffect(() => {
    let onPointerUp = e => {
      if (!e.type.startsWith("touch") && e.pointerType !== "touch" && lookInsideDrag.isDragging) {
        lookInsideDrag.onPointerUp(e);
      }
    };
    let onPointerMove = e => {
      if (e.pointerType !== "touch") {
        if (lookInsideDrag.isDragging) {
          lookInsideDrag.onPointerMove(e);
        } else if (lookInsidePageInteractionOpen && pageTurnReady && pagesHost) {
          lookInsideDrag.onHover(e);
        }
      }
    };
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("mouseup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("touchend", onPointerUp);
    window.addEventListener("touchcancel", onPointerUp);
    window.addEventListener("pointermove", onPointerMove);
    return () => {
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("mouseup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("touchend", onPointerUp);
      window.removeEventListener("touchcancel", onPointerUp);
      window.removeEventListener("pointermove", onPointerMove);
      lookInsideDrag.onHoverEnd();
    };
  }, [lookInsideDrag, lookInsidePageInteractionOpen, pageTurnReady, pagesHost]);
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let tracking = false;
    let horizontal = false;
    let lastX = 0;
    let lastY = 0;
    let tracker = (0, velocityTracker.f)();
    let gesture = hub.spineTouchGestureLiveRef.current;
    let publish = () => {
      gesture.tracking = tracking;
      gesture.horizontal = horizontal;
      gesture.startX = startX;
      gesture.startY = startY;
    };
    let stopShelfWatch = (0, iosSectionWatch.x)(() => (0, scrollSection.n)() === "shelf");
    let onTouchStart = event => {
      if (event.touches.length !== 1 && tracking && horizontal) {
        (0, hub.endSpineDrag)(0);
      }
      tracking = false;
      publish();
      if (event.touches.length !== 1) {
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
      if (pageInteractionOpenRef.current) {
        (0, debugScroll.T)("books.touchGate", "look-inside");
        return;
      }
      let wrapper = canvasWrapperRef?.current;
      if (wrapper) {
        let rect = wrapper.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
          (0, debugScroll.T)("books.touchGate", "canvas-offscreen");
          return;
        }
      }
      let touch = event.touches[0];
      if (!touch) {
        return;
      }
      if ((0, magnifierState.r)(touch.clientX, touch.clientY)) {
        (0, debugScroll.T)("books.touchGate", "magnifier");
        return;
      }
      let band = hub.spineRowTouchBandLiveRef.current;
      if (touch.clientY < band.top || touch.clientY > band.bottom) {
        (0, debugScroll.T)("books.touchGate", `off-band y=${Math.round(touch.clientY)} band=${Math.round(band.top)}..${Math.round(band.bottom)}`);
      } else if ((0, hub.spineRowTakesSwipe)()) {
        (0, debugScroll.T)("books.touchGate", `took assemble=${hub.spineRowAssembleLiveRef.current.toFixed(2)}`);
        startX = touch.clientX;
        startY = touch.clientY;
        lastX = touch.clientX;
        lastY = touch.clientY;
        tracking = true;
        horizontal = false;
        publish();
      } else {
        (0, debugScroll.T)("books.touchGate", `row-held assemble=${hub.spineRowAssembleLiveRef.current.toFixed(2)}`);
      }
    };
    let onTouchMove = event => {
      if (!tracking) {
        return;
      }
      let touch = event.touches[0];
      if (!touch) {
        return;
      }
      let dx = touch.clientX - startX;
      let dy = touch.clientY - startY;
      if (!horizontal) {
        if (Math.hypot(dx, dy) < 8) {
          return;
        }
        horizontal = Math.abs(dx) > Math.abs(dy);
        (0, debugScroll.T)("books.touchAxis", horizontal ? "horizontal" : `vertical dx=${Math.round(dx)} dy=${Math.round(dy)}`);
        if (!horizontal) {
          tracking = false;
          publish();
          return;
        }
        publish();
        (0, hub.beginSpineDrag)();
        tracker.reset(touch.clientX, performance.now());
        lastX = touch.clientX;
      }
      (0, hub.moveSpineDrag)(touch.clientX - lastX);
      tracker.add(touch.clientX, performance.now());
      if (rotationVelocityRef?.current) {
        let rowDy = touch.clientY - lastY;
        rotationVelocityRef.current.y += rowDy * 0.003;
      }
      lastX = touch.clientX;
      lastY = touch.clientY;
    };
    let onTouchEnd = e => {
      if (tracking) {
        tracking = false;
        publish();
        if (horizontal) {
          (0, hub.endSpineDrag)(e.type === "touchcancel" ? 0 : tracker.release(performance.now()));
        }
      }
    };
    window.addEventListener("touchstart", onTouchStart, {
      passive: true
    });
    window.addEventListener("touchmove", onTouchMove, {
      passive: true
    });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);
    return () => {
      stopShelfWatch();
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      if (tracking && horizontal) {
        (0, hub.endSpineDrag)(0);
      }
    };
  }, [books.length]);
  let lookInsidePortalActive = !!lookInsideOpenProgressRef && pagesHost != null && (isDetailOpen && detailBookIndex != null && lookInsidePageInteractionOpen || portalHoldFramesRef.current > 0 || detailBookIndex != null && lookInsideVisible);
  useEffect(() => {
    lookInsideActiveRef.current = lookInsidePortalActive;
    if (lookInsidePortalActive) {
      markActivity();
    }
  }, [lookInsidePortalActive]);
  return jsxs(Fragment, {
    children: [hudsOpen ? jsxs(hudPortal.f, {
      children: [jsx(PerfPanel, {
        bookCount: books.length,
        onCanvasRemount: remountCanvas,
        r3fEnabled: r3fEnabled,
        bgEnabled: backgroundEnabled,
        onR3fToggle: setR3fEnabled,
        onBgToggle: setBackgroundEnabled
      }), jsx(bookConfigHud.x, {
        bookConfig: books[activeBookIndex]
      }), hub.SHOW_HOME_STACK_LIGHTS_HUD && jsx(lightsHud.f, {
        inline: true
      }), jsx(hatLightsHud.f, {
        inline: true
      }), jsx(cloudsHud.f, {
        inline: true
      }), jsx(shadowHud.f, {
        inline: true
      }), productionViewerActive && jsx(productionViewerHud.f, {
        inline: true,
        currentView: productionViewerView
      }), jsx(lookInsidePhysicsHud.f, {
        inline: true,
        activeBookId: activeBookId,
        activeBookTitle: books[activeBookIndex]?.title,
        ebookHover,
        hologramForceOn: hologramForced,
        onHologramForceToggle: setHologramForced,
        audiobookHover,
        radioForceOn: radioForced,
        onRadioForceToggle: setRadioForced,
        bend: portalBend,
        gravityMul: portalGravityMul,
        bendFalloff: portalBendFalloff,
        stretch: portalStretch,
        spineRotDeg: portalSpineRotDeg,
        damping: portalDamping,
        curlStrength: portalCurlStrength,
        curlFalloff: portalCurlFalloff,
        groundOpenDeg: portalGroundOpenDeg,
        wireframe: bookWireframe,
        onBendChange: setPortalBend,
        onGravityMulChange: setPortalGravityMul,
        onBendFalloffChange: setPortalBendFalloff,
        onStretchChange: setPortalStretch,
        onSpineRotDegChange: setPortalSpineRotDeg,
        onDampingChange: setPortalDamping,
        onCurlStrengthChange: setPortalCurlStrength,
        onCurlFalloffChange: setPortalCurlFalloff,
        onGroundOpenDegChange: setPortalGroundOpenDeg,
        onWireframeChange: setBookWireframe
      }), jsx(zinePhysicsHud.f, {
        inline: true,
        stiffness: zineStiffness,
        gravity: zineGravity,
        damping: zineDamping,
        bendFalloff: zineBendFalloff,
        curlStrength: zineCurlStrength,
        curlFalloff: zineCurlFalloff,
        tipFoldStrength: zineTipFoldStrength,
        tipFoldFalloff: zineTipFoldFalloff,
        groundOpenDeg: zineGroundOpenDeg,
        wireframe: zineWireframe,
        onStiffnessChange: setZineStiffness,
        onGravityChange: setZineGravity,
        onDampingChange: setZineDamping,
        onBendFalloffChange: setZineBendFalloff,
        onCurlStrengthChange: setZineCurlStrength,
        onCurlFalloffChange: setZineCurlFalloff,
        onTipFoldStrengthChange: setZineTipFoldStrength,
        onTipFoldFalloffChange: setZineTipFoldFalloff,
        onGroundOpenDegChange: setZineGroundOpenDeg,
        onWireframeChange: setZineWireframe
      }), jsx(creasePinHud.f, {
        inline: true
      }), showCoverDiagnostics && jsx(coverDiagnosticsHud.f, {
        snapshotRef: coverDiagnosticsSnapshotRef,
        inline: true
      })]
    }) : null, jsx(bookHitRects.f, {
      bookCount: books.length,
      debug: debugOverlay,
      lookInsidePageInteractionOpen: !!lookInsidePageInteractionOpen,
      lookInsidePeekOpen,
      isDragging,
      startBookRotate: onCanvasMouseDown,
      lookInsideOnPointerDown: onLookInsidePointerDown,
      onLookInsideCoverClick: onLookInsideTap,
      onDetailHover: index => {
        if (index != null || !isDragging && !lookInsideDrag.isDragging) {
          setDetailBookHovered(index != null && index === detailBookIndex);
        }
      },
      onBookOpen,
      onBrowseBookGrab,
      onDetailBookClick,
      onCartHover: onCartStackBookHover,
      onCartClick: onCartStackBookClick,
      onBrowseHover: setHoverIndex,
      onBookPointerDown: () => {
        if (!hub.homeStackIsMobileLiveRef.current) {
          setBookPointerHeld(true);
        }
      },
      setBookHovered: setBookHovered,
      detailRectElRef: canvasElementRef,
      canvasContainerRef: canvasWrapperRef,
      cartOpen: stackMode === "cart",
      isScrolling: isScrolling
    }), jsx(CanvasContainerModule.f, {
      ref: canvasWrapperRef,
      style: {
        display: r3fEnabled ? undefined : "none",
        clipPath: cartTransitioning && !orderConfirmationActive ? "none" : undefined,
        "--cart-scene-clip-blend": stackMode === "cart" ? Math.max(0, Math.min(1, cartLayoutBlend)) : 0
      },
      $receiptCard: orderConfirmationActive,
      $isDetailOpen: isDetailOpen,
      $stackAboveCartBackdrop: stackMode === "cart" && cartPanelOpen && !cartTransitioning && cartLayoutBlend >= 1,
      $hologramActive: ebookHover || audiobookHover || hologramForced,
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
          } else if (!pointerDownRef.current.moved && Math.max(lookInsideCoverProgressRef?.current ?? 0, lookInsideOpenProgressRef?.current ?? 0) > 0.001) {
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
        onCreated: state => {
          let gl = state.gl;
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFShadowMap;
        },
        children: [jsx(GLDebugProbe, {
          name: "bookstack"
        }), !frameloopPaused && jsx(RenderDriver, {
          lookInsideOpenRef: lookInsideCoverProgressRef ?? lookInsideOpenProgressRef,
          detailOpenRef: detailOpenRef
        }), renderGateConfig.enabled && jsx(renderGate.f, {
          leased: activeReason,
          takeDirty: consumeRenderRequest,
          suspended: magnifierActive || effectSuspended,
          debug: renderGateConfig.debug,
          ignoreUniform: isIdleEffectUniform
        }), jsx(ScrollRowSmoother, {
          rawRef: scrollProgressSource,
          smoothedRef: smoothedScrollRef
        }), jsx(CartClipBlendDriver, {
          motionRef: cartMotionRef,
          containerRef: canvasWrapperRef,
          cartMode: stackMode === "cart",
          layoutBlend: cartLayoutBlend,
          onRest: onCartMotionRest
        }), jsx(ShadowMapSync, {}), hudsOpen && jsx(statsPanel.f, {}), jsx(PoseStateSync, {
          stackMode,
          detailOpenRef: detailOpenRef,
          lookInsideRefs: [lookInsideCoverProgressRef, lookInsideOpenProgressRef],
          zineOpen: !!zineOpen,
          activeBookIndex,
          detailBookIndex: detailBookIndex ?? null
        }), jsx(CameraRig, {
          parallaxDisabled: productionViewerActive || stackMode === "cart",
          skipIntro,
          introDuration: introDurationRef.current,
          cartHoveredLine: cartHoverBounds
        }), jsx(trailEffect.f, {
          cartSmearAllowed: !cartHasItems,
          activeBookInCart: activeBookInCart && stackMode !== "cart",
          trailMode: solitaireActive,
          isScrolling: isScrolling,
          clearDrawingBufferNonce
        }), jsx(lookInsideBackdrop.f, {
          lookInsideOpenProgressRef,
          lookInsideCoverProgressRef,
          bookBackgroundColor: books[detailBookIndex ?? activeBookIndex]?.material.palette.backgroundColor,
          bookPaletteColors: backgroundColors,
          zineOpen
        }), jsx(HoldoutCountdown, {
          holdoutFramesRef: portalHoldFramesRef,
          onHoldoutComplete: clearPagesHost,
          lookInsideCoverProgressRef,
          lookInsideOpenProgressRef
        }), jsx(LookInsideActivityWatcher, {
          lipRef: lookInsideOpenProgressRef,
          coverRef: lookInsideCoverProgressRef,
          onChange: setLookInsideVisible
        }), balloonNonce > 0 && jsx(Suspense, {
          fallback: null,
          children: jsx(CharlieBalloon, {})
        }), jsx(ShaderWarmup, {}), jsx(lookInsideWarmup.f, {
          active: lookInsidePortalActive,
          warmKey: detailCoverMaps?.diffuseMapCustom
        }), jsx(activeBookShadowPlane.f, {}), !productionViewerActive && !productionViewerCanvasRaised && !solitaireActive && jsx(shadowCatcher.f, {
          isDetailOpen,
          lookInsideProgressRef: lookInsideOpenProgressRef
        }), jsxs(Suspense, {
          fallback: jsx(EmptyFallback, {}),
          children: [books.map((book, index) => {
            let mode = stackMode === "cart" && cartShelfSlideProgress != null ? "browse" : stackMode;
            let blend = activeBlendById.get(book.id) || 0;
            let isActive = index === activeBookIndex;
            let userRotation = isActive ? rotation : rotationFor(book.id);
            let cartQty = cartQuantitiesByBookId[book.id] ?? 0;
            let isDetailBook = isDetailOpen && detailBookIndex != null && detailBookIndex === index;
            let showsLookInside = (isDetailBook || lookInsideBookRef.current === index) && lookInsideMounted || productionViewerActive && isDetailBook || isDetailBook && homeLookInside;
            let shelfMode = mode === "cart" || isDetailOpen ? mode : (0, catalogue.R)(index, smoothedScrollRef.current) ? "spine" : mode;
            let keepOneCopy = index === catalogue.J && cartQty > 1 && !showsLookInside && !isDetailOpen && scrollProgress - index > 0;
            let stackedCount = (showsLookInside || shelfMode === "spine") && !keepOneCopy ? 1 : Math.min(Math.max(cartQty, 1), 10);
            let inIntroStack = introStackBlend > 0.001 && stackMode !== "cart";
            let inCartShelf = mode === "cart" && cartQty > 0 || inIntroStack;
            let lineCenterY = inIntroStack ? introStackCentersById.get(book.id) ?? cartLayoutMath.V : cartLayout.centersById.get(book.id) ?? cartLayoutMath.V;
            let lookInsideProgress = Math.max(lookInsideCoverProgressRef?.current ?? 0, lookInsideOpenProgressRef?.current ?? 0);
            if (isDetailBook && lookInsideProgress > 0.01 && lookInsideBookRef.current === null) {
              lookInsideBookRef.current = index;
            }
            let lookInsideLingers = lookInsideBookRef.current === index && lookInsideProgress > 0.000001;
            let isLookInsideBook = isDetailBook || lookInsideLingers;
            if (lookInsideProgress <= 0.000001) {
              lookInsideBookRef.current = null;
            }
            return jsx(Suspense, {
              fallback: null,
              children: jsx(bookModule.U, {
                config: book,
                index: index,
                onReady: index === restoreIndexRef.current ? onFirstBookRendered : undefined,
                deferTextures: index !== restoreIndexRef.current,
                bookTexPriority: index,
                scrollProgressRef: smoothedScrollRef,
                isActive: isActive,
                userRotation: userRotation,
                blendFactor: blend,
                lookInsidePortalMounted: lookInsidePortalActive && portalDrawn && shownDetailIndex === index,
                lookInsideWireframe: hub.FORCE_ALL_BOOKS_WIREFRAME || bookWireframe && isDetailBook,
                detailHovered: detailBookHovered || coverPeekHovered,
                coverflowPeekHovered,
                isDetailOpen,
                homeLookInside,
                lookInsidePageInteractionOpen,
                detailBookIndex,
                cartDetailBookIndex,
                productionViewerActive,
                productionViewerCanvasRaised,
                productionViewerView,
                introBookIndex: restoreIndexRef.current,
                introDuration: introDurationRef.current,
                skipIntro,
                stackedMeshCount: stackedCount,
                cartFlyTrigger,
                cartFlyBookIndex,
                cartRemoveTrigger,
                cartRemoveBookIndex,
                stackMode: mode === "cart" || isDetailOpen && !homeLookInside ? mode : (0, catalogue.R)(index, smoothedScrollRef.current) ? "spine" : mode,
                zineOpen: zineOpen && isDetailBook,
                cartLineCount: mode === "cart" ? cartLayout.lineCount : inIntroStack ? books.length : 0,
                catalogShelfIndex: index,
                cartLayoutBlend: cartShelfSlideProgress != null ? 0 : Math.max(cartLayoutBlend, inIntroStack ? introStackBlend : 0),
                cartNonCartSlideBlend: cartShelfSlideProgress != null ? 0 : cartNonCartSlideBlend,
                cartStackExitProgress,
                cartShelfSlideProgress,
                cartReturning,
                cartEntry,
                cartEntryClockRef,
                cartMotionRef,
                cartInShelf: inCartShelf,
                veiled: veilNonCartBooks && cartQty === 0,
                cartLineCenterY: lineCenterY,
                cartRevealed: mode !== "cart" || (cartEntry?.visibleBookIndices.includes(index) ?? false) || (cartLayout.revealedIds?.has(book.id) ?? false),
                cartRevealInPlace: cartLayout.inPlaceIds.has(book.id),
                cartRevealRiseWorld: cartLayout.revealRiseById.get(book.id),
                onCoverApplied: coverCallbacksFor(index).applied,
                onCoverLoaded: coverCallbacksFor(index).loaded,
                cartStackFitZ: inIntroStack ? introStackFitZ : cartLayout.fitZ,
                cartHoverHighlightIndex,
                browseHoverIndex: hoverIndex,
                activeStackHovered: bookHovered,
                coverBoneLagRadRef: coverBoneLagRef,
                visibleRotVelRef: isActive ? visibleVelocityRef : undefined,
                spinTargetRef: isActive ? spinTargetRef : undefined,
                invertBackCoverOpenDirection: invertBackCoverOpen,
                lookInsideCollapseStack: isDetailBook && !!lookInsidePageInteractionOpen,
                lookInsideOpenProgressRef: isLookInsideBook ? lookInsideCoverProgressRef : undefined,
                lookInsidePageProgressRef: isLookInsideBook ? lookInsideOpenProgressRef : undefined,
                lookInsideReadProgressRef: isLookInsideBook ? pageProgressRef : undefined,
                lookInsideExtraYawRadRef: isLookInsideBook ? debugYawRef : undefined,
                lookInsideExtraPitchRadRef: isLookInsideBook ? debugPitchRef : undefined,
                onLookInsideRotationSettled: isLookInsideBook ? onCommitRotation : undefined,
                onPages2HostForLookInside: isLookInsideBook ? offerPagesHost : undefined,
                shelfPointerDown: isBookDrag,
                dragLiftActive: (isActive || isDetailBook || stackMode === "spine" && hoverIndex === index) && bookPointerHeld,
                coverFlapStackCoupleRef: coverFlapCoupleRef,
                coverDiagHudKb: coverHudToggled,
                coverDiagnosticsSnapshotOutRef: coverDiagnosticsSnapshotRef
              })
            }, book.id);
          }), cartZineOrder.map(bookId => {
            let book = books.find(e => e.id === bookId);
            return jsx(CartZineStack, {
              bookId: bookId,
              pages: (0, zineAssets.f)(bookId),
              fallbackColor: book?.backgroundColor,
              line: cartLayout.zineLines.find(e => e.bookId === bookId) ?? null,
              cartLayoutBlend: cartShelfSlideProgress != null ? 0 : cartLayoutBlend,
              cartStackExitProgress,
              cartMotionRef,
              catalogIndex: book ? books.indexOf(book) : -1,
              cartEntry,
              cartEntryClockRef
            }, `zine:${bookId}`);
          }), lookInsidePortalActive ? jsxs(Suspense, {
            fallback: null,
            children: [jsx(lookInsidePortal.f, {
              host: pagesHost,
              lookInsideOpenProgressRef,
              lookInsideCoverProgressRef,
              lookInsidePageInteractionOpen,
              onPhysicsPortalAfterClose: resetPhysics,
              onDrawnChange: setPortalDrawn,
              physicsResetNonce: physicsResetNonce,
              currentPage: lookInsidePageIndex,
              onTopTexturesReady: onLookInsideTopTexturesReady,
              onPageSettled: onLookInsidePageSettled,
              preparePages: lookInsidePreparePages,
              markerBookId: shownDetailIndex != null ? books[shownDetailIndex]?.id : undefined,
              onTurnComplete: onLookInsideTurnComplete,
              chunkGestureRef: chunkGestureRef,
              onChunkTurnComplete: onLookInsideFlip,
              allPageStatesRef: lookInsidePageStatesRef,
              stiffness: portalBend * portalGravityMul,
              gravity: portalSpineRotDeg,
              damping: portalDamping,
              bendFalloff: portalBendFalloff,
              curlStrength: portalCurlStrength,
              curlFalloff: portalCurlFalloff,
              stretch: portalStretch,
              wireframe: bookWireframe,
              groundOpenDeg: portalGroundOpenDeg,
              interiorShadingFromBook: detailCoverMaps,
              useBookMatchedInteriorShading: detailCoverMaps != null,
              pageAssets: detailPages,
              bookThicknessRatio: detailThicknessScale,
              stackThicknessPct: shownDetailIndex != null ? books[shownDetailIndex]?.stackThicknessPct : undefined,
              pageColor: shownDetailIndex != null ? books[shownDetailIndex]?.pageColor : undefined,
              pageFrameProbeRef: pageFrameProbeRef,
              spineAnchorRef: spineAnchorRef
            }), jsx(spineAnchor.f, {
              targetRef: spineAnchorRef
            })]
          }) : null, getPencilBookRect && lookInsidePageInteractionOpen && pagesHost && shownDetailIndex != null ? jsx(pencilOverlay.f, {
            visible: true,
            tool: "highlighter",
            host: pagesHost,
            bookId: books[shownDetailIndex]?.id ?? null,
            getBookRect: getPencilBookRect
          }) : null, zineReading ? jsx(Suspense, {
            fallback: null,
            children: jsx(zineReader.f, {
              hovered: zineHovered,
              zoomed: zineOpen,
              pageTexturePairs: zineLeaves,
              allPageStatesRef: zinePageStatesRef,
              currentPage: zinePageIndex,
              setCurrentPage: setZinePageIndex,
              onTurnComplete: onZineTurnComplete,
              stiffness: zineStiffness,
              gravity: zineGravity,
              damping: zineDamping,
              bendFalloff: zineBendFalloff,
              curlStrength: zineCurlStrength,
              curlFalloff: zineCurlFalloff,
              tipFoldStrength: zineTipFoldStrength,
              tipFoldFalloff: zineTipFoldFalloff,
              groundOpenDeg: zineGroundOpenDeg,
              wireframe: zineWireframe,
              markerBookId: zineKey,
              onMarkerHost: setZineMarkerHost
            }, zineLeaves.length)
          }) : null, zineReading && zineMarkerHost && zineKey ? jsx(pencilOverlay.f, {
            visible: true,
            tool: "highlighter",
            host: zineMarkerHost,
            bookId: zineKey,
            getBookRect: zineRect
          }) : null]
        }), jsx(hologramEffect.U, {
          active: ebookHover || audiobookHover || hologramForced
        }), jsx(radioEffect.U, {
          active: audiobookHover || radioForced
        }), magnifierActive && !effectSuspended && jsx(Magnifier, {}), jsx(fourUpView.j, {}), effectSuspended && jsx(fourUpView.G, {})]
      }, `gl-${canvasKey}`)
    }), jsx(websiteToggleHud.f, {}), jsx(bookExportHud.f, {
      books,
      bookIndex: hasDetailBook ? detailBookIndex : activeBookIndex
    }), zineReading ? jsx("div", {
      ref: zineRectElementRef,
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
          setPagePointerHeld(true);
          if (zinePageIndexRef.current <= 0 || zinePageIndexRef.current >= zineLeafCountRef.current) {
            zinePressRef.current = {
              x: e.clientX,
              y: e.clientY,
              t: performance.now()
            };
            if (zinePageIndexRef.current <= 0) {
              onCanvasMouseDown(e);
            }
            return;
          }
          zineDrag.onPointerDown(e);
        }
      },
      onPointerUp: e => {
        let t = zinePressRef.current;
        zinePressRef.current = null;
        if (t && e.pointerType !== "touch" && !(performance.now() - t.t > 500) && !(Math.hypot(e.clientX - t.x, e.clientY - t.y) > hub.POINTER_OPEN_DETAIL_MAX_PX)) {
          if (zinePageIndexRef.current <= 0) {
            (0, soundBridge.z)("forward", 0);
            setZinePageIndex(e => Math.min(zineLeafCountRef.current, e + 1));
          } else if (zinePageIndexRef.current >= zineLeafCountRef.current) {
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
      return BookStack;
    case "J":
      return markActivity;
    case "G":
      return bookLimitRef;
  }
  return undefined;
}
export const m76489 = __ns(m76489$);
