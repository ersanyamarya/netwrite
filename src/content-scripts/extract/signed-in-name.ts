import { cleanSignerName, DOM } from "../../lib";

/**
 * The signed-in user's name as LinkedIn shows it in the global nav, or undefined when the page doesn't
 * expose it. Never guesses: a wrong name in a sign-off is worse than no sign-off.
 */
export const readSignedInName = (root: ParentNode = document): string | undefined => {
	for (const selector of DOM.SELECTORS.SIGNED_IN_NAME_IMAGES) {
		const name = cleanSignerName(root.querySelector(selector)?.getAttribute("alt"));
		if (name) {
			return name;
		}
	}
};
