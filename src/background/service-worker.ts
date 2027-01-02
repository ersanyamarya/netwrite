/**
 * Background worker: answers AI status checks and runs generation for content scripts,
 * streaming the reply back over a port. Disconnecting the port aborts the request.
 */
import type { AiRuntimeMessage, AiStatus, GenerateEvent, GenerateRequest } from "../lib/ai-bridge";
import { AI_GENERATE_PORT } from "../lib/ai-bridge";
import { streamChat } from "../lib/ai-client";
import { activeProvider, hostOf, isAiConfigured, loadAiSettings, loadProviders, originPattern, saveProviders } from "../lib/ai-settings";
import type { SignerRuntimeMessage } from "../lib/signer-settings";
import type { VoiceRuntimeMessage } from "../lib/voice-settings";
import type { GenerateDeps } from "./generate";
import { generate } from "./generate";
import { readSignerName, writeSignerName } from "./signer-store";
import { readVoiceSamples, writeVoiceSamples } from "./voice-store";

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

const getStatus = async (): Promise<AiStatus> => {
	const state = await loadProviders();
	const active = activeProvider(state);
	if (!isAiConfigured(active)) {
		return { configured: false };
	}
	return {
		configured: true,
		activeId: active.id,
		providerName: active.name,
		model: active.model,
		host: hostOf(active.baseUrl),
		providers: state.providers.filter((p) => isAiConfigured(p)).map(({ id, name, model }) => ({ id, name, model })),
	};
};

const setActive = async (id: string): Promise<AiStatus> => {
	const state = await loadProviders();
	if (state.providers.some((p) => p.id === id)) {
		await saveProviders({ ...state, activeId: id });
	}
	return getStatus();
};

/** True for the extension's own pages (options), false for content scripts running on linkedin.com. */
const isExtensionPage = (sender: chrome.runtime.MessageSender): boolean =>
	sender.id === chrome.runtime.id && Boolean(sender.url?.startsWith(chrome.runtime.getURL("")));

type RuntimeMessage = AiRuntimeMessage | VoiceRuntimeMessage | SignerRuntimeMessage;
type MessageOf<T extends RuntimeMessage["type"]> = Extract<RuntimeMessage, { type: T }>;
type Respond = (response?: unknown) => void;
/** Returns true when it will answer later through `respond`, which keeps the message channel open. */
type Handler<T extends RuntimeMessage["type"]> = (message: MessageOf<T>, sender: chrome.runtime.MessageSender, respond: Respond) => boolean;

/** Answers with the result of `work`, or with `fallback` if it fails. */
const respondLater = (work: Promise<unknown>, respond: Respond, fallback: unknown): true => {
	work.then(respond, () => respond(fallback));
	return true;
};

const handlers: { [T in RuntimeMessage["type"]]: Handler<T> } = {
	"voice-load": (_message, _sender, respond) => respondLater(readVoiceSamples(), respond, []),
	"voice-save": (message, sender, respond) => {
		if (!isExtensionPage(sender)) {
			respond(false);
			return false;
		}
		return respondLater(
			writeVoiceSamples(message.samples).then(() => true),
			respond,
			false
		);
	},
	"signer-load": (_message, _sender, respond) => respondLater(readSignerName(), respond, ""),
	"signer-save": (message, sender, respond) => {
		if (!isExtensionPage(sender)) {
			respond(false);
			return false;
		}
		return respondLater(
			writeSignerName(message.name).then(() => true),
			respond,
			false
		);
	},
	"ai-status": (_message, _sender, respond) => respondLater(getStatus(), respond, { configured: false } satisfies AiStatus),
	"ai-set-active": (message, _sender, respond) => respondLater(setActive(message.id), respond, undefined),
	"open-options": () => {
		chrome.runtime.openOptionsPage();
		return false;
	},
};

const findHandler = (type: unknown): Handler<RuntimeMessage["type"]> | undefined =>
	typeof type === "string" && Object.hasOwn(handlers, type) ? (handlers[type as RuntimeMessage["type"]] as Handler<RuntimeMessage["type"]>) : undefined;

chrome.runtime.onMessage.addListener(
	(message: RuntimeMessage, sender, respond) => findHandler((message as Partial<RuntimeMessage> | undefined)?.type)?.(message, sender, respond) ?? false
);

const KEEP_ALIVE_MS = 20_000;

/**
 * Chrome stops an idle worker after 30 seconds, also while it waits for a response. A local model can take
 * longer than that to load, so call an extension API now and then: each call resets the timer.
 */
const keepAlive = () => {
	const timer = setInterval(() => chrome.runtime.getPlatformInfo().catch(() => undefined), KEEP_ALIVE_MS);
	return () => clearInterval(timer);
};

const generateDeps: GenerateDeps = {
	keepAlive,
	loadSettings: loadAiSettings,
	hasAccess: (baseUrl) => chrome.permissions.contains({ origins: [originPattern(baseUrl)] }),
	stream: streamChat,
};

chrome.runtime.onConnect.addListener((port) => {
	if (port.name !== AI_GENERATE_PORT) {
		return;
	}
	let current: AbortController | undefined;
	port.onDisconnect.addListener(() => current?.abort());
	port.onMessage.addListener((request: GenerateRequest) => {
		// A second request on the same port replaces the first instead of running beside it.
		current?.abort();
		const controller = new AbortController();
		current = controller;
		const send = (event: GenerateEvent) => port.postMessage(event);
		generate(send, request.prompt, controller.signal, generateDeps).catch(() => {
			if (!controller.signal.aborted) {
				send({ type: "error", message: "Something went wrong. Try again." });
			}
		});
	});
});
