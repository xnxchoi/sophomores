"use client";

import { Component, createElement, Suspense, type ComponentType, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import type { SceneCatalogue, SceneHub, SceneMotion, SceneRouter, SceneScroll, SceneSeats, Vendored } from "./stripe-scene";

/**
 * The ported scene (docs/stripe-port/PLAN.md, stage 2), in the same shape stripe-scene.tsx gives the vendored one, so the
 * shop reads either through `Vendored` unchanged. It runs on our React, three and r3f, from `_shared/scene/`. Chosen with
 * `?scene=port` until it matches the vendored scene; then the vendored one is deleted.
 *
 * Loaded after stripe-scene.tsx sets our catalogue (globalThis.__SPBOOKS, __SPFEATURED): the catalogue module reads it once
 * when it first loads, as the vendored one did. Every module the shop reads by id comes from the same files the scene
 * itself imports, so there is one copy of each module's state.
 */
export async function loadPortedScene(): Promise<Vendored> {
  const [hub, scroll, catalogue, flatRow, velocity, three, parts, seats, motion, stack, materials, webgl, spineSlots, rects,
    shaders, tilt, row] = await Promise.all([
    import("./_shared/scene/hub"), import("./_shared/scene/scroll"), import("./_shared/scene/catalogue"),
    import("./_shared/scene/flat-row"), import("./_shared/scene/velocity-tracker"), import("./_shared/scene/lib/three-core"),
    import("./_shared/scene/modules/m91519"), import("./_shared/scene/modules/m2449"), import("./_shared/scene/modules/m72646"),
    import("./_shared/scene/modules/m76489"), import("./_shared/scene/modules/m41585"), import("./_shared/scene/modules/m16909"),
    import("./_shared/scene/modules/m11899"), import("./_shared/scene/modules/m50883"), import("./_shared/scene/modules/m69444"),
    import("./_shared/scene/modules/m94086"), import("./_shared/scene/modules/m60444"),
  ]);
  // The ids the shop reads (stripe-scene.tsx and shop-home.tsx's `module(id)` calls), each the module's own export object.
  const modules: Record<number, unknown> = {
    50016: hub, 73900: scroll, 67168: catalogue, 44870: flatRow, 44535: velocity, 32369: three,
    11743: parts.m11743, 2449: seats.m2449, 72646: motion.m72646, 76489: stack.m76489, 76246: materials.m76246,
    16909: webgl.m16909, 11899: spineSlots.m11899, 50883: rects.m50883, 47525: shaders.m47525, 94086: tilt.m94086, 60444: row.m60444,
  };
  const BookStack = (stack.m76489 as { I: ComponentType<Record<string, unknown>> }).I;
  const { loadBookModel } = materials.m76246 as { loadBookModel: () => Promise<unknown> };
  return {
    mount: (element, onFailure) => {
      const root = createRoot(element, { onCaughtError: onFailure, onUncaughtError: onFailure });
      return {
        render: (props) => root.render(<SceneBoundary><Suspense fallback={null}>{createElement(BookStack, props)}</Suspense></SceneBoundary>),
        unmount: () => root.unmount(),
      };
    },
    hub: hub as unknown as SceneHub, scroll: scroll as unknown as SceneScroll, catalogue: catalogue as unknown as SceneCatalogue,
    router: parts.m11743 as unknown as SceneRouter, seats: seats.m2449 as unknown as SceneSeats, motion: motion.m72646 as unknown as SceneMotion,
    noWebgl: () => Boolean((webgl.m16909 as { t: () => boolean }).t()),
    prepareModel: loadBookModel,
    module: (id) => {
      if (!(id in modules)) throw new Error("ported scene: module " + id + " is not one the shop reads");
      return modules[id];
    },
  };
}

/** A render error in the scene stops the scene, not the page (the vendored root's SceneBoundary). */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}
