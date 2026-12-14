/**
 * Providers: keep several OpenAI-compatible APIs (base URL, token, model), choose the one "Generate" uses,
 * and edit them. Saving (or loading models) asks Chrome for access to that one server's origin.
 */
import { describeAiError, listModels } from "../lib/ai-client";
import type { AiConnection, AiProvider, AiProviders } from "../lib/ai-settings";
import { activeProvider, hostOf, loadProviders, normalizeBaseUrl, originPattern, saveProviders } from "../lib/ai-settings";
import {
	badge,
	button,
	confirmBar,
	el,
	field,
	inlineField,
	input,
	linerEmptyState,
	select,
	setButtonBusy,
	setButtonText,
	setSelectOptions,
	uid,
} from "../ui-kit";
import type { Section } from "./section";
import { card, sectionStatus } from "./section";

const CUSTOM_MODEL = "__custom__";

/** Shown in the form while adding a new provider. */
const BLANK_PROVIDER: Omit<AiProvider, "id"> = { name: "", baseUrl: "", apiKey: "", model: "", models: [] };

export const createProvidersSection = (): Section => {
	let state: AiProviders = { providers: [] };
	/** The provider shown in the form; undefined while adding a new one. */
	let editingId: string | undefined;
	/** Models found the last time the list was loaded for the provider in the form. */
	let knownModels: string[] = [];

	// --- Elements ---

	const status = sectionStatus();
	const nameInput = input({ placeholder: "e.g. OpenAI, or Ollama (local)", spellcheck: false });
	const baseUrlInput = input({ type: "url", placeholder: "https://api.openai.com/v1", required: true });
	const apiKeyInput = input({ type: "password", placeholder: "sk-...", spellcheck: false });
	const toggleKeyBtn = button({ text: "Show" });
	const modelSelect = select([]);
	const modelCustom = input({ placeholder: "Model name, or load the list", spellcheck: false });
	const loadModelsBtn = button({ text: "Load models" });
	const saveBtn = button({ text: "Save", variant: "primary", type: "submit" });
	const removeBtn = button({ text: "Remove" });
	const addBtn = button({ text: "Add provider" });
	const list = el("div", { className: "nw-providers", role: "radiogroup" });
	list.setAttribute("aria-label", "Provider in use");
	const empty = linerEmptyState("No providers yet. Fill in the form below to add one.");
	const formHeading = el("h3", { className: "nw-options__subheading" }, ["Add provider"]);
	const confirmHost = el("div", { className: "nw-options__confirm" });

	const nameField = field({ label: "Name", control: nameInput, hint: "Shown when you switch providers. Defaults to the server's address." });
	const urlField = field({
		label: "Base URL",
		control: baseUrlInput,
		hint: "OpenAI, OpenRouter, Groq, or a local server such as Ollama (http://localhost:11434/v1) or LM Studio (http://localhost:1234/v1).",
	});
	const keyField = inlineField({
		label: "API token",
		labelFor: apiKeyInput,
		controls: [apiKeyInput, toggleKeyBtn],
		hint: "Leave empty for local servers that don't need one. Encrypted and kept only in this browser profile, never synced.",
	});
	const modelField = inlineField({ label: "Model", labelFor: modelCustom, controls: [modelSelect, modelCustom, loadModelsBtn], hint: "" });
	modelSelect.id = uid("nw-model");
	modelSelect.setAttribute("aria-label", "Model");

	const form = el("form", { className: "nw-options__form", autocomplete: "off" }, [
		formHeading,
		nameField.el,
		urlField.el,
		keyField.el,
		modelField.el,
		status.el,
		confirmHost,
		el("div", { className: "nw-options__actions" }, [removeBtn, saveBtn]),
	]);

	const section = card("Providers", [
		el("div", { className: "nw-options__heading-row" }, [
			el("small", { className: "nw-hint" }, ["The one marked In use generates replies inside LinkedIn."]),
			addBtn,
		]),
		list,
		empty,
		form,
	]);

	// --- Helpers ---

	/** Reads the URL and token fields, or shows why the URL is invalid and returns undefined. */
	const readConnection = (): AiConnection | undefined => {
		try {
			return { baseUrl: normalizeBaseUrl(baseUrlInput.value), apiKey: apiKeyInput.value.trim() };
		} catch (error) {
			// `new URL` throws a TypeError; the other errors carry a specific reason worth showing.
			const invalid = error instanceof TypeError || !(error instanceof Error);
			status.set(invalid ? "Enter a valid base URL, like https://api.openai.com/v1." : error.message, "error");
			baseUrlInput.focus();
		}
	};

	/** Must run before any other await in a click handler: Chrome only shows the prompt during a user gesture. */
	const requestAccess = async (baseUrl: string): Promise<boolean> => {
		const granted = await chrome.permissions.request({ origins: [originPattern(baseUrl)] });
		if (!granted) {
			status.set(`Access to ${hostOf(baseUrl)} is needed to talk to it.`, "error");
		}
		return granted;
	};

	const withBusy = async (node: HTMLButtonElement, task: () => Promise<void>) => {
		setButtonBusy(node, true);
		try {
			await task();
		} finally {
			setButtonBusy(node, false);
		}
	};

	/** Applies `change` to the freshest saved list (the prompt window can switch providers meanwhile) and saves it. */
	const updateProviders = async (change: (current: AiProviders) => AiProviders) => {
		state = change(await loadProviders());
		await saveProviders(state);
	};

	// --- Model field: a dropdown once the list is known, plus a "type a name" fallback ---

	const customVisible = () => modelSelect.hidden || modelSelect.value === CUSTOM_MODEL;

	const syncModelInputs = () => {
		modelCustom.hidden = !customVisible();
		modelField.label.htmlFor = customVisible() ? modelCustom.id : modelSelect.id;
	};

	const getModel = (): string => (customVisible() ? modelCustom.value : modelSelect.value).trim();

	const setModelChoices = (models: string[], selected: string) => {
		knownModels = models;
		const choices = selected && !models.includes(selected) ? [selected, ...models] : models;
		modelSelect.hidden = choices.length === 0;
		setSelectOptions(
			modelSelect,
			[
				...(selected ? [] : [{ value: "", label: "Choose a model" }]),
				...choices.map((id) => ({ value: id, label: id })),
				{ value: CUSTOM_MODEL, label: "Type a name..." },
			],
			selected
		);
		modelSelect.value = selected;
		modelCustom.value = "";
		syncModelInputs();
		modelField.setHint(
			models.length
				? `${models.length} models found. Choose one, or pick "Type a name..." for a model that isn't listed.`
				: "Click Load models to list what the server offers, or type a model name."
		);
	};

	modelSelect.addEventListener("change", () => {
		syncModelInputs();
		if (modelSelect.value === CUSTOM_MODEL) {
			modelCustom.focus();
		}
	});

	// --- Provider list ---

	const renderList = () => {
		const inUseId = activeProvider(state)?.id;
		empty.hidden = state.providers.length > 0;
		list.hidden = state.providers.length === 0;
		list.replaceChildren(
			...state.providers.map((provider) => {
				const radio = el("input", {
					type: "radio",
					name: "active-provider",
					className: "nw-provider__radio",
					checked: provider.id === inUseId,
				});
				radio.setAttribute("aria-label", `Use ${provider.name}`);
				radio.addEventListener("change", () => useProvider(provider));

				const body = el("button", { type: "button", className: "nw-provider__body" }, [
					el("span", { className: "nw-provider__name" }, [provider.name]),
					el("span", { className: "nw-provider__meta" }, [`${provider.model} · ${hostOf(provider.baseUrl)}`]),
				]);
				body.setAttribute("aria-label", `Edit ${provider.name}`);
				body.addEventListener("click", () => editProvider(provider.id));

				return el("div", { className: "nw-provider", "aria-current": String(provider.id === editingId) }, [
					radio,
					body,
					...(provider.id === inUseId ? [badge("In use", "info")] : []),
				]);
			})
		);
	};

	const useProvider = async (provider: AiProvider) => {
		await updateProviders((current) => ({ ...current, activeId: provider.id }));
		renderList();
		status.set(`Now using ${provider.name}. Prompt windows on LinkedIn generate with it.`, "success");
	};

	const fillForm = (provider: Omit<AiProvider, "id">) => {
		nameInput.value = provider.name;
		baseUrlInput.value = provider.baseUrl;
		apiKeyInput.value = provider.apiKey;
		apiKeyInput.type = "password";
		setButtonText(toggleKeyBtn, "Show");
		setModelChoices(provider.models, provider.model);
	};

	/** Loads a saved provider into the form, or blank fields when `id` is undefined. */
	const editProvider = (id?: string) => {
		const provider = state.providers.find((p) => p.id === id);
		editingId = provider?.id;
		formHeading.textContent = provider ? "Edit provider" : "Add provider";
		fillForm(provider ?? BLANK_PROVIDER);
		removeBtn.hidden = !provider;
		confirmHost.replaceChildren();
		status.set("");
		renderList();
	};

	// --- Actions ---

	toggleKeyBtn.addEventListener("click", () => {
		const hidden = apiKeyInput.type === "password";
		apiKeyInput.type = hidden ? "text" : "password";
		setButtonText(toggleKeyBtn, hidden ? "Hide" : "Show");
		toggleKeyBtn.setAttribute("aria-pressed", String(hidden));
	});

	addBtn.addEventListener("click", () => {
		editProvider();
		nameInput.focus();
	});

	/** Keeps the list for a saved provider right away, so it's still there when the page is reopened. */
	const saveFoundModels = async (found: string[]) => {
		const savedId = editingId;
		if (!savedId) {
			return;
		}
		await updateProviders((current) => ({ ...current, providers: current.providers.map((p) => (p.id === savedId ? { ...p, models: found } : p)) }));
	};

	const reportFoundModels = (found: string[]) => {
		status.set(found.length ? `Found ${found.length} models.` : "The server returned no models. Type a model name.", found.length ? "success" : "info");
		(modelSelect.hidden ? modelCustom : modelSelect).focus();
	};

	const fetchModels = async (connection: AiConnection) => {
		try {
			const found = await listModels(connection);
			setModelChoices(found, getModel());
			await saveFoundModels(found);
			reportFoundModels(found);
		} catch (err) {
			status.set(describeAiError(err), "error");
		}
	};

	const loadModels = async (connection: AiConnection) => {
		if (!(await requestAccess(connection.baseUrl))) {
			return;
		}
		status.set("Loading models...");
		await fetchModels(connection);
	};

	loadModelsBtn.addEventListener("click", () => {
		const connection = readConnection();
		if (connection) {
			withBusy(loadModelsBtn, () => loadModels(connection));
		}
	});

	form.addEventListener("submit", (event) => {
		event.preventDefault();
		const connection = readConnection();
		if (!connection) {
			return;
		}
		const model = getModel();
		if (!model) {
			status.set("Choose or type a model.", "error");
			(customVisible() ? modelCustom : modelSelect).focus();
			return;
		}

		withBusy(saveBtn, async () => {
			if (!(await requestAccess(connection.baseUrl))) {
				return;
			}
			const provider: AiProvider = {
				...connection,
				model,
				models: knownModels,
				id: editingId ?? crypto.randomUUID(),
				name: nameInput.value.trim() || hostOf(connection.baseUrl),
			};
			await updateProviders((current) => {
				const exists = current.providers.some((p) => p.id === provider.id);
				const providers = exists ? current.providers.map((p) => (p.id === provider.id ? provider : p)) : [...current.providers, provider];
				const keepActive = providers.some((p) => p.id === current.activeId);
				return { providers, activeId: keepActive ? current.activeId : provider.id };
			});
			editingId = provider.id;
			formHeading.textContent = "Edit provider";
			nameInput.value = provider.name;
			baseUrlInput.value = provider.baseUrl;
			removeBtn.hidden = false;
			renderList();
			const inUse = activeProvider(state)?.id === provider.id;
			status.set(inUse ? "Saved. Prompt windows on LinkedIn generate with it." : "Saved. Choose it in the list above to generate with it.", "success");
		});
	});

	const removeProvider = async (target: AiProvider) => {
		await updateProviders((current) => {
			const providers = current.providers.filter((p) => p.id !== target.id);
			const keepActive = providers.some((p) => p.id === current.activeId);
			return { providers, activeId: keepActive ? current.activeId : providers[0]?.id };
		});
		// Give back access to the server unless another provider shares it.
		const origin = originPattern(target.baseUrl);
		if (!state.providers.some((p) => originPattern(p.baseUrl) === origin)) {
			await chrome.permissions.remove({ origins: [origin] }).catch(() => {
				// Revoking is best effort.
			});
		}

		editProvider(activeProvider(state)?.id);
		status.set(`Removed ${target.name}.`);
	};

	// Removing deletes a saved token, so it asks first, inline, instead of a blocking browser prompt.
	removeBtn.addEventListener("click", () => {
		const target = state.providers.find((p) => p.id === editingId);
		if (!target || confirmHost.firstChild) {
			return;
		}
		const bar = confirmBar({
			message: `Remove ${target.name}? Its token is deleted from this browser.`,
			confirmLabel: "Remove",
			cancelLabel: "Keep it",
			onCancel: () => {
				bar.el.remove();
				removeBtn.focus();
			},
			onConfirm: () => {
				bar.el.remove();
				removeProvider(target);
			},
		});
		confirmHost.append(bar.el);
		bar.focusCancel();
	});

	return {
		el: section,
		load: async () => {
			state = await loadProviders();
			editProvider(activeProvider(state)?.id);
		},
	};
};
