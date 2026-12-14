import { cx, el, uid } from "../dom";
import { focusableIn, restoreFocus } from "./focus";

type Rect = { left: number; top: number; right: number; bottom: number; width: number; height: number };

type PositionInput = {
	/** The trigger button's box. */
	anchor: Rect;
	/** The box the panel should line up with (a message composer). Falls back to the anchor. */
	bounds?: Rect;
	panelHeight: number;
	viewport: { width: number; height: number };
	minWidth: number;
	maxWidth: number;
	gap: number;
};

export type PopoverPosition = { left: number; top: number; width: number };

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

/**
 * Where a popover goes: as wide as its bounds allow (within min and max), above the trigger when it fits and
 * otherwise below, always inside the viewport. Pure, so it can be tested without a layout engine.
 */
export const computePopoverPosition = ({ anchor, bounds = anchor, panelHeight, viewport, minWidth, maxWidth, gap }: PositionInput): PopoverPosition => {
	const width = clamp(bounds.width - gap * 2, minWidth, maxWidth);
	const left = clamp(bounds.left + gap, gap, Math.max(gap, viewport.width - width - gap));
	const above = anchor.top - panelHeight - gap;
	const below = Math.min(anchor.bottom + gap, viewport.height - panelHeight - gap);
	return { left, top: Math.max(above >= gap ? above : below, gap), width };
};

type PopoverOptions = {
	/** The button that opens it; gets `aria-expanded` and `aria-controls`. */
	trigger: HTMLElement;
	/** Accessible name of the panel. */
	label: string;
	content: readonly Node[];
	/** The element the panel lines up with, e.g. the composer. Defaults to the trigger. */
	boundsFor?: () => HTMLElement | null | undefined;
	minWidth?: number;
	maxWidth?: number;
	gap?: number;
	/** Extra class names for the panel. */
	className?: string;
	/** Called after each placement, e.g. to switch to a compact layout when the panel is narrow. */
	onPosition?: (position: PopoverPosition) => void;
	onOpen?: () => void;
	onClose?: () => void;
};

export type PopoverHandle = {
	el: HTMLDivElement;
	isOpen: () => boolean;
	open: () => void;
	/** Closes. Escape and choosing an item return focus to the trigger; an outside click leaves focus where the user put it. */
	close: (options?: { restoreFocus?: boolean }) => void;
	toggle: () => void;
	reposition: () => void;
};

const MOVES: Record<string, 1 | -1> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

/**
 * A small panel anchored to a trigger (quick replies). The trigger carries `aria-expanded` and `aria-controls`; opening
 * moves focus to the first item and arrow keys move between items; Escape and an outside press close it. It repositions
 * on scroll and resize and sits in the popover layer, under dialogs.
 */
export const openPopover = ({
	trigger,
	label,
	content,
	boundsFor,
	minWidth = 260,
	maxWidth = 440,
	gap = 8,
	className,
	onPosition,
	onOpen,
	onClose,
}: PopoverOptions): PopoverHandle => {
	const panel = el("div", { className: cx("nw-popover", "nw-root", className), role: "dialog", id: uid("nw-popover") }, [...content]);
	panel.setAttribute("aria-label", label);
	trigger.setAttribute("aria-haspopup", "dialog");
	trigger.setAttribute("aria-expanded", "false");
	trigger.setAttribute("aria-controls", panel.id);
	let opened = false;

	const reposition = () => {
		const bounds = boundsFor?.() ?? trigger;
		const position = computePopoverPosition({
			anchor: trigger.getBoundingClientRect(),
			bounds: bounds.getBoundingClientRect(),
			panelHeight: panel.offsetHeight,
			viewport: { width: window.innerWidth, height: window.innerHeight },
			minWidth,
			maxWidth,
			gap,
		});
		panel.style.width = `${position.width}px`;
		panel.style.left = `${position.left}px`;
		panel.style.top = `${position.top}px`;
		onPosition?.(position);
	};

	const onPointerDown = (event: Event) => {
		const target = event.target as Node;
		if (!(panel.contains(target) || trigger.contains(target))) {
			close({ restoreFocus: false });
		}
	};
	const onKeydown = (event: KeyboardEvent) => {
		if (event.key === "Escape") {
			if (!(panel.contains(event.target as Node) || trigger.contains(event.target as Node))) {
				return;
			}
			event.preventDefault();
			event.stopPropagation();
			close();
			return;
		}
		const step = MOVES[event.key];
		if (!(step && panel.contains(event.target as Node))) {
			return;
		}
		const items = focusableIn(panel);
		const index = items.indexOf(document.activeElement as HTMLElement);
		const next = items[(index + step + items.length) % items.length];
		if (next) {
			event.preventDefault();
			next.focus();
		}
	};

	function open() {
		if (opened) {
			return;
		}
		opened = true;
		document.body.append(panel);
		reposition();
		trigger.setAttribute("aria-expanded", "true");
		document.addEventListener("pointerdown", onPointerDown, true);
		document.addEventListener("keydown", onKeydown, true);
		window.addEventListener("resize", reposition);
		window.addEventListener("scroll", reposition, true);
		focusableIn(panel)[0]?.focus();
		onOpen?.();
	}

	function close({ restoreFocus: restore = true }: { restoreFocus?: boolean } = {}) {
		if (!opened) {
			return;
		}
		opened = false;
		panel.remove();
		trigger.setAttribute("aria-expanded", "false");
		document.removeEventListener("pointerdown", onPointerDown, true);
		document.removeEventListener("keydown", onKeydown, true);
		window.removeEventListener("resize", reposition);
		window.removeEventListener("scroll", reposition, true);
		if (restore) {
			restoreFocus(trigger);
		}
		onClose?.();
	}

	return { el: panel, isOpen: () => opened, open, close, toggle: () => (opened ? close() : open()), reposition };
};
