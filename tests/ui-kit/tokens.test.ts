import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ThemeName } from "../../src/ui-kit/tokens";
import { colors, contrastRatio, scale, scaleToCssVariables, toCssVariables } from "../../src/ui-kit/tokens";

const THEMES: ThemeName[] = ["light", "dark"];
const TEXT_MIN = 4.5;
const CONTROL_MIN = 3;
const ROOT_BLOCK = /:root\s*\{/u;

describe("contrastRatio", () => {
	test("matches known WCAG values", () => {
		expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
		expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
		expect(contrastRatio("#fff", "#fff")).toBe(1);
	});

	test("rejects non-hex colours", () => {
		expect(() => contrastRatio("rgba(0,0,0,0.5)", "#fff")).toThrow();
	});
});

describe.each(THEMES)("%s theme contrast", (theme) => {
	const c = colors[theme];
	const surfaces = [c.bg, c.bgMuted, c.bgHover];

	test("text and muted text are at least 4.5:1 on every surface", () => {
		for (const surface of surfaces) {
			expect(contrastRatio(c.text, surface)).toBeGreaterThanOrEqual(TEXT_MIN);
			expect(contrastRatio(c.textMuted, surface)).toBeGreaterThanOrEqual(TEXT_MIN);
		}
	});

	test("links, danger and success text are at least 4.5:1 on the paper and muted surfaces", () => {
		for (const surface of [c.bg, c.bgMuted]) {
			expect(contrastRatio(c.link, surface)).toBeGreaterThanOrEqual(TEXT_MIN);
			expect(contrastRatio(c.danger, surface)).toBeGreaterThanOrEqual(TEXT_MIN);
			expect(contrastRatio(c.success, surface)).toBeGreaterThanOrEqual(TEXT_MIN);
		}
	});

	test("text on the primary fill is at least 4.5:1, resting and hovered", () => {
		expect(contrastRatio(c.primaryContrast, c.primary)).toBeGreaterThanOrEqual(TEXT_MIN);
		expect(contrastRatio(c.primaryContrast, c.primaryHover)).toBeGreaterThanOrEqual(TEXT_MIN);
	});

	test("control borders, icons and the focus ring are at least 3:1 on the paper and muted surfaces", () => {
		for (const surface of [c.bg, c.bgMuted]) {
			expect(contrastRatio(c.border, surface)).toBeGreaterThanOrEqual(CONTROL_MIN);
			expect(contrastRatio(c.icon, surface)).toBeGreaterThanOrEqual(CONTROL_MIN);
			expect(contrastRatio(c.focus, surface)).toBeGreaterThanOrEqual(CONTROL_MIN);
		}
	});
});

describe("scales", () => {
	test("five type sizes and at most four radii", () => {
		expect(Object.keys(scale.fontSize)).toHaveLength(5);
		expect(Object.keys(scale.radius).length).toBeLessThanOrEqual(4);
		expect(scale.fontSize.draft).toBe(15);
	});

	test("layers stack popover under modal under notice", () => {
		expect(scale.zIndex.popover).toBeLessThan(scale.zIndex.modal);
		expect(scale.zIndex.modal).toBeLessThan(scale.zIndex.notice);
	});

	test("spacing is a 4px scale", () => {
		for (const size of Object.values(scale.space)) {
			expect(size % 4).toBe(0);
		}
	});
});

/** Reads `property: value;` pairs from the first CSS block that opens with `selector {`. */
const readBlock = (css: string, selector: string): Record<string, string> => {
	const start = css.indexOf(`${selector} {`);
	if (start === -1) {
		throw new Error(`No block for ${selector}`);
	}
	const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
	const out: Record<string, string> = {};
	for (const declaration of body.split(";")) {
		const [name, ...value] = declaration.split(":");
		if (name?.trim().startsWith("--")) {
			out[name.trim()] = value.join(":").trim();
		}
	}
	return out;
};

describe("src/styles/00-tokens.css mirrors tokens.ts", () => {
	const css = readFileSync(join(import.meta.dir, "../../src/styles/00-tokens.css"), "utf8");

	test("the light theme and the scales live on .nw-root", () => {
		expect(readBlock(css, ".nw-root")).toEqual({ ...toCssVariables("light"), ...scaleToCssVariables() });
	});

	test("the dark theme lives on [data-nw-theme=dark] .nw-root", () => {
		expect(readBlock(css, '[data-nw-theme="dark"] .nw-root')).toEqual(toCssVariables("dark"));
	});

	test("tokens are not defined on :root", () => {
		expect(css).not.toMatch(ROOT_BLOCK);
		expect(css).not.toContain("color-scheme: light");
	});
});
