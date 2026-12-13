import { el, statusText, uid } from "../ui-kit";

export type Section = {
	el: HTMLElement;
	/** Loads saved values into the section. */
	load: () => Promise<void>;
};

/** A titled settings card. The section is labelled by its heading, so it shows up as a named region. */
export const card = (title: string, children: readonly Node[], tag: "section" | "form" = "section"): HTMLElement => {
	const headingId = uid("nw-options-heading");
	const root = el(tag, { className: "nw-options__card" }, [el("h2", { className: "nw-options__heading", id: headingId }, [title]), ...children]);
	root.setAttribute("aria-labelledby", headingId);
	return root;
};

/** A status line that goes quiet as soon as the user edits anything it was about. */
export const sectionStatus = (): ReturnType<typeof statusText> => statusText();
