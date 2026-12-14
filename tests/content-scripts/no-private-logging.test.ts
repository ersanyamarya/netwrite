import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const SRC = resolve(import.meta.dir, "../../src");
const CONSOLE_LOG = /console\.log\(/u;
const WARN_WITH_TEXT = /console\.warn\([^)]*\b(?:postText|comments|messages|snapshot|senderName)\b/u;

const walk = (dir: string): string[] =>
	readdirSync(dir).flatMap((entry) => {
		const full = join(dir, entry);
		return statSync(full).isDirectory() ? walk(full) : [full];
	});

const files = walk(SRC).filter((file) => file.endsWith(".ts"));

describe("what Netwrite writes to the page console", () => {
	test("never logs the text it reads from LinkedIn (posts, messages, profiles)", () => {
		const offenders = files.filter((file) => CONSOLE_LOG.test(readFileSync(file, "utf8")));
		expect(offenders).toEqual([]);
	});

	test("warnings carry schema issues only, not the content they were about", () => {
		const offenders = files.filter((file) => WARN_WITH_TEXT.test(readFileSync(file, "utf8").replace(/\n\s*/gu, " ")));
		expect(offenders).toEqual([]);
	});
});
