/** "Name for sign-offs": the quick-reply presets end with it, and with no name they end with no signature. */
import { cleanSignerName } from "../lib/signature";
import { loadSignerName, saveSignerName } from "../lib/signer-settings";
import { button, el, field, input } from "../ui-kit";
import type { Section, } from "./section";
import { card, sectionStatus } from "./section";

export const createSignoffSection = (): Section => {
	const name = input({ maxLength: 80, placeholder: "e.g. Ada Lovelace", autocomplete: "name", spellcheck: false });
	const status = sectionStatus();
	name.addEventListener("input", () => status.set(""));

	const save = button({ text: "Save", variant: "primary", type: "submit" });
	const form = card(
		"Your name",
		[
			field({
				label: "Name for sign-offs",
				control: name,
				hint: 'Quick-reply presets end with "Regards," and this name. Leave it empty to use the name LinkedIn shows for you, or no sign-off if it can\'t be read.',
			}).el,
			status.el,
			el("div", { className: "nw-options__actions" }, [save]),
		],
		"form"
	);
	form.setAttribute("autocomplete", "off");

	form.addEventListener("submit", async (event) => {
		event.preventDefault();
		try {
			await saveSignerName(name.value);
			name.value = cleanSignerName(name.value);
			status.set(name.value ? "Saved. Presets will be signed with this name." : "Saved. Presets use the name LinkedIn shows, or no sign-off.", "success");
		} catch (error) {
			status.set(error instanceof Error ? error.message : "Couldn't save your name.", "error");
		}
	});

	return {
		el: form,
		load: async () => {
			name.value = await loadSignerName();
		},
	};
};
