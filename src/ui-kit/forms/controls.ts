import { el } from "../dom";

type InputOptions = {
	type?: "text" | "url" | "password" | "email" | "search";
	value?: string;
	placeholder?: string;
	name?: string;
	maxLength?: number;
	autocomplete?: string;
	required?: boolean;
	spellcheck?: boolean;
};

export const input = ({
	type = "text",
	value = "",
	placeholder = "",
	name,
	maxLength,
	autocomplete,
	required,
	spellcheck,
}: InputOptions = {}): HTMLInputElement => {
	const node = el("input", { type, value, placeholder, className: "nw-input", required: required ?? false });
	if (name) {
		node.name = name;
	}
	if (maxLength) {
		node.maxLength = maxLength;
	}
	if (autocomplete) {
		node.autocomplete = autocomplete as AutoFill;
	}
	if (spellcheck !== undefined) {
		node.spellcheck = spellcheck;
	}
	return node;
};

type TextAreaOptions = {
	value?: string;
	placeholder?: string;
	readonly?: boolean;
	rows?: number;
	spellcheck?: boolean;
	/** Draws the textarea as the field that matters most (a stronger border). */
	emphasis?: boolean;
};

export const textArea = ({ value = "", placeholder = "", readonly = false, rows, spellcheck, emphasis = false }: TextAreaOptions = {}): HTMLTextAreaElement => {
	const node = el("textarea", { value, placeholder, readOnly: readonly, className: emphasis ? "nw-textarea nw-textarea--primary" : "nw-textarea" });
	if (rows) {
		node.rows = rows;
	}
	if (spellcheck !== undefined) {
		node.spellcheck = spellcheck;
	}
	return node;
};

/**
 * A live "n / max characters" counter for a textarea. Past the limit the counter and the textarea turn
 * `data-over="true"` and the textarea gets `aria-invalid`, so the problem isn't only a colour.
 */
export const charCounter = (target: HTMLTextAreaElement | HTMLInputElement, maxChars: number): HTMLElement => {
	const counter = el("small", { className: "nw-counter" });
	const sync = () => {
		const { length } = target.value;
		const over = length > maxChars;
		counter.textContent = over ? `${length - maxChars} over the ${maxChars} limit` : `${length} / ${maxChars}`;
		counter.dataset.over = String(over);
		target.dataset.over = String(over);
		if (over) {
			target.setAttribute("aria-invalid", "true");
		} else {
			target.removeAttribute("aria-invalid");
		}
	};
	target.addEventListener("input", sync);
	sync();
	return counter;
};

export type SelectOption = { value: string; label: string };

const toOptions = (options: readonly (string | SelectOption)[]): SelectOption[] =>
	options.map((o) => (typeof o === "string" ? { value: o, label: o || "(none)" } : o));

/** A select from plain strings or `{ value, label }` pairs. */
export const select = (options: readonly (string | SelectOption)[], value?: string): HTMLSelectElement => {
	const node = el("select", { className: "nw-select" });
	setSelectOptions(node, options, value ?? "");
	return node;
};

/** Replaces a select's options, keeping the current value if it is still offered and using `fallback` otherwise. */
export const setSelectOptions = (node: HTMLSelectElement, options: readonly (string | SelectOption)[], fallback: string): void => {
	const previous = node.value;
	const list = toOptions(options);
	node.replaceChildren(...list.map((o) => el("option", { value: o.value, textContent: o.label })));
	if (list.some((o) => o.value === previous)) {
		node.value = previous;
	} else if (list.some((o) => o.value === fallback)) {
		node.value = fallback;
	}
};
