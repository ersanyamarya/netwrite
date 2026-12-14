import { el } from "../dom";
import type { IconName, } from "../icons";
import { icon } from "../icons";

export type StatusTone = "info" | "success" | "error";

export type StatusText = {
	el: HTMLParagraphElement;
	/** Shows a message with an icon and tone, announced politely. An empty message clears it. */
	set: (message: string, tone?: StatusTone) => void;
};

const TONE_ICON: Record<StatusTone, IconName> = { info: "info", success: "check", error: "warning" };

/** An inline status line (saved, failed, working). The tone is carried by the icon as well as the colour. */
export const statusText = (): StatusText => {
	const node = el("p", { className: "nw-status", role: "status" });
	node.setAttribute("aria-live", "polite");
	return {
		el: node,
		set: (message, tone = "info") => {
			node.dataset.tone = tone;
			node.replaceChildren(...(message ? [icon(TONE_ICON[tone], { size: 16 }), el("span", {}, [message])] : []));
		},
	};
};
