import { afterEach, describe, expect, test } from "bun:test";
import { checksList, confirmBar, linerEmptyState, linerStrip, linerText, showNotice, spinner, statusText } from "../../src/ui-kit";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

afterEach(() => {
	document.body.innerHTML = "";
});

describe("showNotice", () => {
	test("an error is an alert and stays until dismissed", async () => {
		const handle = showNotice({ title: "Couldn't generate", message: "Check the URL", tone: "error", autoHideMs: 10 });
		expect(handle.el.getAttribute("role")).toBe("alert");
		await wait(40);
		expect(handle.el.isConnected).toBe(true);
		(handle.el.querySelector(".nw-notice__dismiss") as HTMLButtonElement).click();
		expect(handle.el.isConnected).toBe(false);
	});

	test("an info notice is a status and fades out", async () => {
		const handle = showNotice({ title: "Saved", autoHideMs: 15 });
		expect(handle.el.getAttribute("role")).toBe("status");
		await wait(50);
		expect(handle.el.isConnected).toBe(false);
	});

	test("it waits while focus is inside and fades once focus leaves", async () => {
		const handle = showNotice({ title: "Saved", autoHideMs: 15 });
		handle.el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
		await wait(50);
		expect(handle.el.isConnected).toBe(true);
		handle.el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
		await wait(60);
		expect(handle.el.isConnected).toBe(false);
	});

	test("it waits while the pointer is over it", async () => {
		const handle = showNotice({ title: "Saved", autoHideMs: 15 });
		handle.el.dispatchEvent(new MouseEvent("mouseenter"));
		await wait(50);
		expect(handle.el.isConnected).toBe(true);
		handle.el.dispatchEvent(new MouseEvent("mouseleave"));
		await wait(50);
		expect(handle.el.isConnected).toBe(false);
	});

	test("a new notice replaces the old one", () => {
		const first = showNotice({ title: "One", tone: "error" });
		const second = showNotice({ title: "Two", tone: "error" });
		expect(first.el.isConnected).toBe(false);
		expect(second.el.isConnected).toBe(true);
		expect(document.querySelectorAll(".nw-notice")).toHaveLength(1);
	});

	test("an action runs and dismisses", () => {
		let ran = false;
		const handle = showNotice({
			title: "Open the options",
			tone: "error",
			action: {
				label: "Open",
				onClick: () => {
					ran = true;
				},
			},
		});
		(handle.el.querySelector(".nw-notice__action") as HTMLButtonElement).click();
		expect(ran).toBe(true);
		expect(handle.el.isConnected).toBe(false);
	});
});

describe("statusText", () => {
	test("is a polite live region with an icon per tone", () => {
		const status = statusText();
		expect(status.el.getAttribute("role")).toBe("status");
		expect(status.el.getAttribute("aria-live")).toBe("polite");
		status.set("Saved", "success");
		expect(status.el.textContent).toBe("Saved");
		expect(status.el.dataset.tone).toBe("success");
		expect(status.el.querySelector("svg")).not.toBeNull();
		status.set("");
		expect(status.el.querySelector("svg")).toBeNull();
	});
});

describe("checksList", () => {
	test("is hidden until updated, lists issues with fixes, and shows the all-clear", () => {
		let fixed = 0;
		const checks = checksList({ title: "Worth a look", okText: "All clear" });
		expect(checks.el.hidden).toBe(true);
		checks.update([
			{
				label: "2 em dashes",
				fix: {
					text: "Fix punctuation",
					run: () => {
						fixed += 1;
					},
				},
			},
			{ label: "Too long" },
		]);
		expect(checks.el.hidden).toBe(false);
		expect(checks.el.querySelectorAll("li")).toHaveLength(2);
		(checks.el.querySelector(".nw-link") as HTMLButtonElement).click();
		expect(fixed).toBe(1);
		checks.update([]);
		expect(checks.el.textContent).toBe("All clear");
		expect(checks.el.dataset.state).toBe("ok");
	});
});

describe("spinner", () => {
	test("has a text alternative", () => {
		const node = spinner("Generating");
		expect(node.getAttribute("role")).toBe("status");
		expect(node.textContent).toBe("Generating");
	});
});

describe("linerStrip", () => {
	test("says where the text stays or goes", () => {
		expect(linerText()).toBe("Stays on this page");
		expect(linerText("  ")).toBe("Stays on this page");
		expect(linerText("api.openai.com")).toBe("Sent to api.openai.com when you generate");
	});

	test("the label is never inside the patterned element", () => {
		const strip = linerStrip({ destination: "localhost:11434" });
		document.body.append(strip.el);
		const edge = strip.el.querySelector(".nw-liner__edge") as HTMLElement;
		expect(edge.getAttribute("aria-hidden")).toBe("true");
		expect(edge.textContent).toBe("");
		const label = strip.el.querySelector(".nw-liner__label") as HTMLElement;
		expect(label.textContent).toBe("Sent to localhost:11434 when you generate");
		expect(edge.contains(label)).toBe(false);
	});

	test("setDestination switches between local and remote", () => {
		const strip = linerStrip();
		expect(strip.el.dataset.destination).toBe("local");
		strip.setDestination("api.openai.com");
		expect(strip.el.dataset.destination).toBe("remote");
		strip.setDestination();
		expect(strip.el.querySelector(".nw-liner__label")?.textContent).toBe("Stays on this page");
	});

	test("the empty state keeps its message outside the pattern", () => {
		const empty = linerEmptyState("No comments to reference");
		expect(empty.querySelector(".nw-liner__edge")?.textContent).toBe("");
		expect(empty.textContent).toBe("No comments to reference");
	});
});

describe("confirmBar", () => {
	test("puts the safe choice first in focus, and each button reports its answer", () => {
		const answers: string[] = [];
		const bar = confirmBar({
			message: "Remove OpenAI?",
			confirmLabel: "Remove",
			cancelLabel: "Keep",
			onConfirm: () => answers.push("confirm"),
			onCancel: () => answers.push("cancel"),
		});
		document.body.append(bar.el);
		bar.focusCancel();
		expect(document.activeElement?.textContent).toBe("Keep");
		expect(bar.el.getAttribute("aria-label")).toBe("Remove OpenAI?");
		const [keep, remove] = [...bar.el.querySelectorAll("button")] as [HTMLButtonElement, HTMLButtonElement];
		keep.click();
		remove.click();
		expect(answers).toEqual(["cancel", "confirm"]);
		expect(remove.classList.contains("nw-btn--danger")).toBe(true);
	});

	test("Escape cancels without reaching anything underneath", () => {
		let cancelled = 0;
		const bar = confirmBar({
			message: "Sure?",
			onConfirm: () => undefined,
			onCancel: () => {
				cancelled += 1;
			},
		});
		document.body.append(bar.el);
		let reached = false;
		document.body.addEventListener("keydown", () => {
			reached = true;
		});
		bar.el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
		expect(cancelled).toBe(1);
		expect(reached).toBe(false);
	});
});
