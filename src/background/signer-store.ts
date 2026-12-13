/** Storage for the sign-off name. Runs only in the background worker. A name isn't a secret, so it is stored as plain text. */
import { cleanSignerName } from "../lib/signature";

const STORAGE_KEY = "signerName";

export const writeSignerName = async (name: string): Promise<void> => {
	await chrome.storage.local.set({ [STORAGE_KEY]: cleanSignerName(name) });
};

/** The saved name, or an empty string when none is saved. */
export const readSignerName = async (): Promise<string> => cleanSignerName((await chrome.storage.local.get(STORAGE_KEY))[STORAGE_KEY]);
