// @ts-nocheck -- stripe.press module 41585 (with 76246): the book's model and mesh. loadBookModel reads book-rest.glb;
// BookMesh is the 3D book (cover and back-cover bone chains, spine, page stack, cover shader, hologram and radio effects);
// HomeStackLights the scene's lights and shadows (ambient, key, sun, mouse-follow spot). Converted by
// convert-group.js, renamed by rename.js with every pass checked by normalize.js. Plan: docs/stripe-port/PLAN.md.
import { Html } from "@react-three/drei";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as hub from "../hub";
import * as sceneFlags from "../scene-flags";
import * as ktx2 from "../lib/ktx2";
// lazy-exports: done

import { __ns } from "./ns";
import { m3055$ } from "./m3055";
import { m70665$, m95516$ } from "./m95516";
import { m76471$, m77368$, m8571$ } from "./m76471";
import { m48180$ } from "./m69444";
import { m19592$ } from "./m19592";
import { m4539$, m48585$ } from "./m48585";
import { m64284$, m99205$ } from "./m64284";
import { m94086$ } from "./m94086";
var scrollVelocity = __ns(m3055$);
var bookVertexShaders = __ns(m95516$);
var bookFragmentShader = __ns(m70665$);
var staticPageStack = __ns(m76471$);
var occlusionLightChunk = __ns(m48180$);
var pageSpreads = __ns(m19592$);
var sharedTextureUrls = __ns(m48585$);
var clothParams = __ns(m77368$);
var devCoverStackPanel = __ns(m8571$);
var hologramEffect = __ns(m64284$);
var radioEffect = __ns(m99205$);
var coverWipeEffect = __ns(m4539$);
let SHADER_EXTENSIONS = {
  derivatives: true
};
(0, bookVertexShaders.k)(bookVertexShaders.C);
new THREE.Matrix4();
new THREE.Quaternion();
new THREE.Vector3();
new THREE.Vector3();
new THREE.Vector3();
new THREE.Quaternion();
let pages1DeltaQuat = new THREE.Quaternion();
let frontCoverRestInverseQuat = new THREE.Quaternion();
let pages2DeltaQuat = new THREE.Quaternion();
let backCoverRestInverseQuat = new THREE.Quaternion();
let pages2DampedQuat = new THREE.Quaternion();
let rotationScratchEuler = new THREE.Euler();
let chainScratchEuler = new THREE.Euler();
let MAX_ANGLE_STEP_RAD = Math.PI * 15 / 180;
function advanceOpenProgress(current, delta, drive) {
  let next = drive > 0.000001 ? current + (1 - current) * delta : current + delta * 0.5;
  if (next > 0.999) {
    return 1;
  } else {
    return next;
  }
}
function shortestAngleDelta(from, to) {
  let diff = to - from;
  let fullTurn = Math.PI * 2;
  while (diff > Math.PI) {
    diff -= fullTurn;
  }
  while (diff < -Math.PI) {
    diff += fullTurn;
  }
  return diff;
}
function getPressBindQuat(node) {
  let userData = node.userData;
  if (!(userData.pressBindQuat instanceof THREE.Quaternion)) {
    userData.pressBindQuat = node.quaternion.clone();
  }
  return userData.pressBindQuat;
}
function getPressBindEuler(node) {
  return new THREE.Euler().setFromQuaternion(getPressBindQuat(node), node.rotation.order);
}
function stepAngleToward(from, to, maxStep) {
  let step = shortestAngleDelta(from, to);
  if (step > maxStep) {
    step = maxStep;
  }
  if (step < -maxStep) {
    step = -maxStep;
  }
  return from + step;
}
function sumChainSwing(chainNames, boneMap, restEulers, firstAxis, scratchEuler, restAxis = "z") {
  let total = 0;
  for (let n = 0; n < chainNames.length; n += 1) {
    let boneName = chainNames[n];
    let bone = boneMap.get(boneName);
    let restEuler = restEulers.get(boneName);
    if (!bone || !restEuler) {
      break;
    }
    scratchEuler.setFromQuaternion(bone.quaternion, bone.rotation.order);
    let axis = n === 0 ? firstAxis : restAxis;
    let currentAngle = axis === "x" ? scratchEuler.x : axis === "y" ? scratchEuler.y : scratchEuler.z;
    total += shortestAngleDelta(axis === "x" ? restEuler.x : axis === "y" ? restEuler.y : restEuler.z, currentAngle);
  }
  return total;
}
function syncRotationFromQuaternion(bone) {
  let order = bone.rotation.order;
  rotationScratchEuler.setFromQuaternion(bone.quaternion, order);
  bone.rotation.set(rotationScratchEuler.x, rotationScratchEuler.y, rotationScratchEuler.z, order);
}
let BOOK_MODEL_URL = "/assets/three/book/book-rest.glb";
let COVER_FLAP_OPEN_MAX_RAD = hub.COVER_FLAP_OPEN_MAX_RAD;
let FRONT_COVER_BONE = "frontcover1";
let BACK_COVER_BONE = "backcover1";
let SPINE_BONE = "spine";
let FRONT_COVER_CHAIN_BONES = ["frontcover1", "frontcover2", "frontcover3", "frontcover4", "frontcover5"];
let BACK_COVER_CHAIN_BONES = ["backcover1", "backcover2", "backcover3", "backcover4", "backcover5"];
let FRONT_END_FOLD_BONE = "frontendfold";
let FRONT_END_BONE = "frontend";
let KEPT_MATERIAL_NAME_HINTS = ["photo", "portrait", "inset", "picture", "detail", "custom", "plate"];
let ENDPAPER_NAME_HINTS = ["flyleaf", "innerspine"];
let FRONT_PAGES_NAME = "pages1";
let BACK_PAGES_NAME = "pages2";
let PAGES_CHAIN_GAIN_BASE = 1 / 1.04;
let SOFT_LIMIT_START_RAD = Math.PI * 40 / 180;
let SOFT_LIMIT_END_RAD = Math.PI * 50 / 180;
let PAGES2_TILT_FULL_RAD_DEFAULT = Math.PI / 2;
function spineUvScale(material) {
  if (material.spineArtThickness && material.spineArtThickness > 0) {
    return material.thickness / material.spineArtThickness;
  } else {
    return 1;
  }
}
function hasNameInAncestors(node, nameHint) {
  let needle = nameHint.toLowerCase();
  let cursor = node;
  while (cursor) {
    if (cursor.name.toLowerCase().includes(needle)) {
      return true;
    }
    cursor = cursor.parent;
  }
  return false;
}
function pagesSideOf(node) {
  let cursor = node;
  while (cursor) {
    let nodeName = cursor.name.trim().toLowerCase();
    if (nodeName === FRONT_PAGES_NAME) {
      return "front";
    }
    if (nodeName === BACK_PAGES_NAME) {
      return "back";
    }
    cursor = cursor.parent;
  }
  return null;
}
function findCurveMorphIndex(mesh) {
  let morphDictionary = mesh.morphTargetDictionary;
  if (!morphDictionary) {
    return -1;
  }
  if (morphDictionary.Curve !== undefined) {
    return morphDictionary.Curve;
  }
  let morphNames = Object.keys(morphDictionary);
  for (let e = 0; e < morphNames.length; e += 1) {
    let morphName = morphNames[e];
    if (morphName.toLowerCase() === "curve") {
      return morphDictionary[morphName];
    }
  }
  return -1;
}
function generateMorphNormals(geometry) {
  let morphPositions = geometry.morphAttributes.position;
  if (!morphPositions || morphPositions.length === 0 || geometry.morphAttributes.normal && geometry.morphAttributes.normal.length > 0) {
    return;
  }
  let indexAttribute = geometry.index;
  let positionAttribute = geometry.attributes.position;
  let vertexCount = positionAttribute.count;
  geometry.morphAttributes.normal = [];
  for (let morphIndex = 0; morphIndex < morphPositions.length; morphIndex += 1) {
    let morphTarget = morphPositions[morphIndex];
    let morphNormals = new Float32Array(vertexCount * 3);
    if (indexAttribute) {
      let accumulatedNormals = new Float32Array(vertexCount * 3);
      let vertexTriangleCounts = new Float32Array(vertexCount);
      let triangleCount = indexAttribute.count / 3;
      let vertexA = new THREE.Vector3();
      let vertexB = new THREE.Vector3();
      let vertexC = new THREE.Vector3();
      let edgeBC = new THREE.Vector3();
      let edgeBA = new THREE.Vector3();
      for (let i = 0; i < triangleCount; i += 1) {
        let indexA = indexAttribute.getX(i * 3);
        let indexB = indexAttribute.getX(i * 3 + 1);
        let indexC = indexAttribute.getX(i * 3 + 2);
        if (geometry.morphTargetsRelative) {
          vertexA.set(positionAttribute.getX(indexA) + morphTarget.getX(indexA), positionAttribute.getY(indexA) + morphTarget.getY(indexA), positionAttribute.getZ(indexA) + morphTarget.getZ(indexA));
          vertexB.set(positionAttribute.getX(indexB) + morphTarget.getX(indexB), positionAttribute.getY(indexB) + morphTarget.getY(indexB), positionAttribute.getZ(indexB) + morphTarget.getZ(indexB));
          vertexC.set(positionAttribute.getX(indexC) + morphTarget.getX(indexC), positionAttribute.getY(indexC) + morphTarget.getY(indexC), positionAttribute.getZ(indexC) + morphTarget.getZ(indexC));
        } else {
          vertexA.set(morphTarget.getX(indexA), morphTarget.getY(indexA), morphTarget.getZ(indexA));
          vertexB.set(morphTarget.getX(indexB), morphTarget.getY(indexB), morphTarget.getZ(indexB));
          vertexC.set(morphTarget.getX(indexC), morphTarget.getY(indexC), morphTarget.getZ(indexC));
        }
        edgeBC.subVectors(vertexC, vertexB);
        edgeBA.subVectors(vertexA, vertexB);
        edgeBC.cross(edgeBA);
        for (let vertexIndex of [indexA, indexB, indexC]) {
          accumulatedNormals[vertexIndex * 3] += edgeBC.x;
          accumulatedNormals[vertexIndex * 3 + 1] += edgeBC.y;
          accumulatedNormals[vertexIndex * 3 + 2] += edgeBC.z;
          vertexTriangleCounts[vertexIndex] += 1;
        }
      }
      for (let e = 0; e < vertexCount; e += 1) {
        let normalX = accumulatedNormals[e * 3];
        let normalY = accumulatedNormals[e * 3 + 1];
        let normalZ = accumulatedNormals[e * 3 + 2];
        let normalLength = Math.sqrt(normalX * normalX + normalY * normalY + normalZ * normalZ) || 1;
        morphNormals[e * 3] = normalX / normalLength;
        morphNormals[e * 3 + 1] = normalY / normalLength;
        morphNormals[e * 3 + 2] = normalZ / normalLength;
      }
    } else {
      let triangleTotal = vertexCount / 3;
      let facePointA = new THREE.Vector3();
      let facePointB = new THREE.Vector3();
      let facePointC = new THREE.Vector3();
      let faceEdgeCB = new THREE.Vector3();
      let faceEdgeAB = new THREE.Vector3();
      for (let i = 0; i < triangleTotal; i += 1) {
        let vertexIdxA = i * 3;
        let vertexIdxB = i * 3 + 1;
        let vertexIdxC = i * 3 + 2;
        if (geometry.morphTargetsRelative) {
          facePointA.set(positionAttribute.getX(vertexIdxA) + morphTarget.getX(vertexIdxA), positionAttribute.getY(vertexIdxA) + morphTarget.getY(vertexIdxA), positionAttribute.getZ(vertexIdxA) + morphTarget.getZ(vertexIdxA));
          facePointB.set(positionAttribute.getX(vertexIdxB) + morphTarget.getX(vertexIdxB), positionAttribute.getY(vertexIdxB) + morphTarget.getY(vertexIdxB), positionAttribute.getZ(vertexIdxB) + morphTarget.getZ(vertexIdxB));
          facePointC.set(positionAttribute.getX(vertexIdxC) + morphTarget.getX(vertexIdxC), positionAttribute.getY(vertexIdxC) + morphTarget.getY(vertexIdxC), positionAttribute.getZ(vertexIdxC) + morphTarget.getZ(vertexIdxC));
        } else {
          facePointA.set(morphTarget.getX(vertexIdxA), morphTarget.getY(vertexIdxA), morphTarget.getZ(vertexIdxA));
          facePointB.set(morphTarget.getX(vertexIdxB), morphTarget.getY(vertexIdxB), morphTarget.getZ(vertexIdxB));
          facePointC.set(morphTarget.getX(vertexIdxC), morphTarget.getY(vertexIdxC), morphTarget.getZ(vertexIdxC));
        }
        faceEdgeCB.subVectors(facePointC, facePointB);
        faceEdgeAB.subVectors(facePointA, facePointB);
        faceEdgeCB.cross(faceEdgeAB).normalize();
        morphNormals[vertexIdxA * 3] = morphNormals[vertexIdxB * 3] = morphNormals[vertexIdxC * 3] = faceEdgeCB.x;
        morphNormals[vertexIdxA * 3 + 1] = morphNormals[vertexIdxB * 3 + 1] = morphNormals[vertexIdxC * 3 + 1] = faceEdgeCB.y;
        morphNormals[vertexIdxA * 3 + 2] = morphNormals[vertexIdxB * 3 + 2] = morphNormals[vertexIdxC * 3 + 2] = faceEdgeCB.z;
      }
    }
    geometry.morphAttributes.normal.push(new THREE.Float32BufferAttribute(morphNormals, 3));
  }
  if (geometry.morphTargetsTexture) {
    geometry.morphTargetsTexture.dispose();
    geometry.morphTargetsTexture = null;
  }
}
function findNodeByName(root, targetName) {
  let stack = [root];
  while (stack.length > 0) {
    let node = stack.pop();
    if (node.name.toLowerCase() === targetName) {
      return node;
    }
    let children = node.children;
    for (let e = children.length - 1; e >= 0; e -= 1) {
      stack.push(children[e]);
    }
  }
  return null;
}
hub.BACK_COVER_FLAP_BACK_MAX_RAD;
let ed = null;
function normalizeName(name) {
  return name.toLowerCase().replace(/[\s._-]+/g, "");
}
function isKeptBlenderMaterial(material) {
  let userData = material.userData;
  if (userData?.keepBlenderMaterial === true) {
    return true;
  }
  let normalizedName = normalizeName(material.name ?? "");
  return !!normalizedName && KEPT_MATERIAL_NAME_HINTS.some(hint => normalizedName.includes(normalizeName(hint)));
}
let attachDracoLoader = loader => {
  let dracoLoader = new DRACOLoader();
  loader.setDRACOLoader(dracoLoader);
};
// Vendor change 11: one decoded model, shared by the shop's preflight and every book; a failure is kept for the page.
let bookModel;
function loadBookModel() {
  return bookModel ??= Promise.resolve().then(() => {
    let gltfLoader = new GLTFLoader();
    attachDracoLoader(gltfLoader);
    return gltfLoader.loadAsync(BOOK_MODEL_URL);
  });
}
let textureLoadQueue = [];
let activeTextureLoads = 0;
let textureQueueRetryTimer = null;
let textureFocusIndex = 0;
function pumpTextureQueue() {
  if (textureLoadQueue.length > 0 && (0, scrollVelocity.N)()) {
    if (textureQueueRetryTimer == null) {
      textureQueueRetryTimer = setTimeout(() => {
        textureQueueRetryTimer = null;
        pumpTextureQueue();
      }, 50);
    }
    return;
  }
  while (activeTextureLoads < 3 && textureLoadQueue.length > 0) {
    let nearestIndex = 0;
    for (let t = 1; t < textureLoadQueue.length; t += 1) {
      if (Math.abs(textureLoadQueue[t].index - textureFocusIndex) < Math.abs(textureLoadQueue[nearestIndex].index - textureFocusIndex)) {
        nearestIndex = t;
      }
    }
    let job = textureLoadQueue.splice(nearestIndex, 1)[0];
    if (job) {
      job.run();
    }
  }
}
let coverTextureCache = new Map();
let pendingTextureLoads = new Map();
let coverTextureRefCounts = new Map();
function retainCoverTexture(url) {
  coverTextureRefCounts.set(url, (coverTextureRefCounts.get(url) ?? 0) + 1);
}
function releaseCoverTexture(url) {
  let remaining = (coverTextureRefCounts.get(url) ?? 0) - 1;
  if (remaining > 0) {
    coverTextureRefCounts.set(url, remaining);
    return;
  }
  coverTextureRefCounts.delete(url);
  let texture = coverTextureCache.get(url);
  if (texture) {
    texture.dispose();
    coverTextureCache.delete(url);
  }
}
let textureUploadQueue = [];
let textureUploadFrameId = 0;
let textureUploadWaitStart = 0;
function drainTextureUploadQueue() {
  textureUploadFrameId = 0;
  if (textureUploadQueue.length === 0) {
    textureUploadWaitStart = 0;
    return;
  }
  if ((0, scrollVelocity.N)()) {
    textureUploadWaitStart = 0;
    textureUploadFrameId = requestAnimationFrame(drainTextureUploadQueue);
    return;
  }
  if (!hub.bookTexApplyAllowedRef.current) {
    let waitNow = performance.now();
    if (textureUploadWaitStart === 0) {
      textureUploadWaitStart = waitNow;
    }
    if (waitNow - textureUploadWaitStart < 50) {
      if (typeof requestAnimationFrame == "function") {
        textureUploadFrameId = requestAnimationFrame(drainTextureUploadQueue);
      }
      return;
    }
  }
  textureUploadWaitStart = 0;
  let frameStart = performance.now();
  let appliedCount = 0;
  do {
    let task = textureUploadQueue.shift();
    if (task) {
      task();
      appliedCount += 1;
    }
  } while (textureUploadQueue.length > 0 && performance.now() - frameStart < 6);
  if (appliedCount > 0) {
    hub.bookTexAppliedNonceRef.current += 1;
  }
  if (textureUploadQueue.length > 0 && typeof requestAnimationFrame == "function") {
    textureUploadFrameId = requestAnimationFrame(drainTextureUploadQueue);
  }
}
let queuedTextureUuids = new Set();
function queueTextureUploads(renderer, textures) {
  for (let texture of textures) {
    if (!!texture && !queuedTextureUuids.has(texture.uuid)) {
      queuedTextureUuids.add(texture.uuid);
      enqueueTextureUpload(() => renderer.initTexture(texture));
    }
  }
}
function enqueueTextureUpload(task) {
  textureUploadQueue.push(task);
  if (!textureUploadFrameId && typeof requestAnimationFrame == "function") {
    textureUploadFrameId = requestAnimationFrame(drainTextureUploadQueue);
  }
}
function loadCoverTexture(url, renderer, onLoad, index = 0, anisotropy) {
  let coverLimit = (0, sceneFlags.f)().covers;
  if (coverLimit != null && index >= coverLimit) {
    return;
  }
  let cached = coverTextureCache.get(url);
  if (cached) {
    onLoad(cached);
    return;
  }
  let pending = pendingTextureLoads.get(url);
  if (pending) {
    pending.callbacks.push(onLoad);
  } else {
    pendingTextureLoads.set(url, {
      callbacks: [onLoad]
    });
    textureLoadQueue.push({
      run: () => {
        activeTextureLoads += 1;
        (0, ktx2.w)(renderer).load(url, loadedTexture => {
          loadedTexture.colorSpace = THREE.NoColorSpace;
          loadedTexture.minFilter = THREE.LinearMipmapLinearFilter;
          loadedTexture.magFilter = THREE.LinearFilter;
          loadedTexture.anisotropy = anisotropy ?? Math.min(16, Math.max(1, renderer.capabilities.getMaxAnisotropy()));
          loadedTexture.needsUpdate = true;
          enqueueTextureUpload(() => {
            try {
              renderer.initTexture(loadedTexture);
            } catch {}
            coverTextureCache.set(url, loadedTexture);
            let waiting = pendingTextureLoads.get(url);
            pendingTextureLoads.delete(url);
            if (waiting) {
              for (let callback of waiting.callbacks) {
                callback(loadedTexture);
              }
            }
          });
          activeTextureLoads -= 1;
          pumpTextureQueue();
        }, undefined, () => {
          pendingTextureLoads.delete(url);
          activeTextureLoads -= 1;
          pumpTextureQueue();
        });
      },
      index: index
    });
    pumpTextureQueue();
  }
}
let COVER_BONE_PREVIEW_MAX_RAD_DEFAULT = Math.PI * 80 / 180;
let COVER_CHAIN_WEIGHT_SUM = (1 - 0.8 ** FRONT_COVER_CHAIN_BONES.length) / 0.19999999999999996;
let AXIS_VECTORS = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1)
};
let COVER_BONE_PREVIEW_MODES = [{
  label: "X",
  sub: "rest×open · local X",
  axis: "x",
  premultiply: false
}, {
  label: "Y",
  sub: "rest×open · local Y",
  axis: "y",
  premultiply: false
}, {
  label: "Z",
  sub: "rest×open · local Z",
  axis: "z",
  premultiply: false
}, {
  label: "PX",
  sub: "open×rest · local X",
  axis: "x",
  premultiply: true
}, {
  label: "PY",
  sub: "open×rest · local Y",
  axis: "y",
  premultiply: true
}, {
  label: "PZ",
  sub: "open×rest · local Z",
  axis: "z",
  premultiply: true
}];
function coverSwingSoftLimitScale(swingRad) {
  let clampedSwing = Math.max(0, swingRad);
  if (clampedSwing <= SOFT_LIMIT_START_RAD) {
    return 1;
  } else if (clampedSwing >= SOFT_LIMIT_END_RAD) {
    return SOFT_LIMIT_START_RAD / Math.max(1e-8, clampedSwing);
  } else {
    return (SOFT_LIMIT_START_RAD + (SOFT_LIMIT_END_RAD - clampedSwing) / (SOFT_LIMIT_END_RAD - SOFT_LIMIT_START_RAD) * (clampedSwing - SOFT_LIMIT_START_RAD)) / Math.max(1e-8, clampedSwing);
  }
}
function applyOpenRotation(bone, restQuat, angle, axis, premultiply, scratchQuat) {
  scratchQuat.setFromAxisAngle(axis, angle);
  bone.quaternion.copy(restQuat);
  if (premultiply) {
    bone.quaternion.premultiply(scratchQuat);
  } else {
    bone.quaternion.multiply(scratchQuat);
  }
}
function applyClothUniforms(uniforms, cloth) {
  uniforms.clothGloss.value = cloth.gloss;
  uniforms.clothSheen.value = cloth.sheen;
  uniforms.clothSheenRough.value = cloth.sheenRough;
  uniforms.clothWrap.value = cloth.wrap;
  uniforms.clothWeave.value = cloth.weave;
  uniforms.clothFibre.value = cloth.fibre;
}
const REFERENCE_BOOK_THICKNESS = 3.374;
const BookMesh = ({
  config,
  pageCount,
  pageColor,
  tintedLeaves,
  pageImages,
  stackThicknessPct,
  buildStaticPageStack = true,
  staticStackCenterSpread = false,
  wireframe = false,
  position = [0, -1.7, -36],
  rotation = [-0.5, 0.35, 0.15],
  bookRotationX,
  bookRotationY,
  onLoaded,
  deferTextures = false,
  bookTexPriority = 0,
  onCoverApplied,
  onCoverLoaded,
  deferLoadReady = true,
  deferApplyReady = true,
  coverResident = true,
  opacity = 1,
  skipBookRotation = false,
  frontCoverOpenRad = 0,
  frontCoverOpenRadRef,
  frontCoverHoverRadRef,
  backCoverOpenRadRef,
  invertBackCoverOpenDirection = false,
  spineTiltRadRef,
  spineTiltAxis,
  readingSpinYawRadRef,
  readingSpinPitchRadRef,
  coverBoneOpenAxis = "y",
  coverBoneOpenLocalAxis,
  backCoverBoneOpenAxis,
  backCoverBoneOpenLocalAxis,
  backCoverBoneOpenPremultiplyOpen,
  backCoverOpenAngleSign = 1,
  coverBoneOpenPremultiplyOpen = true,
  coverBonePreview = false,
  coverBonePreviewMaxRad = COVER_BONE_PREVIEW_MAX_RAD_DEFAULT,
  coverBonePreviewSpeed = 1.1,
  coverBonePreviewCycle = false,
  coverBonePreviewCycleIntervalSec = 2.2,
  pageStackCoupleToCovers = true,
  drivePages2FromBackCover = true,
  drivePages1RotationFromFrontCoverBone = false,
  drivePages2RotationFromBackCoverBone = false,
  pages2BackCoverEulerYFullRad,
  pages2TiltFullRad,
  pages2TiltLocalAxis = [0, 1, 0],
  pages2CurveFromFrontCover = false,
  pages2TiltBackCoverGain = 1,
  coverDiagnosticsHudVisible = false,
  coverDiagnosticsSnapshotOutRef,
  lookInsideOpenProgressRef,
  onPages2HostForLookInside,
  lookInsidePortalMounted = false,
  shelfPointerDown = false,
  coverFlapStackCoupleRef
}) => {
  let bookGroupRef = useRef(null);
  let scaledBookGroupRef = useRef(null);
  let coverPreviewStepRef = useRef(0);
  let frontFlapOpenProgressRef = useRef(0);
  let backFlapOpenProgressRef = useRef(0);
  let [pages2Host, setPages2Host] = useState(null);
  let [coverDevPanelOpen, setCoverDevPanelOpen] = useState(false);
  let [devShelfFlapGainPct, setDevShelfFlapGainPct] = useState(220);
  let [devShelfFlapMaxDeg, setDevShelfFlapMaxDeg] = useState(Math.round(hub.COVER_FLAP_OPEN_MAX_RAD * 180 / Math.PI));
  let [devPageFanAxis, setDevPageFanAxis] = useState("y");
  let [coverPreviewLabel, setCoverPreviewLabel] = useState(() => ({
    label: COVER_BONE_PREVIEW_MODES[0].label,
    sub: COVER_BONE_PREVIEW_MODES[0].sub
  }));
  let devPanelShellRef = useRef(null);
  let devPanelRootRef = useRef(null);
  let devPanelHostRef = useRef(null);
  let [devCoverDrag, setDevCoverDrag] = useState({
    x: 0,
    y: 0
  });
  let devCoverDragRef = useRef(devCoverDrag);
  devCoverDragRef.current = devCoverDrag;
  let devDragStartRef = useRef(null);
  let handleDevDragMove = useCallback(e => {
    let t = devDragStartRef.current;
    if (t) {
      setDevCoverDrag({
        x: t.origX + (e.clientX - t.startX),
        y: t.origY + (e.clientY - t.startY)
      });
    }
  }, []);
  let handleDevDragEnd = useCallback(() => {
    devDragStartRef.current = null;
    window.removeEventListener("pointermove", handleDevDragMove);
    window.removeEventListener("pointerup", handleDevDragEnd);
    window.removeEventListener("pointercancel", handleDevDragEnd);
  }, [handleDevDragMove]);
  let handleDevDragStart = useCallback(e => {
    if (e.button !== 0) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    let t = devCoverDragRef.current;
    devDragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: t.x,
      origY: t.y
    };
    window.addEventListener("pointermove", handleDevDragMove);
    window.addEventListener("pointerup", handleDevDragEnd);
    window.addEventListener("pointercancel", handleDevDragEnd);
  }, [handleDevDragMove, handleDevDragEnd]);
  useEffect(() => {
    if (!coverDevPanelOpen) {
      setDevCoverDrag({
        x: 0,
        y: 0
      });
    }
  }, [coverDevPanelOpen]);
  useEffect(() => {
    if (!coverDevPanelOpen) {
      return;
    }
    let e = hub.coverShelfFlapInteractionTuneRef.current;
    setDevShelfFlapGainPct(Math.round(e.gainMul * 100));
    setDevShelfFlapMaxDeg(Math.round(e.maxOpenRad * 180 / Math.PI * 10) / 10);
  }, [coverDevPanelOpen]);
  let bookGltf = use(loadBookModel());
  let isRigged = useMemo(() => {
    var e;
    let t;
    e = bookGltf.scene;
    t = false;
    e.traverse(e => {
      if (e.isSkinnedMesh) {
        t = true;
      }
    });
    return t;
  }, [bookGltf]);
  let {
    riggedScene,
    riggedModelNodes
  } = useMemo(() => {
    let e = new Set();
    if (!isRigged) {
      return {
        riggedScene: null,
        riggedModelNodes: e
      };
    }
    let t = clone(bookGltf.scene);
    t.traverse(t => e.add(t));
    return {
      riggedScene: t,
      riggedModelNodes: e
    };
  }, [bookGltf, isRigged]);
  let unmountDevPanel = useCallback(() => {
    devPanelRootRef.current?.unmount();
    devPanelRootRef.current = null;
    let e = devPanelHostRef.current;
    if (e?.parentNode) {
      e.parentNode.removeChild(e);
    }
    devPanelHostRef.current = null;
  }, []);
  useLayoutEffect(() => {
    if (typeof document !== "undefined") {
      if (!coverDevPanelOpen || !isRigged || !riggedScene) {
        unmountDevPanel();
        return;
      }
      if (!devPanelHostRef.current) {
        let e = document.createElement("div");
        e.setAttribute("data-book-dev-cover-stack-panel", "");
        document.body.appendChild(e);
        devPanelHostRef.current = e;
        devPanelRootRef.current = createRoot(e);
      }
      devPanelRootRef.current.render(jsx(devCoverStackPanel.f, {
        shellRef: devPanelShellRef,
        devCoverDrag: devCoverDrag,
        onDragHandlePointerDown: handleDevDragStart,
        bookPageStackFanMode: "off",
        devShelfFlapGainPct: devShelfFlapGainPct,
        setDevShelfFlapGainPct: setDevShelfFlapGainPct,
        devShelfFlapMaxDeg: devShelfFlapMaxDeg,
        setDevShelfFlapMaxDeg: setDevShelfFlapMaxDeg,
        devPageFanAxis: devPageFanAxis,
        setDevPageFanAxis: setDevPageFanAxis
      }));
    }
  }, [devCoverDrag, coverDevPanelOpen, devPageFanAxis, devShelfFlapGainPct, devShelfFlapMaxDeg, unmountDevPanel, handleDevDragStart, isRigged, riggedScene]);
  useLayoutEffect(() => () => unmountDevPanel(), [unmountDevPanel]);
  let mergedStaticGeometry = useMemo(() => isRigged ? null : function (e) {
    let t = e.getObjectByName("book") ?? e;
    let A = [];
    t.traverse(e => {
      if (e.isMesh) {
        A.push(e);
      }
    });
    if (A.length === 0) {
      return null;
    }
    t.updateMatrixWorld(true);
    let a = A.map(e => {
      let t = e.geometry.clone();
      t.applyMatrix4(e.matrixWorld);
      return t;
    });
    if (a.length === 1) {
      return a[0];
    } else {
      return mergeGeometries(a) ?? a[0];
    }
  }(bookGltf.scene), [bookGltf, isRigged]);
  let bonesByName = useMemo(() => {
    let e;
    if (riggedScene) {
      e = new Map();
      riggedScene.traverse(t => {
        if (t.isBone) {
          e.set(t.name, t);
        }
      });
      return e;
    } else {
      return new Map();
    }
  }, [riggedScene]);
  let frontCoverBindQuatsRef = useRef(new Map());
  let frontEndFoldBindQuatRef = useRef(null);
  let pagesMeshesRef = useRef([]);
  let interiorStackMeshesRef = useRef([]);
  let endpaperOriginalMapsRef = useRef(new Map());
  let interiorStackMaterialInfoRef = useRef(new Map());
  let endpaperMeshEntriesRef = useRef([]);
  let t8 = useRef([]);
  let backCoverBindQuatRef = useRef(null);
  let spineBindQuatRef = useRef(null);
  let spineTiltAxisVecRef = useRef(new THREE.Vector3());
  let backCoverBindEulerZRef = useRef(0);
  let frontCoverBindEulerZRef = useRef(0);
  let frontCoverBindEulersRef = useRef(new Map());
  let backCoverBindQuatsRef = useRef(new Map());
  let backCoverBindEulersRef = useRef(new Map());
  let coverAxisVecRef = useRef(new THREE.Vector3());
  let backCoverAxisVecRef = useRef(new THREE.Vector3());
  let boneOpenQuatRef = useRef(new THREE.Quaternion());
  let pages1Ref = useRef(null);
  let pages1RestQuatRef = useRef(new THREE.Quaternion());
  let pages1RestQuatSpareRef = useRef(new THREE.Quaternion());
  let pages1MeshRef = useRef(null);
  let pages1RestEulerRef = useRef({
    x: 0,
    y: 0,
    z: 0,
    order: "XYZ"
  });
  let pages1EulerKeyRef = useRef(null);
  let pages1SpringYawRef = useRef(null);
  let pages1SpringVelocityRef = useRef(0);
  let pages1FollowRef = useRef(0);
  let AI = useRef(-1);
  let pages2SpringYawRef = useRef(null);
  let pages2SpringVelocityRef = useRef(0);
  let pages2FollowRef = useRef(0);
  let AB = useRef(-1);
  let bookNodeRef = useRef(null);
  let crashStripsRef = useRef([]);
  let bookNodeBindQuatRef = useRef(new THREE.Quaternion());
  let readingSpinQuatRef = useRef(new THREE.Quaternion());
  let readingSpinAxisRef = useRef(new THREE.Vector3());
  let parentInverseQuatRef = useRef(new THREE.Quaternion());
  let pages2Ref = useRef(null);
  let pages2RestQuatRef = useRef(new THREE.Quaternion());
  let pages2EulerCopyRef = useRef(new THREE.Euler());
  let pages2RestEulerRef = useRef({
    x: 0,
    y: 0,
    z: 0,
    order: "XYZ"
  });
  let pages2EulerKeyRef = useRef(null);
  let pages2CurveMeshesRef = useRef([]);
  let pages1CurveMeshesRef = useRef([]);
  let localDiagnosticsRef = useRef(null);
  let diagnosticsSnapshotRef = coverDiagnosticsSnapshotOutRef ?? localDiagnosticsRef;
  useLayoutEffect(() => {
    if (!isRigged || !riggedScene) {
      return;
    }
    riggedScene.updateMatrixWorld(true);
    frontCoverBindQuatsRef.current.clear();
    FRONT_COVER_CHAIN_BONES.forEach(e => {
      let t = bonesByName.get(e);
      if (t) {
        frontCoverBindQuatsRef.current.set(e, getPressBindQuat(t).clone());
      }
    });
    frontCoverBindEulersRef.current.clear();
    FRONT_COVER_CHAIN_BONES.forEach(e => {
      let t = frontCoverBindQuatsRef.current.get(e);
      let A = bonesByName.get(e);
      if (t && A) {
        rotationScratchEuler.setFromQuaternion(t, A.rotation.order);
        frontCoverBindEulersRef.current.set(e, {
          x: rotationScratchEuler.x,
          y: rotationScratchEuler.y,
          z: rotationScratchEuler.z
        });
      }
    });
    let endFoldBone = bonesByName.get(FRONT_END_FOLD_BONE);
    if (endFoldBone) {
      frontEndFoldBindQuatRef.current = getPressBindQuat(endFoldBone).clone();
    }
    let backCoverBone = bonesByName.get(BACK_COVER_BONE);
    backCoverBindQuatsRef.current.clear();
    BACK_COVER_CHAIN_BONES.forEach(e => {
      let t = bonesByName.get(e);
      if (t) {
        backCoverBindQuatsRef.current.set(e, getPressBindQuat(t).clone());
      }
    });
    backCoverBindEulersRef.current.clear();
    BACK_COVER_CHAIN_BONES.forEach(e => {
      let t = backCoverBindQuatsRef.current.get(e);
      let A = bonesByName.get(e);
      if (t && A) {
        rotationScratchEuler.setFromQuaternion(t, A.rotation.order);
        backCoverBindEulersRef.current.set(e, {
          x: rotationScratchEuler.x,
          y: rotationScratchEuler.y,
          z: rotationScratchEuler.z
        });
      }
    });
    if (backCoverBone) {
      backCoverBindQuatRef.current = getPressBindQuat(backCoverBone).clone();
      rotationScratchEuler.setFromQuaternion(backCoverBindQuatRef.current, backCoverBone.rotation.order);
      backCoverBindEulerZRef.current = rotationScratchEuler.z;
    }
    let frontCoverBone = bonesByName.get(FRONT_COVER_BONE);
    if (frontCoverBone) {
      rotationScratchEuler.setFromQuaternion(getPressBindQuat(frontCoverBone), frontCoverBone.rotation.order);
      frontCoverBindEulerZRef.current = rotationScratchEuler.z;
    }
    let spineBone = bonesByName.get(SPINE_BONE);
    spineBindQuatRef.current = spineBone ? getPressBindQuat(spineBone).clone() : null;
  }, [isRigged, riggedScene, bonesByName]);
  useLayoutEffect(() => {
    if (!isRigged || !riggedScene) {
      return;
    }
    let thicknessScale = config.material.thickness / 3.374;
    [FRONT_COVER_BONE, BACK_COVER_BONE].forEach(e => {
      let A = bonesByName.get(e);
      if (!A) {
        return;
      }
      let a = A.userData;
      if (a.coverBoneBindX === undefined) {
        a.coverBoneBindX = A.position.x;
      }
      A.position.x = a.coverBoneBindX * thicknessScale;
      A.updateMatrix();
    });
    let neutralBone = bonesByName.get("neutral_bone");
    if (neutralBone) {
      let neutralUserData = neutralBone.userData;
      if (neutralUserData.neutralBindScaleX === undefined) {
        neutralUserData.neutralBindScaleX = neutralBone.scale.x;
      }
      neutralBone.scale.x = neutralUserData.neutralBindScaleX * thicknessScale;
      neutralBone.updateMatrix();
    }
    riggedScene.traverse(e => {
      let A = e.name.toLowerCase();
      if (!A.includes("innerspine") && !A.includes("crash")) {
        return;
      }
      let a = e.userData;
      if (a.spineExtraBindScaleX === undefined) {
        a.spineExtraBindScaleX = e.scale.x;
      }
      e.scale.x = a.spineExtraBindScaleX * thicknessScale;
      e.updateMatrix();
    });
  }, [isRigged, riggedScene, bonesByName, config.material.thickness]);
  useLayoutEffect(() => {}, [isRigged, riggedScene]);
  useLayoutEffect(() => {}, [riggedScene]);
  useEffect(() => {
    let e = e => {
      let t = e.target;
      let A = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.key === "/" || e.code === "Slash" || e.code === "NumpadDivide") && !A) {
        e.preventDefault();
      }
    };
    window.addEventListener("keydown", e);
    return () => {
      window.removeEventListener("keydown", e);
    };
  }, []);
  useEffect(() => {
    if (isRigged ? riggedScene : mergedStaticGeometry) {
      onLoaded?.();
    }
  }, [isRigged, riggedScene, mergedStaticGeometry, onLoaded]);
  let coverTextureUrls = useMemo(() => ({
    diffuseMapBase: (0, sharedTextureUrls.K)("shared_diffuse_overlay"),
    diffuseMapCustom: (0, sharedTextureUrls.K)(config.material.diffuseMapCustom),
    bumpMapBase: (0, sharedTextureUrls.K)(config.material.bumpMapBase),
    bumpMapCustom: (0, sharedTextureUrls.K)(config.material.bumpMapCustom),
    foilMap: (0, sharedTextureUrls.K)(config.material.foilMap),
    glossMap: config.material.glossMap ? (0, sharedTextureUrls.K)(config.material.glossMap) : (0, sharedTextureUrls.K)("shared_diffuse_none"),
    glitterMap: (0, sharedTextureUrls.K)("shared_glitter")
  }), [config.material.diffuseMapCustom, config.material.bumpMapBase, config.material.bumpMapCustom, config.material.foilMap, config.material.glossMap]);
  let noDiffuseTextureUrl = (0, sharedTextureUrls.K)("shared_diffuse_none");
  let activeTextureUrls = useMemo(() => deferTextures ? {
    ...coverTextureUrls,
    diffuseMapCustom: noDiffuseTextureUrl,
    bumpMapCustom: noDiffuseTextureUrl,
    foilMap: noDiffuseTextureUrl
  } : coverTextureUrls, [deferTextures, coverTextureUrls, noDiffuseTextureUrl]);
  let {
    gl
  } = useThree();
  let configureKtx2Loader = useCallback(e => {
    e.setTranscoderPath("/basis/");
    (0, ktx2.w)(gl);
  }, [gl]);
  let textureSlotNames = useMemo(() => Object.keys(activeTextureUrls), [activeTextureUrls]);
  let textureUrlList = useMemo(() => Object.values(activeTextureUrls), [activeTextureUrls]);
  let loadedTextures = useLoader(ktx2.R, textureUrlList, configureKtx2Loader);
  let texturesBySlot = useMemo(() => {
    let e = {};
    textureSlotNames.forEach((t, A) => {
      e[t] = loadedTextures[A];
    });
    return e;
  }, [textureSlotNames, loadedTextures]);
  useLayoutEffect(() => {
    let maxAnisotropy = Math.min(16, Math.max(1, gl.capabilities.getMaxAnisotropy()));
    let detailAnisotropy = Math.min(4, maxAnisotropy);
    Object.values(texturesBySlot).forEach(t => {
      if (t) {
        t.colorSpace = THREE.NoColorSpace;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.magFilter = THREE.LinearFilter;
        t.anisotropy = maxAnisotropy;
      }
    });
    for (let A of ["bumpMapBase", "bumpMapCustom", "foilMap", "glossMap", "glitterMap"]) {
      let e = texturesBySlot[A];
      if (e) {
        e.anisotropy = detailAnisotropy;
      }
    }
    queueTextureUploads(gl, Object.values(texturesBySlot));
  }, [texturesBySlot, gl]);
  let blankPageTexture = useMemo(() => {
    let e = new THREE.DataTexture(new Uint8Array([248, 244, 234, 255]), 1, 1, THREE.RGBAFormat);
    e.needsUpdate = true;
    return e;
  }, []);
  let paperBumpTexture = useLoader(ktx2.R, (0, sharedTextureUrls.K)("shared_bump_paper"), configureKtx2Loader);
  useEffect(() => {
    if (paperBumpTexture) {
      paperBumpTexture.colorSpace = THREE.NoColorSpace;
      paperBumpTexture.wrapS = THREE.RepeatWrapping;
      paperBumpTexture.wrapT = THREE.RepeatWrapping;
      paperBumpTexture.needsUpdate = true;
      queueTextureUploads(gl, [paperBumpTexture]);
    }
  }, [paperBumpTexture, gl]);
  let hasNoCustomDiffuse = config.material.diffuseMapCustom === "shared_diffuse_none";
  let bookMaterial = useMemo(() => {
    let clothTuning;
    let materialConfig = config.material;
    return new THREE.ShaderMaterial({
      vertexShader: bookVertexShaders.C,
      fragmentShader: bookFragmentShader.f,
      uniforms: {
        specular: {
          value: new THREE.Color(16777215)
        },
        shininess: {
          value: materialConfig.shininess
        },
        reflectiveness: {
          value: materialConfig.reflectiveness
        },
        diffuseMapBase: {
          value: texturesBySlot.diffuseMapBase
        },
        diffuseMapCustom: {
          value: texturesBySlot.diffuseMapCustom
        },
        diffuseBaseColor: {
          value: new THREE.Vector3().fromArray(materialConfig.diffuseBaseColor)
        },
        uDiffuseReady: {
          value: deferTextures || hasNoCustomDiffuse ? 0 : 1
        },
        bumpMapBase: {
          value: texturesBySlot.bumpMapBase
        },
        bumpMapCustom: {
          value: texturesBySlot.bumpMapCustom
        },
        bumpScaleBase: {
          value: materialConfig.bumpScaleBase
        },
        bumpScaleCustom: {
          value: materialConfig.bumpScaleCustom
        },
        uSpineUvScale: {
          value: spineUvScale(materialConfig)
        },
        foilMap: {
          value: texturesBySlot.foilMap
        },
        foilDetail: {
          value: materialConfig.foilDetail
        },
        foilOffset: {
          value: materialConfig.foilOffset ?? 0
        },
        foilSilver: {
          value: materialConfig.foilSilver ?? 0
        },
        ...{
          clothGloss: {
            value: (clothTuning = (0, clothParams.f)(materialConfig)).gloss
          },
          clothSheen: {
            value: clothTuning.sheen
          },
          clothSheenRough: {
            value: clothTuning.sheenRough
          },
          clothWrap: {
            value: clothTuning.wrap
          },
          clothWeave: {
            value: clothTuning.weave
          },
          clothFibre: {
            value: clothTuning.fibre
          }
        },
        foilEmissive: {
          value: 0
        },
        foilOpacity: {
          value: materialConfig.foilOpacity
        },
        foilSpecular: {
          value: materialConfig.foilSpecular
        },
        glossMap: {
          value: texturesBySlot.glossMap
        },
        glossEmissive: {
          value: 0
        },
        glossOpacity: {
          value: materialConfig.glossOpacity || 0
        },
        glossSpecular: {
          value: materialConfig.glossSpecular || 0
        },
        glitterMap: {
          value: texturesBySlot.glitterMap
        },
        glitterEmissive: {
          value: 0
        },
        glitterOpacity: {
          value: materialConfig.glitterOpacity || 0
        },
        glitterSpecular: {
          value: 0
        },
        uPageDiffuseMap: {
          value: blankPageTexture
        },
        uCoverWipe: {
          value: 0
        },
        uCoverWipeTime: {
          value: 0
        },
        uCoverWipeThickFrom: {
          value: 0
        },
        uCoverWipeThickTo: {
          value: 0
        },
        diffuseMapCustom2: {
          value: texturesBySlot.diffuseMapCustom
        },
        bumpMapCustom2: {
          value: texturesBySlot.bumpMapCustom
        },
        foilMap2: {
          value: texturesBySlot.foilMap
        },
        foilOpacity2: {
          value: 0
        },
        foilSpecular2: {
          value: 0
        },
        foilDetail2: {
          value: 2
        },
        bumpScaleBase2: {
          value: 0.03
        },
        bumpScaleCustom2: {
          value: 0.15
        },
        uOpacity: {
          value: opacity
        },
        uBookBlinnSpecSpread: {
          value: hub.BOOK_BLINN_SPECULAR_SOFTEN_SPREAD
        },
        uHologramIntensity: {
          value: 0
        },
        uHologramTime: {
          value: 0
        },
        uHologramMouse: {
          value: new THREE.Vector2(0, 0)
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
          value: new THREE.Vector3(0.004, 0.015, 0.087)
        },
        uRadioIntensity: {
          value: 0
        },
        uRadioTime: {
          value: 0
        },
        uRadioRingFreq: {
          value: 26
        },
        uRadioRingSpeed: {
          value: 1.1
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
          value: new THREE.Vector2(0.78, 0.72)
        },
        uRadioTint: {
          value: new THREE.Vector3(0.02, 0.06, 0.09)
        },
        ...THREE.UniformsLib.lights
      },
      lights: true,
      defines: {
        USE_UV: ""
      },
      extensions: SHADER_EXTENSIONS,
      onBeforeCompile: phongShader => {
        let phongChunk = THREE.ShaderChunk.lights_phong_pars_fragment;
        let directSpecularPattern = /([\t ]*)reflectedLight\.directSpecular \+= irradiance \* BRDF_BlinnPhong\( directLight\.direction, geometryViewDir, geometryNormal, material\.specularColor, material\.specularShininess \) \* material\.specularStrength;/;
        if (!directSpecularPattern.test(phongChunk)) {
          return;
        }
        let patchedPhongChunk = phongChunk.replace(directSpecularPattern, "$1reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess / max( 1.0, 1.0 + uBookBlinnSpecSpread ) ) * material.specularStrength;");
        let phongIncludePattern = /#include\s+<lights_phong_pars_fragment>[^\n]*/;
        if (phongIncludePattern.test(phongShader.fragmentShader)) {
          phongShader.fragmentShader = phongShader.fragmentShader.replace(phongIncludePattern, patchedPhongChunk);
        }
      }
    });
  }, [texturesBySlot, blankPageTexture]);
  useEffect(() => {
    bookMaterial.uniforms.uSpineUvScale.value = spineUvScale(config.material);
  }, [bookMaterial, config.material.thickness, config.material.spineArtThickness]);
  useLayoutEffect(() => {
    if (!riggedScene || !isRigged) {
      return;
    }
    let coverUniforms = bookMaterial.uniforms;
    let crashMeshes = [];
    riggedScene.traverse(A => {
      if (A.name.toLowerCase().includes("crash")) {
        if (A.isMesh) {
          crashMeshes.push(A);
          A.castShadow = true;
          A.receiveShadow = true;
          A.material = new THREE.ShaderMaterial({
            vertexShader: `
          #include <common>
          #include <shadowmap_pars_vertex>
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPosition;
          void main() {
            /* Flipped exactly as the cover's VertexShader does (mesh uv -> book atlas). Unflipped, the strip samples the
             * mirror of the cloth patch near the bottom of the sheet, which is just cover art. */
            vUv = vec2(uv.x, 1.0 - uv.y);
            vec3 transformed = vec3(position);
            /* NO PER-VERTEX ARC HERE, and it cannot be added as-is — the geometry has nowhere to bend.
             *
             * The strip is an extrusion with only its two END rings: 2940 vertices but just 20 distinct Z values, all
             * inside -11.68..-11.59 and 11.59..11.68 (a bevel at each cap). There is not one vertex along the middle of
             * its length, so a profile like 1 - t*t evaluates to ~0 at EVERY vertex. A taper written against that
             * subtracted the whole offset everywhere and the crash stopped pushing out at all, with no bend to show for
             * it — both symptoms of the same thing.
             *
             * Bending it needs the geometry re-tessellated along Z first (interior rings to displace). Until then the
             * push stays a rigid offset; see CRASH_OPEN_SLIDE_FRAC.
             * (NO BACKTICKS in here: this is inside a JS template literal and one would end the string.) */
            vec3 objectNormal = vec3(normal);
            vec3 transformedNormal = normalMatrix * objectNormal;
            vNormal = normalize(transformedNormal);
            vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
            vViewPosition = -mvPosition.xyz;
            gl_Position = projectionMatrix * mvPosition;
            #include <worldpos_vertex>
            #include <shadowmap_vertex>
          }
        `,
            fragmentShader: `
          uniform sampler2D diffuseMapBase;
          uniform sampler2D diffuseMapCustom;
          uniform vec3 diffuseBaseColor;
          uniform float uDiffuseReady;
          varying vec2 vUv;
          varying vec3 vNormal;
          #include <common>
          #include <packing>
          #include <bsdfs>
          #include <lights_pars_begin>
          #include <lights_lambert_pars_fragment>
          #include <shadowmap_pars_fragment>
          ${occlusionLightChunk.f}
          float crashOverlay(float base, float blend) {
            return base < 0.5 ? 2.0 * base * blend : 1.0 - 2.0 * (1.0 - base) * (1.0 - blend);
          }
          void main() {
            /* Same sample as the cover: the shared paper-grain base overlaid with this book's diffuse. */
            vec3 tex = texture2D(diffuseMapCustom, vUv).rgb;
            vec3 base = texture2D(diffuseMapBase, vUv).rgb;
            vec3 weave = vec3(crashOverlay(base.r, tex.r), crashOverlay(base.g, tex.g), crashOverlay(base.b, tex.b));
            vec4 diffuseColor = vec4(uDiffuseReady < 0.5 ? diffuseBaseColor : weave, 1.0);
            float specularStrength = 0.0;
            vec3 normal = normalize(vNormal);
            ReflectedLight reflectedLight = ReflectedLight(vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0));
            #include <lights_lambert_fragment>
            #include <lights_fragment_begin>
            #include <lights_fragment_end>
            vec3 lit = reflectedLight.indirectDiffuse * 0.800 + reflectedLight.directDiffuse * 0.850;
            lit *= mix(vec3(1.0), occlusionLightHue(), 0.350);
            gl_FragColor = vec4(lit, 1.0);
          }
        `,
            uniforms: {
              diffuseMapBase: coverUniforms.diffuseMapBase,
              diffuseMapCustom: coverUniforms.diffuseMapCustom,
              diffuseBaseColor: coverUniforms.diffuseBaseColor,
              uDiffuseReady: coverUniforms.uDiffuseReady,
              ...THREE.UniformsLib.lights
            },
            lights: true
          });
        }
      }
    });
    crashStripsRef.current = crashMeshes.map(e => {
      e.geometry.computeBoundingBox();
      let crashBounds = e.geometry.boundingBox;
      let crashWidthX = crashBounds ? Math.abs(crashBounds.max.x - crashBounds.min.x) * Math.abs(e.scale.x || 1) : 0;
      return {
        mesh: e,
        bind: e.position.clone(),
        widthX: crashWidthX
      };
    });
    return () => {
      crashStripsRef.current = [];
    };
  }, [isRigged, riggedScene, bookMaterial]);
  useEffect(() => {
    let coverMaterialConfig = config.material;
    let materialUniforms = bookMaterial.uniforms;
    materialUniforms.shininess.value = coverMaterialConfig.shininess;
    materialUniforms.reflectiveness.value = coverMaterialConfig.reflectiveness;
    materialUniforms.diffuseBaseColor.value.fromArray(coverMaterialConfig.diffuseBaseColor);
    materialUniforms.bumpScaleBase.value = coverMaterialConfig.bumpScaleBase;
    materialUniforms.bumpScaleCustom.value = coverMaterialConfig.bumpScaleCustom;
    materialUniforms.foilDetail.value = coverMaterialConfig.foilDetail;
    materialUniforms.foilOffset.value = coverMaterialConfig.foilOffset ?? 0;
    materialUniforms.foilSilver.value = coverMaterialConfig.foilSilver ?? 0;
    materialUniforms.foilOpacity.value = coverMaterialConfig.foilOpacity;
    materialUniforms.foilSpecular.value = coverMaterialConfig.foilSpecular;
    applyClothUniforms(materialUniforms, (0, clothParams.f)(coverMaterialConfig));
    materialUniforms.glossOpacity.value = coverMaterialConfig.glossOpacity || 0;
    materialUniforms.glossSpecular.value = coverMaterialConfig.glossSpecular || 0;
    materialUniforms.glitterOpacity.value = coverMaterialConfig.glitterOpacity || 0;
    materialUniforms.diffuseMapBase.value = texturesBySlot.diffuseMapBase;
    materialUniforms.diffuseMapCustom.value = texturesBySlot.diffuseMapCustom;
    materialUniforms.bumpMapBase.value = texturesBySlot.bumpMapBase;
    materialUniforms.bumpMapCustom.value = texturesBySlot.bumpMapCustom;
    materialUniforms.foilMap.value = texturesBySlot.foilMap;
    materialUniforms.glossMap.value = texturesBySlot.glossMap;
    materialUniforms.glitterMap.value = texturesBySlot.glitterMap;
  }, [bookMaterial, config.material, texturesBySlot]);
  let deferredLoadStartedRef = useRef(false);
  let deferredDiffuseAppliedRef = useRef(false);
  let deferredTexturesRef = useRef({});
  let deferApplyReadyRef = useRef(deferApplyReady);
  deferApplyReadyRef.current = deferApplyReady;
  let retainedTextureUrlsRef = useRef([]);
  let onCoverAppliedRef = useRef(onCoverApplied);
  onCoverAppliedRef.current = onCoverApplied;
  let onCoverLoadedRef = useRef(onCoverLoaded);
  onCoverLoadedRef.current = onCoverLoaded;
  let coverLoadedNotifiedRef = useRef(false);
  let notifyCoverLoaded = useCallback(() => {
    if (!coverLoadedNotifiedRef.current) {
      coverLoadedNotifiedRef.current = true;
      onCoverLoadedRef.current?.();
    }
  }, []);
  let applyDeferredTextures = useCallback(() => {
    if (!deferTextures || !deferApplyReadyRef.current) {
      return;
    }
    let deferredTextures = deferredTexturesRef.current;
    let deferredUniforms = bookMaterial.uniforms;
    if (deferredTextures.diffuse && deferredUniforms.diffuseMapCustom.value !== deferredTextures.diffuse) {
      deferredUniforms.diffuseMapCustom.value = deferredTextures.diffuse;
      deferredUniforms.uDiffuseReady.value = +!hasNoCustomDiffuse;
      if (!deferredDiffuseAppliedRef.current) {
        deferredDiffuseAppliedRef.current = true;
        onCoverAppliedRef.current?.();
      }
    }
    if (deferredTextures.bump && deferredUniforms.bumpMapCustom.value !== deferredTextures.bump) {
      deferredUniforms.bumpMapCustom.value = deferredTextures.bump;
    }
    if (deferredTextures.foil && deferredUniforms.foilMap.value !== deferredTextures.foil) {
      deferredUniforms.foilMap.value = deferredTextures.foil;
    }
  }, [deferTextures, hasNoCustomDiffuse, bookMaterial]);
  useEffect(() => {
    if (!deferTextures) {
      notifyCoverLoaded();
      onCoverAppliedRef.current?.();
    }
  }, [deferTextures, notifyCoverLoaded]);
  useEffect(() => {
    if (!deferTextures || !coverResident || deferredLoadStartedRef.current || !deferLoadReady) {
      return;
    }
    deferredLoadStartedRef.current = true;
    let deferredTextureUrls = [coverTextureUrls.diffuseMapCustom, coverTextureUrls.bumpMapCustom, coverTextureUrls.foilMap];
    retainedTextureUrlsRef.current = deferredTextureUrls;
    deferredTextureUrls.forEach(retainCoverTexture);
    let deferredBumpAnisotropy = Math.min(4, Math.max(1, gl.capabilities.getMaxAnisotropy()));
    loadCoverTexture(coverTextureUrls.diffuseMapCustom, gl, e => {
      deferredTexturesRef.current.diffuse = e;
      notifyCoverLoaded();
      applyDeferredTextures();
    }, bookTexPriority);
    loadCoverTexture(coverTextureUrls.bumpMapCustom, gl, e => {
      deferredTexturesRef.current.bump = e;
      applyDeferredTextures();
    }, bookTexPriority, deferredBumpAnisotropy);
    loadCoverTexture(coverTextureUrls.foilMap, gl, e => {
      deferredTexturesRef.current.foil = e;
      applyDeferredTextures();
    }, bookTexPriority, deferredBumpAnisotropy);
  }, [deferTextures, deferLoadReady, coverResident, coverTextureUrls, gl, applyDeferredTextures, notifyCoverLoaded]);
  useEffect(() => {
    if (deferApplyReady) {
      applyDeferredTextures();
    }
  }, [deferApplyReady, applyDeferredTextures]);
  useEffect(() => {
    if (!deferTextures || coverResident) {
      return;
    }
    let releasedUniforms = bookMaterial.uniforms;
    releasedUniforms.diffuseMapCustom.value = texturesBySlot.diffuseMapCustom;
    releasedUniforms.bumpMapCustom.value = texturesBySlot.bumpMapCustom;
    releasedUniforms.foilMap.value = texturesBySlot.foilMap;
    releasedUniforms.uDiffuseReady.value = 0;
    deferredLoadStartedRef.current = false;
    deferredDiffuseAppliedRef.current = false;
    deferredTexturesRef.current = {};
    let retainedTextureUrls = retainedTextureUrlsRef.current;
    retainedTextureUrlsRef.current = [];
    retainedTextureUrls.forEach(releaseCoverTexture);
  }, [deferTextures, coverResident, bookMaterial, texturesBySlot]);
  let liveMaterialOverrideActiveRef = useRef(false);
  useFrame(() => {
    let liveMaterialOverride = globalThis.__bookMaterialOverrideLiveRef?.current?.get(config.id);
    let overrideUniforms = bookMaterial.uniforms;
    if (!liveMaterialOverride) {
      if (!liveMaterialOverrideActiveRef.current) {
        return;
      }
      liveMaterialOverrideActiveRef.current = false;
      let restoredMaterialConfig = config.material;
      overrideUniforms.shininess.value = restoredMaterialConfig.shininess;
      overrideUniforms.reflectiveness.value = restoredMaterialConfig.reflectiveness;
      overrideUniforms.bumpScaleBase.value = restoredMaterialConfig.bumpScaleBase;
      overrideUniforms.bumpScaleCustom.value = restoredMaterialConfig.bumpScaleCustom;
      overrideUniforms.foilSpecular.value = restoredMaterialConfig.foilSpecular;
      overrideUniforms.foilDetail.value = restoredMaterialConfig.foilDetail;
      overrideUniforms.foilOffset.value = restoredMaterialConfig.foilOffset ?? 0;
      overrideUniforms.foilSilver.value = restoredMaterialConfig.foilSilver ?? 0;
      overrideUniforms.foilOpacity.value = restoredMaterialConfig.foilOpacity;
      overrideUniforms.glossSpecular.value = restoredMaterialConfig.glossSpecular || 0;
      overrideUniforms.glossOpacity.value = restoredMaterialConfig.glossOpacity || 0;
      overrideUniforms.glitterOpacity.value = restoredMaterialConfig.glitterOpacity || 0;
      applyClothUniforms(overrideUniforms, (0, clothParams.f)(restoredMaterialConfig));
      overrideUniforms.diffuseBaseColor.value.fromArray(restoredMaterialConfig.diffuseBaseColor);
      return;
    }
    liveMaterialOverrideActiveRef.current = true;
    if (liveMaterialOverride.shininess != null) {
      overrideUniforms.shininess.value = liveMaterialOverride.shininess;
    }
    if (liveMaterialOverride.reflectiveness != null) {
      overrideUniforms.reflectiveness.value = liveMaterialOverride.reflectiveness;
    }
    if (liveMaterialOverride.bumpScaleBase != null) {
      overrideUniforms.bumpScaleBase.value = liveMaterialOverride.bumpScaleBase;
    }
    if (liveMaterialOverride.bumpScaleCustom != null) {
      overrideUniforms.bumpScaleCustom.value = liveMaterialOverride.bumpScaleCustom;
    }
    if (liveMaterialOverride.foilSpecular != null) {
      overrideUniforms.foilSpecular.value = liveMaterialOverride.foilSpecular;
    }
    if (liveMaterialOverride.foilDetail != null) {
      overrideUniforms.foilDetail.value = liveMaterialOverride.foilDetail;
    }
    if (liveMaterialOverride.foilOffset != null) {
      overrideUniforms.foilOffset.value = liveMaterialOverride.foilOffset;
    }
    if (liveMaterialOverride.foilSilver != null) {
      overrideUniforms.foilSilver.value = liveMaterialOverride.foilSilver;
    }
    if (liveMaterialOverride.foilOpacity != null) {
      overrideUniforms.foilOpacity.value = liveMaterialOverride.foilOpacity;
    }
    if (liveMaterialOverride.glossSpecular != null) {
      overrideUniforms.glossSpecular.value = liveMaterialOverride.glossSpecular;
    }
    if (liveMaterialOverride.glossOpacity != null) {
      overrideUniforms.glossOpacity.value = liveMaterialOverride.glossOpacity;
    }
    if (liveMaterialOverride.glitterOpacity != null) {
      overrideUniforms.glitterOpacity.value = liveMaterialOverride.glitterOpacity;
    }
    if (liveMaterialOverride.clothGloss != null) {
      overrideUniforms.clothGloss.value = liveMaterialOverride.clothGloss;
    }
    if (liveMaterialOverride.clothSheen != null) {
      overrideUniforms.clothSheen.value = liveMaterialOverride.clothSheen;
    }
    if (liveMaterialOverride.clothWeave != null) {
      overrideUniforms.clothWeave.value = liveMaterialOverride.clothWeave;
    }
    if (liveMaterialOverride.clothFibre != null) {
      overrideUniforms.clothFibre.value = liveMaterialOverride.clothFibre;
    }
    if (liveMaterialOverride.diffuseR != null || liveMaterialOverride.diffuseG != null || liveMaterialOverride.diffuseB != null) {
      let overrideDiffuseColor = overrideUniforms.diffuseBaseColor.value;
      if (liveMaterialOverride.diffuseR != null) {
        overrideDiffuseColor.x = liveMaterialOverride.diffuseR;
      }
      if (liveMaterialOverride.diffuseG != null) {
        overrideDiffuseColor.y = liveMaterialOverride.diffuseG;
      }
      if (liveMaterialOverride.diffuseB != null) {
        overrideDiffuseColor.z = liveMaterialOverride.diffuseB;
      }
    }
  });
  let textureOverrideSlotsRef = useRef(new Set());
  useFrame(() => {
    let liveTextureOverride = globalThis.__bookTextureOverrideLiveRef?.current?.get(config.id);
    let overriddenSlots = textureOverrideSlotsRef.current;
    if (!liveTextureOverride && !overriddenSlots.size) {
      return;
    }
    let textureOverrideUniforms = bookMaterial.uniforms;
    let currentDeferredTextures = deferredTexturesRef.current;
    let restTextures = {
      diffuseMapCustom: deferredDiffuseAppliedRef.current && currentDeferredTextures.diffuse || texturesBySlot.diffuseMapCustom,
      bumpMapCustom: currentDeferredTextures.bump ?? texturesBySlot.bumpMapCustom,
      foilMap: currentDeferredTextures.foil ?? texturesBySlot.foilMap,
      glossMap: texturesBySlot.glossMap,
      bumpMapBase: texturesBySlot.bumpMapBase
    };
    for (let textureSlot of Object.keys(restTextures)) {
      let overrideTexture = liveTextureOverride?.[textureSlot];
      if (overrideTexture) {
        if (textureOverrideUniforms[textureSlot].value === overrideTexture) {
          continue;
        }
        if (textureSlot !== "diffuseMapCustom") {
          overrideTexture.anisotropy = Math.min(4, Math.max(1, gl.capabilities.getMaxAnisotropy()));
        }
        textureOverrideUniforms[textureSlot].value = overrideTexture;
        overriddenSlots.add(textureSlot);
        if (textureSlot === "diffuseMapCustom") {
          textureOverrideUniforms.uDiffuseReady.value = 1;
        }
      } else if (overriddenSlots.has(textureSlot)) {
        textureOverrideUniforms[textureSlot].value = restTextures[textureSlot];
        overriddenSlots.delete(textureSlot);
        if (textureSlot === "diffuseMapCustom") {
          textureOverrideUniforms.uDiffuseReady.value = hasNoCustomDiffuse || deferTextures && !deferredDiffuseAppliedRef.current ? 0 : 1;
        }
      }
    }
  });
  useEffect(() => {
    bookMaterial.uniforms.uOpacity.value = opacity;
    bookMaterial.transparent = opacity < 0.999;
    bookMaterial.depthWrite = opacity >= 0.999;
  }, [bookMaterial, opacity]);
  useLayoutEffect(() => {
    if (!riggedScene) {
      return () => {};
    }
    riggedScene.updateMatrixWorld(true);
    let pagesMeshes = [];
    let interiorStackMeshes = [];
    let interiorStackMaterialNames = new Map();
    let endpaperSlots = [];
    riggedModelNodes.forEach(modelNode => {
      if (modelNode.isMesh) {
        var o;
        let nodeMaterials = Array.isArray(modelNode.material) ? modelNode.material : [modelNode.material];
        let isEndpaperMesh = (modelNode.name ?? "").toLowerCase().includes("endpaper");
        for (let t = 0; t < nodeMaterials.length; t++) {
          let slotMaterial = nodeMaterials[t];
          let slotMaterialName = (slotMaterial.name ?? "").toLowerCase();
          let slotKey = `${modelNode.uuid}_${t}`;
          let slotAlreadyRemembered = endpaperOriginalMapsRef.current.has(slotKey);
          if (slotMaterialName.includes("endpaper") || isEndpaperMesh || slotAlreadyRemembered) {
            if (!slotAlreadyRemembered) {
              endpaperOriginalMapsRef.current.set(slotKey, slotMaterial.map ?? null);
            }
            let endpaperOriginalMap = endpaperOriginalMapsRef.current.get(slotKey) ?? null;
            endpaperSlots.push({
              mesh: modelNode,
              slotIndex: t,
              origMap: endpaperOriginalMap
            });
          }
        }
        if (function (e, t) {
          let A = e;
          while (A) {
            if (A.name.toLowerCase() === t) {
              return true;
            }
            A = A.parent;
          }
          return false;
        }(o = modelNode, "pages") || pagesSideOf(o) !== null) {
          let nodeUserData = modelNode.userData;
          if (nodeUserData.bookPagesBaseScaleX === undefined) {
            nodeUserData.bookPagesBaseScaleX = modelNode.scale.x;
          }
          if (pagesSideOf(modelNode) !== null) {
            if (nodeUserData.bookInteriorStackBindPosition === undefined) {
              nodeUserData.bookInteriorStackBindPosition = modelNode.position.clone();
            }
            let interiorMaterials = Array.isArray(modelNode.material) ? modelNode.material : [modelNode.material];
            let rememberedInteriorInfo = interiorStackMaterialInfoRef.current.get(modelNode.uuid);
            let interiorMaterialNames = rememberedInteriorInfo ? rememberedInteriorInfo.matNames : interiorMaterials.map(e => (e.name ?? "").toLowerCase());
            if (interiorMaterialNames.some(e => e.includes("front"))) {
              if (!rememberedInteriorInfo) {
                interiorStackMaterialInfoRef.current.set(modelNode.uuid, {
                  matNames: interiorMaterialNames,
                  origMaps: interiorMaterials.map(e => e.map ?? null)
                });
              }
              interiorStackMeshes.push(modelNode);
              interiorStackMaterialNames.set(modelNode, interiorMaterialNames);
            }
          }
          pagesMeshes.push(modelNode);
        } else if (!modelNode.isSkinnedMesh && hasNameInAncestors(modelNode, FRONT_END_BONE)) {
          modelNode.frustumCulled = false;
        }
      }
      if (modelNode.isSkinnedMesh) {
        if (ENDPAPER_NAME_HINTS.some(t => hasNameInAncestors(modelNode, t))) ;else {
          let skinnedMaterials;
          if (!hasNameInAncestors(modelNode, FRONT_END_BONE)) {
            skinnedMaterials = (Array.isArray(modelNode.material) ? modelNode.material : [modelNode.material]).map(e => isKeptBlenderMaterial(e) ? e : bookMaterial);
            modelNode.material = skinnedMaterials.length === 1 ? skinnedMaterials[0] : skinnedMaterials;
          }
        }
        modelNode.frustumCulled = false;
        if (modelNode.boundingSphere === null) {
          enqueueTextureUpload(() => {
            if (modelNode.boundingSphere === null) {
              modelNode.skeleton.update();
              modelNode.computeBoundingSphere();
            }
          });
        }
      }
    });
    for (let stackMesh of interiorStackMeshes) {
      stackMesh.castShadow = true;
      stackMesh.receiveShadow = true;
      let hasMaterialArray = Array.isArray(stackMesh.material);
      let stackMaterialList = hasMaterialArray ? stackMesh.material : [stackMesh.material];
      interiorStackMaterialNames.get(stackMesh);
      let stackOriginalMaps = interiorStackMaterialInfoRef.current.get(stackMesh.uuid)?.origMaps;
      let pageMaterials = stackMaterialList.map((e, t) => {
        if (isKeptBlenderMaterial(e)) {
          return e;
        }
        let pageMaterial = bookMaterial.clone();
        pageMaterial.uniforms.uIsPageStack = {
          value: 1
        };
        pageMaterial.uniforms.uPageDarken = {
          value: 0
        };
        pageMaterial.uniforms.uShadowGrain = {
          value: 0.15
        };
        pageMaterial.uniforms.uBounceScale = {
          value: 0.5
        };
        pageMaterial.uniforms.uBounceIntensity = {
          value: 1
        };
        pageMaterial.uniforms.uBounceVariation = {
          value: 1
        };
        pageMaterial.uniforms.uBounceColor = {
          value: new THREE.Color(1, 0.92, 0.8)
        };
        pageMaterial.uniforms.shininess = {
          value: 30
        };
        pageMaterial.uniforms.reflectiveness = {
          value: 0
        };
        pageMaterial.uniforms.specular = {
          value: new THREE.Color(0.02, 0.02, 0.02)
        };
        pageMaterial.uniforms.bumpMapBase = {
          value: paperBumpTexture
        };
        pageMaterial.uniforms.bumpScaleBase = {
          value: 0.0416
        };
        let pageMap = e.map ?? stackOriginalMaps?.[t] ?? null;
        pageMaterial.uniforms.uPageDiffuseMap = {
          value: pageMap ?? blankPageTexture
        };
        pageMaterial.needsUpdate = true;
        return pageMaterial;
      });
      stackMesh.material = hasMaterialArray ? pageMaterials : pageMaterials[0];
    }
    interiorStackMeshesRef.current = interiorStackMeshes;
    endpaperMeshEntriesRef.current = [];
    for (let {
      mesh,
      slotIndex,
      origMap
    } of endpaperSlots) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      let endpaperMaterial = bookMaterial.clone();
      endpaperMaterial.uniforms.uIsPageStack = {
        value: 1
      };
      endpaperMaterial.uniforms.uPageDarken = {
        value: 0
      };
      endpaperMaterial.uniforms.uShadowGrain = {
        value: 0.15
      };
      endpaperMaterial.uniforms.uBounceScale = {
        value: 0.5
      };
      endpaperMaterial.uniforms.uBounceVariation = {
        value: 1
      };
      endpaperMaterial.uniforms.uBounceColor = {
        value: new THREE.Color(1, 0.92, 0.8)
      };
      endpaperMaterial.uniforms.shininess = {
        value: 30
      };
      endpaperMaterial.uniforms.reflectiveness = {
        value: 0
      };
      endpaperMaterial.uniforms.specular = {
        value: new THREE.Color(0.02, 0.02, 0.02)
      };
      endpaperMaterial.uniforms.uPageDiffuseMap = {
        value: origMap ? function (e) {
          if (typeof document === "undefined") {
            return e;
          }
          if (!ed) {
            let blankPngTexture = new THREE.TextureLoader().load("/assets/three/book/shared/blank.png");
            blankPngTexture.flipY = false;
            blankPngTexture.colorSpace = THREE.SRGBColorSpace;
            blankPngTexture.wrapS = THREE.RepeatWrapping;
            blankPngTexture.wrapT = THREE.RepeatWrapping;
            blankPngTexture.minFilter = THREE.LinearMipmapLinearFilter;
            blankPngTexture.magFilter = THREE.LinearFilter;
            blankPngTexture.anisotropy = 8;
            ed = blankPngTexture;
          }
          return ed;
        }(origMap) : blankPageTexture
      };
      endpaperMaterial.needsUpdate = true;
      let endpaperMeshMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      endpaperMeshMaterials[slotIndex] = endpaperMaterial;
      mesh.material = endpaperMeshMaterials.length === 1 ? endpaperMeshMaterials[0] : endpaperMeshMaterials;
    }
    t8.current = [];
    pages1Ref.current;
    pages1Ref.current = null;
    pages1MeshRef.current = null;
    pages1EulerKeyRef.current = null;
    pages1SpringYawRef.current = null;
    AI.current = -1;
    let pages1Node = findNodeByName(riggedScene, FRONT_PAGES_NAME.toLowerCase());
    if (pages1Node) {
      pages1Ref.current = pages1Node;
      pages1Node.visible = false;
      pages1RestQuatRef.current.copy(getPressBindQuat(pages1Node));
      pages1RestQuatSpareRef.current.copy(getPressBindQuat(pages1Node));
      pages1MeshRef.current = null;
      if (pages1Node.isMesh) {
        pages1MeshRef.current = pages1Node;
      } else {
        let pages1FirstMesh = function (e) {
          let t = [...e.children];
          for (let e = 0; e < t.length; e += 1) {
            let A = t[e];
            if (A.isMesh) {
              return A;
            }
            for (let e = 0; e < A.children.length; e += 1) {
              t.push(A.children[e]);
            }
          }
          return null;
        }(pages1Node);
        if (pages1FirstMesh) {
          pages1MeshRef.current = pages1FirstMesh;
        }
      }
      let pages1Key = `${riggedScene.uuid}:${pages1Node.uuid}`;
      if (pages1EulerKeyRef.current !== pages1Key) {
        pages1EulerKeyRef.current = pages1Key;
        let pages1RestEuler = getPressBindEuler(pages1Node);
        let pages1EulerState = pages1RestEulerRef.current;
        pages1EulerState.x = pages1RestEuler.x;
        pages1EulerState.y = pages1RestEuler.y;
        pages1EulerState.z = pages1RestEuler.z;
        pages1EulerState.order = pages1RestEuler.order;
      }
    }
    pages1CurveMeshesRef.current = [];
    if (pages1Node) {
      pages1Node.traverse(e => {
        if (!riggedModelNodes.has(e) || !e.isMesh) {
          return;
        }
        let t = findCurveMorphIndex(e);
        if (t >= 0) {
          generateMorphNormals(e.geometry);
          pages1CurveMeshesRef.current.push({
            mesh: e,
            curveIndex: t
          });
        }
      });
    }
    let bookNode = riggedScene.getObjectByName("book") ?? null;
    bookNodeRef.current = bookNode;
    if (bookNode) {
      bookNodeBindQuatRef.current.copy(getPressBindQuat(bookNode));
    }
    pages2Ref.current = null;
    setPages2Host(null);
    pages2EulerKeyRef.current = null;
    pages2SpringYawRef.current = null;
    AB.current = -1;
    pages2CurveMeshesRef.current = [];
    let pages2Node = findNodeByName(riggedScene, BACK_PAGES_NAME.toLowerCase());
    if (pages2Node) {
      pages2Ref.current = pages2Node;
      setPages2Host(pages2Node);
      pages2Node.visible = true;
      pages2Node.traverse(e => {
        if (riggedModelNodes.has(e)) {
          if (e.isMesh) {
            (Array.isArray(e.material) ? e.material : [e.material]).forEach(e => {
              if (e) {
                e.colorWrite = false;
                e.depthWrite = false;
                e.needsUpdate = true;
              }
            });
          }
        }
      });
      pages2EulerCopyRef.current.copy(getPressBindEuler(pages2Node));
      pages2RestQuatRef.current.copy(getPressBindQuat(pages2Node));
      pages2Node.userData.pressLookInsideHostRestQuat ||= getPressBindQuat(pages2Node).clone();
      pages2Node.userData.pressEdgeArtMap = bookMaterial.uniforms.diffuseMapCustom;
      pages2Node.userData.pressTintedLeaves = tintedLeaves;
      let pages2Key = `${riggedScene.uuid}:${pages2Node.uuid}`;
      if (pages2EulerKeyRef.current !== pages2Key) {
        pages2EulerKeyRef.current = pages2Key;
        let pages2RestEuler = getPressBindEuler(pages2Node);
        let pages2EulerState = pages2RestEulerRef.current;
        pages2EulerState.x = pages2RestEuler.x;
        pages2EulerState.y = pages2RestEuler.y;
        pages2EulerState.z = pages2RestEuler.z;
        pages2EulerState.order = pages2RestEuler.order;
      }
      pages2Node.traverse(e => {
        if (!riggedModelNodes.has(e) || !e.isMesh) {
          return;
        }
        let t = findCurveMorphIndex(e);
        if (t >= 0) {
          generateMorphNormals(e.geometry);
          pages2CurveMeshesRef.current.push({
            mesh: e,
            curveIndex: t
          });
        }
      });
    }
    pagesMeshesRef.current = pagesMeshes;
    for (let pagesMesh of pagesMeshes) {
      for (let pagesMaterial of Array.isArray(pagesMesh.material) ? pagesMesh.material : [pagesMesh.material]) {
        if (pagesMaterial.uniforms?.uHologramIntensity) {
          continue;
        }
        let hologramMaterial = pagesMaterial;
        hologramMaterial.userData.hologramUniforms = {
          uHologramIntensity: {
            value: 0
          },
          uHologramTime: {
            value: 0
          },
          uHologramMouse: {
            value: new THREE.Vector2(0, 0)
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
            value: new THREE.Vector3(0.004, 0.015, 0.087)
          }
        };
        hologramMaterial.onBeforeCompile = hologramShader => {
          let storedHologramUniforms = hologramMaterial.userData.hologramUniforms;
          Object.assign(hologramShader.uniforms, storedHologramUniforms);
          hologramShader.fragmentShader = "uniform float uHologramIntensity;\nuniform float uHologramTime;\nuniform vec2 uHologramMouse;\nuniform float uHologramScanlineFreq;\nuniform float uHologramScanlineSpeed;\nuniform float uHologramScanlineStrength;\nuniform float uHologramChromaticStrength;\nuniform float uHologramLightBoost;\nuniform float uHologramWaveAmpMul;\nuniform float uHologramChromaticTimeMul;\nuniform vec3 uHologramTint;\n" + hologramShader.fragmentShader;
          hologramShader.fragmentShader = hologramShader.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>
            float hI = uHologramIntensity;
            if (hI > 0.001) {
              vec2 hUv = gl_FragCoord.xy / vec2(1920.0, 1080.0);
              float wavePhase = hUv.y * uHologramScanlineFreq * 0.5 + uHologramTime * uHologramScanlineSpeed;
              float waveShift = sin(wavePhase) * 0.003 * hI * uHologramWaveAmpMul;
              gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * (1.0 + waveShift * 10.0), hI);
              float scanline = sin(hUv.y * uHologramScanlineFreq + uHologramTime * uHologramScanlineSpeed) * uHologramScanlineStrength * hI;
              gl_FragColor.rgb += scanline;
              float chromTime = sin(uHologramTime * 1.3 + 2.1) * 0.6 + sin(uHologramTime * 2.7) * 0.4;
              vec2 abDir = (uHologramMouse + vec2(chromTime * 0.3, chromTime * 0.2) * uHologramChromaticTimeMul) * uHologramChromaticStrength * hI;
              gl_FragColor.r += abDir.x * hI * 2.0;
              gl_FragColor.b -= abDir.x * hI * 2.0;
              vec2 grainCoord = floor(gl_FragCoord.xy / 4.0);
              float grainSeed = fract(sin(dot(grainCoord, vec2(12.9898, 78.233)) + floor(uHologramTime * 12.0)) * 43758.5453);
              gl_FragColor.rgb += (grainSeed - 0.5) * 0.08 * hI;
              gl_FragColor.rgb *= 1.0 + uHologramLightBoost;
              gl_FragColor.rgb += uHologramTint * hI;
            }
            `);
        };
        hologramMaterial.needsUpdate = true;
      }
    }
    config.id;
    riggedModelNodes.forEach(e => {
      if (e.isMesh) {
        e.castShadow = true;
        e.receiveShadow = true;
      }
    });
  }, [riggedScene, riggedModelNodes, bookMaterial, config.id, tintedLeaves]);
  useEffect(() => {
    if (riggedScene) {
      riggedScene.traverse(e => {
        if (e.isMesh) {
          for (let t of Array.isArray(e.material) ? e.material : [e.material]) {
            if (t) {
              t.wireframe = wireframe;
            }
          }
        }
      });
    }
  }, [riggedScene, wireframe, bookMaterial]);
  useEffect(() => {
    if (lookInsideOpenProgressRef && onPages2HostForLookInside) {
      onPages2HostForLookInside(pages2Ref.current ?? null);
      return () => {
        onPages2HostForLookInside(null);
      };
    }
  }, [riggedScene, lookInsideOpenProgressRef, onPages2HostForLookInside]);
  useFrame(frameState => {
    if (!isRigged) {
      return;
    }
    let frameThicknessScale = config.material.thickness / 3.374;
    let framePagesMeshes = pagesMeshesRef.current;
    for (let e = 0; e < framePagesMeshes.length; e += 1) {
      let t = framePagesMeshes[e];
      let i = t.userData;
      let o = i.bookPagesBaseScaleX ?? 1;
      t.scale.x = o * frameThicknessScale;
      let r = i.bookInteriorStackBindPosition;
      if (r) {
        t.position.set(r.x * frameThicknessScale, r.y, r.z);
      }
    }
    let liveBookNode = bookNodeRef.current;
    if (liveBookNode) {
      let readingSpinYaw = readingSpinYawRadRef?.current ?? 0;
      let readingSpinPitch = readingSpinPitchRadRef?.current ?? 0;
      liveBookNode.quaternion.copy(bookNodeBindQuatRef.current);
      if (Math.abs(readingSpinYaw) > 0.000001 || Math.abs(readingSpinPitch) > 0.000001) {
        let bookParent = liveBookNode.parent;
        if (bookParent) {
          bookParent.getWorldQuaternion(parentInverseQuatRef.current).invert();
        } else {
          parentInverseQuatRef.current.identity();
        }
        if (Math.abs(readingSpinYaw) > 0.000001) {
          readingSpinAxisRef.current.set(0, 1, 0).applyQuaternion(parentInverseQuatRef.current).normalize();
          readingSpinQuatRef.current.setFromAxisAngle(readingSpinAxisRef.current, readingSpinYaw);
          liveBookNode.quaternion.premultiply(readingSpinQuatRef.current);
        }
        if (Math.abs(readingSpinPitch) > 0.000001) {
          readingSpinAxisRef.current.set(1, 0, 0).applyQuaternion(parentInverseQuatRef.current).normalize();
          readingSpinQuatRef.current.setFromAxisAngle(readingSpinAxisRef.current, readingSpinPitch);
          liveBookNode.quaternion.premultiply(readingSpinQuatRef.current);
        }
      }
    }
    let liveBackCoverBone = bonesByName.get(BACK_COVER_BONE);
    let liveBackCoverBind = backCoverBindQuatRef.current;
    let liveFrontCoverBone = bonesByName.get(FRONT_COVER_BONE);
    let liveFrontCoverBind = frontCoverBindQuatsRef.current.get(FRONT_COVER_BONE) ?? null;
    let elapsedTime = frameState.clock.elapsedTime;
    let frontCoverOpenAngle = frontCoverOpenRadRef?.current ?? frontCoverOpenRad;
    if (coverBonePreview) {
      frontCoverOpenAngle = (Math.sin(elapsedTime * coverBonePreviewSpeed) * 0.5 + 0.5) * coverBonePreviewMaxRad;
    }
    let backCoverOpenAngle = Math.abs(backCoverOpenRadRef?.current ?? 0);
    if (!coverBonePreview && Math.abs(frontCoverOpenAngle) < 0.002) {
      frontCoverOpenAngle = 0;
    }
    if (backCoverOpenAngle < 0.002) {
      backCoverOpenAngle = 0;
    }
    let frontFlapOpenProgress = Math.min(1, Math.max(0, Math.abs(frontCoverOpenAngle) / Math.max(COVER_FLAP_OPEN_MAX_RAD, 1e-8)));
    let lookInsideProgressRaw = lookInsideOpenProgressRef?.current;
    let lookInsideProgress = 0;
    if (lookInsideProgressRaw !== undefined && (lookInsideProgress = Math.min(1, Math.max(0, lookInsideProgressRaw))) > 0.000001) {
      frontFlapOpenProgress = Math.max(frontFlapOpenProgress, lookInsideProgress);
    }
    hub.coverFlapOpenLiveRef.current = frontFlapOpenProgress;
    frontFlapOpenProgressRef.current = frontFlapOpenProgress;
    {
      let hingeThicknessRatio = config.material.thickness / 3.374;
      let backFlapOpenProgress = Math.max(Math.min(1, backCoverOpenAngle / Math.max(COVER_FLAP_OPEN_MAX_RAD, 1e-8)), lookInsideProgress);
      let smoothstep = (e, t, A) => {
        let a = Math.min(1, Math.max(0, (A - e) / (t - e)));
        return a * a * (3 - a * 2);
      };
      let sideDroop = hub.lookInsideSideDroopLiveRef.current;
      let hingeInsetFactor = (e, t) => 1 - (hub.coverOpenHingeInsetLiveRef.current ?? 0.2) * smoothstep(0.5, 1, e) * lookInsideProgress * smoothstep(0.65, 0.85, t);
      let frontHingeBone = bonesByName.get(FRONT_COVER_BONE);
      let frontHingeBindX = frontHingeBone?.userData?.coverBoneBindX;
      if (frontHingeBone && frontHingeBindX !== undefined) {
        frontHingeBone.position.x = frontHingeBindX * hingeThicknessRatio * hingeInsetFactor(frontFlapOpenProgress, sideDroop.left);
      }
      let backHingeBone = bonesByName.get(BACK_COVER_BONE);
      let backHingeBindX = backHingeBone?.userData?.coverBoneBindX;
      if (backHingeBone && backHingeBindX !== undefined) {
        backHingeBone.position.x = backHingeBindX * hingeThicknessRatio * hingeInsetFactor(backFlapOpenProgress, sideDroop.right);
      }
    }
    let liveCrashStrips = crashStripsRef.current;
    for (let e = 0; e < liveCrashStrips.length; e += 1) {
      let crashStrip = liveCrashStrips[e];
      let crashSlide = crashStrip.widthX * -0.0667 * frontFlapOpenProgress;
      crashStrip.mesh.position.set(crashStrip.bind.x, crashStrip.bind.y, crashStrip.bind.z + crashSlide);
    }
    backFlapOpenProgressRef.current = Math.min(1, Math.max(0, backCoverOpenAngle / Math.max(COVER_FLAP_OPEN_MAX_RAD, 1e-8)));
    let lookInsideEased = lookInsideProgress * lookInsideProgress * (3 - lookInsideProgress * 2);
    let springMaxRotMul = hub.pageStackSpringTuneRef.current.maxRotMul ?? 1;
    let springMaxRotMulClosed = hub.pageStackSpringTuneRef.current.maxRotMulClosed ?? springMaxRotMul;
    let pageRotMul = springMaxRotMulClosed + (springMaxRotMul - springMaxRotMulClosed) * lookInsideEased;
    {
      let scaledBookGroup = scaledBookGroupRef.current;
      if (scaledBookGroup) {
        scaledBookGroup.scale.x = 0.85;
      }
    }
    let pagesCastShadow = lookInsideProgress <= 0.02;
    let shadowPagesMeshes = pagesMeshesRef.current;
    for (let e = 0; e < shadowPagesMeshes.length; e += 1) {
      if (shadowPagesMeshes[e].castShadow !== pagesCastShadow) {
        shadowPagesMeshes[e].castShadow = pagesCastShadow;
      }
    }
    let springCurveMul = hub.pageStackSpringTuneRef.current.curveMul;
    let curlCap = hub.pageStackSpringTuneRef.current.curlCap ?? 0.7;
    let curlSatMul = hub.pageStackSpringTuneRef.current.curlSatMul ?? 1;
    let curlReferenceRad = hub.LOOK_INSIDE_FRONT_COVER_OPEN_RAD * COVER_CHAIN_WEIGHT_SUM * 0.95 * curlSatMul;
    let curlBoost = lookInsideProgress > 0.000001 ? 1.3 : 1;
    let pages1Curl = Math.min(1, Math.abs((pages1SpringYawRef.current ?? 0) - pages1RestEulerRef.current.y) / Math.max(curlReferenceRad, 1e-8) * curlBoost);
    pages1Curl *= curlCap * springCurveMul;
    let pages2Curl = Math.min(1, Math.abs((pages2SpringYawRef.current ?? 0) - pages2RestEulerRef.current.y) / Math.max(curlReferenceRad, 1e-8) * curlBoost);
    pages2Curl *= curlCap * springCurveMul;
    let stackCoupled = shelfPointerDown === true || coverFlapStackCoupleRef?.current === true || lookInsideProgressRaw !== undefined && Math.min(1, Math.max(0, lookInsideProgressRaw)) > 0.000001 || backCoverOpenAngle > 1e-8;
    let coverPreviewCycling = coverBonePreview && coverBonePreviewCycle;
    let hasCoverLocalAxis = !coverPreviewCycling && coverBoneOpenLocalAxis !== undefined && coverBoneOpenLocalAxis[0] * coverBoneOpenLocalAxis[0] + coverBoneOpenLocalAxis[1] * coverBoneOpenLocalAxis[1] + coverBoneOpenLocalAxis[2] * coverBoneOpenLocalAxis[2] > 1e-10;
    let frontAxisKey = coverBoneOpenAxis;
    let frontPremultiply = coverBoneOpenPremultiplyOpen;
    if (coverPreviewCycling) {
      let cycleIndex = Math.floor(frameState.clock.elapsedTime / coverBonePreviewCycleIntervalSec) % COVER_BONE_PREVIEW_MODES.length;
      let cycleStep = COVER_BONE_PREVIEW_MODES[cycleIndex];
      frontAxisKey = cycleStep.axis;
      frontPremultiply = cycleStep.premultiply;
      if (cycleIndex !== coverPreviewStepRef.current) {
        coverPreviewStepRef.current = cycleIndex;
        setCoverPreviewLabel({
          label: cycleStep.label,
          sub: cycleStep.sub
        });
      }
    }
    if (hasCoverLocalAxis) {
      coverAxisVecRef.current.set(coverBoneOpenLocalAxis[0], coverBoneOpenLocalAxis[1], coverBoneOpenLocalAxis[2]).normalize();
    } else {
      coverAxisVecRef.current.copy(AXIS_VECTORS[frontAxisKey]);
    }
    let frontHingeAngle = frontCoverOpenAngle + (frontCoverHoverRadRef?.current ?? 0);
    let frontChainSwingSum = 0;
    if (liveFrontCoverBone && liveFrontCoverBind) {
      applyOpenRotation(liveFrontCoverBone, liveFrontCoverBind, -frontHingeAngle, coverAxisVecRef.current, frontPremultiply, boneOpenQuatRef.current);
      let frontSwingAngle = -frontHingeAngle;
      for (let t = 1; t < FRONT_COVER_CHAIN_BONES.length; t += 1) {
        let chainBoneName = FRONT_COVER_CHAIN_BONES[t];
        let chainBone = bonesByName.get(chainBoneName);
        let chainBindQuat = frontCoverBindQuatsRef.current.get(chainBoneName);
        if (!chainBone || !chainBindQuat) {
          break;
        }
        let chainAngle = frontSwingAngle * 0.8 ** t;
        coverAxisVecRef.current.copy(AXIS_VECTORS.z);
        applyOpenRotation(chainBone, chainBindQuat, chainAngle, coverAxisVecRef.current, frontPremultiply, boneOpenQuatRef.current);
      }
      frontChainSwingSum = frontSwingAngle * COVER_CHAIN_WEIGHT_SUM;
    } else {
      for (let e = 1; e < FRONT_COVER_CHAIN_BONES.length; e += 1) {
        let t = FRONT_COVER_CHAIN_BONES[e];
        let A = bonesByName.get(t);
        let a = frontCoverBindQuatsRef.current.get(t);
        if (A && a) {
          A.quaternion.copy(a);
        }
      }
    }
    let liveEndFoldBone = bonesByName.get(FRONT_END_FOLD_BONE);
    let liveEndFoldBind = frontEndFoldBindQuatRef.current;
    if (liveEndFoldBone && liveEndFoldBind) {
      coverAxisVecRef.current.copy(AXIS_VECTORS.x);
      applyOpenRotation(liveEndFoldBone, liveEndFoldBind, -frontChainSwingSum, coverAxisVecRef.current, frontPremultiply, boneOpenQuatRef.current);
    }
    let backAxisKey = frontAxisKey;
    let hasBackAxisOverride = backCoverBoneOpenLocalAxis !== undefined && backCoverBoneOpenLocalAxis[0] * backCoverBoneOpenLocalAxis[0] + backCoverBoneOpenLocalAxis[1] * backCoverBoneOpenLocalAxis[1] + backCoverBoneOpenLocalAxis[2] * backCoverBoneOpenLocalAxis[2] > 1e-10 || backCoverBoneOpenAxis !== undefined;
    if (liveBackCoverBone) {
      let axisAbsX;
      let axisAbsY;
      let axisAbsZ;
      let backAxisVec = backCoverAxisVecRef.current;
      if (backCoverBoneOpenLocalAxis !== undefined && backCoverBoneOpenLocalAxis[0] * backCoverBoneOpenLocalAxis[0] + backCoverBoneOpenLocalAxis[1] * backCoverBoneOpenLocalAxis[1] + backCoverBoneOpenLocalAxis[2] * backCoverBoneOpenLocalAxis[2] > 1e-10) {
        backAxisVec.set(backCoverBoneOpenLocalAxis[0], backCoverBoneOpenLocalAxis[1], backCoverBoneOpenLocalAxis[2]).normalize();
      } else if (backCoverBoneOpenAxis !== undefined) {
        backAxisVec.copy(AXIS_VECTORS[backCoverBoneOpenAxis]);
      } else if (hasCoverLocalAxis && coverBoneOpenLocalAxis) {
        backAxisVec.set(coverBoneOpenLocalAxis[0], coverBoneOpenLocalAxis[1], coverBoneOpenLocalAxis[2]).normalize();
      } else {
        backAxisVec.copy(AXIS_VECTORS[frontAxisKey]);
      }
      axisAbsX = Math.abs(backAxisVec.x);
      axisAbsY = Math.abs(backAxisVec.y);
      axisAbsZ = Math.abs(backAxisVec.z);
      backAxisKey = axisAbsX >= axisAbsY && axisAbsX >= axisAbsZ ? "x" : axisAbsY >= axisAbsX && axisAbsY >= axisAbsZ ? "y" : "z";
    }
    let backCoverSwing = 0;
    if (liveBackCoverBone && liveBackCoverBind) {
      if (backCoverOpenAngle > 1e-8) {
        let backAxis = backCoverAxisVecRef.current;
        let backPremultiply = backCoverBoneOpenPremultiplyOpen ?? frontPremultiply;
        let backSwingAngle = -(invertBackCoverOpenDirection ? -backCoverOpenAngle : backCoverOpenAngle) * backCoverOpenAngleSign;
        backCoverSwing = backSwingAngle;
        applyOpenRotation(liveBackCoverBone, liveBackCoverBind, backSwingAngle, backAxis, backPremultiply, boneOpenQuatRef.current);
        for (let e = 1; e < BACK_COVER_CHAIN_BONES.length; e += 1) {
          let backChainBoneName = BACK_COVER_CHAIN_BONES[e];
          let backChainBone = bonesByName.get(backChainBoneName);
          let backChainBind = backCoverBindQuatsRef.current.get(backChainBoneName);
          if (!backChainBone || !backChainBind) {
            break;
          }
          let backChainAngle = backSwingAngle * 0.8 ** e;
          coverAxisVecRef.current.copy(hasBackAxisOverride ? AXIS_VECTORS[backAxisKey] : AXIS_VECTORS.z);
          applyOpenRotation(backChainBone, backChainBind, backChainAngle, coverAxisVecRef.current, backPremultiply, boneOpenQuatRef.current);
        }
      } else {
        liveBackCoverBone.quaternion.copy(liveBackCoverBind);
        for (let e = 1; e < BACK_COVER_CHAIN_BONES.length; e += 1) {
          let t = BACK_COVER_CHAIN_BONES[e];
          let A = bonesByName.get(t);
          let a = backCoverBindQuatsRef.current.get(t);
          if (A && a) {
            A.quaternion.copy(a);
          }
        }
      }
    }
    {
      let spineBoneLive = bonesByName.get(SPINE_BONE);
      let spineBindQuat = spineBindQuatRef.current;
      if (spineBoneLive && spineBindQuat) {
        let spineTiltAngle = spineTiltRadRef?.current ?? 0;
        if (Math.abs(spineTiltAngle) < 0.002) {
          spineTiltAngle = 0;
        }
        if (spineTiltAngle === 0) {
          spineBoneLive.quaternion.copy(spineBindQuat);
        } else {
          spineTiltAxisVecRef.current.copy(AXIS_VECTORS[spineTiltAxis ?? frontAxisKey]);
          applyOpenRotation(spineBoneLive, spineBindQuat, spineTiltAngle, spineTiltAxisVecRef.current, frontPremultiply, boneOpenQuatRef.current);
        }
      }
    }
    let backChainEulerSwingSum = 0;
    if (liveBackCoverBone && liveBackCoverBind && backCoverBindEulersRef.current.size > 0) {
      let backChainAxisKey = hasBackAxisOverride ? backAxisKey : "z";
      backChainEulerSwingSum = sumChainSwing(BACK_COVER_CHAIN_BONES, bonesByName, backCoverBindEulersRef.current, backAxisKey, chainScratchEuler, backChainAxisKey);
    }
    if (liveFrontCoverBone && liveFrontCoverBind && frontCoverBindEulersRef.current.size > 0) {
      sumChainSwing(FRONT_COVER_CHAIN_BONES, bonesByName, frontCoverBindEulersRef.current, frontAxisKey, chainScratchEuler);
    }
    let pages1UsesSpring = !drivePages1RotationFromFrontCoverBone;
    let pages2UsesSpring = !drivePages2RotationFromBackCoverBone;
    {
      let pageDarken = hub.pageStackShaderTuningLiveRef.current.pageDarken;
      let lookInsideShaderTuning = hub.lookInsidePhysicsShaderTuningLiveRef.current;
      let pageBounce = hub.physicsPageBounceLiveRef.current;
      for (let frameStackMesh of interiorStackMeshesRef.current) {
        for (let frameStackMaterial of Array.isArray(frameStackMesh.material) ? frameStackMesh.material : [frameStackMesh.material]) {
          let stackUniforms = frameStackMaterial.uniforms;
          if (stackUniforms?.uPageDarken) {
            stackUniforms.uPageDarken.value = pageDarken;
            if (stackUniforms.bumpScaleBase) {
              stackUniforms.bumpScaleBase.value = lookInsideShaderTuning.bumpScale;
            }
            if (stackUniforms.uShadowGrain) {
              stackUniforms.uShadowGrain.value = lookInsideShaderTuning.shadowGrain;
            }
            if (stackUniforms.uBounceScale) {
              stackUniforms.uBounceScale.value = pageBounce.scale;
            }
            if (stackUniforms.uBounceIntensity) {
              stackUniforms.uBounceIntensity.value = pageBounce.intensity;
            }
            if (stackUniforms.uBounceVariation) {
              stackUniforms.uBounceVariation.value = pageBounce.variation;
            }
            if (stackUniforms.uBounceColor) {
              stackUniforms.uBounceColor.value.setRGB(pageBounce.colorR, pageBounce.colorG, pageBounce.colorB);
            }
          }
        }
      }
    }
    if (drivePages1RotationFromFrontCoverBone && liveFrontCoverBone && liveFrontCoverBind) {
      let pages1BoneNode = pages1Ref.current;
      if (pages1BoneNode) {
        pages1DeltaQuat.copy(liveFrontCoverBone.quaternion).multiply(frontCoverRestInverseQuat.copy(liveFrontCoverBind).invert());
        pages1BoneNode.quaternion.copy(pages1RestQuatRef.current).premultiply(pages1DeltaQuat);
      }
    }
    {
      let e = pages1Ref.current;
      if (e && !pages1UsesSpring) {
        syncRotationFromQuaternion(e);
      }
    }
    let fixedStep = 1 / 60;
    if (pages1UsesSpring) {
      let e = pages1Ref.current;
      if (e) {
        let pages1RestEulerNow = pages1RestEulerRef.current;
        let pages1Yaw = pages1RestEulerNow.y;
        if (liveFrontCoverBone && liveFrontCoverBind && frontCoverBindEulersRef.current.size > 0) {
          hub.COVER_FLAP_OPEN_MAX_RAD;
          FRONT_COVER_CHAIN_BONES.length;
          coverSwingSoftLimitScale(Math.abs(frontCoverOpenAngle));
          let pages1Drive = COVER_CHAIN_WEIGHT_SUM * 0.95 * frontCoverOpenAngle * 1 * pageRotMul;
          let pages1SpringTune = hub.pageStackSpringTuneRef.current;
          let pages1RotationFollow = pages1SpringTune.rotationFollow;
          let pages1FollowStep = pages1SpringTune.stiffness * 0.3 * fixedStep;
          if (Math.abs(pages1Drive) > 0.000001) {
            pages1FollowRef.current = advanceOpenProgress(pages1FollowRef.current, pages1FollowStep, lookInsideProgress);
          } else {
            pages1FollowRef.current = 0;
          }
          let pages1FollowFactor = pages1RotationFollow * (pages1FollowRef.current * pages1FollowRef.current);
          let pages1MaxYawDelta = Math.abs(pages1Drive) * Math.max(1, pages1RotationFollow);
          let pages1TargetYaw = pages1RestEulerNow.y + pages1Drive * pages1FollowFactor;
          let pages1CurrentYaw = pages1SpringYawRef.current;
          if (pages1FollowFactor >= 0.999 || pages1CurrentYaw === null) {
            pages1Yaw = pages1CurrentYaw === null ? pages1TargetYaw : stepAngleToward(pages1CurrentYaw, pages1TargetYaw, MAX_ANGLE_STEP_RAD);
            pages1SpringVelocityRef.current = 0;
          } else if (pages1FollowFactor <= 0.001) {
            pages1Yaw = pages1RestEulerNow.y;
            pages1SpringVelocityRef.current = 0;
          } else {
            let pages1SpringStiffness = pages1SpringTune.stiffness * pages1RotationFollow * 2;
            let pages1SpringDamping = pages1SpringTune.damping;
            let pages1YawError = pages1TargetYaw - pages1CurrentYaw;
            pages1SpringVelocityRef.current += pages1SpringStiffness * pages1YawError * fixedStep;
            pages1SpringVelocityRef.current *= Math.exp(-pages1SpringDamping * fixedStep);
            if (pages1YawError * pages1SpringVelocityRef.current < 0) {
              pages1SpringVelocityRef.current = 0;
            }
            pages1Yaw = pages1CurrentYaw + pages1SpringVelocityRef.current * fixedStep;
            if (pages1YawError !== 0 && (pages1Yaw - pages1CurrentYaw) * pages1YawError < 0) {
              pages1Yaw = pages1CurrentYaw;
              pages1SpringVelocityRef.current = 0;
            }
            if (pages1YawError * (pages1Yaw - pages1TargetYaw) > 0) {
              pages1Yaw = pages1TargetYaw;
              pages1SpringVelocityRef.current = 0;
            }
          }
          if (Math.abs(pages1Yaw - pages1RestEulerNow.y) > pages1MaxYawDelta) {
            pages1Yaw = pages1RestEulerNow.y + Math.sign(pages1Yaw - pages1RestEulerNow.y) * pages1MaxYawDelta;
            pages1SpringVelocityRef.current = 0;
          }
          pages1SpringYawRef.current = pages1Yaw;
        } else {
          pages1SpringYawRef.current = null;
          pages1SpringVelocityRef.current = 0;
        }
        e.rotation.set(pages1RestEulerNow.x, pages1Yaw, pages1RestEulerNow.z, pages1RestEulerNow.order);
      }
    }
    let pages1CurveMeshesNow = pages1CurveMeshesRef.current;
    if (pages1CurveMeshesNow.length > 0 && liveFrontCoverBone && liveFrontCoverBind) {
      for (let e = 0; e < pages1CurveMeshesNow.length; e += 1) {
        let {
          mesh,
          curveIndex
        } = pages1CurveMeshesNow[e];
        let pages1MorphInfluences = mesh.morphTargetInfluences;
        if (pages1MorphInfluences && curveIndex < pages1MorphInfluences.length) {
          pages1MorphInfluences[curveIndex] = Math.min(0.9, pages1Curl);
        }
      }
    }
    if (drivePages2RotationFromBackCoverBone && liveBackCoverBone && liveBackCoverBind) {
      let pages2BoneNode = pages2Ref.current;
      if (pages2BoneNode) {
        if (stackCoupled) {
          pages2DeltaQuat.copy(liveBackCoverBone.quaternion).multiply(backCoverRestInverseQuat.copy(liveBackCoverBind).invert());
          (function (e, t) {
            let A = Math.min(1, Math.max(-1, e.w));
            let a = Math.acos(A) * 2;
            if (a < 1e-8) {
              return t.identity();
            }
            let i = Math.sqrt(Math.max(0, 1 - A * A));
            if (i < 1e-8) {
              return t.copy(e);
            }
            let o = a * 0.28 * 0.5;
            let r = Math.sin(o);
            let n = 1 / i;
            t.set(e.x * n * r, e.y * n * r, e.z * n * r, Math.cos(o));
            t.normalize();
          })(pages2DeltaQuat, pages2DampedQuat);
          pages2BoneNode.quaternion.copy(pages2RestQuatRef.current).premultiply(pages2DampedQuat);
        } else {
          pages2BoneNode.quaternion.copy(pages2RestQuatRef.current);
        }
      }
    }
    {
      let e = pages2Ref.current;
      if (e && !pages2UsesSpring) {
        syncRotationFromQuaternion(e);
      }
    }
    if (pages2UsesSpring) {
      let pages2Target = pages2Ref.current;
      if (pages2Target) {
        let pages2RestEulerNow = pages2RestEulerRef.current;
        let pages2Yaw = pages2RestEulerNow.y;
        if (liveBackCoverBone && liveBackCoverBind && backCoverBindEulersRef.current.size > 0) {
          coverSwingSoftLimitScale(backCoverOpenAngle);
          let pages2SpringTune = hub.pageStackSpringTuneRef.current;
          let pages2RotationFollow = pages2SpringTune.rotationFollow;
          let pages2Drive = COVER_CHAIN_WEIGHT_SUM * 0.95 * backCoverSwing * 1 * pageRotMul;
          let pages2FollowStep = pages2SpringTune.stiffness * 0.3 * fixedStep;
          if (Math.abs(pages2Drive) > 0.000001) {
            pages2FollowRef.current = advanceOpenProgress(pages2FollowRef.current, pages2FollowStep, lookInsideProgress);
          } else {
            pages2FollowRef.current = 0;
          }
          let pages2FollowFactor = pages2RotationFollow * (pages2FollowRef.current * pages2FollowRef.current);
          let pages2TargetYaw = pages2RestEulerNow.y + pages2Drive * pages2FollowFactor;
          let pages2CurrentYaw = pages2SpringYawRef.current;
          if (pages2FollowFactor >= 0.999 || pages2CurrentYaw === null) {
            pages2Yaw = pages2CurrentYaw === null ? pages2TargetYaw : stepAngleToward(pages2CurrentYaw, pages2TargetYaw, MAX_ANGLE_STEP_RAD);
            pages2SpringVelocityRef.current = 0;
          } else if (pages2FollowFactor <= 0.001) {
            pages2Yaw = pages2RestEulerNow.y;
            pages2SpringVelocityRef.current = 0;
          } else {
            let pages2SpringStiffness = pages2SpringTune.stiffness * pages2RotationFollow * 2;
            let pages2SpringDamping = pages2SpringTune.damping;
            let pages2YawError = pages2TargetYaw - pages2CurrentYaw;
            pages2SpringVelocityRef.current += pages2SpringStiffness * pages2YawError * fixedStep;
            pages2SpringVelocityRef.current *= Math.exp(-pages2SpringDamping * fixedStep);
            if (pages2YawError * pages2SpringVelocityRef.current < 0) {
              pages2SpringVelocityRef.current = 0;
            }
            pages2Yaw = pages2CurrentYaw + pages2SpringVelocityRef.current * fixedStep;
            if (pages2YawError !== 0 && (pages2Yaw - pages2CurrentYaw) * pages2YawError < 0) {
              pages2Yaw = pages2CurrentYaw;
              pages2SpringVelocityRef.current = 0;
            }
            if (pages2YawError * (pages2Yaw - pages2TargetYaw) > 0) {
              pages2Yaw = pages2TargetYaw;
              pages2SpringVelocityRef.current = 0;
            }
          }
          let pages2MaxYawDelta = Math.abs(pages2Drive) * Math.max(pages2FollowFactor, 1);
          if (pages2MaxYawDelta > 0 && Math.abs(pages2Yaw - pages2RestEulerNow.y) > pages2MaxYawDelta) {
            pages2Yaw = pages2RestEulerNow.y + Math.sign(pages2Yaw - pages2RestEulerNow.y) * pages2MaxYawDelta;
            pages2SpringVelocityRef.current = 0;
          }
          pages2SpringYawRef.current = pages2Yaw;
        } else {
          pages2SpringYawRef.current = null;
          pages2SpringVelocityRef.current = 0;
        }
        pages2Target.rotation.set(pages2RestEulerNow.x, pages2Yaw, pages2RestEulerNow.z, pages2RestEulerNow.order);
      }
    }
    if (drivePages2FromBackCover) {
      let pages2CurveAmount = pages2CurveFromFrontCover ? frontFlapOpenProgress * curlCap : pages2Curl;
      let pages2CurveApplied = stackCoupled ? pages2CurveAmount : 0;
      let pages2CurveMeshesNow = pages2CurveMeshesRef.current;
      for (let e = 0; e < pages2CurveMeshesNow.length; e += 1) {
        let {
          mesh,
          curveIndex
        } = pages2CurveMeshesNow[e];
        let pages2MorphInfluences = mesh.morphTargetInfluences;
        if (pages2MorphInfluences && curveIndex < pages2MorphInfluences.length) {
          pages2MorphInfluences[curveIndex] = Math.min(0.9, pages2CurveApplied);
        }
      }
    }
    if (coverDiagnosticsHudVisible) {
      let pages1FromSpring = !drivePages1RotationFromFrontCoverBone;
      let pages1HudNode = pages1FromSpring ? pages1Ref.current : pages1MeshRef.current ?? pages1Ref.current;
      let pages1RotationYDeg = 0;
      let pages1EulerYDeg = 0;
      let pages1EulerDeg = {
        x: 0,
        y: 0,
        z: 0
      };
      if (pages1HudNode) {
        pages1RotationYDeg = pages1HudNode.rotation.y * 180 / Math.PI;
        rotationScratchEuler.setFromQuaternion(pages1HudNode.quaternion, pages1HudNode.rotation.order);
        let pages1EulerX = rotationScratchEuler.x;
        let pages1EulerZ = rotationScratchEuler.z;
        if (pages1FromSpring) {
          pages1EulerYDeg = pages1RotationYDeg;
          pages1EulerDeg = {
            x: pages1EulerX * 180 / Math.PI,
            y: pages1RotationYDeg,
            z: pages1EulerZ * 180 / Math.PI
          };
        } else {
          pages1EulerYDeg = rotationScratchEuler.y * 180 / Math.PI;
          pages1EulerDeg = {
            x: pages1EulerX * 180 / Math.PI,
            y: rotationScratchEuler.y * 180 / Math.PI,
            z: pages1EulerZ * 180 / Math.PI
          };
        }
      }
      let pages2FromSpring = !drivePages2RotationFromBackCoverBone;
      let pages2HudNode = pages2Ref.current;
      let pages2RotationYDeg = 0;
      let pages2EulerYDeg = 0;
      if (pages2HudNode) {
        pages2RotationYDeg = pages2HudNode.rotation.y * 180 / Math.PI;
        rotationScratchEuler.setFromQuaternion(pages2HudNode.quaternion, pages2HudNode.rotation.order);
        pages2EulerYDeg = pages2FromSpring ? pages2RotationYDeg : rotationScratchEuler.y * 180 / Math.PI;
      }
      let frontCoverEulerDeg = {
        x: 0,
        y: 0,
        z: 0
      };
      let backCoverEulerDeg = {
        x: 0,
        y: 0,
        z: 0
      };
      let backCoverEulerZDeltaDeg = 0;
      if (liveFrontCoverBone) {
        rotationScratchEuler.setFromQuaternion(liveFrontCoverBone.quaternion, liveFrontCoverBone.rotation.order);
        frontCoverEulerDeg = {
          x: rotationScratchEuler.x * 180 / Math.PI,
          y: rotationScratchEuler.y * 180 / Math.PI,
          z: rotationScratchEuler.z * 180 / Math.PI
        };
      }
      if (liveBackCoverBone) {
        rotationScratchEuler.setFromQuaternion(liveBackCoverBone.quaternion, liveBackCoverBone.rotation.order);
        backCoverEulerDeg = {
          x: rotationScratchEuler.x * 180 / Math.PI,
          y: rotationScratchEuler.y * 180 / Math.PI,
          z: rotationScratchEuler.z * 180 / Math.PI
        };
        backCoverEulerZDeltaDeg = shortestAngleDelta(backCoverBindEulerZRef.current, rotationScratchEuler.z) * 180 / Math.PI;
      }
      diagnosticsSnapshotRef.current = {
        pages1RotationYDeg: pages1RotationYDeg,
        pages1EulerYDeg: pages1EulerYDeg,
        pages1EulerDeg: pages1EulerDeg,
        pages1HudInteriorMesh: pages1FromSpring && pages1HudNode != null && pages1HudNode === pages1Ref.current,
        pages1CoverChainRotationGain: PAGES_CHAIN_GAIN_BASE * 1.4,
        pages2RotationYDeg: pages2RotationYDeg,
        pages2EulerYDeg: pages2EulerYDeg,
        pages2HudInteriorMesh: pages2FromSpring && pages2HudNode != null && pages2HudNode === pages2Ref.current,
        pages2CoverChainRotationGain: PAGES_CHAIN_GAIN_BASE * 3.2199999999999998,
        frontCoverEulerZDeg: frontCoverEulerDeg.z,
        backCoverEulerZDeg: backCoverEulerDeg.z,
        backCoverEulerZBindDeg: backCoverBindEulerZRef.current * 180 / Math.PI,
        backCoverEulerZDeltaDeg: backCoverEulerZDeltaDeg,
        frontEulerDeg: frontCoverEulerDeg,
        backEulerDeg: backCoverEulerDeg,
        frontDeltaDeg: frontCoverOpenAngle * 180 / Math.PI,
        backSwingDeg: backCoverSwing * 180 / Math.PI,
        backChainEulerSwingSumDeg: backChainEulerSwingSum * 180 / Math.PI,
        axisKey: frontAxisKey,
        premultiply: frontPremultiply,
        invertBack: invertBackCoverOpenDirection,
        drivePages2: drivePages2FromBackCover,
        pages2TiltAxis: pages2TiltLocalAxis,
        pages2TiltFullRadDeg: (pages2TiltFullRad ?? PAGES2_TILT_FULL_RAD_DEFAULT) * 180 / Math.PI,
        pages2TiltGain: pages2TiltBackCoverGain,
        pageStackFanMode: "off",
        pageStackCoupleToCovers
      };
    }
    let hologramTuning = hologramEffect.V.current;
    let radioTuning = radioEffect.V.current;
    let applyHologramUniforms = hologramShaderUniforms => {
      hologramShaderUniforms.uHologramIntensity.value = hologramEffect.e.intensity;
      hologramShaderUniforms.uHologramTime.value = hologramEffect.e.time;
      hologramShaderUniforms.uHologramMouse.value.copy(hologramEffect.e.mouse);
      hologramShaderUniforms.uHologramScanlineFreq.value = hologramTuning.scanlineFrequency;
      hologramShaderUniforms.uHologramScanlineSpeed.value = hologramTuning.scanlineSpeed;
      hologramShaderUniforms.uHologramScanlineStrength.value = hologramTuning.scanlineStrength;
      hologramShaderUniforms.uHologramChromaticStrength.value = hologramTuning.chromaticStrength;
      hologramShaderUniforms.uHologramLightBoost.value = hologramEffect.e.lightBoost;
      hologramShaderUniforms.uHologramWaveAmpMul.value = hologramEffect.e.waveAmpMul;
      hologramShaderUniforms.uHologramChromaticTimeMul.value = hologramEffect.e.chromaticTimeMul;
      let hologramTint = hologramShaderUniforms.uHologramTint.value;
      hologramTint.x = hologramTuning.tintR;
      hologramTint.y = hologramTuning.tintG;
      hologramTint.z = hologramTuning.tintB;
      if (hologramShaderUniforms.uRadioIntensity) {
        hologramShaderUniforms.uRadioIntensity.value = radioEffect.l.intensity;
        hologramShaderUniforms.uRadioTime.value = radioEffect.l.time;
        hologramShaderUniforms.uRadioRingFreq.value = radioTuning.ringFrequency;
        hologramShaderUniforms.uRadioRingSpeed.value = radioTuning.ringSpeed;
        hologramShaderUniforms.uRadioRingStrength.value = radioTuning.ringStrength;
        hologramShaderUniforms.uRadioDisplaceAmp.value = radioTuning.displaceAmp;
        hologramShaderUniforms.uRadioNormalAmp.value = radioTuning.normalAmp;
        if (hologramShaderUniforms.uRadioNoiseAmp) {
          hologramShaderUniforms.uRadioNoiseAmp.value = radioTuning.noiseAmp;
        }
        if (hologramShaderUniforms.uRadioNoiseScale) {
          hologramShaderUniforms.uRadioNoiseScale.value = radioTuning.noiseScale;
        }
        if (hologramShaderUniforms.uRadioNoiseSpeed) {
          hologramShaderUniforms.uRadioNoiseSpeed.value = radioTuning.noiseSpeed;
        }
        hologramShaderUniforms.uRadioCenter.value.set(radioTuning.centerX, radioTuning.centerY);
        let radioTint = hologramShaderUniforms.uRadioTint.value;
        radioTint.x = radioTuning.tintR;
        radioTint.y = radioTuning.tintG;
        radioTint.z = radioTuning.tintB;
      }
    };
    applyHologramUniforms(bookMaterial.uniforms);
    for (let e of endpaperMeshEntriesRef.current) {
      for (let t of Array.isArray(e.mesh.material) ? e.mesh.material : [e.mesh.material]) {
        if (t.uniforms?.uHologramIntensity) {
          applyHologramUniforms(t.uniforms);
        }
      }
    }
    for (let e of interiorStackMeshesRef.current) {
      for (let t of Array.isArray(e.material) ? e.material : [e.material]) {
        if (t.uniforms?.uHologramIntensity) {
          applyHologramUniforms(t.uniforms);
        }
      }
    }
    for (let e of pagesMeshesRef.current) {
      for (let t of Array.isArray(e.material) ? e.material : [e.material]) {
        if (t.uniforms?.uHologramIntensity) {
          applyHologramUniforms(t.uniforms);
        } else if (t.userData?.hologramUniforms) {
          let hologramUniformSet = t.userData.hologramUniforms;
          hologramUniformSet.uHologramIntensity.value = hologramEffect.e.intensity;
          hologramUniformSet.uHologramTime.value = hologramEffect.e.time;
          hologramUniformSet.uHologramMouse.value.copy(hologramEffect.e.mouse);
          hologramUniformSet.uHologramScanlineFreq.value = hologramTuning.scanlineFrequency;
          hologramUniformSet.uHologramScanlineSpeed.value = hologramTuning.scanlineSpeed;
          hologramUniformSet.uHologramScanlineStrength.value = hologramTuning.scanlineStrength;
          hologramUniformSet.uHologramChromaticStrength.value = hologramTuning.chromaticStrength;
          hologramUniformSet.uHologramLightBoost.value = hologramEffect.e.lightBoost;
          hologramUniformSet.uHologramWaveAmpMul.value = hologramEffect.e.waveAmpMul;
          hologramUniformSet.uHologramChromaticTimeMul.value = hologramEffect.e.chromaticTimeMul;
          hologramUniformSet.uHologramTint.value.set(hologramTuning.tintR, hologramTuning.tintG, hologramTuning.tintB);
        }
      }
    }
    {
      let coverWipe = coverWipeEffect.f;
      let wipeUniforms = bookMaterial.uniforms;
      if (coverWipe.activeBookIndex === bookTexPriority) {
        wipeUniforms.uCoverWipe.value = coverWipe.wipe;
        wipeUniforms.uCoverWipeTime.value = coverWipe.time;
        bookMaterial.transparent = coverWipe.wipe > 0.001 && coverWipe.wipe < 0.999;
        wipeUniforms.uCoverWipeThickFrom.value = coverWipe.baseThickness || config.material.thickness;
        wipeUniforms.uCoverWipeThickTo.value = coverWipe.incomingThickness;
        if (coverWipe.baseDiffuse && wipeUniforms.diffuseMapCustom.value !== coverWipe.baseDiffuse) {
          wipeUniforms.diffuseMapCustom.value = coverWipe.baseDiffuse;
          wipeUniforms.bumpMapCustom.value = coverWipe.baseBump;
          wipeUniforms.foilMap.value = coverWipe.baseFoil;
          wipeUniforms.foilOpacity.value = coverWipe.baseFoilOpacity;
          wipeUniforms.foilSpecular.value = coverWipe.baseFoilSpecular;
          wipeUniforms.foilDetail.value = coverWipe.baseFoilDetail;
        }
        if (coverWipe.incomingDiffuse) {
          wipeUniforms.diffuseMapCustom2.value = coverWipe.incomingDiffuse;
        }
        if (coverWipe.incomingBump) {
          wipeUniforms.bumpMapCustom2.value = coverWipe.incomingBump;
        }
        if (coverWipe.incomingFoil) {
          wipeUniforms.foilMap2.value = coverWipe.incomingFoil;
        }
        wipeUniforms.foilOpacity2.value = coverWipe.incomingFoilOpacity;
        wipeUniforms.foilSpecular2.value = coverWipe.incomingFoilSpecular;
        wipeUniforms.foilDetail2.value = coverWipe.incomingFoilDetail;
        wipeUniforms.bumpScaleBase2.value = coverWipe.incomingBumpScaleBase;
        wipeUniforms.bumpScaleCustom2.value = coverWipe.incomingBumpScaleCustom;
      } else {
        wipeUniforms.uCoverWipe.value = 0;
        if (bookMaterial.transparent && coverWipe.activeBookIndex < 0) {
          bookMaterial.transparent = false;
        }
      }
    }
  });
  let bookEuler = useMemo(() => skipBookRotation ? new THREE.Euler(0, 0, 0, "XYZ") : new THREE.Euler(bookRotationX, bookRotationY, 0, "XYZ"), [skipBookRotation, bookRotationX, bookRotationY]);
  if (isRigged && riggedScene) {
    let lookInsideHosted = !!lookInsideOpenProgressRef && !!onPages2HostForLookInside;
    let leafCount = (0, pageSpreads.E)(pageCount);
    let centerSpreadUrls = staticStackCenterSpread ? (0, pageSpreads.D)(pageCount, pageImages) : undefined;
    let centerFrontUrl = centerSpreadUrls?.front;
    let centerBackUrl = centerSpreadUrls?.back;
    return jsxs("group", {
      ref: bookGroupRef,
      position,
      rotation: new THREE.Euler(rotation[0], rotation[1], rotation[2]),
      children: [jsx("group", {
        ref: scaledBookGroupRef,
        rotation: bookEuler,
        scale: [0.85, 0.85, 0.85],
        children: jsx("primitive", {
          object: riggedScene
        })
      }), pages2Host && buildStaticPageStack && (!lookInsideHosted || !lookInsidePortalMounted) ? jsx(staticPageStack.f, {
        host: pages2Host,
        leafCount: leafCount,
        bookThicknessRatio: config.material.thickness / 3.374,
        stackThicknessPct,
        coverFlapOpenRef: frontFlapOpenProgressRef,
        backCoverFlapOpenRef: backFlapOpenProgressRef,
        centerFrontUrl: centerFrontUrl,
        centerBackUrl: centerBackUrl,
        wireframe,
        pageColor,
        edgeArtMap: bookMaterial.uniforms.diffuseMapCustom,
        tintedLeaves
      }) : null, coverBonePreview && coverBonePreviewCycle ? jsx(Html, {
        fullscreen: true,
        prepend: true,
        pointerEvents: "none",
        children: jsxs("div", {
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            paddingTop: "12vh",
            width: "100%",
            height: "100%",
            boxSizing: "border-box"
          },
          children: [jsx("div", {
            style: {
              fontSize: "clamp(64px, 20vw, 160px)",
              fontWeight: 900,
              lineHeight: 1,
              color: "#fff",
              textShadow: "0 0 24px #000, 0 4px 32px #000",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, monospace",
              animation: "bookBoneHudFlash 0.45s ease-in-out infinite alternate"
            },
            children: coverPreviewLabel.label
          }), jsx("div", {
            style: {
              marginTop: 12,
              fontSize: 15,
              fontWeight: 600,
              color: "rgba(255,255,255,0.92)",
              textShadow: "0 1px 8px #000",
              fontFamily: "system-ui, sans-serif",
              letterSpacing: "0.02em"
            },
            children: coverPreviewLabel.sub
          }), jsx("style", {
            children: `
                  @keyframes bookBoneHudFlash {
                    from { opacity: 0.25; filter: brightness(0.9); }
                    to { opacity: 1; filter: brightness(1.15); }
                  }
                `
          })]
        })
      }) : null]
    });
  }
  if (mergedStaticGeometry) {
    return jsx("group", {
      ref: bookGroupRef,
      position,
      rotation: new THREE.Euler(rotation[0], rotation[1], rotation[2]),
      children: jsx("mesh", {
        geometry: mergedStaticGeometry,
        material: bookMaterial,
        rotation: bookEuler,
        scale: [config.material.thickness / 3.374 * 0.85, 0.85, 0.85]
      })
    });
  } else {
    return null;
  }
};
const setTextureFocusIndex = function (index) {
  if (index !== textureFocusIndex && Number.isFinite(index)) {
    textureFocusIndex = index;
    textureLoadQueue.sort((jobA, jobB) => Math.abs(jobA.index - textureFocusIndex) - Math.abs(jobB.index - textureFocusIndex));
  }
};
var stackLayout = __ns(m94086$);
let shadowCatcherPlanePoint = new THREE.Vector3(0, stackLayout.V, hub.BOOK_STACK_SHADOW_CATCHER_PLANE_Z);
let keyDirectionScratch = new THREE.Vector3();
let keyShadowOffsetScratch = new THREE.Vector3();
let KEY_LIGHT_POINTER_PARALLAX = 0.7000000000000001;
function rotateXZ(x, z, angle) {
  let cos = Math.cos(angle);
  let sin = Math.sin(angle);
  return {
    x: x * cos + z * sin,
    z: -x * sin + z * cos
  };
}
let GRAIN_TINT_DEFAULT = [0.824, 0.824, 0.816];
function cloudNoise(time, seed) {
  return Math.sin(time * 0.7 + seed * 1.3) * 0.6 + Math.sin(time * 1.9 + seed * 2.7) * 0.3 + Math.sin(time * 3.3 + seed * 4.1) * 0.1;
}
function mixHexColors(fromHex, toHex, amount) {
  let fromRed = fromHex >> 16 & 255;
  let fromGreen = fromHex >> 8 & 255;
  let fromBlue = fromHex & 255;
  return Math.round(fromRed + ((toHex >> 16 & 255) - fromRed) * amount) << 16 | Math.round(fromGreen + ((toHex >> 8 & 255) - fromGreen) * amount) << 8 | Math.round(fromBlue + ((toHex & 255) - fromBlue) * amount);
}
let paletteScratchColor = new THREE.Color();
let paletteHsl = {
  h: 0,
  s: 0,
  l: 0
};
function blendLightsTuning(fromTuning, toTuning, amount) {
  if (!fromTuning || !toTuning) {
    return fromTuning ?? toTuning ?? hub.HOME_STACK_LIGHTS_TUNING_DEFAULT;
  }
  let lerp = (startValue, endValue) => startValue + (endValue - startValue) * amount;
  return {
    ambientColor: mixHexColors(fromTuning.ambientColor, toTuning.ambientColor, amount),
    ambientIntensity: lerp(fromTuning.ambientIntensity, toTuning.ambientIntensity),
    keyColor: mixHexColors(fromTuning.keyColor, toTuning.keyColor, amount),
    keyIntensity: lerp(fromTuning.keyIntensity, toTuning.keyIntensity),
    keyPositionX: lerp(fromTuning.keyPositionX, toTuning.keyPositionX),
    keyPositionY: lerp(fromTuning.keyPositionY, toTuning.keyPositionY),
    keyPositionZ: lerp(fromTuning.keyPositionZ, toTuning.keyPositionZ),
    sunColor: mixHexColors(fromTuning.sunColor, toTuning.sunColor, amount),
    sunIntensity: lerp(fromTuning.sunIntensity, toTuning.sunIntensity),
    sunPositionX: lerp(fromTuning.sunPositionX, toTuning.sunPositionX),
    sunPositionY: lerp(fromTuning.sunPositionY, toTuning.sunPositionY),
    sunPositionZ: lerp(fromTuning.sunPositionZ, toTuning.sunPositionZ),
    spotColor: mixHexColors(fromTuning.spotColor, toTuning.spotColor, amount),
    spotIntensity: lerp(fromTuning.spotIntensity, toTuning.spotIntensity),
    spotAngle: lerp(fromTuning.spotAngle, toTuning.spotAngle),
    spotPositionX: lerp(fromTuning.spotPositionX, toTuning.spotPositionX),
    spotPositionY: lerp(fromTuning.spotPositionY, toTuning.spotPositionY),
    spotPositionZ: lerp(fromTuning.spotPositionZ, toTuning.spotPositionZ),
    shadowFrustumHalf: lerp(fromTuning.shadowFrustumHalf, toTuning.shadowFrustumHalf),
    shadowCameraNear: lerp(fromTuning.shadowCameraNear, toTuning.shadowCameraNear),
    shadowCameraFar: lerp(fromTuning.shadowCameraFar, toTuning.shadowCameraFar),
    shadowBias: lerp(fromTuning.shadowBias, toTuning.shadowBias),
    shadowNormalBias: lerp(fromTuning.shadowNormalBias, toTuning.shadowNormalBias),
    shadowRadius: lerp(fromTuning.shadowRadius, toTuning.shadowRadius),
    shadowMapSize: amount >= 0.5 ? toTuning.shadowMapSize : fromTuning.shadowMapSize
  };
}
function applyShadowTuning(light, tuning) {
  if (!light?.shadow || !tuning) {
    return;
  }
  let shadow = light.shadow;
  shadow.bias = tuning.shadowBias;
  shadow.normalBias = tuning.shadowNormalBias;
  shadow.radius = tuning.shadowRadius;
  (0, hub.applyViewportShadowMapSize)(shadow, tuning.shadowMapSize);
  let shadowCamera = shadow.camera;
  let frustumHalf = Math.max(1, tuning.shadowFrustumHalf);
  shadowCamera.left = -frustumHalf;
  shadowCamera.right = frustumHalf;
  shadowCamera.top = frustumHalf;
  shadowCamera.bottom = -frustumHalf;
  shadowCamera.near = Math.max(0.001, tuning.shadowCameraNear);
  shadowCamera.far = Math.max(shadowCamera.near + 0.01, tuning.shadowCameraFar);
  shadowCamera.updateProjectionMatrix();
}
const HomeStackLights = ({
  lookInsideOpenProgressRef,
  lookInsideCoverProgressRef,
  bookBackgroundColor,
  bookPaletteColors,
  zineOpen,
  pinned
}) => {
  let invalidate = useThree(e => e.invalidate);
  let scene = useThree(e => e.scene);
  let pointerRef = useRef({
    x: 0,
    y: 0
  });
  let ambientLightRef = useRef(null);
  let keyLightRef = useRef(null);
  let sunLightRef = useRef(null);
  let spotLightRef = useRef(null);
  let spotTargetRef = useRef(null);
  let spotPositionRef = useRef({
    x: 0,
    y: 0,
    z: 0
  });
  let spotTargetPositionRef = useRef({
    x: 0,
    y: 0,
    z: 0
  });
  let blendedLookInsideTuningRef = useRef(null);
  let lookInsideBlendRef = useRef(0);
  let lastPaletteColorRef = useRef(undefined);
  let keyTintTargetRef = useRef(null);
  let keyTintRef = useRef(null);
  let colorThemeBlendRef = useRef(0);
  let bookColorTargetRef = useRef(null);
  let bookColorRef = useRef(null);
  let ambientTintTargetRef = useRef(null);
  let ambientTintRef = useRef(null);
  let grainTintTargetRef = useRef(null);
  let grainTintRef = useRef(null);
  let darkBlendRef = useRef(0);
  let productionParallaxRef = useRef(0);
  useEffect(() => () => {
    hub.homeStackSunLightLiveRef.current = null;
    hub.homeStackKeyLightLiveRef.current = null;
  }, []);
  useEffect(() => {
    let e = e => {
      if (e.pointerType !== "touch") {
        pointerRef.current.x = e.clientX / Math.max(1, window.innerWidth) * 2 - 1;
        pointerRef.current.y = -(e.clientY / Math.max(1, window.innerHeight) * 2 - 1);
      }
    };
    window.addEventListener("pointermove", e);
    return () => window.removeEventListener("pointermove", e);
  }, []);
  useLayoutEffect(() => {
    let initialTuning = {
      ...hub.HOME_STACK_LIGHTS_TUNING_DEFAULT,
      ...hub.homeStackLightsTuningLiveRef.current
    };
    applyShadowTuning(keyLightRef.current, initialTuning);
    if (sunLightRef.current?.castShadow) {
      applyShadowTuning(sunLightRef.current, initialTuning);
    }
    let spot = spotLightRef.current;
    let spotAim = spotTargetRef.current;
    if (spot && spotAim) {
      scene.add(spotAim);
      spot.target = spotAim;
    }
  }, [scene]);
  useEffect(() => (0, hub.subscribeHomeStackLightsTuningNotify)(() => {
    invalidate();
  }), [invalidate]);
  useFrame((state, delta) => {
    let activeTuning;
    let dt = pinned ? 1000000 : Math.min(delta, 0.064);
    if (pinned) {
      pointerRef.current.x = pinned.pointerX;
      pointerRef.current.y = pinned.pointerY;
    }
    let baseTuning = {
      ...hub.HOME_STACK_LIGHTS_TUNING_DEFAULT,
      ...hub.homeStackLightsTuningLiveRef.current
    };
    let lookInsideOpen = lookInsideOpenProgressRef?.current ?? 0;
    let openingBookIndex = hub.bookOpenTransitionLiveRef.current.active ? hub.bookOpenTransitionLiveRef.current.index : -1;
    let paletteColor = (openingBookIndex >= 0 ? bookPaletteColors?.[openingBookIndex] : undefined) ?? bookBackgroundColor;
    if (paletteColor && paletteColor !== lastPaletteColorRef.current) {
      let hexDigits;
      let red;
      let green;
      lastPaletteColorRef.current = paletteColor;
      red = parseInt((hexDigits = paletteColor.replace("#", "")).slice(0, 2), 16);
      green = parseInt(hexDigits.slice(2, 4), 16);
      ambientTintTargetRef.current = Math.round(red * 0.25 + 157.5) << 16 | Math.round(green * 0.25 + 157.5) << 8 | Math.round(parseInt(hexDigits.slice(4, 6), 16) * 0.25 + 156);
      let paletteHex = parseInt(paletteColor.replace("#", ""), 16);
      bookColorTargetRef.current = paletteHex;
      paletteScratchColor.setHex(paletteHex >>> 0, THREE.SRGBColorSpace);
      paletteScratchColor.getHSL(paletteHsl, THREE.SRGBColorSpace);
      paletteScratchColor.setHSL(paletteHsl.h, paletteHsl.s * 0.5, paletteHsl.l, THREE.SRGBColorSpace);
      keyTintTargetRef.current = paletteScratchColor.getHex(THREE.SRGBColorSpace);
      if (keyTintRef.current == null) {
        keyTintRef.current = keyTintTargetRef.current;
      }
      grainTintTargetRef.current = [(paletteHex >> 16 & 255) / 255 * 0.25 + 0.618, (paletteHex >> 8 & 255) / 255 * 0.25 + 0.618, (paletteHex & 255) / 255 * 0.25 + 0.612];
      if (ambientTintRef.current == null) {
        ambientTintRef.current = ambientTintTargetRef.current;
      }
      if (bookColorRef.current == null) {
        bookColorRef.current = bookColorTargetRef.current;
      }
      if (grainTintRef.current == null) {
        grainTintRef.current = [...grainTintTargetRef.current];
      }
    }
    {
      let ease = 1 - Math.exp(dt * -3);
      if (ambientTintTargetRef.current != null && ambientTintRef.current != null) {
        ambientTintRef.current = mixHexColors(ambientTintRef.current, ambientTintTargetRef.current, ease);
      }
      if (bookColorTargetRef.current != null && bookColorRef.current != null) {
        bookColorRef.current = mixHexColors(bookColorRef.current, bookColorTargetRef.current, ease);
      }
      let grainTarget = grainTintTargetRef.current;
      let grainCurrent = grainTintRef.current;
      if (grainTarget && grainCurrent) {
        grainCurrent[0] += (grainTarget[0] - grainCurrent[0]) * ease;
        grainCurrent[1] += (grainTarget[1] - grainCurrent[1]) * ease;
        grainCurrent[2] += (grainTarget[2] - grainCurrent[2]) * ease;
      }
    }
    let colorThemeTarget = +!!hub.homeStackColorThemeActiveLiveRef.current;
    colorThemeBlendRef.current += (colorThemeTarget - colorThemeBlendRef.current) * (1 - Math.exp(dt * -3));
    {
      let themeMix = colorThemeBlendRef.current * 0.25;
      hub.activeBookThemeColorLiveRef.current = bookColorRef.current != null ? mixHexColors(15920349, bookColorRef.current, themeMix) : 15920349;
      let grainCurrentTint = grainTintRef.current;
      hub.shadowCatcherGrainTintLiveRef.current = grainCurrentTint ? [GRAIN_TINT_DEFAULT[0] + (grainCurrentTint[0] - GRAIN_TINT_DEFAULT[0]) * themeMix, GRAIN_TINT_DEFAULT[1] + (grainCurrentTint[1] - GRAIN_TINT_DEFAULT[1]) * themeMix, GRAIN_TINT_DEFAULT[2] + (grainCurrentTint[2] - GRAIN_TINT_DEFAULT[2]) * themeMix] : [...GRAIN_TINT_DEFAULT];
    }
    if (keyTintTargetRef.current != null && keyTintRef.current != null) {
      keyTintRef.current = mixHexColors(keyTintRef.current, keyTintTargetRef.current, 1 - Math.exp(dt * -3));
    }
    let darkTarget = +!!hub.homeStackDarkThemeActiveLiveRef.current;
    darkBlendRef.current += (darkTarget - darkBlendRef.current) * (1 - Math.exp(dt * -1));
    if (Math.abs(darkTarget - darkBlendRef.current) < 0.001) {
      darkBlendRef.current = darkTarget;
    }
    let darkBlend = darkBlendRef.current;
    let darkTuning = darkBlend > 0.001 ? blendLightsTuning(baseTuning, hub.homeStackLightsDarkTuningLiveRef.current, darkBlend) : baseTuning;
    let lookInsideTuning = {
      ...hub.HOME_STACK_LIGHTS_LOOK_INSIDE_TUNING,
      ...hub.homeStackLightsLookInsideTuningLiveRef.current
    };
    let darkLookInsideTuning = darkBlend > 0.001 ? blendLightsTuning(lookInsideTuning, hub.homeStackLightsDarkLookInsideTuningLiveRef.current, darkBlend) : lookInsideTuning;
    let lookInsideCoverProgress = Math.min(1, Math.max(0, lookInsideCoverProgressRef?.current ?? 0));
    if (zineOpen) {
      lookInsideBlendRef.current += (1 - lookInsideBlendRef.current) * (1 - Math.exp(dt * -1.8));
    } else if (lookInsideCoverProgress > 0.001) {
      lookInsideBlendRef.current = lookInsideCoverProgress;
    } else {
      lookInsideBlendRef.current += (0 - lookInsideBlendRef.current) * (1 - Math.exp(dt * -1.8));
      if (lookInsideBlendRef.current < 0.001) {
        lookInsideBlendRef.current = 0;
      }
    }
    if (lookInsideBlendRef.current > 0.001) {
      blendedLookInsideTuningRef.current = activeTuning = blendLightsTuning(darkTuning, darkLookInsideTuning, lookInsideBlendRef.current * lookInsideBlendRef.current * (3 - lookInsideBlendRef.current * 2));
    } else {
      activeTuning = darkTuning;
      blendedLookInsideTuningRef.current = null;
    }
    hub.homeStackLookInsideActiveLiveRef.current = lookInsideOpen >= 1;
    let clouds = hub.cloudsTuningLiveRef.current;
    let cloudTime = (pinned ? pinned.cloudsT : state.clock.elapsedTime) * clouds.speed;
    let cloudsEnabled = +!!clouds.enabled;
    let keyIntensityDrift = 1 + cloudsEnabled * cloudNoise(cloudTime, 0) * clouds.intensityAmount;
    let sunIntensityDrift = 1 + cloudsEnabled * cloudNoise(cloudTime, 3.7) * clouds.intensityAmount;
    let keyOffsetX = cloudsEnabled * cloudNoise(cloudTime, 1.1) * clouds.positionAmount;
    let keyOffsetY = cloudsEnabled * cloudNoise(cloudTime, 2.3) * clouds.positionAmount;
    let sunOffsetX = cloudsEnabled * cloudNoise(cloudTime, 5.2) * clouds.positionAmount;
    let sunOffsetY = cloudsEnabled * cloudNoise(cloudTime, 6.4) * clouds.positionAmount;
    let ambientLight = ambientLightRef.current;
    if (ambientLight) {
      let ambientColor = ambientTintRef.current != null ? mixHexColors(activeTuning.ambientColor, ambientTintRef.current, colorThemeBlendRef.current * 0.25) : activeTuning.ambientColor;
      ambientLight.color.setHex(ambientColor >>> 0);
      ambientLight.intensity = +activeTuning.ambientIntensity;
    }
    let productionEnter = hub.productionViewerActiveLiveRef.current ? Math.max(0, Math.min(1, hub.productionSectionEnterProgressLiveRef.current)) : 0;
    productionParallaxRef.current += (productionEnter - productionParallaxRef.current) * (1 - Math.exp(dt * -3));
    let productionParallax = productionParallaxRef.current * 14;
    let parallaxX = pointerRef.current.x * productionParallax;
    let parallaxY = pointerRef.current.y * productionParallax;
    let lightThemeAmount = 1 - darkBlendRef.current;
    let lightParallaxRange = lightThemeAmount * KEY_LIGHT_POINTER_PARALLAX;
    let lightParallaxX = pointerRef.current.x * lightParallaxRange;
    let lightParallaxY = pointerRef.current.y * lightParallaxRange;
    let lightZPush = lightThemeAmount * 4;
    let lightIntensityBoost = 1 + lightThemeAmount * 0.1;
    let keyLight = keyLightRef.current;
    hub.homeStackKeyLightLiveRef.current = keyLight;
    if (keyLight) {
      let keyTint = keyTintRef.current;
      let keyColor = keyTint != null ? mixHexColors(activeTuning.keyColor, keyTint, colorThemeBlendRef.current * 0.2) : activeTuning.keyColor;
      keyLight.color.setHex(keyColor >>> 0);
      keyLight.intensity = Math.max(0, activeTuning.keyIntensity * keyIntensityDrift * 1 * lightIntensityBoost);
      let keyBase = rotateXZ(activeTuning.keyPositionX + keyOffsetX, activeTuning.keyPositionZ, 0);
      keyLight.position.set(keyBase.x + parallaxX + lightParallaxX, activeTuning.keyPositionY + keyOffsetY + parallaxY + lightParallaxY, keyBase.z + lightZPush);
      keyLight.position.toArray(hub.homeStackLightPosesLiveRef.current.keyAim);
      keyDirectionScratch.copy(keyLight.position).normalize();
      keyShadowOffsetScratch.copy(shadowCatcherPlanePoint).addScaledVector(keyDirectionScratch, -shadowCatcherPlanePoint.dot(keyDirectionScratch));
      keyLight.position.add(keyShadowOffsetScratch);
      keyLight.target.position.copy(keyShadowOffsetScratch);
      keyLight.target.updateMatrixWorld();
    }
    applyShadowTuning(keyLight, activeTuning);
    let sunLight = sunLightRef.current;
    hub.homeStackSunLightLiveRef.current = sunLight;
    if (sunLight) {
      sunLight.color.setHex(activeTuning.sunColor >>> 0);
      sunLight.intensity = Math.max(0, activeTuning.sunIntensity * sunIntensityDrift * 1 * lightIntensityBoost);
      let sunBase = rotateXZ(activeTuning.sunPositionX + sunOffsetX, activeTuning.sunPositionZ, 0);
      sunLight.position.set(sunBase.x + parallaxX + lightParallaxX, activeTuning.sunPositionY + sunOffsetY + parallaxY + lightParallaxY, sunBase.z + lightZPush);
    }
    if (sunLight?.castShadow) {
      applyShadowTuning(sunLight, activeTuning);
    }
    {
      let lightDebug = hub.lightDebugLiveRef.current;
      if (lightDebug.enabled && ambientLight && keyLight && sunLight && lightDebug.samples.length < hub.POSE_DEBUG_MAX_SAMPLES) {
        lightDebug.samples.push({
          t: state.clock.elapsedTime,
          sunCol: sunLight.color.getHex(),
          keyCol: keyLight.color.getHex(),
          ambCol: ambientLight.color.getHex(),
          sunInt: sunLight.intensity,
          keyInt: keyLight.intensity,
          ambInt: ambientLight.intensity,
          sunPos: [sunLight.position.x, sunLight.position.y, sunLight.position.z],
          keyPos: [keyLight.position.x, keyLight.position.y, keyLight.position.z],
          lookInsideBlend: lookInsideBlendRef.current,
          darkBlend: darkBlendRef.current,
          colorThemeBlend: colorThemeBlendRef.current
        });
      }
    }
    let spotLight = spotLightRef.current;
    let spotTarget = spotTargetRef.current;
    if (spotLight && spotTarget) {
      let spotRangeX = Math.PI * 0.7;
      let spotRangeY = Math.PI * 0.6;
      let isMobile = hub.homeStackIsMobileLiveRef.current;
      let spotAngleX = (isMobile ? 0 : pointerRef.current.x) * spotRangeX;
      let spotAngleY = (isMobile ? 0 : pointerRef.current.y) * spotRangeY;
      let spotOffsetX = Math.sin(spotAngleX) * 36;
      let spotOffsetY = Math.sin(spotAngleY) * 36;
      let spotFollow = pinned ? 1 : 0.06;
      let spotGoalX = activeTuning.spotPositionX + spotOffsetX;
      let spotGoalY = activeTuning.spotPositionY + spotOffsetY;
      spotPositionRef.current.x += (spotGoalX - spotPositionRef.current.x) * spotFollow;
      spotPositionRef.current.y += (spotGoalY - spotPositionRef.current.y) * spotFollow;
      spotPositionRef.current.z += (10 - spotPositionRef.current.z) * spotFollow;
      spotTargetPositionRef.current.x += (spotOffsetX * 0.3 - spotTargetPositionRef.current.x) * spotFollow;
      spotTargetPositionRef.current.y += (spotOffsetY * 0.3 - spotTargetPositionRef.current.y) * spotFollow;
      let spotShadowTuning = hub.mouseSpotShadowTuningLiveRef.current;
      spotLight.color.setHex(activeTuning.spotColor >>> 0);
      spotLight.intensity = activeTuning.spotIntensity * (isMobile ? 0.9 : 1);
      spotLight.angle = +activeTuning.spotAngle;
      spotLight.penumbra = spotShadowTuning.penumbra;
      spotLight.position.set(spotPositionRef.current.x, spotPositionRef.current.y, spotPositionRef.current.z);
      spotTarget.position.set(spotTargetPositionRef.current.x, spotTargetPositionRef.current.y, -50);
      spotTarget.updateMatrixWorld();
      spotLight.castShadow = hub.homeStackDarkThemeActiveLiveRef.current;
      let spotShadow = spotLight.shadow;
      spotShadow.bias = spotShadowTuning.bias;
      spotShadow.normalBias = spotShadowTuning.normalBias;
      spotShadow.radius = spotShadowTuning.radius;
      (0, hub.applyViewportShadowMapSize)(spotShadow, spotShadowTuning.mapSize);
      let spotShadowCamera = spotShadow.camera;
      spotShadowCamera.near = Math.max(0.5, spotShadowTuning.cameraNear);
      spotShadowCamera.far = Math.max(spotShadowCamera.near + 0.01, spotShadowTuning.cameraFar);
      spotShadowCamera.updateProjectionMatrix();
      let spotPoses = hub.homeStackLightPosesLiveRef.current;
      spotLight.position.toArray(spotPoses.spotPos);
      spotPoses.spotGoal[0] = spotGoalX;
      spotPoses.spotGoal[1] = spotGoalY;
      spotPoses.spotGoal[2] = 10;
      spotTarget.position.toArray(spotPoses.spotTarget);
      spotPoses.spotColor = spotLight.color.getHex();
      spotPoses.spotIntensity = spotLight.intensity;
      spotPoses.spotAngle = spotLight.angle;
    }
    if (ambientLight && keyLight && sunLight) {
      let lightPoses = hub.homeStackLightPosesLiveRef.current;
      keyLight.position.toArray(lightPoses.keyPos);
      keyLight.target.position.toArray(lightPoses.keyTarget);
      lightPoses.keyColor = keyLight.color.getHex();
      lightPoses.keyIntensity = keyLight.intensity;
      sunLight.position.toArray(lightPoses.sunPos);
      lightPoses.sunColor = sunLight.color.getHex();
      lightPoses.sunIntensity = sunLight.intensity;
      lightPoses.ambientColor = ambientLight.color.getHex();
      lightPoses.ambientIntensity = ambientLight.intensity;
      lightPoses.darkBlend = darkBlendRef.current;
      lightPoses.lookInsideBlend = lookInsideBlendRef.current;
      lightPoses.valid = true;
    }
  });
  return jsxs(Fragment, {
    children: [jsx("ambientLight", {
      ref: ambientLightRef,
      color: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.ambientColor,
      intensity: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.ambientIntensity
    }), jsx("directionalLight", {
      ref: keyLightRef,
      castShadow: true,
      color: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyColor,
      intensity: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyIntensity,
      position: [hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyPositionX, hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyPositionY, hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.keyPositionZ]
    }), jsx("directionalLight", {
      ref: sunLightRef,
      castShadow: false,
      color: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunColor,
      intensity: hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunIntensity,
      position: [hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunPositionX, hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunPositionY, hub.HOME_STACK_LIGHTS_TUNING_DEFAULT.sunPositionZ]
    }), jsx("spotLight", {
      ref: spotLightRef,
      castShadow: false,
      color: 16777215,
      intensity: 30,
      angle: 0.6,
      penumbra: hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.penumbra,
      decay: 0,
      position: [0, 4, -20],
      "shadow-mapSize": [hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.mapSize, hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.mapSize],
      "shadow-bias": hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.bias,
      "shadow-camera-near": hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.cameraNear,
      "shadow-camera-far": hub.MOUSE_SPOT_SHADOW_TUNING_DEFAULT.cameraFar
    }), jsx("object3D", {
      ref: spotTargetRef
    })]
  });
};
export function m41585$(name) {
  switch (name) {
    case "O":
      return REFERENCE_BOOK_THICKNESS;
    case "b":
      return BookMesh;
    case "$":
      return setTextureFocusIndex;
  }
  return undefined;
}
export const m41585 = __ns(m41585$);
export function m76246$(name) {
  switch (name) {
    case "loadBookModel":
      return loadBookModel;
    case "f":
      return HomeStackLights;
  }
  return undefined;
}
export const m76246 = __ns(m76246$);
