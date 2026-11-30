// @ts-nocheck -- mechanical port of stripe.press module 44535 (gesture velocity tracker), unminified with webcrack; typed and renamed as it is rewritten.
// Plan and status: docs/stripe-port/PLAN.md.



const __x0 = function (e = 100) {
  let t = [];
  let r = r => {
    while (t.length > 1 && r - t[0].t > e) {
      t.shift();
    }
  };
  return {
    reset(e, r) {
      t = [{
        x: e,
        t: r
      }];
    },
    add(e, n) {
      t.push({
        x: e,
        t: n
      });
      r(n);
    },
    release(n) {
      r(n);
      let o = t[0];
      let i = t[t.length - 1];
      if (!o || !i || n - i.t > e * 0.8) {
        return 0;
      }
      let a = i.t - o.t;
      if (a > 8) {
        return (i.x - o.x) / a * 1000;
      } else {
        return 0;
      }
    }
  };
};
export { __x0 as f };
