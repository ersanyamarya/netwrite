/**
 * Result window for a generated prompt: the text in a panel with counts, a Copy button, and, when an
 * OpenAI-compatible API is set up in the options, Generate with Regenerate, rewrite chips, checks and Insert.
 * This file only wires the pieces: the state machine is `result/flow.ts`, the rendering `result/view.ts`.
 */
import { generateReply, getAiStatus } from "../lib/ai-bridge";
import { buildRefinePrompt } from "../prompt";
import { showNotice } from "../ui-kit";
import { createResultFlow } from "./result/flow";
import { openResultView } from "./result/view";

const EXTRA_BLANK_LINES = /\n{3,}/gu;
const DEFAULT_SUBTITLE = "Paste it into your AI chat, then bring the answer back to LinkedIn.";

type TextModalOptions = {
	/** Offer AI generation when it's configured, and let the user edit the prompt. Off for windows that don't hold a prompt. */
	generate?: boolean;
	/** Reopens the form that built this prompt. Without it the prompt view has Close instead of Back. */
	onBack?: () => void;
	/** Puts a generated answer into the LinkedIn editor. Without it there's no Insert button. */
	onInsert?: (text: string) => void;
	/** Hard character limit for the text, e.g. a connection note. The answer is flagged when it goes over. */
	maxChars?: number;
	/** Word count of comparable text around the user (other comments). The answer is flagged when it's far longer. */
	typicalWords?: number;
};

export const createTextModal = (
	text: string,
	title = "Your prompt is ready",
	subtitle = DEFAULT_SUBTITLE,
	{ generate = true, onBack, onInsert, maxChars, typicalWords }: TextModalOptions = {}
): void => {
	const flow = createResultFlow({
		originalPrompt: text.replace(EXTRA_BLANK_LINES, "\n\n"),
		hasBack: Boolean(onBack),
		startGeneration: generateReply,
		buildRefinePrompt,
		onError: (message) => showNotice({ title: "Couldn't generate an answer", message, tone: "error" }),
	});
	openResultView({ flow, title, subtitle, generate, onBack, onInsert, maxChars, typicalWords });

	if (generate) {
		getAiStatus().then((status) => flow.setAiStatus(status));
	}
};
