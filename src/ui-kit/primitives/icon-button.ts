import { cx, el } from "../dom";
import type { IconName } from "../icons";
import { icon } from "../icons";

type IconButtonOptions = {
	icon: IconName;
	/** Required: an icon alone says nothing to a screen reader. Also shown as the native tooltip. */
	label: string;
	variant?: "quiet" | "secondary" | "primary";
	size?: number;
	/** Shows text next to the icon (for example the first time a button appears). The accessible name stays `label`. */
	showLabel?: boolean;
	/** The visible text when `showLabel` is on; shorter than `label` is fine as long as `label` starts with it. */
	text?: string;
	onClick?: (event: MouseEvent) => void;
};

/** A compact icon button. Throws when `label` is empty, so an unnamed icon button can't ship. */
export const iconButton = ({ icon: iconName, label, variant = "quiet", size = 18, showLabel = false, text, onClick }: IconButtonOptions): HTMLButtonElement => {
	if (!label.trim()) {
		throw new Error("iconButton needs a label.");
	}
	const node = el("button", { type: "button", className: cx("nw-icon-btn", `nw-icon-btn--${variant}`, showLabel && "nw-icon-btn--labeled"), title: label }, [
		icon(iconName, { size }),
		...(showLabel ? [el("span", { className: "nw-icon-btn__text" }, [text ?? label])] : []),
	]);
	node.setAttribute("aria-label", label);
	if (text) {
		node.dataset.nwText = text;
	}
	if (onClick) {
		node.addEventListener("click", onClick);
	}
	return node;
};

/** Shows or hides the visible text of an icon button. The accessible name (`aria-label`) is never removed. */
export const setIconButtonLabelVisible = (node: HTMLButtonElement, visible: boolean): void => {
	const text = node.querySelector(".nw-icon-btn__text");
	node.classList.toggle("nw-icon-btn--labeled", visible);
	if (visible) {
		if (!text) {
			node.append(el("span", { className: "nw-icon-btn__text" }, [node.dataset.nwText ?? node.title]));
		}
		return;
	}
	text?.remove();
};
