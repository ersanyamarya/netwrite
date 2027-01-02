import { afterEach, describe, expect, test } from "bun:test";
import type { AiStatus } from "../../../src/lib/ai-bridge";
import type { GenerateHandlers } from "../../../src/ui/result/flow";
import { createResultFlow } from "../../../src/ui/result/flow";
import { openResultView } from "../../../src/ui/result/view";

const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

const AI: AiStatus = {
	configured: true,
	activeId: "a",
	providerName: "OpenAI",
	model: "gpt-x",
	host: "api.openai.com",
	providers: [{ id: "a", name: "OpenAI", model: "gpt-x" }],
};

type Request = { prompt: string; handlers: GenerateHandlers; stopped: boolean };

const setup = (options: { onBack?: () => void; onInsert?: (text: string) => void; maxChars?: number; generate?: boolean } = {}) => {
	const requests: Request[] = [];
	const flow = createResultFlow({
		originalPrompt: "THE PROMPT",
		hasBack: Boolean(options.onBack),
		startGeneration: (prompt, handlers) => {
			const request = { prompt, handlers, stopped: false };
			requests.push(request);
			return () => {
				request.stopped = true;
			};
		},
		buildRefinePrompt: (prompt, draft, instruction) => `${prompt}|${draft}|${instruction}`,
	});
	openResultView({
		flow,
		title: "Your prompt is ready",
		subtitle: "Paste it into your AI chat.",
		generate: options.generate ?? true,
		onBack: options.onBack,
		onInsert: options.onInsert,
		maxChars: options.maxChars,
	});
	const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]') as HTMLElement;
	const find = (text: string) => [...dialog().querySelectorAll<HTMLButtonElement>("footer button")].find((b) => b.textContent === text);
	const last = () => requests.at(-1) as Request;
	return { flow, requests, dialog, find, last };
};

const press = (target: Element, key: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

afterEach(() => {
	document.body.innerHTML = "";
});

describe("without a provider", () => {
	test("is a labelled dialog: the prompt, counts, Copy as the one primary button, and a liner that says nothing leaves", () => {
		const { dialog, find } = setup();
		const box = dialog();
		expect(document.querySelector(`[id="${box.getAttribute("aria-labelledby") ?? ""}"]`)?.textContent).toBe("Your prompt is ready");
		expect(box.querySelector<HTMLTextAreaElement>("textarea")?.value).toBe("THE PROMPT");
		expect(box.textContent).toContain("2 words · 10 characters");
		expect(find("Copy prompt")?.classList.contains("nw-btn--primary")).toBe(true);
		expect(find("Generate")).toBeUndefined();
		expect(box.querySelector(".nw-liner__label")?.textContent).toBe("Stays on this page");
		expect(box.querySelectorAll(".nw-btn--primary")).toHaveLength(1);
		expect(box.querySelector<HTMLElement>(".nw-steps")?.hidden).toBe(true);
	});

	test("offers Generate here instead once it knows no provider is set up", () => {
		const { flow, dialog } = setup();
		expect(dialog().textContent).not.toContain("Generate here instead");
		flow.setAiStatus({ configured: false });
		expect(dialog().textContent).toContain("Generate here instead");
		expect(dialog().textContent).toContain("Nothing is sent anywhere.");
	});

	test("tells the user to reload when the extension can't be reached, and offers no dead link", () => {
		const { flow, dialog } = setup();
		flow.setAiStatus({ configured: false, unreachable: true });
		expect(dialog().textContent).toContain("Reload this page to generate here.");
		expect(dialog().textContent).not.toContain("Generate here instead");
		expect(dialog().textContent).not.toContain("Nothing is sent anywhere.");
	});

	test("a window that holds no prompt says Details and has no Generate", () => {
		const { dialog, flow } = setup({ generate: false });
		flow.setAiStatus(AI);
		expect(dialog().textContent).toContain("Details");
	});
});

describe("with a provider", () => {
	test("Generate is the one primary button, Copy is secondary, and the liner names the host", () => {
		const { flow, dialog, find } = setup();
		flow.setAiStatus(AI);
		expect(find("Generate")?.classList.contains("nw-btn--primary")).toBe(true);
		expect(find("Copy prompt")?.classList.contains("nw-btn--secondary")).toBe(true);
		expect(dialog().querySelectorAll(".nw-btn--primary")).toHaveLength(1);
		expect(dialog().querySelector(".nw-liner__label")?.textContent).toBe("Sent to api.openai.com when you generate");
		expect(dialog().textContent).toContain("OpenAI · gpt-x");
	});

	test("the step bar shows once there are two steps, with Answer unavailable until there is one", () => {
		const { flow, dialog } = setup({ onBack: () => undefined });
		flow.setAiStatus(AI);
		const bar = dialog().querySelector<HTMLElement>(".nw-steps") as HTMLElement;
		expect(bar.hidden).toBe(false);
		expect([...bar.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["1. Inputs", "2. Prompt", "3. Answer"]);
		expect(bar.querySelector('[aria-current="step"]')?.textContent).toBe("2. Prompt");
		expect(bar.querySelectorAll('[aria-disabled="true"]')).toHaveLength(1);
	});

	test("a provider arriving while the user types does not steal focus", () => {
		const { flow, dialog } = setup();
		const text = dialog().querySelector("textarea") as HTMLTextAreaElement;
		text.focus();
		flow.setAiStatus(AI);
		expect(document.activeElement).toBe(text);
	});

	test("editing the prompt shows Undo edits and updates the counts", () => {
		const { dialog } = setup();
		const text = dialog().querySelector("textarea") as HTMLTextAreaElement;
		const undo = dialog().querySelector<HTMLButtonElement>(".nw-field__meta .nw-link") as HTMLButtonElement;
		expect(undo.hidden).toBe(true);
		text.value = "THE PROMPT plus more words";
		text.dispatchEvent(new Event("input", { bubbles: true }));
		expect(undo.hidden).toBe(false);
		expect(dialog().textContent).toContain("5 words");
		undo.click();
		expect(text.value).toBe("THE PROMPT");
		expect(undo.hidden).toBe(true);
	});
});

describe("generating", () => {
	const generate = (opts: Parameters<typeof setup>[0] = {}) => {
		const ctx = setup(opts);
		ctx.flow.setAiStatus(AI);
		ctx.find("Generate")?.click();
		return ctx;
	};

	test("streams into a polite live region that is busy until it ends, with focus on Stop", () => {
		const { dialog, find, last } = generate({ onInsert: () => undefined });
		const panel = dialog().querySelector<HTMLElement>("[aria-label='Generated answer']") as HTMLElement;
		expect(panel.getAttribute("aria-live")).toBe("polite");
		expect(panel.getAttribute("aria-busy")).toBe("true");
		expect(find("Stop")).toBeDefined();
		expect(document.activeElement).toBe(find("Stop") as Element);
		expect((find("Insert") as HTMLButtonElement).disabled).toBe(true);
		last().handlers.onDelta("Thanks for sharing ");
		last().handlers.onDelta("this.");
		expect(panel.textContent).toBe("Thanks for sharing this.");
		last().handlers.onDone();
		expect(panel.getAttribute("aria-busy")).toBe("false");
		expect((find("Insert") as HTMLButtonElement).disabled).toBe(false);
		expect(find("Regenerate")).toBeDefined();
	});

	test("focus moves to Insert only because it was still on the stop button", () => {
		const { find, last } = generate({ onInsert: () => undefined });
		last().handlers.onDelta("Done.");
		last().handlers.onDone();
		expect(document.activeElement).toBe(find("Insert") as Element);
	});

	test("if the user moved focus elsewhere mid-stream it stays there", () => {
		const { dialog, find, last } = generate({ onInsert: () => undefined });
		const answer = dialog().querySelector<HTMLElement>("[aria-label='Generated answer']") as HTMLElement;
		answer.focus();
		last().handlers.onDelta("Done.");
		last().handlers.onDone();
		expect(document.activeElement).toBe(answer);
		expect(document.activeElement).not.toBe(find("Insert") as Element);
	});

	test("Insert hands over the answer and closes", () => {
		const inserted: string[] = [];
		const { dialog, find, last } = generate({ onInsert: (text) => inserted.push(text) });
		last().handlers.onDelta("Final words.");
		last().handlers.onDone();
		find("Insert")?.click();
		expect(inserted).toEqual(["Final words."]);
		expect(document.querySelector('[role="dialog"]')).toBeNull();
		expect(dialog).toBeDefined();
	});

	test("rewrite chips are off while streaming, then rewrite the current answer", () => {
		const { dialog, requests, last } = generate();
		const chips = () => [...dialog().querySelectorAll<HTMLButtonElement>(".nw-chips .nw-chip")];
		expect(chips().every((c) => c.disabled)).toBe(true);
		last().handlers.onDelta("A long draft.");
		last().handlers.onDone();
		expect(chips().every((c) => !c.disabled)).toBe(true);
		(chips().find((c) => c.textContent === "Shorter") as HTMLButtonElement).click();
		expect(requests).toHaveLength(2);
		expect(last().prompt).toContain("A long draft.");
		expect(last().prompt).toContain("noticeably shorter");
	});

	test("checks list a problem with a one-click fix that updates the answer", () => {
		const { dialog, last, flow } = generate();
		last().handlers.onDelta("A fine point — well made.");
		last().handlers.onDone();
		const checks = dialog().querySelector<HTMLElement>(".nw-checks") as HTMLElement;
		expect(checks.hidden).toBe(false);
		expect(checks.textContent).toContain("Worth a look before you post");
		(checks.querySelector(".nw-link") as HTMLButtonElement).click();
		expect(flow.state().answer).not.toContain("—");
		expect(dialog().querySelector("[aria-label='Generated answer']")?.textContent).not.toContain("—");
	});

	test("a clean answer gets the all-clear", () => {
		const { dialog, last } = generate();
		last().handlers.onDelta("We shipped it in March and cut the queue by a third.");
		last().handlers.onDone();
		expect(dialog().querySelector(".nw-checks")?.textContent).toBe("No AI tells or length problems found.");
	});

	test("a failed first attempt explains itself in the panel and offers Regenerate", () => {
		const { dialog, find, last } = generate();
		last().handlers.onError("The server rejected the API token.");
		expect(dialog().querySelector("[aria-label='Generated answer']")?.textContent).toContain("The server rejected the API token.");
		expect(find("Regenerate")).toBeDefined();
		expect((find("Copy") as HTMLButtonElement).disabled).toBe(true);
	});

	test("Stop aborts the request", () => {
		const { find, last } = generate();
		find("Stop")?.click();
		expect(last().stopped).toBe(true);
		expect(find("Regenerate")).toBeDefined();
	});

	test("closing mid-stream aborts the request", () => {
		const { dialog, last } = generate();
		press(document.activeElement as Element, "Escape");
		expect(document.querySelector('[role="dialog"]')).toBeNull();
		expect(last().stopped).toBe(true);
		expect(dialog).toBeDefined();
	});
});

describe("going back", () => {
	test("with nothing edited, Back closes and reopens the form straight away", () => {
		let reopened = 0;
		const { find } = setup({
			onBack: () => {
				reopened += 1;
			},
		});
		find("Back")?.click();
		expect(reopened).toBe(1);
		expect(document.querySelector('[role="dialog"]')).toBeNull();
	});

	test("with an edited prompt, Back asks in the dialog (not a browser prompt) and only Discard goes back", () => {
		let reopened = 0;
		const { dialog, find } = setup({
			onBack: () => {
				reopened += 1;
			},
		});
		const text = dialog().querySelector("textarea") as HTMLTextAreaElement;
		text.value = "edited";
		text.dispatchEvent(new Event("input", { bubbles: true }));
		find("Back")?.click();
		expect(reopened).toBe(0);
		const bar = dialog().querySelector(".nw-confirm") as HTMLElement;
		expect(bar).not.toBeNull();
		const discard = [...bar.querySelectorAll("button")].find((b) => b.textContent === "Discard") as HTMLButtonElement;
		discard.click();
		expect(reopened).toBe(1);
	});
});

describe("copy", () => {
	const withClipboard = (writeText: (text: string) => Promise<void>) => {
		Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
	};

	test("confirms with Copied and a status message", async () => {
		const copied: string[] = [];
		withClipboard((text) => {
			copied.push(text);
			return Promise.resolve();
		});
		const { dialog, find } = setup();
		find("Copy prompt")?.click();
		await wait();
		expect(copied).toEqual(["THE PROMPT"]);
		expect(dialog().querySelector("footer .nw-btn--primary")?.textContent).toBe("Copied");
		expect(dialog().querySelector(".nw-status")?.textContent).toContain("Copied");
	});

	test("says so, in words, when the copy is refused", async () => {
		withClipboard(() => Promise.reject(new Error("denied")));
		const { dialog, find } = setup();
		find("Copy prompt")?.click();
		await wait();
		expect(dialog().querySelector(".nw-status")?.textContent).toContain("Couldn't copy");
	});
});

describe("the heading", () => {
	test("follows the step: the prompt's title, then the draft's, and back", () => {
		const { flow, dialog } = setup({ onInsert: () => undefined });
		const header = () => dialog().querySelector("header")?.textContent ?? "";
		flow.setAiStatus(AI);
		expect(header()).toContain("Your prompt is ready");
		flow.generate();
		expect(header()).toContain("Your draft");
		expect(header()).toContain("insert it into LinkedIn");
		expect(header()).not.toContain("Paste it into your AI chat");
		flow.showPrompt();
		expect(header()).toContain("Paste it into your AI chat");
	});
});
