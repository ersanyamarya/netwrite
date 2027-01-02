/* Domain-organized constants
 * - DOM: selectors and attribute keys (LinkedIn's markup, in one place)
 * - UI: the class names Netwrite puts on LinkedIn's page, and button labels
 * Icons live in src/ui-kit/icons.ts and design values in src/ui-kit/tokens.ts.
 */

export const DOM = {
	SELECTORS: {
		EDITABLE_COMMENT_BOX: 'div[contenteditable="true"][role="textbox"]',
		FEED_FULL_UPDATE: '[data-view-name="feed-full-update"]',
		ROLE_LISTITEM: '[role="listitem"]',
		FEED_COMMENTARY: '[data-view-name="feed-commentary"]',
		EXPANDABLE_TEXT_BOX: '[data-testid="expandable-text-box"]',
		COMMENT_COMMENTARY: '[data-view-name="comment-commentary"], [data-view-name="comment-reply-commentary"]',
		// LinkedIn sometimes serves a feed variant with no `data-view-name` attributes at all (no FEED_COMMENTARY,
		// no COMMENT_COMMENTARY). In that variant, `data-testid="expandable-text-box"` is still present on every
		// text block (post + comments), and this test-id substring marks the comment list wrapper so we can tell
		// which expandable-text-box elements are comments vs. the post itself.
		POST_COMMENT_LIST: '[data-testid*="commentList"]',
		// Single post page selectors
		POST_COMMENTARY: ".update-components-text.update-components-update-v2__commentary",
		POST_ARTICLE_CONTAINER: "article.update-components-article",
		SINGLE_POST_COMMENT: "article.comments-comment-entity",
		SINGLE_POST_COMMENT_CONTENT: ".comments-comment-entity__content",
		// LinkedIn's social counts row (reactions / comments / reposts, shown just above the
		// Like/Comment/Repost/Send action bar) is rendered with fully hashed, build-specific class
		// names and no aria-label or data-* hooks at all, so it can't be targeted with a CSS
		// selector. It's located structurally instead — see `REACTION_COUNT_TEXT_PATTERN` in
		// editable-text-area.ts, which matches the reaction-count text itself (e.g. "376 reactions").
		// The signed-in user's own name: the alt text of the "Me" photo in the global nav. Used only when no sign-off
		// name is saved in the options; not verified against every LinkedIn build, so a miss just means no signature.
		SIGNED_IN_NAME_IMAGES: ["img.global-nav__me-photo", ".global-nav__me img[alt]"],
		// Messaging thread selectors
		MESSAGING_THREAD_CONTAINER: ".msg-thread",
		/** One conversation: the open thread on the Messaging page, or a chat pop-up. */
		MESSAGING_CONVERSATION: ".msg-thread, .msg-overlay-conversation-bubble",
		/** Anything that marks an editor inside it as a message box rather than a comment box. */
		MESSAGING_EDITOR_SCOPE: ".msg-thread, .msg-overlay-conversation-bubble, .msg-form",
		MESSAGING_THREAD_PARTNER_NAME: ".msg-thread__link-to-profile h2",
		MESSAGING_MESSAGE_LIST: "ul.msg-s-message-list-content",
		MESSAGING_MESSAGE_EVENT: "li.msg-s-message-list__event",
		// Prefer the message meta/header area to avoid matching profile links inside message body (@mentions).
		MESSAGING_SENDER_NAME: ".msg-s-message-group__meta a[href*='/in/']",
		// Job details page selectors
		// LinkedIn periodically hashes CSS class names; we keep ordered lists from most- to least-specific.
		JOB_SAVE_BUTTON: '[data-view-name="job-save-button"]',
		JOB_SAVE_BUTTON_FALLBACKS: ['[data-view-name="job-save-button"]', 'button[aria-label*="Save job"]', 'button[aria-label*="Save"]', ".jobs-save-button"],
		JOB_TOP_CARD: ".job-details-jobs-unified-top-card",
		JOB_TITLE_SELECTORS: [".job-details-jobs-unified-top-card__job-title h1", ".jobs-unified-top-card__job-title h1", "h1.t-24", "h1"],
		JOB_COMPANY_NAME_SELECTORS: [
			".job-details-jobs-unified-top-card__company-name a",
			".jobs-unified-top-card__company-name a",
			"a.ember-view[href*='/company/']",
			"a[href*='/company/'][data-tracking-control-name]",
			"a[href*='/company/']",
		],
		JOB_PRIMARY_DESCRIPTION_SELECTORS: [
			".job-details-jobs-unified-top-card__primary-description-container",
			".jobs-unified-top-card__primary-description-without-tagline",
			".jobs-unified-top-card__primary-description",
		],
		JOB_PREFERENCES: ".job-details-fit-level-preferences button",
		JOB_DESCRIPTION_BODY_SELECTORS: [
			"#job-details",
			".jobs-description__content",
			".jobs-description-content__text",
			".jobs-description-content__text--stretch",
			".description__text",
			".show-more-less-html__markup",
		],
		// Keep these for backwards compatibility
		JOB_TITLE: ".job-details-jobs-unified-top-card__job-title h1",
		JOB_COMPANY_NAME: ".job-details-jobs-unified-top-card__company-name a",
		JOB_PRIMARY_DESCRIPTION: ".job-details-jobs-unified-top-card__primary-description-container",
		JOB_DESCRIPTION_BODY: "#job-details",
		JOB_DESCRIPTION_BODY_FALLBACK: ".jobs-description-content__text--stretch",
		// Profile page selectors. The profile ships fully hashed class names and no ids or data-view-name
		// hooks, so sections are found by their <h2> text and the name comes from the document title.
		PROFILE_SECTION: "main section",
		PROFILE_SECTION_HEADING: "h2",
		// The profile scrolls inside <main>, not the window; lower sections only render once scrolled into view.
		PROFILE_SCROLL_CONTAINER: "main#workspace",
		PROFILE_ACTIONS_SELECTORS: [".pvs-profile-actions", ".pv-top-card-v2-ctas"],
		// Structural fallback when the action row's classes are hashed: its buttons keep stable aria-labels.
		PROFILE_ACTION_BUTTON_FALLBACKS: [
			'main a[href*="/messaging/compose"]',
			'main button[aria-label^="Message"]',
			'main button[aria-label*="to connect"]',
			'main button[aria-label^="Follow"]',
			'main button[aria-label="More actions"]',
		],
	},

	ATTR: {
		DATA_MUTATED: "data-mutated",
		DATA_JOB_IDEA: "data-nw-job-idea",
		DATA_REPOST_IDEA: "data-nw-repost-idea",
		DATA_PROFILE_IDEA: "data-nw-profile-idea",
		DATA_PROFILE_NOTE: "data-nw-profile-note",
	},
};

export const UI = {
	CLASSES: {
		// Carried by every top-level element Netwrite injects: scopes the design tokens and the reset.
		ROOT: "nw-root",
		IDEA_BUTTON: "nw-idea-button",
		QUICK_ACTIONS: "nw-quick-actions",
		COMMENT_ROW: "nw-comment-row",
		COMMENT_EDITOR: "nw-comment-editor",
	},

	TEXT: {
		REPOST_IDEA_BUTTON: "Draft a repost with your thoughts",
		PROFILE_IDEA_BUTTON: "Draft a summary of this profile",
		CONNECTION_NOTE_BUTTON: "Draft a connection note for this person",
		QUICK_REPLIES_BUTTON: "Quick replies",
	},
};
