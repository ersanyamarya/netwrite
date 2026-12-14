import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import type { AiProviders } from "../../src/lib/ai-settings";

// Only the storage layer is replaced (the real one needs IndexedDB and chrome.storage); the section code is real.
let saved: AiProviders = { providers: [] };
const realSettings = await import("../../src/lib/ai-settings");
mock.module("../../src/lib/ai-settings", () => ({
	...realSettings,
	loadProviders: () => Promise.resolve(structuredClone(saved)),
	saveProviders: (state: AiProviders) => {
		saved = structuredClone(state);
		return Promise.resolve();
	},
}));

const { createProvidersSection } = await import("../../src/options/providers-section");
const { createSignoffSection } = await import("../../src/options/signoff-section");
const { createVoiceSection } = await import("../../src/options/voice-section");

type Message = { type: string; [key: string]: unknown };
const messages: Message[] = [];
const store: Record<string, unknown> = {};
const permissions: { requested: string[][]; removed: string[][]; grant: boolean } = { requested: [], removed: [], grant: true };

const installChrome = () => {
	(globalThis as unknown as { chrome: unknown }).chrome = {
		runtime: {
			sendMessage: (message: Message) => {
				messages.push(message);
				if (message.type === "signer-load") {
					return Promise.resolve(store.signer ?? "");
				}
				if (message.type === "signer-save") {
					store.signer = message.name;
					return Promise.resolve(true);
				}
				if (message.type === "voice-load") {
					return Promise.resolve(store.voice ?? []);
				}
				if (message.type === "voice-save") {
					store.voice = message.samples;
					return Promise.resolve(true);
				}
				return Promise.resolve(undefined);
			},
		},
		permissions: {
			request: (options: { origins: string[] }) => {
				permissions.requested.push(options.origins);
				return Promise.resolve(permissions.grant);
			},
			remove: (options: { origins: string[] }) => {
				permissions.removed.push(options.origins);
				return Promise.resolve(true);
			},
		},
	};
};

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const flush = async () => {
	for (let i = 0; i < 5; i += 1) {
		// biome-ignore lint/performance/noAwaitInLoops: the ticks must run one after another to let pending work settle.
		await tick();
	}
};

beforeEach(() => {
	saved = { providers: [] };
	for (const key of Object.keys(store)) {
		delete store[key];
	}
	messages.length = 0;
	permissions.requested = [];
	permissions.removed = [];
	permissions.grant = true;
	installChrome();
});

afterEach(() => {
	document.body.innerHTML = "";
});

const mount = async (section: { el: HTMLElement; load: () => Promise<void> }) => {
	document.body.append(section.el);
	await section.load();
	await flush();
	return section.el;
};

const submit = async (root: HTMLElement, form?: string) => {
	const target = form ? (root.querySelector(form) as HTMLFormElement) : (root.querySelector("form") ?? root);
	target.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
	await flush();
};

const type = (control: HTMLInputElement | HTMLTextAreaElement, value: string) => {
	control.value = value;
	control.dispatchEvent(new Event("input", { bubbles: true }));
};

describe("sign-off section", () => {
	test("is a named region with a labelled field, and loads the saved name", async () => {
		store.signer = "Ada Lovelace";
		const root = await mount(createSignoffSection());
		expect(root.getAttribute("aria-labelledby")).not.toBeNull();
		const name = root.querySelector("input") as HTMLInputElement;
		expect(root.querySelector(`label[for="${name.id}"]`)?.textContent).toBe("Name for sign-offs");
		expect(name.value).toBe("Ada Lovelace");
	});

	test("saves a tidied name and says so", async () => {
		const root = await mount(createSignoffSection());
		type(root.querySelector("input") as HTMLInputElement, "  Grace   Hopper ");
		await submit(root);
		expect(store.signer).toBe("Grace Hopper");
		expect(root.querySelector(".nw-status")?.textContent).toContain("Presets will be signed with this name");
	});

	test("an empty name explains what happens instead", async () => {
		const root = await mount(createSignoffSection());
		await submit(root);
		expect(store.signer).toBe("");
		expect(root.querySelector(".nw-status")?.textContent).toContain("no sign-off");
	});
});

describe("voice section", () => {
	test("shows a live sample count and saves parsed samples", async () => {
		const root = await mount(createVoiceSection());
		const samples = root.querySelector("textarea") as HTMLTextAreaElement;
		type(samples, "First sample\n---\nSecond sample");
		expect(root.textContent).toContain("2 of 5 samples");
		await submit(root);
		expect(store.voice).toEqual(["First sample", "Second sample"]);
		expect(root.querySelector(".nw-status")?.textContent).toContain("New prompts include these samples");
	});

	test("Clear asks inline first, and only the confirmation deletes", async () => {
		store.voice = ["Keep me"];
		const root = await mount(createVoiceSection());
		const clear = [...root.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Clear") as HTMLButtonElement;
		clear.click();
		const bar = root.querySelector(".nw-confirm") as HTMLElement;
		expect(bar).not.toBeNull();
		expect(store.voice).toEqual(["Keep me"]);
		expect(document.activeElement?.textContent).toBe("Keep them");

		(bar.querySelectorAll("button")[0] as HTMLButtonElement).click();
		expect(root.querySelector(".nw-confirm")).toBeNull();
		expect(store.voice).toEqual(["Keep me"]);

		clear.click();
		([...root.querySelectorAll<HTMLButtonElement>(".nw-confirm button")].find((b) => b.textContent === "Clear") as HTMLButtonElement).click();
		await flush();
		expect(store.voice).toEqual([]);
		expect(root.querySelector("textarea")?.value).toBe("");
	});
});

describe("providers section", () => {
	const fillAndSave = async (root: HTMLElement, { name = "My server", url = "http://localhost:11434/v1", model = "llama3" } = {}) => {
		type(root.querySelector('input[placeholder^="e.g. OpenAI"]') as HTMLInputElement, name);
		type(root.querySelector('input[type="url"]') as HTMLInputElement, url);
		type(root.querySelector('input[placeholder^="Model name"]') as HTMLInputElement, model);
		await submit(root, "form");
	};

	test("starts empty with the liner empty state and an Add provider form", async () => {
		const root = await mount(createProvidersSection());
		expect(root.querySelector(".nw-liner-empty")?.textContent).toContain("No providers yet");
		expect(root.querySelector<HTMLElement>(".nw-liner-empty")?.hidden).toBe(false);
		expect(root.querySelector<HTMLElement>("[role=radiogroup]")?.hidden).toBe(true);
		expect(root.textContent).toContain("Add provider");
		expect([...root.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Remove")?.hidden).toBe(true);
	});

	test("every field has a label that points at it", async () => {
		const root = await mount(createProvidersSection());
		for (const label of root.querySelectorAll<HTMLLabelElement>("label")) {
			if (label.htmlFor) {
				expect(root.querySelector(`#${label.htmlFor}`)).not.toBeNull();
			}
		}
		const url = root.querySelector('input[type="url"]') as HTMLInputElement;
		expect(root.querySelector(`label[for="${url.id}"]`)?.textContent).toBe("Base URL");
	});

	test("saving asks for access to that server, stores it, and marks it In use", async () => {
		const root = await mount(createProvidersSection());
		await fillAndSave(root);
		expect(permissions.requested).toEqual([["http://localhost:11434/*"]]);
		expect(saved.providers).toHaveLength(1);
		expect(saved.providers[0]).toMatchObject({ name: "My server", baseUrl: "http://localhost:11434/v1", model: "llama3" });
		expect(saved.activeId).toBe(saved.providers[0]?.id as string);
		expect(root.querySelector(".nw-badge")?.textContent).toBe("In use");
		expect(root.querySelector(".nw-status")?.textContent).toContain("Prompt windows on LinkedIn generate with it");
		expect(root.textContent).toContain("Edit provider");
	});

	test("refusing access saves nothing and says why", async () => {
		permissions.grant = false;
		const root = await mount(createProvidersSection());
		await fillAndSave(root);
		expect(saved.providers).toHaveLength(0);
		expect(root.querySelector(".nw-status")?.textContent).toContain("Access to localhost:11434 is needed");
	});

	test("a bad URL or a missing model is explained and nothing is requested", async () => {
		const root = await mount(createProvidersSection());
		await fillAndSave(root, { url: "ftp://nope", model: "x" });
		expect(root.querySelector(".nw-status")?.textContent).toContain("http:// or https://");
		await fillAndSave(root, { model: "" });
		expect(root.querySelector(".nw-status")?.textContent).toBe("Choose or type a model.");
		expect(permissions.requested).toHaveLength(0);
	});

	test("choosing another provider in the list switches the one in use", async () => {
		saved = {
			providers: [
				{ id: "a", name: "OpenAI", baseUrl: "https://api.openai.com/v1", apiKey: "k", model: "gpt-x", models: [] },
				{ id: "b", name: "Local", baseUrl: "http://localhost:1234/v1", apiKey: "", model: "m", models: [] },
			],
			activeId: "a",
		};
		const root = await mount(createProvidersSection());
		const radios = root.querySelectorAll<HTMLInputElement>(".nw-provider__radio");
		expect(radios).toHaveLength(2);
		expect(radios[0]?.getAttribute("aria-label")).toBe("Use OpenAI");
		(radios[1] as HTMLInputElement).checked = true;
		radios[1]?.dispatchEvent(new Event("change", { bubbles: true }));
		await flush();
		expect(saved.activeId).toBe("b");
		expect(root.querySelector(".nw-badge")?.closest(".nw-provider")?.textContent).toContain("Local");
	});

	test("Remove asks inline, and confirming deletes the provider and gives back its access", async () => {
		saved = { providers: [{ id: "a", name: "Local", baseUrl: "http://localhost:1234/v1", apiKey: "", model: "m", models: [] }], activeId: "a" };
		const root = await mount(createProvidersSection());
		const remove = [...root.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Remove") as HTMLButtonElement;
		expect(remove.hidden).toBe(false);
		remove.click();
		expect(root.querySelector(".nw-confirm")?.textContent).toContain("Remove Local?");
		expect(saved.providers).toHaveLength(1);

		([...root.querySelectorAll<HTMLButtonElement>(".nw-confirm button")].find((b) => b.textContent === "Remove") as HTMLButtonElement).click();
		await flush();
		expect(saved.providers).toHaveLength(0);
		expect(permissions.removed).toEqual([["http://localhost:1234/*"]]);
		expect(root.querySelector(".nw-status")?.textContent).toBe("Removed Local.");
		expect(root.querySelector(".nw-liner-empty")).not.toBeNull();
	});

	test("Keep it leaves the provider alone", async () => {
		saved = { providers: [{ id: "a", name: "Local", baseUrl: "http://localhost:1234/v1", apiKey: "", model: "m", models: [] }], activeId: "a" };
		const root = await mount(createProvidersSection());
		([...root.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Remove") as HTMLButtonElement).click();
		([...root.querySelectorAll<HTMLButtonElement>(".nw-confirm button")].find((b) => b.textContent === "Keep it") as HTMLButtonElement).click();
		await flush();
		expect(saved.providers).toHaveLength(1);
		expect(root.querySelector(".nw-confirm")).toBeNull();
	});

	test("the token field is hidden by default and Show reveals it", async () => {
		const root = await mount(createProvidersSection());
		const token = root.querySelector('input[placeholder="sk-..."]') as HTMLInputElement;
		expect(token.type).toBe("password");
		const show = [...root.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent === "Show") as HTMLButtonElement;
		show.click();
		expect(token.type).toBe("text");
		expect(show.getAttribute("aria-pressed")).toBe("true");
		expect(show.textContent).toBe("Hide");
	});
});
