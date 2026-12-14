import { describe, expect, test } from "bun:test";
import type { GenerateHandlers } from "../../../src/ui/result/flow";
import { createResultFlow } from "../../../src/ui/result/flow";

/** A fake generation backend the test drives by hand. */
const setup = (options: { hasBack?: boolean; originalPrompt?: string } = {}) => {
	const requests: { prompt: string; handlers: GenerateHandlers; stopped: boolean }[] = [];
	const errors: string[] = [];
	const flow = createResultFlow({
		originalPrompt: options.originalPrompt ?? "PROMPT",
		hasBack: options.hasBack ?? true,
		startGeneration: (prompt, handlers) => {
			const request = { prompt, handlers, stopped: false };
			requests.push(request);
			return () => {
				request.stopped = true;
			};
		},
		buildRefinePrompt: (prompt, draft, instruction) => `${prompt}|${draft}|${instruction}`,
		onError: (message) => errors.push(message),
	});
	const last = () => requests.at(-1) as (typeof requests)[number];
	return { flow, requests, errors, last };
};

describe("steps", () => {
	test("starts on the prompt; inputs is a step only with a form to go back to; answer needs a provider", () => {
		const { flow } = setup();
		expect(flow.state().step).toBe("prompt");
		expect(flow.availableSteps()).toEqual(["inputs", "prompt"]);
		flow.setAiStatus({ configured: true });
		expect(flow.availableSteps()).toEqual(["inputs", "prompt", "answer"]);
		expect(setup({ hasBack: false }).flow.availableSteps()).toEqual(["prompt"]);
	});

	test("the answer step can't be picked until there is an answer, nor the step you're already on", () => {
		const { flow, last } = setup();
		expect(flow.canSelect("answer")).toBe(false);
		expect(flow.canSelect("prompt")).toBe(false);
		expect(flow.canSelect("inputs")).toBe(true);
		flow.generate();
		last().handlers.onDelta("Hello");
		flow.showPrompt();
		expect(flow.canSelect("answer")).toBe(true);
	});
});

describe("prompt editing", () => {
	test("tracks edits and can undo them", () => {
		const { flow } = setup();
		expect(flow.isEdited()).toBe(false);
		flow.setPrompt("PROMPT, edited");
		expect(flow.isEdited()).toBe(true);
		flow.resetPrompt();
		expect(flow.state().prompt).toBe("PROMPT");
		expect(flow.isEdited()).toBe(false);
	});
});

describe("generating", () => {
	test("streams deltas into the answer and ends when done", () => {
		const { flow, last } = setup();
		const changes: string[] = [];
		flow.subscribe((_state, change) => changes.push(change.kind === "delta" ? `+${change.text}` : "state"));
		flow.setPrompt("MY PROMPT");
		flow.generate();
		expect(last().prompt).toBe("MY PROMPT");
		expect(flow.state()).toMatchObject({ step: "answer", busy: true, answer: "", message: "Generating..." });
		last().handlers.onDelta("Hel");
		last().handlers.onDelta("lo");
		expect(flow.state().answer).toBe("Hello");
		last().handlers.onDone();
		expect(flow.state()).toMatchObject({ busy: false, answer: "Hello", message: "" });
		expect(changes).toContain("+Hel");
		expect(changes).toContain("+lo");
	});

	test("an empty reply says so", () => {
		const { flow, last } = setup();
		flow.generate();
		last().handlers.onDone();
		expect(flow.state()).toMatchObject({ busy: false, answer: "", message: "The server sent an empty answer." });
	});

	test("regenerating replaces the answer and ignores the old request's late events", () => {
		const { flow, requests } = setup();
		flow.generate();
		const first = requests[0] as (typeof requests)[number];
		first.handlers.onDelta("old");
		flow.generate();
		expect(first.stopped).toBe(true);
		const second = requests[1] as (typeof requests)[number];
		first.handlers.onDelta("LATE");
		first.handlers.onDone();
		second.handlers.onDelta("new");
		second.handlers.onDone();
		expect(flow.state().answer).toBe("new");
	});
});

describe("rewriting", () => {
	test("sends the prompt, the draft and the instruction", () => {
		const { flow, last } = setup();
		flow.generate();
		last().handlers.onDelta("draft text");
		last().handlers.onDone();
		flow.generate("Make it shorter.");
		expect(last().prompt).toBe("PROMPT|draft text|Make it shorter.");
	});

	test("a rewrite that fails before any text leaves the earlier answer in place and reports the error", () => {
		const { flow, last, errors } = setup();
		flow.generate();
		last().handlers.onDelta("draft text");
		last().handlers.onDone();
		flow.generate("Make it shorter.");
		last().handlers.onError("Rate limited");
		expect(flow.state()).toMatchObject({ busy: false, answer: "draft text", error: "Rate limited", message: "" });
		expect(errors).toEqual(["Rate limited"]);
	});

	test("a rewrite stopped before any text also keeps the earlier answer", () => {
		const { flow, last } = setup();
		flow.generate();
		last().handlers.onDelta("draft text");
		last().handlers.onDone();
		flow.generate("Make it shorter.");
		flow.stop();
		expect(flow.state()).toMatchObject({ busy: false, answer: "draft text" });
		expect(last().stopped).toBe(true);
	});

	test("a rewrite that produced some text keeps what arrived", () => {
		const { flow, last } = setup();
		flow.generate();
		last().handlers.onDelta("draft text");
		last().handlers.onDone();
		flow.generate("Make it shorter.");
		last().handlers.onDelta("Short");
		flow.stop();
		expect(flow.state().answer).toBe("Short");
	});
});

describe("failing, stopping, leaving", () => {
	test("a first attempt that fails shows Failed with the server's message", () => {
		const { flow, last } = setup();
		flow.generate();
		last().handlers.onError("The server rejected the API token.");
		expect(flow.state()).toMatchObject({ busy: false, answer: "", message: "Failed", error: "The server rejected the API token." });
	});

	test("Stop with no text says Stopped; with text it keeps the text and says nothing", () => {
		const { flow, last } = setup();
		flow.generate();
		flow.stop();
		expect(flow.state()).toMatchObject({ busy: false, message: "Stopped" });
		flow.generate();
		last().handlers.onDelta("some text");
		flow.stop();
		expect(flow.state()).toMatchObject({ busy: false, answer: "some text", message: "" });
	});

	test("going back to the prompt aborts the stream and ignores what it still sends", () => {
		const { flow, last } = setup();
		flow.generate();
		const request = last();
		request.handlers.onDelta("part");
		flow.showPrompt();
		expect(request.stopped).toBe(true);
		expect(flow.state()).toMatchObject({ step: "prompt", busy: false, answer: "part" });
		request.handlers.onDelta("LATE");
		expect(flow.state().answer).toBe("part");
	});

	test("dispose aborts the request and silences listeners", () => {
		const { flow, last } = setup();
		let heard = 0;
		flow.subscribe(() => {
			heard += 1;
		});
		flow.generate();
		const before = heard;
		flow.dispose();
		expect(last().stopped).toBe(true);
		last().handlers.onDelta("LATE");
		expect(heard).toBe(before);
		expect(flow.state().answer).toBe("");
	});

	test("stop while idle does nothing", () => {
		const { flow } = setup();
		flow.stop();
		expect(flow.state().message).toBe("");
	});
});
