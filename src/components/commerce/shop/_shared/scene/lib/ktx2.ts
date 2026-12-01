// Their shared KTX2 loader (bundle module 99891's own part; the loader itself is three's KTX2Loader): one loader for the
// page, transcoder at /basis/ (as theirs; no .ktx2 asset is ours, so loads take the plain TextureLoader path), and a
// queue run once support is detected. Letters are theirs: `R` the class, `w` the shared loader, `x` on-ready.
// Plan and status: docs/stripe-port/PLAN.md.
import { TextureLoader } from "three";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import type { WebGLRenderer } from "three";

let shared: KTX2Loader | null = null;
let ready = false;
const waiting: Array<() => void> = [];

export function w(renderer?: WebGLRenderer) {
  if (!shared) {
    const loader = new KTX2Loader();
    loader.setTranscoderPath("/basis/");
    loader.setWorkerLimit(4);
    const loadKtx2 = loader.load.bind(loader);
    const plain = new TextureLoader();
    loader.load = ((url: string, onLoad, onProgress, onError) => {
      if (/\.ktx2(\?|$)/i.test(url)) return loadKtx2(url, onLoad, onProgress, onError);
      plain.load(url, onLoad as never, onProgress, onError);
    }) as KTX2Loader["load"];
    shared = loader;
  }
  if (renderer) {
    shared.detectSupport(renderer);
    if (!ready) { ready = true; for (const run of waiting.splice(0)) run(); }
  }
  return shared;
}

export const R = class extends KTX2Loader {
  constructor() { super(); return w(); }
};

export function x(run: () => void) {
  if (ready) run(); else waiting.push(run);
}
