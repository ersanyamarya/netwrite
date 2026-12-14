/** Which provider "Generate" uses: a dropdown when several are saved, otherwise just its name and model. */
import type { AiStatus } from "../../lib/ai-bridge";
import { select } from "../../ui-kit";

type ProviderPickerOptions = {
	status: AiStatus | undefined;
	/** Switches the provider in use; resolves to the new status, or undefined when the extension didn't answer. */
	setActive: (id: string) => Promise<AiStatus | undefined>;
	onChanged: (status: AiStatus) => void;
	onFailed: () => void;
};

/** The host the text would be sent to (`api.openai.com`, `localhost:11434`), or undefined when nothing is configured. */
export const destinationOf = (status: AiStatus | undefined): string | undefined => (status?.configured ? status.host : undefined);

export const providerPicker = ({ status, setActive, onChanged, onFailed }: ProviderPickerOptions): Node | string => {
	const providers = status?.providers ?? [];
	if (providers.length < 2) {
		return `${status?.providerName} · ${status?.model}`;
	}

	const picker = select(
		providers.map((p) => ({ value: p.id, label: `${p.name} · ${p.model}` })),
		status?.activeId
	);
	picker.classList.add("nw-select--inline");
	picker.setAttribute("aria-label", "Provider to generate with");
	picker.addEventListener("change", async () => {
		const next = await setActive(picker.value);
		if (next) {
			onChanged(next);
			return;
		}
		picker.value = status?.activeId ?? "";
		onFailed();
	});
	return picker;
};
