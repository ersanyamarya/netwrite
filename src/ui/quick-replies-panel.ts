/**
 * Quick replies: a popover of preset reply chips above a messaging composer. Built on the kit's
 * popover (portaled to <body>, fixed position, so chat pop-ups can't clip it) and chips. Four presets
 * show at first and the rest sit behind "More replies"; hovering or focusing a chip previews it, and
 * choosing one puts it in the message box. Nothing is sent.
 */
import { UI } from "../lib/constants";
import { normalizeWhitespace } from "../lib/text";
import { chip, el, link, openPopover } from "../ui-kit";
import type { MessageReplyPreset } from "./message-reply-modal";
import { applyMessageTemplate, MESSAGE_REPLY_PRESETS } from "./message-reply-modal";

const PREFIX = "nw-quick-replies";
const MAX_WIDTH = 440;
const MIN_WIDTH = 260;
// Below this width the preview is dropped so the panel stays short inside chat pop-ups.
const COMPACT_WIDTH = 360;
const GAP = 8;
const VISIBLE_PRESETS = 4;

type QuickRepliesPanelArgs = {
	readonly button: HTMLButtonElement;
	readonly editor: HTMLElement;
	readonly getRecipientName: () => string;
	/** The user's own name for sign-offs; presets end with no signature when it is empty. */
	readonly getSignerName: () => string;
	readonly onInsert: (text: string) => void;
	readonly onMoreOptions: () => void;
};

export type QuickRepliesPanel = {
	readonly toggle: () => void;
	readonly close: () => void;
};

export const createQuickRepliesPanel = (args: QuickRepliesPanelArgs): QuickRepliesPanel => {
	const { button, editor, getRecipientName, getSignerName, onInsert, onMoreOptions } = args;

	let recipientName = "";

	const recipientLabel = el("span", { className: `${PREFIX}__recipient` });
	const previewText = el("div", { className: `${PREFIX}__preview-text` });

	const chips = MESSAGE_REPLY_PRESETS.map((preset) => {
		const node = chip({
			text: preset.label,
			onClick: () => {
				onInsert(applyMessageTemplate(preset.template, recipientName, getSignerName()));
				popover.close({ restoreFocus: false });
			},
		});
		node.classList.add(`${PREFIX}__chip`);
		node.addEventListener("mouseenter", () => peek(preset));
		node.addEventListener("focus", () => peek(preset));
		return { preset, node };
	});

	const chipRow = el(
		"div",
		{ className: `${PREFIX}__chips` },
		chips.slice(0, VISIBLE_PRESETS).map((c) => c.node)
	);
	const hidden = chips.slice(VISIBLE_PRESETS);
	if (hidden.length > 0) {
		const more = link(`More replies (${hidden.length})`, () => {
			chipRow.append(...hidden.map((c) => c.node));
			more.remove();
			hidden[0]?.node.focus();
		});
		more.classList.add(`${PREFIX}__show-more`);
		chipRow.append(more);
	}

	const moreOptions = el("button", { type: "button", className: `${PREFIX}__more` }, [
		el("span", { className: `${PREFIX}__more-title` }, ["More options"]),
		el("span", { className: `${PREFIX}__more-hint` }, ["Edit a preset, or generate a prompt with tone and length"]),
	]);
	moreOptions.addEventListener("click", () => {
		popover.close({ restoreFocus: false });
		onMoreOptions();
	});

	const closeOnInput = () => popover.close({ restoreFocus: false });

	const popover = openPopover({
		trigger: button,
		label: "Quick replies",
		className: PREFIX,
		minWidth: MIN_WIDTH,
		maxWidth: MAX_WIDTH,
		gap: GAP,
		boundsFor: () => editor.closest("form") ?? editor.parentElement ?? editor,
		content: [
			el("div", { className: `${PREFIX}__header` }, [el("span", { className: `${PREFIX}__title` }, ["Quick replies"]), recipientLabel]),
			chipRow,
			el("div", { className: `${PREFIX}__preview` }, [el("div", { className: `${PREFIX}__preview-label` }, ["Preview · choose to insert"]), previewText]),
			moreOptions,
		],
		onPosition: ({ width }) => popover.el.classList.toggle(`${PREFIX}--compact`, width < COMPACT_WIDTH),
		onOpen: () => {
			button.classList.add("nw-idea-button--active");
			editor.addEventListener("input", closeOnInput, { once: true });
		},
		onClose: () => {
			button.classList.remove("nw-idea-button--active");
			editor.removeEventListener("input", closeOnInput);
		},
	});
	popover.el.classList.add(UI.CLASSES.ROOT);

	function peek(preset: MessageReplyPreset) {
		// One flowing line: the template's blank lines would waste the clamped preview's space.
		previewText.textContent = normalizeWhitespace(applyMessageTemplate(preset.template, recipientName, getSignerName()));
		for (const c of chips) {
			c.node.classList.toggle("is-active", c.preset.id === preset.id);
		}
	}

	const open = () => {
		recipientName = getRecipientName();
		recipientLabel.textContent = recipientName ? `to ${recipientName}` : "";
		const [first] = MESSAGE_REPLY_PRESETS;
		if (first) {
			peek(first);
		}
		popover.open();
	};

	return { toggle: () => (popover.isOpen() ? popover.close() : open()), close: () => popover.close({ restoreFocus: false }) };
};
