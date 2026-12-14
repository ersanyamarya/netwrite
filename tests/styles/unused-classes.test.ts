import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "../..");
const STYLES = join(ROOT, "src/styles");
const CSS_CLASS = /\.(?<name>nw-[a-z0-9_-]+)/gu;
const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//gu;
const DANGLING_SELECTOR = /[a-z0-9_-]\s*\n\s*\/\*/u;
const BEM_PARTS = /^(?<block>.*?)(?<separator>--|__)(?<rest>.+)$/u;

const walk = (dir: string): string[] =>
	readdirSync(dir).flatMap((entry) => {
		const full = join(dir, entry);
		return statSync(full).isDirectory() ? walk(full) : [full];
	});

/** Every `.nw-*` class a stylesheet defines or uses in a selector. Comments are ignored. */
const classesIn = (css: string): string[] => [...css.replace(BLOCK_COMMENT, "").matchAll(CSS_CLASS)].map((m) => m.groups?.name as string);

const cssClasses = [
	...new Set(
		walk(STYLES)
			.filter((f) => f.endsWith(".css"))
			.flatMap((f) => classesIn(readFileSync(f, "utf8")))
	),
];

const sources = [...walk(join(ROOT, "src")).filter((f) => f.endsWith(".ts")), ...walk(join(ROOT, "public")).filter((f) => f.endsWith(".html"))]
	.map((f) => readFileSync(f, "utf8"))
	.join("\n");

/**
 * A class counts as used when its name appears in the code or the HTML, or when the code builds it:
 * `nw-btn--${variant}` for `nw-btn--primary`, or `${PREFIX}__chip` for `nw-quick-replies__chip`.
 */
const isReferenced = (name: string): boolean => {
	if (sources.includes(name)) {
		return true;
	}
	const parts = BEM_PARTS.exec(name);
	if (!parts) {
		return false;
	}
	const { block, separator, rest } = parts.groups as { block: string; rest: string; separator: string };
	return sources.includes(`${block}${separator}\${`) || sources.includes(`}${separator}${rest}`);
};

describe("stylesheet syntax", () => {
	const files = walk(STYLES).filter((f) => f.endsWith(".css"));

	test("braces balance in every partial, so a bad edit can't swallow the next rule", () => {
		for (const file of files) {
			let depth = 0;
			for (const char of readFileSync(file, "utf8").replace(BLOCK_COMMENT, "")) {
				if (char === "{") {
					depth += 1;
				}
				if (char === "}") {
					depth -= 1;
				}
				expect(depth).toBeGreaterThanOrEqual(0);
			}
			expect(depth).toBe(0);
		}
	});

	test("no selector is left dangling before a comment", () => {
		for (const file of files) {
			expect(readFileSync(file, "utf8")).not.toMatch(DANGLING_SELECTOR);
		}
	});
});

describe("stylesheet hygiene", () => {
	test("there are classes to check", () => {
		expect(cssClasses.length).toBeGreaterThan(50);
	});

	test("every .nw-* class in src/styles is used by the code or the HTML", () => {
		expect(cssClasses.filter((name) => !isReferenced(name)).sort()).toEqual([]);
	});

	test("the check itself recognises built class names", () => {
		expect(isReferenced("nw-btn--danger")).toBe(true);
		expect(isReferenced("nw-definitely-not-a-class")).toBe(false);
	});
});
