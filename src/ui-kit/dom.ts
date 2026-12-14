/**
 * Minimal DOM factories for the kit. Semantic elements only; no innerHTML, no framework.
 * `uid()` makes ids so labels and descriptions can point at their controls.
 */

type ElementAttrs<T extends HTMLElement> = Partial<Record<keyof T, unknown>> & {
	className?: string;
	[attr: `aria-${string}` | `data-${string}`]: string | number;
};

type AttrRule = {
	matches: (key: string, value: unknown) => boolean;
	apply: (element: HTMLElement, key: string, value: unknown) => void;
};

const addListener = (element: HTMLElement, key: string, value: unknown): void => element.addEventListener(key.slice(2).toLowerCase(), value as EventListener);

// Hyphenated keys aren't real JS properties; they need setAttribute.
const setHyphenated = (element: HTMLElement, key: string, value: unknown): void => {
	if (typeof value === "string" || typeof value === "number") {
		element.setAttribute(key, String(value));
	}
};

const setProperty = (element: HTMLElement, key: string, value: unknown): void => {
	(element as unknown as Record<string, unknown>)[key] = value;
};

/** Checked in order; the first match wins, and anything unmatched is set as a JS property. */
const ATTR_RULES: readonly AttrRule[] = [
	{ matches: (_key, value) => value === undefined || value === null, apply: () => undefined },
	{ matches: (key, value) => key === "className" && typeof value === "string", apply: setProperty },
	{ matches: (key, value) => key.startsWith("on") && typeof value === "function", apply: addListener },
	{ matches: (key) => key.includes("-"), apply: setHyphenated },
];

const applyAttr = (element: HTMLElement, key: string, value: unknown): void => {
	const rule = ATTR_RULES.find((candidate) => candidate.matches(key, value));
	(rule?.apply ?? setProperty)(element, key, value);
};

/** Creates an element with attributes (className, on-listeners, aria and data attributes, JS properties) and children. */
export const el = <K extends keyof HTMLElementTagNameMap>(
	tag: K,
	attrs: ElementAttrs<HTMLElementTagNameMap[K]> = {},
	children: (Node | string)[] = []
): HTMLElementTagNameMap[K] => {
	const element = document.createElement(tag);
	for (const [key, value] of Object.entries(attrs)) {
		applyAttr(element, key, value);
	}
	for (const child of children) {
		element.append(child);
	}
	return element;
};

/** Creates a <fieldset> with an optional <legend>. */
export const fieldset = (legend: string | undefined, children: (Node | string)[], className = ""): HTMLFieldSetElement =>
	el("fieldset", { className }, legend ? [el("legend", {}, [legend]), ...children] : children);

let uidCounter = 0;

/** A unique id for this page, e.g. `nw-field-3`, for `for`, `aria-labelledby` and `aria-describedby`. */
export const uid = (prefix = "nw"): string => {
	uidCounter += 1;
	return `${prefix}-${uidCounter}`;
};

/** Joins class names, skipping empty and false entries. */
export const cx = (...names: (string | false | null | undefined)[]): string => names.filter(Boolean).join(" ");
