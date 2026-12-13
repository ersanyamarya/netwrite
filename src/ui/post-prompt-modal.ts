import type { CommentPromptOptions } from "../lib";
import { CommentPromptOptionsSchema } from "../lib";
import { checkboxList, dialogForm, openDialog, postPreview } from "../ui-kit";
import { composeFooter, hasText, instructionsFields, lengthGroup, PROMPT_FOOTER_HINT, submitIfValid, toneGroup, yourTakeField } from "./compose-fields";

type CommentPromptModalArgs = {
	readonly postText: string;
	/** The comment being answered, when the editor is a reply box. Switches the form to reply wording. */
	readonly replyTo?: string;
	readonly comments: readonly string[];
	/** `reopen` brings this form back, as the user left it. */
	readonly onSubmit: (options: CommentPromptOptions, reopen: () => void) => void;
};

/**
 * Opens the dialog that captures inputs for the LinkedIn comment prompt.
 */
export const createPostCommentPromptModal = (args: CommentPromptModalArgs): void => {
	const { postText, replyTo, comments, onSubmit } = args;
	const subject = replyTo ? "reply" : "comment";

	const yourTake = yourTakeField(
		`This shapes the ${subject} most`,
		replyTo ? "What do you want to say back? Answer them, add detail, push back…" : "What do you think? Agree, push back, add an example from your own work…"
	);
	const tone = toneGroup();
	const length = lengthGroup(`Word limit for the ${subject}`);
	const commentsList = checkboxList({
		legend: "Comments to reference",
		items: comments.filter((comment) => comment !== replyTo),
	});
	const instructions = instructionsFields(subject, "e.g. mention our pilot results, avoid hashtags");

	const form = dialogForm(
		[
			postPreview({ text: postText }),
			...(replyTo ? [postPreview({ text: replyTo, label: "The comment you're replying to", expandLabel: "Show full comment" })] : []),
			yourTake.el,
			tone.el,
			length.el,
			commentsList.el,
			instructions.factCheckEl,
			instructions.extraEl,
		],
		(event) => {
			event.preventDefault();

			const options: CommentPromptOptions = {
				postText,
				replyTo,
				selectedComments: commentsList.getSelected(),
				yourThoughts: yourTake.input.value.trim(),
				emotion: tone.getValue(),
				maxLengthWords: length.getWords(),
				factCheck: instructions.isFactCheckOn(),
				extraInstructions: instructions.getExtraInstructions(),
			};

			// Hide before handing over: only one dialog can be on the page, and the next one needs the room.
			submitIfValid(CommentPromptOptionsSchema, options, (data) => {
				dialog.hide();
				onSubmit(data, dialog.show);
			});
		}
	);
	form.classList.add("nw-compose");

	const footer = composeFooter({ hint: PROMPT_FOOTER_HINT, submitLabel: "Generate prompt", onCancel: () => dialog.requestClose(), formId: form.id });
	const dialog = openDialog({
		title: replyTo ? "Reply to this comment" : "Comment on this post",
		body: [form],
		footer: footer.el,
		isDirty: () => hasText(yourTake.input, instructions.extraInput),
		initialFocus: () => yourTake.input,
	});
};
