import { afterEach, describe, expect, test } from "bun:test";
import { detectHostTheme, isDarkColor, parseRgb, startHostTheme } from "../../src/lib/host-theme";

afterEach(() => {
	document.documentElement.removeAttribute("class");
	document.documentElement.removeAttribute("data-nw-theme");
	document.documentElement.removeAttribute("data-nw-theme-observer");
	document.body.removeAttribute("class");
	document.body.removeAttribute("style");
});

describe("parseRgb / isDarkColor", () => {
	test("parses rgb, rgba and space-separated forms", () => {
		expect(parseRgb("rgb(10, 20, 30)")).toEqual({ r: 10, g: 20, b: 30, a: 1 });
		expect(parseRgb("rgba(10, 20, 30, 0.5)")).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
		expect(parseRgb("rgb(10 20 30 / 50%)")).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
		expect(parseRgb("transparent")).toBeUndefined();
	});

	test("tells dark from light and refuses transparent colours", () => {
		expect(isDarkColor("rgb(0, 0, 0)")).toBe(true);
		expect(isDarkColor("rgb(27, 31, 35)")).toBe(true);
		expect(isDarkColor("rgb(244, 242, 238)")).toBe(false);
		expect(isDarkColor("rgba(0, 0, 0, 0)")).toBeUndefined();
	});
});

describe("detectHostTheme", () => {
	test("an explicit theme class wins", () => {
		document.documentElement.className = "theme theme--dark";
		expect(detectHostTheme()).toBe("dark");
		document.documentElement.className = "theme--light";
		expect(detectHostTheme()).toBe("light");
	});

	test("without a marker it reads the body background", () => {
		document.body.style.backgroundColor = "rgb(20, 24, 30)";
		expect(detectHostTheme()).toBe("dark");
		document.body.style.backgroundColor = "rgb(250, 250, 250)";
		expect(detectHostTheme()).toBe("light");
	});

	test("falls back to light when nothing can be read", () => {
		expect(detectHostTheme()).toBe("light");
	});
});

describe("startHostTheme", () => {
	test("sets the attribute and follows later class changes", async () => {
		document.documentElement.className = "theme--dark";
		const stop = startHostTheme();
		expect(document.documentElement.getAttribute("data-nw-theme")).toBe("dark");

		document.documentElement.className = "theme--light";
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(document.documentElement.getAttribute("data-nw-theme")).toBe("light");
		stop();
	});

	test("a second call shares the first observer", () => {
		const stop = startHostTheme();
		const again = startHostTheme();
		expect(document.documentElement.getAttribute("data-nw-theme-observer")).toBe("true");
		again();
		stop();
		expect(document.documentElement.hasAttribute("data-nw-theme-observer")).toBe(false);
	});
});
