// @ts-nocheck -- stand-in: styled-components (bundle 60814). Every styled part of their scene is a dev tuning HUD or overlay
// (shown only behind their debug flags), except BookStack's canvas container, which is ours in Tailwind
// (../canvas-container.tsx). `U` answers every form their code uses — `U.div`, `U(Component)`, `.withConfig(...)`,
// `.attrs(...)`, then the CSS template — with a component that renders the bare element or component: no CSS is applied,
// and styled-components' transient `$` props are dropped, as styled-components drops them.
// Plan and status: docs/stripe-port/PLAN.md.
import { createElement, forwardRef } from "react";

const render = (target) => forwardRef(({ children, ...props }, ref) =>
  createElement(target, { ref, ...Object.fromEntries(Object.entries(props).filter(([key]) => !key.startsWith("$"))) }, children));

const factory = (target) => Object.assign((_css, ..._values) => render(target), {
  withConfig: () => factory(target),
  attrs: () => factory(target),
});

export const U = new Proxy(function styled(target) { return factory(target); }, {
  get: (fn, key) => (key in fn ? fn[key] : factory(key)),
});
