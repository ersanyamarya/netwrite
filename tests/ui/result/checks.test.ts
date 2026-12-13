import { describe, expect, test } from "bun:test";
import { collectIssues, describeLength, findLengthProblems } from "../../../src/ui/result/checks";

describe("describeLength", () => {
	test("words and characters", () => {
		expect(describeLength("one two three")).toBe("3 words · 13 characters");
	});
});

describe("findLengthProblems", () => {
	test("flags text over the character limit", () => {
		const issues = findLengthProblems("x".repeat(210), { maxChars: 200 });
		expect(issues.map((i) => i.label)).toEqual(["10 characters over the 200 limit"]);
	});

	test("flags a draft far longer than its neighbours, but not a short one", () => {
		const long = "word ".repeat(100);
		expect(findLengthProblems(long, { typicalWords: 20 })).toHaveLength(1);
		expect(findLengthProblems("word ".repeat(30), { typicalWords: 20 })).toHaveLength(0);
		expect(findLengthProblems(long, {})).toHaveLength(0);
	});
});

describe("collectIssues", () => {
	test("offers one Fix punctuation action for all mechanical issues, and applies it", () => {
		let fixed = "";
		const issues = collectIssues("This works — and “quotes” too.", {}, (text) => {
			fixed = text;
		});
		const withFix = issues.filter((i) => i.fix);
		expect(withFix).toHaveLength(1);
		expect(issues.length).toBeGreaterThanOrEqual(2);
		withFix[0]?.fix?.run();
		expect(fixed).not.toContain("—");
		expect(fixed).not.toContain("“");
	});

	test("lists length problems before AI tells, and nothing for clean text", () => {
		const issues = collectIssues(`${"x".repeat(205)} delve`, { maxChars: 200 }, () => undefined);
		expect(issues[0]?.label).toContain("over the 200 limit");
		expect(issues.some((i) => i.label.includes("delve"))).toBe(true);
		expect(collectIssues("A plain, specific sentence about our pilot.", {}, () => undefined)).toEqual([]);
	});
});
