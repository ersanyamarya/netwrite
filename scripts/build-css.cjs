"use strict";
// CSS pipeline. Concatenates ordered partials, in filename order, with no separator:
//   src/styles/*.css                          -> dist/styles.css   (injected into LinkedIn by the content scripts)
//   SHARED_WITH_OPTIONS + src/styles/options/ -> dist/options.css  (the options page, which loads only this file)
// Name partials NN-name.css; the number is the cascade order. Gaps are left on purpose
// (00 tokens, 10 reset, 20 host injection, 30 components, 40 surfaces, 50 feedback, 55-58 UI kit, 90 responsive).
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const dist = path.join(root, "dist");
const stylesDir = path.join(root, "src", "styles");

// The partials the options page needs: tokens, the scoped reset, and the component styles it builds on.
// Host-page injection, the prompt and message surfaces, and the dialog/popover stay content-script only.
const SHARED_WITH_OPTIONS = [
	"00-tokens.css",
	"10-reset.css",
	"30-components.css",
	"50-feedback-and-controls.css",
	"55-kit-primitives.css",
	"57-kit-forms-feedback.css",
];

const cssIn = (dir) =>
	fs
		.readdirSync(dir)
		.filter((name) => name.endsWith(".css"))
		.sort()
		.map((name) => path.join(dir, name));

const write = (outFile, files) => {
	if (files.length === 0) {
		throw new Error(`No CSS partials for ${path.relative(root, outFile)}`);
	}
	fs.mkdirSync(dist, { recursive: true });
	fs.writeFileSync(outFile, files.map((file) => fs.readFileSync(file, "utf8")).join(""));
	console.log(`${path.relative(root, outFile)}  <- ${files.length} partial${files.length === 1 ? "" : "s"}`);
};

write(path.join(dist, "styles.css"), cssIn(stylesDir));

const shared = SHARED_WITH_OPTIONS.map((name) => {
	const file = path.join(stylesDir, name);
	if (!fs.existsSync(file)) {
		throw new Error(`build-css: shared partial missing: ${name}`);
	}
	return file;
});
write(path.join(dist, "options.css"), [...shared, ...cssIn(path.join(stylesDir, "options"))]);
