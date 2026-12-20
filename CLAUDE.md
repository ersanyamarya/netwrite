# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Common Development Commands

- **Install dependencies**

  ```bash
  bun install
  ```
- **Watch & develop** – rebuilds on file changes and copies static assets to `dist/`:

  ```bash
  bun run dev
  ```
- **One‑off build** – clean, compile TypeScript, and copy public assets:

  ```bash
  bun run build
  ```
- **Clean build artifacts**

  ```bash
  bun run clean
  ```
- **Format / lint** (uses Ultracite/Biome)

  ```bash
  bun run format
  ```
- **Load the extension** – after a successful `bun run build`:
  1. Open `chrome://extensions/`
  2. Enable **Developer mode**
  3. Click **Load unpacked** and select the `dist/` folder
  4. Refresh LinkedIn pages; the light‑bulb button appears in comment editors.

- **Typecheck** – `bun run typecheck` (`tsc --noEmit`; Bun's bundler does not typecheck).
- **Tests** – `bun test` (build first: the extension-load test checks `dist/`). DOM tests run on happy-dom, preloaded by `bunfig.toml`.

## High‑Level Architecture

- **Chrome MV3 content‑script only** – `public/manifest.json` injects the compiled script `dist/content-scripts/editable-text-area.js` into every LinkedIn page (`https://www.linkedin.com/*`).
- **DOM observer** – `src/content-scripts/editable-text-area.ts` creates a single `MutationObserver` on `document.body`. It watches for newly added comment editors using selectors defined in `src/lib/constants.ts` (`DOM.SELECTORS.EDITABLE_COMMENT_BOX`).
- **Idempotent wiring** – Each detected editor receives the attribute `data‑mutated` (`DOM.ATTR.DATA_MUTATED`) to prevent duplicate button injection.
- **UI injection** – A light‑bulb “idea” button (`nw-idea-button`) is appended next to the editor row. Clicking the button starts the extraction flow.
- **Extraction & validation** –
  - **Messaging threads**: extracts sender and the last three messages, validates with `src/lib/schemas.ts` (`MessagesSchema`).
  - **Post comments**: extracts the post and visible comments, validates with `PostCommentsSchema`.
- **Prompt flow** –
  - **Messaging**: `createMessageReplyModal()` → `buildMessagesPrompt()` → `createTextModal()`.
  - **Post comments**: `createPostCommentPromptModal()` → `buildLinkedInCommentPrompt()` → `createTextModal()`.
- **Reusable utilities** –
  - **Constants** (`src/lib/constants.ts`) centralize LinkedIn DOM selectors and the class names Netwrite puts on the page. Icons live in `src/ui-kit/icons.ts`, design values in `src/ui-kit/tokens.ts`.
  - **Prompt helpers** (`src/prompt/prompt-utils.ts`) provide `joinSections()`, `asFencedBlock()`, ensuring consistent formatting across `src/prompt/messages.ts` and `src/prompt/post-comment.ts`.
  - **UI kit** (`src/ui-kit/`) is the one place for reusable UI: tokens, icons, buttons, form controls, dialog, popover, notice, the privacy strip. Features in `src/ui/` and `src/options/` compose it. See _UI kit_ below.
- **Styling** – Scoped under `nw-*` in the ordered partials in `src/styles/` (built into `dist/styles.css` by `scripts/build-css.cjs`) to avoid clashes with LinkedIn’s own styles.

## Important Project‑Specific Conventions (from `.github/copilot‑instructions.md`)

- **Selectors live in one place** – Extend `src/lib/constants.ts` (`DOM.SELECTORS`) for any new UI locations.
- **Idempotent DOM wiring** – Always guard with `DOM.ATTR.DATA_MUTATED` before attaching UI elements.
- **Messaging sender extraction** – Prefer `DOM.SELECTORS.MESSAGING_SENDER_NAME`; avoid generic `a[href*='/in/']` which can match `@mentions`.
- **Editable‑text utilities** – Use `setEditableText()` / `ensureEnterToSend()` from `src/lib/editable-text.ts` when inserting preset replies.
- **Prompt formatting** – Reuse `joinSections()` and `asFencedBlock()` from `src/prompt/prompt-utils.ts`.
- **UI styling** – Build UI from `src/ui-kit/`; no inline styles except computed positions, no hard-coded colours, sizes or radii (use the `--nw-*` tokens), no `!important`, no `window.confirm`, no `innerHTML`.
- **Messaging presets** – Located in `src/ui/message-reply-modal.ts`; applied via `applyMessageTemplate()`.

## Project Structure (summary)

```
src/
├─ content-scripts/        # entry points – DOM observation & UI injection
│   ├─ editable-text-area.ts, profile.ts, job-description.ts
│   └─ extract/            # DOM readers (post, messaging, signed-in name)
├─ background/             # service worker (AI calls, storage for samples and sign-off name)
├─ options/                # options page: options.ts mounts providers-, signoff- and voice-section
├─ lib/                    # constants, schemas and validator, AI client/settings, host theme, signature, slop check
├─ prompt/                 # prompt builders and formatting helpers
├─ ui/                     # feature UI built on the kit
│   ├─ *-modal.ts          # comment, repost, connection note and message reply dialogs
│   ├─ compose-fields.ts   # fields shared by those dialogs
│   ├─ idea-button.ts, quick-replies-panel.ts
│   ├─ text-modal.ts       # result window wiring
│   └─ result/             # flow.ts (state machine), view.ts, checks.ts, provider-picker.ts
├─ ui-kit/                 # the shared UI library (no imports from lib, prompt or chrome.*)
│   ├─ tokens.ts, dom.ts, icons.ts
│   ├─ primitives/         # button, iconButton, link, chip, pill, badge, stepBar
│   ├─ forms/              # field, input, textArea, select, pill and segmented groups, checkboxList, toggleSwitch, postPreview
│   ├─ feedback/           # notice, statusText, checksList, confirmBar, spinner, liner strip
│   └─ overlay/            # dialog, popover, focus helpers
└─ styles/                 # ordered CSS partials: 00 tokens, 10 reset, 20-50 surfaces, 55-58 kit, options/

public/                    # manifest.json, options.html (a shell), icons/
tests/                     # extension-load, lib, ui, ui-kit, options, styles
dist/                      # generated by `bun run build`
```

## UI kit

- **Where things live** – every reusable piece is in `src/ui-kit/` and exported from its `index.ts`. Features import from `../ui-kit`; the kit never imports from `../lib`, `../prompt`, `zod` or `chrome.*` (`tests/ui-kit/boundary.test.ts` enforces it, and no `innerHTML`).
- **Look** – "Security Envelope Liner": ink navy and liner blue on plain paper, one seal-red mark, a fine-line liner strip that says where text goes ("Stays on this page" or "Sent to `<host>` when you generate"). Light and dark themes; `data-nw-theme` on `<html>` is set by `src/lib/host-theme.ts` from LinkedIn's theme.
- **Tokens** – `src/ui-kit/tokens.ts` is the source of truth; `src/styles/00-tokens.css` mirrors it as `--nw-*` custom properties on `.nw-root` (a test compares them and checks WCAG contrast). Every injected top-level element carries `nw-root`, which scopes the tokens and the reset (`10-reset.css`).
- **CSS pipeline** – `scripts/build-css.cjs` concatenates `src/styles/*.css` in filename order into `dist/styles.css` (content scripts) and the shared partials plus `src/styles/options/` into `dist/options.css` (options page). Add a partial by number; `tests/styles/` fails on classes nothing uses.
- **Dialogs** – use `openDialog` (role, focus trap, focus return, scoped Escape, discard bar). Only one dialog is mounted at a time, so a form `hide()`s itself before handing over to the next window.
- **Accessibility** – target WCAG 2.2 AA: named controls, labels tied to inputs, visible focus that survives forced colors, reduced motion.

## Writing helpers

- **Connection notes** – `src/content-scripts/profile.ts` adds a second button (user-plus icon) next to the profile summary button. `createConnectionNoteModal()` → `buildConnectionNotePrompt()` → `createTextModal()` with `maxChars` (200 free / 300 Premium).
- **Reply to comments** – `extractReplyTarget()` (`extract/post.ts`) finds the comment a reply editor answers by DOM position (the last comment before the editor). When set, `replyTo` switches the comment prompt to reply wording.
- **Voice profile** – writing samples live in `chrome.storage.local` (`src/lib/voice-settings.ts`, edited on the options page) and are added to every prompt through `buildSystemBlock({ voiceSamples })`. Content scripts load them with `loadVoiceSamples()` before building a prompt.
- **Refine and check** – under a generated answer, the result window (`src/ui/result/`) offers rewrite chips (`REFINEMENTS` / `buildRefinePrompt()` in `src/prompt/refine.ts`) and a local check (`findSlop()` / `fixPunctuation()` in `src/lib/slop.ts`) plus length warnings (`maxChars`, `typicalWords`). `BANNED_WORDS` in `slop.ts` also feeds the prompt's banned-word list.

## Additional Notes

- The repository uses **Bun** as both package manager and build tool; all scripts in `package.json` are built around it.
- **Biometric formatter** – `bun run format` invokes Ultracite/Biome; the repo prefers tabs, so preserve existing formatting.
- **Optional AI generation** – `src/background/service-worker.ts` calls a user-configured OpenAI-compatible API (via the `openai` SDK in `src/lib/ai-client.ts`) and streams replies to content scripts over a port (`src/lib/ai-bridge.ts`). Several providers can be saved (`src/lib/ai-settings.ts`, in `chrome.storage.local`) and one is in use; the prompt window can switch it via the worker. They are edited on the options page (`public/options.html` is a shell; `src/options/` builds it). Content scripts never read the token or call the API directly.

## Additional Development Commands

- **Run tests** – execute all tests with:

  ```bash
  bun test
  ```

  To run a single test file:

  ```bash
  bun test path/to/test-file.test.ts
  ```

- **Import external Claude Code configuration** – if you have configuration files from other agents (e.g., OpenAI Codex, Gemini), you can import them safely:
  1. Run `/import` to scan for importable items.
  2. Review the listed digest and run `/import --yes=<digest>` to apply.

---

_Generated by Claude Code._
