# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Busy LinkedIn professionals (job seekers, sales, recruiters, founders) who write comments, replies, messages and connection notes often and want them to sound like themselves. They are not assumed to be technical: they should not need to understand prompts, API providers or models to get a first useful draft. Power users who bring a local or hosted model are secondary and are served by controls that stay out of the default path.

## Product Purpose

Netwrite is a Chrome extension (Manifest V3) that adds a button where you write on LinkedIn. It reads the post, comments, thread or profile in front of you, asks for your take, tone and length, and builds a draft or a prompt. Success is a draft the user reads, edits and posts themselves in under a minute, without leaving LinkedIn.

## Positioning

Private, bring-your-own-AI writing help. There is no Netwrite server, no account and no analytics. The only network request goes to the AI provider the user configured, and only when they click Generate or Load models. With no provider connected, nothing leaves the page: the user copies the prompt into any chat. Drafts are in the user's own voice (up to five writing samples). Netwrite never posts for the user.

## Operating Context

- Runs as content scripts injected into https://www.linkedin.com/* pages (feed, post pages, messaging and chat pop-ups, profiles, job pages), a background service worker, and an options page.
- LinkedIn's markup uses hashed, changing class names, so extraction depends on several fallback selectors kept in `src/lib/constants.ts`.
- The UI is injected into LinkedIn's own DOM, with no Shadow DOM. It shares the page with LinkedIn's light and dark themes.
- Distribution plan: Chrome Web Store with auto-update, plus GitHub release zips. First-run onboarding therefore matters, because store users arrive with no context.

## Capabilities and Constraints

- Comments and replies, with tone, length, reply-to-comment wording and reference to other comments.
- Connection notes limited to 200 characters (free) or 300 (Premium).
- Message quick replies and a reply form for threads and chat pop-ups.
- Profile summary, repost with your thoughts, job-description extraction.
- Voice profile: up to 5 writing samples, 600 characters each, stored encrypted and read only by the background worker.
- Refine chips (shorter, more casual, more direct, add a question, more specific) and a local check for filler wording and length.
- Optional generation through one or more OpenAI-compatible APIs (hosted, or local such as Ollama and LM Studio); API tokens stored encrypted; content scripts never see the token.
- Constraints: Manifest V3; Bun and TypeScript with no UI framework; no tests beyond a build and manifest check; light theme only today.
- Undecided: whether Generate becomes the primary path over the copy-prompt step (to be decided after the shared UI library exists).

## Brand Commitments

- Name: Netwrite (renamed from LinkedIn Assist in 0.2.0). Netwrite is an independent project, not affiliated with or endorsed by LinkedIn; the UI and listing must not imply otherwise.
- Existing assets: the mark at `docs/brand/mark.svg` and the store images in `store-assets/`.
- The user has chosen a distinct Netwrite identity over blending into LinkedIn's look. The specific visual direction is not yet decided.

## Evidence on Hand

- README, CHANGELOG (0.2.0), and four store screenshots plus two promo images in `store-assets/`.
- No user research, analytics, testimonials or ratings exist, and none should be invented. There are no telemetry numbers by design.

## Product Principles

1. Private by default: nothing leaves the page unless the user clicks Generate with a provider they set up.
2. The user stays the author: drafts are read, edited and posted by the user, never auto-posted.
3. Sounds like you: the user's voice and the conversation's context shape every draft, not generic AI phrasing.
4. Ready in one step: the shortest path from the lightbulb to a good draft wins; configuration stays out of the way.
5. Honest checks: warn about filler wording, length problems and where text is sent, instead of hiding them.

## Accessibility & Inclusion

Target WCAG 2.2 AA for all injected UI and the options page: keyboard-complete flows, dialog semantics with focus management, 4.5:1 text and 3:1 control contrast, visible focus that survives forced-colors mode, reduced-motion support, and a dark theme that follows the host page.
