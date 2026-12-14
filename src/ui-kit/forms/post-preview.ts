import { el } from "../dom";

type PostPreviewOptions = {
	text: string;
	label?: string;
	expandLabel?: string;
	collapseLabel?: string;
};

/** Quoted text (the post or profile being answered), clamped to three lines with a toggle to read it in full. */
export const postPreview = ({ text, label = "The post", expandLabel = "Show full post", collapseLabel = "Show less" }: PostPreviewOptions): HTMLDivElement => {
	const textEl = el("div", { className: "nw-post-preview__text" }, [text]);
	const toggle = el("button", { type: "button", className: "nw-post-preview__toggle", "aria-expanded": "false" }, [expandLabel]);
	const root = el("div", { className: "nw-post-preview nw-post-preview--clamped" }, [el("span", { className: "nw-label" }, [label]), textEl, toggle]);
	toggle.addEventListener("click", () => {
		const clamped = root.classList.toggle("nw-post-preview--clamped");
		toggle.textContent = clamped ? expandLabel : collapseLabel;
		toggle.setAttribute("aria-expanded", String(!clamped));
	});
	// Once laid out, drop the toggle for text short enough to fit in the clamped lines.
	requestAnimationFrame(() => {
		if (textEl.scrollHeight <= textEl.clientHeight) {
			toggle.hidden = true;
		}
	});
	return root;
};
