import { el } from "../dom";

/** A small activity indicator with a text alternative. Reduced-motion users get a still ring (the reset stops the animation). */
export const spinner = (label = "Working"): HTMLSpanElement =>
	el("span", { className: "nw-spinner", role: "status" }, [
		el("span", { className: "nw-spinner__ring", "aria-hidden": "true" }),
		el("span", { className: "nw-visually-hidden" }, [label]),
	]);
