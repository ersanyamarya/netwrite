/** Collapses runs of whitespace (including newlines) to single spaces and trims. */
export const normalizeWhitespace = (value: string | null | undefined): string => (value ?? "").replace(/\s+/gu, " ").trim();

const BLANK_LINES = /\n{3,}/gu;

/**
 * An element's text as the reader sees it, with a line break between blocks and at each `<br>`.
 * `textContent` has neither, so it glues paragraphs and list items together.
 */
export const visibleText = (element: Element | null | undefined): string => {
	const text = (element as HTMLElement | null | undefined)?.innerText ?? element?.textContent ?? "";
	return text
		.split("\n")
		.map((line) => normalizeWhitespace(line))
		.join("\n")
		.replace(BLANK_LINES, "\n\n")
		.trim();
};

const WORD_SEPARATOR = /\s+/u;

/** Number of whitespace-separated words in `text`. */
export const countWords = (text: string): number => text.split(WORD_SEPARATOR).filter(Boolean).length;
