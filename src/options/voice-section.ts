/** "Your writing voice": up to five samples that are added to every prompt so generated text sounds like you. */
import { formatVoiceSamples, loadVoiceSamples, MAX_VOICE_SAMPLE_LENGTH, MAX_VOICE_SAMPLES, parseVoiceSamples, saveVoiceSamples } from "../lib/voice-settings";
import { button, confirmBar, el, field, textArea } from "../ui-kit";
import type { Section } from "./section";
import { card, sectionStatus } from "./section";

export const createVoiceSection = (): Section => {
	const samples = textArea({
		rows: 10,
		spellcheck: false,
		placeholder: "Paste a few comments or messages you wrote and liked. Put a line with --- between samples.",
	});
	const status = sectionStatus();
	const labelled = field({ label: "Samples of your own writing", control: samples, hint: "Up to five samples." });
	const confirmHost = el("div", { className: "nw-options__confirm" });

	const syncHint = () => {
		const count = parseVoiceSamples(samples.value).length;
		labelled.setHint(
			`${count} of ${MAX_VOICE_SAMPLES} samples, up to ${MAX_VOICE_SAMPLE_LENGTH} characters each. 3 to 5 is plenty. They are added to every prompt, so leave out anything private.`
		);
	};
	samples.addEventListener("input", () => {
		status.set("");
		syncHint();
	});

	const clear = button({ text: "Clear" });
	const save = button({ text: "Save", variant: "primary", type: "submit" });
	const form = card("Your writing voice", [labelled.el, status.el, confirmHost, el("div", { className: "nw-options__actions" }, [clear, save])], "form");
	form.setAttribute("autocomplete", "off");

	const store = async (list: string[], message: string) => {
		try {
			await saveVoiceSamples(list);
		} catch (error) {
			status.set(error instanceof Error ? error.message : "Couldn't save your samples.", "error");
			return;
		}
		samples.value = formatVoiceSamples(list);
		syncHint();
		status.set(message, "success");
	};

	form.addEventListener("submit", (event) => {
		event.preventDefault();
		const list = parseVoiceSamples(samples.value);
		store(list, list.length ? "Saved. New prompts include these samples." : "Saved. Prompts no longer include writing samples.");
	});

	// Clearing deletes saved text, so it asks first, inline, instead of a blocking browser prompt.
	clear.addEventListener("click", () => {
		if (confirmHost.firstChild) {
			return;
		}
		const bar = confirmBar({
			message: "Clear all your writing samples?",
			confirmLabel: "Clear",
			cancelLabel: "Keep them",
			onCancel: () => {
				bar.el.remove();
				clear.focus();
			},
			onConfirm: () => {
				bar.el.remove();
				store([], "Cleared.");
				clear.focus();
			},
		});
		confirmHost.append(bar.el);
		bar.focusCancel();
	});

	return {
		el: form,
		load: async () => {
			samples.value = formatVoiceSamples(await loadVoiceSamples());
			syncHint();
		},
	};
};
