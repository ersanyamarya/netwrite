/**
 * Sign-offs for the message presets. Presets used to carry a fixed name; now they carry a
 * `{signoff:regards}` or `{signoff:best}` token that is filled from the user's own name, and
 * dropped (with the blank lines before it) when the name is unknown.
 */

export type SignOffStyle = "regards" | "best";

export const MAX_SIGNER_NAME_LENGTH = 80;

const WHITESPACE = /\s+/gu;
const SIGN_OFF_TOKEN = /\n*\{signoff:(?<style>regards|best)\}/gu;

/** A name tidied for use in a sign-off: one line, single spaces, at most `MAX_SIGNER_NAME_LENGTH` characters. */
export const cleanSignerName = (value: unknown): string =>
	typeof value === "string" ? value.replace(WHITESPACE, " ").trim().slice(0, MAX_SIGNER_NAME_LENGTH) : "";

/**
 * "Regards,\n<full name>" or "Best, <first name>"; an empty string when there is no name,
 * so nobody is ever signed with someone else's name.
 */
export const formatSignOff = (style: SignOffStyle, name?: string): string => {
	const clean = cleanSignerName(name);
	if (!clean) {
		return "";
	}
	if (style === "regards") {
		return `Regards,\n${clean}`;
	}
	return `Best, ${clean.split(" ")[0]}`;
};

/** Replaces each sign-off token in `template`; with no name the token and the blank lines before it go. */
export const applySignature = (template: string, name?: string): string =>
	template.replace(SIGN_OFF_TOKEN, (...args) => {
		const { style } = args.at(-1) as { style: SignOffStyle };
		const signOff = formatSignOff(style, name);
		return signOff ? `\n\n${signOff}` : "";
	});
