import { cx, el } from "../dom";
import type { IconName } from "../icons";
import { icon } from "../icons";

export type NoticeTone = "info" | "success" | "error";

type NoticeOptions = {
	title: string;
	message?: string;
	tone?: NoticeTone;
	/** Errors stay until dismissed by default (the user may need to act); other tones fade out. */
	persistent?: boolean;
	/** Milliseconds before a non-persistent notice fades out. It waits while the pointer or focus is inside. */
	autoHideMs?: number;
	action?: { label: string; onClick: () => void };
	onDismiss?: () => void;
};

export type NoticeHandle = { el: HTMLElement; dismiss: () => void };

const DEFAULT_AUTO_HIDE_MS = 6000;
const TONE_ICON: Record<NoticeTone, IconName> = { info: "info", success: "check", error: "warning" };

let current: NoticeHandle | undefined;

/**
 * A small notice at the bottom of the page. One at a time: a new one replaces the old. Errors use
 * `role="alert"` and stay until dismissed; others use `role="status"` and fade out, but never while the
 * pointer or keyboard focus is inside them.
 */
export const showNotice = ({
	title,
	message,
	tone = "info",
	persistent = tone === "error",
	autoHideMs = DEFAULT_AUTO_HIDE_MS,
	action,
	onDismiss,
}: NoticeOptions): NoticeHandle => {
	current?.dismiss();

	const dismissButton = el("button", { type: "button", className: "nw-notice__dismiss" }, [icon("close", { size: 16 })]);
	dismissButton.setAttribute("aria-label", "Dismiss");
	const actionButton = action ? el("button", { type: "button", className: "nw-link nw-notice__action" }, [action.label]) : undefined;

	const node = el("div", { className: cx("nw-notice", "nw-root", `nw-notice--${tone}`), role: tone === "error" ? "alert" : "status" }, [
		el("span", { className: "nw-notice__icon" }, [icon(TONE_ICON[tone], { size: 20 })]),
		el("div", { className: "nw-notice__text" }, [
			el("div", { className: "nw-notice__title" }, [title]),
			...(message ? [el("div", { className: "nw-notice__message" }, [message])] : []),
			...(actionButton ? [actionButton] : []),
		]),
		dismissButton,
	]);

	let timer: ReturnType<typeof setTimeout> | undefined;
	let hovered = false;
	const handle: NoticeHandle = {
		el: node,
		dismiss: () => {
			clearTimeout(timer);
			if (!node.isConnected) {
				return;
			}
			node.remove();
			if (current === handle) {
				current = undefined;
			}
			onDismiss?.();
		},
	};

	const stopTimer = () => clearTimeout(timer);
	const startTimer = () => {
		stopTimer();
		if (!persistent) {
			timer = setTimeout(handle.dismiss, autoHideMs);
		}
	};
	const settle = () => {
		if (!(hovered || node.contains(document.activeElement))) {
			startTimer();
		}
	};

	dismissButton.addEventListener("click", handle.dismiss);
	actionButton?.addEventListener("click", () => {
		action?.onClick();
		handle.dismiss();
	});
	node.addEventListener("mouseenter", () => {
		hovered = true;
		stopTimer();
	});
	node.addEventListener("mouseleave", () => {
		hovered = false;
		settle();
	});
	node.addEventListener("focusin", stopTimer);
	node.addEventListener("focusout", () => setTimeout(settle, 0));

	document.body.append(node);
	startTimer();
	current = handle;
	return handle;
};
