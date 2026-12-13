import { describe, expect, test } from "bun:test";
import { countWords, normalizeWhitespace } from "../../src/lib/text";

describe("countWords", () => {
	test("is 0 for empty and whitespace-only text", () => {
		expect(countWords("")).toBe(0);
		expect(countWords("   \n\t  ")).toBe(0);
	});

	test("counts words across spaces and newlines", () => {
		expect(countWords("one two  three")).toBe(3);
		expect(countWords("one\ntwo\n\nthree")).toBe(3);
	});

	test("treats punctuation as part of a word", () => {
		expect(countWords("Hello, world! It's 5-6 days.")).toBe(5);
	});
});

describe("normalizeWhitespace", () => {
	test("collapses runs and trims", () => {
		expect(normalizeWhitespace("  a \n\n b\t c  ")).toBe("a b c");
		expect(normalizeWhitespace(undefined)).toBe("");
	});
});
