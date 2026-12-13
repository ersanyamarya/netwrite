import { describe, expect, test } from "bun:test";
import { applySignature, cleanSignerName, formatSignOff, MAX_SIGNER_NAME_LENGTH } from "../../src/lib/signature";

describe("formatSignOff", () => {
	test("regards uses the full name, best uses the first name", () => {
		expect(formatSignOff("regards", "Ada Lovelace")).toBe("Regards,\nAda Lovelace");
		expect(formatSignOff("best", "Ada Lovelace")).toBe("Best, Ada");
	});

	test("a single-word name works in both styles", () => {
		expect(formatSignOff("regards", "Madonna")).toBe("Regards,\nMadonna");
		expect(formatSignOff("best", "Madonna")).toBe("Best, Madonna");
	});

	test("a missing, blank or whitespace-only name gives no sign-off", () => {
		expect(formatSignOff("regards")).toBe("");
		expect(formatSignOff("best", "")).toBe("");
		expect(formatSignOff("regards", "  \n\t ")).toBe("");
	});
});

describe("applySignature", () => {
	const template = "Hi {name},\n\nThanks.\n\n{signoff:regards}";

	test("fills the token on its own paragraph", () => {
		expect(applySignature(template, "Ada Lovelace")).toBe("Hi {name},\n\nThanks.\n\nRegards,\nAda Lovelace");
	});

	test("drops the token and the blank lines before it when the name is unknown", () => {
		expect(applySignature(template, "")).toBe("Hi {name},\n\nThanks.");
		expect(applySignature(template, undefined)).toBe("Hi {name},\n\nThanks.");
	});

	test("handles the best style and a template without a token", () => {
		expect(applySignature("Hi.\n\n{signoff:best}", "Ada Lovelace")).toBe("Hi.\n\nBest, Ada");
		expect(applySignature("No token here.", "Ada")).toBe("No token here.");
	});

	test("never leaves another person's name behind", () => {
		expect(applySignature(template, "")).not.toContain("Sanyam");
	});
});

describe("cleanSignerName", () => {
	test("collapses whitespace and trims", () => {
		expect(cleanSignerName("  Ada \n  Lovelace  ")).toBe("Ada Lovelace");
	});

	test("caps the length and rejects non-strings", () => {
		expect(cleanSignerName("x".repeat(200))).toHaveLength(MAX_SIGNER_NAME_LENGTH);
		expect(cleanSignerName(42)).toBe("");
		expect(cleanSignerName(undefined)).toBe("");
	});
});
