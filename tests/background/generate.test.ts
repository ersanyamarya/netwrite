import { describe, expect, test } from "bun:test";
import type { GenerateDeps } from "../../src/background/generate";
import { generate, NO_ACCESS_MESSAGE, NOT_SET_UP_MESSAGE } from "../../src/background/generate";
import type { GenerateEvent } from "../../src/lib/ai-bridge";
import type { AiSettings } from "../../src/lib/ai-settings";

const settings: AiSettings = { baseUrl: "https://api.example.com/v1", apiKey: "k", model: "m" };

const run = async (deps: Partial<GenerateDeps>, signal = new AbortController().signal) => {
	const events: GenerateEvent[] = [];
	await generate((event) => events.push(event), "hello", signal, {
		loadSettings: () => Promise.resolve(settings),
		hasAccess: () => Promise.resolve(true),
		keepAlive: () => () => undefined,
		*stream() {
			yield "a";
		},
		...deps,
	});
	return events;
};

describe("generate", () => {
	test("keeps the worker alive while it runs, and lets go after success and after a failure", async () => {
		for (const fails of [false, true]) {
			let held = 0;
			let heldWhileStreaming = 0;
			// biome-ignore lint/performance/noAwaitInLoops: the two runs share nothing, but each must finish before it is checked.
			await run({
				keepAlive: () => {
					held += 1;
					return () => {
						held -= 1;
					};
				},
				*stream() {
					heldWhileStreaming = held;
					yield "a";
					if (fails) {
						throw new Error("no");
					}
				},
			});
			expect(heldWhileStreaming).toBe(1);
			expect(held).toBe(0);
		}
	});

	test("streams deltas and then done", async () => {
		const events = await run({
			*stream() {
				yield "Hel";
				yield "lo";
			},
		});
		expect(events).toEqual([{ type: "delta", text: "Hel" }, { type: "delta", text: "lo" }, { type: "done" }]);
	});

	test("says so when no provider is set up", async () => {
		expect(await run({ loadSettings: () => Promise.resolve(undefined) })).toEqual([{ type: "error", message: NOT_SET_UP_MESSAGE }]);
	});

	test("says so when the extension has no access to the server", async () => {
		expect(await run({ hasAccess: () => Promise.resolve(false) })).toEqual([{ type: "error", message: NO_ACCESS_MESSAGE }]);
	});

	test("reports an error when loading the settings throws", async () => {
		const events = await run({
			loadSettings: () => Promise.reject(new Error("storage unavailable")),
		});
		expect(events).toHaveLength(1);
		expect(events[0]?.type).toBe("error");
	});

	test("reports an error when the permission check throws", async () => {
		const events = await run({
			hasAccess: () => Promise.reject(new Error("no permissions api")),
		});
		expect(events).toHaveLength(1);
		expect(events[0]?.type).toBe("error");
	});

	test("reports an error after the deltas already sent when the stream fails", async () => {
		const events = await run({
			*stream() {
				yield "partial";
				throw new Error("connection reset");
			},
		});
		expect(events.map((event) => event.type)).toEqual(["delta", "error"]);
	});

	test("sends nothing once the request is aborted", async () => {
		const controller = new AbortController();
		const events = await run(
			{
				*stream() {
					yield "first";
					controller.abort();
					yield "second";
				},
			},
			controller.signal
		);
		expect(events).toEqual([{ type: "delta", text: "first" }]);
	});
});
