import { el } from "../dom";
import { icon } from "../icons";

/** What the strip says: where the text stays, or where it goes. */
export const linerText = (destination?: string): string => (destination?.trim() ? `Sent to ${destination.trim()} when you generate` : "Stays on this page");

export type LinerStrip = {
	el: HTMLDivElement;
	/** Changes the destination (a host such as `api.openai.com`), or clears it for "Stays on this page". */
	setDestination: (destination?: string) => void;
};

/**
 * The signature privacy strip: a fine-line "liner" edge (the pattern printed inside business envelopes)
 * over a plain line that says where the text goes. The pattern is a separate, decorative element above
 * the text; it never sits behind it. Forced-colors removes it.
 */
export const linerStrip = ({ destination }: { destination?: string } = {}): LinerStrip => {
	const text = el("span", { className: "nw-liner__label" });
	const root = el("div", { className: "nw-liner", role: "note" }, [
		el("div", { className: "nw-liner__edge", "aria-hidden": "true" }),
		el("p", { className: "nw-liner__text" }, [icon("lock", { size: 14 }), text]),
	]);
	const setDestination = (next?: string) => {
		text.textContent = linerText(next);
		root.dataset.destination = next?.trim() ? "remote" : "local";
	};
	setDestination(destination);
	return { el: root, setDestination };
};

/** The one empty state: a liner-edged panel with a short message (for example "No comments to reference"). */
export const linerEmptyState = (message: string): HTMLDivElement =>
	el("div", { className: "nw-liner-empty" }, [
		el("div", { className: "nw-liner__edge", "aria-hidden": "true" }),
		el("p", { className: "nw-liner-empty__text" }, [message]),
	]);
