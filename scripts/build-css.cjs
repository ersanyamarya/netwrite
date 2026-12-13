"use strict";
// CSS pipeline. Concatenates ordered partials, in filename order, with no separator:
//   src/styles/*.css          -> dist/styles.css   (injected into LinkedIn by the content scripts)
//   src/styles/options/*.css  -> dist/options.css  (options page, loaded after styles.css)
// Name partials NN-name.css; the number is the cascade order. Gaps are left on purpose
// (00 tokens, 10 reset, 20 host injection, 30 components, 40 surfaces, 50 feedback, 90 responsive).
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");

const bundle = (srcDir, outFile) => {
	const parts = fs
		.readdirSync(srcDir)
		.filter((name) => name.endsWith(".css"))
		.sort();
	if (parts.length === 0) throw new Error(`No CSS partials in ${path.relative(root, srcDir)}`);
	fs.mkdirSync(dist, { recursive: true });
	fs.writeFileSync(outFile, parts.map((name) => fs.readFileSync(path.join(srcDir, name), "utf8")).join(""));
	console.log(`${path.relative(root, outFile)}  <- ${parts.length} partial${parts.length === 1 ? "" : "s"}`);
};

bundle(path.join(root, "src", "styles"), path.join(dist, "styles.css"));
bundle(path.join(root, "src", "styles", "options"), path.join(dist, "options.css"));
