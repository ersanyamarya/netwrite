/**
 * The state machine behind the result window: which step is showing, the prompt (editable), the
 * streamed answer, and the generation that fills it. No DOM here, so it is tested on its own; the
 * view (`./view.ts`) renders whatever state this reports.
 *
 * Rules worth knowing:
 * - Only the newest generation counts: events from a stopped or replaced request are ignored.
 * - A rewrite that fails or is stopped before any text arrives leaves the earlier answer in place.
 * - Leaving the answer, stopping or closing aborts the request.
 */
import type { AiStatus } from "../../lib/ai-bridge";

export type Step = "inputs" | "prompt" | "answer";

export type GenerateHandlers = {
	onDelta: (text: string) => void;
	onDone: () => void;
	onError: (message: string) => void;
};
/** Starts a request and returns a function that stops it. */
export type StartGeneration = (prompt: string, handlers: GenerateHandlers) => () => void;

export type ResultState = {
	readonly step: Step;
	readonly prompt: string;
	readonly answer: string;
	/** True while a reply is streaming in. */
	readonly busy: boolean;
	/** A short status for the stats slot when there is no answer text to describe ("Generating...", "Stopped", "Failed"). */
	readonly message: string;
	/** The server's error for the last attempt, shown with a retry cue. */
	readonly error?: string;
	readonly aiStatus?: AiStatus;
};

/** "delta" is a chunk appended to the answer; "state" is anything else changing. */
export type ResultChange = { kind: "state" } | { kind: "delta"; text: string };

type FlowOptions = {
	originalPrompt: string;
	/** There is a form to go back to, so "inputs" is a step. */
	hasBack: boolean;
	startGeneration: StartGeneration;
	buildRefinePrompt: (prompt: string, draft: string, instruction: string) => string;
	/** Called with the server's message when a generation fails. */
	onError?: (message: string) => void;
};

export type ResultFlow = {
	state: () => ResultState;
	subscribe: (listener: (state: ResultState, change: ResultChange) => void) => () => void;
	setPrompt: (prompt: string) => void;
	resetPrompt: () => void;
	isEdited: () => boolean;
	setAiStatus: (status: AiStatus) => void;
	/** Replaces the answer text without a new request (the "Fix punctuation" action). */
	setAnswer: (answer: string) => void;
	availableSteps: () => Step[];
	canSelect: (step: Step) => boolean;
	showPrompt: () => void;
	showAnswer: () => void;
	/** Streams a new answer, or with `refinement` rewrites the current one with that change. */
	generate: (refinement?: string) => void;
	/** The user pressed Stop. */
	stop: () => void;
	/** The window closed: abort anything in flight. */
	dispose: () => void;
};

export const createResultFlow = ({ originalPrompt, hasBack, startGeneration, buildRefinePrompt, onError }: FlowOptions): ResultFlow => {
	let state: ResultState = { step: "prompt", prompt: originalPrompt, answer: "", busy: false, message: "" };
	const listeners = new Set<(state: ResultState, change: ResultChange) => void>();
	let run = 0;
	let stopRequest: (() => void) | undefined;
	/** The answer a rewrite started from, put back if the rewrite produces nothing. */
	let previousAnswer = "";

	const emit = (change: ResultChange = { kind: "state" }) => {
		for (const listener of listeners) {
			listener(state, change);
		}
	};
	const update = (patch: Partial<ResultState>, change?: ResultChange) => {
		state = { ...state, ...patch };
		emit(change);
	};

	/** Ends the request in flight (if any) and ignores anything it still sends. */
	const halt = () => {
		run += 1;
		stopRequest?.();
		stopRequest = undefined;
	};

	const settle = (message: string, error?: string) => {
		stopRequest = undefined;
		const answer = state.answer || previousAnswer;
		update({ busy: false, answer, message: answer ? "" : message, error });
	};

	const haltAndSettle = (message: string) => {
		if (!state.busy) {
			return;
		}
		halt();
		settle(message);
	};

	const generate = (refinement?: string) => {
		halt();
		previousAnswer = refinement ? state.answer : "";
		const request = refinement ? buildRefinePrompt(state.prompt, state.answer, refinement) : state.prompt;
		const id = run;
		update({ step: "answer", answer: "", busy: true, message: "Generating...", error: undefined });

		stopRequest = startGeneration(request, {
			onDelta: (text) => {
				if (id !== run) {
					return;
				}
				state = { ...state, answer: state.answer + text };
				emit({ kind: "delta", text });
			},
			onDone: () => {
				if (id === run) {
					settle("The server sent an empty answer.");
				}
			},
			onError: (message) => {
				if (id !== run) {
					return;
				}
				settle("Failed", message);
				onError?.(message);
			},
		});
	};

	return {
		state: () => state,
		subscribe: (listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		setPrompt: (prompt) => update({ prompt }),
		resetPrompt: () => update({ prompt: originalPrompt }),
		isEdited: () => state.prompt !== originalPrompt,
		setAiStatus: (aiStatus) => update({ aiStatus }),
		setAnswer: (answer) => update({ answer }),
		availableSteps: () => [...(hasBack ? (["inputs"] as const) : []), "prompt", ...(state.aiStatus?.configured ? (["answer"] as const) : [])],
		canSelect: (step) => step !== state.step && !(step === "answer" && !state.answer),
		showPrompt: () => {
			haltAndSettle("");
			update({ step: "prompt" });
		},
		showAnswer: () => update({ step: "answer" }),
		generate,
		stop: () => haltAndSettle("Stopped"),
		dispose: () => {
			halt();
			listeners.clear();
		},
	};
};
