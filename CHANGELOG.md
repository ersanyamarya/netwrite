# Changelog

Each release's notes are the section for its version. The release workflow copies that section into the GitHub release, so write it before you tag.

## [0.3.2] - 2026-12-22

### Changed

- The privacy text now says that Regenerate and the rewrite buttons also send text to the AI provider you chose, as Generate does.
- Updated the library that talks to your AI provider.

### Fixed

- If Netwrite updates while a LinkedIn page is open, the window now tells you to reload the page. Before, it said nothing was set up and offered a link that did nothing.
- The Length label no longer runs into the hint next to it.

## [0.3.1] - 2026-12-20

### Changed

- Netwrite loads about 60 percent less code on each LinkedIn page, so pages carry less extra weight.
- The privacy text now says plainly what encrypting your API token and writing samples protects: a copy of the storage files alone doesn't reveal them, but software with access to your browser profile while you are signed in could still use them. The full policy is in `docs/privacy.md`.

### Fixed

- If something goes wrong while a draft is being generated, such as settings that can't be read, the window now shows an error instead of waiting forever.
- Starting a second generation in the same window stops the first instead of running both.

## [Unreleased]

## [0.3.0] - 2026-12-16

### Added

- A new look: ink-navy and liner-blue on plain paper, with a dark theme that follows LinkedIn's theme.
- A privacy line in the result window that says where your text goes: "Stays on this page", or "Sent to the provider's address when you generate".
- Message presets can be signed with your own name. Set it under "Name for sign-offs" in the options.
- The first idea button on a page shows the word "Draft" until you use one.
- Four choices at a time: tones, reply presets and message options fold the rest behind "More".

### Changed

- Every window is an accessible dialog: it is announced with its title, keeps keyboard focus inside, returns focus when closed, and only Escape pressed inside it closes it.
- Closing a window or going back with unsaved edits asks inside the window, instead of a browser prompt. Removing a provider and clearing writing samples ask the same way.
- Errors that need action stay on screen until dismissed, and notices wait while you hover or focus them.
- The settings page is a single column that works on narrow windows and at high zoom.
- Higher-contrast borders and focus rings, and support for forced-colors modes.

### Fixed

- Quick-reply presets no longer sign every message with the original author's name. They sign with the name you save, or the name LinkedIn shows for you, and leave the signature out when neither is known.
- A provider arriving while you type in the prompt no longer pulls keyboard focus away.
- Copy failures are reported instead of failing silently.

### Removed

- The green outline around post text on LinkedIn.
- The sparkle icon.

## [0.2.0] - 2026-10-06

### Added

- Optional AI generation: connect one or more OpenAI-compatible APIs (including local servers) and generate replies inside LinkedIn. Switch providers from the prompt window.
- Voice profile: add writing samples on the options page and every prompt uses them.
- Connection notes from a profile, with the 200 or 300 character limit built in.
- Reply to a specific comment, with reply-specific wording.
- Refine and check: rewrite chips under a generated answer, a local check for filler wording, and length warnings.
- Profile summary, repost with your thoughts, and quick replies in messages.
- Job description extraction on LinkedIn job pages.
- Toolbar and store icons.

### Changed

- Renamed from LinkedIn Assist to Netwrite, with a new logo and colors.
- Redesigned prompt windows with steps for inputs, prompt, and answer.
- Notices replace browser alerts.

### Security

- API tokens and voice samples are stored encrypted, and only the background worker reads them. Content scripts never see the token.
- Stricter extension page CSP and dependency lockfile checks.
