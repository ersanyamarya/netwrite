import { UI } from "../lib/constants";
import type { IconName } from "../ui-kit";
import { iconButton, setIconButtonLabelVisible } from "../ui-kit";

/** Set on <html> (shared by every content script on the page) while the one-time "Draft" label is shown or after it was used. */
const INTRO_ATTRIBUTE = "data-nw-intro";
const INTRO_TEXT = "Draft";

type IntroState = "shown" | "seen" | undefined;

const introState = (doc: Document): IntroState => {
	const value = doc.documentElement.getAttribute(INTRO_ATTRIBUTE);
	return value === "shown" || value === "seen" ? value : undefined;
};

/** True for the first idea button on a page until one has been used. Only one button carries the label at a time. */
export const claimIntroLabel = (doc: Document = document): boolean => {
	if (introState(doc)) {
		return false;
	}
	doc.documentElement.setAttribute(INTRO_ATTRIBUTE, "shown");
	return true;
};

/** Marks the label as used for this page session and hides it everywhere. Nothing is stored. */
export const dismissIntroLabel = (doc: Document = document): void => {
	doc.documentElement.setAttribute(INTRO_ATTRIBUTE, "seen");
	for (const node of doc.querySelectorAll<HTMLButtonElement>(".nw-icon-btn--labeled")) {
		setIconButtonLabelVisible(node, false);
	}
};

/**
 * The button injected next to LinkedIn editors, posts and profiles: a quiet 32px circle. The first one on a page
 * also shows the word "Draft" beside the icon until any of them is used, so the entry point explains itself.
 */
export const createIdeaButton = (
	onClick: (button: HTMLButtonElement) => void,
	label = "Draft a comment",
	icon: IconName = "idea",
	/** The word shown beside the icon the first time; the label should start with it. */
	introText = INTRO_TEXT
): HTMLButtonElement => {
	const button = iconButton({ icon, label, text: introText, showLabel: claimIntroLabel() });
	button.classList.add(UI.CLASSES.ROOT, UI.CLASSES.IDEA_BUTTON);
	button.addEventListener("click", () => {
		dismissIntroLabel();
		onClick(button);
	});
	return button;
};
