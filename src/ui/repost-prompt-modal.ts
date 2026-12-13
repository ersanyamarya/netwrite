import type { RepostPromptOptions } from "../lib";
import { RepostPromptOptionsSchema } from "../lib";
import { dialogForm, openDialog, postPreview } from "../ui-kit";
import { composeFooter, hasText, instructionsFields, lengthGroup, PROMPT_FOOTER_HINT, submitIfValid, toneGroup, yourTakeField } from "./compose-fields";

type RepostPromptModalArgs = {
	readonly postText: string;
	/** `reopen` brings this form back, as the user left it. */
	readonly onSubmit: (options: RepostPromptOptions, reopen: () => void) => void;
};

/**
 * Opens the dialog that captures inputs for the LinkedIn repost-with-thoughts prompt.
 */
export const createRepostPromptModal = (args: RepostPromptModalArgs): void => {
	const { postText, onSubmit } = args;

	const yourTake = yourTakeField("This shapes the caption most", "Why are you sharing this? What should your network take from it?");
	const tone = toneGroup();
	const length = lengthGroup("Word limit for the caption");
	const instructions = instructionsFields("caption", "e.g. tag the author's point about pricing, keep it to one paragraph");

	const form = dialogForm(
		[postPreview({ text: postText, label: "The post you're reposting" }), yourTake.el, tone.el, length.el, instructions.factCheckEl, instructions.extraEl],
		(event) => {
			event.preventDefault();

			const options: RepostPromptOptions = {
				postText,
				yourThoughts: yourTake.input.value.trim(),
				emotion: tone.getValue(),
				maxLengthWords: length.getWords(),
				factCheck: instructions.isFactCheckOn(),
				extraInstructions: instructions.getExtraInstructions(),
			};

			submitIfValid(RepostPromptOptionsSchema, options, (data) => {
				dialog.hide();
				onSubmit(data, dialog.show);
			});
		}
	);
	form.classList.add("nw-compose");

	const footer = composeFooter({ hint: PROMPT_FOOTER_HINT, submitLabel: "Generate prompt", onCancel: () => dialog.requestClose(), formId: form.id });
	const dialog = openDialog({
		title: "Repost with your thoughts",
		body: [form],
		footer: footer.el,
		isDirty: () => hasText(yourTake.input, instructions.extraInput),
		initialFocus: () => yourTake.input,
	});
};
