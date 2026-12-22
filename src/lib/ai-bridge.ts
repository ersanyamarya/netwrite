/**
 * Messages between content scripts and the background worker for AI generation.
 * Content scripts can't call the API themselves: their requests run under linkedin.com's origin
 * (CORS), and they shouldn't see the token. The worker does the call and streams text back.
 */

export const AI_GENERATE_PORT = "nw-generate";

type AiProviderSummary = { id: string; name: string; model: string };
/** What content scripts may know about the setup: never the token or the full URL. */
export type AiStatus = {
	configured: boolean;
	activeId?: string;
	providerName?: string;
	model?: string;
	host?: string;
	providers?: AiProviderSummary[];
	/** Set on the page's side when the worker can't be reached, for example after the extension reloaded. */
	unreachable?: boolean;
};
export type AiRuntimeMessage = { type: "ai-status" } | { type: "ai-set-active"; id: string } | { type: "open-options" };
export type GenerateRequest = { prompt: string };
export type GenerateEvent = { type: "delta"; text: string } | { type: "done" } | { type: "error"; message: string };

const NOT_CONFIGURED: AiStatus = { configured: false };
const UNREACHABLE: AiStatus = { configured: false, unreachable: true };

/** Whether generation is set up. Resolves to an `unreachable` status if the worker can't be reached. */
export const getAiStatus = async (): Promise<AiStatus> => {
	try {
		return ((await chrome.runtime.sendMessage({ type: "ai-status" } satisfies AiRuntimeMessage)) as AiStatus | undefined) ?? NOT_CONFIGURED;
	} catch {
		return UNREACHABLE;
	}
};

/** Makes `id` the provider in use. Resolves to the new status, or undefined if the worker couldn't be reached. */
export const setActiveProvider = async (id: string): Promise<AiStatus | undefined> => {
	try {
		return (await chrome.runtime.sendMessage({ type: "ai-set-active", id } satisfies AiRuntimeMessage)) as AiStatus | undefined;
	} catch {
		// The worker could not be reached; the caller treats undefined as "no status".
	}
};

export const openAiSettings = (): void => {
	try {
		// After an extension reload `chrome.runtime` is gone and this throws before it can return a promise.
		chrome.runtime.sendMessage({ type: "open-options" } satisfies AiRuntimeMessage).catch(() => {
			// Nothing to do if the worker is gone.
		});
	} catch {
		// The page is stale; the window already tells the user to reload it.
	}
};

type GenerateHandlers = { onDelta: (text: string) => void; onDone: () => void; onError: (message: string) => void };

/** Streams a reply to `prompt`. Returns a function that stops it; no handler fires after that. */
export const generateReply = (prompt: string, { onDelta, onDone, onError }: GenerateHandlers): (() => void) => {
	let port: chrome.runtime.Port | undefined;
	let finished = false;
	const finish = () => {
		finished = true;
		port?.disconnect();
	};

	try {
		port = chrome.runtime.connect(undefined, { name: AI_GENERATE_PORT });
	} catch {
		// The extension was reloaded or updated since this page loaded.
		queueMicrotask(() => onError("Netwrite was updated. Reload the page and try again."));
		return () => {
			// Nothing was started, so there is nothing to stop.
		};
	}

	port.onMessage.addListener((event: GenerateEvent) => {
		if (finished) {
			return;
		}
		if (event.type === "delta") {
			onDelta(event.text);
		} else if (event.type === "done") {
			finish();
			onDone();
		} else {
			finish();
			onError(event.message);
		}
	});
	port.onDisconnect.addListener(() => {
		if (finished) {
			return;
		}
		finished = true;
		onError("The connection to the extension closed. Try again.");
	});
	port.postMessage({ prompt } satisfies GenerateRequest);

	return finish;
};
