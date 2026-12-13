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
	/** Shows an error under the control (`aria-invalid`, announced politely), or clears it with no message. */
	setError: (message?: string) => void;
};

const describedBy = (control: HTMLElement, ids: (string | undefined)[]) => {
	const value = ids.filter(Boolean).join(" ");
	if (value) control.setAttribute("aria-describedby", value);
	else control.removeAttribute("aria-describedby");
};

/** A labelled control: the label's `for` points at it, and the hint and error are linked with `aria-describedby`. */
export const field = ({ label, control, hint, meta }: FieldOptions): Field => {
	if (!control.id) control.id = uid("nw-control");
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
		setError: (message) => {
			errorEl.textContent = message ?? "";
			errorEl.hidden = !message;
			if (message) control.setAttribute("aria-invalid", "true");
			else control.removeAttribute("aria-invalid");
			describedBy(control, [hintEl?.id, message ? errorEl.id : undefined]);
		},
	};
};

/** Fields side by side. */
export const fieldRow = (...fields: HTMLElement[]): HTMLDivElement => el("div", { className: "nw-row" }, fields);
