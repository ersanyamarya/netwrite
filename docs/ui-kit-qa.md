# UI kit: verification and manual QA

The UI kit refactor was built and tested without driving a browser, so this file does two jobs: it records what the automated checks prove, and it gives you a checklist to run on linkedin.com for the things only a real page can show. Tick each box or file a follow-up.

## 1. What the commands prove

Run from the repository root. All of these pass at the end of Phase 13.

| Command              | Proves                                                                                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run build`      | Five bundles only (`dist/src/{background,content-scripts,options}/…`), `dist/styles.css` and `dist/options.css` built from partials                                                                                                         |
| `bun test`           | 240+ tests: kit components, dialog and popover behaviour, result flow and view, the four form dialogs, options sections, token contrast and CSS mirror, dead-CSS and CSS-syntax checks, no private text in the console, the built extension |
| `bun run typecheck`  | `tsc --noEmit` over `src/` and `tests/`                                                                                                                                                                                                     |
| `bunx biome check .` | Lint and format                                                                                                                                                                                                                             |
| `bun run security`   | Lockfile, manifest CSP, secret scan                                                                                                                                                                                                         |

What these cannot show, and the checklist below covers: that LinkedIn's real markup is still read correctly, that the dark theme is detected on a live page, that the signed-in name can be read, and how it all looks and feels.

## 2. Critique findings re-checked

Source: `.impeccable/critique/2026-12-12T14-16-28Z__src-ui.md` (23/40) and the two assessments behind it.

### Priority issues

| Finding                                                                | Status                             | Where                                                                                                                                                                                                                    | How it is checked                                                                                                                                                                                                                |
| ---------------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **P0** Presets signed with the author's name                           | **Fixed**                          | `src/ui/message-reply-modal.ts:46-47` (tokens), `src/lib/signature.ts:22,30`, name from options or the signed-in LinkedIn user                                                                                           | `tests/lib/signature.test.ts`, `tests/ui/message-reply-modal.test.ts`, `tests/ui/quick-replies-panel.test.ts` (no name gives no signature and never "Sanyam"). The signed-in-name selector is unverified live: manual step B-4   |
| **P0** Modals had no dialog semantics, focus trap or focus return      | **Fixed**                          | `src/ui-kit/overlay/dialog.ts:57-77`, `src/ui-kit/overlay/focus.ts:33`                                                                                                                                                   | `tests/ui-kit/dialog.test.ts` (role, aria-modal, labelledby and describedby, Tab wrap both ways, focus return, Escape only from inside, discard bar, single dialog)                                                              |
| **P1** Too many choices at once                                        | **Partly fixed**                   | Tones 4 + "More tones" (`src/ui/compose-fields.ts:13`), presets 4 + "More" (`src/ui/quick-replies-panel.ts:18`, `src/ui/message-reply-modal.ts:196`), message formality, call-to-action and extras behind "More options" | `tests/ui/compose-dialogs.test.ts`, `tests/ui/message-reply-modal.test.ts`. Every decision now shows at most four options. The comment form still shows all its blocks at once: deferred with the "Generate first" flow decision |
| **P1** Token drift (8 font sizes, 10 radii, ~15 colours, `!important`) | **Fixed**                          | `src/ui-kit/tokens.ts`, `src/styles/00-tokens.css`, `src/styles/10-reset.css`                                                                                                                                            | `tests/ui-kit/tokens.test.ts` (CSS mirrors tokens), `rg "#[0-9a-f]{3,6}" src/styles` matches only the tokens file, `rg "!important" src/styles` is empty                                                                         |
| **P1** Input borders at 1.54:1                                         | **Fixed**                          | `src/ui-kit/tokens.ts:61` (light `#77839f`), `:84` (dark)                                                                                                                                                                | `tests/ui-kit/tokens.test.ts`: borders, icons and focus ring are at least 3:1 on paper and muted surfaces in both themes                                                                                                         |
| **P1** No dark mode                                                    | **Fixed in code, unverified live** | `src/lib/host-theme.ts:55`, dark tokens `src/ui-kit/tokens.ts:77`                                                                                                                                                        | `tests/lib/host-theme.test.ts` (marker class, body background, fallback). The LinkedIn selector is a best guess: manual step A-1                                                                                                 |
| **P1** Job button shows raw JSON                                       | **Deferred**                       | `src/content-scripts/job-description.ts:82`                                                                                                                                                                              | Out of scope in the plan. The window is now a read-only text area in the kit dialog with Copy. Follow-up F-1                                                                                                                     |
| **P1** Lime border on post text                                        | **Fixed**                          | Rule and class removed                                                                                                                                                                                                   | `rg "99cc00" src public` is empty                                                                                                                                                                                                |

### Other findings

| Finding                                                               | Status                                    | Where or why                                                                                                                                                                                     |
| --------------------------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Private text printed to the console                                   | **Fixed** (found while writing this file) | `src/content-scripts/editable-text-area.ts`, `profile.ts`. `tests/content-scripts/no-private-logging.test.ts` fails on any `console.log` or a warning that carries post, message or profile text |
| `window.confirm` in modals and options                                | **Fixed**                                 | `rg "window.confirm" src` is empty. Dialog discard bar and `confirmBar` (`src/ui-kit/feedback/confirm-bar.ts`)                                                                                   |
| Edits lost on Escape or backdrop click                                | **Fixed**                                 | `isDirty` on the form dialogs; a press that starts inside and ends on the backdrop no longer closes                                                                                              |
| Two dialogs stacking on a double click                                | **Fixed**                                 | `src/ui-kit/overlay/dialog.ts` returns the mounted dialog                                                                                                                                        |
| Escape on LinkedIn's own popups closed Netwrite                       | **Fixed**                                 | Escape is handled on the dialog element only                                                                                                                                                     |
| Focus yanked out of the prompt box when the provider status arrived   | **Fixed**                                 | `src/ui/result/view.ts` `keepFocus`; `tests/ui/result/view.test.ts`                                                                                                                              |
| Streaming had no live region                                          | **Fixed**                                 | `src/ui/result/view.ts:72,220` (`aria-live="polite"`, `aria-busy`)                                                                                                                               |
| Copy failure was silent                                               | **Fixed**                                 | Status line says "Couldn't copy…"                                                                                                                                                                |
| Errors vanished after 6 seconds, even for keyboard users              | **Fixed**                                 | `src/ui-kit/feedback/notice.ts:34` (errors persist; pause on hover and focus)                                                                                                                    |
| Labels not tied to inputs                                             | **Fixed**                                 | `src/ui-kit/forms/field.ts`; tests assert every `label[for]` resolves                                                                                                                            |
| Fact-check switch claimed the AI "checks the topic online"            | **Fixed**                                 | Now "Asks the AI to double-check claims…"                                                                                                                                                        |
| Footer hint "Opens the prompt, ready to copy" with a provider set     | **Fixed**                                 | "You can edit the prompt before you use it."                                                                                                                                                     |
| Disabled "(none)" select in one-person threads                        | **Fixed**                                 | Only "Replying to" is shown                                                                                                                                                                      |
| "Qualify lead" jargon                                                 | **Fixed**                                 | Shown as "Check if it's a fit"                                                                                                                                                                   |
| Idea button unlabelled, label promised generation                     | **Partly fixed**                          | First button on a page shows "Draft" (`src/ui/idea-button.ts:16`); labels no longer promise generation. Hover title remains the only help afterwards                                             |
| Rewrite overwrote the previous answer                                 | **Partly fixed**                          | A failed or stopped rewrite keeps the earlier answer (`src/ui/result/flow.ts:70`); there is still no version history. F-2                                                                        |
| No onboarding, options page opens with "Optional."                    | **Deferred**                              | F-3                                                                                                                                                                                              |
| Three unthrottled `MutationObserver`s scanning the whole page         | **Deferred**                              | Not in scope. F-4                                                                                                                                                                                |
| Connection note asks the plan (200 or 300) every time                 | **Deferred**                              | F-5                                                                                                                                                                                              |
| Profile read scrolls the page with only a disabled button as feedback | **Deferred**                              | F-6                                                                                                                                                                                              |
| "Generate" as the primary path over copy-prompt                       | **Deferred by decision**                  | Decided after the library                                                                                                                                                                        |

## 3. Manual QA on linkedin.com

Do the whole list once in **light** and once in **dark** (LinkedIn: profile menu, Settings, Display, Dark mode; also try "Device settings" with your OS in each mode). Reload the extension from `chrome://extensions` and refresh LinkedIn first. Use a build from `bun run build`.

"Liner" means the privacy line at the bottom of the result window. With no provider set it must read **Stays on this page**. With a provider set it must read **Sent to `<host>` when you generate**.

### A. Theme and chrome

- [ ] **A-1 Theme follows LinkedIn.** Open any post's comment box and click the idea button. Light: paper-white dialog, navy text. Dark: navy dialog with light text; nothing glares. Switch LinkedIn's theme while the page is open and open a dialog again: it matches. If dark never applies, note LinkedIn's `<html>` class names (DevTools) and file F-7.
- [ ] **A-2 First-use label.** On a fresh page load the first Netwrite button shows the word **Draft** next to the bulb. Click any Netwrite button: the word disappears from all of them and stays gone until the next page load.
- [ ] **A-3 No stray styling.** Post text has no green outline. LinkedIn's own buttons, inputs and checkboxes look unchanged.

### B. Feed and posts

- [ ] **B-1 Comment.** Feed, click the comment box, click the bulb. Dialog "Comment on this post": focus is in **Your take**. Tone shows four choices and **More tones (3)**; Length is one segmented control reading No limit, Short · 25 words, Medium · 50 words, Long · 100 words.
- [ ] **B-2 Discard bar.** Type in Your take, press Escape. A bar asks "Discard your changes?" with **Keep editing** focused. Keep editing returns to the form; Escape twice does not close; Discard closes and focus returns to the bulb. With nothing typed, Escape closes at once.
- [ ] **B-3 Prompt window.** Fill Your take, **Generate prompt**. The result window opens (the form is hidden, not stacked). Without a provider: Copy prompt is the one filled (primary, ink-navy) button, the liner says Stays on this page, steps show 1. Inputs, 2. Prompt. **Back** returns to the form with your text intact.
- [ ] **B-4 Reply to a comment.** Click Reply under a comment, click the bulb. Title is "Reply to this comment" and the form says "reply".
- [ ] **B-5 Post page.** Open a single post's page and repeat B-1 and B-3.
- [ ] **B-6 Repost.** Click the bulb beside the reaction count: "Repost with your thoughts". Fact check on by default, with the description "Asks the AI to double-check claims…".
- [ ] **B-7 Checkbox.** In the comments list, click a comment card: its checkbox toggles and the count updates (this is the place LinkedIn's own checkbox styling used to fight us).

### C. Messaging

- [ ] **C-1 Quick replies.** Open a thread (Messaging page, then a chat pop-up). The button is named **Quick replies** (and shows that text beside the bulb until first used). It opens a panel above the composer with four chips and **More replies (2)**; hovering or tabbing to a chip previews it; choosing one inserts it into the message box and closes the panel. Nothing is sent.
- [ ] **C-2 Sign-off with a name.** In the options set "Name for sign-offs" to your name. Insert a preset: it ends with `Regards,` and your name (or `Best, <first name>` for the Not yet preset).
- [ ] **C-3 Sign-off without a name.** Clear the name. If LinkedIn shows your name on the page, presets use it; if not, they end with no signature. Never anyone else's name.
- [ ] **C-4 More options.** In the panel choose More options. "Reply to message" opens. Context card shows who wrote last. Presets show four plus **More presets (2)**. Choose **Generate a prompt**: Tone four plus More tones, Length, Intent (reads "Check if it's a fit"), and a **More options** disclosure holding Formality and call-to-action. **Your context** is the first field, above Tone, and is not inside More options.
- [ ] **C-5 One-person thread.** In a thread with only one person, the form shows only Replying to.

### D. Profiles and jobs

- [ ] **D-1 Profile summary.** On a profile, click the first bulb ("Draft a summary of this profile"). A prompt window opens; the page scrolls while it reads, then returns.
- [ ] **D-2 Connection note.** Click the second (user-plus) button. Length offers **200 characters · free** and **300 characters · Premium**; pick each and generate. With a provider set, an answer over the limit shows "n characters over the 200 limit".
- [ ] **D-3 Job page.** On a job, the button reads "Details of this job"; it opens the job details as read-only text with Copy. (Follow-up F-1: it is raw JSON.)

### E. Result window with a provider

Set a provider first (section F).

- [ ] **E-1 Generate.** In any prompt window the liner reads **Sent to `<host>` when you generate**, with the provider picker in the hint if you saved two or more. Generate is the one primary button; Copy prompt is secondary. Click Generate: **Stop** has focus, the answer streams, Copy and Insert are disabled until it ends.
- [ ] **E-2 Done.** After the stream ends, focus moves to **Insert** (if you did not move it), the counts show words and characters, and the checks line appears ("No AI tells or length problems found", or a list with **Fix punctuation**).
- [ ] **E-3 Rewrite.** Chips (Shorter, More casual, …) are disabled while streaming and rewrite the answer afterwards. Make one fail (disconnect, or a wrong token): the earlier answer stays, an error notice stays on screen until you dismiss it, and the panel explains what happened.
- [ ] **E-4 Insert and close.** Insert puts the text in the editor and closes; focus lands in the editor. Closing mid-stream stops the request (the provider's dashboard shows no further tokens).
- [ ] **E-5 Back with edits.** Edit the prompt, press **Back**: the discard bar appears (not a browser prompt).

### F. Options page

Click the Netwrite toolbar icon.

- [ ] **F-1 Providers.** The empty state is a boxed message with a fine-line pattern on top. Add a provider (for example Ollama `http://localhost:11434/v1`): Chrome asks for access to that address; **Load models** fills the model list; **Save** shows "Saved…". The row shows **In use**.
- [ ] **F-2 Switch and edit.** Add a second provider; choosing its radio switches **In use**. Click a row to edit; Save again keeps it.
- [ ] **F-3 Remove.** **Remove** shows an inline bar "Remove X? Its token is deleted…" with **Keep it** focused. Remove deletes it and drops the access Chrome had granted (check `chrome://extensions`, Details, Site access).
- [ ] **F-4 Name for sign-offs.** Save a name; reload the page; it is still there. Save it empty: the status explains what happens instead.
- [ ] **F-5 Writing voice.** Paste two samples separated by `---`; the count reads "2 of 5 samples"; Save. **Clear** asks inline first; **Keep them** keeps them.
- [ ] **F-6 Theme and width.** The page follows your OS theme. At 360px wide and at 200% zoom it is one column and nothing is clipped.

## 4. Accessibility checks

Do these on at least B-1 to B-3, C-1, E-1 to E-5 and the options page.

- [ ] **Keyboard only.** Unplug the mouse. Reach the bulb with Tab, open it with Enter or Space. Tab order inside a dialog follows the visual order; Tab from the last control wraps to the first, Shift+Tab the other way; focus never reaches the LinkedIn page behind.
- [ ] **Visible focus.** Every control shows a clear ring (2px, offset 2px) in both themes.
- [ ] **Escape.** Escape closes only the focused dialog. With a LinkedIn menu open and focus in it, Escape does not close a Netwrite dialog.
- [ ] **Focus return.** After closing a dialog, focus is back on the bulb (or the editor after Insert).
- [ ] **Quick replies by keyboard.** Enter on the button opens the panel with focus on the first chip; arrows move between chips and More options; Escape closes it and focus returns to the button.
- [ ] **Forced colours.** Chrome DevTools, Rendering, "Emulate CSS media feature forced-colors: active" (or Windows High Contrast). Focus rings, borders and icons stay visible; selected pills, steps and switches are distinguishable; the liner pattern disappears and its text stays readable.
- [ ] **Zoom and width.** 200% browser zoom and a 360px window: dialogs scroll inside, footer buttons are all reachable, nothing overlaps.
- [ ] **Reduced motion.** Turn on "reduce motion" in the OS: dialogs and notices appear without animation.
- [ ] **Screen reader spot check.** With VoiceOver or NVDA: opening a dialog announces its title and subtitle; fields are announced with their labels and hints; the streaming answer is announced once it finishes, not word by word; an error notice is announced when it appears; the step bar announces the current step.
- [ ] **Contrast.** Hint text, step labels and the liner line are readable in both themes.

## 5. Assumptions to confirm on a live page

These are best guesses, flagged in the plan's decisions log. Each fails safe (no dark theme, no signature) rather than wrongly.

1. LinkedIn's dark theme is detected by a class marker on `<html>` or `<body>`, else by the page's real background colour (`src/lib/host-theme.ts`).
2. The signed-in name is read from the global nav "Me" photo's `alt` (`DOM.SELECTORS.SIGNED_IN_NAME_IMAGES` in `src/lib/constants.ts`).
3. `input.nw-checkbox` is specific enough to beat LinkedIn's checkbox styling without `!important`.

## 6. Follow-ups

| #   | Follow-up                                                                                                 |
| --- | --------------------------------------------------------------------------------------------------------- |
| F-1 | Format the job details instead of showing raw JSON                                                        |
| F-2 | Keep a history of rewrites so a bad one can be undone                                                     |
| F-3 | First-run explanation, and a clearer opening on the options page                                          |
| F-4 | Throttle the page observers and scan only added nodes                                                     |
| F-5 | Remember the connection-note limit (200 or 300)                                                           |
| F-6 | Show a visible "Reading profile…" state while the page scrolls                                            |
| F-7 | If the dark theme is not detected, record LinkedIn's marker and add it to `src/lib/host-theme.ts`         |
| F-8 | Decide the "Generate first" flow now that the kit exists; fold the comment form's blocks behind "Options" |
