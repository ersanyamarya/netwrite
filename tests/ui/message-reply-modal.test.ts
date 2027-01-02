import { afterEach, describe, expect, test } from "bun:test";
import type { MessagePromptOptions } from "../../src/prompt";
import { buildMessagesPrompt } from "../../src/prompt";
import { applyMessageTemplate, createMessageReplyModal, MESSAGE_REPLY_PRESETS } from "../../src/ui/message-reply-modal";

afterEach(() => {
	document.body.innerHTML = "";
});

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
const submit = () => ((dialog() as HTMLElement).querySelector('footer button[type="submit"]') as HTMLButtonElement).click();

const thread = {
	senderName: "Grace Hopper",
	messages: [
		{ sender: "Grace Hopper", text: "Would you like to hear about our compiler?" },
		{ sender: "Ada Lovelace", text: "Tell me more." },
		{ sender: "Grace Hopper", text: "It translates English into machine code." },
	],
};

const open = (overrides: Partial<Parameters<typeof createMessageReplyModal>[0]> = {}) => {
	const results: { mode: string; text: string }[] = [];
	const prompts: MessagePromptOptions[] = [];
	createMessageReplyModal({
		data: thread,
		signerName: "Ada Lovelace",
		buildPrompt: (_data, options) => {
			prompts.push(options);
			return "THE PROMPT";
		},
		onSubmit: (result) => {
			results.push(result);
		},
		...overrides,
	});
	return { results, prompts };
};

describe("applyMessageTemplate", () => {
	test("fills the recipient and the signer, and leaves no signature without a name", () => {
		const template = MESSAGE_REPLY_PRESETS[0]?.template ?? "";
		expect(applyMessageTemplate(template, "Grace", "Ada Lovelace")).toEndWith("Regards,\nAda Lovelace");
		expect(applyMessageTemplate(template, "Grace", "")).not.toContain("Regards");
		expect(applyMessageTemplate(template, "", "Ada")).toStartWith("Hi there,");
	});
});

describe("message reply dialog", () => {
	test("opens as a labelled dialog, with the context card and both names chosen", () => {
		open();
		const box = dialog() as HTMLElement;
		expect(document.querySelector(`[id="${box.getAttribute("aria-labelledby") ?? ""}"]`)?.textContent).toBe("Reply to message");
		expect(box.textContent).toContain("Grace Hopper wrote");
		expect((box.querySelector("select") as HTMLSelectElement).value).toBe("Ada Lovelace");
	});

	test("a preset is inserted with the recipient and the signer's name, and the dialog closes", () => {
		const { results } = open();
		submit();
		expect(results).toHaveLength(1);
		expect(results[0]?.mode).toBe("preset");
		expect(results[0]?.text).toStartWith("Hi Grace Hopper,");
		expect(results[0]?.text).toEndWith("Regards,\nAda Lovelace");
		expect(dialog()).toBeNull();
	});

	test("with no signer name the inserted reply has no signature", () => {
		const { results } = open({ signerName: "" });
		submit();
		expect(results[0]?.text).not.toContain("Regards");
		expect(results[0]?.text).not.toContain("Sanyam");
	});

	test("the preset list shows four and folds the rest", () => {
		open();
		const group = dialog()?.querySelector(".nw-pills") as HTMLElement;
		expect(group.querySelectorAll("label")).toHaveLength(4);
		expect(group.querySelector(".nw-choice__more")?.textContent).toBe("More presets (2)");
	});

	test("switching to prompt mode relabels the button and hint, and a submit hides the form and hands over the prompt", () => {
		let reopen: (() => void) | undefined;
		const { results, prompts } = open({
			onSubmit: (result, show) => {
				results.push(result);
				reopen = show;
			},
		});
		const results0: { mode: string; text: string }[] = results;
		((dialog() as HTMLElement).querySelector("input[value='prompt']") as HTMLInputElement).click();
		const button = dialog()?.querySelector('footer button[type="submit"]') as HTMLButtonElement;
		expect(button.textContent).toBe("Generate prompt");
		expect(dialog()?.querySelector("footer")?.textContent).toContain("edit the prompt");
		submit();
		expect(results0.at(-1)).toEqual({ mode: "prompt", text: "THE PROMPT" });
		expect(prompts[0]?.recipientName).toBe("Grace Hopper");
		expect(prompts[0]?.tone).toBe("friendly");
		expect(dialog()).toBeNull();
		reopen?.();
		expect(dialog()).not.toBeNull();
	});

	test("prompt mode keeps each choice to four visible options, and puts formality and the call-to-action behind More options", () => {
		open();
		const prompt = dialog()?.querySelectorAll(".nw-compose__section")[1] as HTMLElement;
		expect(prompt.querySelectorAll(".nw-pills label")).toHaveLength(4);
		const details = prompt.querySelector("details") as HTMLDetailsElement;
		expect(details.querySelector("summary")?.textContent).toBe("More options");
		expect(details.textContent).toContain("Formality");
		expect(details.textContent).toContain("Include a call-to-action");
	});

	test("prompt mode leads with Your context, outside More options, and hands it to the prompt", () => {
		const { prompts } = open();
		((dialog() as HTMLElement).querySelector("input[value='prompt']") as HTMLInputElement).click();
		const section = dialog()?.querySelectorAll(".nw-compose__section")[1] as HTMLElement;
		const box = section.querySelector("textarea") as HTMLTextAreaElement;
		expect(section.firstElementChild?.contains(box)).toBe(true);
		expect(section.querySelector(`label[for="${box.id}"]`)?.textContent).toBe("Your context");
		expect(section.querySelectorAll("textarea")).toHaveLength(1);
		expect(section.querySelector("details textarea")).toBeNull();
		box.value = "  I'm free after Tuesday.\nAsk about price. ";
		submit();
		expect(prompts[0]?.yourContext).toBe("I'm free after Tuesday.\nAsk about price.");
	});

	test("typed context makes closing ask first", () => {
		open();
		const box = dialog()?.querySelectorAll(".nw-compose__section")[1]?.querySelector("textarea") as HTMLTextAreaElement;
		box.value = "Something";
		box.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
		expect(dialog()?.querySelector(".nw-confirm")).not.toBeNull();
	});

	test("the prompt carries the context right after the conversation, and no empty section without it", () => {
		const prompt = buildMessagesPrompt(thread, { yourContext: "Ask about price.", tone: "friendly" });
		expect(prompt).toContain("Ask about price.");
		expect(prompt.indexOf("My context")).toBeGreaterThan(prompt.indexOf("Conversation (oldest first)"));
		expect(prompt.indexOf("My context")).toBeLessThan(prompt.indexOf("## Tone"));
		expect(buildMessagesPrompt(thread, { yourContext: " " })).not.toContain("My context");
	});

	test("the sales-jargon intent has a plain label", () => {
		open();
		expect(dialog()?.textContent).toContain("Check if it's a fit");
		expect(dialog()?.textContent).not.toContain("Qualify lead");
	});

	test("You are starts as the saved name in a group thread", () => {
		const messages = ["Linus", "Grace Hopper", "Ada Lovelace"].map((sender) => ({ sender, text: "Hello" }));
		open({ data: { senderName: "Grace Hopper", messages } });
		expect(((dialog() as HTMLElement).querySelector("select") as HTMLSelectElement).value).toBe("Ada Lovelace");
	});

	test("in a one-person thread only Replying to is shown", () => {
		open({ data: { senderName: "Grace Hopper", messages: [{ sender: "Grace Hopper", text: "Hello" }] } });
		expect(dialog()?.textContent).not.toContain("You are");
		expect(dialog()?.textContent).toContain("Replying to");
		expect(((dialog() as HTMLElement).querySelector("select") as HTMLSelectElement).disabled).toBe(true);
	});

	test("editing the preset makes closing ask first", () => {
		open();
		const box = dialog()?.querySelector("textarea") as HTMLTextAreaElement;
		box.value = `${box.value} Also: one more thing.`;
		box.dispatchEvent(new Event("input", { bubbles: true }));
		box.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
		expect(dialog()).not.toBeNull();
		expect(dialog()?.querySelector(".nw-confirm")).not.toBeNull();
	});
});
