import { cx, el } from "../dom";

/** A static rounded label (not interactive). For choosing one of several, use the pill group in forms. */
export const pill = (text: string): HTMLSpanElement => el("span", { className: "nw-pill nw-pill--static" }, [text]);

type BadgeTone = "neutral" | "info" | "success" | "danger";

/** A small status badge, e.g. "In use". The tone is never the only signal: keep the text meaningful. */
export const badge = (text: string, tone: BadgeTone = "neutral"): HTMLSpanElement => el("span", { className: cx("nw-badge", `nw-badge--${tone}`) }, [text]);
