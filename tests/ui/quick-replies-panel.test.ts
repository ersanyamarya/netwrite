import { afterEach, describe, expect, test } from "bun:test";
import { createQuickRepliesPanel } from "../../src/ui/quick-replies-panel";

afterEach(() => {
	document.body.innerHTML = "";
});

const setup = (signerName = "Ada Lovelace") => {
	const editor = document.createElement("div");
	editor.setAttribute("contenteditable", "true");
	const button = document.createElement("button");
	document.body.append(editor, button);
	const inserted: string[] = [];
	let moreOptions = 0;
	const panel = createQuickRepliesPanel({
		button,
		editor,
		getRecipientName: () => "Grace",
		getSignerName: () => signerName,
		onInsert: (text) => inserted.push(text),
		onMoreOptions: () => {
			moreOptions += 1;
		},
	});
	return { editor, button, panel, inserted, moreOptions: () => moreOptions };
};

const popover = () => document.querySelector<HTMLElement>(".nw-quick-replies");

describe("quick replies panel", () => {
	test("opens as a labelled dialog and the trigger reports it", () => {
		const { button, panel } = setup();
		panel.toggle();
		expect(popover()?.getAttribute("role")).toBe("dialog");
		expect(popover()?.getAttribute("aria-label")).toBe("Quick replies");
		expect(button.getAttribute("aria-expanded")).toBe("true");
		expect(popover()?.textContent).toContain("to Grace");
	});

	test("shows four presets first and the rest behind More replies", () => {
		const { panel } = setup();
		panel.toggle();
		const visible = () => popover()?.querySelectorAll(".nw-quick-replies__chip").length;
		expect(visible()).toBe(4);
		((popover() as HTMLElement).querySelector(".nw-quick-replies__show-more") as HTMLButtonElement).click();
		expect(visible()).toBe(6);
		expect(popover()?.querySelector(".nw-quick-replies__show-more")).toBeNull();
	});

	test("choosing a preset inserts it for the recipient, signed with the saved name, and closes", () => {
		const { panel, inserted } = setup();
		panel.toggle();
		((popover() as HTMLElement).querySelector(".nw-quick-replies__chip") as HTMLButtonElement).click();
		expect(inserted).toHaveLength(1);
		expect(inserted[0]).toStartWith("Hi Grace,");
		expect(inserted[0]).toEndWith("Regards,\nAda Lovelace");
		expect(popover()).toBeNull();
	});

	test("with no known name the preset has no signature and never another person's name", () => {
		const { panel, inserted } = setup("");
		panel.toggle();
		((popover() as HTMLElement).querySelector(".nw-quick-replies__chip") as HTMLButtonElement).click();
		expect(inserted[0]).not.toContain("Regards");
		expect(inserted[0]).not.toContain("Sanyam");
		expect(inserted[0]?.endsWith("changes.")).toBe(true);
	});

	test("focusing a chip previews it", () => {
		const { panel } = setup();
		panel.toggle();
		const chips = popover()?.querySelectorAll<HTMLElement>(".nw-quick-replies__chip") as NodeListOf<HTMLElement>;
		(chips[1] as HTMLElement).dispatchEvent(new FocusEvent("focus"));
		expect(popover()?.querySelector(".nw-quick-replies__preview-text")?.textContent).toContain("Appreciate you thinking of us");
		expect((chips[1] as HTMLElement).classList.contains("is-active")).toBe(true);
	});

	test("More options closes the panel and hands over", () => {
		const { panel, moreOptions } = setup();
		panel.toggle();
		((popover() as HTMLElement).querySelector(".nw-quick-replies__more") as HTMLButtonElement).click();
		expect(moreOptions()).toBe(1);
		expect(popover()).toBeNull();
	});

	test("Escape closes it and returns focus to the button", () => {
		const { button, panel } = setup();
		panel.toggle();
		(document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
		expect(popover()).toBeNull();
		expect(document.activeElement).toBe(button);
	});

	test("typing in the message box closes it", () => {
		const { editor, panel } = setup();
		panel.toggle();
		editor.dispatchEvent(new Event("input"));
		expect(popover()).toBeNull();
	});

	test("the button's active state follows open and close", () => {
		const { button, panel } = setup();
		panel.toggle();
		expect(button.classList.contains("nw-idea-button--active")).toBe(true);
		panel.close();
		expect(button.classList.contains("nw-idea-button--active")).toBe(false);
	});
});
