/**
 * The result window's view: renders `ResultFlow` state with the UI kit. Reading order, top to bottom: step
 * bar, the draft or prompt with its counts, checks and rewrite chips, the privacy strip that says where text
 * goes, and the actions with one primary button. Streaming text sits in a polite live region marked
 * `aria-busy` until it ends, and focus is only moved when it would otherwise be lost.
 */
import type { AiStatus } from "../../lib/ai-bridge";
import { openAiSettings, setActiveProvider } from "../../lib/ai-bridge";
import { REFINEMENTS } from "../../prompt";
import type { Step as BarStep, StepBar } from "../../ui-kit";
import {
	button,
	checksList,
	chip,
	dialogFooter,
	el,
	linerStrip,
	link,
	openDialog,
	setButtonText,
	showNotice,
	statusText,
	stepBar,
	textArea,
} from "../../ui-kit";
import type { LengthLimits } from "./checks";
import { collectIssues, describeLength } from "./checks";
import type { ResultFlow, ResultState, Step } from "./flow";
import { destinationOf, providerPicker } from "./provider-picker";

const COPIED_RESET_MS = 1500;
// Streaming keeps the answer scrolled to the end unless the reader has scrolled up by more than this.
const SCROLL_FOLLOW_PX = 24;
const LOCAL_HINT = "Nothing is sent anywhere.";
const STALE_HINT = "Netwrite was updated. Reload this page to generate here.";
const STEP_LABELS: Record<Step, string> = { inputs: "Inputs", prompt: "Prompt", answer: "Answer" };

type ViewOptions = LengthLimits & {
	flow: ResultFlow;
	title: string;
	subtitle: string;
	/** Offer AI generation when it's configured, and let the user edit the prompt. Off for windows that don't hold a prompt. */
	generate: boolean;
	/** Reopens the form that built this prompt. Without it the prompt view has Close instead of Back. */
	onBack?: () => void;
	/** Puts a generated answer into the LinkedIn editor. Without it there's no Insert button. */
	onInsert?: (text: string) => void;
};

type Actions = { primary: HTMLButtonElement; stop?: HTMLButtonElement; insert?: HTMLButtonElement; copy: HTMLButtonElement };

export const openResultView = ({ flow, title, subtitle, generate, onBack, onInsert, maxChars, typicalWords }: ViewOptions): void => {
	const limits: LengthLimits = { maxChars, typicalWords };
	let actionsKey = "";
	let actions: Actions | undefined;
	let copyResetTimer: ReturnType<typeof setTimeout> | undefined;

	const bar: StepBar = stepBar({ label: "Steps", steps: [], current: "prompt", onSelect: (id) => selectStep(id as Step) });
	const label = el("span", { className: "nw-label" });
	const stats = el("small", { className: "nw-hint" });
	const copyStatus = statusText();
	const undo = link("Undo edits", () => {
		flow.resetPrompt();
		promptInput.value = flow.state().prompt;
		promptInput.focus();
	});
	const promptInput = textArea({ value: flow.state().prompt, readonly: !generate, spellcheck: false });
	promptInput.classList.add("nw-prompt-panel");
	promptInput.setAttribute("aria-label", title);
	promptInput.addEventListener("input", () => flow.setPrompt(promptInput.value));

	const answerPanel = el("div", { className: "nw-prompt-panel nw-prompt-panel--output", role: "region", tabIndex: 0, hidden: true });
	answerPanel.setAttribute("aria-label", "Generated answer");
	answerPanel.setAttribute("aria-live", "polite");
	const checks = checksList({ title: "Worth a look before you post", okText: "No AI tells or length problems found." });
	const refineBar = el("div", { className: "nw-chips", role: "group", hidden: true });
	refineBar.setAttribute("aria-label", "Rewrite the answer");
	const refineChips = REFINEMENTS.map(({ label: chipLabel, instruction }) => chip({ text: chipLabel, onClick: () => flow.generate(instruction) }));
	refineBar.append(el("small", { className: "nw-hint" }, ["Rewrite:"]), ...refineChips);
	const liner = linerStrip({ destination: destinationOf(flow.state().aiStatus) });

	const content = el("div", { className: "nw-field nw-compose" }, [
		bar.el,
		el("div", { className: "nw-field__header" }, [label, el("span", { className: "nw-field__meta" }, [undo, stats, copyStatus.el])]),
		promptInput,
		answerPanel,
		checks.el,
		refineBar,
		liner.el,
	]);
	const footer = dialogFooter();

	const dialog = openDialog({
		title,
		description: subtitle,
		body: [content],
		footer: footer.el,
		isDirty: () => flow.isEdited(),
		onClose: () => flow.dispose(),
		initialFocus: () => actions?.primary,
	});

	const goBack = () => {
		if (!onBack) {
			dialog.requestClose();
			return;
		}
		dialog.confirmThen(() => {
			dialog.close();
			onBack();
		});
	};

	function selectStep(step: Step) {
		if (step === "inputs") {
			goBack();
		} else if (step === "prompt") {
			flow.showPrompt();
		} else {
			flow.showAnswer();
		}
	}

	/** Copy with a "Copied" confirmation, and a plain failure message instead of a silent console error. */
	const copyButton = (getText: () => string, text: string, variant: "primary" | "secondary") => {
		const node = button({ text, variant, icon: "copy" });
		node.addEventListener("click", async () => {
			try {
				await navigator.clipboard.writeText(getText());
			} catch {
				copyStatus.set("Couldn't copy. Select the text and copy it yourself.", "error");
				return;
			}
			setButtonText(node, "Copied");
			copyStatus.set("Copied to the clipboard", "success");
			clearTimeout(copyResetTimer);
			copyResetTimer = setTimeout(() => {
				setButtonText(node, text);
				copyStatus.set("");
			}, COPIED_RESET_MS);
		});
		return node;
	};

	const promptActions = (state: ResultState): Actions => {
		const canGenerate = Boolean(state.aiStatus?.configured);
		const copy = copyButton(() => flow.state().prompt, generate ? "Copy prompt" : "Copy", canGenerate ? "secondary" : "primary");
		const generateBtn = canGenerate ? button({ text: "Generate", variant: "primary", icon: "pen", onClick: () => flow.generate() }) : undefined;
		footer.setActions([button({ text: onBack ? "Back" : "Close", onClick: goBack }), copy, ...(generateBtn ? [generateBtn] : [])]);
		return { copy, primary: generateBtn ?? copy };
	};

	const answerActions = (): Actions => {
		const copy = copyButton(() => flow.state().answer, "Copy", onInsert ? "secondary" : "primary");
		const stop = button({
			text: "Regenerate",
			onClick: () => (flow.state().busy ? flow.stop() : flow.generate()),
		});
		const insert = onInsert
			? button({
					text: "Insert",
					variant: "primary",
					onClick: () => {
						onInsert(flow.state().answer);
						dialog.close();
					},
				})
			: undefined;
		footer.setActions([button({ text: "Back to prompt", onClick: () => flow.showPrompt() }), stop, copy, ...(insert ? [insert] : [])]);
		return { copy, stop, insert, primary: insert ?? copy };
	};

	const renderHint = (state: ResultState) => {
		if (state.step === "answer") {
			footer.setHint("Read it before you post.");
			return;
		}
		if (state.aiStatus?.configured) {
			const picker = providerPicker({
				status: state.aiStatus,
				setActive: setActiveProvider,
				onChanged: (status: AiStatus) => flow.setAiStatus(status),
				onFailed: () =>
					showNotice({ title: "Couldn't switch provider", message: "The extension didn't respond. Reload the page and try again.", tone: "error" }),
			});
			footer.setHint(el("span", {}, ["Edit it if you like, then copy it or generate with ", picker]));
			return;
		}
		if (state.aiStatus?.unreachable) {
			footer.setHint(STALE_HINT);
			return;
		}
		const setup = generate && state.aiStatus ? [" ", link("Generate here instead", openAiSettings)] : [];
		footer.setHint(el("span", {}, [LOCAL_HINT, ...setup]));
	};

	/** Focus only moves when it would be lost: onto the stop button while generating, else the primary action. */
	const keepFocus = (state: ResultState, wasOnBusyControl: boolean) => {
		if (!actions) {
			return;
		}
		const active = document.activeElement;
		const lost = !active || active === document.body || active === dialog.box || !dialog.box.contains(active) || Boolean(active.closest("[hidden]"));
		if (state.busy && actions.stop && (lost || active === actions.primary)) {
			actions.stop.focus();
		} else if (wasOnBusyControl && !state.busy) {
			(actions.insert && !actions.insert.disabled ? actions.insert : actions.stop)?.focus();
		} else if (lost) {
			actions.primary.focus();
		}
	};

	/** Stop/Regenerate wording, and Copy and Insert off while streaming or when there is no answer. */
	const syncActionState = (state: ResultState) => {
		if (!actions) {
			return;
		}
		if (actions.stop) {
			setButtonText(actions.stop, state.busy ? "Stop" : "Regenerate");
		}
		if (state.step !== "answer") {
			return;
		}
		const locked = state.busy || !state.answer;
		actions.copy.disabled = locked;
		if (actions.insert) {
			actions.insert.disabled = locked;
		}
	};

	const renderActions = (state: ResultState) => {
		const key = `${state.step}|${state.aiStatus ? "known" : "unknown"}|${Boolean(state.aiStatus?.configured)}|${state.aiStatus?.activeId ?? ""}`;
		const wasOnBusyControl = Boolean(actions?.stop) && document.activeElement === actions?.stop;
		if (key !== actionsKey) {
			actionsKey = key;
			actions = state.step === "answer" ? answerActions() : promptActions(state);
			renderHint(state);
		}
		syncActionState(state);
		keepFocus(state, wasOnBusyControl);
	};

	const renderAnswer = (state: ResultState) => {
		answerPanel.setAttribute("aria-busy", String(state.busy));
		if (state.answer || state.busy) {
			answerPanel.textContent = state.answer;
		} else if (state.error) {
			answerPanel.replaceChildren(el("p", { className: "nw-hint" }, [`Couldn't generate an answer: ${state.error} Use Regenerate to try again.`]));
		} else {
			answerPanel.textContent = "";
		}
	};

	const answerSubtitle = onInsert ? "Rewrite it below if you like, then insert it into LinkedIn." : "Rewrite it below if you like, then copy it into LinkedIn.";
	const promptLabel = generate ? "Prompt · editable" : "Details";

	/** Counts for whatever is showing; with no answer text, the status ("Generating...", "Stopped", "Failed"). */
	const statsText = (state: ResultState): string => {
		if (state.step !== "answer") {
			return describeLength(state.prompt);
		}
		return state.answer ? describeLength(state.answer) : state.message;
	};

	const render = (state: ResultState) => {
		const inAnswer = state.step === "answer";
		bar.update({
			steps: flow.availableSteps().map((id): BarStep => ({ id, label: STEP_LABELS[id], disabled: id !== state.step && !flow.canSelect(id) })),
			current: state.step,
		});
		label.textContent = inAnswer ? `Answer · ${state.aiStatus?.providerName} · ${state.aiStatus?.model}` : promptLabel;
		dialog.setTitle(inAnswer ? "Your draft" : title);
		dialog.setDescription(inAnswer ? answerSubtitle : subtitle);
		promptInput.hidden = inAnswer;
		answerPanel.hidden = !inAnswer;
		refineBar.hidden = !inAnswer;
		undo.hidden = inAnswer || !flow.isEdited();
		if (promptInput.value !== state.prompt) {
			promptInput.value = state.prompt;
		}
		stats.textContent = statsText(state);
		renderAnswer(state);

		const showChecks = inAnswer && !state.busy && Boolean(state.answer);
		if (showChecks) {
			checks.update(
				collectIssues(state.answer, limits, (fixed) => {
					answerPanel.textContent = fixed;
					flow.setAnswer(fixed);
				})
			);
		} else {
			checks.hide();
		}
		for (const node of refineChips) {
			node.disabled = state.busy || !state.answer;
		}

		liner.setDestination(destinationOf(state.aiStatus));
		renderActions(state);
	};

	flow.subscribe((state, change) => {
		if (change.kind === "state") {
			render(state);
			return;
		}
		const atBottom = answerPanel.scrollHeight - answerPanel.scrollTop - answerPanel.clientHeight < SCROLL_FOLLOW_PX;
		answerPanel.textContent = state.answer;
		stats.textContent = describeLength(state.answer);
		if (atBottom) {
			answerPanel.scrollTop = answerPanel.scrollHeight;
		}
	});
	render(flow.state());
	// The dialog opened before the actions existed, so put focus on the primary action now.
	actions?.primary.focus();
};
