// @ts-nocheck -- stand-in: styled-components (bundle 60814). Every styled part of their scene is a dev tuning HUD or overlay (shown only
// behind their debug flags), except BookStack's canvas container, which is written in Tailwind in the canvas stage.
// `U.<tag>.withConfig(...)` returns a component that renders the bare element; no CSS is applied.
// Plan and status: docs/stripe-port/PLAN.md.
import { createElement, forwardRef } from "react";
const element = (tag) => () => () => forwardRef(({ children, className, style, ...rest }, ref) =>
  createElement(tag, { ref, className, style, ...Object.fromEntries(Object.entries(rest).filter(([key]) => !key.startsWith("$"))) }, children));
const make = (tag) => Object.assign(element(tag)(), { withConfig: () => element(tag)(), attrs: () => element(tag)() });
export const U = new Proxy({}, { get: (_target, tag) => Object.assign((strings) => make(tag), { withConfig: () => () => make(tag)() }) });
