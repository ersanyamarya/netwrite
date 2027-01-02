/**
 * One generation request: loads the active provider, checks access to its server and streams the
 * reply as events. Every outcome ends with a "done" or an "error" event unless the request was
 * aborted, so the window on the other side of the port never waits forever.
 */
import type { GenerateEvent } from "../lib/ai-bridge";
import { describeAiError } from "../lib/ai-client";
import type { AiSettings } from "../lib/ai-settings";

export type GenerateDeps = {
	/** The active provider, or nothing when none is set up. */
	loadSettings: () => Promise<AiSettings | undefined>;
	/** True when the extension may call the provider's server. */
	hasAccess: (baseUrl: string) => Promise<boolean>;
	/** Keeps the worker running until the returned function is called. */
	keepAlive: () => () => void;
	stream: (settings: AiSettings, prompt: string, signal: AbortSignal) => AsyncIterable<string> | Iterable<string>;
};

export const NOT_SET_UP_MESSAGE = "AI generation isn't set up yet. Open the extension options to add a server.";
export const NO_ACCESS_MESSAGE = "The extension doesn't have access to your AI server. Open the options and save the settings again.";

const isConfigured = (settings: AiSettings | undefined): settings is AiSettings => Boolean(settings?.baseUrl && settings.model);

export const generate = async (send: (event: GenerateEvent) => void, prompt: string, signal: AbortSignal, deps: GenerateDeps): Promise<void> => {
	const emit = (event: GenerateEvent) => {
		if (!signal.aborted) {
			send(event);
		}
	};

	const release = deps.keepAlive();
	try {
		const settings = await deps.loadSettings();
		if (!isConfigured(settings)) {
			emit({ type: "error", message: NOT_SET_UP_MESSAGE });
			return;
		}
		if (!(await deps.hasAccess(settings.baseUrl))) {
			emit({ type: "error", message: NO_ACCESS_MESSAGE });
			return;
		}
		for await (const text of deps.stream(settings, prompt, signal)) {
			emit({ type: "delta", text });
		}
		emit({ type: "done" });
	} catch (err) {
		emit({ type: "error", message: describeAiError(err) });
	} finally {
		release();
	}
};
