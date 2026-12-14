import { afterEach, describe, expect, test } from "bun:test";
import type { CommentPromptOptions, ConnectionNotePromptOptions, RepostPromptOptions } from "../../src/lib";
import { lengthGroup, toneGroup, VISIBLE_TONES } from "../../src/ui/compose-fields";
import { createConnectionNoteModal } from "../../src/ui/connection-note-modal";
import { createPostCommentPromptModal } from "../../src/ui/post-prompt-modal";
import { createRepostPromptModal } from "../../src/ui/repost-prompt-modal";

afterEach(() => {
	document.body.innerHTML = "";
});

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const press = (target: Element, key: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
const submit = () => ((dialog() as HTMLElement).querySelector('footer button[type="submit"]') as HTMLButtonElement).click();
const take = () => dialog()?.querySelector<HTMLTextAreaElement>(".nw-textarea--primary") as HTMLTextAreaElement;

describe("toneGroup and lengthGroup", () => {
	test("tone shows four options first and folds the other three behind More tones", () => {
		const tone = toneGroup();
		document.body.append(tone.el);
		expect(tone.el.querySelectorAll("label")).toHaveLength(VISIBLE_TONES);
		const more = tone.el.querySelector(".nw-choice__more") as HTMLButtonElement;
		expect(more.textContent).toBe("More tones (3)");
		more.click();
		expect(tone.el.querySelectorAll("label")).toHaveLength(7);
	});

	test("the default tone is chosen and always visible", () => {
		expect(toneGroup().getValue()).toBe("thoughtful");
	});

	test("length turns the choice into a word limit, or none", () => {
		const length = lengthGroup("Word limit");
		document.body.append(length.el);
		expect(length.getWords()).toBeUndefined();
		(length.el.querySelector("input[value='50']") as HTMLInputElement).click();
		expect(length.getWords()).toBe(50);
		expect([...length.el.querySelectorAll("label")].map((l) => l.textContent)).toEqual([
			"No limit",
			"Short · 25 words",
			"Medium · 50 words",
			"Long · 100 words",
		]);
	});
});

describe("comment dialog", () => {
	const open = (onSubmit: (options: CommentPromptOptions, reopen: () => void) => void = () => undefined, replyTo?: string) =>
		createPostCommentPromptModal({ postText: "A post about hiring.", replyTo, comments: ["Great post", "Agree", "Hmm"], onSubmit });

	test("opens as a labelled dialog with focus in Your take and every field labelled", () => {
		open();
		const box = dialog() as HTMLElement;
		expect(box.getAttribute("aria-modal")).toBe("true");
		expect(document.querySelector(`[id="${box.getAttribute("aria-labelledby") ?? ""}"]`)?.textContent).toBe("Comment on this post");
		expect(document.activeElement).toBe(take());
		for (const control of box.querySelectorAll<HTMLElement>("textarea")) {
			expect(box.querySelector(`label[for="${control.id}"]`)).not.toBeNull();
		}
	});

	test("a reply box switches the wording", () => {
		open(undefined, "Their comment");
		expect(dialog()?.textContent).toContain("Reply to this comment");
		expect(dialog()?.textContent).toContain("This shapes the reply most");
	});

	test("submitting hands over the options, hides the form and can bring it back untouched", () => {
		let received: CommentPromptOptions | undefined;
		let reopen: (() => void) | undefined;
		open((options, show) => {
			received = options;
			reopen = show;
		});
		take().value = "I'd add an example from our team.";
		submit();
		expect(received?.yourThoughts).toBe("I'd add an example from our team.");
		expect(received?.emotion).toBe("thoughtful");
		expect(received?.selectedComments).toEqual(["Great post", "Agree", "Hmm"]);
		expect(dialog()).toBeNull();
		reopen?.();
		expect(dialog()).not.toBeNull();
		expect(take().value).toBe("I'd add an example from our team.");
	});

	test("the next dialog can open once the form has handed over", () => {
		createPostCommentPromptModal({
			postText: "P",
			comments: [],
			onSubmit: () => {
				createRepostPromptModal({ postText: "Q", onSubmit: () => undefined });
			},
		});
		submit();
		expect(dialog()?.textContent).toContain("Repost with your thoughts");
	});

	test("Escape with nothing typed closes; with text it asks first, without a blocking prompt", () => {
		open();
		press(document.activeElement as Element, "Escape");
		expect(dialog()).toBeNull();

		open();
		take().value = "half a thought";
		press(take(), "Escape");
		expect(dialog()).not.toBeNull();
		expect(dialog()?.querySelector(".nw-confirm")).not.toBeNull();
		expect(document.activeElement?.textContent).toBe("Keep editing");
	});
});

describe("repost dialog", () => {
	test("hands over the options with the fact check on by default and an honest description", () => {
		let received: RepostPromptOptions | undefined;
		createRepostPromptModal({
			postText: "A post",
			onSubmit: (options) => {
				received = options;
			},
		});
		expect(dialog()?.textContent).not.toContain("checks the topic online");
		expect(dialog()?.textContent).toContain("double-check claims");
		take().value = "Worth a read.";
		submit();
		expect(received?.factCheck).toBe(true);
		expect(received?.yourThoughts).toBe("Worth a read.");
	});
});

describe("connection note dialog", () => {
	const profile = {
		name: "Grace Hopper",
		headline: "Rear admiral",
		location: "Arlington",
		about: "",
		experience: "",
		education: "",
		skills: "",
		recentActivity: [],
	};

	test("asks for the character limit with a plain label and defaults to the free limit", () => {
		let received: ConnectionNotePromptOptions | undefined;
		createConnectionNoteModal({
			profile,
			onSubmit: (options) => {
				received = options;
			},
		});
		expect(dialog()?.textContent).toContain("Connect with Grace Hopper");
		expect(dialog()?.textContent).toContain("200 characters · free");
		submit();
		expect(received?.maxChars).toBe(200);
	});

	test("choosing Premium sets 300", () => {
		let received: ConnectionNotePromptOptions | undefined;
		createConnectionNoteModal({
			profile,
			onSubmit: (options) => {
				received = options;
			},
		});
		((dialog() as HTMLElement).querySelector("input[value='300']") as HTMLInputElement).click();
		submit();
		expect(received?.maxChars).toBe(300);
	});
});
