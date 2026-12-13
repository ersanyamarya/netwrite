import { afterEach, describe, expect, test } from "bun:test";
import { claimIntroLabel, createIdeaButton, dismissIntroLabel } from "../../src/ui/idea-button";

afterEach(() => {
	document.documentElement.removeAttribute("data-nw-intro");
	document.body.innerHTML = "";
});

describe("createIdeaButton", () => {
	test("is a named button in the Netwrite scope", () => {
		const button = createIdeaButton(() => undefined, "Draft a comment");
		expect(button.getAttribute("aria-label")).toBe("Draft a comment");
		expect(button.classList.contains("nw-root")).toBe(true);
		expect(button.classList.contains("nw-idea-button")).toBe(true);
		expect(button.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
	});

	test("the first button on a page shows the word Draft, and keeps its full accessible name", () => {
		const first = createIdeaButton(() => undefined, "Draft a comment");
		const second = createIdeaButton(() => undefined, "Draft a comment");
		expect(first.textContent).toBe("Draft");
		expect(first.getAttribute("aria-label")).toBe("Draft a comment");
		expect(second.textContent).toBe("");
	});

	test("using any button hides the label everywhere and it stays hidden", () => {
		const first = createIdeaButton(() => undefined, "Draft a comment");
		const second = createIdeaButton(() => undefined, "Draft a comment");
		document.body.append(first, second);
		second.click();
		expect(first.textContent).toBe("");
		expect(document.documentElement.getAttribute("data-nw-intro")).toBe("seen");
		expect(createIdeaButton(() => undefined).textContent).toBe("");
	});

	test("click calls the handler with the button", () => {
		let received: HTMLButtonElement | undefined;
		const button = createIdeaButton((target) => {
			received = target;
		});
		button.click();
		expect(received).toBe(button);
	});

	test("the first-use word can match a different label, so the visible text is part of the name", () => {
		const button = createIdeaButton(() => undefined, "Quick replies", "idea", "Quick replies");
		expect(button.textContent).toBe("Quick replies");
		expect(button.getAttribute("aria-label")).toBe("Quick replies");
	});

	test("takes a different icon", () => {
		const button = createIdeaButton(() => undefined, "Draft a connection note", "connect");
		expect(button.querySelectorAll("path").length).toBe(4);
	});
});

describe("claimIntroLabel", () => {
	test("is granted once per page session", () => {
		expect(claimIntroLabel()).toBe(true);
		expect(claimIntroLabel()).toBe(false);
		dismissIntroLabel();
		expect(claimIntroLabel()).toBe(false);
	});
});
