// @ts-nocheck -- mechanical port of stripe.press modules 84856, 18394 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m50461 from "../lib/process";
var t = m50461;
// Their origin and share-card text replaced (their content): our origin from the page, no alt text of theirs.
let i = typeof location === "undefined" ? "" : location.origin;
let n = function (e) {
  if (!e) {
    return null;
  }
  try {
    let t = new URL(e.trim());
    if (t.protocol !== "https:" && t.protocol !== "http:") {
      return null;
    }
    return t.origin;
  } catch {
    return null;
  }
}(t.default.env.NEXT_PUBLIC_SITE_ORIGIN) ?? i;
const _x = i;
const _x2 = n;
let a = `${i}/images/social_card.jpg`;
let o = `${i}/images/social`;
const _x3 = i;
const _x4 = "";
const _x5 = o;
const _x6 = 630;
const _x7 = a;
const _x8 = 1200;
const _x9 = function (e, t = 200) {
  let i = (e ?? "").replace(/\s+/g, " ").trim();
  if (i.length <= t) {
    return i;
  }
  let n = i.slice(0, t - 1);
  let a = n.lastIndexOf(" ");
  return `${(a > t * 0.6 ? n.slice(0, a) : n).replace(/[,;:.\s]+$/, "")}…`;
};

export function m84856$(name) {
  switch (name) {
    case "l":
      return _x3;
    case "D":
      return _x4;
    case "B":
      return _x5;
    case "I":
      return _x6;
    case "J":
      return _x7;
    case "K":
      return _x8;
    case "z":
      return _x9;
  }
  return undefined;
}

export const m84856 = __ns(m84856$);

export function m18394$(name) {
  switch (name) {
    case "x":
      return _x;
    case "R":
      return _x2;
  }
  return undefined;
}

export const m18394 = __ns(m18394$);
