/** Collapses runs of whitespace (including newlines) to single spaces and trims. */
export const normalizeWhitespace = (value: string | null | undefined): string => (value ?? "").replace(/\s+/g, " ").trim();

const WORD_SEPARATOR = /\s+/;

/** Number of whitespace-separated words in `text`. */
export const countWords = (text: string): number => text.split(WORD_SEPARATOR).filter(Boolean).length;
