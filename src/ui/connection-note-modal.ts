import type { ConnectionNotePromptOptions, Profile } from "../lib";
import { CONNECTION_NOTE_LIMITS, ConnectionNotePromptOptionsSchema } from "../lib";
import { dialogForm, openDialog, postPreview, segmented } from "../ui-kit";
import { composeFooter, extraInstructionsField, hasText, PROMPT_FOOTER_HINT, submitIfValid, toneGroup, yourTakeField } from "./compose-fields";

type ConnectionNoteModalArgs = {
	readonly profile: Profile;
	/** `reopen` brings this form back, as the user left it. */
	readonly onSubmit: (options: ConnectionNotePromptOptions, reopen: () => void) => void;
};

const LIMIT_LABELS: Record<(typeof CONNECTION_NOTE_LIMITS)[number], string> = { 200: "200 characters · free", 300: "300 characters · Premium" };
const DEFAULT_LIMIT = "200";

const profileSummary = ({ name, headline, location }: Profile): string => [name, headline, location].filter(Boolean).join("\n");

/**
 * Opens the dialog that captures inputs for a connection-request note. The note has a hard
 * character limit, so the form asks which one applies to the sender's account.
 */
export const createConnectionNoteModal = (args: ConnectionNoteModalArgs): void => {
	const { profile, onSubmit } = args;

	const yourTake = yourTakeField("This shapes the note most", "Why do you want to connect? A shared interest, something they posted, a mutual contact…");
	const tone = toneGroup();
	const limit = segmented({
		legend: "Length",
		options: CONNECTION_NOTE_LIMITS.map((chars) => ({ value: String(chars), label: LIMIT_LABELS[chars] })),
		value: DEFAULT_LIMIT,
		hint: "LinkedIn's character limit for your account",
	});
	const extra = extraInstructionsField("e.g. mention we both spoke at the same meetup");

	const form = dialogForm(
		[
			postPreview({ text: profileSummary(profile), label: "Connecting with", expandLabel: "Show more", collapseLabel: "Show less" }),
			yourTake.el,
			tone.el,
			limit.el,
			extra.el,
		],
		(event) => {
			event.preventDefault();

			const options: ConnectionNotePromptOptions = {
				profile,
				yourThoughts: yourTake.input.value.trim(),
				emotion: tone.getValue(),
				maxChars: Number.parseInt(limit.getValue(), 10),
				extraInstructions: extra.input.value.trim() || undefined,
			};

			submitIfValid(ConnectionNotePromptOptionsSchema, options, (data) => {
				dialog.hide();
				onSubmit(data, dialog.show);
			});
		}
	);
	form.classList.add("nw-compose");

	const footer = composeFooter({ hint: PROMPT_FOOTER_HINT, submitLabel: "Generate prompt", onCancel: () => dialog.requestClose(), formId: form.id });
	const dialog = openDialog({
		title: `Connect with ${profile.name || "this person"}`,
		body: [form],
		footer: footer.el,
		isDirty: () => hasText(yourTake.input, extra.input),
		initialFocus: () => yourTake.input,
	});
};
