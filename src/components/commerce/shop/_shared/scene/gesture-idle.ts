// @ts-nocheck -- mechanical port of stripe.press module 15124 (gesture idle / debounce tracker), unminified with webcrack; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.

function tl(e = 50) {
  let t = -Infinity;
  let r = -Infinity;
  let n = 0;
  let a = 0;
  let i = 0;
  let l = 0;
  let o = 0;
  let s = Infinity;
  let u = Infinity;
  let c = 0;
  let d = 0;
  let p = false;
  let h = () => {
    s = Infinity;
    u = Infinity;
    c = 0;
    d = 0;
    p = false;
  };
  let f = e => {
    if (n) {
      a += 1;
    }
    n = e;
    if (performance.now() < l) {
      i = requestAnimationFrame(f);
    } else {
      i = 0;
      n = 0;
    }
  };
  return {
    next(m) {
      let g = m.timeStamp || performance.now();
      let x = g - t;
      let v = Math.abs(m.deltaX);
      let y = v >= 0.5 && v > Math.abs(m.deltaY);
      let b = 16 / Math.min(50, Math.max(8, g - r)) * v;
      if (y) {
        r = g;
      }
      let w = x > 1000;
      if (w || o !== 0) {
        if (!w && y) {
          if ((m.deltaX > 0 ? 1 : -1) !== o) {
            w = true;
          } else if (p) {
            if (v >= s * 1.5 + 3 && b >= u * 1.5 + 3) {
              if ((c += 1) >= 3) {
                w = true;
              }
            } else {
              c = 0;
              s = Math.min(s, v);
              u = Math.min(u, b);
            }
          } else {
            d = Math.max(d, v);
            if (v < d * 0.6) {
              p = true;
              s = v;
              u = b;
            }
          }
        }
      } else {
        w = x > e && a >= 3;
      }
      if (w) {
        o = 0;
        h();
      }
      t = g;
      a = 0;
      l = performance.now() + 1000;
      if (!i) {
        n = 0;
        i = requestAnimationFrame(f);
      }
      return w;
    },
    spend(e) {
      o = e;
      h();
    },
    spent: () => o !== 0,
    idle: () => performance.now() - t > e && a >= 3,
    dispose() {
      if (i) {
        cancelAnimationFrame(i);
      }
      i = 0;
    }
  };
}

const __x0 = 50;
export { __x0 as O };
const __x1 = tl;
export { __x1 as M };
