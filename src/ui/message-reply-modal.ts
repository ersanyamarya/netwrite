import type { Formality, Intent, Length, Messages, Tone } from "../lib";
import { ALLOWED_FORMALITIES, ALLOWED_INTENTS, ALLOWED_LENGTHS, ALLOWED_TONES, applySignature, normalizeWhitespace } from "../lib";
import type { MessagePromptOptions } from "../prompt";
import type { SelectOption } from "../ui-kit";
import {
	button,
	dialogFooter,
	dialogForm,
	el,
	field,
	fieldRow,
	openDialog,
	pillGroup,
	segmented,
	select,
	setButtonText,
	setSelectOptions,
	textArea,
	toggleSwitch,
} from "../ui-kit";
import { hasText, yourTakeField } from "./compose-fields";

type MessageReplyMode = "preset" | "prompt";

export type MessageReplyPreset = {
	readonly id: string;
	readonly label: string;
	readonly template: string;
};

type MessageReplyModalResult = {
	readonly mode: MessageReplyMode;
	readonly text: string;
};

type MessageReplyModalArgs = {
	readonly data: Messages;
	/** The user's own name for sign-offs; presets end with no signature when it is empty. */
	readonly signerName: string;
	readonly buildPrompt: (data: Messages, options: MessagePromptOptions) => string;
	/** `reopen` brings this form back, as the user left it (used after a prompt, not a preset). */
	readonly onSubmit: (result: MessageReplyModalResult, reopen: () => void) => void;
};

// Sign-offs are tokens resolved from the user's own name by `applySignature`; with no name they are left out.
const SIGNATURE_REGARDS = "{signoff:regards}";
const SIGNATURE_BEST = "{signoff:best}";

export const MESSAGE_REPLY_PRESETS: readonly MessageReplyPreset[] = [
	{
		id: "nohelp",
		label: "No help needed",
		template: `Hi {name},\n\nThanks for reaching out. I don't need this right now, but I'll keep your info handy if that changes.\n\n${SIGNATURE_REGARDS}`,
	},
	{
		id: "nohire",
		label: "Not hiring",
		template: `Hi {name},\n\nAppreciate you thinking of us. We're not hiring at the moment, but I'll reach out the second that shifts.\n\n${SIGNATURE_REGARDS}`,
	},
	{
		id: "connect",
		label: "Happy to connect",
		template: `Hi {name},\n\nGood to connect. Looking forward to seeing what you're up to.\n\n${SIGNATURE_REGARDS}`,
	},
	{
		id: "reject",
		label: "Not seeking opportunities",
		template: `Hi {name},\n\nThanks for the note. I'm not looking right now, but I'll keep you in mind if that changes.\n\n${SIGNATURE_REGARDS}`,
	},
	{
		id: "notyet",
		label: "Not yet",
		template: `Hi {name},\n\nThanks for your patience. We're heads-down on other priorities right now, so check back in a couple months.\n\n${SIGNATURE_BEST}`,
	},
	{
		id: "nopermanent",
		label: "Polite no, permanently",
		template: `Hi {name},\n\nThanks for thinking of me, but this isn't something I'm looking for. Best of luck.\n\n${SIGNATURE_REGARDS}`,
	},
];

const uniqueNames = (names: readonly string[]): readonly string[] => {
	const seen = new Set<string>();
	return names.filter((name) => {
		const key = normalizeWhitespace(name);
		if (!key || seen.has(key)) {
			return false;
		}
		seen.add(key);
		return true;
	});
};

const collectParticipants = (data: Messages): readonly string[] => {
	const messageNames = data.messages.map((m) => normalizeWhitespace(m.sender)).filter((n) => n.length > 0);
	const senderName = normalizeWhitespace(data.senderName);
	return uniqueNames([...messageNames, senderName].filter((n) => n.length > 0));
};

const NAME_TOKEN = /\{name\}/gu;

/** Fills `{name}` with the recipient and the sign-off tokens with `signerName` (left out when it is empty). */
export const applyMessageTemplate = (template: string, name: string, signerName = ""): string =>
	applySignature(template, signerName).replace(NAME_TOKEN, name || "there");

const TONE_HINT = "How it should feel";
const LENGTH_HINT = "Roughly how long";
const INTENT_HINT = "What the reply is for";
const FORMALITY_HINT = "How formal";

const SUBMIT_LABELS: Record<MessageReplyMode, string> = { preset: "Insert reply", prompt: "Generate prompt" };
const FOOTER_HINTS: Record<MessageReplyMode, string> = {
	preset: "Goes into the message box. Nothing is sent.",
	prompt: "You can edit the prompt before you use it.",
};

/** Tone shows four of its five choices first; the rest sit behind "More tones". */
const VISIBLE_TONES = 4;

const HYPHENS = /-/gu;

// "follow-up" -> "Follow up"
const toOptionLabel = (value: string): string => {
	const words = value.replace(HYPHENS, " ");
	return words.charAt(0).toUpperCase() + words.slice(1);
};

// Plainer wording for an intent that reads as sales jargon.
const INTENT_LABELS: Partial<Record<Intent, string>> = { "qualify-lead": "Check if it's a fit" };

const toOptions = <T extends string>(values: readonly T[], labels: Partial<Record<T, string>> = {}) =>
	values.map((value) => ({ value, label: labels[value] ?? toOptionLabel(value) }));

/** The latest message from `name`, falling back to the latest message in the thread. */
const latestMessageFrom = (data: Messages, name: string) => {
	const fromName = data.messages.filter((m) => normalizeWhitespace(m.sender) === normalizeWhitespace(name));
	return fromName.at(-1) ?? data.messages.at(-1);
};

/** Card showing who you're replying to and what they last said, so the context stays in view. */
const contextCard = () => {
	const avatar = el("div", { className: "nw-reply-context__avatar" });
	avatar.setAttribute("aria-hidden", "true");
	const title = el("div", { className: "nw-reply-context__title" });
	const message = el("div", { className: "nw-reply-context__message" });
	const card = el("div", { className: "nw-reply-context" }, [avatar, el("div", { className: "nw-reply-context__text" }, [title, message])]);

	const update = (data: Messages, recipient: string) => {
		const latest = latestMessageFrom(data, recipient);
		const sender = normalizeWhitespace(latest?.sender) || recipient;
		card.hidden = !latest?.text;
		avatar.textContent = sender.charAt(0).toUpperCase();
		title.textContent = `${sender} wrote`;
		message.textContent = latest?.text ?? "";
	};
	return { el: card, update };
};

/** Who "You are" and "Replying to" start as: you are the participant with your saved name, else the one who isn't the thread's sender. */
const defaultNames = (participants: readonly string[], senderName: string, signerName: string) => {
	const isYou = (name: string) => name !== senderName && name === normalizeWhitespace(signerName);
	const yourName = participants.find(isYou) ?? participants.find((n) => n !== senderName) ?? "";
	const recipient = senderName || (participants.find((n) => n !== yourName) ?? "");
	return { yourName, recipient };
};

/** In a one-person thread there is nothing to choose: only "Replying to" is shown, locked to that person. */
const createNameSelects = (participants: readonly string[], senderName: string, signerName: string) => {
	if (participants.length === 1) {
		const recipientSelect = select(participants, participants[0]);
		recipientSelect.disabled = true;
		return { yourNameSelect: undefined, recipientSelect };
	}
	const { yourName, recipient } = defaultNames(participants, senderName, signerName);
	return {
		yourNameSelect: select(participants, yourName),
		recipientSelect: select(
			participants.filter((n) => n !== yourName),
			recipient
		),
	};
};

const createModeGroup = () =>
	segmented<MessageReplyMode>({
		legend: "Reply type",
		options: [
			{ value: "preset", label: "Preset reply" },
			{ value: "prompt", label: "Generate a prompt" },
		],
		value: "preset",
	});

const createPresetControls = () => {
	const group = pillGroup({
		legend: "Pick a preset",
		options: MESSAGE_REPLY_PRESETS.map((p) => ({ value: p.id, label: p.label })),
		value: MESSAGE_REPLY_PRESETS[0]?.id ?? "",
		visibleCount: 4,
		moreLabel: "More presets",
	});
	const preview = textArea({ rows: 7 });
	const charCount = el("small", { className: "nw-hint" });
	const updateCharCount = () => {
		charCount.textContent = `${preview.value.length} characters · edit freely`;
	};
	preview.addEventListener("input", updateCharCount);
	const previewField = field({ label: "Message", control: preview, meta: charCount });
	const section = el("div", { className: "nw-compose__section" }, [group.el, previewField.el]);
	return { group, preview, section, updateCharCount };
};

const createPromptControls = () => {
	const context = yourTakeField(
		"This shapes the reply most",
		"What do you want to say, and what should the AI know? e.g. I'm interested, but only free after Tuesday",
		"Your context"
	);
	const tone = pillGroup<Tone>({
		legend: "Tone",
		options: toOptions(ALLOWED_TONES),
		value: ALLOWED_TONES[0],
		hint: TONE_HINT,
		visibleCount: VISIBLE_TONES,
		moreLabel: "More tones",
	});
	const length = segmented<Length>({ legend: "Length", options: toOptions(ALLOWED_LENGTHS), value: ALLOWED_LENGTHS[0], hint: LENGTH_HINT });
	const intent = segmented<Intent>({ legend: "Intent", options: toOptions(ALLOWED_INTENTS, INTENT_LABELS), value: ALLOWED_INTENTS[0], hint: INTENT_HINT });
	const formality = segmented<Formality>({ legend: "Formality", options: toOptions(ALLOWED_FORMALITIES), value: "medium", hint: FORMALITY_HINT });
	const cta = toggleSwitch({ title: "Include a call-to-action", description: "Ends the reply with a clear next step" });
	const more = el("details", { className: "nw-disclosure" }, [el("summary", { className: "nw-disclosure__summary" }, ["More options"]), formality.el, cta.el]);
	const section = el("div", { className: "nw-compose__section" }, [context.el, tone.el, length.el, intent.el, more]);
	return { tone, length, intent, formality, cta, contextInput: context.input, section };
};

type PromptControls = ReturnType<typeof createPromptControls>;

const orUndefined = (value: string): string | undefined => normalizeWhitespace(value) || undefined;

const buildPromptOptions = (controls: PromptControls, yourName: string, recipientName: string): MessagePromptOptions => ({
	currentUserName: orUndefined(yourName),
	recipientName: orUndefined(recipientName),
	tone: controls.tone.getValue(),
	length: controls.length.getValue(),
	intent: controls.intent.getValue(),
	formality: controls.formality.getValue(),
	includeCTA: controls.cta.isOn() || undefined,
	yourContext: controls.contextInput.value.trim() || undefined,
});

/** Template text for the preset with this id, or the first preset's. */
const presetTemplate = (id: string): string => (MESSAGE_REPLY_PRESETS.find((p) => p.id === id) ?? MESSAGE_REPLY_PRESETS[0])?.template ?? "";

const toSelectOptions = (names: readonly string[]): SelectOption[] => names.map((name) => ({ value: name, label: name }));

/**
 * Opens a dialog for replying to LinkedIn message threads: either a preset reply inserted into
 * the message box, or a prompt for an LLM built from the user's own context, tone, length, intent and formality.
 */
export const createMessageReplyModal = ({ data, signerName, buildPrompt, onSubmit }: MessageReplyModalArgs): void => {
	const participants = collectParticipants(data);
	const senderName = normalizeWhitespace(data.senderName);
	const { yourNameSelect, recipientSelect } = createNameSelects(participants, senderName, signerName);
	const context = contextCard();
	const modeGroup = createModeGroup();
	const preset = createPresetControls();
	const prompt = createPromptControls();
	/** What the preset box held when it was last filled in, to tell whether the user has edited it since. */
	let presetBaseline = "";

	const submitBtn = button({ text: SUBMIT_LABELS.preset, variant: "primary", type: "submit" });
	const footer = dialogFooter({ hint: FOOTER_HINTS.preset, actions: [button({ text: "Cancel", onClick: () => dialog.requestClose() }), submitBtn] });

	const updateVisibility = () => {
		const mode = modeGroup.getValue();
		preset.section.hidden = mode !== "preset";
		prompt.section.hidden = mode !== "prompt";
		setButtonText(submitBtn, SUBMIT_LABELS[mode]);
		footer.setHint(FOOTER_HINTS[mode]);
	};

	// Picking a preset replaces whatever was typed in the message box.
	const updatePreview = () => {
		preset.preview.value = applyMessageTemplate(presetTemplate(preset.group.getValue()), recipientSelect.value, signerName);
		presetBaseline = preset.preview.value;
		preset.updateCharCount();
	};

	const updateRecipient = () => {
		context.update(data, recipientSelect.value || senderName);
		updatePreview();
	};

	yourNameSelect?.addEventListener("change", () => {
		const available = participants.filter((n) => n !== yourNameSelect.value);
		setSelectOptions(recipientSelect, toSelectOptions(available), available[0] ?? "");
		updateRecipient();
	});
	recipientSelect.addEventListener("change", updateRecipient);
	preset.group.el.addEventListener("change", updatePreview);
	modeGroup.el.addEventListener("change", updateVisibility);

	const nameFields = yourNameSelect
		? fieldRow(field({ label: "You are", control: yourNameSelect }).el, field({ label: "Replying to", control: recipientSelect }).el)
		: field({ label: "Replying to", control: recipientSelect }).el;

	const form = dialogForm([context.el, nameFields, modeGroup.el, preset.section, prompt.section], (event) => {
		event.preventDefault();

		if (modeGroup.getValue() === "preset") {
			// The reply goes into the message box and the dialog is done.
			const text = preset.preview.value.trim();
			dialog.close();
			onSubmit({ mode: "preset", text }, dialog.show);
			return;
		}

		const options = buildPromptOptions(prompt, yourNameSelect?.value ?? "", recipientSelect.value || senderName);
		// Hide before handing over: only one dialog can be on the page, and the prompt window needs the room.
		dialog.hide();
		onSubmit({ mode: "prompt", text: buildPrompt(data, options) }, dialog.show);
	});
	form.classList.add("nw-compose");
	submitBtn.setAttribute("form", form.id);

	updateRecipient();
	updateVisibility();

	const dialog = openDialog({
		title: "Reply to message",
		body: [form],
		footer: footer.el,
		isDirty: () => preset.preview.value !== presetBaseline || hasText(prompt.contextInput),
		initialFocus: () => preset.group.el.querySelector<HTMLElement>("input:checked"),
	});
};
