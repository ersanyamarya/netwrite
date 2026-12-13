import { afterEach, describe, expect, test } from "bun:test";
import { button, computePopoverPosition, el, openPopover } from "../../src/ui-kit";

afterEach(() => {
	document.body.innerHTML = "";
});

const press = (target: Element, key: string) => {
	const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
	target.dispatchEvent(event);
	return event;
};

const setup = () => {
	const trigger = button({ text: "Quick replies" });
	document.body.append(trigger);
	const items = [button({ text: "One" }), button({ text: "Two" }), button({ text: "Three" })];
	const popover = openPopover({ trigger, label: "Quick replies", content: [el("div", {}, items)] });
	return { trigger, items, popover };
};

describe("openPopover", () => {
	test("the trigger announces its state and points at the panel", () => {
		const { trigger, popover } = setup();
		expect(trigger.getAttribute("aria-expanded")).toBe("false");
		expect(trigger.getAttribute("aria-controls")).toBe(popover.el.id);
		popover.open();
		expect(trigger.getAttribute("aria-expanded")).toBe("true");
		expect(popover.el.isConnected).toBe(true);
		expect(popover.el.getAttribute("aria-label")).toBe("Quick replies");
	});

	test("focus goes to the first item on open", () => {
		const { items, popover } = setup();
		popover.open();
		expect(document.activeElement).toBe(items[0] as HTMLElement);
	});

	test("arrow keys move between items and wrap", () => {
		const { items, popover } = setup();
		popover.open();
		press(document.activeElement as Element, "ArrowDown");
		expect(document.activeElement).toBe(items[1] as HTMLElement);
		press(document.activeElement as Element, "ArrowUp");
		press(document.activeElement as Element, "ArrowUp");
		expect(document.activeElement).toBe(items[2] as HTMLElement);
	});

	test("Escape closes and returns focus to the trigger", () => {
		const { trigger, popover } = setup();
		popover.open();
		const event = press(document.activeElement as Element, "Escape");
		expect(event.defaultPrevented).toBe(true);
		expect(popover.isOpen()).toBe(false);
		expect(trigger.getAttribute("aria-expanded")).toBe("false");
		expect(document.activeElement).toBe(trigger);
	});

	test("an outside press closes without stealing focus from where the user clicked", () => {
		const { trigger, popover } = setup();
		const elsewhere = button({ text: "Elsewhere" });
		document.body.append(elsewhere);
		popover.open();
		elsewhere.focus();
		elsewhere.dispatchEvent(new Event("pointerdown", { bubbles: true }));
		expect(popover.isOpen()).toBe(false);
		expect(document.activeElement).toBe(elsewhere);
		expect(document.activeElement).not.toBe(trigger);
	});

	test("a press inside the panel or on the trigger doesn't close it", () => {
		const { trigger, items, popover } = setup();
		popover.open();
		(items[0] as HTMLElement).dispatchEvent(new Event("pointerdown", { bubbles: true }));
		trigger.dispatchEvent(new Event("pointerdown", { bubbles: true }));
		expect(popover.isOpen()).toBe(true);
	});

	test("toggle opens and closes, and closing twice is harmless", () => {
		const { popover } = setup();
		popover.toggle();
		expect(popover.isOpen()).toBe(true);
		popover.toggle();
		popover.close();
		expect(popover.isOpen()).toBe(false);
	});

	test("sits in the popover layer, carrying nw-root", () => {
		const { popover } = setup();
		expect(popover.el.classList.contains("nw-popover")).toBe(true);
		expect(popover.el.classList.contains("nw-root")).toBe(true);
	});
});

describe("computePopoverPosition", () => {
	const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height });
	const base = { viewport: { width: 1000, height: 800 }, minWidth: 260, maxWidth: 440, gap: 8 };

	test("goes above the trigger when there is room", () => {
		const position = computePopoverPosition({ ...base, anchor: rect(500, 600, 32, 32), bounds: rect(300, 560, 500, 100), panelHeight: 200 });
		expect(position.top).toBe(600 - 200 - 8);
		expect(position.width).toBe(440);
		expect(position.left).toBe(308);
	});

	test("goes below when above doesn't fit", () => {
		const position = computePopoverPosition({ ...base, anchor: rect(500, 50, 32, 32), panelHeight: 200 });
		expect(position.top).toBe(50 + 32 + 8);
	});

	test("stays inside the viewport and respects the width limits", () => {
		const narrow = computePopoverPosition({ ...base, anchor: rect(10, 600, 32, 32), bounds: rect(0, 560, 200, 100), panelHeight: 100 });
		expect(narrow.width).toBe(260);
		const farRight = computePopoverPosition({ ...base, anchor: rect(990, 600, 32, 32), bounds: rect(900, 560, 400, 100), panelHeight: 100 });
		expect(farRight.left + farRight.width).toBeLessThanOrEqual(1000 - 8);
		expect(farRight.left).toBeGreaterThanOrEqual(8);
	});
});
