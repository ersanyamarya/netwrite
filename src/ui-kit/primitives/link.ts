import { el } from "../dom";

/** A button that looks like a text link, for small in-line actions ("Undo edits", "Fix punctuation"). */
export const link = (text: string, onClick?: (event: MouseEvent) => void): HTMLButtonElement => {
	const node = el("button", { type: "button", className: "nw-link" }, [text]);
	if (onClick) {
		node.addEventListener("click", onClick);
	}
	return node;
};
