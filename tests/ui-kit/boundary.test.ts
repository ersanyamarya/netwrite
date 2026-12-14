import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const KIT = resolve(import.meta.dir, "../../src/ui-kit");
const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//gu;
const LINE_COMMENT = /\/\/.*$/gmu;
const CHROME_API = /\bchrome\./u;
const TS_EXTENSION = /\.ts$/u;
const IMPORT = /(?:import|export)\s[^"']*?from\s+["'](?<from>[^"']+)["']|import\(\s*["'](?<dynamic>[^"']+)["']\s*\)/gu;

const walk = (dir: string): string[] =>
	readdirSync(dir).flatMap((entry) => {
		const full = join(dir, entry);
		return statSync(full).isDirectory() ? walk(full) : [full];
	});

const kitFiles = walk(KIT).filter((file) => file.endsWith(".ts"));

/** Specifiers imported by a file, with block comments removed first. */
const importsOf = (source: string): string[] => [...source.replace(BLOCK_COMMENT, "").matchAll(IMPORT)].map((m) => m.groups?.from ?? m.groups?.dynamic ?? "");

describe("src/ui-kit boundary", () => {
	test("there are kit files to check", () => {
		expect(kitFiles.length).toBeGreaterThan(5);
	});

	test("every import stays inside src/ui-kit", () => {
		const outside: string[] = [];
		for (const file of kitFiles) {
			for (const specifier of importsOf(readFileSync(file, "utf8"))) {
				const inside = specifier.startsWith(".") && resolve(file, "..", specifier).startsWith(KIT);
				if (!inside) {
					outside.push(`${relative(KIT, file)} imports "${specifier}"`);
				}
			}
		}
		expect(outside).toEqual([]);
	});

	test("no chrome.* and no innerHTML", () => {
		const offenders: string[] = [];
		for (const file of kitFiles) {
			const code = readFileSync(file, "utf8").replace(BLOCK_COMMENT, "").replace(LINE_COMMENT, "");
			if (CHROME_API.test(code)) {
				offenders.push(`${relative(KIT, file)} uses chrome.*`);
			}
			if (code.includes("innerHTML")) {
				offenders.push(`${relative(KIT, file)} uses innerHTML`);
			}
		}
		expect(offenders).toEqual([]);
	});

	test("the index exports every component file", () => {
		const index = readFileSync(join(KIT, "index.ts"), "utf8");
		for (const folder of ["primitives", "forms", "feedback", "overlay"]) {
			for (const file of walk(join(KIT, folder))) {
				expect(index).toContain(`./${folder}/${relative(join(KIT, folder), file).replace(TS_EXTENSION, "")}`);
			}
		}
	});
});
