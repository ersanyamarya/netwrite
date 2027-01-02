import { afterEach, describe, expect, test } from "bun:test";
import { extractMessagingThreadDetails, extractPostDetails, extractSenderName, isMessagingEditor } from "../../src/content-scripts/extract";
import { visibleText } from "../../src/lib";

afterEach(() => {
	document.body.innerHTML = "";
});

const message = (sender: string, text: string) =>
	`<li class="msg-s-message-list__event">${sender ? `<div class="msg-s-message-group__meta"><a href="/in/x">${sender}</a></div>` : ""}<p>${text}</p></li>`;

const chat = (id: string, name: string, messages: string) =>
	`<div class="msg-thread" id="${id}"><a class="msg-thread__link-to-profile"><h2>${name}</h2></a>
	<ul class="msg-s-message-list-content">${messages}</ul><form class="msg-form"><div class="editor"></div></form></div>`;

const post =
	'<div role="listitem"><div data-view-name="feed-commentary"><p data-testid="expandable-text-box">One<br>Two … more</p></div><div class="editor"></div></div>';

const editorIn = (scope: string) => document.querySelector(`${scope} .editor`) as Element;

describe("with a post and two chats open", () => {
	const render = () => {
		document.body.innerHTML =
			post +
			chat("grace", "Grace Hopper", message("Grace Hopper", "private to Grace")) +
			chat(
				"alan",
				"Alan Turing",
				message("Alan Turing", "first") + message("Alan Turing", "second") + message("", "third") + message("Ada Lovelace", "fourth") + message("", "fifth")
			);
	};

	test("the post's comment box is not a message box; the chats' editors are", () => {
		render();
		expect(isMessagingEditor(editorIn('[role="listitem"]'))).toBe(false);
		expect(isMessagingEditor(editorIn("#grace"))).toBe(true);
		expect(isMessagingEditor(editorIn("#alan"))).toBe(true);
	});

	test("reads the chat the editor is in, never another one", () => {
		render();
		const details = extractMessagingThreadDetails(editorIn("#alan"));
		expect(details.senderName).toBe("Alan Turing");
		expect(JSON.stringify(details)).not.toContain("private to Grace");
		expect(extractSenderName(editorIn("#grace"))).toBe("Grace Hopper");
	});

	test("a message with no name belongs to the sender above it", () => {
		render();
		expect(extractMessagingThreadDetails(editorIn("#alan")).messages).toEqual([
			{ sender: "Alan Turing", text: "third" },
			{ sender: "Ada Lovelace", text: "fourth" },
			{ sender: "Ada Lovelace", text: "fifth" },
		]);
	});

	test("the post keeps its line breaks and loses the more toggle", () => {
		render();
		// happy-dom's innerText ignores <br>, so stand in for what Chrome returns.
		Object.defineProperty(document.querySelector('[data-testid="expandable-text-box"]'), "innerText", { value: "One\nTwo … more" });
		expect(extractPostDetails(editorIn('[role="listitem"]')).postText).toBe("One\nTwo");
	});
});

describe("visibleText", () => {
	test("reads innerText, tidies each line and keeps at most one blank line", () => {
		expect(visibleText({ innerText: " Staff   Engineer \n\n\n\nAcme " } as HTMLElement)).toBe("Staff Engineer\n\nAcme");
		expect(visibleText(null)).toBe("");
	});
});
