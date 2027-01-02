/**
 * Form pieces shared by the prompt dialogs that write about a post, a profile or a thread: "your take",
 * tone and length choices, the fact-check switch, extra instructions and the footer. Built on the UI kit.
 */

import type { Emotion } from "../lib";
import { ALLOWED_EMOTIONS } from "../lib";
import type { Schema } from "../lib/validate";
import { button, dialogFooter, field, pillGroup, segmented, showNotice, textArea, toggleSwitch } from "../ui-kit";

const DEFAULT_EMOTION: Emotion = "thoughtful";

/** How many tones show before "More tones". At most four choices at once keeps the decision light. */
export const VISIBLE_TONES = 4;

// Word limits offered as one segmented choice; "any" means no limit.
const LENGTH_OPTIONS = [
	{ value: "any", label: "No limit" },
	{ value: "25", label: "Short · 25 words" },
	{ value: "50", label: "Medium · 50 words" },
	{ value: "100", label: "Long · 100 words" },
] as const;
type LengthOption = (typeof LENGTH_OPTIONS)[number]["value"];

const toEmotionLabel = (emotion: string): string => emotion.charAt(0).toUpperCase() + emotion.slice(1);

/** The highlighted field for the user's own input, which shapes the generated text most. "Your take" unless `label` says otherwise. */
export const yourTakeField = (hint: string, placeholder: string, label = "Your take"): { el: HTMLDivElement; input: HTMLTextAreaElement } => {
	const input = textArea({ rows: 4, placeholder, emphasis: true });
	return { el: field({ label, control: input, hint }).el, input };
};

/** Tone choices; the first four show and the rest sit behind "More tones". */
export const toneGroup = () =>
	pillGroup<Emotion>({
		legend: "Tone",
		options: ALLOWED_EMOTIONS.map((emotion) => ({ value: emotion, label: toEmotionLabel(emotion) })),
		value: DEFAULT_EMOTION,
		hint: "How it should come across",
		visibleCount: VISIBLE_TONES,
		moreLabel: "More tones",
	});

/** Word-limit choice; `getWords()` is undefined for "No limit". */
export const lengthGroup = (hint: string) => {
	const group = segmented<LengthOption>({ legend: "Length", options: LENGTH_OPTIONS, value: "any", hint });
	return {
		el: group.el,
		getWords: (): number | undefined => {
			const value = group.getValue();
			return value === "any" ? undefined : Number.parseInt(value, 10);
		},
	};
};

/** The optional "Extra instructions" box. */
export const extraInstructionsField = (placeholder: string): { el: HTMLDivElement; input: HTMLTextAreaElement } => {
	const input = textArea({ rows: 2, placeholder });
	return { el: field({ label: "Extra instructions (optional)", control: input }).el, input };
};

/**
 * Fact-check switch (on by default) plus the optional extra-instructions box.
 * The prompt builders turn `isFactCheckOn()` into the fact-check section.
 */
export const instructionsFields = (subject: string, placeholder: string) => {
	const factCheck = toggleSwitch({
		title: "Ask for a quick fact check",
		description: `Asks the AI to double-check claims before it writes the ${subject}`,
		checked: true,
	});
	const extra = extraInstructionsField(placeholder);

	return {
		factCheckEl: factCheck.el,
		extraEl: extra.el,
		extraInput: extra.input,
		isFactCheckOn: (): boolean => factCheck.isOn(),
		getExtraInstructions: (): string | undefined => extra.input.value.trim() || undefined,
	};
};

/**
 * Validates the form options against `schema`. On success passes the parsed data to `onValid`;
 * otherwise logs the issues and shows a notice. Returns whether it succeeded.
 */
export const submitIfValid = <T>(schema: Schema<T>, options: T, onValid: (data: T) => void): boolean => {
	const parsed = schema.safeParse(options);
	if (!parsed.success) {
		console.warn("Netwrite prompt input validation failed:", parsed.error.issues);
		showNotice({
			title: "Some inputs need a look",
			message: "Check your take and the options, then generate the prompt again.",
			tone: "error",
			persistent: false,
		});
		return false;
	}
	onValid(parsed.data);
	return true;
};

/** True when any of the text fields has something typed in it: the signal that closing would lose work. */
export const hasText = (...inputs: readonly (HTMLTextAreaElement | HTMLInputElement)[]): boolean => inputs.some((input) => input.value.trim() !== "");

type ComposeFooterOptions = {
	hint: string;
	submitLabel: string;
	onCancel: () => void;
	/** Id of the form the submit button belongs to (it sits in the footer, outside the form). */
	formId: string;
};

/** Footer with a short hint on the left and Cancel and submit on the right. */
export const composeFooter = ({ hint, submitLabel, onCancel, formId }: ComposeFooterOptions) =>
	dialogFooter({
		hint,
		actions: [button({ text: "Cancel", onClick: onCancel }), button({ text: submitLabel, variant: "primary", type: "submit", form: formId })],
	});

/** The hint every "generate a prompt" form shows. */
export const PROMPT_FOOTER_HINT = "You can edit the prompt before you use it.";
