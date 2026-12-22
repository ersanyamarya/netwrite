import { afterEach, describe, expect, test } from "bun:test";
import { getAiStatus, openAiSettings } from "../../src/lib/ai-bridge";

type Globals = { chrome?: unknown };
const globals = globalThis as Globals;
const original = globals.chrome;

afterEach(() => {
	globals.chrome = original;
});

describe("when the extension was reloaded under the page", () => {
	test("getAiStatus reports the worker as unreachable instead of not set up", async () => {
		globals.chrome = {};
		expect(await getAiStatus()).toEqual({ configured: false, unreachable: true });
	});

	test("getAiStatus reports unreachable when the message is rejected", async () => {
		globals.chrome = { runtime: { sendMessage: () => Promise.reject(new Error("Extension context invalidated.")) } };
		expect(await getAiStatus()).toEqual({ configured: false, unreachable: true });
	});

	test("openAiSettings does not throw when chrome.runtime is gone", () => {
		globals.chrome = {};
		expect(() => openAiSettings()).not.toThrow();
	});
});

describe("when the worker answers", () => {
	test("getAiStatus returns its answer", async () => {
		globals.chrome = { runtime: { sendMessage: () => Promise.resolve({ configured: true, model: "m" }) } };
		expect(await getAiStatus()).toEqual({ configured: true, model: "m" });
	});

	test("getAiStatus treats an empty answer as not set up", async () => {
		globals.chrome = { runtime: { sendMessage: () => Promise.resolve(undefined) } };
		expect(await getAiStatus()).toEqual({ configured: false });
	});
});
