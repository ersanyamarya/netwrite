import { el, uid } from "../dom";

type FieldOptions = {
	label: string;
	/** The input, textarea or select this field labels. Gets an id when it has none. */
	control: HTMLElement;
	hint?: string;
	/** Extra content for the right end of the label row (a counter, an "Undo" link). */
	meta?: Node | string;
};

export type Field = {
	el: HTMLDivElement;
	label: HTMLLabelElement;
	/** Replaces the hint text under the control (for a live count or a changing explanation). */
	setHint: (text: string) => void;
	/** Shows an error under the control (`aria-invalid`, announced politely), or clears it with no message. */
	setError: (message?: string) => void;
};

const describedBy = (control: HTMLElement, ids: (string | undefined)[]) => {
	const value = ids.filter(Boolean).join(" ");
	if (value) {
		control.setAttribute("aria-describedby", value);
	} else {
		control.removeAttribute("aria-describedby");
	}
};

/** A labelled control: the label's `for` points at it, and the hint and error are linked with `aria-describedby`. */
export const field = ({ label, control, hint, meta }: FieldOptions): Field => {
	if (!control.id) {
		control.id = uid("nw-control");
	}
	const labelEl = el("label", { className: "nw-label", htmlFor: control.id }, [label]);
	const hintEl = hint ? el("small", { className: "nw-hint", id: uid("nw-hint") }, [hint]) : undefined;
	const errorEl = el("small", { className: "nw-field__error", id: uid("nw-error"), hidden: true });
	errorEl.setAttribute("aria-live", "polite");
	const header = el("div", { className: "nw-field__header" }, [labelEl, ...(meta === undefined ? [] : [el("span", { className: "nw-field__meta" }, [meta])])]);
	const root = el("div", { className: "nw-field" }, [header, control, ...(hintEl ? [hintEl] : []), errorEl]);

	describedBy(control, [hintEl?.id]);
	return {
		el: root,
		label: labelEl,
		setHint: (text) => {
			if (hintEl) {
				hintEl.textContent = text;
			}
		},
		setError: (message) => {
			errorEl.textContent = message ?? "";
			errorEl.hidden = !message;
			if (message) {
				control.setAttribute("aria-invalid", "true");
			} else {
				control.removeAttribute("aria-invalid");
			}
			describedBy(control, [hintEl?.id, message ? errorEl.id : undefined]);
		},
	};
};

/** Fields side by side. */
export const fieldRow = (...fields: HTMLElement[]): HTMLDivElement => el("div", { className: "nw-row" }, fields);

type InlineFieldOptions = {
	label: string;
	/** The control the label points at. Gets an id when it has none. */
	labelFor: HTMLElement;
	/** The controls shown side by side (an input and its Show button, a select and Load models). */
	controls: readonly HTMLElement[];
	hint?: string;
};

/** A labelled row of several controls. The label points at `labelFor`; the hint describes every input in the row. */
export const inlineField = ({ label, labelFor, controls, hint }: InlineFieldOptions): Pick<Field, "el" | "label" | "setHint"> => {
	if (!labelFor.id) {
		labelFor.id = uid("nw-control");
	}
	const labelEl = el("label", { className: "nw-label", htmlFor: labelFor.id }, [label]);
	const hintEl = hint === undefined ? undefined : el("small", { className: "nw-hint", id: uid("nw-hint") }, [hint]);
	if (hintEl) {
		for (const control of controls) {
			if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement) {
				control.setAttribute("aria-describedby", hintEl.id);
			}
		}
	}
	return {
		el: el("div", { className: "nw-field" }, [labelEl, el("div", { className: "nw-field__row" }, [...controls]), ...(hintEl ? [hintEl] : [])]),
		label: labelEl,
		setHint: (text) => {
			if (hintEl) {
				hintEl.textContent = text;
			}
		},
	};
};
