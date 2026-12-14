/**
 * Options page: the providers "Generate" can use, the name presets are signed with, and the writing
 * samples added to every prompt. Each section is built from the UI kit in its own module; this file
 * only mounts them, and follows the operating system's light or dark theme.
 */
import { startPreferredTheme } from "../lib/host-theme";
import { el } from "../ui-kit";
import { createProvidersSection } from "./providers-section";
import { createSignoffSection } from "./signoff-section";
import { createVoiceSection } from "./voice-section";

startPreferredTheme();

const app = document.querySelector("#app");
if (!app) {
	throw new Error("Netwrite options page: #app is missing.");
}

const sections = [createProvidersSection(), createSignoffSection(), createVoiceSection()];

app.append(
	el("header", {}, [
		el("h1", { className: "nw-options__title" }, ["Netwrite"]),
		el("p", { className: "nw-hint" }, [
			"Optional. Connect one or more OpenAI-compatible APIs to generate replies inside LinkedIn instead of copying the prompt into another AI chat.",
		]),
	]),
	...sections.map((section) => section.el)
);

for (const section of sections) {
	section.load();
}
