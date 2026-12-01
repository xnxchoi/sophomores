// @ts-nocheck -- mechanical port of stripe.press module 43612 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m32369 from "../lib/three-core";
import * as m50016 from "../hub";
var t = m32369;
var r = m50016;
let n = Math.PI / 180;
let a = ["x", "y", "z", "rx", "ry", "rz"];
let i = new t.as();
let l = new t.FS();
const _x = function (e, t, i, o) {
  if (!e) {
    return;
  }
  let {
    state: s,
    activeIndex: u
  } = r.bookPoseStateLiveRef.current;
  let c = i === u;
  let d = r.bookPoseOffsetsLiveRef.current[s];
  let p = `${s}:${+!!c}`;
  if (p !== t.key) {
    t.easing = t.key !== "";
    t.key = p;
  }
  let h = 0;
  let f = 1 - Math.exp(o * -6);
  for (let e of a) {
    let r = d.all[e] + (c ? d.active[e] : 0);
    t.eased[e] = t.easing ? t.eased[e] + (r - t.eased[e]) * f : r;
    h = Math.max(h, Math.abs(r - t.eased[e]));
  }
  if (h < 0.001) {
    t.easing = false;
  }
  let m = t.eased;
  t.pos.set(m.x, m.y, m.z);
  t.quat.setFromEuler(l.set(m.rx * n, m.ry * n, m.rz * n, "XYZ"));
  e.position.add(t.pos);
  e.quaternion.premultiply(t.quat);
  t.applied = true;
  let g = r.bookWorldPosesLiveRef.current;
  let x = g[i] ??= {
    x: 0,
    y: 0,
    z: 0,
    visible: false
  };
  x.x = e.position.x;
  x.y = e.position.y;
  x.z = e.position.z;
  x.visible = e.visible;
};
const _x2 = function () {
  return {
    applied: false,
    pos: new t.cE(),
    quat: new t.as(),
    eased: {
      x: 0,
      y: 0,
      z: 0,
      rx: 0,
      ry: 0,
      rz: 0
    },
    key: "",
    easing: false
  };
};
const _x3 = function (e, t) {
  if (e && t.applied) {
    e.position.sub(t.pos);
    e.quaternion.premultiply(i.copy(t.quat).invert());
    t.applied = false;
  }
};

export function m43612$(name) {
  switch (name) {
    case "o":
      return _x;
    case "h":
      return _x2;
    case "M":
      return _x3;
  }
  return undefined;
}

export const m43612 = __ns(m43612$);
