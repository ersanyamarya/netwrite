import { el, fieldset } from "../dom";

type CheckboxListOptions = {
	legend: string;
	items: readonly string[];
	hint?: string;
	/** Items start checked (the default) or unchecked. */
	checked?: boolean;
};

export type CheckboxList = {
	el: HTMLFieldSetElement;
	getSelected: () => string[];
};

/**
 * Selectable cards (one checkbox each) with a live "n of m" count and, with more than one item,
 * Select all and Clear. Long items are clamped to two lines by the stylesheet.
 */
export const checkboxList = ({ legend, items, hint, checked = true }: CheckboxListOptions): CheckboxList => {
	if (items.length === 0) {
		return { el: fieldset(legend, [el("em", { className: "nw-hint" }, ["(none)"])], "nw-list"), getSelected: () => [] };
	}

	const boxes = items.map((item) => {
		const box = el("input", { type: "checkbox", checked, className: "nw-checkbox" });
		const row = el("label", { className: "nw-list__item" }, [box, el("span", { className: "nw-list__text" }, [item])]);
		return { box, value: item, row };
	});

	const count = el("span", { className: "nw-label" });
	const updateCount = () => {
		count.textContent = `${legend} · ${boxes.filter((b) => b.box.checked).length} of ${items.length}`;
	};

	const header: Node[] = [count];
	if (items.length > 1) {
		const setAll = (value: boolean) => {
			for (const b of boxes) {
				b.box.checked = value;
			}
			updateCount();
		};
		const selectAll = el("button", { type: "button", className: "nw-list__action" }, ["Select all"]);
		selectAll.addEventListener("click", () => setAll(true));
		const clear = el("button", { type: "button", className: "nw-list__action" }, ["Clear"]);
		clear.addEventListener("click", () => setAll(false));
		header.push(el("span", { className: "nw-list__actions" }, [selectAll, clear]));
	}

	const content: Node[] = [el("legend", { className: "nw-list__header" }, header), ...boxes.map((b) => b.row)];
	if (hint) {
		content.push(el("small", { className: "nw-hint" }, [hint]));
	}
	const root = el("fieldset", { className: "nw-list" }, content);
	root.addEventListener("change", updateCount);
	updateCount();
	return { el: root, getSelected: () => boxes.filter((b) => b.box.checked).map((b) => b.value) };
};
