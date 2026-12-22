import { cx, el, uid } from "../dom";

export type Choice<T extends string = string> = { value: T; label: string };

type ChoiceGroupOptions<T extends string> = {
	legend: string;
	options: readonly Choice<T>[];
	value: T;
	hint?: string;
	/** How many options show at first; the rest sit behind a "More" button. Omit to show them all. */
	visibleCount?: number;
	moreLabel?: string;
};

export type ChoiceGroup<T extends string> = {
	el: HTMLFieldSetElement;
	getValue: () => T;
	setValue: (value: T) => void;
};

/**
 * Which options show first. The chosen one is always among them, so a hidden choice never goes unseen.
 * Returns the visible and the folded-away options, in their original order.
 */
export const splitVisible = <T extends string>(
	options: readonly Choice<T>[],
	visibleCount: number | undefined,
	selected: T
): { visible: Choice<T>[]; more: Choice<T>[] } => {
	if (visibleCount === undefined || options.length <= visibleCount) {
		return { visible: [...options], more: [] };
	}
	const first = options.slice(0, visibleCount);
	const chosen = options.find((o) => o.value === selected);
	const keep = chosen && !first.includes(chosen) ? [...first.slice(0, visibleCount - 1), chosen] : first;
	return { visible: options.filter((o) => keep.includes(o)), more: options.filter((o) => !keep.includes(o)) };
};

const ARROWS: Record<string, 1 | -1> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

type Variant = "pills" | "segmented";

const CLASSES: Record<Variant, { root: string; track: string; option: string; input: string; legend: string }> = {
	pills: { root: "nw-pills", track: "nw-pills__track", option: "nw-pill", input: "nw-pill__input", legend: "nw-pills__header" },
	segmented: { root: "nw-segmented", track: "nw-segmented__track", option: "nw-segmented__option", input: "nw-segmented__input", legend: "nw-pills__header" },
};

const buildGroup = <T extends string>(
	variant: Variant,
	{ legend, options, value, hint, visibleCount, moreLabel = "More" }: ChoiceGroupOptions<T>
): ChoiceGroup<T> => {
	const classes = CLASSES[variant];
	const name = uid("nw-choice");
	const inputs = new Map<T, HTMLInputElement>();
	const labels = new Map<T, HTMLLabelElement>();
	for (const option of options) {
		const radio = el("input", { type: "radio", name, value: option.value, checked: option.value === value, className: classes.input });
		inputs.set(option.value, radio);
		labels.set(option.value, el("label", { className: classes.option }, [radio, el("span", {}, [option.label])]));
	}

	const { visible, more } = splitVisible(options, visibleCount, value);
	const track = el(
		"div",
		{ className: classes.track },
		visible.map((o) => labels.get(o.value) as HTMLLabelElement)
	);
	const extras = more.map((o) => labels.get(o.value) as HTMLLabelElement);
	const moreButton = el("button", { type: "button", className: "nw-link nw-choice__more", "aria-expanded": "false" }, [`${moreLabel} (${more.length})`]);
	moreButton.addEventListener("click", () => {
		track.append(...extras);
		moreButton.remove();
	});

	// The legend stays the first child so it names the group; the hint sits inside it.
	const legendEl = el("legend", { className: classes.legend }, [
		el("span", { className: "nw-label" }, [legend]),
		...(hint ? [el("small", { className: "nw-hint" }, [hint])] : []),
	]);
	const root = el("fieldset", { className: cx(classes.root, "nw-choice") }, [legendEl, track, ...(extras.length ? [moreButton] : [])]);

	const getValue = (): T => ([...inputs].find(([, node]) => node.checked)?.[0] as T | undefined) ?? value;
	const select = (next: T, focus: boolean) => {
		const node = inputs.get(next);
		if (!node || node.checked) {
			return;
		}
		if (!track.contains(labels.get(next) as Node)) {
			track.append(...extras);
			moreButton.remove();
		}
		node.checked = true;
		if (focus) {
			node.focus();
		}
		node.dispatchEvent(new Event("change", { bubbles: true }));
	};

	// Arrow keys move the choice and the focus together, wrapping at the ends.
	root.addEventListener("keydown", (event) => {
		const step = ARROWS[event.key];
		if (!(step && event.target instanceof HTMLInputElement) || event.target.name !== name) {
			return;
		}
		event.preventDefault();
		const order = [...track.querySelectorAll<HTMLInputElement>("input")];
		const index = order.indexOf(event.target);
		const next = order[(index + step + order.length) % order.length];
		if (next) {
			select(next.value as T, true);
		}
	});

	return { el: root, getValue, setValue: (next) => select(next, false) };
};

/** One choice among a handful: pill buttons backed by real radio inputs (so screen readers and arrow keys work). */
export const pillGroup = <T extends string>(options: ChoiceGroupOptions<T>): ChoiceGroup<T> => buildGroup("pills", options);

/** One choice among two to four short options, drawn as a single segmented control. */
export const segmented = <T extends string>(options: ChoiceGroupOptions<T>): ChoiceGroup<T> => buildGroup("segmented", options);
