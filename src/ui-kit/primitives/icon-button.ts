import { cx, el } from "../dom";
import { type IconName, icon } from "../icons";

type IconButtonOptions = {
	icon: IconName;
	/** Required: an icon alone says nothing to a screen reader. Also shown as the native tooltip. */
	label: string;
	variant?: "quiet" | "secondary" | "primary";
	size?: number;
	/** Shows the label next to the icon (for example the first time a button appears) instead of hiding it. */
	showLabel?: boolean;
	onClick?: (event: MouseEvent) => void;
};

/** A compact icon button. Throws when `label` is empty, so an unnamed icon button can't ship. */
export const iconButton = ({ icon: iconName, label, variant = "quiet", size = 18, showLabel = false, onClick }: IconButtonOptions): HTMLButtonElement => {
	if (!label.trim()) throw new Error("iconButton needs a label.");
	const node = el("button", { type: "button", className: cx("nw-icon-btn", `nw-icon-btn--${variant}`, showLabel && "nw-icon-btn--labeled"), title: label }, [
		icon(iconName, { size }),
		...(showLabel ? [el("span", { className: "nw-icon-btn__text" }, [label])] : []),
	]);
	if (!showLabel) node.setAttribute("aria-label", label);
	if (onClick) node.addEventListener("click", onClick);
	return node;
};

/** Shows or hides the visible label of an icon button made with `showLabel`, keeping an accessible name either way. */
export const setIconButtonLabelVisible = (node: HTMLButtonElement, visible: boolean): void => {
	const text = node.querySelector(".nw-icon-btn__text");
	const label = node.title;
	node.classList.toggle("nw-icon-btn--labeled", visible);
	if (visible) {
		node.removeAttribute("aria-label");
		if (!text) node.append(el("span", { className: "nw-icon-btn__text" }, [label]));
		return;
	}
	text?.remove();
	node.setAttribute("aria-label", label);
};
