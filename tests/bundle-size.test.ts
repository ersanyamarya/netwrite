import { beforeAll, describe, expect, test } from "bun:test";
import { statSync } from "node:fs";
import { join } from "node:path";

/**
 * These scripts load on LinkedIn pages, so each has a size budget in bytes. Sizes after dropping
 * Zod were 127,981 (editable-text-area), 121,395 (profile) and 116,750 (job-description); each
 * budget is about 10 percent above that. Raise one only on purpose, and say why in the commit.
 */
const BUDGETS: Record<string, number> = {
	"editable-text-area.js": 141_000,
	"profile.js": 134_000,
	"job-description.js": 129_000,
};

const DIST = join(import.meta.dir, "..", "dist", "src", "content-scripts");

beforeAll(() => {
	const build = Bun.spawnSync(["bun", "run", "build"], { cwd: join(import.meta.dir, "..") });
	if (build.exitCode !== 0) {
		throw new Error(`build failed:\n${build.stderr.toString()}`);
	}
}, 120_000);

describe("content script size", () => {
	for (const [file, budget] of Object.entries(BUDGETS)) {
		test(`${file} stays within ${budget} bytes`, () => {
			const { size } = statSync(join(DIST, file));
			expect(size, `${file} is ${size} bytes; its budget is ${budget}`).toBeLessThanOrEqual(budget);
		});
	}
});
