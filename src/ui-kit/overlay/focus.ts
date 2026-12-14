/** Focus helpers shared by the dialog and the popover. Pure DOM, no state. */

const FOCUSABLE = [
	"a[href]",
	"button:not([disabled])",
	"input:not([disabled]):not([type='hidden'])",
	"select:not([disabled])",
	"textarea:not([disabled])",
	"[tabindex]:not([tabindex='-1'])",
].join(",");

/** True unless the element, or an ancestor inside `root`, is hidden. */
const isShown = (node: Element, root: Element): boolean => {
	for (let current: Element | null = node; current && current !== root.parentElement; current = current.parentElement) {
		if (current.hasAttribute("hidden") || current.getAttribute("aria-hidden") === "true") {
			return false;
		}
	}
	return true;
};

/** Everything inside `root` that Tab can reach, in document order. */
export const focusableIn = (root: HTMLElement): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((node) => isShown(node, root));

/** The first text field (or select) that can be typed in, else undefined. */
export const firstFieldIn = (root: HTMLElement): HTMLElement | undefined =>
	[...root.querySelectorAll<HTMLElement>("input:not([type='hidden']):not([type='checkbox']):not([type='radio']), textarea, select")].find(
		(node) => !(node.hasAttribute("disabled") || node.hasAttribute("readonly")) && isShown(node, root)
	);

/**
 * Keeps Tab and Shift+Tab inside `root`. Call from a keydown handler; returns true when it handled the event
 * (and prevented the default), so the caller can stop other handling.
 */
export const trapTab = (event: KeyboardEvent, root: HTMLElement): boolean => {
	if (event.key !== "Tab") {
		return false;
	}
	const items = focusableIn(root);
	const [first] = items;
	const last = items.at(-1);
	if (!(first && last)) {
		event.preventDefault();
		root.focus();
		return true;
	}
	const active = document.activeElement;
	if (event.shiftKey && (active === first || active === root || !root.contains(active))) {
		event.preventDefault();
		last.focus();
		return true;
	}
	if (!event.shiftKey && (active === last || !root.contains(active))) {
		event.preventDefault();
		first.focus();
		return true;
	}
	return false;
};

/** Puts focus back on `opener` if it is still on the page; otherwise leaves focus alone rather than throwing. */
export const restoreFocus = (opener: Element | null | undefined): void => {
	if (opener instanceof HTMLElement && opener.isConnected) {
		opener.focus();
	}
};
