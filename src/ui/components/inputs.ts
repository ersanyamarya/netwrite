/**
 * Form input components using semantic HTML.
 */
import { el, fieldset, labeled } from "./dom";

/** Textarea */
export const textArea = (value = "", readonly = false, placeholder = ""): HTMLTextAreaElement =>
	el("textarea", { value, readOnly: readonly, placeholder, className: "nw-textarea" });

/** Select dropdown */
export const select = (options: readonly string[], selected?: string): HTMLSelectElement => {
	const selectEl = el(
		"select",
		{ className: "nw-select" },
		options.map((opt) => el("option", { value: opt, textContent: opt || "(none)" }))
	);
	if (selected) selectEl.value = selected;
	return selectEl;
};

/** Update select options dynamically */
export const updateOptions = (selectEl: HTMLSelectElement, options: readonly string[], fallback: string) => {
	const prev = selectEl.value;
	selectEl.innerHTML = "";
	for (const opt of options) selectEl.append(el("option", { value: opt, textContent: opt || "(none)" }));
	selectEl.value = options.includes(prev) ? prev : fallback;
};

/**
 * Selectable cards (one checkbox each) inside a fieldset, with a live "n of m" count and, once
 * there's more than one item, Select all / Clear. Long items are clamped to two lines.
 */
export const checkboxList = (legend: string, items: readonly string[], hint?: string): { el: HTMLFieldSetElement; getSelected: () => string[] } => {
	if (items.length === 0) {
		const fs = fieldset(legend, [el("em", { className: "nw-hint" }, ["(none)"])], "nw-list");
		return { el: fs, getSelected: () => [] };
	}

	const boxes = items.map((item) => {
		const input = el("input", { type: "checkbox", checked: true, className: "nw-checkbox" });
		const row = el("label", { className: "nw-list__item" }, [input, el("span", { className: "nw-list__text" }, [item])]);
		return { input, value: item, row };
	});

	const count = el("span", { className: "nw-label" });
	const updateCount = () => {
		count.textContent = `${legend} · ${boxes.filter((b) => b.input.checked).length} of ${items.length}`;
	};

	const header: Node[] = [count];
	if (items.length > 1) {
		const setAll = (checked: boolean) => {
			for (const b of boxes) b.input.checked = checked;
			updateCount();
		};
		const selectAllBtn = el("button", { type: "button", className: "nw-list__action" }, ["Select all"]);
		selectAllBtn.addEventListener("click", () => setAll(true));
		const clearBtn = el("button", { type: "button", className: "nw-list__action" }, ["Clear"]);
		clearBtn.addEventListener("click", () => setAll(false));
		header.push(el("span", { className: "nw-list__actions" }, [selectAllBtn, clearBtn]));
	}

	const content: Node[] = [el("legend", { className: "nw-list__header" }, header), ...boxes.map((b) => b.row)];
	if (hint) content.push(el("small", { className: "nw-hint" }, [hint]));

	const fs = el("fieldset", { className: "nw-list" }, content);
	fs.addEventListener("change", updateCount);
	updateCount();
	return { el: fs, getSelected: () => boxes.filter((b) => b.input.checked).map((b) => b.value) };
};

/** Segmented (pill) toggle for a small set of mutually exclusive options */
export const radioGroup = <T extends string>(
	legend: string,
	options: readonly { value: T; label: string }[],
	defaultValue: T
): { el: HTMLFieldSetElement; getValue: () => T } => {
	const name = `nw-radio-${Date.now()}`;
	const radios = options.map((opt) => {
		const input = el("input", { type: "radio", name, value: opt.value, checked: opt.value === defaultValue, className: "nw-segmented__input" });
		const option = el("label", { className: "nw-segmented__option" }, [input, el("span", {}, [opt.label])]);
		return { input, option };
	});

	const fs = el("fieldset", { className: "nw-segmented" }, [
		el("legend", { className: "nw-label" }, [legend]),
		el(
			"div",
			{ className: "nw-segmented__track" },
			radios.map((r) => r.option)
		),
	]);

	return { el: fs, getValue: () => (radios.find((r) => r.input.checked)?.input.value as T) ?? defaultValue };
};

let pillGroupCounter = 0;

/**
 * Wrapping row of pill buttons for one choice among a handful of options. Backed by real radio
 * inputs so arrow keys and screen readers work; `el` fires a bubbling `change` when the pick changes.
 */
export const pillGroup = <T extends string>(
	legend: string,
	options: readonly { value: T; label: string }[],
	defaultValue: T,
	hint?: string
): { el: HTMLFieldSetElement; getValue: () => T } => {
	const name = `nw-pills-${++pillGroupCounter}`;
	const inputs = options.map((opt) => el("input", { type: "radio", name, value: opt.value, checked: opt.value === defaultValue, className: "nw-pill__input" }));
	const pills = options.map((opt, i) => el("label", { className: "nw-pill" }, [inputs[i] as HTMLInputElement, el("span", {}, [opt.label])]));

	// The legend must stay the fieldset's first child to name the group, so the hint sits inside it.
	const header = el("legend", { className: "nw-pills__header" }, [
		el("span", { className: "nw-label" }, [legend]),
		...(hint ? [el("small", { className: "nw-hint" }, [hint])] : []),
	]);
	const fs = el("fieldset", { className: "nw-pills" }, [header, el("div", { className: "nw-pills__track" }, pills)]);

	return { el: fs, getValue: () => (inputs.find((input) => input.checked)?.value as T) ?? defaultValue };
};

/** On/off switch with a title and optional description, for a single boolean setting */
export const toggleSwitch = (title: string, description?: string, initial = false): { el: HTMLDivElement; isOn: () => boolean } => {
	let on = initial;
	const knob = el("span", { className: "nw-switch__knob" });
	const button = el("button", { type: "button", className: "nw-switch", role: "switch" }, [knob]);
	button.setAttribute("aria-label", title);
	const sync = () => button.setAttribute("aria-checked", String(on));
	button.addEventListener("click", () => {
		on = !on;
		sync();
	});
	sync();

	const text = el("div", { className: "nw-switch-row__text" }, [
		el("div", { className: "nw-switch-row__title" }, [title]),
		...(description ? [el("small", { className: "nw-hint" }, [description])] : []),
	]);
	return { el: el("div", { className: "nw-switch-row" }, [text, button]), isOn: () => on };
};

/** Labeled field (wraps any input with label + optional hint) */
export const field = labeled;

/** Row of fields (inline layout) */
export const fieldRow = (...fields: HTMLElement[]): HTMLDivElement => el("div", { className: "nw-row" }, fields);
