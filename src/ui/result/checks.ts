/** Problems worth a look before an answer is posted: length first, then AI tells, with one fix for the mechanical ones. */
import { countWords, findSlop, fixPunctuation } from "../../lib";
import type { CheckIssue } from "../../ui-kit";

export type LengthLimits = {
	/** Hard character limit for the text, e.g. a connection note. */
	maxChars?: number;
	/** Word count of comparable text around the user (other comments). Flagged when the draft is far longer. */
	typicalWords?: number;
};

// A draft this much longer than its neighbours (and at least MIN_WORDS_TO_WARN) looks out of place in a thread.
const LONGER_THAN_TYPICAL_FACTOR = 2;
export const MIN_WORDS_TO_WARN = 40;

export const describeLength = (text: string): string => `${countWords(text)} words · ${text.length} characters`;

/** Length problems with `text`, as issues without a fix. */
export const findLengthProblems = (text: string, { maxChars, typicalWords }: LengthLimits): CheckIssue[] => {
	const problems: CheckIssue[] = [];
	if (maxChars && text.length > maxChars) {
		problems.push({ label: `${text.length - maxChars} characters over the ${maxChars} limit` });
	}
	if (typicalWords && countWords(text) > Math.max(MIN_WORDS_TO_WARN, typicalWords * LONGER_THAN_TYPICAL_FACTOR)) {
		problems.push({ label: `Much longer than the other comments here (about ${typicalWords} words)` });
	}
	return problems;
};

/**
 * Every issue with `text`. The first mechanical one (dashes, curly quotes) carries the "Fix punctuation" action,
 * which fixes all of them at once through `applyFix`.
 */
export const collectIssues = (text: string, limits: LengthLimits, applyFix: (fixed: string) => void): CheckIssue[] => {
	let fixOffered = false;
	const slop = findSlop(text).map((issue): CheckIssue => {
		if (!issue.fixable || fixOffered) {
			return { label: issue.label };
		}
		fixOffered = true;
		return { label: issue.label, fix: { text: "Fix punctuation", run: () => applyFix(fixPunctuation(text)) } };
	});
	return [...findLengthProblems(text, limits), ...slop];
};
