# Netwrite — Copilot instructions

## Big picture (MV3 content script only)

- Chrome MV3 **content-script only** (no background/popup). `public/manifest.json` injects `src/content-scripts/editable-text-area.js` from `dist/` on `https://www.linkedin.com/*`.
- `src/content-scripts/editable-text-area.ts` registers a single `MutationObserver` on `document.body`, finds editors via `DOM.SELECTORS.EDITABLE_COMMENT_BOX`, marks them with `DOM.ATTR.DATA_MUTATED`, and injects the lightbulb button.
- Click flow branches by page type:
  - **Messaging threads** (`/messaging/thread/` or `.msg-thread`): extract sender + last 3 messages, validate with `MessagesSchema`, open `createMessageReplyModal()` → `buildMessagesPrompt()` → `createTextModal()`.
  - **Post comments**: extract post + comments, validate with `PostCommentsSchema`, open `createPostCommentPromptModal()` → `buildLinkedInCommentPrompt()` → `createTextModal()`.

## Project-specific conventions

- **Selectors live in one place**: extend `src/lib/constants.ts` (`DOM.SELECTORS`) and update helpers; avoid ad-hoc selectors in logic.
- **Idempotent DOM wiring**: always gate on `DOM.ATTR.DATA_MUTATED` to avoid duplicate buttons on repeated mutations.
- **Messaging sender extraction pitfall**: don’t use broad `a[href*='/in/']` (it matches `@mentions` in message paragraphs). Prefer `DOM.SELECTORS.MESSAGING_SENDER_NAME` and keep fallbacks mention-safe (see `extractMessageSenderNameRaw()` in `src/content-scripts/editable-text-area.ts`).
- **Editable text UX**: use `setEditableText()`/`ensureEnterToSend()` from `src/lib/editable-text.ts` when inserting preset replies.
- **Prompt formatting**: reuse `joinSections()`/`asFencedBlock()` from `src/prompt/prompt-utils.ts` to keep output consistent; both `prompt/messages.ts` and `prompt/post-comment.ts` follow this pattern.
- **UI styling**: extension classes use `nw-*` and are styled in the partials in `src/styles/`; keep inline styles minimal and build UI from `src/ui-kit/` (tokens in `src/ui-kit/tokens.ts`, dialogs via `openDialog`).
- **Messaging presets**: presets live in `src/ui/message-reply-modal.ts` and are applied via `applyMessageTemplate()`; the preset panel toggles in `editable-text-area.ts` for thread pages.

## Developer workflows

- `bun install`
- `bun run dev` (watch build + copy assets to `dist/`)
- `bun run build` (clean + compile + copy to `dist/`)
- Load unpacked: `chrome://extensions` → Developer mode → **Load unpacked** → select `dist/`

## Formatting/linting

- Use Ultracite/Biome: `bun run format`.
- Preserve existing formatting (Biome prefers tabs in this repo); avoid drive-by reformatting.
