import { el } from "../dom";
import { button } from "../primitives/button";

type ConfirmBarOptions = {
	message: string;
	confirmLabel?: string;
	cancelLabel?: string;
	onConfirm: () => void;
	onCancel: () => void;
};

export type ConfirmBar = { el: HTMLElement; focusCancel: () => void };

/**
 * An inline "Are you sure?" bar, used instead of a blocking browser prompt. The safe choice (cancel) takes
 * focus, Escape cancels, and the confirming button is drawn as a danger action.
 */
export const confirmBar = ({ message, confirmLabel = "Discard", cancelLabel = "Keep editing", onConfirm, onCancel }: ConfirmBarOptions): ConfirmBar => {
	const cancel = button({ text: cancelLabel, size: "sm", onClick: onCancel });
	const confirm = button({ text: confirmLabel, variant: "danger", size: "sm", onClick: onConfirm });
	const root = el("div", { className: "nw-confirm", role: "group" }, [
		el("span", { className: "nw-confirm__text" }, [message]),
		el("div", { className: "nw-confirm__actions" }, [cancel, confirm]),
	]);
	root.setAttribute("aria-label", message);
	root.addEventListener("keydown", (event) => {
		if (event.key !== "Escape") {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		onCancel();
	});
	return { el: root, focusCancel: () => cancel.focus() };
};
