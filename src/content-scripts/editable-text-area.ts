import type { CommentPromptOptions, RepostPromptOptions } from "../lib";
import {
	countWords,
	DOM,
	ensureEnterToSend,
	loadSignerName,
	loadVoiceSamples,
	MessagesSchema,
	PostCommentsSchema,
	RepostSchema,
	setEditableText,
	UI,
} from "../lib";
import { startHostTheme } from "../lib/host-theme";
import { buildLinkedInCommentPrompt, buildLinkedInRepostPrompt, buildMessagesPrompt } from "../prompt";
import {
	createIdeaButton,
	createMessageReplyModal,
	createPostCommentPromptModal,
	createQuickRepliesPanel,
	createRepostPromptModal,
	createTextModal,
	type QuickRepliesPanel,
} from "../ui";
import { showNotice } from "../ui-kit";
import {
	extractMessagingThreadDetails,
	extractPostContent,
	extractPostDetails,
	extractReplyTarget,
	extractSenderName,
	findReactionsCountAnchors,
	isMessagingThread,
	readSignedInName,
} from "./extract";

startHostTheme();

// LinkedIn rejects comments longer than this.
const COMMENT_MAX_CHARS = 1250;

/** Median length in words of the visible comments, or undefined when there are too few to compare against. */
const typicalWordCount = (comments: readonly string[]): number | undefined => {
	const MIN_COMMENTS = 3;
	if (comments.length < MIN_COMMENTS) return;
	const sorted = comments.map(countWords).sort((a, b) => a - b);
	return sorted[Math.floor(sorted.length / 2)];
};

/** The name for message sign-offs: the one saved in the options, else the signed-in LinkedIn name, else none (no signature). */
const resolveSignerName = async (): Promise<string> => (await loadSignerName()) || readSignedInName() || "";

const observer = new MutationObserver(() => {
	for (const editableTextArea of Array.from(document.querySelectorAll(DOM.SELECTORS.EDITABLE_COMMENT_BOX)).filter(
		(editableTextArea) => !editableTextArea.hasAttribute(DOM.ATTR.DATA_MUTATED)
	)) {
		editableTextArea.setAttribute(DOM.ATTR.DATA_MUTATED, "true");
		addIdeaButton(editableTextArea);
	}

	for (const anchor of findReactionsCountAnchors()) {
		anchor.setAttribute(DOM.ATTR.DATA_REPOST_IDEA, "true");
		attachRepostIdeaButton(anchor);
	}
});

observer.observe(document.body, { childList: true, subtree: true });

/**
 * Adds comment-row styling and button to the editor row.
 */
const attachButtonToCommentRow = (editableTextArea: Element, button: HTMLButtonElement) => {
	const parent = editableTextArea.parentElement;
	if (!parent) return;

	const actions = document.createElement("div");
	actions.classList.add(UI.CLASSES.QUICK_ACTIONS);
	actions.appendChild(button);
	parent.appendChild(actions);

	parent.classList.add(UI.CLASSES.COMMENT_ROW);
	(editableTextArea as HTMLElement).classList.add(UI.CLASSES.COMMENT_EDITOR);
};

/**
 * Handles idea button clicks for a comment editor.
 * Detects if we're on a messaging thread or a regular post and extracts accordingly.
 */
const openMessagingPromptModal = async (editableTextArea: Element) => {
	const { senderName, messages } = extractMessagingThreadDetails();
	if (!senderName && messages.length === 0) {
		showNotice({ title: "Couldn't read this conversation", message: "Wait for the messages to finish loading, then click the bulb again.", tone: "error" });
		return;
	}

	const parsed = MessagesSchema.safeParse({ senderName, messages });
	if (!parsed.success) {
		console.warn("Netwrite messaging schema validation failed:", {
			issues: parsed.error.issues,
			senderName,
			messages,
		});
		showNotice({
			title: "Couldn't use this conversation's messages",
			message: "Something in them didn't look right. Reload the page and try again.",
			tone: "error",
		});
		return;
	}

	console.log("Netwrite extracted from message:", {
		senderName,
		messages,
	});
	const voiceSamples = await loadVoiceSamples();
	const signerName = await resolveSignerName();
	createMessageReplyModal({
		data: parsed.data,
		signerName,
		buildPrompt: (data, options) => buildMessagesPrompt(data, { ...options, voiceSamples }),
		onSubmit: (result, reopen) => {
			if (result.mode === "preset") {
				setEditableText(editableTextArea, result.text);
				return;
			}
			createTextModal(result.text, "Your reply prompt is ready", undefined, { onBack: reopen, onInsert: (text) => setEditableText(editableTextArea, text) });
		},
	});
};

const openPostPromptModal = async (editableTextArea: Element) => {
	const { postText, comments } = extractPostDetails(editableTextArea);
	if (!postText) {
		showNotice({
			title: "Couldn't read this post",
			message: "LinkedIn may still be loading it. Scroll the post fully into view, then click the bulb again.",
			tone: "error",
		});
		return;
	}

	const parsed = PostCommentsSchema.safeParse({ postText, comments });
	if (!parsed.success) {
		console.warn("Netwrite post schema validation failed:", {
			issues: parsed.error.issues,
			postText,
			comments,
		});
		showNotice({ title: "Couldn't use this post's text", message: "Something in it didn't look right. Reload the page and try again.", tone: "error" });
		return;
	}

	console.log("Netwrite extracted from post:", {
		postText,
		comments,
	});
	const replyTo = extractReplyTarget(editableTextArea);
	const voiceSamples = await loadVoiceSamples();
	createPostCommentPromptModal({
		postText: parsed.data.postText,
		replyTo,
		comments: parsed.data.comments,
		onSubmit: (options: CommentPromptOptions, reopen) => {
			createTextModal(
				buildLinkedInCommentPrompt({ ...options, voiceSamples }),
				replyTo ? "Your reply prompt is ready" : "Your comment prompt is ready",
				undefined,
				{
					onBack: reopen,
					onInsert: (text) => setEditableText(editableTextArea, text),
					maxChars: COMMENT_MAX_CHARS,
					typicalWords: typicalWordCount(parsed.data.comments),
				}
			);
		},
	});
};

const handleIdeaClick = (editableTextArea: Element) => {
	openPostPromptModal(editableTextArea);
};

/**
 * Opens the repost-with-thoughts prompt modal for the feed item that owns `repostButton`.
 */
const openRepostPromptModal = async (repostButton: Element) => {
	const postText = extractPostContent(repostButton);
	if (!postText) {
		showNotice({
			title: "Couldn't read this post",
			message: "LinkedIn may still be loading it. Scroll the post fully into view, then click the bulb again.",
			tone: "error",
		});
		return;
	}

	const parsed = RepostSchema.safeParse({ postText });
	if (!parsed.success) {
		console.warn("Netwrite repost schema validation failed:", {
			issues: parsed.error.issues,
			postText,
		});
		showNotice({ title: "Couldn't use this post's text", message: "Something in it didn't look right. Reload the page and try again.", tone: "error" });
		return;
	}

	console.log("Netwrite extracted for repost:", { postText });
	const voiceSamples = await loadVoiceSamples();
	createRepostPromptModal({
		postText: parsed.data.postText,
		onSubmit: (options: RepostPromptOptions, reopen) => {
			createTextModal(buildLinkedInRepostPrompt({ ...options, voiceSamples }), "Your repost prompt is ready", undefined, { onBack: reopen });
		},
	});
};

/**
 * Adds a "repost with your thoughts" idea button right after the post's reaction count.
 */
const attachRepostIdeaButton = (anchor: Element) => {
	if (!(anchor instanceof HTMLElement)) return;

	const button = createIdeaButton(() => openRepostPromptModal(anchor), UI.TEXT.REPOST_IDEA_BUTTON);
	const actions = document.createElement("div");
	actions.classList.add(UI.CLASSES.QUICK_ACTIONS);
	actions.appendChild(button);
	anchor.insertAdjacentElement("afterend", actions);
};

/**
 * Adds a idea button next to the comment editor. In messaging (the Messaging page and chat
 * pop-ups) it opens the quick-replies panel; elsewhere it starts the comment prompt flow.
 */
const addIdeaButton = (editableTextArea: Element) => {
	const isMessaging = isMessagingThread();
	let quickReplies: QuickRepliesPanel | undefined;
	let signerName = "";

	const button = createIdeaButton(
		async () => {
			if (quickReplies) {
				// Read fresh each time, so a name saved in the options applies without reloading the page.
				signerName = await resolveSignerName();
				quickReplies.toggle();
				return;
			}
			handleIdeaClick(editableTextArea);
		},
		isMessaging ? UI.TEXT.QUICK_REPLIES_BUTTON : undefined,
		"idea",
		isMessaging ? UI.TEXT.QUICK_REPLIES_BUTTON : undefined
	);

	if (isMessaging) {
		ensureEnterToSend(editableTextArea as HTMLElement);
		quickReplies = createQuickRepliesPanel({
			button,
			editor: editableTextArea as HTMLElement,
			getRecipientName: () => extractSenderName(editableTextArea),
			getSignerName: () => signerName,
			onInsert: (text) => setEditableText(editableTextArea, text),
			onMoreOptions: () => openMessagingPromptModal(editableTextArea),
		});
	}

	attachButtonToCommentRow(editableTextArea, button);
};
