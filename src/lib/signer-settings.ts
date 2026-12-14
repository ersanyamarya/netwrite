/**
 * The name used to sign message presets. It lives in `chrome.storage.local`, but only the
 * background worker touches storage (`src/background/signer-store.ts`). Content scripts and the
 * options page ask the worker over runtime messages, so nothing here reads storage directly.
 */
import { cleanSignerName } from "./signature";

export type SignerRuntimeMessage = { type: "signer-load" } | { type: "signer-save"; name: string };

/** The saved name, or an empty string when none is saved or the worker can't be reached. */
export const loadSignerName = async (): Promise<string> => {
	try {
		const reply: unknown = await chrome.runtime.sendMessage({ type: "signer-load" } satisfies SignerRuntimeMessage);
		return cleanSignerName(reply);
	} catch {
		return "";
	}
};

/** Only extension pages (the options page) may save; the worker rejects the same message from content scripts. */
export const saveSignerName = async (name: string): Promise<void> => {
	const saved: unknown = await chrome.runtime.sendMessage({ type: "signer-save", name: cleanSignerName(name) } satisfies SignerRuntimeMessage);
	if (saved !== true) {
		throw new Error("Couldn't save your name. Reload the extension and try again.");
	}
};
