import { DOM, normalizeWhitespace, visibleText } from "../../lib";

const isOnMessagingThreadRoute = (): boolean => window.location.pathname.startsWith("/messaging/thread/");

/**
 * True when `editor` writes a message: on the Messaging page, or inside a chat pop-up. A comment box on a
 * page that merely has a chat open is not one.
 */
export const isMessagingEditor = (editor: Element): boolean => isOnMessagingThreadRoute() || editor.closest(DOM.SELECTORS.MESSAGING_EDITOR_SCOPE) !== null;

/** The conversation `editor` belongs to, so the right one is read when several chats are open. */
const findThreadContainer = (editor: Element): Element | null =>
	editor.closest(DOM.SELECTORS.MESSAGING_CONVERSATION) ?? document.querySelector(DOM.SELECTORS.MESSAGING_THREAD_CONTAINER);

/**
 * Extracts the sender name from a messaging thread.
 * Returns the name of the other participant.
 */
export const extractSenderName = (editor: Element): string => {
	const threadContainer = findThreadContainer(editor);
	if (!threadContainer) {
		return "";
	}

	const partnerHeading = threadContainer.querySelector(DOM.SELECTORS.MESSAGING_THREAD_PARTNER_NAME);
	const partnerName = normalizeWhitespace(partnerHeading?.textContent);
	if (partnerName) {
		return partnerName;
	}

	const fallbackHeading = threadContainer.querySelector("h2");
	return normalizeWhitespace(fallbackHeading?.textContent);
};

/** The sender named on this message, or `previous`: LinkedIn names only the first of several messages in a row. */
const extractMessageSenderName = (messageEvent: Element, previous: string): string => {
	const senderLinks = Array.from(messageEvent.querySelectorAll(DOM.SELECTORS.MESSAGING_SENDER_NAME));

	// Fallback: if LinkedIn changes the meta markup, try a broader search but avoid @mention links
	// inside the message body.
	const fallbackLinks =
		senderLinks.length || previous ? [] : Array.from(messageEvent.querySelectorAll("a[href*='/in/']")).filter((a) => a.closest("p") === null);

	const linksToConsider = senderLinks.length > 0 ? senderLinks : fallbackLinks;

	const candidates = linksToConsider
		// biome-ignore lint/performance/useTopLevelRegex: <-- acceptable here -->
		.map((a) => normalizeWhitespace(a.textContent).replace(/^@/u, ""))
		.filter((text) => text.length > 0)
		.filter((text) => !text.toLowerCase().startsWith("view "));

	// biome-ignore lint/style/useAtIndex: <-- prefer at() here but TS target is ES2020 -->
	const last = candidates.length > 0 ? candidates[candidates.length - 1] : undefined;
	return last ?? (previous || "Unknown");
};

const extractMessageText = (messageEvent: Element): string =>
	Array.from(messageEvent.querySelectorAll("p"))
		.map(visibleText)
		.filter((text) => text.length > 0)
		.join("\n");

type ThreadMessage = { sender: string; text: string };

const LAST_MESSAGES = 3;

const extractLastMessages = (editor: Element): readonly ThreadMessage[] => {
	const messageList = findThreadContainer(editor)?.querySelector(DOM.SELECTORS.MESSAGING_MESSAGE_LIST);
	const messages: ThreadMessage[] = [];
	let sender = "";
	for (const event of messageList?.querySelectorAll(DOM.SELECTORS.MESSAGING_MESSAGE_EVENT) ?? []) {
		const text = extractMessageText(event);
		if (text) {
			sender = extractMessageSenderName(event, sender);
			messages.push({ sender, text });
		}
	}
	return messages.slice(-LAST_MESSAGES);
};

/**
 * Extracts the other person's name and the last 3 messages of the conversation `editor` belongs to.
 */
export const extractMessagingThreadDetails = (editor: Element): { senderName: string; messages: readonly ThreadMessage[] } => ({
	senderName: extractSenderName(editor),
	messages: extractLastMessages(editor),
});
