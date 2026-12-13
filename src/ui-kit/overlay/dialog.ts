import { cx, el, uid } from "../dom";
import { icon } from "../icons";
import { button } from "../primitives/button";
import { firstFieldIn, focusableIn, restoreFocus, trapTab } from "./focus";

type DialogOptions = {
	title: string;
	/** One line under the title; also the dialog's accessible description. */
	description?: string;
	body: readonly Node[];
	footer?: HTMLElement;
	/** Asked before Escape, the close button or a backdrop click closes the dialog; true shows the discard bar. */
	isDirty?: () => boolean;
	/** Runs once however the dialog ends: Close, Escape, backdrop, `close()`. */
	onClose?: () => void;
	/** The element to focus first. Defaults to the first text field, else the first control, else the dialog. */
	initialFocus?: () => HTMLElement | null | undefined;
	/** The element to return focus to on close. Defaults to whatever had focus when the dialog opened. */
	opener?: HTMLElement | null;
};

export type DialogHandle = {
	/** The full-page backdrop. */
	el: HTMLDivElement;
	/** The dialog itself (`role="dialog"`). */
	box: HTMLDivElement;
	/** Closes after asking about unsaved changes (when `isDirty` says so). */
	requestClose: () => void;
	/**
	 * Runs `action` (for example "go back a step") after the same unsaved-changes question: at once when nothing is
	 * unsaved, otherwise only if the user picks Discard in the dialog's bar.
	 */
	confirmThen: (action: () => void) => void;
	/** Closes now, whatever the state. */
	close: () => void;
	/** Takes the dialog off the page but keeps its elements and what the user typed. */
	hide: () => void;
	/** Puts a hidden dialog back and returns focus to where it was. */
	show: () => void;
	setBusy: (busy: boolean) => void;
	setTitle: (title: string) => void;
	replaceBody: (body: readonly Node[]) => void;
};

/** The dialog currently on the page. A second `openDialog` while one is mounted returns this one instead of stacking. */
let active: DialogHandle | undefined;

const isMounted = (handle: DialogHandle | undefined): handle is DialogHandle => Boolean(handle?.el.isConnected);

/**
 * An accessible modal dialog: `role="dialog"` with `aria-modal`, named by its title and described by its subtitle.
 * Focus moves in, Tab wraps inside, and focus returns to the opener on close. Escape works only when focus is inside
 * the dialog (never for LinkedIn's own popups). A press that starts inside and ends on the backdrop doesn't close it.
 * With `isDirty`, a close request shows an in-dialog "Discard changes?" bar instead of a blocking browser prompt.
 * One dialog at a time: opening another while one is mounted returns the first.
 */
export const openDialog = (options: DialogOptions): DialogHandle => {
	if (isMounted(active)) return active;
	const { title, description, body, footer, isDirty, onClose, initialFocus } = options;

	const titleId = uid("nw-dialog-title");
	const descriptionId = uid("nw-dialog-desc");
	const titleEl = el("h2", { className: "nw-modal__title", id: titleId }, [title]);
	const descriptionEl = description ? el("p", { className: "nw-modal__subtitle", id: descriptionId }, [description]) : undefined;
	const closeButton = el("button", { type: "button", className: "nw-modal__close" }, [icon("close", { size: 16 })]);
	closeButton.setAttribute("aria-label", "Close");

	const bodyEl = el("div", { className: "nw-modal__body" }, [...body]);
	const box = el("div", { className: "nw-modal__box", role: "dialog", tabIndex: -1 }, [
		el("header", { className: "nw-modal__header" }, [
			descriptionEl ? el("div", { className: "nw-modal__heading" }, [titleEl, descriptionEl]) : titleEl,
			closeButton,
		]),
		bodyEl,
		...(footer ? [footer] : []),
	]);
	box.setAttribute("aria-modal", "true");
	box.setAttribute("aria-labelledby", titleId);
	if (descriptionEl) box.setAttribute("aria-describedby", descriptionId);
	const backdrop = el("div", { className: cx("nw-modal", "nw-root") }, [box]);

	const opener: Element | null = options.opener ?? document.activeElement;
	let lastFocused: HTMLElement | undefined;
	let confirmBar: HTMLElement | undefined;
	let closed = false;
	let pressStartedOnBackdrop = false;

	const handle: DialogHandle = {
		el: backdrop,
		box,
		requestClose: () => requestClose(),
		confirmThen: (action) => confirmThen(action),
		close: () => finish(),
		hide: () => {
			if (document.activeElement instanceof HTMLElement && backdrop.contains(document.activeElement)) lastFocused = document.activeElement;
			backdrop.remove();
			if (active === handle) active = undefined;
		},
		show: () => {
			if (isMounted(active) && active !== handle) return;
			document.body.append(backdrop);
			active = handle;
			if (lastFocused?.isConnected) lastFocused.focus();
			else focusInside();
		},
		setBusy: (busy) => box.setAttribute("aria-busy", String(busy)),
		setTitle: (next) => {
			titleEl.textContent = next;
		},
		replaceBody: (next) => bodyEl.replaceChildren(...next),
	};

	const focusInside = () => {
		const preferred = initialFocus?.();
		const target = preferred ?? firstFieldIn(bodyEl) ?? focusableIn(box).find((node) => node !== closeButton) ?? box;
		target.focus();
	};

	const dismissConfirm = () => {
		confirmBar?.remove();
		confirmBar = undefined;
	};

	const finish = () => {
		if (closed) return;
		closed = true;
		dismissConfirm();
		handle.hide();
		onClose?.();
		restoreFocus(opener);
	};

	const showConfirm = (onDiscard: () => void) => {
		if (confirmBar) return;
		const keep = button({ text: "Keep editing", variant: "secondary", size: "sm", onClick: dismissConfirmAndFocus });
		const discard = button({
			text: "Discard",
			variant: "danger",
			size: "sm",
			onClick: () => {
				dismissConfirm();
				onDiscard();
			},
		});
		confirmBar = el("div", { className: "nw-modal__confirm", role: "group" }, [
			el("span", { className: "nw-modal__confirm-text" }, ["Discard your changes?"]),
			el("div", { className: "nw-modal__confirm-actions" }, [keep, discard]),
		]);
		confirmBar.setAttribute("aria-label", "Discard your changes?");
		box.insertBefore(confirmBar, footer ?? null);
		keep.focus();
	};

	function dismissConfirmAndFocus() {
		dismissConfirm();
		focusInside();
	}

	function confirmThen(action: () => void) {
		if (confirmBar) {
			dismissConfirmAndFocus();
			return;
		}
		if (isDirty?.()) showConfirm(action);
		else action();
	}

	function requestClose() {
		confirmThen(finish);
	}

	closeButton.addEventListener("click", requestClose);
	backdrop.addEventListener("mousedown", (event) => {
		pressStartedOnBackdrop = event.target === backdrop;
	});
	backdrop.addEventListener("click", (event) => {
		if (event.target === backdrop && pressStartedOnBackdrop) requestClose();
		pressStartedOnBackdrop = false;
	});
	// Handled on the dialog, so only keystrokes from inside it count.
	box.addEventListener("keydown", (event) => {
		if (event.key === "Escape") {
			event.preventDefault();
			event.stopPropagation();
			requestClose();
			return;
		}
		trapTab(event, box);
	});

	document.body.append(backdrop);
	active = handle;
	focusInside();
	return handle;
};

/** A dialog footer: an optional hint on the left and the action buttons on the right. */
export const dialogFooter = ({
	hint,
	actions = [],
}: {
	hint?: Node | string;
	actions?: readonly Node[];
} = {}): { el: HTMLElement; setHint: (hint: Node | string) => void; setActions: (actions: readonly Node[]) => void } => {
	const hintEl = el("small", { className: "nw-hint" }, hint === undefined ? [] : [hint]);
	hintEl.setAttribute("aria-live", "polite");
	const actionsEl = el("div", { className: "nw-modal__actions" }, [...actions]);
	return {
		el: el("footer", { className: "nw-modal__footer" }, [el("div", { className: "nw-modal__footer-row" }, [hintEl, actionsEl])]),
		setHint: (next) => hintEl.replaceChildren(next),
		setActions: (next) => actionsEl.replaceChildren(...next),
	};
};

/** A form for the dialog body. Footer buttons submit it through their `form` attribute, using `form.id`. */
export const dialogForm = (children: readonly Node[], onSubmit: (event: SubmitEvent) => void): HTMLFormElement => {
	const form = el("form", { className: "nw-modal__form", id: uid("nw-dialog-form") }, [...children]);
	form.addEventListener("submit", onSubmit);
	return form;
};
