// @ts-nocheck -- port of stripe.press module 2449: `Book`, one book on the shelf (cover, spine row seat, hero fit, zine fan),
// unminified with webcrack, converted by scripts/stripe-press-port/convert-group.js and renamed with rename.js
// (every pass checked with normalize.js). Types are still to come.
// Plan and status: docs/stripe-port/PLAN.md.
import { useFrame } from "@react-three/fiber";
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import * as THREE from "three";
import * as zineAssets from "../stand-ins/zine-assets";
import * as sceneMath from "../scene-math";
import * as catalogue from "../catalogue";
import * as soundBridge from "../sound-bridge";
import * as hub from "../hub";
import * as debugScroll from "../stand-ins/debug-scroll";
import { __ns } from "./ns";
// lazy-exports: done

import { m41585$ } from "./m41585";
import { m3055$ } from "./m3055";
import { m1364$ } from "./m1364";
import { m50883$, m76765$ } from "./m50883";
import { m70841$, m76805$ } from "./m70841";
import { m45610$ } from "./m73726";
import { m62178$ } from "./m62178";
import { m60444$ } from "./m60444";
import { m94086$ } from "./m94086";
import { m82747$ } from "./m82747";
import { m98203$ } from "./m98203";
import { m76489$ } from "./m76489";
import { m19592$ } from "./m19592";
import { m64691$ } from "./m64691";
import { m72646$ } from "./m72646";
import { m68529$ } from "./m68529";
import { m1895$ } from "./m32770";
import { m43612$ } from "./m43612";
import { m72889$ } from "./m72889";
import { m97967$ } from "./m97967";
import { m17736$ } from "./m91519";
import { m88739$ } from "./m88739";
let firstSpineBookIndex;
var bookMesh = __ns(m41585$);
var scrollActivity = __ns(m3055$);
var scrollPosition = __ns(m1364$);
var elementRects = __ns(m76765$);
var offscreenEntry = __ns(m70841$);
var detailBounds = __ns(m45610$);
var scrollPin = __ns(m62178$);
var cartEntryTiming = __ns(m60444$);
var shadowEdgeFit = __ns(m76805$);
var cartLayoutMath = __ns(m94086$);
var stackConstants = __ns(m82747$);
var solitaireBounce = __ns(m98203$);
var bookStack = __ns(m76489$);
var pageTurnState = __ns(m19592$);
var pageTextureCache = __ns(m64691$);
var cartTiming = __ns(m72646$);
var balloonTrigger = __ns(m68529$);
var shadowReceiver = __ns(m1895$);
var hitRectState = __ns(m50883$);
var poseOffsets = __ns(m43612$);
var textureLoader = __ns(m72889$);
var zineConstants = __ns(m97967$);
var zineGeometry = __ns(m17736$);
var zineMaterialKit = __ns(m88739$);
let ZINE_FAN_STEP_RAD = Math.PI * 11 / 180;
let ZINE_THICKNESS = zineConstants.T;
let smoothstepRange = (edge0, edge1, x) => {
  let progress = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return progress * progress * (3 - progress * 2);
};
function shortestAngleDelta(fromAngle, toAngle) {
  let delta = toAngle - fromAngle;
  while (delta > Math.PI) {
    delta -= Math.PI * 2;
  }
  while (delta < -Math.PI) {
    delta += Math.PI * 2;
  }
  return delta;
}
function zineSpringStep(value, velocity, target, dt, stiffness) {
  let newVelocity = velocity + (-stiffness * (value - target) - velocity * 3.4) * dt;
  return [value + newVelocity * dt, newVelocity];
}
let ZineCoverMesh = ({
  pages,
  geometry,
  stock,
  threadColor,
  meshRef
}) => {
  let [frontTexture, backTexture] = (0, textureLoader.f)([pages[0], pages[pages.length - 1]]);
  let zineMaterials = useMemo(() => (0, zineMaterialKit.m)({
    front: frontTexture,
    back: backTexture
  }, stock, threadColor), [frontTexture, backTexture, stock, threadColor]);
  useEffect(() => () => {
    zineMaterials.dispose();
  }, [zineMaterials]);
  return jsx("mesh", {
    ref: meshRef,
    geometry,
    material: zineMaterials.materials,
    castShadow: true,
    receiveShadow: true
  });
};
let CoversReadyNotifier = ({
  onReady
}) => {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
};
let ZineFan = ({
  bookIds,
  index,
  scrollProgressRef,
  bookRotRef,
  stackMode,
  onCoversReady
}) => {
  let zineGeometries = useMemo(() => bookIds.map(e => (0, zineGeometry.r)((0, zineGeometry.t)(e))), [bookIds]);
  let zineStock = useMemo(() => (0, zineMaterialKit.k)(), []);
  useEffect(() => () => {
    zineGeometries.forEach(e => e.dispose());
  }, [zineGeometries]);
  useEffect(() => () => {
    zineStock.forEach(e => e.dispose());
  }, [zineStock]);
  let meshRefs = useRef([]);
  let spreadRef = useRef(0);
  let springsRef = useRef([]);
  let lastRotRef = useRef(null);
  let bookScrollPos = (0, catalogue.D)(index);
  useFrame((frameState, delta) => {
    var scrollOffset;
    let dt = Math.min(delta || 0.016, 0.1);
    let targetSpread = stackMode === "browse" ? (scrollOffset = scrollProgressRef.current - bookScrollPos) < 0 ? smoothstepRange(-0.6, -0.1, scrollOffset) : 1 - smoothstepRange(0.08, 0.45, scrollOffset) : 0;
    let prevSpread = spreadRef.current;
    let nextSpread = prevSpread + (targetSpread - prevSpread) * (1 - Math.exp(dt * -6));
    if (Math.abs(targetSpread - nextSpread) < 0.0001) {
      nextSpread = targetSpread;
    }
    spreadRef.current = nextSpread;
    if (nextSpread !== prevSpread) {
      (0, bookStack.J)();
    }
    let bookRot = bookRotRef.current;
    let prevRot = lastRotRef.current;
    let pitchVelocity = prevRot && dt > 0.00001 ? shortestAngleDelta(prevRot.x, bookRot.x) / dt : 0;
    let yawVelocity = prevRot && dt > 0.00001 ? shortestAngleDelta(prevRot.y, bookRot.y) / dt : 0;
    lastRotRef.current = {
      x: bookRot.x,
      y: bookRot.y
    };
    let pitchSwing = Math.max(-1, Math.min(1, pitchVelocity / 20));
    let yawSwing = Math.max(-1, Math.min(1, yawVelocity / 20));
    let facingSign = Math.cos(bookRot.y) >= 0 ? 1 : -1;
    let swingMagnitude = Math.min(1, Math.abs(pitchSwing) + Math.abs(yawSwing));
    let zineCount = bookIds.length;
    let fanPivotY = -(zineConstants.Z / 2 * 0.9);
    for (let e = 0; e < zineCount; e += 1) {
      let zineMesh = meshRefs.current[e];
      if (!zineMesh) {
        continue;
      }
      let fanOffset = e - (zineCount - 1) / 2;
      let zineSpring = springsRef.current[e];
      if (!zineSpring) {
        zineSpring = {
          fan: 0,
          fanV: 0,
          y: 0,
          yV: 0,
          x: 0,
          xV: 0
        };
        springsRef.current[e] = zineSpring;
      }
      let springStiffness = 70 / (1 + Math.abs(fanOffset) * 0.5);
      [zineSpring.fan, zineSpring.fanV] = zineSpringStep(zineSpring.fan, zineSpring.fanV, yawSwing * 1.1, dt, springStiffness);
      [zineSpring.y, zineSpring.yV] = zineSpringStep(zineSpring.y, zineSpring.yV, pitchSwing * 0.6 * fanOffset * facingSign, dt, springStiffness);
      [zineSpring.x, zineSpring.xV] = zineSpringStep(zineSpring.x, zineSpring.xV, swingMagnitude * 0.18 * fanOffset, dt, springStiffness);
      if (Math.abs(zineSpring.fanV) + Math.abs(zineSpring.yV) + Math.abs(zineSpring.xV) > 0.0001 || Math.abs(zineSpring.fan) + Math.abs(zineSpring.y) + Math.abs(zineSpring.x) > 0.0001) {
        (0, bookStack.J)();
      }
      let fanSpread = nextSpread + zineSpring.fan;
      let fanAngle = -fanOffset * ZINE_FAN_STEP_RAD * fanSpread;
      let fanCos = Math.cos(fanAngle);
      let fanSin = Math.sin(fanAngle);
      zineMesh.position.set(fanOffset * ZINE_THICKNESS + zineSpring.x, fanPivotY - fanPivotY * fanCos + zineSpring.y, -fanPivotY * fanSin - fanOffset * 1.6 * fanSpread);
      zineMesh.rotation.set(fanAngle, 0, 0);
    }
  });
  return jsx("group", {
    children: jsxs(Suspense, {
      fallback: null,
      children: [bookIds.map((e, t) => {
        let zinePages = (0, zineAssets.f)(e);
        return jsx(ZineCoverMesh, {
          pages: zinePages,
          geometry: zineGeometries[t],
          stock: zineStock,
          threadColor: (0, zineGeometry.w)(e),
          meshRef: e => {
            meshRefs.current[t] = e;
          }
        }, e);
      }), jsx(CoversReadyNotifier, {
        onReady: onCoversReady
      })]
    })
  });
};
let ROW_CULL_ENABLED = new URLSearchParams(window.location.search).get("rowcull") !== "0";
let COVER_FORWARD_AXIS = new THREE.Vector3(0, 0, 1);
let coverWorldQuat = new THREE.Quaternion();
let coverNormalScratch = new THREE.Vector3();
let lerpScalar = (e, t, r) => e + (t - e) * r;
let TAU = Math.PI * 2;
new THREE.Euler(0, 0, 0);
new THREE.Vector3(0, 1, 0);
new THREE.Euler();
let pointerRayOrigin = new THREE.Vector3();
let pointerRayDir = new THREE.Vector3();
let stackProjectedPoint = new THREE.Vector3();
new THREE.Vector3(0, 1, 0);
new THREE.Vector3(1, 0, 0);
new THREE.Quaternion();
new THREE.Vector3();
new THREE.Quaternion();
new THREE.Quaternion();
let BROWSE_HOVER_PUSH_Z = stackConstants.d * 1.5;
let FRONT_COVER_PEEK_RAD = Math.PI * 5 / 180;
let stackWorldInverse = new THREE.Matrix4();
let COPY_FAN_YAW_RAD = Math.PI * 30 / 180;
let COPY_FAN_TILT_RAD = Math.PI * 60 / 180;
let COPY_CLEARANCE_YAW_FACTOR = cartLayoutMath.i * 15.88;
let COPY_CLEARANCE_ROLL_FACTOR = cartLayoutMath.i * 11.84;
let X_AXIS = new THREE.Vector3(1, 0, 0);
let Y_AXIS = new THREE.Vector3(0, 1, 0);
let dragQuat = new THREE.Quaternion();
let dragPitchQuat = new THREE.Quaternion();
let bookWorldQuat = new THREE.Quaternion();
let bookWorldQuatInverse = new THREE.Quaternion();
let restEuler = new THREE.Euler();
let ROTATION_STEP_IDLE_S = 1 / 120;
let ROTATION_STEP_DRAG_S = 1 / 240;
function copySpringStep(value, velocity, target, dt) {
  let newVelocity = velocity + ((value - target) * -80 - velocity * 11) * dt;
  return [value + newVelocity * dt, newVelocity];
}
let shadowCatcherBox = new THREE.Box3();
let stackBox = new THREE.Box3();
let ZINE_COVER_YAW_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
let zineCoverWorldQuat = new THREE.Quaternion();
function signedAngleDelta(fromAngle, toAngle) {
  let delta = toAngle - fromAngle;
  while (delta > Math.PI) {
    delta -= TAU;
  }
  while (delta < -Math.PI) {
    delta += TAU;
  }
  return delta;
}
function wrapAngleToPi(angle) {
  return angle - TAU * Math.round(angle / TAU);
}
let SPINE_QUAT_AHEAD = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI * 75 / 180, 0)).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
let SPINE_QUAT_BEHIND = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI * 155 / 180, 0)).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
let CART_LINE_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (90 - stackConstants.k) * Math.PI / 180, 0)).premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)));
let SHELF_REST_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI * -28 / 180, Math.PI * 32 / 180, Math.PI * 12 / 180));
let userRotatedRestQuat = new THREE.Quaternion();
let userRotationQuat = new THREE.Quaternion();
let userRotationEuler = new THREE.Euler();
let FRONT_FACING_ROTATION = {
  x: 0,
  y: -(Math.PI * 0.5),
  z: 0
};
let IDENTITY_QUAT = new THREE.Quaternion();
let QUARTER_TURN_YAW_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0));
let shelfYawedQuat = new THREE.Quaternion();
let spineYawQuat = new THREE.Quaternion();
let restBlendQuat = new THREE.Quaternion();
let restRotationQuat = new THREE.Quaternion();
let restRotationEuler = new THREE.Euler();
let footprintQuat = new THREE.Quaternion();
let footprintAxis = new THREE.Vector3();
let spineRowCenters = (() => {
  let e = hub.spineDisplayOrder.map(e => catalogue.I[e].material.material.thickness);
  let centers = (0, cartLayoutMath.c)(e);
  let centersByBook = Array(catalogue.I.length);
  for (let e = 0; e < hub.spineDisplayOrder.length; e++) {
    centersByBook[hub.spineDisplayOrder[e]] = centers[e];
  }
  return centersByBook;
})();
let spineRowOffsets = spineRowCenters.map(e => e - (spineRowCenters[catalogue.J] ?? 0));
let MOBILE_SPINE_SCALE = hub.MOBILE_BOOK_SCALE * hub.MOBILE_SPINE_BOOK_SCALE_BOOST * hub.MOBILE_SPINE_ROW_SCALE;
let mobileSpineRowCenters = (() => {
  let e = hub.spineDisplayOrder.map(e => catalogue.I[e].material.material.thickness * MOBILE_SPINE_SCALE);
  let centers = (0, cartLayoutMath.c)(e, hub.SPINE_ROW_GAP_MOBILE_WORLD);
  let centersByBook = Array(catalogue.I.length);
  for (let e = 0; e < hub.spineDisplayOrder.length; e++) {
    centersByBook[hub.spineDisplayOrder[e]] = centers[e];
  }
  return centersByBook;
})();
let mobileSpineRowOffsets = mobileSpineRowCenters.map(e => e - (mobileSpineRowCenters[catalogue.J] ?? 0));
let spineThicknesses = catalogue.I.map(e => (0, cartLayoutMath.F)(e.material.material.thickness));
let mobileSpineThicknesses = spineThicknesses.map(e => e * MOBILE_SPINE_SCALE);
let maxSpineThickness = Math.max(0, ...spineThicknesses);
let mobileMaxSpineThickness = Math.max(0, ...mobileSpineThicknesses);
let spineRowStartOffset = (spineRowOffsets[firstSpineBookIndex = hub.spineDisplayOrder[0]] ?? 0) - (spineThicknesses[firstSpineBookIndex] ?? 0) / 2;
function spineRowScrollSpeed(isMobile) {
  if (isMobile) {
    return hub.SPINE_ROW_SCROLL_SPEED;
  } else {
    return hub.SPINE_ROW_SCROLL_SPEED * DESKTOP_SPINE_SPEED_MULT;
  }
}
let DESKTOP_SPINE_SPEED_MULT = 1.5;
function spineRowSeatLead(isMobile) {
  let travelAtSeat = (0, hub.spineRowTravelInverse)(0.48);
  return hub.SPINE_ROW_SEAT_SEGMENT_FRAC + 1.5 - travelAtSeat / spineRowScrollSpeed(isMobile);
}
function spineRowEndProgress(isMobile) {
  return (0, hub.spineRowTravelInverse)(0.48) / spineRowScrollSpeed(isMobile) + (catalogue.K - 1.5) + spineRowSeatLead(isMobile);
}
function spineRowEndProgressLive(isMobile) {
  return (0, hub.spineRowTravelInverse)(0.48) / spineRowScrollSpeed(isMobile) + (catalogue.K - hub.spineRowEarlyStartLiveRef.current) + spineRowSeatLead(isMobile) - !isMobile * 0.3;
}
function spineRowEndProgressAt(fraction, isMobile) {
  let clamped = Math.max(0, Math.min(1, fraction));
  let easedFraction = clamped < 0.5 ? Math.sqrt(clamped / 2) : 1 - Math.sqrt((1 - clamped) * 2) / 2;
  return (0, hub.spineRowTravelInverse)(0.48 + easedFraction * 0.52) / spineRowScrollSpeed(isMobile) + (catalogue.K - hub.spineRowEarlyStartLiveRef.current) + spineRowSeatLead(isMobile) - !isMobile * 0.3;
}
let rowAssembleSpring = {
  value: 0,
  vel: {
    v: 0
  },
  t: -1
};
let rowGate = {
  value: 0,
  vel: {
    v: 0
  },
  released: false,
  activated: false,
  leaving: false,
  leaveStartT: -1,
  leaveFrom: 0,
  peakT: 0,
  leaveAtT: 0
};
function titlesClearLift() {
  if ((window.innerWidth || 0) < 900) {
    return 0;
  }
  let titlesClearLinePx = hub.homeTitlesClearLinePxLiveRef.current;
  let seatGeom = hub.spineRowSeatGeomLiveRef.current;
  if (titlesClearLinePx != null && seatGeom.valid && seatGeom.exitTarget > 0) {
    return Math.max(0, (0, hub.spineRowLiftForTopPx)(titlesClearLinePx));
  } else {
    return 0;
  }
}
function rowGateCeiling(rotateProgress) {
  let leaveAt;
  let leaveSpan;
  return 1 - ((leaveSpan = (leaveAt = rowGate.leaveAtT) - 0) > 0.001 ? Math.max(0, Math.min(1, (leaveAt - rotateProgress) / leaveSpan)) : +(leaveAt > 0));
}
let rowExitFollow = {
  value: 0,
  vel: {
    v: 0
  },
  speed: 0,
  y: -1,
  fastW: 0,
  goal: 0
};
function spineRowFollowTime(baseSeconds) {
  return Math.max(hub.SPINE_ROW_FOLLOW_LAG_MIN_S, (0, hub.bookFollowTime)(baseSeconds) * hub.spineRowFollowTuneLiveRef.current.lagMul);
}
function slotFollowTime(slotDelta) {
  return spineRowFollowTime(0.025 + Math.min(Math.abs(slotDelta), MAX_SLOT_DISTANCE) / MAX_SLOT_DISTANCE * 0.425);
}
function slotDistanceWeight(slotDelta) {
  return 1 - Math.exp(-Math.abs(slotDelta) / 8);
}
let MAX_SLOT_DISTANCE = 12;
function slotStaggerRamp(progress, slotDelta) {
  let distanceFraction = Math.min(Math.abs(slotDelta), MAX_SLOT_DISTANCE) / MAX_SLOT_DISTANCE;
  return (0, sceneMath.j)(0.12 + distanceFraction * -0.039999999999999994, 1, progress);
}
let balloonBookIndex = catalogue.I.findIndex(e => e.id === "pca");
let viewportProbe = new THREE.Vector3();
let viewportProbeAtBook = new THREE.Vector3();
let projectedPoint = new THREE.Vector3();
let unprojectedPoint = new THREE.Vector3();
let unprojectedRay = new THREE.Vector3();
let easeInOutQuad = e => e < 0.5 ? e * 2 * e : 1 - (e * -2 + 2) ** 2 / 2;
let ROW_LEAVE_PROGRESS = easeInOutQuad(Math.min(1, hub.LAST_FEATURED_BG_LIFT_RAMP_PROGRESS / 0.68));
let ROW_REARM_PROGRESS = Math.min(1, ROW_LEAVE_PROGRESS + 0.02);
let LAST_FEATURED_RAMP_FRACTION = Math.min(1, hub.LAST_FEATURED_BG_LIFT_RAMP_PROGRESS / 0.68);
let smootherstep = e => e * e * e * (e * (e * 6 - 15) + 10);
let jumpPosition = new THREE.Vector3();
let jumpQuat = new THREE.Quaternion();
let jumpScale = new THREE.Vector3();
let jumpEuler = new THREE.Euler();
let debugFrame = 0;
let COPY_DEBUG_BOOK_INDEX = (() => {
  if (process.env.NODE_ENV === "production") return -1;
  let param = new URLSearchParams(window.location.search).get("copydbg");
  if (param == null) {
    return -1;
  }
  let parsed = parseInt(param, 10);
  if (Number.isFinite(parsed)) {
    return parsed;
  } else {
    return -1;
  }
})();
let copyDebugText = "";
let copyDebugProbe = new THREE.Vector3();
function quatAngleDeg(ax, ay, az, aw, bx, by, bz, bw) {
  return Math.acos(Math.min(1, Math.abs(ax * bx + ay * by + az * bz + aw * bw))) * 2 * 180 / Math.PI;
}
let HERO_FIT_QUAT = SHELF_REST_QUAT.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2));
let heroFitInverse = new THREE.Matrix4();
let heroFitPoint = new THREE.Vector3();
let heroFitCameraPoint = new THREE.Vector3();
let spineRotationRemaining = e => +(1 - easeInOutQuad((0, hub.scrollRotationProgress)(Math.abs(e), true)));
let scrollSpeedSampler = {
  t: -1,
  y: -1,
  speed: 0,
  w: 0
};
function scrollSpeedBoost(elapsedSeconds) {
  return (1 + function (now) {
    if (scrollSpeedSampler.t === now) {
      return scrollSpeedSampler.w;
    }
    let scrollY = (0, scrollPosition.j)();
    let dt = scrollSpeedSampler.t < 0 ? 0 : now - scrollSpeedSampler.t;
    if (scrollSpeedSampler.y >= 0 && dt > 0) {
      let instantSpeed = Math.abs(scrollY - scrollSpeedSampler.y) / dt / Math.max(1, window.innerHeight);
      scrollSpeedSampler.speed += (instantSpeed - scrollSpeedSampler.speed) * (1 - Math.exp(-dt / 0.12));
    }
    scrollSpeedSampler.t = now;
    scrollSpeedSampler.y = scrollY;
    let speedWeight = (0, sceneMath.j)(1, 2.5, scrollSpeedSampler.speed);
    scrollSpeedSampler.w = Math.max(speedWeight, scrollSpeedSampler.w - dt / 0.6);
    return scrollSpeedSampler.w;
  }(elapsedSeconds) * 0.5) * 2.06;
}
let restQuatInverse = new THREE.Quaternion();
let returnBlendFromQuat = new THREE.Quaternion();
let returnBlendQuat = new THREE.Quaternion();
let poseDebugEuler = new THREE.Euler();
let poseDebugQuat = new THREE.Quaternion();
let detailBookQuat = new THREE.Quaternion();
let lookInsideTargetQuat = new THREE.Quaternion();
let Book = React.memo(({
  config,
  index,
  scrollProgressRef,
  isActive,
  productionViewerActive = false,
  productionViewerCanvasRaised = false,
  productionViewerView = 0,
  userRotation,
  isDetailOpen,
  homeLookInside = false,
  lookInsidePageInteractionOpen = false,
  detailBookIndex,
  lookInsideWireframe = false,
  introBookIndex = 0,
  introDuration = stackConstants.s,
  skipIntro = false,
  onReady,
  deferTextures = false,
  bookTexPriority = 0,
  stackedMeshCount,
  cartFlyTrigger,
  cartFlyBookIndex,
  cartRemoveTrigger,
  cartRemoveBookIndex,
  stackMode = "browse",
  zineOpen = false,
  cartLineCount = 0,
  catalogShelfIndex,
  cartLayoutBlend = 0,
  cartDetailBookIndex = null,
  cartNonCartSlideBlend = 0,
  cartStackExitProgress = null,
  cartShelfSlideProgress = null,
  cartReturning = false,
  cartEntry = null,
  cartEntryClockRef,
  cartMotionRef,
  cartInShelf = true,
  veiled = false,
  cartLineCenterY = cartLayoutMath.V,
  cartRevealed = true,
  cartRevealInPlace = false,
  cartRevealRiseWorld = hub.CART_REVEAL_ENTER_BELOW_WORLD,
  onCoverApplied,
  onCoverLoaded,
  cartStackFitZ = 0,
  cartHoverHighlightIndex = null,
  browseHoverIndex = null,
  activeStackHovered = false,
  coverBoneLagRadRef,
  visibleRotVelRef,
  spinTargetRef,
  invertBackCoverOpenDirection,
  lookInsideCollapseStack = false,
  lookInsideOpenProgressRef,
  lookInsidePageProgressRef,
  lookInsideReadProgressRef,
  lookInsideExtraYawRadRef,
  lookInsideExtraPitchRadRef,
  onLookInsideRotationSettled,
  onPages2HostForLookInside,
  lookInsidePortalMounted,
  shelfPointerDown = false,
  detailHovered = false,
  coverflowPeekHovered = false,
  dragLiftActive = false,
  coverFlapStackCoupleRef,
  coverDiagHudKb,
  coverDiagnosticsSnapshotOutRef
}) => {
  let shelfIndex = catalogShelfIndex ?? index;
  let detailTargetIndex = stackMode === "cart" ? cartDetailBookIndex : detailBookIndex;
  let isDetailView = isDetailOpen && !homeLookInside || stackMode === "cart" && cartDetailBookIndex != null;
  let cartLayoutBlendValue = cartLayoutBlend ?? 0;
  let bookGroupRef = useRef(null);
  let shadowsOffRef = useRef(false);
  let shadowlessMeshesRef = useRef([]);
  let scrollPoseQuatRef = useRef(new THREE.Quaternion());
  let basePositionRef = useRef(new THREE.Vector3());
  let cartRemoveSlideTargetXRef = useRef(null);
  let cartNonShelfModeRef = useRef(null);
  let shownInBrowseRef = useRef(false);
  let cartRemoveSlideOffsetXRef = useRef(0);
  let cartLayoutBlendBeforeReturnRef = useRef(0);
  let cartEntryFrameRef = useRef({
    entry: null,
    y: null,
    framed: true
  });
  let appearScaleRef = useRef(1);
  let cartRemoveStartPoseRef = useRef(null);
  let cartRemovePhaseRef = useRef(null);
  let wasInCartShelfRef = useRef(false);
  let lookInsideOpenOutRef = useRef(0);
  let lookInsideReadingHoldRef = useRef(0.5);
  let zineBackShiftRef = useRef(0);
  let zineSlideXRef = useRef(0);
  let zineShadowsOffRef = useRef(false);
  let cartFlyBounceStartRef = useRef(null);
  let cartSpinStartRef = useRef(null);
  let cartSpinKindRef = useRef(null);
  let lastCartFlyTriggerRef = useRef(0);
  let lastCartRemoveTriggerRef = useRef(0);
  let poseQuatRef = useRef(new THREE.Quaternion());
  let leanQuatRef = useRef(new THREE.Quaternion());
  let scrollRotateProgressRef = useRef(+(index === introBookIndex));
  let coverflowYawSpringRef = useRef({
    value: 0,
    vel: {
      v: 0
    }
  });
  let prevRawRotateProgressRef = useRef(0);
  let seatHoldSpringRef = useRef({
    value: 0,
    vel: {
      v: 0
    }
  });
  let spineUnwindRef = useRef(false);
  let featuredCarryRef = useRef({
    k: 0,
    w: 0,
    dy: 0,
    quat: new THREE.Quaternion()
  });
  let featuredBlendRef = useRef({
    w: 0,
    quat: new THREE.Quaternion()
  });
  let jumpDebugLastPoseRef = useRef({
    has: false,
    px: 0,
    py: 0,
    pz: 0,
    qx: 0,
    qy: 0,
    qz: 0,
    qw: 1
  });
  let jumpDebugRecoveryRef = useRef(null);
  let moveClampRef = useRef({
    pos: null,
    refused: 0
  });
  let pageTurnHoldRef = useRef({
    offset: new THREE.Vector3(),
    hold: false
  });
  let readZoomPanRef = useRef({
    scale: 1,
    dx: 0,
    dy: 0
  });
  let blockBaseRotRef = useRef({
    node: null,
    quaternion: new THREE.Quaternion()
  });
  let poseDebugTermsRef = useRef({
    mode: "",
    rotT: 0,
    rawRotT: 0,
    spineB: 0,
    xBlend: 1,
    selfT: 0,
    joinT: 0,
    asmT: 0,
    shelf: -1,
    isLF: false,
    nby: 0,
    exitA: false,
    bsp: 0,
    boost: 0,
    bpy: 0,
    cny: 0,
    liDrop: 0,
    liP: 0,
    pfy: 0,
    pitch: 0,
    oyl: 0,
    sprog: 0,
    cbt: 0,
    clb: 0,
    ep: -1,
    ma: false,
    sy: 0,
    sx: 0,
    uy: 0,
    ty: 0,
    rl: 0,
    settle: 0,
    inCart: false,
    spinY: 0 / 0,
    uwTy: 0,
    has: false,
    velY: 0
  });
  let lastSlotYawRef = useRef(0);
  let rowSlotFollowRef = useRef({
    value: 0,
    vel: {
      v: 0
    },
    t: -1
  });
  let shelfSlideSpringRef = useRef({
    active: false,
    goal: 0,
    value: 0,
    vel: {
      v: 0
    },
    t: -1
  });
  let prevScrollRotateRef = useRef(+(index === introBookIndex));
  let leanSideRef = useRef((index !== 0) * 0.5);
  let bookEulerRef = useRef({
    x: userRotation.x,
    y: userRotation.y,
    z: 0
  });
  let pointerTiltRef = useRef({
    x: 0,
    y: 0
  });
  let rotationVelocityRef = useRef({
    x: 0,
    y: 0
  });
  let unwoundTargetRef = useRef({
    tx: 0,
    ty: 0,
    px: 0,
    py: 0,
    seq: -1,
    has: false
  });
  let dragSpeedRef = useRef(0);
  let stackBlockRef = useRef(null);
  let cartZineAnchorRef = useRef({
    group: null,
    block: null,
    renderedThickness: 0,
    cartPose: null
  });
  useEffect(() => {
    let zineAnchor = cartZineAnchorRef.current;
    hub.cartZineAnchorsLiveRef.current.set(config.id, zineAnchor);
    return () => {
      if (hub.cartZineAnchorsLiveRef.current.get(config.id) === zineAnchor) {
        hub.cartZineAnchorsLiveRef.current.delete(config.id);
      }
    };
  }, [config.id]);
  let scaleGroupRef = useRef(null);
  let mobileDetailShrinkRef = useRef(null);
  let readingYawRadRef = useRef(0);
  let readingPitchRadRef = useRef(0);
  let readingPitchEasedRef = useRef(hub.LOOK_INSIDE_BACK_PITCH_RAD);
  let prevBookRotRef = useRef({
    x: 0,
    y: 0,
    hasPrev: false
  });
  let stackCopyPhysicsRef = useRef([]);
  let lastHitVersionRef = useRef(-1);
  let lastHitKindRef = useRef(null);
  let frameCountRef = useRef(0);
  let hitRecheckPendingRef = useRef(false);
  let lastWorldMatrixRef = useRef(null);
  let lastShadowDistanceRef = useRef(0);
  let lastWorldMatrixValidRef = useRef(false);
  let stackAnimatingRef = useRef(false);
  let extraCopiesVisibleRef = useRef(false);
  let prevChildCountRef = useRef(0);
  let lateSlideInRef = useRef(1);
  let dragTurnAccumRef = useRef(0);
  let prevBookYawRef = useRef(null);
  let dragTurnActiveRef = useRef(false);
  let detailSettleRef = useRef(0);
  let wasDetailOpenForSettleRef = useRef(false);
  let wasHomeLookInsideRef = useRef(false);
  let spineEntryTriggeredRef = useRef(false);
  let hoveredStackCopyRef = useRef(-1);
  let lastPointerRef = useRef({
    x: 0,
    y: 0
  });
  let collapseKeepIndexRef = useRef(-1);
  let prevCollapseStackRef = useRef(false);
  let stackScaleRef = useRef(1);
  let [renderedMeshCount, setRenderedMeshCount] = useState(stackedMeshCount);
  let [deferredLoadReleased, setDeferredLoadReleased] = useState(false);
  let coverAppliedRef = useRef(!deferTextures);
  let detailEntranceRef = useRef((0, offscreenEntry.f)());
  // Ours (Courtney, 2 Dec: "Keep the flying book on screen until the detail page's book has painted"): the book the open
  // carried into its details stays drawn, with the cover it flew in with, until its own cover is applied. Theirs hides a
  // detail book whose cover isn't ready and slides it back in from off-screen once it is, so a cover that loads only at
  // open made the carried book vanish for the length of the load.
  let carriedInRef = useRef(false);
  React.useLayoutEffect(() => {
    if (!isDetailOpen) {
      hub.detailExitAnimatingLiveRef.current = false;
    }
  }, [isDetailOpen]);
  let appliedCompensationYRef = useRef(0);
  let poseOffsetRef = useRef((0, poseOffsets.h)());
  let boundsPointsCacheRef = useRef(null);
  let heroAlignYRef = useRef(-1.7);
  let returnYOffsetRef = useRef(null);
  let frozenScrollProgressRef = useRef(0);
  let frameStartQuatRef = useRef(new THREE.Quaternion());
  let returnRotDeltaQuatRef = useRef(null);
  let returnYGuardRef = useRef({
    dir: 0,
    lastY: null
  });
  let detailExitLastRef = useRef({
    slide: 0,
    rot: 0,
    reveal: 0
  });
  let detailExitAnimRef = useRef(null);
  let detailRevealRef = useRef(0);
  let detailRoleKeyRef = useRef(-1);
  let worldPosScratchRef = useRef(new THREE.Vector3());
  let shelfOffsetRef = useRef({
    bsp: 0,
    rowPitch: hub.SHELF_ROW_PITCH_WORLD
  });
  let applyScrollRotationForOffset = useCallback(e => {
    let offsetGroup = bookGroupRef.current;
    if (!offsetGroup) {
      return;
    }
    let {
      bsp,
      rowPitch
    } = shelfOffsetRef.current;
    let shelfOffset = bsp + e / rowPitch;
    let offsetRotateProgress = Math.max(scrollRotateProgressRef.current, easeInOutQuad((0, hub.scrollRotationProgress)(Math.abs(shelfOffset), hub.homeStackIsMobileLiveRef.current, shelfOffset > 0)));
    offsetGroup.quaternion.slerpQuaternions(SHELF_REST_QUAT, shelfOffset > 0 ? SPINE_QUAT_AHEAD : SPINE_QUAT_BEHIND, offsetRotateProgress);
  }, []);
  let handleCoverApplied = useCallback(() => {
    coverAppliedRef.current = true;
    onCoverApplied?.();
  }, [onCoverApplied]);
  let handleCoverLoaded = useCallback(() => {
    handleCoverApplied();
    onCoverLoaded?.();
  }, [handleCoverApplied, onCoverLoaded]);
  let deferLoadAllowed = useSyncExternalStore(hub.subscribeDeferLoadAllowed, () => hub.deferLoadAllowedLiveRef.current, () => hub.deferLoadAllowedLiveRef.current);
  useEffect(() => {
    if (deferTextures && deferLoadAllowed) {
      setDeferredLoadReleased(true);
    }
  }, [deferTextures, deferLoadAllowed]);
  let spineRowCoverBatchReleased = useSyncExternalStore(hub.subscribeSpineRowCoverBatch, () => hub.spineRowCoverBatchReleasedLiveRef.current, () => hub.spineRowCoverBatchReleasedLiveRef.current);
  let an = index >= catalogue.V;
  let deferApplyAllowed = deferredLoadReleased && (spineRowCoverBatchReleased || !an || stackMode === "cart" || isDetailView || isActive || isDetailOpen && detailBookIndex === index);
  let [staticPageStackBuilt, setStaticPageStackBuilt] = useState(false);
  let staticPageStackBuiltRef = useRef(false);
  let [coversEvicted, setCoversEvicted] = useState(false);
  let coversEvictedRef = useRef(false);
  let [isMobileViewport, setIsMobileViewport] = useState(() => window.matchMedia("(max-width: 899px)").matches);
  useEffect(() => {
    let mobileQuery = window.matchMedia("(max-width: 899px)");
    let syncIsMobileViewport = () => setIsMobileViewport(mobileQuery.matches);
    syncIsMobileViewport();
    mobileQuery.addEventListener("change", syncIsMobileViewport);
    return () => mobileQuery.removeEventListener("change", syncIsMobileViewport);
  }, []);
  useEffect(() => {
    if (stackedMeshCount > renderedMeshCount) {
      setRenderedMeshCount(stackedMeshCount);
    }
  }, [stackedMeshCount, renderedMeshCount]);
  useEffect(() => {
    (0, bookStack.J)();
  }, [stackedMeshCount, renderedMeshCount]);
  let cartRevealYRef = useRef(null);
  let cartRevealedPrevRef = useRef(false);
  let cartRevealedOnceRef = useRef(false);
  let spineBlendRef = useRef(+(stackMode === "spine"));
  let featuredStackCollapseRef = useRef(+(stackMode === "spine"));
  let culledLastFrameRef = useRef(false);
  let spineRowAnimatingRef = useRef(false);
  let cartAnimStateRef = useRef((0, solitaireBounce.f)());
  let cartAnimActiveRef = useRef(false);
  let stackSpreadRef = useRef(stackedMeshCount <= 1 || isActive || isDetailOpen && detailBookIndex === index ? 1 : 0);
  let stackCenterRef = useRef((stackedMeshCount - 1) / 2);
  let prevStackedMeshCountRef = useRef(stackedMeshCount);
  useRef(+!!isActive);
  let introElapsedRef = useRef(skipIntro ? introDuration : 0);
  let frontOpenRadOutRef = useRef(0);
  let backOpenRadOutRef = useRef(0);
  let spineTiltOutRef = useRef(0);
  let pointerTiltDampRef = useRef(0);
  let pointerNdcRef = useRef({
    x: 0,
    y: 0
  });
  useRef({
    x: 7,
    y: 0,
    z: 20
  });
  useRef({
    x: 0,
    y: 0,
    z: 0
  });
  useRef(new THREE.Quaternion());
  useRef(new THREE.Quaternion());
  useRef(new THREE.Quaternion());
  let isProductionViewerBook = productionViewerActive && detailBookIndex === index;
  useEffect(() => {
    if (!isProductionViewerBook) {
      return;
    }
    let e = e => {
      pointerNdcRef.current.x = e.clientX / Math.max(1, window.innerWidth) * 2 - 1;
      pointerNdcRef.current.y = -(e.clientY / Math.max(1, window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", e);
    return () => window.removeEventListener("pointermove", e);
  }, [isProductionViewerBook]);
  let frontHoverRadOutRef = useRef(0);
  let coverHoverSuppressedRef = useRef(false);
  let shelfPointerWasDownRef = useRef(false);
  let coverFlapsPrimedRef = useRef(false);
  let [coverFlapsPrimed, setCoverFlapsPrimed] = useState(false);
  let coverImagesReadyAtRef = useRef(null);
  let coverImagesFadeRef = useRef(0);
  let coverPageImages = useMemo(() => stackMode === "cart" ? {} : (0, pageTurnState.D)(config.pageCount, config.pageImages), [stackMode, config.pageCount, config.pageImages]);
  let lookInsideStartRotRef = useRef(null);
  let lookInsideBaseQuatRef = useRef(null);
  let homeLookInsideLatchedRef = useRef(false);
  let preLookInsideQuatRef = useRef(new THREE.Quaternion());
  let lookInsideQuatRef = useRef(new THREE.Quaternion());
  let lookInsidePrevProgressRef = useRef(0);
  let detailRestPoseRef = useRef({
    pos: new THREE.Vector3(),
    quat: new THREE.Quaternion()
  });
  let skipRotationEaseOnceRef = useRef(false);
  let browseHoverLiftRef = useRef(0);
  let hoverLiftSuppressedRef = useRef(false);
  let detailWasOpenRef = useRef(false);
  let cartRotQuatRef = useRef(null);
  let rowAssembleBaselineRef = useRef(null);
  let detailExitSlideRef = useRef(0);
  let lastVisibleRef = useRef(null);
  let detailExitRotRef = useRef(0);
  let landingExitsRef = useRef(null);
  let landingSpineBlendRef = useRef(1);
  let wasInSpineRowRef = useRef(false);
  let resetMoveClampRef = useRef(false);
  // Ours: whether the book was visible when the move clamp last ran (see the clamp below).
  let shownAtClampRef = useRef(false);
  let rowExitOffsetXRef = useRef(0);
  let rowExitZRef = useRef(0);
  useRef(0);
  let rowExitZActiveRef = useRef(false);
  let lookInsideLiftRef = useRef(0);
  let lookInsidePageShiftRef = useRef(0);
  let rowEnterZRef = useRef(hub.BROWSE_PLANE_Z);
  let rowEnterYRef = useRef(0);
  let rowEnterBlendingRef = useRef(false);
  let wasDetailForReturnRef = useRef(false);
  let detailReturnYRef = useRef(null);
  let detailBaseYRef = useRef(0);
  let detailReturnElapsedRef = useRef(0);
  let detailLastYRef = useRef(0);
  let detailReturnSettleYRef = useRef(null);
  useRef(0);
  let bookYawOffsetRef = useRef(0);
  useRef(0);
  let dragLiftRef = useRef(0);
  let dragLiftWasActiveRef = useRef(false);
  useEffect(() => {
    if (cartFlyTrigger !== undefined && cartFlyBookIndex === index) {
      if (lastCartFlyTriggerRef.current !== cartFlyTrigger) {
        lastCartFlyTriggerRef.current = cartFlyTrigger;
        cartFlyBounceStartRef.current = performance.now();
        cartSpinStartRef.current = performance.now();
        cartSpinKindRef.current = "add";
      }
    }
  }, [cartFlyTrigger, cartFlyBookIndex, index]);
  useEffect(() => {
    if (cartRemoveTrigger !== undefined && cartRemoveBookIndex === index) {
      if (lastCartRemoveTriggerRef.current !== cartRemoveTrigger) {
        lastCartRemoveTriggerRef.current = cartRemoveTrigger;
      }
    }
  }, [cartRemoveTrigger, cartRemoveBookIndex, index]);
  useEffect(() => () => {
    hitRectState.i.current.delete(index);
  }, [index]);
  let updateBookTransforms = (0, debugScroll.G)("books.transforms", (frameState, frameDelta) => {
    let cartMotion = cartMotionRef?.current;
    let cartMotionActive = cartMotion != null && cartMotion.active;
    let shelfSlideTarget = cartMotionActive ? cartMotion.shelfSlide : cartShelfSlideProgress;
    let shelfSlideState = shelfSlideSpringRef.current;
    let shelfSlideProgress = shelfSlideTarget == null && cartMotionActive && shelfSlideState.active && shelfSlideState.goal >= 0.5 && stackMode !== "cart" ? 1 : shelfSlideTarget;
    let stackExitProgress = cartMotionActive ? cartMotion.stackExit : cartStackExitProgress;
    let cartLayoutProgress = cartMotionActive ? shelfSlideProgress != null ? 0 : cartMotion.layout : cartLayoutBlend ?? 0;
    let nonCartSlideProgress = cartMotionActive ? shelfSlideProgress != null ? 0 : cartMotion.nonCartSlide : cartNonCartSlideBlend ?? 0;
    let stepDelta = Math.min(frameDelta, 0.064);
    if (scaleGroupRef.current) {
      scaleGroupRef.current.visible = !veiled;
    }
    if (bookGroupRef.current && appliedCompensationYRef.current !== 0) {
      bookGroupRef.current.position.y -= appliedCompensationYRef.current;
      appliedCompensationYRef.current = 0;
    }
    (0, poseOffsets.M)(bookGroupRef.current, poseOffsetRef.current);
    let startY = bookGroupRef.current ? bookGroupRef.current.position.y : 0;
    if (bookGroupRef.current) {
      frameStartQuatRef.current.copy(bookGroupRef.current.quaternion);
    }
    let mobileDetailCompensationY = 0;
    if (hub.detailExitAnimatingLiveRef.current && isDetailView) {
      if (detailExitAnimRef.current == null) {
        detailExitAnimRef.current = {
          t0: performance.now(),
          slide: detailExitLastRef.current.slide,
          rot: detailExitLastRef.current.rot,
          reveal: detailExitLastRef.current.reveal
        };
      }
    } else {
      detailExitAnimRef.current = null;
    }
    let detailExitAnim = detailExitAnimRef.current;
    let detailExitRemain = detailExitAnim ? 1 - easeInOutQuad(Math.min(1, Math.max(0, (performance.now() - detailExitAnim.t0) / hub.DETAIL_EXIT_SLIDE_MS))) : 1;
    if (detailExitAnim && detailExitRemain > 0) {
      (0, bookStack.J)();
    }
    let cartEntryProgress = stackMode === "cart" && cartInShelf && cartEntry ? (0, cartEntryTiming.x)(cartEntry, index, cartEntryClockRef?.current ?? null) : null;
    let cartEntryNotVisible = cartEntryProgress != null && cartEntry != null && !cartEntry.visibleBookIndices.includes(index);
    if (!cartReturning) {
      cartLayoutBlendBeforeReturnRef.current = cartLayoutProgress;
    }
    if (cartEntryProgress != null && cartEntryProgress > 0 && cartEntryProgress < 1) {
      (0, bookStack.J)();
    }
    if (stackMode === "cart" && cartReturning && !cartInShelf && (stackExitProgress == null || stackExitProgress >= 1)) {
      wasInCartShelfRef.current = false;
      cartRemovePhaseRef.current = "slide";
      cartRemoveStartPoseRef.current = null;
    }
    let cartRemoving = stackMode === "cart" && !cartInShelf && wasInCartShelfRef.current;
    {
      let cartAnchor = cartZineAnchorRef.current;
      cartAnchor.group = bookGroupRef.current;
      cartAnchor.block = stackBlockRef.current;
      cartAnchor.renderedThickness = (0, cartLayoutMath.F)(config.material.material.thickness);
      cartAnchor.cartPose = stackMode === "cart" && cartInShelf ? "shelf" : cartRemoving ? "removing" : null;
    }
    if (index === 0) {
      let browseViewport = frameState.viewport.getCurrentViewport(frameState.camera, viewportProbe.set(0, 0, hub.BROWSE_PLANE_Z));
      let detailShiftWorld = hub.detailCanvasShiftVwLiveRef.current / 100 * browseViewport.width;
      let sceneShiftAnim = hub.sceneShiftAnimRef.current;
      if (sceneShiftAnim) {
        let shiftT = Math.min(1, (performance.now() - sceneShiftAnim.startTime) / sceneShiftAnim.duration);
        let shiftEase = shiftT < 0.5 ? shiftT * 2 * shiftT : 1 - (shiftT * -2 + 2) ** 2 / 2;
        hub.sceneShiftXWorldLiveRef.current = sceneShiftAnim.startValue + (detailShiftWorld - sceneShiftAnim.startValue) * shiftEase;
        if (shiftT >= 1) {
          hub.sceneShiftXWorldLiveRef.current = detailShiftWorld;
          hub.sceneShiftAnimRef.current = null;
        }
      } else {
        hub.sceneShiftXWorldLiveRef.current = detailShiftWorld;
      }
      hub.bookOpenTransitionLiveRef.current.advance?.(performance.now());
    }
    let scrollProgress = scrollProgressRef.current;
    let detailReturnActive = isDetailView && hub.bookOpenTransitionLiveRef.current.active && hub.bookOpenTransitionLiveRef.current.returning;
    if (!detailReturnActive) {
      frozenScrollProgressRef.current = scrollProgress;
    }
    let effectiveScroll = detailReturnActive ? frozenScrollProgressRef.current : scrollProgress;
    stackAnimatingRef.current = false;
    let detailIdle = isDetailView && stackMode !== "cart" && !hub.bookOpenTransitionLiveRef.current.active;
    let openCarry = hub.bookOpenTransitionLiveRef.current;
    if (openCarry.active && !openCarry.returning && openCarry.index === index) carriedInRef.current = true;
    // Let go once its close starts or another book is the detail's (not on the frame between the carry's end and the
    // detail view's first render, so the hand-off never drops a frame).
    else if (openCarry.active && openCarry.returning || isDetailView && detailBookIndex !== index) carriedInRef.current = false;
    let detailRoleKey = isDetailView ? detailBookIndex === index ? 1 : 2 : 0;
    if (detailRoleKeyRef.current !== detailRoleKey) {
      detailRoleKeyRef.current = detailRoleKey;
      detailEntranceRef.current.reset();
    }
    if (bookGroupRef.current) {
      let cartTransitioning = stackMode === "cart" || cartLayoutProgress > 0.001 || nonCartSlideProgress > 0.001;
      let keepsShadow = isActive || cartLineCount > 0 && cartInShelf || cartRemoving && appearScaleRef.current > 0.001;
      let shouldDisableShadows = cartTransitioning && !keepsShadow;
      if (shouldDisableShadows !== shadowsOffRef.current) {
        if (shouldDisableShadows) {
          let shadowCasters = [];
          bookGroupRef.current.traverse(t => {
            if (t.isMesh && t.castShadow) {
              t.castShadow = false;
              shadowCasters.push(t);
            }
          });
          shadowlessMeshesRef.current = shadowCasters;
        } else {
          for (let e = 0; e < shadowlessMeshesRef.current.length; e += 1) {
            shadowlessMeshesRef.current[e].castShadow = true;
          }
          shadowlessMeshesRef.current = [];
        }
        shadowsOffRef.current = shouldDisableShadows;
      }
    }
    if (bookGroupRef.current) {
      let slotOffset = effectiveScroll - (isDetailView ? shelfIndex : (0, catalogue.D)(shelfIndex));
      let loadingSuspended = stackMode !== "cart" && !homeLookInside && (0, scrollActivity.N)();
      if (!loadingSuspended) {
        let buildSchedule = hub.spineBuildScheduleLiveRef.current;
        if (!buildSchedule.seeded && deferLoadAllowed) {
          buildSchedule.seeded = true;
          for (let e = 0; e < catalogue.I.length; e += 1) {
            (0, hub.requestSpineBuild)(e);
          }
        }
        if (buildSchedule.seeded && !isDetailView) {
          let spineBuildReach = Math.max(0, Math.min(catalogue.J, Math.floor(effectiveScroll)));
          for (let t = 1; t <= spineBuildReach; t += 1) {
            (0, hub.requestSpineBuild)(catalogue.V + t - 1);
          }
          if (effectiveScroll >= catalogue.J) {
            for (let e = 0; e < catalogue.I.length; e += 1) {
              (0, hub.requestSpineBuild)(e);
            }
          }
        }
        if (buildSchedule.queue.length > 0) {
          let buildNowMs = frameState.clock.elapsedTime * 1000;
          if (buildNowMs - buildSchedule.lastDripMs >= hub.SPINE_BUILD_DRIP_MS) {
            let buildPickIndex = 0;
            if (isDetailView && detailBookIndex != null) {
              for (let t = 1; t < buildSchedule.queue.length; t += 1) {
                if (Math.abs(buildSchedule.queue[t] - detailBookIndex) < Math.abs(buildSchedule.queue[buildPickIndex] - detailBookIndex)) {
                  buildPickIndex = t;
                }
              }
            }
            buildSchedule.cleared.add(buildSchedule.queue.splice(buildPickIndex, 1)[0]);
            buildSchedule.lastDripMs = buildNowMs;
          }
        }
      }
      let wakeGate = hub.spineWakeGateLiveRef.current;
      let wakeImmediateCount = catalogue.J + hub.SPINE_WAKE_IMMEDIATE_AFTER_LAST;
      let wakeApproaching = effectiveScroll >= hub.SPINE_WAKE_APPROACH_INDEX;
      if (!loadingSuspended && !isDetailView && effectiveScroll >= hub.SPINE_WAKE_DRIP_FROM_INDEX && wakeImmediateCount + wakeGate.unlocked < catalogue.I.length) {
        let wakeNowMs = frameState.clock.elapsedTime * 1000;
        if (wakeNowMs - wakeGate.lastAdvanceMs >= hub.SPINE_WAKE_DRIP_MS) {
          wakeGate.unlocked += 1;
          wakeGate.lastAdvanceMs = wakeNowMs;
        }
      }
      let nearViewport = stackMode === "spine" && (isDetailView || (0, catalogue.R)(shelfIndex, effectiveScroll)) ? wakeApproaching && index <= wakeImmediateCount + wakeGate.unlocked : index < catalogue.t ? slotOffset > -1.8 && (slotOffset < 1.8 || bookGroupRef.current.position.y < 16) : Math.abs(slotOffset) < 1.8;
      if (!spineEntryTriggeredRef.current && nearViewport && stackMode === "spine") {
        spineEntryTriggeredRef.current = true;
        if (index > wakeImmediateCount) {
          lateSlideInRef.current = 0;
        }
      }
      if (lateSlideInRef.current < 1) {
        lateSlideInRef.current = Math.min(1, lateSlideInRef.current + stepDelta / 0.4);
        stackAnimatingRef.current = true;
      }
      if (stackMode !== "cart") {
        cartNonShelfModeRef.current = null;
      } else if (!cartInShelf && !cartRemoving && cartNonShelfModeRef.current == null) {
        cartNonShelfModeRef.current = shownInBrowseRef.current && bookGroupRef.current.visible && !culledLastFrameRef.current ? "slide" : "hidden";
      }
      let cartReturnDone = cartReturning && (stackExitProgress == null || stackExitProgress >= 1);
      let shouldBeVisible = (stackMode === "cart" ? cartInShelf || cartRemoving || cartNonShelfModeRef.current === "slide" || cartReturnDone && nearViewport : isActive || isDetailOpen && detailBookIndex === index || hub.bookOpenTransitionLiveRef.current.active && hub.bookOpenTransitionLiveRef.current.index === index || nearViewport) && index < bookStack.G.current;
      if (!loadingSuspended && !staticPageStackBuiltRef.current) {
        if (isActive || isDetailOpen && detailBookIndex === index || hub.spineBuildScheduleLiveRef.current.cleared.has(index)) {
          staticPageStackBuiltRef.current = true;
          setStaticPageStackBuilt(true);
        } else if (shouldBeVisible) {
          (0, hub.requestSpineBuild)(index);
        }
      }
      if (!loadingSuspended && hub.homeStackIsMobileLiveRef.current && stackMode !== "spine") {
        let absSlotOffset = Math.abs(slotOffset);
        let isFocusedBook = isActive || isDetailOpen && detailBookIndex === index;
        if (coversEvictedRef.current || isFocusedBook || !(absSlotOffset > hub.MOBILE_BOOK_ASSET_EVICT_WINDOW)) {
          if (coversEvictedRef.current && (isFocusedBook || absSlotOffset < hub.MOBILE_BOOK_ASSET_BUILD_WINDOW)) {
            coversEvictedRef.current = false;
            setCoversEvicted(false);
          }
        } else {
          coversEvictedRef.current = true;
          if (deferTextures) {
            coverAppliedRef.current = false;
          }
          setCoversEvicted(true);
        }
      } else if (!loadingSuspended && coversEvictedRef.current) {
        coversEvictedRef.current = false;
        setCoversEvicted(false);
      }
      if (cartEntryProgress === 0) {
        bookGroupRef.current.visible = false;
        hitRectState.i.current.delete(index);
        cartRevealedPrevRef.current = false;
        cartRevealYRef.current = null;
        moveClampRef.current.pos = null;
        moveClampRef.current.refused = 0;
        return;
      }
      if (!shouldBeVisible) {
        if (detailIdle && detailBookIndex !== index) {
          detailEntranceRef.current.markOffscreen(slotOffset > 0);
        }
        bookGroupRef.current.visible = false;
        hitRectState.i.current.delete(index);
        culledLastFrameRef.current = true;
        moveClampRef.current.pos = null;
        moveClampRef.current.refused = 0;
        rowSlotFollowRef.current.t = -1;
        let poseDebug = hub.poseDebugLiveRef.current;
        if (poseDebug.enabled && (poseDebug.indices.length === 0 || poseDebug.indices.includes(index)) && poseDebug.samples.length < hub.POSE_DEBUG_MAX_SAMPLES) {
          let culledPosition = bookGroupRef.current.position;
          poseDebug.samples.push({
            t: frameState.clock.elapsedTime,
            i: index,
            x: culledPosition.x,
            y: culledPosition.y,
            z: culledPosition.z,
            vis: false,
            culled: true,
            rel: false,
            aIdx: isActive,
            dIdx: detailBookIndex,
            ent: detailEntranceRef.current.debugState(),
            pin: (0, scrollPin.n)()
          });
        }
        return;
      }
      bookGroupRef.current.visible = true;
      if (stackMode !== "cart") {
        shownInBrowseRef.current = true;
      }
      if (culledLastFrameRef.current) {
        culledLastFrameRef.current = false;
        let resumeSlotOffset = effectiveScroll - (isDetailView ? shelfIndex : (0, catalogue.D)(shelfIndex));
        scrollRotateProgressRef.current = easeInOutQuad((0, hub.scrollRotationProgress)(Math.abs(resumeSlotOffset), hub.homeStackIsMobileLiveRef.current, resumeSlotOffset > 0));
      }
    }
    let stackSpacingLerp = 1 - Math.exp(-stackConstants.I * stepDelta);
    let stackSpreadLerp = 1 - Math.exp(-stackConstants.j * stepDelta);
    if (bookGroupRef.current) {
      var slotEaseInput;
      let coverflowBlend;
      let bookTargetY;
      let hitRegionKind;
      let hitRegionInteractive;
      let slotEaseFalloff;
      let shelfSlotScroll = isDetailView ? shelfIndex : (0, catalogue.D)(shelfIndex);
      let isIntroBook = shelfIndex === introBookIndex;
      if (isIntroBook) {
        if (introElapsedRef.current < introDuration) {
          introElapsedRef.current = Math.min(introElapsedRef.current + frameDelta, introDuration);
        }
        if (introElapsedRef.current >= introDuration) {
          hub.heroIntroSettledLiveRef.current = true;
        }
      }
      let introProgress = isIntroBook ? easeInOutQuad(Math.min(introElapsedRef.current / introDuration, 1)) : 1;
      let introScrollOffset = 0;
      if (isIntroBook) {
        introScrollOffset = lerpScalar(hub.INTRO_SCROLL_OFFSET_START, 0, introProgress);
      }
      let scrollWithIntro = effectiveScroll + introScrollOffset;
      let isLeadBook = shelfIndex === catalogue.J;
      let isFirstSpineBook = catalogue.Z && shelfIndex === catalogue.V;
      let rowStartLead = spineRowSeatLead(hub.homeStackIsMobileLiveRef.current);
      let easedScroll = hub.scrollProgressEasedLiveRef.current;
      let rawRotateProgress = Math.max(0, Math.min(1, (easedScroll - catalogue.J) / 0.68));
      let arriveProgress = (0, catalogue.u)(effectiveScroll, hub.firstPostArriveLeadProgressLiveRef.current);
      let inSpineRow = isDetailView ? stackMode === "spine" : isLeadBook && (0, catalogue.R)(shelfIndex, easedScroll) || (0, catalogue.R)(shelfIndex, effectiveScroll);
      let rowRotateProgress = easeInOutQuad(rawRotateProgress);
      let seatHoldSpring = seatHoldSpringRef.current;
      if (isLeadBook && inSpineRow && !isDetailView) {
        let seatHoldGoal = stackMode === "spine" && shelfSlideProgress == null && hub.spineSelectionLiveRef.current.settled ? 1 : 0;
        seatHoldSpring.value = (0, sceneMath.I)(seatHoldSpring.value, seatHoldGoal, seatHoldSpring.vel, (0, hub.bookFollowTime)(seatHoldGoal ? 0.25 : 0.5), stepDelta);
        if (Math.abs(seatHoldSpring.value - seatHoldGoal) > 0.0001) {
          (0, bookStack.J)();
        }
      } else {
        seatHoldSpring.value = 0;
        seatHoldSpring.vel.v = 0;
      }
      let seatRawProgress = rawRotateProgress + (1 - rawRotateProgress) * seatHoldSpring.value * Math.min(1, rowRotateProgress / 0.18);
      let seatProgress = easeInOutQuad(seatRawProgress);
      if (isLeadBook && inSpineRow && !isDetailView) {
        let selectionSettled = hub.spineSelectionLiveRef.current.settled;
        if (selectionSettled && !hub.spineRowReleasedLiveRef.current || !selectionSettled && seatHoldSpring.value > 0.001) {
          spineUnwindRef.current = true;
        } else if (selectionSettled && hub.spineRowReleasedLiveRef.current && seatRawProgress >= 0.999) {
          spineUnwindRef.current = false;
        }
      } else {
        spineUnwindRef.current = false;
      }
      if (isLeadBook && debugScroll.D) {
        (0, debugScroll.T)("tadse.seatHold", seatHoldSpring.value);
        (0, debugScroll.T)("tadse.seatRawT", seatRawProgress);
        (0, debugScroll.T)("tadse.rawRotateT", rawRotateProgress);
        (0, debugScroll.T)("tadse.unwind", spineUnwindRef.current);
      }
      let seatProgressBoosted = Math.min(1, seatRawProgress * 1.1);
      let seatProgressEased = easeInOutQuad(seatProgressBoosted);
      let spineSelection = hub.spineSelectionLiveRef.current;
      let clockTime = frameState.clock.elapsedTime;
      let rowSlotsX = hub.homeStackIsMobileLiveRef.current ? mobileSpineRowOffsets : spineRowOffsets;
      (0, hub.advanceSpineYaws)(clockTime, stepDelta, rowSlotsX.length);
      let slotYaw = (0, hub.spineSlotYaw)(shelfIndex) * (shelfIndex === catalogue.J ? seatProgressEased : 1);
      lastSlotYawRef.current = slotYaw;
      let slotYawOf = e => (0, hub.spineSlotYaw)(e);
      let coverflowLift = hub.coverflowCenterLiftLiveRef.current * easeInOutQuad(rowRotateProgress);
      if (isLeadBook) {
        let coverflowYawSpring = coverflowYawSpringRef.current;
        let rotatingForward = rawRotateProgress > prevRawRotateProgressRef.current + 0.000001;
        prevRawRotateProgressRef.current = rawRotateProgress;
        let coverflowYawGoal = spineSelection.settled ? +(shelfIndex === spineSelection.to) : rotatingForward ? 0 : coverflowYawSpring.value;
        let seatLag = Math.max(0, seatRawProgress - rawRotateProgress);
        coverflowYawSpring.value = (0, sceneMath.I)(coverflowYawSpring.value, coverflowYawGoal, coverflowYawSpring.vel, (0, hub.bookFollowTime)(0.2) * (1 + seatLag * 2), stepDelta);
        coverflowBlend = coverflowYawSpring.value;
      } else {
        coverflowBlend = (0, hub.spineSlotYaw)(shelfIndex);
      }
      spineYawQuat.copy(IDENTITY_QUAT).slerp(QUARTER_TURN_YAW_QUAT, coverflowBlend ** 1.6);
      let coverflowWidth = hub.SPINE_COVERFLOW_WIDTH_WORLD * (0, hub.spineCoverflowWidthScale)() * (hub.homeStackIsMobileLiveRef.current ? MOBILE_SPINE_SCALE : 1);
      let coverflowSlotWidth = coverflowWidth * (hub.homeStackIsMobileLiveRef.current ? hub.MOBILE_COVERFLOW_SLOT_SCALE : 1);
      let spineWidths = hub.homeStackIsMobileLiveRef.current ? mobileSpineThicknesses : spineThicknesses;
      if (isLeadBook) {
        if (isDetailView || stackMode === "cart" || shelfSlideProgress != null || hub.bookOpenTransitionLiveRef.current.active && !hub.bookOpenTransitionLiveRef.current.returning || hub.spineViewRestoringLiveRef.current || !bookGroupRef.current) {
          hub.lastFeaturedFootprintYawLiveRef.current = null;
        } else {
          footprintQuat.copy(bookGroupRef.current.quaternion);
          let featuredBlock = stackBlockRef.current;
          if (featuredBlock) {
            footprintQuat.multiply(featuredBlock.quaternion);
          }
          let footprintAlongX = Math.abs(footprintAxis.set(1, 0, 0).applyQuaternion(footprintQuat).x);
          let footprintAlongZ = Math.abs(footprintAxis.set(0, 0, 1).applyQuaternion(footprintQuat).x);
          let spineWidthHere = spineWidths[shelfIndex] ?? 0;
          hub.lastFeaturedFootprintYawLiveRef.current = Math.max(0, Math.min(1, (spineWidthHere * footprintAlongX + coverflowWidth * footprintAlongZ - spineWidthHere) / Math.max(0.001, coverflowWidth - spineWidthHere)));
        }
      }
      let coverflowGapOf = e => {
        let slotYawValue = slotYawOf(e);
        if (slotYawValue <= 0) {
          return 0;
        } else {
          return (coverflowSlotWidth - (spineWidths[e] ?? 0)) * 0.5 * slotYawValue;
        }
      };
      let halfWidthOf = e => lerpScalar((spineWidths[e] ?? 0) * 0.5, coverflowWidth * 0.5, slotYawOf(e));
      let coverflowShiftOf = e => {
        let slotOfIndex = hub.spineSlotForIndex[e] ?? e;
        let shiftSum = 0;
        for (let n = 0; n < rowSlotsX.length; n += 1) {
          if (n === e) {
            continue;
          }
          let gapOfOther = coverflowGapOf(n);
          if (gapOfOther !== 0) {
            shiftSum += slotOfIndex > (hub.spineSlotForIndex[n] ?? n) ? gapOfOther : -gapOfOther;
          }
        }
        return shiftSum;
      };
      let coverflowShift = coverflowShiftOf(shelfIndex) + hub.SPINE_COVERFLOW_X_NUDGE_WORLD * slotYaw;
      let rowTravelScale = spineRowScrollSpeed(hub.homeStackIsMobileLiveRef.current);
      let bridgedScroll = hub.scrollProgressBridgedLiveRef.current;
      let rowAssembleByScroll = easeInOutQuad(Math.max(0, Math.min(1, ((0, hub.spineRowTravel)(Math.max(0, Math.min(1, (bridgedScroll - (catalogue.K - hub.spineRowEarlyStartLiveRef.current) - rowStartLead + !hub.homeStackIsMobileLiveRef.current * 0.3) * rowTravelScale))) - 0.48) / 0.52)));
      let nA = frameState.clock.elapsedTime;
      let bookRowSeeded = hub.bookRowSeedLiveRef.current > 0;
      if (rowAssembleSpring.t !== nA) {
        let liveSeatGeom;
        let websitesSectionEl;
        let prevClockSeconds = rowAssembleSpring.t;
        let rowDt = bookRowSeeded || prevClockSeconds < 0 ? 0 : Math.min(0.05, Math.max(0, nA - prevClockSeconds));
        if (bookRowSeeded) {
          rowAssembleSpring.vel.v = 0;
          rowExitFollow.vel.v = 0;
          rowGate.vel.v = 0;
        }
        rowAssembleSpring.t = nA;
        if ((stackMode === "spine" || bookRowSeeded && !isDetailView) && shelfSlideProgress == null && !hub.bookOpenTransitionLiveRef.current.active && !hub.spineViewRestoringLiveRef.current) {
          if (hub.spineSelectionLiveRef.current.settled && rowRotateProgress >= ROW_LEAVE_PROGRESS) {
            rowGate.activated = true;
          }
          if (rowGate.released) {
            rowGate.peakT = Math.max(rowGate.peakT, rowRotateProgress);
          }
          let rowReleaseFloor = rowGate.activated ? ROW_LEAVE_PROGRESS : Math.min(ROW_LEAVE_PROGRESS, rowGate.peakT - 0.1);
          if (rowGate.released && rowRotateProgress < rowReleaseFloor && rowRotateProgress >= 0.18) {
            rowGate.released = false;
            rowGate.activated = false;
            rowGate.leaving = true;
            rowGate.leaveAtT = rowRotateProgress;
          } else if (rowRotateProgress < 0.18) {
            if (rowGate.released) {
              rowGate.leaveAtT = Math.max(0.001, rowRotateProgress);
            }
            rowGate.released = false;
            rowGate.activated = false;
            rowGate.leaving = false;
            rowGate.peakT = 0;
          } else if (!rowGate.released && rowRotateProgress >= 0.28 && (!rowGate.leaving || rowRotateProgress >= Math.min(ROW_REARM_PROGRESS, rowGate.leaveAtT + 0.1))) {
            rowGate.released = true;
            rowGate.leaving = false;
            rowGate.peakT = rowRotateProgress;
          }
        }
        let releasedFlag = +!!rowGate.released;
        if (rowDt <= 0) {
          rowGate.value = releasedFlag;
          rowGate.vel.v = 0;
          rowGate.leaveStartT = -1;
        } else if (rowGate.released) {
          rowGate.leaveStartT = -1;
          rowGate.value = (0, sceneMath.I)(rowGate.value, 1, rowGate.vel, 0.22, rowDt);
          if (Math.abs(rowGate.value - 1) < 0.0001 && Math.abs(rowGate.vel.v) < 0.0001) {
            rowGate.value = 1;
          }
        } else if (rowGate.value > 0 || rowGate.leaving) {
          if (rowGate.leaveStartT < 0) {
            rowGate.leaveStartT = nA;
            rowGate.leaveFrom = rowGate.value;
          }
          rowGate.value = rowGate.leaveFrom * rowGateCeiling(rowRotateProgress);
          rowGate.vel.v = 0;
        } else {
          rowGate.leaveStartT = -1;
        }
        rowAssembleSpring.value = rowDt > 0 ? (0, sceneMath.I)(rowAssembleSpring.value, rowGate.value, rowAssembleSpring.vel, spineRowFollowTime(0.85), rowDt) : rowGate.value;
        if (!rowGate.released) {
          let rowGateCap = rowGateCeiling(rowRotateProgress);
          rowGate.value = Math.min(rowGate.value, rowGateCap);
          rowAssembleSpring.value = Math.min(rowAssembleSpring.value, rowGateCap);
        }
        let scrollYNow = (0, scrollPosition.j)();
        let scrollDt = prevClockSeconds < 0 ? 0 : nA - prevClockSeconds;
        if (rowExitFollow.y >= 0 && scrollDt > 0) {
          let scrollSpeedSample = Math.abs(scrollYNow - rowExitFollow.y) / scrollDt / Math.max(1, window.innerHeight);
          rowExitFollow.speed += (scrollSpeedSample - rowExitFollow.speed) * (1 - Math.exp(-scrollDt / 0.12));
        }
        rowExitFollow.y = scrollYNow;
        let fastWeightRaw = (0, sceneMath.j)(1, 2.5, rowExitFollow.speed);
        rowExitFollow.fastW = Math.max(fastWeightRaw, rowExitFollow.fastW - (scrollDt > 0 ? scrollDt : 0) / 0.6);
        let exitFollowTime = spineRowFollowTime(lerpScalar(0.3, 0.1275, rowExitFollow.fastW));
        let exitGoal = (isDetailView || stackMode === "cart" || shelfSlideProgress != null && !cartReturning || hub.bookOpenTransitionLiveRef.current.active && !hub.bookOpenTransitionLiveRef.current.returning || hub.spineViewRestoringLiveRef.current ? null : (liveSeatGeom = hub.spineRowSeatGeomLiveRef.current, websitesSectionEl = hub.homeWebsitesSectionElLiveRef.current, liveSeatGeom.valid && liveSeatGeom.lock && !(nA - liveSeatGeom.t > 0.25) && websitesSectionEl && websitesSectionEl.isConnected && liveSeatGeom.exitTarget > 0 ? Math.min(1, (0, hub.spineRowLiftForWebsitesTop)((0, elementRects._)(websitesSectionEl)) / liveSeatGeom.exitTarget) : null)) ?? rowAssembleByScroll;
        rowExitFollow.goal = exitGoal;
        rowExitFollow.value = rowDt > 0 ? (0, sceneMath.I)(rowExitFollow.value, exitGoal, rowExitFollow.vel, exitFollowTime, rowDt) : exitGoal;
        if (Math.abs(rowExitFollow.value - exitGoal) > 0.0001) {
          (0, bookStack.J)();
        }
      }
      let rowAssembleT = rowAssembleSpring.value;
      hub.spineRowAssembleLiveRef.current = rowAssembleT;
      hub.spineRowReleasedLiveRef.current = rowGate.released;
      let rowGateValue = rowGate.value;
      let slotFollow = rowSlotFollowRef.current;
      let slotDt = bookRowSeeded || slotFollow.t < 0 ? 0 : Math.min(0.05, Math.max(0, nA - slotFollow.t));
      if (bookRowSeeded) {
        slotFollow.vel.v = 0;
      }
      slotFollow.t = nA;
      slotFollow.value = slotDt > 0 ? (0, sceneMath.I)(slotFollow.value, rowGateValue, slotFollow.vel, slotFollowTime((hub.spineSlotForIndex[shelfIndex] ?? 0) - (hub.spineSlotForIndex[catalogue.J] ?? 0)), slotDt) : rowGateValue;
      if (!rowGate.released) {
        slotFollow.value = Math.min(slotFollow.value, rowGateCeiling(rowRotateProgress));
      }
      let slotSelfProgress = slotFollow.value;
      spineRowAnimatingRef.current = inSpineRow && !isDetailView && stackMode === "spine" && !isLeadBook && shelfSlideProgress == null && !hub.bookOpenTransitionLiveRef.current.active && (Math.abs(slotFollow.vel.v) > 0.0001 || rowGate.value > 0 && rowGate.value < 1);
      let exitProgress = rowExitFollow.value;
      if (isLeadBook) {
        (0, debugScroll.T)("books.exitTarget", rowExitFollow.goal);
        (0, debugScroll.T)("books.exitFollow", rowExitFollow.value);
        (0, debugScroll.T)("books.exitT", exitProgress);
        (0, debugScroll.T)("books.rowLeaveT", ROW_LEAVE_PROGRESS);
        (0, debugScroll.T)("books.rowRotateT", rowRotateProgress);
        (0, debugScroll.T)("books.rowGate", rowGate.value);
        (0, debugScroll.T)("books.rowAssemble", hub.spineRowAssembleLiveRef.current);
        if (debugScroll.D) {
          (0, debugScroll.T)("books.rowGateState", `${rowGate.released ? "released" : "held"}${rowGate.activated ? " activated" : ""}${rowGate.leaving ? " leaving" : ""} peak=${rowGate.peakT.toFixed(2)} at=${rowGate.leaveAtT.toFixed(2)}`);
        }
      }
      let bookOpen = hub.bookOpenTransitionLiveRef.current;
      let openReturningThis = bookOpen.active && bookOpen.returning && bookOpen.index === index;
      let spineBlend = inSpineRow ? openReturningThis ? Math.max(0, Math.min(1, 1 - bookOpen.activeProgress)) : isLeadBook ? seatProgress : isFirstSpineBook ? 1 - easeInOutQuad(arriveProgress) : 1 : 0;
      spineBlendRef.current = spineBlend;
      if (stackMode === "spine" && shelfSlideProgress == null) {
        if (rowAssembleT > 0.6 && rowRotateProgress >= 0.28 && (0, hub.setSpineSelectionSettled)(true)) {
          (0, soundBridge.t)(0);
        } else if (rowRotateProgress < 0.18) {
          (0, hub.setSpineSelectionSettled)(false);
        }
      }
      let isStackedLead = stackMode !== "cart" && isLeadBook && inSpineRow && !isDetailView && stackedMeshCount > 1;
      featuredStackCollapseRef.current = Math.max(0, Math.min(1, featuredStackCollapseRef.current + stepDelta * 1000 * (isStackedLead ? 1 : -1) / 300));
      let stackCollapse = featuredStackCollapseRef.current;
      if (stackCollapse > 0 && stackCollapse < 1) {
        (0, bookStack.J)();
      }
      let shelfRowPitch = lerpScalar(hub.SHELF_ROW_PITCH_WORLD, hub.SPINE_VIEW_ROW_PITCH_WORLD, spineBlend);
      let seatCloserOffsetOf = e => (frameState.camera.position.z - hub.BROWSE_PLANE_Z) * (1 / hub.SPINE_SHELF_BOOK_SCALE - 1) * hub.SPINE_SHELF_CLOSER_FACTOR * e + (hub.homeStackIsMobileLiveRef.current ? e * 5 : 0);
      let seatCloserOffset = seatCloserOffsetOf(spineBlend);
      let seatPlaneZ = hub.BROWSE_PLANE_Z - seatCloserOffset;
      let seatBaseY = cartLayoutMath.V + -2.2 + !!hub.homeStackIsMobileLiveRef.current * 2;
      let halfViewportHeight = inSpineRow && !isDetailView ? frameState.viewport.getCurrentViewport(frameState.camera, viewportProbe.set(0, 0, hub.BROWSE_PLANE_Z)).height / 2 : 0;
      let worldPerPx = frameState.size.height > 0 ? (frameState.camera.position.z - seatPlaneZ) / Math.max(0.001, frameState.camera.position.z - hub.BROWSE_PLANE_Z) * (halfViewportHeight * 2 / frameState.size.height) : 0;
      let seatTrimWorld = (0, hub.spineRowSeatTrimPx)(window.innerHeight || 1, hub.homeStackIsMobileLiveRef.current) * worldPerPx + (hub.homeStackIsMobileLiveRef.current ? hub.spineRowTitleClearTrimLiveRef.current : 0);
      let seatY = seatBaseY + coverflowLift - seatTrimWorld;
      let offscreenHalfHeight = halfViewportHeight * (frameState.camera.position.z - seatPlaneZ) / Math.max(0.001, frameState.camera.position.z - hub.BROWSE_PLANE_Z);
      let exitDistance = offscreenHalfHeight - seatY + 10 + (500 + frameState.size.height * 0.2) * worldPerPx;
      let exitOffsetY = exitProgress * exitDistance;
      let seatGeom = hub.spineRowSeatGeomLiveRef.current;
      if (inSpineRow && !isDetailView && !isLeadBook && !isFirstSpineBook && spineBlend >= 1 && seatGeom.t !== nA) {
        let canvasRect = (0, elementRects.Z)(frameState.gl.domElement);
        seatGeom.lock = true;
        if (canvasRect.height > 1) {
          let mobileSeatScale = hub.homeStackIsMobileLiveRef.current ? MOBILE_SPINE_SCALE : 1;
          let bookHeight = mobileSeatScale * 10.06;
          let a = (t, a) => {
            let i = seatY + a * bookHeight;
            let l = projectedPoint.set(0, i, t).project(frameState.camera).y;
            let o = projectedPoint.set(0, i + 1, t).project(frameState.camera).y;
            return {
              px: canvasRect.top + (1 - l) * 0.5 * canvasRect.height,
              perWorld: (o - l) * 0.5 * canvasRect.height
            };
          };
          let edgeSpanWidth = hub.homeStackIsMobileLiveRef.current ? mobileMaxSpineThickness : maxSpineThickness;
          [seatPlaneZ + (0, hub.spineCoverflowZ)(1, spineBlend) + edgeSpanWidth * 0.5, seatPlaneZ + (0, hub.spineCoverflowZ)(0, spineBlend) - hub.SPINE_COVERFLOW_WIDTH_WORLD * mobileSeatScale * 0.5].forEach((e, t) => {
            let r = a(e, -1);
            let n = a(e, 1);
            seatGeom.edges[t].seatBottomPx = r.px;
            seatGeom.edges[t].pxPerWorld = r.perWorld;
            seatGeom.topEdges[t].seatTopPx = n.px;
            seatGeom.topEdges[t].pxPerWorld = n.perWorld;
          });
          seatGeom.seatBottomPx = Math.max(seatGeom.edges[0].seatBottomPx, seatGeom.edges[1].seatBottomPx);
          let titleClearLinePx = hub.homeTitlesClearLinePxLiveRef.current;
          if (hub.homeStackIsMobileLiveRef.current && titleClearLinePx != null) {
            let titleClearRange = halfViewportHeight * 2;
            hub.spineRowTitleClearTrimLiveRef.current = Math.max(-titleClearRange, Math.min(titleClearRange, hub.spineRowTitleClearTrimLiveRef.current - (0, hub.spineRowLiftForTopPx)(titleClearLinePx)));
          } else if (!hub.homeStackIsMobileLiveRef.current) {
            hub.spineRowTitleClearTrimLiveRef.current = 0;
          }
          seatGeom.exitTarget = exitDistance;
          seatGeom.valid = seatGeom.edges[0].pxPerWorld > 0 && seatGeom.edges[1].pxPerWorld > 0 && exitDistance > 0;
          seatGeom.t = nA;
        }
      }
      if (isLeadBook && inSpineRow) {
        if (rowAssembleT > 0.6 && rowRotateProgress >= 0.28 && (0, hub.setSpineSelectionSettled)(true)) {
          (0, soundBridge.t)(0);
        } else if (rowRotateProgress < 0.18) {
          (0, hub.setSpineSelectionSettled)(false);
        }
      }
      if (isLeadBook && inSpineRow && rowAssembleBaselineRef.current === null) {
        rowAssembleBaselineRef.current = slotSelfProgress >= 0.99 ? 0 : slotSelfProgress;
      }
      let joinBaseline = rowAssembleBaselineRef.current ?? 0;
      let joinProgress = isLeadBook ? easeInOutQuad(Math.max(0, Math.min(1, (slotSelfProgress - joinBaseline) / Math.max(0.001, 1 - joinBaseline)))) * seatProgress : 0;
      if ((0, hub.poseTermsWanted)()) {
        let poseTerms = poseDebugTermsRef.current;
        poseTerms.mode = stackMode;
        poseTerms.rotT = rowRotateProgress;
        poseTerms.rawRotT = rawRotateProgress;
        poseTerms.shelf = shelfIndex;
        poseTerms.isLF = isLeadBook;
        poseTerms.spineB = spineBlendRef.current;
        poseTerms.selfT = slotSelfProgress;
        poseTerms.joinT = joinProgress;
        poseTerms.asmT = rowAssembleT;
      }
      let rowStartY = Math.min(seatY - hub.SHELF_ROW_PITCH_WORLD - hub.SPINE_ROW_START_LOWER_PX * worldPerPx + hub.SPINE_ROW_ASSEMBLE_RAISE_WORLD, -offscreenHalfHeight - hub.SPINE_ROW_START_CLEAR_WORLD);
      let leadSlot = hub.spineSlotForIndex[catalogue.J] ?? 0;
      let slotDelta = (hub.spineSlotForIndex[shelfIndex] ?? 0) - leadSlot;
      let slotRise = slotDistanceWeight(slotDelta);
      let slotSpreadEase = slotStaggerRamp(1 - slotSelfProgress, slotDelta);
      let rowEnterDrop = (seatY - rowStartY) * (1 - slotSelfProgress) + worldPerPx * 3744 * slotRise * slotSpreadEase;
      let rowEnterY = seatY - rowEnterDrop * (slotEaseInput = 1 - slotSelfProgress, (slotEaseFalloff = 1 - Math.exp(-Math.abs(slotDelta) / 2.5)) + (1 - slotEaseFalloff) * Math.pow(Math.max(0, Math.min(1, slotEaseInput)), 2));
      let isNotCart = stackMode !== "cart";
      if (inSpineRow && !isDetailView) {
        if (isLeadBook) {
          let leadY = seatBaseY + coverflowLift - seatTrimWorld + Math.max(exitOffsetY, titlesClearLift());
          bookTargetY = lerpScalar(-shelfSlotScroll * shelfRowPitch + Math.min(scrollWithIntro, shelfSlotScroll) * shelfRowPitch + cartLayoutMath.V, leadY, spineBlend);
          if (isNotCart && exitProgress >= 0.98) {
            bookGroupRef.current.visible = false;
          }
        } else if (isFirstSpineBook) {
          let firstSpineBaseY = seatBaseY + coverflowLift - seatTrimWorld;
          let firstSpineFloorY = firstSpineBaseY;
          if (halfViewportHeight > 0) {
            let firstSpineRect = (0, elementRects.Z)(frameState.gl.domElement);
            if (firstSpineRect.height > 1) {
              let firstSpineNdcY = 1 - (window.innerHeight * 0.5 - firstSpineRect.top) / firstSpineRect.height * 2;
              unprojectedPoint.set(0, firstSpineNdcY, 0.5).unproject(frameState.camera);
              unprojectedRay.copy(unprojectedPoint).sub(frameState.camera.position);
              if (Math.abs(unprojectedRay.z) > 0.00001) {
                let firstSpineRayT = (seatPlaneZ - frameState.camera.position.z) / unprojectedRay.z;
                firstSpineFloorY = Math.max(firstSpineBaseY, frameState.camera.position.y + unprojectedRay.y * firstSpineRayT);
              }
            }
          }
          let firstSpineOnScreen = (bookTargetY = lerpScalar(Math.min(rowEnterY + exitOffsetY, firstSpineFloorY), cartLayoutMath.V, easeInOutQuad(arriveProgress))) > -(halfViewportHeight * 1.5) && bookTargetY < halfViewportHeight * 1.5;
          let firstSpineScrolledPast = easedScroll - (0, catalogue.D)(catalogue.V) > 1;
          if (isNotCart) {
            bookGroupRef.current.visible = !firstSpineScrolledPast && (arriveProgress > 0 || exitProgress < 0.98 && (rowAssembleT > 0.0005 || firstSpineOnScreen));
          }
        } else {
          let rowBookOnScreen = (bookTargetY = rowEnterY + Math.max(exitOffsetY, titlesClearLift() * slotSelfProgress)) > -(halfViewportHeight * 1.5) && bookTargetY < halfViewportHeight * 1.5;
          if (isNotCart) {
            bookGroupRef.current.visible = exitProgress < 0.98 && (rowAssembleT > 0.0005 || rowBookOnScreen);
          }
        }
      } else {
        bookTargetY = -shelfSlotScroll * shelfRowPitch + scrollWithIntro * shelfRowPitch + cartLayoutMath.V;
      }
      let scrollSlotOffset = scrollWithIntro - shelfSlotScroll;
      let cartFlyLift = 0;
      if (cartFlyBounceStartRef.current !== null) {
        let flyElapsed = performance.now() - cartFlyBounceStartRef.current;
        if (flyElapsed < stackConstants.G) {
          let flySin = Math.sin(Math.PI * flyElapsed / stackConstants.G);
          cartFlyLift = -stackConstants.h * flySin;
        } else {
          cartFlyBounceStartRef.current = null;
        }
      }
      let bookPlaneZ = hub.BROWSE_PLANE_Z + cartFlyLift;
      let cartReturnRatio = cartReturning ? cartLayoutBlendBeforeReturnRef.current > 0 ? cartLayoutProgress / cartLayoutBlendBeforeReturnRef.current : 0 : 1;
      let cartReturnEase = easeInOutQuad(Math.min(1, Math.max(0, cartReturnRatio)));
      let cartEntryBlendRaw = cartEntryProgress == null ? cartLayoutProgress : cartEntryProgress * cartReturnRatio;
      let cartBlend = cartEntryNotVisible ? cartEntryProgress * cartReturnEase : easeInOutQuad(Math.min(1, Math.max(0, cartEntryBlendRaw)));
      if (hub.poseDebugLiveRef.current.enabled) {
        let poseTermsCart = poseDebugTermsRef.current;
        poseTermsCart.cbt = cartBlend;
        poseTermsCart.clb = cartLayoutProgress;
        poseTermsCart.ep = cartEntryProgress ?? -1;
        poseTermsCart.ma = cartMotionActive;
      }
      let lookInsideOpen = Math.min(1, Math.max(0, lookInsideOpenProgressRef?.current ?? 0));
      let mobileLandingOffsetY = hub.homeStackIsMobileLiveRef.current ? spineRotationRemaining(scrollSlotOffset) : 0;
      let heroAlignY = ((e, t, r, n) => {
        let heroCardY = hub.heroCardCenterPxLiveRef.current == null ? null : hub.heroCardCenterPxLiveRef.current - (hub.homeStackIsMobileLiveRef.current ? 8 : e.size.height * 0.016);
        let alignBlock = stackBlockRef.current;
        let alignScaleGroup = scaleGroupRef.current;
        let alignCamera = e.camera;
        if (heroCardY == null || !alignBlock || !alignScaleGroup || !alignCamera.isPerspectiveCamera || !(e.size.height > 0)) {
          return -1.7;
        }
        let boundsCache = boundsPointsCacheRef.current;
        if (!boundsCache) {
          alignBlock.updateWorldMatrix(true, true);
          heroFitInverse.copy(alignBlock.matrixWorld).invert();
          let boundsPoints = [];
          let collectBoundsPoints = r => {
            if (r.userData[detailBounds.N]) {
              return;
            }
            let boundsGeometry = r.isMesh ? r.geometry : undefined;
            if (boundsGeometry) {
              if (!boundsGeometry.boundingBox) {
                boundsGeometry.computeBoundingBox();
              }
              let boundsBox = boundsGeometry.boundingBox;
              if (boundsBox && !boundsBox.isEmpty()) {
                for (let n = 0; n < 8; n += 1) {
                  heroFitPoint.set(n & 1 ? boundsBox.max.x : boundsBox.min.x, n & 2 ? boundsBox.max.y : boundsBox.min.y, n & 4 ? boundsBox.max.z : boundsBox.min.z).applyMatrix4(r.matrixWorld).applyMatrix4(heroFitInverse);
                  boundsPoints.push(heroFitPoint.x, heroFitPoint.y, heroFitPoint.z);
                }
              }
            }
            for (let e of r.children) {
              collectBoundsPoints(e);
            }
          };
          collectBoundsPoints(alignBlock);
          if (boundsPoints.length === 0) {
            return -1.7;
          }
          boundsPointsCacheRef.current = boundsCache = {
            pts: boundsPoints
          };
        }
        let pointsMinY = Infinity;
        let pointsMaxY = -Infinity;
        let {
          pts
        } = boundsCache;
        for (let e = 0; e < pts.length; e += 3) {
          heroFitPoint.set(pts[e] * r, pts[e + 1] * r, pts[e + 2] * r).applyQuaternion(HERO_FIT_QUAT);
          if (heroFitPoint.y < pointsMinY) {
            pointsMinY = heroFitPoint.y;
          }
          if (heroFitPoint.y > pointsMaxY) {
            pointsMaxY = heroFitPoint.y;
          }
        }
        let pointsMidY = (pointsMinY + pointsMaxY) / 2;
        let heroCardNdcY = 1 - heroCardY * 2 / e.size.height;
        heroFitCameraPoint.set(0, alignCamera.position.y + heroCardNdcY * Math.tan(alignCamera.fov * Math.PI / 360) * (alignCamera.position.z - t), t);
        bookGroupRef.current?.parent?.worldToLocal(heroFitCameraPoint);
        return heroFitCameraPoint.y - pointsMidY - cartLayoutMath.V - n;
      })(frameState, hub.BROWSE_PLANE_Z, (hub.homeStackIsMobileLiveRef.current ? hub.MOBILE_BOOK_SCALE : 1) * (1 + ((globalThis.__SPCARDFIT ?? 1) - 1) * (1 - spineBlend)), +!!hub.homeStackIsMobileLiveRef.current); // vendor change 12
      heroAlignYRef.current = heroAlignY;
      let alignedY = (heroAlignY + mobileLandingOffsetY) * (1 - lookInsideOpen);
      let alignOffsetY = isLeadBook && inSpineRow ? alignedY * (1 - spineBlend) : isFirstSpineBook && inSpineRow ? alignedY * easeInOutQuad(arriveProgress) : inSpineRow ? 0 : alignedY;
      let lookInsideDropY = inSpineRow ? 0 : lookInsideOpen * -1.5;
      let bookY = bookTargetY + alignOffsetY + lookInsideDropY;
      if ((0, hub.poseTermsWanted)()) {
        poseDebugTermsRef.current.nby = bookY;
        poseDebugTermsRef.current.exitA = rowExitZActiveRef.current;
        poseDebugTermsRef.current.bsp = scrollSlotOffset;
        poseDebugTermsRef.current.boost = 0;
        poseDebugTermsRef.current.bpy = bookTargetY;
        poseDebugTermsRef.current.cny = alignOffsetY;
        poseDebugTermsRef.current.liDrop = lookInsideDropY;
        poseDebugTermsRef.current.liP = lookInsideOpen;
        poseDebugTermsRef.current.pfy = scrollWithIntro;
        poseDebugTermsRef.current.pitch = shelfRowPitch;
      }
      let isDetailBook = isDetailOpen && detailBookIndex === index;
      let isDetailTarget = isDetailView && detailTargetIndex === index;
      let isHomeLookInsideBook = isDetailBook && homeLookInside;
      let iD = hub.frozenLookInsideLiveRef.current;
      let hasFrozenLookInside = iD.index === index && iD.value > 0.001;
      let homeLookInsideAmount = isDetailBook && hub.homeLookInsideActiveLiveRef.current ? lookInsideOpen : hasFrozenLookInside ? iD.value : 0;
      let detailLookInsideAmount = isDetailBook && !hub.homeLookInsideActiveLiveRef.current ? lookInsideOpen : 0;
      if (scaleGroupRef.current) {
        let isMobileHome = hub.homeStackIsMobileLiveRef.current;
        let landingExitActive = hub.bookOpenTransitionLiveRef.current.active && !hub.bookOpenTransitionLiveRef.current.returning && hub.bookOpenTransitionLiveRef.current.index === index && !!hub.bookOpenTransitionLiveRef.current.landingExits;
        let landingProgress = landingExitActive ? Math.max(0, Math.min(1, hub.bookOpenTransitionLiveRef.current.activeProgress)) : 0;
        landingSpineBlendRef.current = landingExitActive ? lerpScalar(landingSpineBlendRef.current, 0, landingProgress) : 1;
        let spineScaleBlend = spineBlend * landingSpineBlendRef.current;
        let spineRowScale = lerpScalar(1, hub.MOBILE_SPINE_ROW_SCALE, spineScaleBlend * (1 - homeLookInsideAmount));
        let mobileDetailShrinkGoal = isMobileHome && (isDetailOpen && !homeLookInside || landingExitActive) && stackMode !== "cart" ? 1 : 0;
        let mobileDetailShrinkPrev = mobileDetailShrinkRef.current ?? mobileDetailShrinkGoal;
        mobileDetailShrinkRef.current = landingExitActive ? mobileDetailShrinkPrev + (1 - mobileDetailShrinkPrev) * landingProgress : mobileDetailShrinkPrev + (mobileDetailShrinkGoal - mobileDetailShrinkPrev) * (1 - Math.exp(-stepDelta / hub.MOBILE_DETAIL_BOOK_SHRINK_TAU_SEC));
        if (Math.abs(mobileDetailShrinkGoal - mobileDetailShrinkRef.current) > 0.001) {
          (0, bookStack.J)();
        } else {
          mobileDetailShrinkRef.current = mobileDetailShrinkGoal;
        }
        let mobileDetailScale = lerpScalar(1, hub.MOBILE_DETAIL_BOOK_SCALE, mobileDetailShrinkRef.current * (1 - detailLookInsideAmount));
        let mobileSpineScale = hub.MOBILE_BOOK_SCALE * (1 + (hub.MOBILE_SPINE_BOOK_SCALE_BOOST - 1) * spineScaleBlend) * spineRowScale;
        let bookOpenForThis = hub.bookOpenTransitionLiveRef.current.active && hub.bookOpenTransitionLiveRef.current.index === index;
        let revealGoal = isMobileHome ? bookOpenForThis ? landingExitActive ? 1 : detailRevealRef.current : isDetailView ? detailExitAnim ? detailExitAnim.reveal * detailExitRemain : hub.detailRevealByIndexLiveRef.current[index] ?? 1 : 0 : 0;
        if (!detailExitAnim) {
          detailExitLastRef.current.reveal = revealGoal;
        }
        if (landingExitActive) {
          detailRevealRef.current = revealGoal;
        }
        detailRevealRef.current += (revealGoal - detailRevealRef.current) * (1 - Math.exp(stepDelta * -12));
        if (Math.abs(revealGoal - detailRevealRef.current) < 0.001) {
          detailRevealRef.current = revealGoal;
        }
        if (isMobileHome && mobileDetailScale < 0.99999 && stackBlockRef.current) {
          let scaleCompensation = (0, detailBounds._)(stackBlockRef.current, scaleGroupRef.current);
          if (scaleCompensation != null) {
            mobileDetailCompensationY = mobileSpineScale * (1 - mobileDetailScale) * scaleCompensation * (1 - detailRevealRef.current);
          }
        }
        scaleGroupRef.current.scale.setScalar((isMobileHome ? mobileSpineScale * mobileDetailScale : 1) * (1 + ((globalThis.__SPCARDFIT ?? 1) - 1) * (1 - spineBlend))); // vendor change 12
      }
      let isMobileHomeStack = hub.homeStackIsMobileLiveRef.current;
      let lookInsideScale = isMobileHomeStack ? 1 : 1 + homeLookInsideAmount * 0.1;
      let lookInsideShiftX = homeLookInsideAmount * hub.lookInsideBookCenterXLiveRef.current;
      let lookInsideLiftY = homeLookInsideAmount * 1.47 + detailLookInsideAmount * 0.2;
      if ((0, hub.poseTermsWanted)()) {
        poseDebugTermsRef.current.oyl = lookInsideLiftY;
      }
      let lookInsideZPush = homeLookInsideAmount * (isMobileHomeStack ? -13.9 : 14) + detailLookInsideAmount * (isMobileHomeStack ? -13.9 : 5);
      let zoomPan = readZoomPanRef.current;
      zoomPan.scale = 1;
      zoomPan.dx = 0;
      zoomPan.dy = 0;
      let applyReadZoomPan = e => {
        let zoomGroup = bookGroupRef.current;
        let readApplied = isDetailBook ? hub.lookInsideReadAppliedLiveRef.current : null;
        if (readApplied) {
          readApplied.openP = e;
          readApplied.zoom = 1;
          readApplied.panX = 0;
          readApplied.panY = 0;
        }
        if (!zoomGroup || e <= 0.0001) {
          return;
        }
        let readZoom = 1 + (hub.lookInsideReadZoomLiveRef.current - 1) * e;
        if (readZoom !== 1) {
          zoomGroup.scale.multiplyScalar(readZoom);
        }
        zoomPan.scale = readZoom;
        let readPanPx = hub.lookInsideReadPanPxLiveRef.current;
        if (readApplied) {
          readApplied.zoom = readZoom;
          readApplied.panX = readPanPx.x * e;
          readApplied.panY = readPanPx.y * e;
        }
        if (readPanPx.x === 0 && readPanPx.y === 0) {
          return;
        }
        let pxToWorld = frameState.viewport.getCurrentViewport(frameState.camera, viewportProbeAtBook.set(0, 0, zoomGroup.position.z)).height / Math.max(1, frameState.size.height);
        zoomPan.dx = readPanPx.x * pxToWorld * e;
        zoomPan.dy = -readPanPx.y * pxToWorld * e;
        zoomGroup.position.x += zoomPan.dx;
        zoomGroup.position.y += zoomPan.dy;
      };
      let precedesDetail = isDetailView && detailTargetIndex != null && index < detailTargetIndex;
      let exitSlideTarget = 0;
      if (isDetailView && !hub.detailExitAnimatingLiveRef.current) {
        let praiseExit = hub.detailPraiseExitByIndexLiveRef.current[index];
        exitSlideTarget = praiseExit ?? +!!precedesDetail;
        let pendingLanding = landingExitsRef.current;
        if (pendingLanding) {
          landingExitsRef.current = null;
          detailExitSlideRef.current = pendingLanding.slide;
          detailExitRotRef.current = pendingLanding.rot;
        }
      } else if (detailExitAnim) {
        exitSlideTarget = detailExitAnim.slide * detailExitRemain;
      }
      if (!(0, debugScroll.F)("books.detailExit")) {
        exitSlideTarget = detailExitSlideRef.current;
      }
      detailExitSlideRef.current += (exitSlideTarget - detailExitSlideRef.current) * (1 - Math.exp(stepDelta * -12));
      if (Math.abs(exitSlideTarget - detailExitSlideRef.current) < 0.00001) {
        detailExitSlideRef.current = exitSlideTarget;
      }
      let exitSlide = detailExitSlideRef.current;
      let rotExitOverride = isDetailView && !hub.detailExitAnimatingLiveRef.current ? hub.detailRotExitByIndexLiveRef.current[index] : undefined;
      let exitRotTarget = rotExitOverride ?? (detailExitAnim ? detailExitAnim.rot * detailExitRemain : exitSlideTarget);
      if (!detailExitAnim) {
        detailExitLastRef.current.slide = exitSlideTarget;
        detailExitLastRef.current.rot = exitRotTarget;
      }
      detailExitRotRef.current += (exitRotTarget - detailExitRotRef.current) * (1 - Math.exp(stepDelta * -12));
      if (Math.abs(exitRotTarget - detailExitRotRef.current) < 0.001) {
        detailExitRotRef.current = exitRotTarget;
      }
      if ((0, hub.poseTermsWanted)()) {
        poseDebugTermsRef.current.sprog = exitSlide;
      }
      if (isDetailBook && exitSlide < 0.02) {
        detailBaseYRef.current = bookY;
      }
      let basePosition = basePositionRef.current;
      if (stackMode !== "cart") {
        wasInCartShelfRef.current = false;
        cartRemovePhaseRef.current = null;
        cartRemoveStartPoseRef.current = null;
        cartRemoveSlideTargetXRef.current = null;
        cartRemoveSlideOffsetXRef.current = 0;
      } else if (!cartInShelf && cartRemovePhaseRef.current === null) {
        cartRemovePhaseRef.current = wasInCartShelfRef.current ? "scale" : "slide";
        if (cartRemoving) {
          cartRemoveStartPoseRef.current = {
            position: bookGroupRef.current.position.clone(),
            quaternion: bookGroupRef.current.quaternion.clone()
          };
          cartRemoveStartPoseRef.current.position.x -= hub.sceneShiftXWorldLiveRef.current;
        }
      }
      if (isDetailView) {
        let detailExitEase = hub.homeStackIsMobileLiveRef.current ? exitSlide : easeInOutQuad(exitSlide);
        let detailZ = isMobileHomeStack ? bookPlaneZ + lookInsideZPush : Math.max(hub.BOOK_STACK_SHADOW_CATCHER_PLANE_Z + 15, bookPlaneZ + lookInsideZPush);
        if (exitSlide > 0.0001) {
          let exitTravel = frameState.viewport.getCurrentViewport(frameState.camera, viewportProbe.set(0, 0, bookPlaneZ)).height / 2 - bookY + hub.DETAIL_BOOK_EXIT_UP_CLEAR_WORLD;
          bookGroupRef.current.position.x = lookInsideShiftX;
          bookGroupRef.current.position.y = bookY + lookInsideLiftY + detailExitEase * exitTravel;
          bookGroupRef.current.position.z = detailZ;
          bookGroupRef.current.scale.setScalar(lookInsideScale);
        } else {
          bookGroupRef.current.position.x = lookInsideShiftX;
          bookGroupRef.current.position.y = bookY + lookInsideLiftY;
          bookGroupRef.current.position.z = detailZ;
          bookGroupRef.current.scale.setScalar(lookInsideScale);
        }
        applyReadZoomPan(Math.max(homeLookInsideAmount, detailLookInsideAmount));
        if (isDetailBook) {
          let zineShiftZGoal = !!zineOpen * 18;
          zineBackShiftRef.current += (zineShiftZGoal - zineBackShiftRef.current) * (1 - Math.exp(stepDelta * -5));
          if (Math.abs(zineShiftZGoal - zineBackShiftRef.current) < 0.01) {
            zineBackShiftRef.current = zineShiftZGoal;
          }
          let zineShiftXGoal = zineOpen ? -30 : 0;
          zineSlideXRef.current += (zineShiftXGoal - zineSlideXRef.current) * (1 - Math.exp(stepDelta * -5));
          if (Math.abs(zineShiftXGoal - zineSlideXRef.current) < 0.01) {
            zineSlideXRef.current = zineShiftXGoal;
          }
          bookGroupRef.current.position.x += zineSlideXRef.current;
          let zineBaseZ = bookGroupRef.current.position.z;
          bookGroupRef.current.position.z = zineBaseZ - zineBackShiftRef.current;
          let zineBackZ = isMobileHomeStack ? Math.max(0, hub.BOOK_STACK_SHADOW_CATCHER_PLANE_Z - bookGroupRef.current.position.z + 15) : 0;
          hub.activeBookZBackLiveRef.current = Math.max(zineBackShiftRef.current, zineBackZ);
          if (zineOpen) {
            hub.zineFrontPortalOffsetLiveRef.current = {
              x: 0,
              y: bookGroupRef.current.position.y,
              z: zineBaseZ
            };
            hub.zineFrontPortalScaleLiveRef.current = 0.897;
            let zineBlock = stackBlockRef.current;
            if (zineBlock) {
              zineBlock.getWorldQuaternion(zineCoverWorldQuat).multiply(ZINE_COVER_YAW_QUAT);
              let zinePose = hub.zineBookPoseLiveRef.current;
              zinePose.coverQuat.x = zineCoverWorldQuat.x;
              zinePose.coverQuat.y = zineCoverWorldQuat.y;
              zinePose.coverQuat.z = zineCoverWorldQuat.z;
              zinePose.coverQuat.w = zineCoverWorldQuat.w;
              zinePose.openYLift = 0.2;
              zinePose.openForwardZ = !isMobileHomeStack * 5;
              zinePose.valid = true;
            }
          }
          let zineSlidAway = Math.abs(zineSlideXRef.current) > 1;
          if (zineSlidAway !== zineShadowsOffRef.current) {
            zineShadowsOffRef.current = zineSlidAway;
            bookGroupRef.current.traverse(e => {
              if (e.isMesh) {
                e.castShadow = !zineSlidAway;
              }
            });
          }
        }
      }
      if (!isDetailView) {
        if (stackMode !== "cart") {
          appearScaleRef.current = Math.min(1, appearScaleRef.current + stepDelta / 0.3);
        }
        bookGroupRef.current.scale.setScalar(stackMode === "cart" ? 1 : appearScaleRef.current);
        if (inSpineRow) {
          let justEnteredRow = !wasInSpineRowRef.current;
          wasInSpineRowRef.current = true;
          if (justEnteredRow) {
            rowExitZActiveRef.current = false;
            if (isLeadBook) {
              featuredCarryRef.current.k = 0;
            }
            if (isLeadBook || isFirstSpineBook) {
              let enterStartZ = bookGroupRef.current.position.z || hub.BROWSE_PLANE_Z;
              let enterStartY = bookGroupRef.current.position.y;
              rowEnterZRef.current = enterStartZ;
              rowEnterYRef.current = enterStartY;
              rowEnterBlendingRef.current = Math.abs(enterStartZ - bookPlaneZ) > 0.05 || Math.abs(enterStartY - bookY) > 0.05;
            } else {
              rowEnterBlendingRef.current = false;
              if (shelfIndex < catalogue.J) {
                resetMoveClampRef.current = true;
              }
            }
          }
          let rowSlotsHere = hub.homeStackIsMobileLiveRef.current ? mobileSpineRowOffsets : spineRowOffsets;
          let slotXHere = rowSlotsHere[shelfIndex] ?? 0;
          let slotXToPx = e => {
            projectedPoint.set(e, bookY, seatPlaneZ).project(frameState.camera);
            return (projectedPoint.x * 0.5 + 0.5) * frameState.size.width;
          };
          let refPx = slotXToPx(spineRowStartOffset);
          let pxPerWorldX = slotXToPx(spineRowStartOffset + 1) - refPx;
          let screenLeftX = pxPerWorldX !== 0 ? spineRowStartOffset + (0 - refPx) / pxPerWorldX : 0;
          let screenRightX = pxPerWorldX !== 0 ? spineRowStartOffset + (frameState.size.width - refPx) / pxPerWorldX : 0;
          let firstDisplaySlot = hub.spineDisplayOrder[0];
          let lastDisplaySlot = hub.spineDisplayOrder[hub.spineDisplayOrder.length - 1];
          let rowLeftX = (rowSlotsHere[firstDisplaySlot] ?? 0) + coverflowShiftOf(firstDisplaySlot) - halfWidthOf(firstDisplaySlot);
          let rowRightX = (rowSlotsHere[lastDisplaySlot] ?? 0) + coverflowShiftOf(lastDisplaySlot) + halfWidthOf(lastDisplaySlot);
          let leftEdgeGap = (spineWidths[firstDisplaySlot] ?? 0) * hub.SPINE_ROW_EDGE_GAP_SPINES + hub.SPINE_ROW_EDGE_GAP_EXTRA_WORLD;
          let rightEdgeGap = (spineWidths[lastDisplaySlot] ?? 0) * hub.SPINE_ROW_EDGE_GAP_SPINES + hub.SPINE_ROW_EDGE_GAP_EXTRA_WORLD;
          let minRowOffset = screenLeftX + leftEdgeGap - rowLeftX;
          let maxRowOffset = screenRightX - rightEdgeGap - rowRightX;
          hub.spinePxPerWorldXLiveRef.current = pxPerWorldX;
          hub.spineRowSlotsXLiveRef.current = rowSlotsHere;
          if (stackMode !== "cart" && shelfSlideProgress == null) {
            (0, hub.advanceSpineDrag)(clockTime, stepDelta);
          }
          let selectedSlotIndex = Math.max(0, Math.min(rowSlotsHere.length - 1, spineSelection.to));
          let dragTargetOffset = (spineSelection.settled ? -(rowSlotsHere[selectedSlotIndex] ?? 0) : 0) + hub.spineDragLiveRef.current.offset;
          let clampedRowOffset = maxRowOffset > minRowOffset ? (maxRowOffset + minRowOffset) / 2 : Math.max(maxRowOffset, Math.min(minRowOffset, dragTargetOffset));
          let rowOffsetClamped = Math.abs(clampedRowOffset - dragTargetOffset) > 0.0001;
          if (stackMode !== "cart" && shelfSlideProgress == null) {
            (0, hub.advanceSpineRowOffset)(clockTime, stepDelta, clampedRowOffset, rowOffsetClamped);
          }
          if (shelfIndex === spineSelection.to) {
            let settledGapHalf = (coverflowSlotWidth - (spineWidths[selectedSlotIndex] ?? 0)) * 0.5;
            let settledShiftOf = t => t === selectedSlotIndex ? 0 : (hub.spineSlotForIndex[t] ?? t) > (hub.spineSlotForIndex[selectedSlotIndex] ?? selectedSlotIndex) ? settledGapHalf : -settledGapHalf;
            let settledHalfWidthOf = e => e === selectedSlotIndex ? coverflowWidth * 0.5 : (spineWidths[e] ?? 0) * 0.5;
            let settledLeftX = (rowSlotsHere[firstDisplaySlot] ?? 0) + settledShiftOf(firstDisplaySlot) - settledHalfWidthOf(firstDisplaySlot);
            let settledRightX = (rowSlotsHere[lastDisplaySlot] ?? 0) + settledShiftOf(lastDisplaySlot) + settledHalfWidthOf(lastDisplaySlot);
            let settledPlaneZ = hub.BROWSE_PLANE_Z - seatCloserOffsetOf(1);
            let settledXToPx = e => {
              projectedPoint.set(e, bookY, settledPlaneZ).project(frameState.camera);
              return (projectedPoint.x * 0.5 + 0.5) * frameState.size.width;
            };
            let settledRefPx = settledXToPx(spineRowStartOffset);
            let settledPxPerWorld = settledXToPx(spineRowStartOffset + 1) - settledRefPx;
            let settledScreenLeftX = settledPxPerWorld !== 0 ? spineRowStartOffset + (0 - settledRefPx) / settledPxPerWorld : 0;
            let settledScreenRightX = settledPxPerWorld !== 0 ? spineRowStartOffset + (frameState.size.width - settledRefPx) / settledPxPerWorld : 0;
            let settledMinOffset = settledScreenLeftX + leftEdgeGap - settledLeftX;
            let settledMaxOffset = settledScreenRightX - rightEdgeGap - settledRightX;
            let settledTargetOffset = -(rowSlotsHere[selectedSlotIndex] ?? 0);
            let settledClampedOffset = settledMaxOffset > settledMinOffset ? (settledMaxOffset + settledMinOffset) / 2 : Math.max(settledMaxOffset, Math.min(settledMinOffset, settledTargetOffset));
            let selectedCenterX = (rowSlotsHere[selectedSlotIndex] ?? 0) + settledClampedOffset;
            let selectedHalfWidth = settledHalfWidthOf(selectedSlotIndex);
            let selectedSettled = hub.spineSelectedSettledLiveRef.current;
            let readPlaneZ = settledPlaneZ + (0, hub.spineCoverflowZ)(1, 1);
            let readXToPx = e => {
              projectedPoint.set(e, bookY, readPlaneZ).project(frameState.camera);
              return (projectedPoint.x * 0.5 + 0.5) * frameState.size.width;
            };
            selectedSettled.leftPx = readXToPx(selectedCenterX - selectedHalfWidth);
            selectedSettled.rightPx = readXToPx(selectedCenterX + selectedHalfWidth);
            selectedSettled.centerPx = readXToPx(selectedCenterX);
            let selectedSeatPlaneZ = seatPlaneZ + (0, hub.spineCoverflowZ)(slotYaw, spineBlend);
            projectedPoint.set(selectedCenterX, bookY, selectedSeatPlaneZ).project(frameState.camera);
            let selectedNdcTop = projectedPoint.y;
            projectedPoint.set(selectedCenterX, seatY, selectedSeatPlaneZ).project(frameState.camera);
            selectedSettled.seatDyPx = (projectedPoint.y - selectedNdcTop) * 0.5 * frameState.size.height;
            selectedSettled.nonce = spineSelection.nonce;
            selectedSettled.to = spineSelection.to;
            selectedSettled.valid = true;
          }
          let rowOffsetX = (0, hub.spineRowOffset)();
          let lateSlideX = 0;
          if (lateSlideInRef.current < 1 && !hub.homeStackIsMobileLiveRef.current) {
            let lateSlideEase = 1 - (1 - lateSlideInRef.current) ** 3;
            lateSlideX = Math.max(0, screenRightX - rowOffsetX + hub.SPINE_LATE_SLIDE_IN_MARGIN_WORLD - slotXHere) * (1 - lateSlideEase);
          }
          let rowXBlend = isLeadBook ? seatProgress * seatProgress * (3 - seatProgress * 2) : isFirstSpineBook ? 1 - easeInOutQuad(arriveProgress) : 1;
          if ((0, hub.poseTermsWanted)()) {
            poseDebugTermsRef.current.xBlend = rowXBlend;
          }
          bookGroupRef.current.position.x = (slotXHere * (1 + slotSpreadEase * 0.1) + coverflowShift + rowOffsetX + lateSlideX + 0) * rowXBlend;
          bookGroupRef.current.position.y = bookY;
          if (isNotCart && !isLeadBook && !isFirstSpineBook && pxPerWorldX !== 0 && ROW_CULL_ENABLED) {
            let slideMargin = (screenRightX - screenLeftX) * 0.25;
            let bookXNow = bookGroupRef.current.position.x;
            if (bookXNow < screenLeftX - slideMargin || bookXNow > screenRightX + slideMargin) {
              bookGroupRef.current.visible = false;
            }
          }
          if (rowEnterBlendingRef.current) {
            rowEnterYRef.current += (bookY - rowEnterYRef.current) * (1 - Math.exp(stepDelta * -12));
            bookGroupRef.current.position.y = rowEnterYRef.current;
          }
          let rowBookZ = seatPlaneZ + (isLeadBook && !isDetailView ? (0, hub.spineCoverflowZ)(coverflowBlend, spineBlend) * spineBlend : (0, hub.spineCoverflowZ)(slotYaw, spineBlend) * (isFirstSpineBook ? spineBlend : 1));
          if (rowEnterBlendingRef.current) {
            rowEnterZRef.current += (rowBookZ - rowEnterZRef.current) * (1 - Math.exp(stepDelta * -12));
            if (Math.abs(rowBookZ - rowEnterZRef.current) < 0.01 && Math.abs(bookY - rowEnterYRef.current) < 0.01) {
              rowEnterZRef.current = rowBookZ;
              rowEnterYRef.current = bookY;
              bookGroupRef.current.position.y = bookY;
              rowEnterBlendingRef.current = false;
            }
            bookGroupRef.current.position.z = rowEnterZRef.current;
          } else {
            bookGroupRef.current.position.z = rowBookZ;
          }
          let rowBookX = bookGroupRef.current.position.x;
          if (isHomeLookInsideBook) {
            bookGroupRef.current.position.x += lookInsideShiftX;
            let lookInsideCoverLift = isMobileHomeStack ? lookInsideLiftY : (cartLayoutMath.V + -1.5 + 1.47 - bookGroupRef.current.position.y) * homeLookInsideAmount;
            bookGroupRef.current.position.y += lookInsideCoverLift;
            if ((0, hub.poseTermsWanted)()) {
              poseDebugTermsRef.current.oyl = lookInsideCoverLift;
            }
            bookGroupRef.current.scale.setScalar(lookInsideScale);
          }
          let lookInsideStep = stepDelta * 1000 / Math.max(1, hub.LOOK_INSIDE_OPEN_DELAY_MS);
          lookInsideLiftRef.current = Math.max(0, Math.min(1, lookInsideLiftRef.current + (isHomeLookInsideBook ? lookInsideStep : -lookInsideStep)));
          if (isHomeLookInsideBook || lookInsideLiftRef.current > 0.0001) {
            let readPop = homeLookInsideAmount * (hub.SPINE_COVERFLOW_READ_POP_WORLD - hub.SPINE_COVERFLOW_Z_WORLD);
            let popZ = bookGroupRef.current.position.z + (isHomeLookInsideBook ? lookInsideZPush + readPop : 0);
            if (isMobileHomeStack) {
              let mobilePopZ = bookGroupRef.current.position.z + (isHomeLookInsideBook ? homeLookInsideAmount * 8 + readPop : 0);
              let cameraZ = frameState.camera.position.z;
              bookGroupRef.current.scale.multiplyScalar(Math.max(0.001, cameraZ - mobilePopZ) / Math.max(0.001, cameraZ - popZ));
              bookGroupRef.current.position.z = mobilePopZ;
            } else {
              bookGroupRef.current.position.z = lerpScalar(popZ, Math.max(hub.BOOK_STACK_SHADOW_CATCHER_PLANE_Z + 15, popZ), easeInOutQuad(lookInsideLiftRef.current));
            }
          }
          let pageInteractionOpen = isHomeLookInsideBook && lookInsidePageInteractionOpen;
          let pageInteractionStep = stepDelta * 1000 / Math.max(1, pageInteractionOpen ? hub.LOOK_INSIDE_OPEN_DELAY_MS : hub.LOOK_INSIDE_COVER_MS);
          lookInsidePageShiftRef.current = Math.max(0, Math.min(1, lookInsidePageShiftRef.current + (pageInteractionOpen ? pageInteractionStep : -pageInteractionStep)));
          if (lookInsidePageShiftRef.current > 0.0001) {
            let pageBookY = bookGroupRef.current.position.y;
            let pageBookZ = bookGroupRef.current.position.z;
            let pageProjX = projectedPoint.set(rowBookX, pageBookY, pageBookZ).project(frameState.camera).x;
            let pagePxPerWorldX = projectedPoint.set(rowBookX + 1, pageBookY, pageBookZ).project(frameState.camera).x - pageProjX;
            if (Math.abs(pagePxPerWorldX) > 0.000001) {
              bookGroupRef.current.position.x += -pageProjX / pagePxPerWorldX * easeInOutQuad(lookInsidePageShiftRef.current);
            }
          }
          applyReadZoomPan(homeLookInsideAmount);
        } else {
          if (wasInSpineRowRef.current) {
            rowEnterBlendingRef.current = false;
            if (shelfIndex < catalogue.J) {
              rowExitOffsetXRef.current = 0;
              rowExitZActiveRef.current = false;
              resetMoveClampRef.current = true;
            } else {
              rowExitOffsetXRef.current = bookGroupRef.current.position.x;
              if (isLeadBook) {
                rowExitZRef.current = bookGroupRef.current.position.z;
                rowExitZActiveRef.current = Math.abs(bookGroupRef.current.position.z - bookPlaneZ) > 0.05;
                let carryCapture = featuredCarryRef.current;
                carryCapture.w = featuredBlendRef.current.w;
                carryCapture.quat.copy(featuredBlendRef.current.quat);
                carryCapture.dy = bookGroupRef.current.position.y - bookY;
                carryCapture.k = +(!!(carryCapture.w > 0.001) || !!(Math.abs(carryCapture.dy) > 0.05));
              } else {
                rowExitZActiveRef.current = false;
              }
            }
            if (isFirstSpineBook) {
              scrollRotateProgressRef.current = 0;
              bookEulerRef.current.x = FRONT_FACING_ROTATION.x;
              bookEulerRef.current.y = FRONT_FACING_ROTATION.y;
              bookEulerRef.current.z = FRONT_FACING_ROTATION.z;
            }
            if (isFirstSpineBook || catalogue.Z && shelfIndex === catalogue.t - 1) {
              resetMoveClampRef.current = true;
            }
          }
          wasInSpineRowRef.current = false;
          if (!isLeadBook && !isFirstSpineBook) {
            bookGroupRef.current.rotation.set(0, 0, 0);
          }
          if (Math.abs(rowExitOffsetXRef.current) > 0.01) {
            rowExitOffsetXRef.current += (0 - rowExitOffsetXRef.current) * (1 - Math.exp(stepDelta * -12));
            if (Math.abs(rowExitOffsetXRef.current) < 0.01) {
              rowExitOffsetXRef.current = 0;
            }
            bookGroupRef.current.position.x = rowExitOffsetXRef.current;
          } else {
            bookGroupRef.current.position.x = 0;
          }
          if (stackMode !== "cart" && shelfSlideProgress == null) {
            (0, hub.resetSpineSelection)();
          }
          let detailReturnTargetY = cartLayoutMath.V + alignOffsetY;
          let isDetailReturnSettling = hub.detailReturnSettleLiveRef.current === index;
          if (!isDetailReturnSettling) {
            detailReturnSettleYRef.current = null;
          }
          if (isDetailReturnSettling) {
            detailReturnYRef.current = null;
            if (detailReturnSettleYRef.current === null) {
              detailReturnSettleYRef.current = detailLastYRef.current;
            }
            let detailLerpAlpha = 1 - Math.pow(1 - hub.DETAIL_POSITION_LERP, stepDelta * 60);
            detailReturnSettleYRef.current += (detailReturnTargetY - detailReturnSettleYRef.current) * detailLerpAlpha;
            bookGroupRef.current.position.y = detailReturnSettleYRef.current;
          } else if (wasDetailForReturnRef.current && detailReturnYRef.current === null) {
            detailReturnYRef.current = bookGroupRef.current.position.y;
            detailReturnElapsedRef.current = 0;
          }
          if (isDetailReturnSettling || detailReturnYRef.current === null) {
            if (!isDetailReturnSettling) {
              bookGroupRef.current.position.y = bookY;
            }
          } else {
            detailReturnElapsedRef.current += stepDelta;
            let returnLerpAlpha = 1 - Math.pow(1 - hub.DETAIL_POSITION_LERP, stepDelta * 60);
            let returnedY = detailReturnYRef.current + (bookY - detailReturnYRef.current) * returnLerpAlpha;
            detailReturnYRef.current = returnedY;
            bookGroupRef.current.position.y = returnedY;
            if (Math.abs(bookY - returnedY) < 0.01 || detailReturnElapsedRef.current > 1.5) {
              detailReturnYRef.current = null;
              bookGroupRef.current.position.y = bookY;
            }
          }
          if (rowExitZActiveRef.current) {
            rowExitZRef.current += (bookPlaneZ - rowExitZRef.current) * (1 - Math.exp(stepDelta * -12));
            if (Math.abs(bookPlaneZ - rowExitZRef.current) < 0.01) {
              rowExitZRef.current = bookPlaneZ;
              rowExitZActiveRef.current = false;
            }
            bookGroupRef.current.position.z = rowExitZRef.current;
          } else {
            bookGroupRef.current.position.z = bookPlaneZ;
          }
          if (isLeadBook && featuredCarryRef.current.k > 0) {
            bookGroupRef.current.position.y += featuredCarryRef.current.dy * featuredCarryRef.current.k;
          }
        }
      }
      basePosition.copy(bookGroupRef.current.position);
      if (stackMode === "cart") {
        if (cartLineCount > 0 && cartInShelf) {
          let cartStackZ = bookPlaneZ + cartStackFitZ;
          let hiddenReturnWeight = cartReturning && cartEntryNotVisible ? (1 - cartEntryProgress) * cartReturnEase : 0;
          let cartFromX = !cartReturning && cartEntryNotVisible ? 0 : basePosition.x;
          bookGroupRef.current.position.x = lerpScalar(cartFromX, 0, cartBlend) - basePosition.x * hiddenReturnWeight;
          if (stackExitProgress != null) {
            let cartViewport = frameState.viewport.getCurrentViewport(frameState.camera, viewportProbe.set(0, 0, cartStackZ));
            let exitSlideDistance = Math.max(-cartLayoutMath.v, cartViewport.width);
            let exitSlideBlend = cartEntry?.fromShelf ? 1 : cartBlend;
            bookGroupRef.current.position.x -= exitSlideDistance * stackExitProgress * exitSlideBlend;
          }
          let cartLineY = cartLineCenterY + hub.cartPanYLiveRef.current;
          if (cartEntryFrameRef.current.entry !== cartEntry) {
            let entryViewport = frameState.viewport.getCurrentViewport(frameState.camera, viewportProbe.set(0, 0, cartStackZ));
            cartEntryFrameRef.current = {
              entry: cartEntry,
              y: cartEntry ? (0, cartEntryTiming.P)(cartEntry, index, cartLineY, entryViewport.height / 2, 0) : null,
              framed: false
            };
          }
          let entryFramedY = cartEntryFrameRef.current.y;
          let justRevealed = cartRevealed && !cartRevealedPrevRef.current;
          cartRevealedPrevRef.current = cartRevealed;
          if (cartEntry?.visibleBookIndices.includes(index) && !cartReturning && cartLayoutProgress < 1 || justRevealed && cartRevealInPlace) {
            cartRevealYRef.current = cartLineY;
          } else if (justRevealed) {
            cartRevealYRef.current = cartLineY + (entryFramedY != null && cartEntry?.bookIndex != null && index < cartEntry.bookIndex ? 1 : -1) * cartRevealRiseWorld;
          } else if (cartRevealYRef.current === null) {
            cartRevealYRef.current = cartLineY;
          }
          cartRevealYRef.current += (cartLineY - cartRevealYRef.current) * (1 - Math.exp(-(3 / hub.CART_REVEAL_RISE_S) * stepDelta));
          if (Math.abs(cartLineY - cartRevealYRef.current) < 0.002) {
            cartRevealYRef.current = cartLineY;
          }
          let cartFromY = cartReturning || entryFramedY == null ? basePosition.y : entryFramedY;
          let returnYOffset = cartReturning && entryFramedY != null && cartEntryProgress != null ? (entryFramedY - basePosition.y) * (1 - cartEntryProgress) * cartReturnEase : 0;
          bookGroupRef.current.position.y = lerpScalar(cartFromY, cartRevealYRef.current, cartBlend) + returnYOffset;
          appearScaleRef.current = 1;
          bookGroupRef.current.scale.setScalar(1);
          wasInCartShelfRef.current = true;
          cartRemovePhaseRef.current = null;
          cartRemoveStartPoseRef.current = null;
          let cartFromZ = !cartReturning && cartEntryNotVisible ? bookPlaneZ : basePosition.z;
          bookGroupRef.current.position.z = lerpScalar(cartFromZ, cartStackZ, cartBlend) + (bookPlaneZ - basePosition.z) * hiddenReturnWeight;
        } else if (cartRemovePhaseRef.current === "slide") {
          let slideBlend = Math.min(1, Math.max(0, nonCartSlideProgress));
          appearScaleRef.current = 1;
          bookGroupRef.current.scale.setScalar(1);
          let slideViewport = frameState.viewport.getCurrentViewport(frameState.camera, viewportProbe.set(0, 0, basePosition.z));
          if (inSpineRow || cartRemoveSlideTargetXRef.current != null || cartNonShelfModeRef.current !== "hidden") {
            if (!inSpineRow && cartRemoveSlideTargetXRef.current == null) {
              stackBox.setFromObject(stackBlockRef.current ?? bookGroupRef.current);
              let viewportLeftX = frameState.camera.position.x - slideViewport.width / 2;
              cartRemoveSlideTargetXRef.current = stackBox.isEmpty() ? cartLayoutMath.v : -Math.max(0, stackBox.max.x - viewportLeftX + slideViewport.width * 0.12);
            }
          } else {
            cartRemoveSlideTargetXRef.current = -slideViewport.width;
          }
          let slideTargetX = inSpineRow ? (basePosition.x > 0 ? 1 : -1) * Math.max(-cartLayoutMath.v, slideViewport.width) : cartRemoveSlideTargetXRef.current ?? cartLayoutMath.v;
          if (!inSpineRow && !cartReturning) {
            if (slideBlend >= 1) {
              let driftLimitX = slideViewport.width * -0.3;
              let driftSpeedX = Math.abs(slideTargetX) * 3 / (cartTiming.h / 1000);
              if (cartRemoveSlideOffsetXRef.current > driftLimitX) {
                cartRemoveSlideOffsetXRef.current = Math.max(driftLimitX, cartRemoveSlideOffsetXRef.current - driftSpeedX * stepDelta);
                (0, bookStack.J)();
              }
            } else {
              cartRemoveSlideOffsetXRef.current = 0;
            }
          }
          bookGroupRef.current.position.x = basePosition.x + (slideTargetX + (inSpineRow ? 0 : cartRemoveSlideOffsetXRef.current)) * slideBlend;
          bookGroupRef.current.position.y = basePosition.y;
          bookGroupRef.current.position.z = basePosition.z;
          if (slideBlend >= 1) {
            bookGroupRef.current.visible = false;
          }
        } else {
          bookGroupRef.current.scale.setScalar(1);
          if (cartRemoveStartPoseRef.current) {
            bookGroupRef.current.position.copy(cartRemoveStartPoseRef.current.position);
          }
        }
      }
      if (isDetailBook) {
        detailReturnYRef.current = null;
      }
      wasDetailForReturnRef.current = isDetailBook;
      let lookInsideBlocksLift = (lookInsideOpenProgressRef?.current ?? 0) > 0.1;
      let isHoveredSpineBook = stackMode === "spine" && browseHoverIndex === index;
      if (((isActive || isDetailOpen && detailBookIndex === index) && stackMode !== "cart" && stackMode !== "spine" || isHoveredSpineBook) && !lookInsideBlocksLift) {
        dragLiftWasActiveRef.current = dragLiftActive;
        if (dragLiftActive) {
          dragLiftRef.current = Math.min(1, dragLiftRef.current + 1 / 0.3 * stepDelta);
        } else {
          dragLiftRef.current = Math.max(0, dragLiftRef.current - stepDelta * 2);
        }
        let liftProgress = dragLiftRef.current;
        let liftOvershoot = Math.sin(liftProgress * Math.PI) * (1 - liftProgress) * 0.12;
        bookGroupRef.current.position.z += (liftProgress * liftProgress * (3 - liftProgress * 2) + liftOvershoot) * 1;
      } else {
        dragLiftWasActiveRef.current = false;
        if (dragLiftRef.current > 0) {
          dragLiftRef.current = Math.max(0, dragLiftRef.current - stepDelta * 2);
          let liftFadeProgress = dragLiftRef.current;
          let liftFadeOvershoot = Math.sin(liftFadeProgress * Math.PI) * (1 - liftFadeProgress) * 0.12;
          if (!cartRemoving) {
            bookGroupRef.current.position.z += (liftFadeProgress * liftFadeProgress * (3 - liftFadeProgress * 2) + liftFadeOvershoot) * 1;
          }
        }
      }
      if ((!isDetailOpen || detailBookIndex !== index) && stackMode !== "cart" && !inSpineRow && scrollSlotOffset > 0.6) {
        let rowBoostProgress = Math.min(1, (scrollSlotOffset - 0.6) / 0.4);
        let rowBoostY = rowBoostProgress * rowBoostProgress * rowBoostProgress * hub.SHELF_ROW_PITCH_WORLD * 2.25;
        bookGroupRef.current.position.y += rowBoostY;
        if ((0, hub.poseTermsWanted)()) {
          poseDebugTermsRef.current.boost = rowBoostY;
        }
      }
      if (isDetailBook) {
        detailLastYRef.current = bookGroupRef.current.position.y;
      }
      let rowDistance = Math.abs(scrollSlotOffset);
      let scrollRotationTarget = easeInOutQuad((0, hub.scrollRotationProgress)(rowDistance, hub.homeStackIsMobileLiveRef.current, scrollSlotOffset > 0));
      if (isDetailView && (isDetailTarget || precedesDetail)) {
        scrollRotationTarget = Math.max(scrollRotationTarget, easeInOutQuad(Math.max(0, Math.min(1, detailExitRotRef.current))));
      }
      if (isLeadBook && (inSpineRow || rowRotateProgress > 0) && !isDetailView && !isDetailOpen) {
        scrollRotationTarget = 0;
      }
      if (isFirstSpineBook && inSpineRow && !isDetailOpen) {
        scrollRotationTarget = 0;
      }
      let rotationFollowRate = Math.min(1, hub.SCROLL_ROTATION_MOMENTUM * scrollSpeedBoost(frameState.clock.elapsedTime));
      if (!isDetailOpen || !hub.bookOpenTransitionLiveRef.current.active || !hub.bookOpenTransitionLiveRef.current.returning || hub.bookOpenTransitionLiveRef.current.index !== index) {
        scrollRotateProgressRef.current = lerpScalar(scrollRotateProgressRef.current, scrollRotationTarget, rotationFollowRate);
      }
      shelfOffsetRef.current.bsp = scrollSlotOffset;
      shelfOffsetRef.current.rowPitch = shelfRowPitch;
      let detailEntryRemainingY = detailIdle ? detailEntranceRef.current.remainingY(frameState.clock.elapsedTime * 1000) : 0;
      let rowOffsetWithEntry = scrollSlotOffset + detailEntryRemainingY / shelfRowPitch;
      if (detailEntryRemainingY !== 0) {
        scrollRotateProgressRef.current = Math.max(scrollRotateProgressRef.current, easeInOutQuad((0, hub.scrollRotationProgress)(Math.abs(rowOffsetWithEntry), hub.homeStackIsMobileLiveRef.current, rowOffsetWithEntry > 0)));
      }
      if (hub.bookOpenTransitionLiveRef.current.active && hub.bookOpenTransitionLiveRef.current.index === index && !isDetailOpen) {
        scrollRotateProgressRef.current = 0;
      }
      {
        let prevRotationProgress = prevScrollRotateRef.current;
        let rotationProgress = scrollRotateProgressRef.current;
        prevScrollRotateRef.current = rotationProgress;
        let smallRotationStep = Math.abs(rotationProgress - prevRotationProgress) < 0.2;
        if (prevRotationProgress < 0.5 != rotationProgress < 0.5 && smallRotationStep && stackMode !== "cart" && stackMode !== "spine") {
          (0, soundBridge.t)(0);
        }
      }
      let lookInsideStarted = (lookInsideOpenProgressRef?.current ?? 0) > 0.001;
      if (lookInsideStarted && coverBoneLagRadRef) {
        coverBoneLagRadRef.current.front = 0;
        coverBoneLagRadRef.current.back = 0;
      }
      let coverLag = isActive && stackMode !== "cart" && stackMode !== "spine" && !lookInsideStarted ? coverBoneLagRadRef?.current ?? {
        front: 0,
        back: 0
      } : {
        front: 0,
        back: 0
      };
      leanSideRef.current = lerpScalar(leanSideRef.current, +(scrollSlotOffset > 0), rotationFollowRate);
      if (detailEntryRemainingY !== 0) {
        leanSideRef.current = +(rowOffsetWithEntry > 0);
      }
      leanQuatRef.current.slerpQuaternions(SPINE_QUAT_BEHIND, SPINE_QUAT_AHEAD, leanSideRef.current);
      scrollPoseQuatRef.current.slerpQuaternions(SHELF_REST_QUAT, leanQuatRef.current, scrollRotateProgressRef.current);
      let coverLagActive = coverLag.front > 0.000001 || coverLag.back > 0.000001;
      if (!coverFlapsPrimedRef.current && (coverLagActive || isDetailBook)) {
        coverFlapsPrimedRef.current = true;
        if (coverPageImages.front) {
          (0, pageTextureCache.l)(coverPageImages.front, () => {});
        }
        if (coverPageImages.back) {
          (0, pageTextureCache.l)(coverPageImages.back, () => {});
        }
        setCoverFlapsPrimed(true);
      }
      if (coverFlapsPrimedRef.current && coverImagesReadyAtRef.current === null && (0, pageTextureCache.F)(coverPageImages.front) && (0, pageTextureCache.F)(coverPageImages.back)) {
        coverImagesReadyAtRef.current = performance.now();
      }
      coverImagesFadeRef.current = coverImagesReadyAtRef.current === null ? 0 : smootherstep(Math.min(1, (performance.now() - coverImagesReadyAtRef.current) / 1000));
      frontOpenRadOutRef.current = coverLag.front * coverImagesFadeRef.current;
      backOpenRadOutRef.current = coverLag.back * coverImagesFadeRef.current;
      if (shelfPointerWasDownRef.current && !shelfPointerDown) {
        coverHoverSuppressedRef.current = true;
      }
      shelfPointerWasDownRef.current = shelfPointerDown;
      let anyHover = detailHovered || coverflowPeekHovered;
      if (!anyHover) {
        coverHoverSuppressedRef.current = false;
      }
      let coverHoverWanted = (isDetailOpen && detailBookIndex === index || coverflowPeekHovered && inSpineRow && !isDetailView && spineSelection.settled && spineSelection.to === index) && anyHover && stackMode !== "cart" && !shelfPointerDown && !productionViewerActive && !coverHoverSuppressedRef.current;
      let lookInsideCoverRad = (lookInsideOpenProgressRef?.current ?? 0) * hub.LOOK_INSIDE_FRONT_COVER_OPEN_RAD;
      let coverHoverTargetRad = coverHoverWanted ? Math.max(0, FRONT_COVER_PEEK_RAD - lookInsideCoverRad) : 0;
      frontHoverRadOutRef.current += (coverHoverTargetRad - frontHoverRadOutRef.current) * 0.075;
      if (frontHoverRadOutRef.current < 0.0001 && coverHoverTargetRad === 0) {
        frontHoverRadOutRef.current = 0;
      }
      if (!inSpineRow && cartRotQuatRef.current !== null) {
        cartRotQuatRef.current = null;
        rowAssembleBaselineRef.current = null;
        coverflowYawSpringRef.current.value = 0;
        coverflowYawSpringRef.current.vel.v = 0;
      }
      if (isDetailView && (isDetailTarget || precedesDetail)) {
        poseQuatRef.current.copy(scrollPoseQuatRef.current);
      } else if (isLeadBook && inSpineRow && !isDetailView) {
        if (stackMode !== "cart") {
          userRotationEuler.set(bookEulerRef.current.x, bookEulerRef.current.y, bookEulerRef.current.z);
          userRotatedRestQuat.copy(scrollPoseQuatRef.current).multiply(userRotationQuat.setFromEuler(userRotationEuler));
        } else {
          if (cartRotQuatRef.current === null) {
            let userPoseQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(bookEulerRef.current.x, bookEulerRef.current.y, bookEulerRef.current.z));
            cartRotQuatRef.current = Math.abs(userPoseQuat.w) > 0.98 ? QUARTER_TURN_YAW_QUAT.clone() : userPoseQuat;
          }
          userRotatedRestQuat.copy(scrollPoseQuatRef.current).multiply(cartRotQuatRef.current);
        }
        let turnEase = easeInOutQuad(seatProgressBoosted);
        let turnFloor = (0, sceneMath.j)(0, 0.4, seatProgressEased);
        let turnBlend = spineUnwindRef.current ? Math.min(1, rawRotateProgress / LAST_FEATURED_RAMP_FRACTION) : Math.max(lerpScalar(turnEase, 1, joinProgress), turnFloor);
        poseQuatRef.current.slerpQuaternions(userRotatedRestQuat, spineYawQuat, turnBlend);
        featuredBlendRef.current.w = turnBlend;
        featuredBlendRef.current.quat.copy(spineYawQuat);
      } else if (isFirstSpineBook && inSpineRow && !isDetailView) {
        shelfYawedQuat.copy(SHELF_REST_QUAT).multiply(QUARTER_TURN_YAW_QUAT);
        poseQuatRef.current.slerpQuaternions(spineYawQuat, shelfYawedQuat, easeInOutQuad(arriveProgress));
      } else if (spineBlendRef.current > 0.01) {
        poseQuatRef.current.slerpQuaternions(scrollPoseQuatRef.current, spineYawQuat, spineBlendRef.current);
      } else {
        poseQuatRef.current.copy(scrollPoseQuatRef.current);
        let carryDecay = featuredCarryRef.current;
        if (isLeadBook && carryDecay.k > 0) {
          carryDecay.k *= Math.exp(stepDelta * -12);
          if (carryDecay.k < 0.01) {
            carryDecay.k = 0;
          }
          let carryAmount = carryDecay.w * carryDecay.k;
          if (carryAmount > 0.0001) {
            restRotationQuat.setFromEuler(restRotationEuler.set(bookEulerRef.current.x, bookEulerRef.current.y, bookEulerRef.current.z));
            restBlendQuat.copy(poseQuatRef.current).multiply(restRotationQuat).slerp(carryDecay.quat, carryAmount);
            poseQuatRef.current.copy(restBlendQuat.multiply(restRotationQuat.invert()));
          }
        }
      }
      if (cartRemoving && cartRemoveStartPoseRef.current) {
        poseQuatRef.current.copy(cartRemoveStartPoseRef.current.quaternion);
      } else if (stackMode === "cart" && cartLineCount > 0 && cartInShelf) {
        poseQuatRef.current.slerp(CART_LINE_QUAT, cartBlend);
      }
      let flySpinRad = 0;
      if (cartSpinStartRef.current !== null && cartSpinKindRef.current) {
        let flyKind = cartSpinKindRef.current;
        let flyDurationMs = flyKind === "add" ? stackConstants.Z : stackConstants.a;
        let flyElapsedMs = performance.now() - cartSpinStartRef.current;
        if (flyElapsedMs >= flyDurationMs) {
          cartSpinStartRef.current = null;
          cartSpinKindRef.current = null;
        } else if (!((lookInsideOpenProgressRef?.current ?? 0) > 0.1)) {
          flySpinRad = (flyKind === "add" ? 1 : -1) * smootherstep(flyElapsedMs / flyDurationMs) * Math.PI * 2;
        }
      }
      let lookInsideRaw = lookInsideOpenProgressRef?.current;
      let lookInsideLive = lookInsideRaw !== undefined ? Math.min(1, Math.max(0, lookInsideRaw)) : 0;
      let frozenLookInside = hub.frozenLookInsideLiveRef.current;
      let isLookInsideFrozen = frozenLookInside.index === index && frozenLookInside.value > 0.001;
      let lookInsideValue = isLookInsideFrozen ? frozenLookInside.value : lookInsideLive;
      if (!isLookInsideFrozen && lookInsideValue > 0.000001) {
        lookInsideReadingHoldRef.current = hub.lookInsideReadingProgressLiveRef.current ?? lookInsideReadProgressRef?.current ?? 0.5;
      }
      let readingProgress = isLookInsideFrozen ? lookInsideReadingHoldRef.current : hub.lookInsideReadingProgressLiveRef.current ?? lookInsideReadProgressRef?.current ?? 0.5;
      lookInsideOpenOutRef.current = lookInsideValue;
      let pageProgress = lookInsidePageProgressRef ? Math.min(1, Math.max(0, lookInsidePageProgressRef.current ?? 0)) : 1;
      let isHomeLookInsidePortal = !isDetailOpen && (stackMode !== "cart" || cartRemovePhaseRef.current === "slide") && !!lookInsidePortalMounted && lookInsideValue > 0.000001;
      let lookInsideEngaged = isDetailOpen && stackMode !== "cart" && (isLookInsideFrozen || detailBookIndex === index || lookInsideValue > 0.000001 && lookInsideBaseQuatRef.current !== null) || isHomeLookInsidePortal;
      let lookInsideTurning = lookInsideEngaged && lookInsideValue > 0.000001;
      preLookInsideQuatRef.current.copy(poseQuatRef.current);
      if (lookInsideTurning) {
        let lookInsideClosing = lookInsideValue < lookInsidePrevProgressRef.current;
        if (lookInsideBaseQuatRef.current === null || lookInsideValue < 0.02 || lookInsideValue > 0.9999 || isHomeLookInsidePortal || lookInsideClosing) {
          if (lookInsideBaseQuatRef.current === null) {
            lookInsideBaseQuatRef.current = preLookInsideQuatRef.current.clone();
          } else {
            lookInsideBaseQuatRef.current.copy(preLookInsideQuatRef.current);
          }
        }
        lookInsideQuatRef.current.copy(lookInsideBaseQuatRef.current).slerp(lookInsideTargetQuat, lookInsideValue);
        bookGroupRef.current.quaternion.copy(lookInsideQuatRef.current);
      } else if (lookInsideEngaged && lookInsideBaseQuatRef.current != null && lookInsideValue <= 0.000001) {
        bookGroupRef.current.quaternion.copy(lookInsideBaseQuatRef.current);
      } else {
        bookGroupRef.current.quaternion.copy(preLookInsideQuatRef.current);
        if (lookInsideBaseQuatRef.current !== null && lookInsideValue <= 0.000001) {
          lookInsideBaseQuatRef.current = null;
          lookInsideStartRotRef.current = null;
        }
      }
      let openTransition = hub.bookOpenTransitionLiveRef.current;
      if (!openTransition.active || openTransition.index !== index) {
        returnYOffsetRef.current = null;
        returnRotDeltaQuatRef.current = null;
        returnYGuardRef.current.dir = 0;
        returnYGuardRef.current.lastY = null;
        if (!isDetailView) {
          landingExitsRef.current = null;
        }
      }
      if (openTransition.active && !isDetailOpen && stackMode !== "cart") {
        let openTransitionProgress = Math.max(0, Math.min(1, openTransition.progress));
        if (index === openTransition.index) {
          let landingY = cartLayoutMath.V + openTransition.landingFrac * hub.SHELF_ROW_PITCH_WORLD + heroAlignYRef.current + (hub.homeStackIsMobileLiveRef.current ? spineRotationRemaining(openTransition.landingFrac) : 0);
          let landingExits = !openTransition.returning && hub.homeStackIsMobileLiveRef.current ? openTransition.landingExits : undefined;
          let landingExitOffsetY = 0;
          if (landingExits) {
            let landingViewport = frameState.viewport.getCurrentViewport(frameState.camera, viewportProbe.set(0, 0, bookPlaneZ));
            landingExitOffsetY = landingExits.slide * (landingViewport.height / 2 - landingY + hub.DETAIL_BOOK_EXIT_UP_CLEAR_WORLD);
            landingExitsRef.current = {
              slide: landingExits.slide,
              rot: landingExits.rot
            };
          }
          let landingTargetY = landingY + landingExitOffsetY;
          let activeBlendX = Math.max(0, Math.min(1, openTransition.activeProgress));
          let activeBlendY = Math.max(0, Math.min(1, openTransition.activeProgressY ?? openTransition.activeProgress));
          bookGroupRef.current.position.x = lerpScalar(bookGroupRef.current.position.x, 0, activeBlendX);
          let fromY = bookGroupRef.current.position.y;
          if (openTransition.returning) {
            fromY = bookY;
          }
          if (openTransition.returning) {
            if (returnYOffsetRef.current == null) {
              returnRotDeltaQuatRef.current = (returnRotDeltaQuatRef.current ?? new THREE.Quaternion()).copy(frameStartQuatRef.current).multiply(restQuatInverse.copy(SHELF_REST_QUAT).invert());
              returnYOffsetRef.current = startY - landingTargetY;
            }
          } else {
            returnYOffsetRef.current = null;
            returnRotDeltaQuatRef.current = null;
          }
          let blendedY = lerpScalar(fromY, landingTargetY + (returnYOffsetRef.current ?? 0), activeBlendY);
          if (openTransition.returning) {
            let returnTargetY = landingTargetY + (returnYOffsetRef.current ?? 0);
            blendedY = Math.min(Math.max(blendedY, Math.min(returnTargetY, fromY)), Math.max(returnTargetY, fromY));
            let exitYGuard = returnYGuardRef.current;
            if (exitYGuard.dir === 0 && Math.abs(blendedY - returnTargetY) > 0.5) {
              exitYGuard.dir = Math.sign(blendedY - returnTargetY);
            }
            if (exitYGuard.dir !== 0 && exitYGuard.lastY != null && activeBlendY > 0 && (blendedY - exitYGuard.lastY) * exitYGuard.dir < 0) {
              blendedY = exitYGuard.lastY;
            }
            exitYGuard.lastY = blendedY;
          }
          bookGroupRef.current.position.y = blendedY;
          bookGroupRef.current.position.z = lerpScalar(bookGroupRef.current.position.z, hub.BROWSE_PLANE_Z, activeBlendX);
          bookGroupRef.current.quaternion.slerpQuaternions(spineYawQuat, SHELF_REST_QUAT, activeBlendX);
          if (returnRotDeltaQuatRef.current) {
            bookGroupRef.current.quaternion.premultiply(returnBlendQuat.slerpQuaternions(returnBlendFromQuat, returnRotDeltaQuatRef.current, activeBlendX));
          }
          bookGroupRef.current.visible = true;
        } else {
          let progressSquared = openTransitionProgress * openTransitionProgress;
          let neighbourSpread = slotStaggerRamp(progressSquared, shelfIndex - openTransition.index);
          let openedSlotX = spineRowOffsets[openTransition.index] ?? 0;
          let ownSlotX = spineRowOffsets[shelfIndex] ?? 0;
          let neighbourDropY = worldPerPx * 3744 * slotDistanceWeight(shelfIndex - openTransition.index);
          bookGroupRef.current.position.x += (ownSlotX - openedSlotX) * 0.1 * neighbourSpread;
          bookGroupRef.current.position.y = lerpScalar(bookY, rowStartY, progressSquared) - neighbourDropY * neighbourSpread;
          bookGroupRef.current.visible = bookGroupRef.current.position.y + 10.06 > -offscreenHalfHeight;
        }
      }
      let idleRotationEase = isActive ? 1 : scrollSpeedBoost(frameState.clock.elapsedTime) * 0.12;
      if (lookInsideEngaged) {
        let lookInsideOpening = lookInsideValue >= (lookInsidePrevProgressRef.current ?? 0);
        let eulerAtEntry = lookInsideStartRotRef.current;
        if (lookInsideValue > 0.000001 && lookInsideStartRotRef.current === null) {
          lookInsideStartRotRef.current = {
            x: bookEulerRef.current.x,
            y: bookEulerRef.current.y,
            z: bookEulerRef.current.z
          };
        } else if (lookInsideStartRotRef.current !== null && lookInsideValue > 0.000001 && lookInsideValue < 0.02 && lookInsideOpening) {
          lookInsideStartRotRef.current.x = bookEulerRef.current.x;
          lookInsideStartRotRef.current.y = bookEulerRef.current.y;
          lookInsideStartRotRef.current.z = bookEulerRef.current.z;
        }
        if (lookInsideStartRotRef.current !== null) {
          let baseEuler = lookInsideStartRotRef.current;
          let eulerOffset = hub.LOOK_INSIDE_BOOK_STACK_EULER_OFFSET_RAD;
          let blendEulerAxis = (baseAngle, offsetAngle) => baseAngle + signedAngleDelta(baseAngle, 0) * lookInsideValue + offsetAngle * lookInsideValue;
          bookEulerRef.current.x = blendEulerAxis(baseEuler.x, eulerOffset.x);
          bookEulerRef.current.y = blendEulerAxis(baseEuler.y, eulerOffset.y);
          bookEulerRef.current.z = blendEulerAxis(baseEuler.z, eulerOffset.z);
          let pagePush = Math.min(1, Math.max(0, readingProgress + (isLookInsideFrozen ? 0 : hub.lookInsidePagePushLiveRef.current))) * pageProgress;
          let frontCoverOpenMax = hub.LOOK_INSIDE_FRONT_COVER_OPEN_RAD;
          let frontCoverOpenAngle = lookInsideValue * frontCoverOpenMax * (2 - pagePush * 2);
          frontOpenRadOutRef.current = Math.max(coverLag.front * coverImagesFadeRef.current, frontCoverOpenAngle);
          backOpenRadOutRef.current = Math.max(coverLag.back * coverImagesFadeRef.current, pagePush * 2 * frontCoverOpenMax);
          spineTiltOutRef.current = 0;
          if (lookInsideValue <= 0.000001) {
            lookInsideStartRotRef.current = null;
            lookInsideBaseQuatRef.current = null;
            skipRotationEaseOnceRef.current = true;
          }
        }
        if (onLookInsideRotationSettled) {
          let previousLookInside = lookInsidePrevProgressRef.current;
          lookInsidePrevProgressRef.current = lookInsideValue;
          let crossedOpen = previousLookInside < 0.98 && lookInsideValue >= 0.98;
          let crossedClosed = previousLookInside > 0.02 && lookInsideValue <= 0.02;
          if (crossedOpen || crossedClosed) {
            onLookInsideRotationSettled(eulerAtEntry ? {
              x: eulerAtEntry.x,
              y: eulerAtEntry.y
            } : {
              x: bookEulerRef.current.x,
              y: bookEulerRef.current.y
            });
          }
        }
      } else {
        lookInsideStartRotRef.current = null;
        lookInsideBaseQuatRef.current = null;
        lookInsidePrevProgressRef.current = lookInsideValue;
      }
      if (!lookInsideTurning || lookInsideTurning && lookInsideValue <= 0.08) {
        if (skipRotationEaseOnceRef.current) {
          skipRotationEaseOnceRef.current = false;
        } else {
          let inCartPose = stackMode === "cart" && (cartLineCount > 0 && cartInShelf || cartRemoving);
          let followsShelfPose = inCartPose || inSpineRow;
          if (wasDetailOpenForSettleRef.current && !isDetailOpen) {
            detailSettleRef.current = !wasHomeLookInsideRef.current * 0.45;
          }
          wasDetailOpenForSettleRef.current = isDetailOpen && detailBookIndex === index;
          wasHomeLookInsideRef.current = isDetailOpen && detailBookIndex === index && homeLookInside;
          if (detailSettleRef.current > 0) {
            detailSettleRef.current = Math.max(0, detailSettleRef.current - stepDelta);
            (0, bookStack.J)();
          }
          let targetRotX = userRotation.x;
          let targetRotY = userRotation.y;
          let targetRotZ = 0;
          if (followsShelfPose) {
            let shelfPoseBlend = 1 - (inCartPose ? cartBlend : spineBlend);
            targetRotX = FRONT_FACING_ROTATION.x + signedAngleDelta(FRONT_FACING_ROTATION.x, userRotation.x) * shelfPoseBlend;
            targetRotY = FRONT_FACING_ROTATION.y + signedAngleDelta(FRONT_FACING_ROTATION.y, userRotation.y) * shelfPoseBlend;
            targetRotZ = FRONT_FACING_ROTATION.z + signedAngleDelta(FRONT_FACING_ROTATION.z, 0) * shelfPoseBlend;
          }
          let rotationEase = detailSettleRef.current > 0 ? 1 - Math.exp(stepDelta * -7) : followsShelfPose ? 1 : idleRotationEase;
          if (hub.poseDebugLiveRef.current.enabled) {
            let poseTermsLive = poseDebugTermsRef.current;
            poseTermsLive.sy = bookEulerRef.current.y;
            poseTermsLive.sx = bookEulerRef.current.x;
            poseTermsLive.uy = userRotation.y;
            poseTermsLive.ty = targetRotY;
            poseTermsLive.rl = rotationEase;
            poseTermsLive.settle = detailSettleRef.current;
            poseTermsLive.inCart = inCartPose;
            poseTermsLive.spinY = spinTargetRef?.current?.y ?? 0 / 0;
            poseTermsLive.uwTy = unwoundTargetRef.current.ty;
            poseTermsLive.has = unwoundTargetRef.current.has;
            poseTermsLive.velY = rotationVelocityRef.current.y;
          }
          let featuredRowSpin = isLeadBook && inSpineRow && !inCartPose && !isDetailView;
          if (isActive && (!followsShelfPose || featuredRowSpin)) {
            let spinVelocity = rotationVelocityRef.current;
            let spinTarget = unwoundTargetRef.current;
            let externalSpin = followsShelfPose ? undefined : spinTargetRef?.current;
            let goalX = externalSpin ? externalSpin.x : targetRotX;
            let goalY = externalSpin ? externalSpin.y : targetRotY;
            let prevTargetX = spinTarget.tx;
            let prevTargetY = spinTarget.ty;
            let hadTarget = spinTarget.has;
            if (spinTarget.has) {
              if (externalSpin && externalSpin.seq === spinTarget.seq) {
                spinTarget.tx += goalX - spinTarget.px;
                spinTarget.ty += goalY - spinTarget.py;
              } else {
                spinTarget.tx += signedAngleDelta(spinTarget.px, goalX);
                spinTarget.ty += signedAngleDelta(spinTarget.py, goalY);
              }
            } else {
              spinTarget.tx = bookEulerRef.current.x;
              spinTarget.ty = bookEulerRef.current.y;
              spinTarget.has = true;
            }
            spinTarget.px = goalX;
            spinTarget.py = goalY;
            spinTarget.seq = externalSpin ? externalSpin.seq : -1;
            let clampSpinSpeed = speed => Math.max(-16, Math.min(16, speed));
            let springStiffness = 480;
            let springDamping = 42;
            if (shelfPointerDown) {
              let dragSpeed = hadTarget && stepDelta > 0 ? Math.hypot(spinTarget.tx - prevTargetX, spinTarget.ty - prevTargetY) / stepDelta : 0;
              dragSpeedRef.current += (dragSpeed - dragSpeedRef.current) * (1 - Math.exp(stepDelta * -10));
              let dragSpeedNorm = Math.min(1, dragSpeedRef.current / 8);
              springDamping = Math.sqrt(springStiffness = 900 + dragSpeedNorm * 2700 * dragSpeedNorm * (3 - dragSpeedNorm * 2)) * 2.2;
            } else {
              dragSpeedRef.current = 0;
            }
            let subStepCount = Math.ceil(stepDelta / (shelfPointerDown ? ROTATION_STEP_DRAG_S : ROTATION_STEP_IDLE_S));
            let subStepDt = stepDelta / subStepCount;
            for (let r = 0; r < subStepCount; r++) {
              let errorX = spinTarget.tx - bookEulerRef.current.x;
              let errorY = spinTarget.ty - bookEulerRef.current.y;
              spinVelocity.x = clampSpinSpeed(spinVelocity.x + (springStiffness * errorX - springDamping * spinVelocity.x) * subStepDt);
              spinVelocity.y = clampSpinSpeed(spinVelocity.y + (springStiffness * errorY - springDamping * spinVelocity.y) * subStepDt);
              bookEulerRef.current.x += spinVelocity.x * subStepDt;
              bookEulerRef.current.y += spinVelocity.y * subStepDt;
            }
            if (visibleRotVelRef) {
              visibleRotVelRef.current.x = spinVelocity.x;
              visibleRotVelRef.current.y = spinVelocity.y;
            }
            if (Math.abs(spinVelocity.x) > 0.02 || Math.abs(spinVelocity.y) > 0.02) {
              (0, bookStack.J)();
            }
          } else {
            rotationVelocityRef.current.x = 0;
            rotationVelocityRef.current.y = 0;
            if (isActive && visibleRotVelRef) {
              visibleRotVelRef.current.x = 0;
              visibleRotVelRef.current.y = 0;
            }
            unwoundTargetRef.current.has = false;
            bookEulerRef.current.x += signedAngleDelta(bookEulerRef.current.x, targetRotX) * rotationEase;
            bookEulerRef.current.y += signedAngleDelta(bookEulerRef.current.y, targetRotY) * rotationEase;
          }
          if (!lookInsideEngaged) {
            bookEulerRef.current.z = lerpScalar(bookEulerRef.current.z, targetRotZ, rotationEase);
          }
        }
      }
      if (index === balloonBookIndex) {
        let currentYaw = bookEulerRef.current.y;
        let yawStep = prevBookYawRef.current === null ? 0 : currentYaw - prevBookYawRef.current;
        prevBookYawRef.current = currentYaw;
        if (shelfPointerDown) {
          dragTurnActiveRef.current = true;
        } else if (Math.abs(yawStep) < 0.02) {
          dragTurnActiveRef.current = false;
        }
        if (shelfPointerDown || dragTurnActiveRef.current) {
          dragTurnAccumRef.current += Math.abs(yawStep);
          let tickStepRad = balloonTrigger.P * TAU;
          while (dragTurnAccumRef.current >= tickStepRad) {
            dragTurnAccumRef.current -= tickStepRad;
            (0, balloonTrigger.W)();
          }
        }
      }
      let stackGroup = stackBlockRef.current;
      if (stackGroup) {
        let tiltFade = 1 - pointerTiltDampRef.current;
        let tiltBase = stackMode === "cart" ? 0 : inSpineRow && !isDetailView ? isLeadBook ? 1 - joinProgress * 0.75 : 0.25 : 1;
        let openTransitionForTilt = hub.bookOpenTransitionLiveRef.current;
        let tiltWeight = tiltBase * tiltFade * (openTransitionForTilt.active && openTransitionForTilt.index === index && !isDetailOpen ? 1 - Math.max(0, Math.min(1, openTransitionForTilt.progress)) : 1) * (isActive || isDetailOpen && detailBookIndex === index ? 1 - lookInsideOpen : 1);
        let tiltPointer = hub.homeStackPointerLiveRef.current;
        let tiltYawTarget = tiltPointer.x * 0.16 * tiltWeight;
        let tiltPitchTarget = -(tiltPointer.y * 0.1) * tiltWeight;
        let tiltEase = 1 - Math.exp(stepDelta * -4);
        pointerTiltRef.current.y += (tiltYawTarget - pointerTiltRef.current.y) * tiltEase;
        pointerTiltRef.current.x += (tiltPitchTarget - pointerTiltRef.current.x) * tiltEase;
        if (inSpineRow) {
          let openTransitionRotation = hub.bookOpenTransitionLiveRef.current;
          let isOpeningThisBook = openTransitionRotation.active && openTransitionRotation.index === index;
          let openProgressActive = Math.max(0, Math.min(1, openTransitionRotation.activeProgress));
          if (isDetailBook && homeLookInside) {
            homeLookInsideLatchedRef.current = true;
          } else if (lookInsideValue <= 0.000001) {
            homeLookInsideLatchedRef.current = false;
          }
          let rotationShare = isOpeningThisBook ? openProgressActive : isDetailBook && homeLookInsideLatchedRef.current ? lookInsideValue : isDetailOpen && detailBookIndex === index || detailSettleRef.current > 0 ? 1 : 0;
          let rotationWeight = cartRemoving ? 1 : stackMode === "cart" && cartInShelf ? lerpScalar(rotationShare, 1, cartBlend) : rotationShare;
          stackGroup.rotation.set(wrapAngleToPi(bookEulerRef.current.x) * rotationWeight, wrapAngleToPi(bookEulerRef.current.y) * rotationWeight, wrapAngleToPi(bookEulerRef.current.z) * rotationWeight);
          restEuler.set(FRONT_FACING_ROTATION.x * rotationWeight, FRONT_FACING_ROTATION.y * rotationWeight, 0);
        } else {
          stackGroup.rotation.set(bookEulerRef.current.x * tiltFade, bookEulerRef.current.y * tiltFade + bookYawOffsetRef.current, bookEulerRef.current.z * tiltFade);
          restEuler.set(FRONT_FACING_ROTATION.x * tiltFade, FRONT_FACING_ROTATION.y * tiltFade, 0);
        }
        blockBaseRotRef.current.node = stackGroup;
        blockBaseRotRef.current.quaternion.setFromEuler(restEuler);
        let pointerTilt = pointerTiltRef.current;
        if (Math.abs(pointerTilt.x) > 0.000001 || Math.abs(pointerTilt.y) > 0.000001) {
          let tiltBookGroup = bookGroupRef.current;
          if (tiltBookGroup.parent) {
            tiltBookGroup.parent.getWorldQuaternion(bookWorldQuat);
          } else {
            bookWorldQuat.identity();
          }
          bookWorldQuat.multiply(tiltBookGroup.quaternion);
          bookWorldQuatInverse.copy(bookWorldQuat).invert();
          dragQuat.setFromAxisAngle(Y_AXIS, pointerTilt.y).multiply(dragPitchQuat.setFromAxisAngle(X_AXIS, pointerTilt.x));
          dragQuat.premultiply(bookWorldQuatInverse).multiply(bookWorldQuat);
          stackGroup.quaternion.premultiply(dragQuat);
        }
        if (lookInsideEngaged && lookInsideValue > 0.000001) {
          let readPagePosition = Math.min(1, Math.max(0, readingProgress + (isLookInsideFrozen ? 0 : hub.lookInsidePagePushLiveRef.current)));
          let counterYawRad = hub.LOOK_INSIDE_FACING_COUNTER_YAW_GAIN * (readPagePosition * pageProgress * 2 - 1) * lookInsideValue;
          readingYawRadRef.current = (lookInsideExtraYawRadRef?.current ?? 0) + counterYawRad;
          {
            let backPitchDeg = hub.homeStackIsMobileLiveRef.current ? hub.LOOK_INSIDE_BACK_PITCH_MOBILE_DEG : -(hub.LOOK_INSIDE_BACK_PITCH_RAD * 180) / Math.PI;
            let pointerPitchInput = hub.homeStackIsMobileLiveRef.current ? 0 : hub.homeStackPointerLiveRef.current.y;
            let pitchTargetRad = -((pointerPitchInput >= 0 ? backPitchDeg - pointerPitchInput * hub.LOOK_INSIDE_PITCH_UP_DELTA_DEG : backPitchDeg - pointerPitchInput * hub.LOOK_INSIDE_PITCH_DOWN_DELTA_DEG) * Math.PI) / 180;
            readingPitchEasedRef.current += (pitchTargetRad - readingPitchEasedRef.current) * (1 - Math.exp(-hub.LOOK_INSIDE_PITCH_MOUSE_EASE * stepDelta));
          }
          readingPitchRadRef.current = (lookInsideExtraPitchRadRef?.current ?? 0) + readingPitchEasedRef.current * lookInsideValue;
        } else {
          readingYawRadRef.current = 0;
          readingPitchRadRef.current = 0;
        }
        let stackGapFactor = stackMode === "cart" ? 0 : cartLayoutMath.G;
        let copyStep = (0, cartLayoutMath.C)(config.material.material.thickness, stackGapFactor);
        if (lookInsideCollapseStack && !prevCollapseStackRef.current) {
          collapseKeepIndexRef.current = hoveredStackCopyRef.current >= 0 ? hoveredStackCopyRef.current : Math.floor((stackedMeshCount - 1) / 2);
        }
        if (!lookInsideCollapseStack) {
          collapseKeepIndexRef.current = -1;
        }
        prevCollapseStackRef.current = lookInsideCollapseStack;
        let centerIndex = Math.min(Math.floor(((cartRemoving ? renderedMeshCount : stackedMeshCount) - 1) / 2), Math.max(0, stackGroup.children.length - 1));
        let primaryIndex = lookInsideCollapseStack && collapseKeepIndexRef.current >= 0 && collapseKeepIndexRef.current < stackedMeshCount ? collapseKeepIndexRef.current : centerIndex;
        let isDetailBookCopy = isDetailOpen && detailBookIndex === index;
        let spreadTarget = lookInsideCollapseStack ? 0 : stackedMeshCount <= 1 || isDetailBookCopy || isActive || stackMode === "cart" && cartInShelf ? 1 : 0;
        let stackCollapsed = !lookInsideCollapseStack && stackedMeshCount > 1 && spreadTarget === 0;
        let isSpineRowBook = stackMode === "spine" && !isDetailView && !isLeadBook;
        let cartReturnShrinking = stackMode === "cart" && cartReturning && cartInShelf && inSpineRow && !isDetailView && (!isLeadBook || hub.spineSelectionLiveRef.current.settled || easedScroll - catalogue.J >= 0.76);
        let lastFeaturedFolding = isLeadBook && !isDetailView && stackMode !== "cart" && rawRotateProgress > 0;
        let foldProgress = lastFeaturedFolding ? Math.max(0, Math.min(1, (easedScroll - catalogue.J) / 0.76)) : 0;
        let foldEase = lastFeaturedFolding ? easeInOutQuad(foldProgress) : 0;
        let foldStageOne = lastFeaturedFolding ? (0, sceneMath.j)(0, 0.4, foldEase) : 0;
        let foldStageTwo = lastFeaturedFolding ? (0, sceneMath.j)(0.12, 1, foldEase) : 0;
        let foldDone = foldStageTwo >= 0.999;
        if (spreadTarget === 1 || stackCollapsed) {
          stackSpreadRef.current = 1;
        } else {
          let spreadEase = lookInsideCollapseStack ? 1 - Math.exp(-(stackConstants.j * 3) * stepDelta) : stackSpreadLerp;
          stackSpreadRef.current = lerpScalar(stackSpreadRef.current, 0, spreadEase);
        }
        let spread = stackSpreadRef.current;
        let stackGrew = stackedMeshCount > prevStackedMeshCountRef.current;
        prevStackedMeshCountRef.current = stackedMeshCount;
        let childCount = stackGroup.children.length;
        let stackJustExpanded = childCount > 1 && prevChildCountRef.current <= 1 && (stackGroup.children[0]?.userData.reveal ?? 1) >= 0.999;
        prevChildCountRef.current = childCount;
        if (stackCollapsed || stackGrew) {
          if (stackGrew) {
            (0, bookStack.J)();
          }
        } else {
          let centerEase = 1 - Math.exp(stepDelta * -14);
          stackCenterRef.current += (primaryIndex - stackCenterRef.current) * centerEase;
          if (Math.abs(primaryIndex - stackCenterRef.current) < 0.001) {
            stackCenterRef.current = primaryIndex;
          } else {
            (0, bookStack.J)();
          }
        }
        if (stackJustExpanded) {
          stackCenterRef.current = primaryIndex;
        }
        if (stackCollapse > 0 || lastFeaturedFolding || isSpineRowBook) {
          stackCenterRef.current = primaryIndex;
        }
        let animatedCenter = stackCenterRef.current;
        let spreadStep = copyStep * spread;
        let meshCount = stackGroup.children.length;
        let prevRotation = prevBookRotRef.current;
        let yawVelocity = 0;
        let pitchVelocity = 0;
        if (prevRotation.hasPrev && stepDelta > 0.00001) {
          yawVelocity = signedAngleDelta(prevRotation.x, bookEulerRef.current.x) / stepDelta;
          pitchVelocity = signedAngleDelta(prevRotation.y, bookEulerRef.current.y) / stepDelta;
        }
        prevRotation.x = bookEulerRef.current.x;
        prevRotation.y = bookEulerRef.current.y;
        prevRotation.hasPrev = true;
        let allRevealed = true;
        for (let e = 0; e < meshCount; e += 1) {
          let childReveal = stackGroup.children[e].userData.reveal;
          if (typeof childReveal == "number" && childReveal < 0.999) {
            allRevealed = false;
            break;
          }
        }
        let swayEnabled = stackedMeshCount > 1 && allRevealed;
        let swayYawInput = swayEnabled ? Math.max(-1, Math.min(1, yawVelocity / 36)) : 0;
        let swayPitchInput = swayEnabled ? Math.max(-1, Math.min(1, pitchVelocity / 36)) : 0;
        let isFocusBook = isActive || isDetailOpen && detailBookIndex === index;
        let isStackHovered = stackMode === "cart" ? !hub.solitaireCartModeLiveRef.current && cartHoverHighlightIndex === index : stackMode !== "spine" && stackedMeshCount > 1 && isFocusBook && (activeStackHovered || detailHovered);
        if (isStackHovered && stackedMeshCount > 1) {
          let stackPointer = hub.homeStackPointerLiveRef.current;
          let pointerDx = stackPointer.x - lastPointerRef.current.x;
          let pointerDy = stackPointer.y - lastPointerRef.current.y;
          if (pointerDx * pointerDx + pointerDy * pointerDy > 1e-8 || hoveredStackCopyRef.current < 0) {
            lastPointerRef.current.x = stackPointer.x;
            lastPointerRef.current.y = stackPointer.y;
            let activeCamera = frameState.camera;
            stackWorldInverse.copy(stackGroup.matrixWorld).invert();
            pointerRayOrigin.setFromMatrixPosition(activeCamera.matrixWorld).applyMatrix4(stackWorldInverse);
            pointerRayDir.set(stackPointer.x, stackPointer.y, 0.5).unproject(activeCamera).applyMatrix4(stackWorldInverse).sub(pointerRayOrigin).normalize();
            let rayHitX = pointerRayDir.z !== 0 ? pointerRayOrigin.x + pointerRayDir.x * (-pointerRayOrigin.z / pointerRayDir.z) : pointerRayOrigin.x;
            let nearestIndex = -1;
            let nearestDistance = Infinity;
            for (let e = 0; e < meshCount; e += 1) {
              let candidate = stackGroup.children[e];
              if (candidate.visible === false) {
                continue;
              }
              let candidateDistance = Math.abs(candidate.position.x - rayHitX);
              if (candidateDistance < nearestDistance) {
                nearestDistance = candidateDistance;
                nearestIndex = e;
              }
            }
            hoveredStackCopyRef.current = nearestIndex;
          }
        } else if (hoveredStackCopyRef.current >= 0) {
          let pointerRecheck = hub.homeStackPointerLiveRef.current;
          let pointerRecheckDx = pointerRecheck.x - lastPointerRef.current.x;
          let pointerRecheckDy = pointerRecheck.y - lastPointerRef.current.y;
          if (pointerRecheckDx * pointerRecheckDx + pointerRecheckDy * pointerRecheckDy > 1e-8) {
            hoveredStackCopyRef.current = -1;
          }
        }
        let spineProgressEase = easeInOutQuad(exitSlide);
        let revealSum = 0;
        let anyRevealing = false;
        let removingRevealMax = 0;
        for (let e = 0; e < meshCount; e += 1) {
          let copyNode = stackGroup.children[e];
          let offsetFromPrimary = e - primaryIndex;
          let distFromPrimary = Math.abs(offsetFromPrimary);
          let copyState = stackCopyPhysicsRef.current[e];
          if (!copyState) {
            copyState = {
              spacingX: copyNode.position.x,
              rx: 0,
              rxv: 0,
              ry: 0,
              ryv: 0,
              rz: 0,
              rzv: 0,
              px: 0,
              pxv: 0,
              py: 0,
              pyv: 0,
              hz: 0
            };
            stackCopyPhysicsRef.current[e] = copyState;
          }
          let isExtraCopy = cartRemoving || e >= stackedMeshCount;
          let isWanted = isExtraCopy || stackedMeshCount <= 1 || e === primaryIndex || !stackCollapsed && spreadStep > stackConstants.t;
          let isCollapsedAway = stackCollapsed && e !== primaryIndex && stackedMeshCount > 1;
          let isShown = !isExtraCopy && !isCollapsedAway && isWanted;
          let copyData = copyNode.userData;
          let wasShown = copyData.shown === true;
          let isCartAppear = stackMode === "cart" && isShown && !wasShown && typeof copyData.reveal == "number";
          let isAppearing = isShown && !wasShown && (stackedMeshCount > 1 || isCartAppear);
          let slotX = (e - animatedCenter) * copyStep * spread;
          let facingSign = Math.cos(bookEulerRef.current.y) >= 0 ? 1 : -1;
          let springRotYTarget = -swayPitchInput * COPY_FAN_YAW_RAD * distFromPrimary;
          let springRotXTarget = -swayYawInput * COPY_FAN_TILT_RAD * distFromPrimary * facingSign;
          let springRotZTarget = -swayPitchInput * COPY_FAN_TILT_RAD * distFromPrimary * Math.sign(offsetFromPrimary) * facingSign;
          let springPosXTarget = swayPitchInput * 0.4 * distFromPrimary;
          let springPosYTarget = swayYawInput * 0.4 * distFromPrimary * Math.sign(offsetFromPrimary) * facingSign;
          [copyState.rx, copyState.rxv] = copySpringStep(copyState.rx, copyState.rxv, springRotXTarget, stepDelta);
          [copyState.ry, copyState.ryv] = copySpringStep(copyState.ry, copyState.ryv, springRotYTarget, stepDelta);
          [copyState.rz, copyState.rzv] = copySpringStep(copyState.rz, copyState.rzv, springRotZTarget, stepDelta);
          [copyState.px, copyState.pxv] = copySpringStep(copyState.px, copyState.pxv, springPosXTarget, stepDelta);
          [copyState.py, copyState.pyv] = copySpringStep(copyState.py, copyState.pyv, springPosYTarget, stepDelta);
          let isNewlyAdded = typeof copyData.reveal != "number";
          let revealValue = typeof copyData.reveal == "number" ? copyData.reveal : 1;
          let farthestCopyDistance = Math.max(1, meshCount - 1 - primaryIndex, primaryIndex);
          if (isAppearing) {
            revealValue = isCartAppear ? 1 - Math.sqrt(Math.max(0, 1 - revealValue * revealValue)) : 0;
            copyData.revDelay = isCartAppear ? 0 : distFromPrimary * 0.05;
            copyData.adding = isNewlyAdded && extraCopiesVisibleRef.current;
          } else if (!isShown && wasShown) {
            copyData.revDelay = cartRemoving && meshCount === 1 ? 0 : Math.max(0, farthestCopyDistance - distFromPrimary) * 0.05;
            copyData.adding = false;
          }
          if (stackJustExpanded && stackedMeshCount > 1) {
            if (e === primaryIndex) {
              revealValue = 1;
              copyData.revDelay = 0;
            } else {
              revealValue = 0;
              copyData.revDelay = distFromPrimary * 0.05;
            }
            copyData.adding = false;
          }
          let revealDelay = typeof copyData.revDelay == "number" ? copyData.revDelay : 0;
          if (stackedMeshCount <= 1 && isShown && stackMode !== "cart") {
            revealValue = 1;
          } else if (revealDelay > 0) {
            copyData.revDelay = Math.max(0, revealDelay - stepDelta);
          } else {
            revealValue = isShown ? Math.min(1, revealValue + stepDelta / 0.4) : Math.max(0, revealValue - stepDelta * (lookInsideCollapseStack ? 3 : 1) / 0.4);
          }
          if (isSpineRowBook && e !== primaryIndex) {
            revealValue = 0;
          }
          if (lastFeaturedFolding && e !== primaryIndex) {
            let previousReveal = typeof copyData.reveal == "number" ? copyData.reveal : 0;
            revealValue = foldDone || hub.spineSelectionLiveRef.current.settled ? Math.max(0, previousReveal - stepDelta / 0.4) : Math.min(1, previousReveal + stepDelta / 0.4);
          }
          if (revealValue >= 0.999) {
            copyData.adding = false;
          }
          copyData.reveal = revealValue;
          copyData.shown = isShown;
          if (cartRemoving) {
            removingRevealMax = Math.max(removingRevealMax, revealValue);
          }
          if (e !== primaryIndex) {
            revealSum += revealValue;
          }
          if (revealValue > 0.0008 && revealValue < 0.999) {
            anyRevealing = true;
            stackAnimatingRef.current = true;
          }
          let isAddingCopy = copyData.adding === true;
          let revealCurve = isShown ? 1 - (1 - revealValue) * (1 - revealValue) : revealValue * revealValue;
          let spreadX = lerpScalar((primaryIndex - animatedCenter) * copyStep * spread, slotX, isAddingCopy ? revealCurve : 0.5 + revealCurve * 0.5);
          let isSpinePrimary = isSpineRowBook && e === primaryIndex;
          copyState.spacingX = isAppearing && !isCartAppear || isSpinePrimary ? spreadX : lerpScalar(copyState.spacingX, spreadX, stackSpacingLerp);
          copyNode.position.x = copyState.spacingX + copyState.px;
          let spineLiftY = offsetFromPrimary !== 0 ? spineProgressEase * (40 + distFromPrimary * 20) : 0;
          let foldLiftY = offsetFromPrimary !== 0 ? foldStageOne * (40 / 3 + distFromPrimary * 20 / 3) + foldStageTwo * (40 + distFromPrimary * 20) : 0;
          let rowBoostLiftY = !isDetailView && offsetFromPrimary !== 0 && scrollSlotOffset > 0.3 ? (scrollSlotOffset - 0.3) * distFromPrimary * 3 * (lastFeaturedFolding ? 1 - foldEase : 1) : 0;
          copyNode.position.y = copyState.py + (stackMode === "cart" ? 0 : spineLiftY + foldLiftY + rowBoostLiftY);
          let hoverAmount = 0;
          if (stackMode === "cart") {
            hoverAmount = 0;
          } else if (stackedMeshCount === 1) {
            hoverAmount = +!!isStackHovered;
          } else if (isStackHovered) {
            let viewAspect = frameState.size.height > 0 ? frameState.size.width / frameState.size.height : 1;
            let copyScreenPos = stackProjectedPoint.set(copyNode.position.x, copyNode.position.y, 0).applyMatrix4(stackGroup.matrixWorld).project(frameState.camera);
            let hoverPointerNdc = hub.homeStackPointerLiveRef.current;
            let pointerDxAspect = (hoverPointerNdc.x - copyScreenPos.x) * viewAspect;
            let pointerDyNdc = hoverPointerNdc.y - copyScreenPos.y;
            hoverAmount = Math.exp(-(pointerDxAspect * pointerDxAspect + pointerDyNdc * pointerDyNdc) / (stackConstants.N * 2 * stackConstants.N));
          }
          let hoverLiftZ = isShown ? stackConstants.d * stackConstants.B * hoverAmount : 0;
          copyState.hz += (hoverLiftZ - copyState.hz) * (1 - Math.exp(stepDelta * -12));
          if (hoverLiftZ === 0 && Math.abs(copyState.hz) < 0.0001) {
            copyState.hz = 0;
          }
          copyNode.position.z = copyState.hz;
          copyNode.rotation.set(copyState.rx, copyState.ry, copyState.rz);
          let distanceShrink = Math.pow(0.99, distFromPrimary);
          let copyScale = isAddingCopy ? distanceShrink + (1 - distanceShrink) * revealCurve : 0 + +revealCurve;
          let cartReturnScale = cartReturnShrinking && e !== primaryIndex ? cartReturnEase : 1;
          copyNode.scale.setScalar(copyScale * cartReturnScale);
          copyNode.visible = revealValue > 0.0008 && cartReturnScale > 0.0008;
          let copyInner = copyNode.children[0];
          let copySpinNode = copyInner?.children[0];
          if (copySpinNode) {
            copySpinNode.rotation.set(0, flySpinRad, 0);
          }
        }
        if (cartRemoving) {
          appearScaleRef.current = removingRevealMax * removingRevealMax;
        }
        let copyStates = stackCopyPhysicsRef.current;
        let absSinRotY = copyIdx => Math.abs(Math.sin(copyStates[copyIdx]?.ry ?? 0));
        let copyGap = (lowerIdx, upperIdx) => {
          let lowerState = copyStates[lowerIdx];
          let upperState = copyStates[upperIdx];
          let baseGap = (absSinRotY(lowerIdx) + absSinRotY(upperIdx)) * 2.6;
          if (!lowerState || !upperState) {
            return baseGap;
          }
          let lowerSinY = Math.sin(lowerState.ry);
          let upperSinY = Math.sin(upperState.ry);
          let lowerSkewZ = Math.cos(lowerState.ry) * Math.sin(lowerState.rz);
          return Math.max(baseGap, COPY_CLEARANCE_YAW_FACTOR * Math.max(0, lowerSinY - upperSinY) + COPY_CLEARANCE_ROLL_FACTOR * Math.abs(Math.cos(upperState.ry) * Math.sin(upperState.rz) - lowerSkewZ) - (upperState.px - lowerState.px));
        };
        let rightOffsetAccum = 0;
        for (let e = primaryIndex + 1; e < meshCount; e += 1) {
          let rightCopy = stackGroup.children[e];
          if (rightCopy) {
            rightOffsetAccum += copyGap(e - 1, e);
            rightCopy.position.x += rightOffsetAccum;
          }
        }
        let leftOffsetAccum = 0;
        for (let e = Math.min(primaryIndex - 1, meshCount - 1); e >= 0; e -= 1) {
          let leftCopy = stackGroup.children[e];
          if (leftCopy) {
            leftOffsetAccum += copyGap(e, e + 1);
            leftCopy.position.x -= leftOffsetAccum;
          }
        }
        if (COPY_DEBUG_BOOK_INDEX === index) {
          let firstDrawnX = null;
          let firstDrawnIndex = -1;
          let debugEntries = [];
          for (let n = 0; n < meshCount; n += 1) {
            let debugCopy = stackGroup.children[n];
            let debugReveal = debugCopy.userData.reveal ?? 1;
            debugEntries.push(`${n}${n === primaryIndex ? "*" : ""}:x=${debugCopy.position.x.toFixed(3)}:rev=${debugReveal.toFixed(2)}:${debugCopy.visible ? "V" : "-"}`);
            if (debugCopy.visible && debugReveal > 0.5 && firstDrawnX == null) {
              firstDrawnX = debugCopy.position.x;
              firstDrawnIndex = n;
            }
          }
          copyDebugText = `${stackMode} count=${stackedMeshCount} nCh=${meshCount} primary=${primaryIndex} halfStack=${animatedCenter.toFixed(3)} spread=${spread.toFixed(3)} step=${copyStep.toFixed(3)} drawn=${firstDrawnIndex} drawnLocalX=${firstDrawnX == null ? "none" : firstDrawnX.toFixed(3)} | ${debugEntries.join(" ")}`;
        }
        if (renderedMeshCount > stackedMeshCount) {
          let extrasHidden = true;
          for (let t = cartRemoving ? 0 : stackedMeshCount; t < meshCount; t += 1) {
            let extraReveal = stackGroup.children[t].userData.reveal;
            if (typeof extraReveal == "number" && extraReveal > 0.01) {
              extrasHidden = false;
              break;
            }
          }
          if (extrasHidden) {
            setRenderedMeshCount(stackedMeshCount);
          }
        }
        let stackScaleTarget = 1;
        if (stackMode !== "cart" && !cartInShelf && stackedMeshCount > 5) {
          stackScaleTarget = 1 - Math.min(1, (stackedMeshCount - 5) / 4) * 0;
        }
        stackScaleTarget = lerpScalar(stackScaleTarget, 1, Math.max(spineProgressEase, foldEase));
        stackScaleRef.current += (stackScaleTarget - stackScaleRef.current) * 0.15;
        stackGroup.scale.setScalar(stackScaleRef.current);
        extraCopiesVisibleRef.current = meshCount > 1 && revealSum > 0.01;
        if (anyRevealing || Math.abs(stackScaleTarget - stackScaleRef.current) > 0.001) {
          (0, bookStack.J)();
        }
      }
      let slidAwayHidden = (isDetailBook || precedesDetail) && exitSlide >= 0.98;
      if (stackMode !== "cart" && slidAwayHidden) {
        bookGroupRef.current.visible = false;
      }
      if (cartRevealed) {
        cartRevealedOnceRef.current = true;
      }
      if (stackMode === "cart" && cartInShelf && !cartRevealedOnceRef.current) {
        bookGroupRef.current.visible = false;
      }
      let openTransitionForShadow = hub.bookOpenTransitionLiveRef.current;
      let isOpenTransitionBook = openTransitionForShadow.active && openTransitionForShadow.index === index;
      let isFocusedForShadow = stackMode === "spine" ? hub.spineSelectionLiveRef.current.to === index : isActive;
      if (stackMode !== "cart" && !slidAwayHidden && (openTransitionForShadow.active && !openTransitionForShadow.returning ? isOpenTransitionBook : !isOpenTransitionBook && (isFocusedForShadow || isDetailOpen && detailBookIndex === index))) {
        let planeDistance;
        bookGroupRef.current.updateWorldMatrix(true, true);
        let worldMatrix = bookGroupRef.current.matrixWorld;
        let isMoving = stackAnimatingRef.current || lookInsideValue > 0.001;
        if (lastWorldMatrixRef.current === null) {
          lastWorldMatrixRef.current = new THREE.Matrix4();
        }
        let lastMatrix = lastWorldMatrixRef.current;
        let matrixUnchanged = lastWorldMatrixValidRef.current && !isMoving;
        if (matrixUnchanged) {
          let currentElements = worldMatrix.elements;
          let lastElements = lastMatrix.elements;
          for (let t = 0; t < 16; t += 1) {
            if (currentElements[t] !== lastElements[t]) {
              matrixUnchanged = false;
              break;
            }
          }
        }
        if (matrixUnchanged) {
          planeDistance = lastShadowDistanceRef.current;
        } else {
          if (hub.BOOK_STACK_SHADOW_CATCHER_USE_VERT_HEAT_IN_SHADOW) {
            (0, shadowReceiver.r)(bookGroupRef.current);
          }
          let bboxRoot = stackBlockRef.current?.children?.[0] ?? bookGroupRef.current;
          shadowCatcherBox.setFromObject(bboxRoot);
          let catcherPlaneZ = hub.BOOK_STACK_SHADOW_CATCHER_WORLD_PLANE_Z;
          let bboxMinZ = shadowCatcherBox.min.z;
          let bboxMaxZ = shadowCatcherBox.max.z;
          planeDistance = hub.homeStackShadowReceiverTuningLiveRef.current.shadowBookPlaneDistanceMetric === "near_gap" ? bboxMaxZ < catcherPlaneZ ? catcherPlaneZ - bboxMaxZ : bboxMinZ > catcherPlaneZ ? bboxMinZ - catcherPlaneZ : 0 : Math.max(Math.abs(bboxMinZ - catcherPlaneZ), Math.abs(bboxMaxZ - catcherPlaneZ));
          lastMatrix.copy(worldMatrix);
          lastShadowDistanceRef.current = planeDistance;
          lastWorldMatrixValidRef.current = true;
        }
        hub.homeStackActiveBookShadowPlaneDistanceLiveRef.current = {
          planeDeltaZ: planeDistance,
          valid: true,
          distTApplied: 0
        };
      }
      let suppressHoverLift = stackMode === "cart" || isDetailOpen || hub.homeLookInsideActiveLiveRef.current || stackMode !== "spine" || index === hub.spineSelectionLiveRef.current.to;
      if (detailWasOpenRef.current && !isDetailOpen) {
        hoverLiftSuppressedRef.current = true;
      }
      detailWasOpenRef.current = isDetailOpen;
      if (browseHoverIndex !== index) {
        hoverLiftSuppressedRef.current = false;
      }
      let hoverLiftTarget = browseHoverIndex !== index || suppressHoverLift || hoverLiftSuppressedRef.current || isLeadBook && !(spineBlendRef.current >= 0.99) ? 0 : BROWSE_HOVER_PUSH_Z;
      browseHoverLiftRef.current += (hoverLiftTarget - browseHoverLiftRef.current) * (1 - Math.exp(stepDelta * -10));
      if (Math.abs(browseHoverLiftRef.current) < 0.01) {
        browseHoverLiftRef.current = 0;
      }
      if (!cartRemoving) {
        bookGroupRef.current.position.z += browseHoverLiftRef.current;
      }
      bookGroupRef.current.position.x += hub.sceneShiftXWorldLiveRef.current;
      if (stackMode === "cart" && cartLineCount > 0 && cartInShelf && !cartRemoving) {
        let browseViewport = frameState.viewport.getCurrentViewport(frameState.camera, viewportProbe.set(0, 0, hub.BROWSE_PLANE_Z));
        let cartShiftWorld = frameState.size.width > 0 ? (0, cartLayoutMath.o)(frameState.size.width) * browseViewport.width / frameState.size.width : 0;
        bookGroupRef.current.position.x += cartBlend * (0, cartLayoutMath.H)(frameState.camera.position.x, frameState.camera.position.z, hub.sceneShiftXWorldLiveRef.current, bookGroupRef.current.position.z, hub.BROWSE_PLANE_Z, cartShiftWorld);
      }
      (0, poseOffsets.o)(bookGroupRef.current, poseOffsetRef.current, index, stepDelta);
      let clockSeconds = frameState.clock.elapsedTime;
      let selectionDt = shelfSlideState.t < 0 ? 0 : Math.min(0.05, Math.max(0, clockSeconds - shelfSlideState.t));
      shelfSlideState.t = clockSeconds;
      if (shelfSlideProgress != null) {
        if (!shelfSlideState.active) {
          shelfSlideState.active = true;
          shelfSlideState.value = shelfSlideProgress;
          shelfSlideState.vel.v = 0;
        }
        shelfSlideState.goal = shelfSlideProgress;
      } else if (shelfSlideState.active) {
        if (shelfSlideState.goal >= 0.5) {
          shelfSlideState.active = false;
        } else {
          shelfSlideState.goal = 0;
        }
      }
      if (shelfSlideState.active) {
        if (shelfSlideState.goal >= shelfSlideState.value || selectionDt <= 0) {
          shelfSlideState.value = shelfSlideState.goal;
          shelfSlideState.vel.v = 0;
        } else {
          let selectedIndex = hub.spineSelectionLiveRef.current.to;
          let slotDistance = (hub.spineSlotForIndex[shelfIndex] ?? shelfIndex) - (hub.spineSlotForIndex[selectedIndex] ?? selectedIndex);
          shelfSlideState.value = (0, sceneMath.I)(shelfSlideState.value, shelfSlideState.goal, shelfSlideState.vel, slotFollowTime(slotDistance), selectionDt);
        }
        if (shelfSlideProgress == null && shelfSlideState.value < 0.0001) {
          shelfSlideState.active = false;
        }
      }
      if (shelfSlideState.active) {
        let slideOutBlend = shelfSlideState.value;
        let dropViewport = frameState.viewport.getCurrentViewport(frameState.camera, viewportProbe.set(0, 0, bookGroupRef.current.position.z));
        let dropTargetY = Math.min(bookGroupRef.current.position.y, -dropViewport.height / 2 - 20.12);
        bookGroupRef.current.position.y = lerpScalar(bookGroupRef.current.position.y, dropTargetY, slideOutBlend);
        if (slideOutBlend >= 1) {
          bookGroupRef.current.visible = false;
        }
      }
      let entryFrame = cartEntryFrameRef.current;
      if (stackMode === "cart" && cartInShelf && !cartReturning && entryFrame.y != null && !entryFrame.framed && cartBlend < 0.999) {
        let entrySide = cartEntry?.bookIndex != null && index < cartEntry.bookIndex ? 1 : -1;
        let framedOffset = (0, shadowEdgeFit.f)({
          book: bookGroupRef.current,
          scene: frameState.scene,
          camera: frameState.camera,
          side: entrySide,
          viewportHeight: frameState.size.height
        });
        if (framedOffset != null) {
          let framedY = entryFrame.y + framedOffset / (1 - cartBlend);
          let cartLineYNow = cartLineCenterY + hub.cartPanYLiveRef.current;
          let clampedFramedY = entrySide > 0 ? Math.max(cartLineYNow, framedY) : Math.min(cartLineYNow, framedY);
          bookGroupRef.current.position.y += (clampedFramedY - entryFrame.y) * (1 - cartBlend);
          entryFrame.y = clampedFramedY;
          entryFrame.framed = true;
        }
      }
      if (COPY_DEBUG_BOOK_INDEX === index) {
        let debugStackGroup = stackBlockRef.current;
        let lowestWorldX = null;
        if (debugStackGroup) {
          for (let r = 0; r < debugStackGroup.children.length; r += 1) {
            let debugChild = debugStackGroup.children[r];
            let debugChildReveal = debugChild.userData.reveal ?? 1;
            if (debugChild.visible && debugChildReveal > 0.5) {
              debugChild.updateWorldMatrix(true, false);
              lowestWorldX = copyDebugProbe.setFromMatrixPosition(debugChild.matrixWorld).x;
              break;
            }
          }
        }
        console.log(`[copydbg] sp=${scrollProgressRef.current.toFixed(4)} worldX=${lowestWorldX == null ? "  none" : lowestWorldX.toFixed(3)} grpX=${bookGroupRef.current.position.x.toFixed(3)} ${copyDebugText}`);
      }
      if (veiled) {
        hitRegionKind = "inactive";
        hitRegionInteractive = false;
      } else if (isDetailOpen && detailBookIndex === index) {
        hitRegionKind = "detail";
        hitRegionInteractive = true;
      } else if (stackMode === "cart" && cartInShelf && cartLineCount > 0) {
        hitRegionKind = "cart";
        hitRegionInteractive = true;
      } else if (cartLayoutProgress > 0.5 && stackMode !== "cart") {
        hitRegionKind = "browse";
        hitRegionInteractive = true;
      } else if ((isDetailOpen || stackMode === "cart") && (stackMode !== "spine" || isDetailOpen)) {
        hitRegionKind = "inactive";
        hitRegionInteractive = false;
      } else {
        hitRegionKind = "browse";
        hitRegionInteractive = true;
      }
      let publishHitRect = hitRegionInteractive || hitRectState.o.current;
      let hitRectVersion = hitRectState.d.current;
      let hitRectVersionChanged = hitRectVersion !== lastHitVersionRef.current;
      let hitRectKindChanged = hitRegionKind !== lastHitKindRef.current;
      frameCountRef.current += 1;
      let isAssemblingSelectedSpine = index === hub.spineSelectionLiveRef.current.to && hub.spineRowReleasedLiveRef.current && hub.spineRowAssembleLiveRef.current < 0.999;
      let scrollHitRectsBusy = hitRectState.R.current && (stackMode !== "spine" || index !== hub.spineSelectionLiveRef.current.to) && !isAssemblingSelectedSpine;
      if (scrollHitRectsBusy) {
        hitRecheckPendingRef.current = true;
      }
      let hitRectCatchUp = !scrollHitRectsBusy && hitRecheckPendingRef.current && (frameCountRef.current + index) % 3 == 0;
      if (hitRectCatchUp) {
        hitRecheckPendingRef.current = false;
      }
      let hitRectPeriodic = hitRectCatchUp || !scrollHitRectsBusy && (frameCountRef.current + index * 3) % 10 == 0;
      let coverflowAnimating = stackMode === "spine" && (0, hub.spineCoverflowAnimating)() > 0;
      let isDetailLookInside = hitRegionKind === "detail" && isDetailBook && lookInsideOpen > 0;
      let isDetailLookInsideMobile = isDetailLookInside && hub.homeStackIsMobileLiveRef.current;
      let shouldRecomputeHitRect = publishHitRect && (hitRectVersionChanged || hitRectKindChanged || hitRectPeriodic || coverflowAnimating || isDetailLookInsideMobile || isAssemblingSelectedSpine);
      if (publishHitRect) {
        if (shouldRecomputeHitRect) {
          let hitRect;
          if (inSpineRow) {
            let spineCoverflowOffsetZ = (0, hub.spineCoverflowZ)(lastSlotYawRef.current, spineBlend);
            hitRect = (0, hitRectState.s)(bookGroupRef.current, frameState.camera, frameState.gl.domElement, [seatPlaneZ + spineCoverflowOffsetZ]);
          } else if (hitRegionKind === "cart") {
            let rectStackGroup = stackBlockRef.current;
            let savedChildZ = [];
            if (rectStackGroup) {
              for (let e = 0; e < rectStackGroup.children.length; e++) {
                savedChildZ[e] = rectStackGroup.children[e].position.z;
                rectStackGroup.children[e].position.z = 0;
              }
            }
            hitRect = (0, hitRectState.E)(bookGroupRef.current, frameState.camera, frameState.gl.domElement);
            if (rectStackGroup) {
              for (let e = 0; e < rectStackGroup.children.length; e++) {
                rectStackGroup.children[e].position.z = savedChildZ[e];
              }
            }
          } else {
            hitRect = (0, hitRectState.E)(bookGroupRef.current, frameState.camera, frameState.gl.domElement);
          }
          if (hitRect) {
            let {
              leftPx,
              topPx,
              widthPx,
              heightPx
            } = hitRect;
            if (hitRegionKind === "detail") {
              topPx -= 40;
              heightPx += 40;
            }
            if (isDetailLookInside && lookInsideOpen > 0.5) {
              let readFrame = hub.lookInsideReadFrameLiveRef.current;
              if (readFrame) {
                let unionLeft = Math.min(leftPx, readFrame.box.left);
                let unionRight = Math.max(leftPx + widthPx, readFrame.box.right);
                let unionTop = Math.min(topPx, readFrame.box.top);
                let unionBottom = Math.max(topPx + heightPx, readFrame.box.bottom);
                leftPx = unionLeft;
                widthPx = unionRight - unionLeft;
                topPx = unionTop;
                heightPx = unionBottom - unionTop;
              }
            }
            hitRectState.i.current.set(index, {
              index,
              kind: hitRegionKind,
              leftPx,
              topPx,
              widthPx,
              heightPx,
              interactive: hitRegionInteractive,
              spineRow: stackMode === "spine"
            });
            lastHitVersionRef.current = hitRectVersion;
            lastHitKindRef.current = hitRegionKind;
          }
        }
      } else {
        hitRectState.i.current.delete(index);
      }
    }
    let solitairePlaced = false;
    if (bookGroupRef.current) {
      if (hub.solitaireCartModeLiveRef.current && stackMode === "cart" && cartInShelf && cartLineCount > 0) {
        if ((performance.now() - hub.solitaireStartTimeLiveRef.current) / 1000 < index * solitaireBounce.B) {
          bookGroupRef.current.visible = false;
          cartAnimActiveRef.current = true;
          (0, bookStack.J)();
        } else {
          let solitairePose = (0, solitaireBounce.q)(cartAnimStateRef.current, index, cartLineCenterY, stepDelta);
          bookGroupRef.current.position.set(solitairePose.x, solitairePose.y, (0, solitaireBounce.e)(solitairePose, hub.BROWSE_PLANE_Z + cartStackFitZ));
          bookGroupRef.current.rotation.set(solitaireBounce.t, solitaireBounce.z + (0, solitaireBounce.k)(index), solitaireBounce.i);
          bookGroupRef.current.scale.setScalar(solitaireBounce.m);
          bookGroupRef.current.visible = true;
          solitairePlaced = true;
          let solitaireStackGroup = stackBlockRef.current;
          if (solitaireStackGroup) {
            for (let e = 0; e < solitaireStackGroup.children.length; e++) {
              solitaireStackGroup.children[e].visible = e === 0;
            }
          }
          cartAnimActiveRef.current = true;
          (0, bookStack.J)();
        }
      } else if (cartAnimActiveRef.current) {
        let restoreStackGroup = stackBlockRef.current;
        if (restoreStackGroup) {
          for (let t = 0; t < restoreStackGroup.children.length; t++) {
            restoreStackGroup.children[t].visible = true;
          }
        }
        cartAnimActiveRef.current = false;
        (0, solitaireBounce.A)(cartAnimStateRef.current, index, cartLineCenterY);
        cartAnimStateRef.current.started = false;
        (0, bookStack.J)();
      }
    }
    if (mobileDetailCompensationY !== 0) {
      bookGroupRef.current.position.y += mobileDetailCompensationY;
      appliedCompensationYRef.current = mobileDetailCompensationY;
    }
    {
      let bookPosition = bookGroupRef.current.position;
      let moveGuard = moveClampRef.current;
      let maxMovePerFrame = hub.BOOK_MAX_MOVE_PER_FRAME_WORLD * Math.max(1, frameDelta / (1 / 60));
      if (!bookGroupRef.current.visible || solitairePlaced || spineRowAnimatingRef.current) {
        if (moveGuard.pos) {
          moveGuard.pos.copy(bookPosition);
        } else {
          moveGuard.pos = bookPosition.clone();
        }
        moveGuard.refused = 0;
      } else if (moveGuard.pos) {
        let moveDistance = bookPosition.distanceTo(moveGuard.pos);
        // Ours (4 Dec): a book that wasn't visible when the clamp last ran takes its new place at once. Theirs holds a
        // far move back one frame, so a book the shelf had hidden (its clamp kept its hidden place) was drawn there for a
        // frame when an open book's details took over: the stray shelf book at the reading layout's first frames (1280,
        // measured 4 Dec).
        if (resetMoveClampRef.current || !shownAtClampRef.current) {
          resetMoveClampRef.current = false;
          moveGuard.pos.copy(bookPosition);
          moveGuard.refused = 0;
        } else if (index < catalogue.t && stackMode !== "spine" && !isDetailView && moveDistance > maxMovePerFrame && bookPosition.y > moveGuard.pos.y) {
          let clampFraction = maxMovePerFrame / moveDistance;
          bookPosition.set(moveGuard.pos.x + (bookPosition.x - moveGuard.pos.x) * clampFraction, moveGuard.pos.y + (bookPosition.y - moveGuard.pos.y) * clampFraction, moveGuard.pos.z + (bookPosition.z - moveGuard.pos.z) * clampFraction);
          moveGuard.pos.copy(bookPosition);
          moveGuard.refused = 0;
          (0, bookStack.J)();
        } else if (moveGuard.refused >= 1 || moveDistance <= maxMovePerFrame) {
          moveGuard.pos.copy(bookPosition);
          moveGuard.refused = 0;
        } else {
          moveGuard.refused += 1;
          bookPosition.copy(moveGuard.pos);
        }
      } else {
        moveGuard.pos = bookPosition.clone();
      }
      shownAtClampRef.current = bookGroupRef.current.visible;
    }
    let bookScreenY = detailIdle ? bookGroupRef.current.getWorldPosition(worldPosScratchRef.current).project(frameState.camera).y : undefined;
    let detailSnapDeltaY = 0;
    let detailSectionTopY = hub.detailSectionTopsLiveRef.current?.[index];
    if (isDetailView && stackMode !== "cart" && !hub.detailExitAnimatingLiveRef.current && !hub.bookOpenTransitionLiveRef.current.active && detailSectionTopY != null && bookGroupRef.current.visible) {
      pageTurnHoldRef.current.hold = hub.pageTurnActiveLiveRef.current && isDetailOpen && detailBookIndex === index;
      let detailLayoutOffset = readZoomPanRef.current;
      let hasLayoutOffset = detailLayoutOffset.scale !== 1 || detailLayoutOffset.dx !== 0 || detailLayoutOffset.dy !== 0;
      if (hasLayoutOffset) {
        bookGroupRef.current.scale.divideScalar(detailLayoutOffset.scale);
        bookGroupRef.current.position.x -= detailLayoutOffset.dx;
        bookGroupRef.current.position.y -= detailLayoutOffset.dy;
      }
      let yBeforeSnap = bookGroupRef.current.position.y;
      (0, detailBounds.q)(bookGroupRef.current, frameState.camera, frameState.gl.domElement, detailSectionTopY - (0, scrollPin.j)(), pageTurnHoldRef.current, blockBaseRotRef.current);
      detailSnapDeltaY = bookGroupRef.current.position.y - yBeforeSnap;
      if (hasLayoutOffset) {
        bookGroupRef.current.scale.multiplyScalar(detailLayoutOffset.scale);
        bookGroupRef.current.position.x += detailLayoutOffset.dx;
        bookGroupRef.current.position.y += detailLayoutOffset.dy;
        bookGroupRef.current.updateWorldMatrix(false, true);
      }
      if (!bookGroupRef.current.visible) {
        culledLastFrameRef.current = true;
        hitRectState.i.current.delete(index);
      }
    }
    let entryReady = staticPageStackBuilt && !coversEvicted && coverAppliedRef.current;
    if (entryReady) carriedInRef.current = false;
    let entryAnimating = detailEntranceRef.current.update(bookGroupRef.current, frameState.camera, frameState.gl.domElement, entryReady || carriedInRef.current && detailBookIndex === index, detailIdle, frameState.clock.elapsedTime * 1000, bookScreenY, applyScrollRotationForOffset, detailBookIndex === index);
    if (entryAnimating) {
      (0, bookStack.J)();
    }
    if (entryAnimating || !bookGroupRef.current.visible) {
      hitRectState.i.current.delete(index);
      lastHitKindRef.current = null;
    }
    if (isDetailOpen && detailBookIndex === index) {
      let restState = hub.detailBookRestLiveRef.current;
      let restBookNode = bookGroupRef.current;
      detailBookQuat.copy(restBookNode.quaternion);
      let restBlockNode = stackBlockRef.current;
      if (restBlockNode) {
        detailBookQuat.multiply(restBlockNode.quaternion);
      }
      let lastRestPose = detailRestPoseRef.current;
      let restPoseMoved = restState.index !== index || !restBookNode.visible || entryAnimating || lastRestPose.pos.distanceToSquared(restBookNode.position) > 0.0001 || 1 - Math.abs(lastRestPose.quat.dot(detailBookQuat)) > 1e-7;
      lastRestPose.pos.copy(restBookNode.position);
      lastRestPose.quat.copy(detailBookQuat);
      restState.index = index;
      restState.visible = restBookNode.visible;
      if (restPoseMoved) {
        restState.movedAtMs = performance.now();
      }
    }
    {
      let poseDebug = hub.poseDebugLiveRef.current;
      if (poseDebug.enabled && (poseDebug.indices.length === 0 || poseDebug.indices.includes(index)) && poseDebug.samples.length < hub.POSE_DEBUG_MAX_SAMPLES) {
        let screenBounds;
        let bookQuat = bookGroupRef.current.quaternion;
        let totalAngleDeg = Math.acos(Math.min(1, Math.abs(bookQuat.w))) * 2 * 180 / Math.PI;
        poseDebugEuler.setFromQuaternion(bookQuat, "XYZ");
        let radToDeg = 180 / Math.PI;
        let eulerXDeg = poseDebugEuler.x * radToDeg;
        let eulerYDeg = poseDebugEuler.y * radToDeg;
        let eulerZDeg = poseDebugEuler.z * radToDeg;
        poseDebugQuat.copy(bookQuat);
        let poseBlockNode = stackBlockRef.current;
        if (poseBlockNode) {
          poseDebugQuat.multiply(poseBlockNode.quaternion);
        }
        poseDebugEuler.setFromQuaternion(poseDebugQuat, "XYZ");
        let poseDebugTerms = poseDebugTermsRef.current;
        poseDebug.samples.push({
          t: frameState.clock.elapsedTime,
          i: index,
          x: bookGroupRef.current.position.x,
          y: bookGroupRef.current.position.y,
          z: bookGroupRef.current.position.z,
          angDeg: totalAngleDeg,
          rx: eulerXDeg,
          ry: eulerYDeg,
          rz: eulerZDeg,
          cx: poseDebugEuler.x * radToDeg,
          cy: poseDebugEuler.y * radToDeg,
          cz: poseDebugEuler.z * radToDeg,
          mode: poseDebugTerms.mode,
          rotT: poseDebugTerms.rotT,
          rawRotT: poseDebugTerms.rawRotT,
          shelf: poseDebugTerms.shelf,
          isLF: poseDebugTerms.isLF,
          spineB: poseDebugTerms.spineB,
          xBlend: poseDebugTerms.xBlend,
          selfT: poseDebugTerms.selfT,
          joinT: poseDebugTerms.joinT,
          asmT: poseDebugTerms.asmT,
          nby: poseDebugTerms.nby,
          exitA: poseDebugTerms.exitA,
          bsp: poseDebugTerms.bsp,
          boost: poseDebugTerms.boost,
          scroll: scrollProgressRef.current,
          vis: bookGroupRef.current.visible,
          act: hub.bookOpenTransitionLiveRef.current.active,
          ret: hub.bookOpenTransitionLiveRef.current.returning,
          apY: hub.bookOpenTransitionLiveRef.current.activeProgressY,
          ...(screenBounds = bookGroupRef.current.visible && stackBlockRef.current ? (0, detailBounds.B)(stackBlockRef.current, frameState.camera, frameState.gl.domElement.getBoundingClientRect()) : null, {
            topPx: screenBounds?.top ?? null,
            botPx: screenBounds?.bottom ?? null
          }),
          bnd: detailSnapDeltaY,
          ent: detailEntranceRef.current.debugState(),
          rel: true,
          aIdx: isActive,
          dIdx: detailBookIndex,
          pin: (0, scrollPin.n)(),
          sx: hub.sceneShiftXWorldLiveRef.current,
          sprog: poseDebugTermsRef.current.sprog,
          dbg: {
            cbt: +poseDebugTerms.cbt.toFixed(3),
            clb: poseDebugTerms.clb,
            ep: poseDebugTerms.ep,
            ma: poseDebugTerms.ma,
            sy: +poseDebugTerms.sy.toFixed(3),
            sx: +poseDebugTerms.sx.toFixed(3),
            uy: +poseDebugTerms.uy.toFixed(3),
            ty: +poseDebugTerms.ty.toFixed(3),
            rl: +poseDebugTerms.rl.toFixed(3),
            settle: +poseDebugTerms.settle.toFixed(3),
            inCart: poseDebugTerms.inCart,
            spinY: +poseDebugTerms.spinY.toFixed(3),
            uwTy: +poseDebugTerms.uwTy.toFixed(3),
            has: poseDebugTerms.has,
            velY: +poseDebugTerms.velY.toFixed(2),
            blkY: poseBlockNode ? +poseBlockNode.rotation.y.toFixed(3) : null,
            blkX: poseBlockNode ? +poseBlockNode.rotation.x.toFixed(3) : null,
            df: +(1 - pointerTiltDampRef.current).toFixed(3)
          },
          sdy: appliedCompensationYRef.current,
          exA: hub.detailExitAnimatingLiveRef.current
        });
      }
    }
    {
      let jumpDebug = hub.bookJumpDebugLiveRef.current;
      if (jumpDebug.enabled && (jumpDebug.indices.length === 0 || jumpDebug.indices.includes(index))) {
        let probeNode = stackBlockRef.current?.children?.[0] ?? bookGroupRef.current;
        probeNode.updateWorldMatrix(true, false);
        probeNode.matrixWorld.decompose(jumpPosition, jumpQuat, jumpScale);
        let worldPosX = jumpPosition.x;
        let worldPosY = jumpPosition.y;
        let worldPosZ = jumpPosition.z;
        let worldQuatX = jumpQuat.x;
        let worldQuatY = jumpQuat.y;
        let worldQuatZ = jumpQuat.z;
        let worldQuatW = jumpQuat.w;
        let prevJumpSample = jumpDebugLastPoseRef.current;
        let jumpPoseTerms = poseDebugTermsRef.current;
        if (index === (jumpDebug.indices.length ? Math.min(...jumpDebug.indices) : 0)) {
          debugFrame += 1;
        }
        if (prevJumpSample.has && bookGroupRef.current.visible) {
          let positionJump = Math.hypot(worldPosX - prevJumpSample.px, worldPosY - prevJumpSample.py, worldPosZ - prevJumpSample.pz);
          let rotationJumpDeg = quatAngleDeg(worldQuatX, worldQuatY, worldQuatZ, worldQuatW, prevJumpSample.qx, prevJumpSample.qy, prevJumpSample.qz, prevJumpSample.qw);
          if (jumpDebug.trace && (positionJump > jumpDebug.traceEps || rotationJumpDeg > jumpDebug.traceEps)) {
            jumpEuler.setFromQuaternion(jumpQuat, "XYZ");
            let degreesPerRadian = 180 / Math.PI;
            let exceedsThreshold = positionJump > jumpDebug.posThreshold || rotationJumpDeg > jumpDebug.rotThresholdDeg;
            let traceMessage = `[lf] f${debugFrame} sp=${scrollProgressRef.current.toFixed(4)} ${jumpPoseTerms.mode} y=${worldPosY.toFixed(3)} dy=${worldPosY - prevJumpSample.py >= 0 ? "+" : ""}${(worldPosY - prevJumpSample.py).toFixed(3)} z=${worldPosZ.toFixed(2)} dz=${worldPosZ - prevJumpSample.pz >= 0 ? "+" : ""}${(worldPosZ - prevJumpSample.pz).toFixed(2)} x=${worldPosX.toFixed(2)} dx=${worldPosX - prevJumpSample.px >= 0 ? "+" : ""}${(worldPosX - prevJumpSample.px).toFixed(2)} rot=(${(jumpEuler.x * degreesPerRadian).toFixed(1)},${(jumpEuler.y * degreesPerRadian).toFixed(1)},${(jumpEuler.z * degreesPerRadian).toFixed(1)}) dRot=${rotationJumpDeg.toFixed(2)}deg | rotT=${jumpPoseTerms.rotT.toFixed(3)} raw=${jumpPoseTerms.rawRotT.toFixed(3)} spineB=${jumpPoseTerms.spineB.toFixed(3)} xBl=${jumpPoseTerms.xBlend.toFixed(3)} joinT=${jumpPoseTerms.joinT.toFixed(3)} selfT=${jumpPoseTerms.selfT.toFixed(3)} asmT=${jumpPoseTerms.asmT.toFixed(3)} nby=${jumpPoseTerms.nby.toFixed(3)} exitEase=${jumpPoseTerms.exitA} | bpy=${jumpPoseTerms.bpy.toFixed(3)} cny=${jumpPoseTerms.cny.toFixed(3)} liDrop=${jumpPoseTerms.liDrop.toFixed(3)} oyl=${jumpPoseTerms.oyl.toFixed(3)} liP=${jumpPoseTerms.liP.toFixed(3)} sprog=${jumpPoseTerms.sprog.toFixed(3)} pfy=${jumpPoseTerms.pfy.toFixed(4)} pitch=${jumpPoseTerms.pitch.toFixed(3)}${exceedsThreshold ? "   <<<< JUMP" : ""}`;
            if (process.env.NODE_ENV !== "production") console.log(traceMessage);
            jumpDebug.events.push(traceMessage);
          }
          if (positionJump > jumpDebug.posThreshold || rotationJumpDeg > jumpDebug.rotThresholdDeg) {
            jumpEuler.setFromQuaternion(jumpQuat, "XYZ");
            let degPerRad = 180 / Math.PI;
            let jumpMessage = `[bookjump] f${debugFrame} shelf${jumpPoseTerms.shelf}${jumpPoseTerms.isLF ? "(last-featured)" : ""} id=${config.id} |dpos|=${positionJump.toFixed(2)} d=(${(worldPosX - prevJumpSample.px).toFixed(2)},${(worldPosY - prevJumpSample.py).toFixed(2)},${(worldPosZ - prevJumpSample.pz).toFixed(2)}) |drot|=${rotationJumpDeg.toFixed(1)}deg | scroll=${scrollProgressRef.current.toFixed(4)} mode=${jumpPoseTerms.mode} rotT=${jumpPoseTerms.rotT.toFixed(3)} spineB=${jumpPoseTerms.spineB.toFixed(2)} xBl=${jumpPoseTerms.xBlend.toFixed(2)} joinT=${jumpPoseTerms.joinT.toFixed(3)} selfT=${jumpPoseTerms.selfT.toFixed(3)} asmT=${jumpPoseTerms.asmT.toFixed(3)} | world pos=(${worldPosX.toFixed(2)},${worldPosY.toFixed(2)},${worldPosZ.toFixed(2)}) rot=(${(jumpEuler.x * degPerRad).toFixed(1)},${(jumpEuler.y * degPerRad).toFixed(1)},${(jumpEuler.z * degPerRad).toFixed(1)}) | nby=${jumpPoseTerms.nby.toFixed(2)} exitEase=${jumpPoseTerms.exitA} bsp=${jumpPoseTerms.bsp.toFixed(3)} boost=${jumpPoseTerms.boost.toFixed(2)} | bpy=${jumpPoseTerms.bpy.toFixed(3)} cny=${jumpPoseTerms.cny.toFixed(3)} liDrop=${jumpPoseTerms.liDrop.toFixed(3)} oyl=${jumpPoseTerms.oyl.toFixed(3)} liP=${jumpPoseTerms.liP.toFixed(3)} sprog=${jumpPoseTerms.sprog.toFixed(3)} pfy=${jumpPoseTerms.pfy.toFixed(4)} pitch=${jumpPoseTerms.pitch.toFixed(3)}`;
            if (process.env.NODE_ENV !== "production") console.log(jumpMessage);
            jumpDebug.events.push(jumpMessage);
            jumpDebugRecoveryRef.current = {
              left: jumpDebug.recoveryFrames,
              px: prevJumpSample.px,
              py: prevJumpSample.py,
              pz: prevJumpSample.pz,
              qx: prevJumpSample.qx,
              qy: prevJumpSample.qy,
              qz: prevJumpSample.qz,
              qw: prevJumpSample.qw,
              jumpPos: positionJump,
              jumpRot: rotationJumpDeg,
              frame: debugFrame
            };
          } else if (jumpDebugRecoveryRef.current) {
            let pendingRecovery = jumpDebugRecoveryRef.current;
            pendingRecovery.left -= 1;
            if (pendingRecovery.left <= 0) {
              let residualPositionJump = Math.hypot(worldPosX - pendingRecovery.px, worldPosY - pendingRecovery.py, worldPosZ - pendingRecovery.pz);
              let residualRotationJump = quatAngleDeg(worldQuatX, worldQuatY, worldQuatZ, worldQuatW, pendingRecovery.qx, pendingRecovery.qy, pendingRecovery.qz, pendingRecovery.qw);
              let positionGaveBackPct = pendingRecovery.jumpPos > 0.000001 ? Math.max(0, (1 - residualPositionJump / pendingRecovery.jumpPos) * 100) : 100;
              let rotationGaveBackPct = pendingRecovery.jumpRot > 0.000001 ? Math.max(0, (1 - residualRotationJump / pendingRecovery.jumpRot) * 100) : 100;
              console.log(`[bookjump]   ^ f${pendingRecovery.frame} shelf${jumpPoseTerms.shelf}: after ${jumpDebug.recoveryFrames}f it gave back ${positionGaveBackPct.toFixed(0)}% of the position and ${rotationGaveBackPct.toFixed(0)}% of the rotation (residual ${residualPositionJump.toFixed(2)} units / ${residualRotationJump.toFixed(1)}deg) -> ${positionGaveBackPct > 60 || rotationGaveBackPct > 60 ? "SPIKE (came back)" : "STEP (stayed)"}`);
              jumpDebugRecoveryRef.current = null;
            }
          }
        }
        prevJumpSample.has = true;
        prevJumpSample.px = worldPosX;
        prevJumpSample.py = worldPosY;
        prevJumpSample.pz = worldPosZ;
        prevJumpSample.qx = worldQuatX;
        prevJumpSample.qy = worldQuatY;
        prevJumpSample.qz = worldQuatZ;
        prevJumpSample.qw = worldQuatW;
      }
    }
  }, {
    after: () => {
      let afterBookGroup = bookGroupRef.current;
      if (afterBookGroup) {
        if (afterBookGroup.visible && lastVisibleRef.current === false) {
          (0, debugScroll.l)("books.visibleFlip");
          (0, debugScroll.T)("books.lastVisibleFlip", index);
        }
        lastVisibleRef.current = afterBookGroup.visible;
        if (!(Math.abs(index - debugScroll.$.current.activeIndex) > 1)) {
          (0, debugScroll.T)("book.y", afterBookGroup.position.y, index);
          (0, debugScroll.T)("book.x", afterBookGroup.position.x, index);
          (0, debugScroll.T)("book.z", afterBookGroup.position.z, index);
          (0, debugScroll.T)("book.rotY", afterBookGroup.rotation.y, index);
          (0, debugScroll.T)("book.rotX", afterBookGroup.rotation.x, index);
          if (index === catalogue.J) {
            (0, debugScroll.T)("tadse.carryK", featuredCarryRef.current.k);
            (0, debugScroll.T)("tadse.gapYaw", (0, hub.spineSlotYaw)(catalogue.J));
            (0, debugScroll.T)("tadse.footprintYaw", hub.lastFeaturedFootprintYawLiveRef.current);
          }
          (0, debugScroll.T)("book.scale", afterBookGroup.scale.x, index);
          (0, debugScroll.T)("book.visible", afterBookGroup.visible, index);
          (0, debugScroll.T)("book.spineProg", detailExitSlideRef.current, index);
        }
      }
    }
  });
  useFrame(updateBookTransforms, -1);
  useFrame(frameState => {
    let focusNode = stackBlockRef.current ?? bookGroupRef.current;
    if (!focusNode || !(isDetailOpen ? detailBookIndex === index : isActive)) {
      return;
    }
    focusNode.getWorldQuaternion(coverWorldQuat);
    coverNormalScratch.copy(COVER_FORWARD_AXIS).applyQuaternion(coverWorldQuat).transformDirection(frameState.camera.matrixWorldInverse);
    let focusNormal = hub.focusBookCoverNormalLiveRef.current;
    focusNormal.x = coverNormalScratch.x;
    focusNormal.y = coverNormalScratch.y;
    focusNormal.z = coverNormalScratch.z;
    focusNormal.bookIndex = index;
    focusNormal.frame += 1;
  }, -1);
  let isCartLineBook = stackMode === "cart" && cartLineCount > 0 && cartInShelf;
  let initialX = stackMode === "cart" && (cartNonCartSlideBlend ?? 0) >= 0.999 && (cartLineCount === 0 || !cartInShelf) ? cartLayoutMath.v : 0;
  let initialY = isCartLineBook && cartLayoutBlendValue >= 0.999 ? cartLineCenterY : -shelfIndex * hub.SHELF_ROW_PITCH_WORLD + (scrollProgressRef.current + (shelfIndex === introBookIndex ? hub.INTRO_SCROLL_OFFSET_START : 0)) * hub.SHELF_ROW_PITCH_WORLD + cartLayoutMath.V;
  let initialZ = isCartLineBook && cartLayoutBlendValue >= 0.999 ? hub.BROWSE_PLANE_Z + cartStackFitZ : hub.BROWSE_PLANE_Z;
  let [initialPosition] = useState(() => [initialX, initialY, initialZ]);
  return jsx("group", {
    ref: bookGroupRef,
    position: initialPosition,
    children: jsx("group", {
      ref: scaleGroupRef,
      scale: isMobileViewport ? hub.MOBILE_BOOK_SCALE : 1,
      children: jsx("group", {
        ref: stackBlockRef,
        children: config.zineFanBookIds ? jsx(ZineFan, {
          bookIds: config.zineFanBookIds,
          index,
          scrollProgressRef,
          bookRotRef: bookEulerRef,
          stackMode,
          onCoversReady: handleCoverLoaded
        }) : Array.from({
          length: renderedMeshCount
        }).map((n, copyIndex) => {
          let showCoverHud = copyIndex === stackedMeshCount - 1 && (isActive || isDetailOpen && detailBookIndex === index) && (hub.SHOW_BOOK_COVER_DIAGNOSTICS_HUD || coverDiagHudKb);
          return jsx("group", {
            children: jsx(bookMesh.b, {
              config: config.material,
              pageCount: config.pageCount,
              pageColor: config.pageColor,
              tintedLeaves: config.tintedLeaves,
              pageImages: stackMode === "cart" ? undefined : config.pageImages,
              stackThicknessPct: config.stackThicknessPct,
              buildStaticPageStack: staticPageStackBuilt && !coversEvicted,
              staticStackCenterSpread: coverFlapsPrimed,
              wireframe: lookInsideWireframe,
              position: [0, 0, 0],
              rotation: [0, 0, 0],
              bookRotationX: 0,
              bookRotationY: 0,
              skipBookRotation: true,
              coverBoneOpenAxis: "y",
              coverBoneOpenPremultiplyOpen: true,
              frontCoverOpenRad: 0,
              frontCoverOpenRadRef: copyIndex === stackedMeshCount - 1 ? frontOpenRadOutRef : undefined,
              frontCoverHoverRadRef: copyIndex === stackedMeshCount - 1 ? frontHoverRadOutRef : undefined,
              backCoverOpenRadRef: copyIndex === 0 ? backOpenRadOutRef : undefined,
              spineTiltRadRef: copyIndex === stackedMeshCount - 1 ? spineTiltOutRef : undefined,
              readingSpinYawRadRef: copyIndex === stackedMeshCount - 1 ? readingYawRadRef : undefined,
              readingSpinPitchRadRef: copyIndex === stackedMeshCount - 1 ? readingPitchRadRef : undefined,
              invertBackCoverOpenDirection,
              coverBonePreview: false,
              ...(hub.BACK_COVER_HINGE_TUNING.openLocalAxis != null ? {
                backCoverBoneOpenLocalAxis: [hub.BACK_COVER_HINGE_TUNING.openLocalAxis[0], hub.BACK_COVER_HINGE_TUNING.openLocalAxis[1], hub.BACK_COVER_HINGE_TUNING.openLocalAxis[2]]
              } : {}),
              ...(hub.BACK_COVER_HINGE_TUNING.openAxis != null ? {
                backCoverBoneOpenAxis: hub.BACK_COVER_HINGE_TUNING.openAxis
              } : {}),
              ...(hub.BACK_COVER_HINGE_TUNING.premultiplyOpen !== undefined ? {
                backCoverBoneOpenPremultiplyOpen: hub.BACK_COVER_HINGE_TUNING.premultiplyOpen
              } : {}),
              backCoverOpenAngleSign: hub.BACK_COVER_HINGE_TUNING.deltaSign,
              pageStackCoupleToCovers: copyIndex === stackedMeshCount - 1 && (isActive || isDetailOpen && detailBookIndex === index),
              coverDiagnosticsHudVisible: showCoverHud,
              coverDiagnosticsSnapshotOutRef,
              lookInsideOpenProgressRef: copyIndex === 0 ? lookInsideOpenOutRef : undefined,
              onPages2HostForLookInside: copyIndex === 0 ? onPages2HostForLookInside : undefined,
              lookInsidePortalMounted: copyIndex === 0 && lookInsidePortalMounted,
              onLoaded: copyIndex === 0 ? onReady : undefined,
              deferTextures,
              bookTexPriority,
              onCoverApplied: handleCoverApplied,
              onCoverLoaded,
              deferLoadReady: deferredLoadReleased,
              deferApplyReady: deferApplyAllowed,
              coverResident: !coversEvicted,
              shelfPointerDown,
              coverFlapStackCoupleRef: copyIndex === 0 ? coverFlapStackCoupleRef : undefined
            })
          }, copyIndex);
        })
      })
    })
  });
});
export function m2449$(name) {
  switch (name) {
    case "U":
      return Book;
    case "I":
      return HERO_FIT_QUAT;
    case "d":
      return spineRowEndProgressLive;
    case "h":
      return spineRowEndProgressAt;
    case "j":
      return spineRowEndProgress;
  }
  return undefined;
}
export const m2449 = __ns(m2449$);
