import { el } from "../dom";

export type Step = { id: string; label: string; disabled?: boolean };

type StepBarOptions = {
	/** Accessible name of the navigation landmark. */
	label: string;
	steps: readonly Step[];
	current: string;
	onSelect: (id: string) => void;
};

export type StepBar = {
	el: HTMLElement;
	/** Re-renders with new steps or a new current step. The current step stays focusable. */
	update: (next: { steps?: readonly Step[]; current?: string }) => void;
};

/** An ordered list of steps; the current one carries `aria-current="step"` and numbers show the order. */
export const stepBar = ({ label, steps, current, onSelect }: StepBarOptions): StepBar => {
	const list = el("ol", { className: "nw-steps__list" });
	const root = el("nav", { className: "nw-steps", "aria-label": label }, [list]);
	let state = { steps, current };

	const render = () => {
		root.hidden = state.steps.length < 2;
		list.replaceChildren(
			...state.steps.map((step, index) => {
				const node = el("button", { type: "button", className: "nw-steps__step" }, [`${index + 1}. ${step.label}`]);
				const isCurrent = step.id === state.current;
				if (isCurrent) {
					node.setAttribute("aria-current", "step");
				}
				// The current step is not disabled, so it can still be reached by keyboard and announced.
				node.setAttribute("aria-disabled", String(Boolean(step.disabled) && !isCurrent));
				node.addEventListener("click", () => {
					if (isCurrent || step.disabled) {
						return;
					}
					onSelect(step.id);
				});
				return el("li", {}, [node]);
			})
		);
	};
	render();

	return {
		el: root,
		update: (next) => {
			state = { steps: next.steps ?? state.steps, current: next.current ?? state.current };
			render();
		},
	};
};
