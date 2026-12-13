import { el } from "../dom";
import { link } from "../primitives/link";

export type CheckIssue = {
	label: string;
	/** A one-click fix for this issue. */
	fix?: { text: string; run: () => void };
};

type ChecksListOptions = {
	title: string;
	/** Shown when there is nothing to flag. */
	okText: string;
};

export type ChecksList = {
	el: HTMLDivElement;
	/** Shows the issues, or the all-clear text for none. */
	update: (issues: readonly CheckIssue[]) => void;
	hide: () => void;
};

/** A "worth a look" list of problems with optional one-click fixes, announced politely when it changes. */
export const checksList = ({ title, okText }: ChecksListOptions): ChecksList => {
	const root = el("div", { className: "nw-checks", hidden: true });
	root.setAttribute("aria-live", "polite");
	return {
		el: root,
		hide: () => {
			root.hidden = true;
		},
		update: (issues) => {
			root.hidden = false;
			root.dataset.state = issues.length ? "warn" : "ok";
			if (issues.length === 0) {
				root.replaceChildren(el("small", { className: "nw-hint" }, [okText]));
				return;
			}
			const fixes = issues.flatMap((issue) => (issue.fix ? [issue.fix] : []));
			root.replaceChildren(
				el("small", { className: "nw-checks__title" }, [title]),
				el(
					"ul",
					{ className: "nw-checks__list" },
					issues.map((issue) => el("li", {}, [issue.label]))
				),
				...fixes.map((fix) => link(fix.text, fix.run))
			);
		},
	};
};
