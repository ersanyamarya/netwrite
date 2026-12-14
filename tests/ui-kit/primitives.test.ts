import { afterEach, describe, expect, test } from "bun:test";
import {
	badge,
	button,
	chip,
	ICON_NAMES,
	ICON_STROKE_WIDTH,
	icon,
	iconButton,
	link,
	pill,
	setButtonBusy,
	setButtonText,
	setIconButtonLabelVisible,
	stepBar,
	uid,
} from "../../src/ui-kit";

afterEach(() => {
	document.body.innerHTML = "";
});

describe("icon", () => {
	test("every registered name renders an svg with the shared stroke width and at least one path", () => {
		for (const name of ICON_NAMES) {
			const svg = icon(name);
			expect(svg.tagName.toLowerCase()).toBe("svg");
			expect(svg.getAttribute("stroke-width")).toBe(String(ICON_STROKE_WIDTH));
			expect(svg.querySelectorAll("path").length).toBeGreaterThan(0);
		}
	});

	test("is decorative unless it has a label", () => {
		expect(icon("idea").getAttribute("aria-hidden")).toBe("true");
		const labelled = icon("idea", { label: "Idea" });
		expect(labelled.getAttribute("role")).toBe("img");
		expect(labelled.getAttribute("aria-label")).toBe("Idea");
		expect(labelled.hasAttribute("aria-hidden")).toBe(false);
	});

	test("never contains a sparkle", () => {
		expect(ICON_NAMES).not.toContain("sparkle" as never);
	});
});

describe("button", () => {
	test("renders text, variant and type", () => {
		const node = button({ text: "Save", variant: "primary", type: "submit", form: "f1" });
		expect(node.textContent).toBe("Save");
		expect(node.classList.contains("nw-btn--primary")).toBe(true);
		expect(node.type).toBe("submit");
		expect(node.getAttribute("form")).toBe("f1");
	});

	test("busy disables and sets aria-busy, and restores the earlier disabled state", () => {
		const node = button({ text: "Go" });
		setButtonBusy(node, true);
		expect(node.disabled).toBe(true);
		expect(node.getAttribute("aria-busy")).toBe("true");
		setButtonBusy(node, false);
		expect(node.disabled).toBe(false);
		expect(node.hasAttribute("aria-busy")).toBe(false);

		node.disabled = true;
		setButtonBusy(node, true);
		setButtonBusy(node, false);
		expect(node.disabled).toBe(true);
	});

	test("setButtonText keeps the icon", () => {
		const node = button({ text: "Copy", icon: "copy" });
		setButtonText(node, "Copied");
		expect(node.textContent).toBe("Copied");
		expect(node.querySelector("svg")).not.toBeNull();
	});

	test("click handler runs", () => {
		let clicks = 0;
		button({
			text: "x",
			onClick: () => {
				clicks += 1;
			},
		}).click();
		expect(clicks).toBe(1);
	});
});

describe("iconButton", () => {
	test("has an accessible name", () => {
		const node = iconButton({ icon: "close", label: "Close" });
		expect(node.getAttribute("aria-label")).toBe("Close");
		expect(node.title).toBe("Close");
	});

	test("throws without a label", () => {
		expect(() => iconButton({ icon: "close", label: "  " })).toThrow();
	});

	test("showing text keeps the accessible name and can be turned off and on", () => {
		const node = iconButton({ icon: "idea", label: "Draft a comment", text: "Draft", showLabel: true });
		expect(node.getAttribute("aria-label")).toBe("Draft a comment");
		expect(node.textContent).toBe("Draft");
		setIconButtonLabelVisible(node, false);
		expect(node.getAttribute("aria-label")).toBe("Draft a comment");
		expect(node.textContent).toBe("");
		setIconButtonLabelVisible(node, true);
		expect(node.textContent).toBe("Draft");
	});
});

describe("chip, link, pill, badge", () => {
	test("a plain chip has no aria-pressed", () => {
		expect(chip({ text: "Shorter" }).hasAttribute("aria-pressed")).toBe(false);
	});

	test("a toggle chip flips aria-pressed and reports it", () => {
		const seen: boolean[] = [];
		const node = chip({ text: "On", pressed: false, onToggle: (pressed) => seen.push(pressed) });
		node.click();
		node.click();
		expect(seen).toEqual([true, false]);
		expect(node.getAttribute("aria-pressed")).toBe("false");
	});

	test("link, pill and badge render their text", () => {
		expect(link("Undo edits").textContent).toBe("Undo edits");
		expect(pill("Short").className).toContain("nw-pill");
		expect(badge("In use", "info").className).toContain("nw-badge--info");
	});
});

describe("stepBar", () => {
	const steps = [
		{ id: "inputs", label: "Inputs" },
		{ id: "prompt", label: "Prompt" },
		{ id: "answer", label: "Answer", disabled: true },
	];

	test("is an ordered list in a labelled nav with the current step marked", () => {
		const bar = stepBar({ label: "Steps", steps, current: "prompt", onSelect: () => undefined });
		expect(bar.el.tagName).toBe("NAV");
		expect(bar.el.getAttribute("aria-label")).toBe("Steps");
		expect(bar.el.querySelectorAll("ol > li").length).toBe(3);
		const current = bar.el.querySelector('[aria-current="step"]');
		expect(current?.textContent).toBe("2. Prompt");
		expect((current as HTMLButtonElement).disabled).toBe(false);
	});

	test("selecting another step reports it, but not the current or a disabled one", () => {
		const picked: string[] = [];
		const bar = stepBar({ label: "Steps", steps, current: "prompt", onSelect: (id) => picked.push(id) });
		for (const node of bar.el.querySelectorAll("button")) {
			node.click();
		}
		expect(picked).toEqual(["inputs"]);
	});

	test("update changes the current step and hides the bar with fewer than two steps", () => {
		const bar = stepBar({ label: "Steps", steps, current: "inputs", onSelect: () => undefined });
		bar.update({ current: "prompt" });
		expect(bar.el.querySelector('[aria-current="step"]')?.textContent).toBe("2. Prompt");
		bar.update({ steps: [steps[0] as (typeof steps)[number]] });
		expect(bar.el.hidden).toBe(true);
	});
});

describe("uid", () => {
	test("returns distinct ids", () => {
		expect(uid("a")).not.toBe(uid("a"));
	});
});
