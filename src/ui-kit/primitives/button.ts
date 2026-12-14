import { cx, el } from "../dom";
import type { IconName } from "../icons";
import { icon } from "../icons";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
export type ButtonSize = "md" | "sm";

type ButtonOptions = {
	text: string;
	variant?: ButtonVariant;
	size?: ButtonSize;
	type?: "button" | "submit";
	/** Id of the <form> a submit button belongs to, when it sits outside it (e.g. a dialog footer). */
	form?: string;
	icon?: IconName;
	onClick?: (event: MouseEvent) => void;
};

/** A text button; `icon` adds a decorative glyph before the text. Variants: primary, secondary, quiet, danger. */
export const button = ({ text, variant = "secondary", size = "md", type = "button", form, icon: iconName, onClick }: ButtonOptions): HTMLButtonElement => {
	const node = el("button", { type, className: cx("nw-btn", `nw-btn--${variant}`, size === "sm" && "nw-btn--sm", iconName && "nw-btn--with-icon") }, [
		...(iconName ? [icon(iconName, { size: 16 })] : []),
		el("span", { className: "nw-btn__text" }, [text]),
	]);
	if (form) {
		node.setAttribute("form", form);
	}
	if (onClick) {
		node.addEventListener("click", onClick);
	}
	return node;
};

/**
 * Marks a button as working: disabled, `aria-busy`, and a progress cursor. Remembers whether it was
 * disabled before, so clearing the busy state doesn't enable a button that should stay off.
 */
export const setButtonBusy = (node: HTMLButtonElement, busy: boolean): void => {
	if (busy) {
		if (node.getAttribute("aria-busy") !== "true") {
			node.dataset.nwWasDisabled = String(node.disabled);
		}
		node.setAttribute("aria-busy", "true");
		node.disabled = true;
		return;
	}
	node.removeAttribute("aria-busy");
	node.disabled = node.dataset.nwWasDisabled === "true";
	delete node.dataset.nwWasDisabled;
};

/** Replaces a button's visible text, keeping its icon. */
export const setButtonText = (node: HTMLButtonElement, text: string): void => {
	const label = node.querySelector(".nw-btn__text");
	if (label) {
		label.textContent = text;
	} else {
		node.textContent = text;
	}
};
