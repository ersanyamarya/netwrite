import { expect, test } from "bun:test";

test("a DOM is available and focus works", () => {
	const button = document.createElement("button");
	document.body.append(button);
	button.focus();
	expect(document.activeElement).toBe(button);
	button.remove();
});
