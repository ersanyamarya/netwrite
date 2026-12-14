import { el } from "../dom";

type ChipOptions = {
	text: string;
	/** Makes it a toggle: `aria-pressed` follows the state. Omit for a plain one-shot action chip. */
	pressed?: boolean;
	onClick?: (event: MouseEvent) => void;
	onToggle?: (pressed: boolean) => void;
};

/** A small rounded button for quick actions (rewrite chips) or, with `pressed`, a toggle. */
export const chip = ({ text, pressed, onClick, onToggle }: ChipOptions): HTMLButtonElement => {
	const node = el("button", { type: "button", className: "nw-chip" }, [text]);
	if (pressed !== undefined) {
		node.setAttribute("aria-pressed", String(pressed));
	}
	node.addEventListener("click", (event) => {
		if (node.hasAttribute("aria-pressed")) {
			const next = node.getAttribute("aria-pressed") !== "true";
			node.setAttribute("aria-pressed", String(next));
			onToggle?.(next);
		}
		onClick?.(event);
	});
	return node;
};
