// @ts-nocheck -- mechanical port of stripe.press modules 92209, 90433 (),
// unminified with webcrack and converted by scripts/stripe-press-port/convert-group.js; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.
import { __ns } from "./ns";
// lazy-exports: done
import * as m91788 from "react";
import * as m67168 from "../catalogue";
import * as m39123 from "../stand-ins/merch";
import * as m82297 from "../stand-ins/home-assets";
var t = m91788;
var o = m67168;
var a = m39123;
var r = m82297;
let n = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
function i(e) {
  let t = "";
  for (let [o, a] of n) {
    while (e >= o) {
      t += a;
      e -= o;
    }
  }
  return t;
}
function l(e) {
  if (!/^[mdclxvi]+$/.test(e)) {
    return null;
  }
  let t = {
    m: 1000,
    d: 500,
    c: 100,
    l: 50,
    x: 10,
    v: 5,
    i: 1
  };
  let o = 0;
  for (let a = 0; a < e.length; a++) {
    let r = t[e[a]];
    o += r < (a + 1 < e.length ? t[e[a + 1]] : 0) ? -r : r;
  }
  if (o > 0 && i(o) === e) {
    return o;
  } else {
    return null;
  }
}
function u(e) {
  return /^[1-9]\d*$/.test(e) || l(e) !== null;
}
function c(e, t) {
  let o = t - 1;
  if (o < 1) {
    return null;
  }
  if (o <= e.romanCount) {
    return i(o);
  }
  let a = o - e.romanCount;
  if (a <= e.lastFolio) {
    return String(a);
  } else {
    return null;
  }
}
function s(e, t) {
  return {
    left: c(e, t * 2 - 1),
    right: c(e, t * 2)
  };
}
function d({
  bookIndex: e,
  artifactIndex: t,
  bookDetailVisible: r,
  artifactDetailVisible: n,
  zineOpen: i,
  page: l
}) {
  if (n) {
    let e = (0, a.V)(t);
    if (e) {
      return `/artifacts/${e}`;
    }
  }
  if (r) {
    let t = (0, o.G)(e);
    if (t) {
      let e = l ? `/page/${l}` : "";
      if (i) {
        return `/book/${t}/zine${e}`;
      } else {
        return `/book/${t}${e}`;
      }
    }
  }
  return "/";
}
function h(e, t) {
  if (e !== "page" || t === undefined) {
    return;
  }
  let o = t.toLowerCase();
  if (u(o)) {
    return o;
  } else {
    return undefined;
  }
}
function f() {
  let e = window.location.pathname.split("/").filter(Boolean);
  if (e[0] === "book" && e[2] === "zine" && (e.length === 3 || e.length === 5)) {
    let t = e[1];
    let a = (0, o.s)(t);
    if (a === null) {
      return null;
    } else {
      return {
        kind: "book",
        index: a,
        slug: t,
        zine: true,
        page: h(e[3], e[4])
      };
    }
  }
  if (e.length === 4 && e[0] === "book" && e[2] === "page") {
    let t = e[1];
    let a = (0, o.s)(t);
    if (a === null) {
      return null;
    } else {
      return {
        kind: "book",
        index: a,
        slug: t,
        page: h(e[2], e[3])
      };
    }
  }
  if (e.length !== 2) {
    return null;
  }
  let [t, n] = e;
  if (t === "book") {
    let e = (0, o.s)(n);
    if (e === null) {
      return null;
    } else {
      return {
        kind: "book",
        index: e,
        slug: n,
        zine: window.location.hash === "#zine"
      };
    }
  }
  if (t === "artifacts") {
    if (!r.E) {
      return null;
    }
    let e = (0, a.n)(n);
    if (e === null) {
      return null;
    } else {
      return {
        kind: "artifact",
        index: e,
        slug: n
      };
    }
  }
  return null;
}
const _x = u;
const _x2 = function (e, t) {
  let o = null;
  if (/^[1-9]\d*$/.test(t)) {
    o = e.romanCount + Math.min(parseInt(t, 10), e.lastFolio);
  } else {
    let a = l(t);
    if (a !== null && a <= e.romanCount) {
      o = a;
    }
  }
  if (o === null) {
    return null;
  } else {
    return Math.ceil((o + 1) / 2);
  }
};
const _x3 = function (e, t) {
  let {
    left: o,
    right: a
  } = s(e, t);
  if (o && a) {
    if (/^\d/.test(o) === /^\d/.test(a)) {
      return `${o}–${a}`;
    } else {
      return `${o}, ${a}`;
    }
  } else {
    return o ?? a ?? "–";
  }
};
const _x4 = function (e, t) {
  let {
    left: o,
    right: a
  } = s(e, t);
  let r = o ?? a;
  return r || (t * 2 < 2 ? c(e, 2) : String(e.lastFolio));
};
const _x5 = f;
const _x6 = function ({
  router: e,
  bookIndex: o,
  artifactIndex: a,
  bookDetailVisible: r,
  artifactDetailVisible: n,
  cartOwnsPath: i,
  deepLinkSettling: l = false,
  zineOpen: u = false,
  page: c
}) {
  let s = (0, t.useRef)(null);
  (0, t.useEffect)(() => {
    let t = window.location.pathname;
    if ((t === "/book" || !!t.startsWith("/book/") || t === "/artifacts" || !!t.startsWith("/artifacts/")) && !f()) {
      s.current = "/";
      e.replace("/", "/", {
        shallow: true,
        scroll: false
      });
    }
  }, [e]);
  (0, t.useEffect)(() => {
    if (i || l) {
      return;
    }
    let t = d({
      bookIndex: o,
      artifactIndex: a,
      bookDetailVisible: r,
      artifactDetailVisible: n,
      zineOpen: u,
      page: c
    });
    if (s.current === t || t === "/" && s.current === null) {
      return;
    }
    if (window.location.pathname === t) {
      s.current = t;
      return;
    }
    let h = t !== "/" && (s.current === null || s.current === "/");
    s.current = t;
    if (h) {
      e.push("/", t, {
        shallow: true,
        scroll: false
      });
    } else {
      e.replace("/", t, {
        shallow: true,
        scroll: false
      });
    }
  }, [e, o, a, r, n, i, l, u, c]);
  let h = (0, t.useRef)(false);
  (0, t.useEffect)(() => {
    let e = document.documentElement;
    let t = i ? window.location.pathname : d({
      bookIndex: o,
      artifactIndex: a,
      bookDetailVisible: r,
      artifactDetailVisible: n,
      zineOpen: u,
      page: c
    });
    e.dataset.pressView = t;
    if (h.current) {
      return;
    }
    let p = window.location.pathname === t || s.current === t || f() === null;
    if (i || !l && p) {
      h.current = true;
      e.dataset.pressAgentReady = "true";
    }
  }, [o, a, r, n, i, l, u, c]);
};

export function m92209$(name) {
  switch (name) {
    case "v":
      return _x5;
    case "O":
      return _x6;
  }
  return undefined;
}

export const m92209 = __ns(m92209$);

export function m90433$(name) {
  switch (name) {
    case "o":
      return _x;
    case "u":
      return _x2;
    case "x":
      return _x3;
    case "b":
      return _x4;
  }
  return undefined;
}

export const m90433 = __ns(m90433$);
