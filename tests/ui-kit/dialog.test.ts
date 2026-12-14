import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { button, dialogFooter, dialogForm, el, input, openDialog } from "../../src/ui-kit";

const closers: (() => void)[] = [];

afterEach(() => {
	for (const close of closers.splice(0)) {
		close();
	}
	document.body.innerHTML = "";
});

const press = (target: Element, key: string, init: KeyboardEventInit = {}) => {
	const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
	target.dispatchEvent(event);
	return event;
};

const open = (overrides: Partial<Parameters<typeof openDialog>[0]> = {}) => {
	const dialog = openDialog({
		title: "Reply",
		description: "Write a reply",
		body: [input()],
		footer: dialogFooter({ actions: [button({ text: "Cancel" }), button({ text: "Send", variant: "primary" })] }).el,
		...overrides,
	});
	closers.push(dialog.close);
	return dialog;
};

describe("semantics", () => {
	test("is a modal dialog named by its title and described by its subtitle", () => {
		const dialog = open();
		expect(dialog.box.getAttribute("role")).toBe("dialog");
		expect(dialog.box.getAttribute("aria-modal")).toBe("true");
		expect(document.querySelector(`[id="${dialog.box.getAttribute("aria-labelledby") ?? ""}"]`)?.textContent).toBe("Reply");
		expect(document.querySelector(`[id="${dialog.box.getAttribute("aria-describedby") ?? ""}"]`)?.textContent).toBe("Write a reply");
	});

	test("the backdrop carries nw-root so the tokens and reset apply", () => {
		expect(open().el.classList.contains("nw-root")).toBe(true);
	});

	test("setBusy toggles aria-busy and setTitle renames", () => {
		const dialog = open();
		dialog.setBusy(true);
		expect(dialog.box.getAttribute("aria-busy")).toBe("true");
		dialog.setTitle("Generating");
		expect(dialog.box.querySelector("h2")?.textContent).toBe("Generating");
	});
});

describe("focus", () => {
	test("moves into the dialog, to the first text field", () => {
		const dialog = open();
		expect(dialog.box.contains(document.activeElement)).toBe(true);
		expect(document.activeElement?.tagName).toBe("INPUT");
	});

	test("honours initialFocus", () => {
		const target = button({ text: "Go" });
		const dialog = open({ body: [input(), target], initialFocus: () => target });
		expect(document.activeElement).toBe(target);
		expect(dialog.box.contains(target)).toBe(true);
	});

	test("Tab wraps from the last control to the first, and Shift+Tab from the first to the last", () => {
		const dialog = open();
		const items = [...dialog.box.querySelectorAll<HTMLElement>("button, input")];
		const first = items[0] as HTMLElement;
		const last = items.at(-1) as HTMLElement;
		last.focus();
		expect(press(last, "Tab").defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(first);
		expect(press(first, "Tab", { shiftKey: true }).defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(last);
	});

	test("Tab in the middle is left to the browser", () => {
		const dialog = open({ body: [input(), input(), input()] });
		const second = dialog.box.querySelectorAll("input")[1] as HTMLElement;
		second.focus();
		expect(press(second, "Tab").defaultPrevented).toBe(false);
	});

	test("focus returns to the opener on close", () => {
		const opener = button({ text: "Open" });
		document.body.append(opener);
		opener.focus();
		const dialog = open();
		expect(document.activeElement).not.toBe(opener);
		dialog.close();
		expect(document.activeElement).toBe(opener);
	});

	test("a missing opener doesn't throw", () => {
		const opener = button({ text: "Open" });
		document.body.append(opener);
		opener.focus();
		const dialog = open();
		opener.remove();
		expect(() => dialog.close()).not.toThrow();
	});

	test("hide and show keep what was typed and where focus was", () => {
		const field = input();
		const dialog = open({ body: [field] });
		field.value = "draft";
		field.focus();
		dialog.hide();
		expect(dialog.el.isConnected).toBe(false);
		dialog.show();
		expect(dialog.el.isConnected).toBe(true);
		expect(field.value).toBe("draft");
		expect(document.activeElement).toBe(field);
	});
});

describe("closing", () => {
	test("Escape inside the dialog closes it, once, and calls onClose", () => {
		let closes = 0;
		const dialog = open({
			onClose: () => {
				closes += 1;
			},
		});
		const event = press(document.activeElement as Element, "Escape");
		expect(event.defaultPrevented).toBe(true);
		expect(dialog.el.isConnected).toBe(false);
		dialog.close();
		expect(closes).toBe(1);
	});

	test("Escape from outside the dialog (LinkedIn's own popup) does nothing", () => {
		const dialog = open();
		const outside = el("button");
		document.body.append(outside);
		outside.focus();
		press(outside, "Escape");
		expect(dialog.el.isConnected).toBe(true);
	});

	test("the close button closes", () => {
		const dialog = open();
		(dialog.box.querySelector(".nw-modal__close") as HTMLButtonElement).click();
		expect(dialog.el.isConnected).toBe(false);
	});

	test("a click on the backdrop closes only when the press started there too", () => {
		const dialog = open();
		dialog.el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
		dialog.box.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
		dialog.el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		expect(dialog.el.isConnected).toBe(true);
		dialog.el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
		dialog.el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
		expect(dialog.el.isConnected).toBe(false);
	});
});

describe("unsaved changes", () => {
	test("a clean dialog closes at once", () => {
		const dialog = open({ isDirty: () => false });
		press(document.activeElement as Element, "Escape");
		expect(dialog.el.isConnected).toBe(false);
	});

	test("a dirty dialog shows the discard bar instead of a blocking prompt", () => {
		const confirmSpy = spyOn(window, "confirm");
		const dialog = open({ isDirty: () => true });
		press(document.activeElement as Element, "Escape");
		expect(dialog.el.isConnected).toBe(true);
		const bar = dialog.box.querySelector(".nw-confirm");
		expect(bar).not.toBeNull();
		expect(document.activeElement?.textContent).toBe("Keep editing");
		expect(confirmSpy).not.toHaveBeenCalled();
		confirmSpy.mockRestore();
	});

	test("Keep editing dismisses the bar and returns to the form; a second Escape does the same", () => {
		const dialog = open({ isDirty: () => true });
		press(document.activeElement as Element, "Escape");
		(dialog.box.querySelector(".nw-confirm button") as HTMLButtonElement).click();
		expect(dialog.box.querySelector(".nw-confirm")).toBeNull();
		expect(dialog.el.isConnected).toBe(true);
		press(document.activeElement as Element, "Escape");
		press(document.activeElement as Element, "Escape");
		expect(dialog.box.querySelector(".nw-confirm")).toBeNull();
		expect(dialog.el.isConnected).toBe(true);
	});

	test("Discard closes", () => {
		const dialog = open({ isDirty: () => true });
		dialog.requestClose();
		const discard = [...dialog.box.querySelectorAll<HTMLButtonElement>(".nw-confirm button")].find((b) => b.textContent === "Discard") as HTMLButtonElement;
		discard.click();
		expect(dialog.el.isConnected).toBe(false);
	});

	test("close() ignores the dirty state", () => {
		const dialog = open({ isDirty: () => true });
		dialog.close();
		expect(dialog.el.isConnected).toBe(false);
	});
});

describe("one dialog at a time", () => {
	test("a second open returns the first instead of stacking", () => {
		const first = open();
		const second = openDialog({ title: "Other", body: [] });
		expect(second).toBe(first);
		expect(document.querySelectorAll(".nw-modal")).toHaveLength(1);
	});

	test("after the first closes, a new one opens", () => {
		const first = open();
		first.close();
		const second = open({ title: "Next" });
		expect(second).not.toBe(first);
		expect(document.querySelectorAll(".nw-modal")).toHaveLength(1);
	});

	test("a dialog removed from the page by the host doesn't block new ones", () => {
		const first = open();
		first.el.remove();
		const second = open({ title: "Fresh" });
		expect(second).not.toBe(first);
		expect(second.el.isConnected).toBe(true);
	});

	test("a hidden dialog gives way to a new one", () => {
		const first = open();
		first.hide();
		const second = open({ title: "Result" });
		expect(second).not.toBe(first);
		second.close();
		first.show();
		expect(first.el.isConnected).toBe(true);
	});
});

describe("dialogForm and dialogFooter", () => {
	test("a footer button submits the form through its form attribute", () => {
		let submitted = 0;
		const form = dialogForm([input()], (event) => {
			event.preventDefault();
			submitted += 1;
		});
		const submit = button({ text: "Send", type: "submit", form: form.id });
		expect(submit.getAttribute("form")).toBe(form.id);
		form.dispatchEvent(new Event("submit", { cancelable: true }));
		expect(submitted).toBe(1);
	});

	test("the footer swaps its hint and actions", () => {
		const footer = dialogFooter({ hint: "Nothing is sent" });
		footer.setHint("Sent to api.openai.com");
		footer.setActions([button({ text: "Copy" })]);
		expect(footer.el.textContent).toContain("Sent to api.openai.com");
		expect(footer.el.querySelectorAll("button")).toHaveLength(1);
	});
});

describe("confirmThen", () => {
	test("runs the action at once when nothing is unsaved", () => {
		const dialog = open({ isDirty: () => false });
		let ran = 0;
		dialog.confirmThen(() => {
			ran += 1;
		});
		expect(ran).toBe(1);
		expect(dialog.el.isConnected).toBe(true);
	});

	test("with unsaved changes it asks first, and only Discard runs the action", () => {
		const dialog = open({ isDirty: () => true });
		const buttons = () => [...dialog.box.querySelectorAll<HTMLButtonElement>(".nw-confirm button")];
		let ran = 0;

		dialog.confirmThen(() => {
			ran += 1;
		});
		expect(ran).toBe(0);
		(buttons()[0] as HTMLButtonElement).click();
		expect(ran).toBe(0);
		expect(buttons()).toHaveLength(0);

		dialog.confirmThen(() => {
			ran += 1;
		});
		(buttons()[1] as HTMLButtonElement).click();
		expect(ran).toBe(1);
		expect(dialog.el.isConnected).toBe(true);
	});
});
