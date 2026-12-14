/**
 * Keeps `data-nw-theme` on <html> in step with the page Netwrite sits in, so the injected UI
 * follows LinkedIn's light or dark theme. The CSS tokens (`src/styles/00-tokens.css`) read it.
 *
 * Detection order, most explicit first:
 *  1. a `theme--dark` / `theme--light` class (or `data-theme`) on <html> or <body>;
 *  2. the real background colour of <body>, which doesn't depend on any class name;
 *  3. the operating system's `prefers-color-scheme`.
 * Not verified against every LinkedIn build: step 2 is the safety net when class names change.
 */
import type { ThemeName } from "../ui-kit/tokens";

const THEME_ATTRIBUTE = "data-nw-theme";
const OBSERVER_MARK = "data-nw-theme-observer";
const DARK_LUMINANCE_MAX = 0.35;
const RGB = /rgba?\(\s*(?<r>\d+)[\s,]+(?<g>\d+)[\s,]+(?<b>\d+)(?:[\s,/]+(?<a>[\d.]+%?))?\s*\)/u;
const DARK_CLASS = /(?:^|[\s-])dark(?:$|[\s-])/u;
const LIGHT_CLASS = /(?:^|[\s-])light(?:$|[\s-])/u;

const parseAlpha = (text: string | undefined): number => {
	if (text === undefined) {
		return 1;
	}
	return text.endsWith("%") ? Number.parseFloat(text) / 100 : Number.parseFloat(text);
};

/** `rgb()` or `rgba()` text to channels 0-255 and alpha 0-1, or undefined for anything else. */
export const parseRgb = (value: string): { r: number; g: number; b: number; a: number } | undefined => {
	const match = RGB.exec(value);
	if (!match) {
		return;
	}
	return { r: Number(match.groups?.r), g: Number(match.groups?.g), b: Number(match.groups?.b), a: parseAlpha(match.groups?.a) };
};

const toLinear = (channel: number): number => {
	const unit = channel / 255;
	return unit <= 0.039_28 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
};

/** True or false for an opaque-enough background colour, undefined when it can't tell (transparent, unparsable). */
export const isDarkColor = (value: string): boolean | undefined => {
	const rgb = parseRgb(value);
	if (!rgb || rgb.a < 0.5) {
		return;
	}
	return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b) < DARK_LUMINANCE_MAX;
};

const themeFromMarkers = (...elements: (Element | null)[]): ThemeName | undefined => {
	for (const element of elements) {
		if (!element) {
			continue;
		}
		const marker = `${element.getAttribute("class") ?? ""} ${element.getAttribute("data-theme") ?? ""}`;
		if (DARK_CLASS.test(marker)) {
			return "dark";
		}
		if (LIGHT_CLASS.test(marker)) {
			return "light";
		}
	}
};

/** The theme the host page is showing. */
export const detectHostTheme = (doc: Document = document, win: Window = window): ThemeName => {
	const marked = themeFromMarkers(doc.documentElement, doc.body);
	if (marked) {
		return marked;
	}
	if (doc.body) {
		const dark = isDarkColor(win.getComputedStyle(doc.body).backgroundColor);
		if (dark !== undefined) {
			return dark ? "dark" : "light";
		}
	}
	return win.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const apply = (doc: Document, theme: ThemeName) => {
	if (doc.documentElement.getAttribute(THEME_ATTRIBUTE) !== theme) {
		doc.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
	}
};

/**
 * Applies the host theme now and keeps it current. One observer is shared by every content script
 * (they share the page's DOM): later calls just re-apply. Returns a function that stops observing.
 */
export const startHostTheme = (doc: Document = document, win: Window = window): (() => void) => {
	apply(doc, detectHostTheme(doc, win));
	if (doc.documentElement.hasAttribute(OBSERVER_MARK)) {
		return () => {
			// Already observing: stopping is left to the first caller.
		};
	}
	doc.documentElement.setAttribute(OBSERVER_MARK, "true");

	const update = () => apply(doc, detectHostTheme(doc, win));
	const observer = new MutationObserver(update);
	const options = { attributes: true, attributeFilter: ["class", "style", "data-theme"] };
	observer.observe(doc.documentElement, options);
	if (doc.body) {
		observer.observe(doc.body, options);
	}
	const query = win.matchMedia?.("(prefers-color-scheme: dark)");
	query?.addEventListener("change", update);

	return () => {
		observer.disconnect();
		query?.removeEventListener("change", update);
		doc.documentElement.removeAttribute(OBSERVER_MARK);
	};
};

/** For extension pages (the options page), which have no host page: follow the operating system. */
export const startPreferredTheme = (doc: Document = document, win: Window = window): (() => void) => {
	const query = win.matchMedia?.("(prefers-color-scheme: dark)");
	const update = () => apply(doc, query?.matches ? "dark" : "light");
	update();
	query?.addEventListener("change", update);
	return () => query?.removeEventListener("change", update);
};
