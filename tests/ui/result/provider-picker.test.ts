import { describe, expect, test } from "bun:test";
import { hostOf } from "../../../src/lib/ai-settings";
import { destinationOf, providerPicker } from "../../../src/ui/result/provider-picker";

describe("hostOf (what the privacy strip names)", () => {
	test("https, http and localhost with a port", () => {
		expect(hostOf("https://api.openai.com/v1")).toBe("api.openai.com");
		expect(hostOf("http://example.test/v1")).toBe("example.test");
		expect(hostOf("http://localhost:11434/v1")).toBe("localhost:11434");
		expect(hostOf("http://127.0.0.1:1234/v1")).toBe("127.0.0.1:1234");
	});

	test("falls back to the text when it isn't a URL", () => {
		expect(hostOf("not a url")).toBe("not a url");
	});
});

describe("destinationOf", () => {
	test("is the host when configured, nothing otherwise", () => {
		expect(destinationOf({ configured: true, host: "api.openai.com" })).toBe("api.openai.com");
		expect(destinationOf({ configured: false })).toBeUndefined();
		expect(destinationOf(undefined)).toBeUndefined();
	});
});

describe("providerPicker", () => {
	const status = {
		configured: true,
		activeId: "a",
		providerName: "OpenAI",
		model: "gpt-x",
		providers: [
			{ id: "a", name: "OpenAI", model: "gpt-x" },
			{ id: "b", name: "Local", model: "llama" },
		],
	};

	test("with one provider it is just its name and model", () => {
		expect(
			providerPicker({
				status: { ...status, providers: [status.providers[0] as (typeof status.providers)[number]] },
				setActive: async () => undefined,
				onChanged: () => undefined,
				onFailed: () => undefined,
			})
		).toBe("OpenAI · gpt-x");
	});

	test("with several it is a labelled select, and switching reports the new status", async () => {
		const changed: string[] = [];
		const picker = providerPicker({
			status,
			setActive: async (id) => ({ ...status, activeId: id }),
			onChanged: (next) => changed.push(next.activeId ?? ""),
			onFailed: () => undefined,
		}) as HTMLSelectElement;
		expect(picker.getAttribute("aria-label")).toBe("Provider to generate with");
		expect(picker.value).toBe("a");
		picker.value = "b";
		picker.dispatchEvent(new Event("change"));
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(changed).toEqual(["b"]);
	});

	test("when the extension doesn't answer it puts the choice back and reports the failure", async () => {
		let failed = 0;
		const picker = providerPicker({
			status,
			setActive: async () => undefined,
			onChanged: () => undefined,
			onFailed: () => {
				failed += 1;
			},
		}) as HTMLSelectElement;
		picker.value = "b";
		picker.dispatchEvent(new Event("change"));
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(failed).toBe(1);
		expect(picker.value).toBe("a");
	});
});
