/**
 * Their compositor carry (module 79719 `P`, 0wim:741-857). Script writes an element's transform after each scroll event,
 * a frame behind the page. A `translate` animation on the root scroll timeline holds the element's path around the
 * current scroll: `path(t) − path(now)`, sampled every 8 px for ±480 px (or a straight slope for ±240 px when there
 * is no path), with points that a straight line between their neighbours already meets within 0.15 px dropped. The
 * browser then moves the element with the scroll itself, and the next write re-centres the path. Without
 * ScrollTimeline it does nothing.
 *
 * A .ts module in the shop's private `_shared/`: the art cards (shop-home.tsx) use it, and the foil band sheets will
 * follow the scroll the same way; neither owns the other.
 */
type Keyframe = { offset?: number; translate: string };
type Timeline = AnimationTimeline;

let timeline: Timeline | null | undefined;
function rootTimeline(): Timeline | null {
  if (timeline !== undefined) return timeline;
  const Scroll = (globalThis as { ScrollTimeline?: new (options: { source: Element; axis: "block" }) => Timeline }).ScrollTimeline;
  timeline = Scroll && typeof document !== "undefined" ? new Scroll({ source: document.scrollingElement ?? document.documentElement, axis: "block" }) : null;
  return timeline;
}

const maxScroll = () => Math.max(0, (document.scrollingElement ?? document.documentElement).scrollHeight - window.innerHeight);
const live = new Set<ScrollCarry>();
let watching = false;
/** The page's scroll length changed: every carry's keyframes are re-spaced to it (their `rescale` on the resize hook). */
function watch() {
  if (watching) return;
  watching = true;
  let last = maxScroll();
  const check = () => { const next = maxScroll(); if (next !== last) { last = next; live.forEach((carry) => carry.rescale(next)); } };
  window.addEventListener("resize", check);
  new ResizeObserver(check).observe(document.documentElement);
}

function frames(at: number[], values: number[], max: number): Keyframe[] {
  const list: Keyframe[] = [{ offset: 0, translate: "0 " + values[0].toFixed(2) + "px" }];
  let floor = 0;
  for (let i = 0; i < at.length; i += 1) {
    const offset = Math.max(floor, Math.min(1, at[i] / max));
    floor = offset;
    list.push({ offset, translate: "0 " + values[i].toFixed(2) + "px" });
  }
  list.push({ offset: 1, translate: "0 " + values[values.length - 1].toFixed(2) + "px" });
  return list;
}

/** Indices to keep: a point stays only where the straight line between its kept neighbours misses it by over 0.15 px. */
function simplify(at: number[], values: number[]) {
  const kept = [0];
  for (let i = 1; i < at.length - 1; i += 1) {
    const from = kept[kept.length - 1], to = i + 1, share = (at[i] - at[from]) / (at[to] - at[from]);
    if (Math.abs(values[from] + (values[to] - values[from]) * share - values[i]) > 0.15) kept.push(i);
  }
  kept.push(at.length - 1);
  return kept;
}

const STILL: Keyframe[] = [{ translate: "0 0px" }, { translate: "0 0px" }];
const keyOf = (max: number, keyframes: Keyframe[]) =>
  max.toFixed(1) + "|" + keyframes.map((frame) => (frame.offset ?? 0).toFixed(6) + ":" + frame.translate).join(",");

export class ScrollCarry {
  private element: HTMLElement | null = null;
  private animation: Animation | null = null;
  private lastScroll = NaN;
  private lastValue = NaN;
  private slope = 0;
  private key = "";
  private pathAt: number[] | null = null;
  private pathValues: number[] = [];
  private pathMax = 0;

  /**
   * `value`: the position just written at `scrollY`; `still`: hold (a transition is running, nothing to carry);
   * `path`: the position at any scroll offset, when the caller can say (else the last two writes give a slope).
   */
  update(element: HTMLElement, value: number, scrollY: number, still = false, path: ((y: number) => number) | null = null) {
    const source = rootTimeline();
    if (!source) return;
    if (element !== this.element) { this.cancel(); this.element = element; }
    watch();
    live.add(this);
    const max = maxScroll(), now = Math.min(max, Math.max(0, scrollY)), moved = now - this.lastScroll;
    if (still || !Number.isFinite(moved)) this.slope = 0;
    else if (Math.abs(moved) >= 0.5) this.slope = Math.max(-4, Math.min(4, (value - this.lastValue) / moved));
    this.lastScroll = now;
    this.lastValue = value;
    let keyframes: Keyframe[], key: string;
    if (still || max <= 0 || (!path && this.slope === 0)) {
      key = "0"; keyframes = STILL; this.pathAt = null;
    } else {
      const reach = path ? 480 : 240, from = Math.max(0, now - reach), to = Math.min(max, now + reach), at: number[] = [], values: number[] = [];
      if (path) {
        const here = path(now), add = (y: number) => { at.push(y); values.push(path(y) - here); };
        add(from);
        for (let y = 8 * Math.ceil(from / 8); y < to; y += 8) {
          if (y <= at[at.length - 1]) continue;
          if (at[at.length - 1] < now && y > now) add(now);
          add(y);
        }
        if (at[at.length - 1] < now) add(now);
        if (to > at[at.length - 1]) add(to);
      } else {
        at.push(from, to); values.push(this.slope * (from - now), this.slope * (to - now));
      }
      const kept = at.length > 2 ? simplify(at, values) : at.map((_, i) => i);
      this.pathAt = kept.map((i) => at[i]);
      this.pathValues = kept.map((i) => values[i]);
      this.pathMax = max;
      keyframes = frames(this.pathAt, this.pathValues, max);
      key = keyOf(max, keyframes);
    }
    if (key === this.key) return;
    this.key = key;
    if (this.animation) (this.animation.effect as KeyframeEffect).setKeyframes(keyframes);
    else this.animation = element.animate(keyframes, { timeline: source, fill: "both", easing: "linear" });
  }

  rescale(max: number) {
    if (!this.animation || !this.pathAt || max === this.pathMax) return;
    this.pathMax = max;
    const effect = this.animation.effect as KeyframeEffect;
    if (max <= 0) { this.pathAt = null; this.key = "0"; effect.setKeyframes(STILL); return; }
    const keyframes = frames(this.pathAt, this.pathValues, max);
    this.key = keyOf(max, keyframes);
    effect.setKeyframes(keyframes);
  }

  reset() { this.lastScroll = NaN; this.lastValue = NaN; this.slope = 0; }

  cancel() {
    this.animation?.cancel();
    this.animation = null; this.element = null; this.key = ""; this.pathAt = null;
    live.delete(this);
    this.reset();
  }
}
