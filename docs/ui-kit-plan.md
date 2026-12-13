# Netwrite UI kit: one shared, accessible UI library

Every piece of Netwrite UI (idea button, quick replies, the four form modals, the result modal, notices, profile and job buttons, the options page) gets rebuilt from one framework-free kit in `src/ui-kit/`, styled by one token set with light and dark themes. The visual world is "Security Envelope Liner": ink navy, liner blue, white paper, one seal-red mark, and a fine-line liner strip that says where text goes. When every phase is done the extension looks like a calm editor's desk on LinkedIn, meets WCAG 2.2 AA (dialogs, focus, contrast, forced colors), no longer signs messages as the author, and ships smaller bundles built only from real entry points.

## How to use this plan

- One phase per coordinator session, in order. Tick a task's box (`[ ]` → `[x]`) in the commit that finishes it.
- Branching: work on the current branch `main`, one commit per phase (Conventional Commits, e.g. `feat(ui-kit): ...`). No branches, no worktrees. Never push unless the user asks.
- Verification at the end of every phase (all must pass before the commit): `bun run build`, `bun test`, `bunx biome check .`, `bun run typecheck` (added in Phase 0; it runs `tsc --noEmit`), and `bun run security`. Run `bun run format` before `biome check`.
- **Model column:** `claude-agent/haiku` mechanical, `claude-agent/sonnet` normal implementation, `claude-agent/opus` only for:
  - Phase 0, build entries and CSS pipeline: every later phase and the release zip depend on it; a wrong entry list or CSS order breaks the shipped extension in ways the manifest test only partly catches.
  - Phase 3, token spec and theme architecture: every component and every later phase builds on these names and contrast values; a wrong contrast or naming scheme spreads silently into every surface.
  - Phase 6, dialog primitive (focus trap, focus return, scoped Escape, singleton, dirty-form confirm): cross-cutting a11y design used by every modal; focus bugs are hard to see in review and costly to redo across six surfaces.
  - Phase 9, splitting `src/ui/text-modal.ts`: a 441-line closure mixing a step state machine, streaming, abort and checks; subtle regressions (lost answers, double streams, stolen focus) are hard to catch in a diff.
- **Roster:** `SMALL` = `claude-agent/haiku`, `MID` = `claude-agent/sonnet`, `LARGE` = `claude-agent/opus` (OpenCode subagent `model` parameter).
- **The coordinator runs on `claude-agent/sonnet` and never switches model** (the prompt cache is per model). `claude-agent/sonnet` rows run inline.
- **`claude-agent/haiku` and `claude-agent/opus` rows run as subagents.** The brief must stand alone: task row, files, the phase's "Done when" check and, for `claude-agent/opus`, its reason above. The coordinator reviews the diff, runs the verification commands, then ticks the box.
- **Batch:** consecutive `claude-agent/haiku` rows on nearby files go to one subagent; a lone one-file `claude-agent/haiku` row runs inline. Subagents on the same files run one after another.
- A task runs in its own session (the harness's new-session command with the tier's model) only if the user wants to steer it.
- Ask before going beyond a phase's tasks. Log decisions and surprises in "Decisions log".

## Ground rules

- **Runtime:** Bun (package manager, bundler, test runner), TypeScript strict (`tsconfig.json`, `noUncheckedIndexedAccess`), Chrome MV3, no UI framework. Biome via Ultracite, tabs, line width 160. Run `bun install` first: on this machine `node_modules/` was missing, which is why `bunx tsc --noEmit` reported `Cannot find type definition file for 'chrome-types'`.
- **Dependencies:** adding a devDependency changes `bun.lock`; `bun run security` runs `validate-lock` and `verify-lock`, so commit the updated lock and re-run it. Pin exact versions like the existing devDependencies.
- **Layout:**
  - `src/ui-kit/` holds presentation only: `tokens.ts`, `dom.ts`, `icons.ts`, `primitives/`, `forms/`, `overlay/`, `feedback/`, `index.ts`. It may import only from inside `src/ui-kit/`. Never from `../lib`, `../prompt`, `zod` or `chrome.*` (a test enforces this from Phase 4).
  - Feature UI (tone groups, presets, slop checks, provider picker, step machine) stays in `src/ui/` (rename folders only if a phase says so) and composes the kit.
  - Shared non-UI text helpers (`countWords`, whitespace regexes) live in `src/lib/text.ts`.
  - CSS source lives in `src/styles/` as ordered partials, concatenated into `dist/styles.css` (content scripts) and `dist/options.css` (options page) by `scripts/build-css.cjs` (Phase 0).
- **Styling:** no Shadow DOM (decided). Every class uses the `nw-` prefix (after Phase 2), every attribute `data-nw-*`. A scoped reset under `.nw-root` replaces `!important` fights with LinkedIn. Colours, sizes, radii, z-index only through tokens (CSS custom properties) after Phase 3. The liner pattern appears only in the privacy strip and one empty state, never behind text.
- **Icons:** one registry in `src/ui-kit/icons.ts`, built with `createElementNS` (no `innerHTML`), one stroke width, `aria-hidden="true"` unless the icon is the only label.
- **Testing:** `bun test`. Pure logic (token contrast, word counts, signature, step machine, focus-order helpers) is tested directly. DOM behaviour (dialog focus trap, Escape, popover) is tested with `@happy-dom/global-registrator` preloaded through `bunfig.toml` (Phase 0). Tests use inline fixtures only; never real LinkedIn data, never a real API key or provider URL. `tests/extension-load.test.ts` must stay green: it builds and checks every manifest-referenced file and every `options.html` script exists in `dist/`.
- **Safety:** the kit never touches `chrome.*` or storage. Content scripts never read the API token (unchanged). No `window.confirm`, no `innerHTML` with dynamic strings. Do not change prompt wording, generation flow order, or whether "Generate" is primary (decided later, not here).
- **Facts to verify before coding:**
  - LinkedIn's dark-theme signal on the host page (believed to be a class such as `theme--dark` on `<html>`). Check on linkedin.com in Phase 3 and record the selector in `src/lib/constants.ts`; if unverifiable, fall back to `prefers-color-scheme` and log it.
  - The signed-in user's name source on LinkedIn (global nav "Me" photo `alt`, or similar) for Phase 1. Verify on a live page; if not reliable, ship the options field only.
  - Bun bundler flags (`--target browser`, explicit entries, `--root`, `--watch`) via Context7 before Phase 0, and happy-dom registrator setup via Context7 before adding it.
- **Critique source:** `.impeccable/critique/2026-12-12T14-16-28Z__src-ui.md` (score 23/40; P0: hardcoded signature, modal lacks dialog semantics; P1: token drift, contrast, no dark mode, job button raw JSON, lime border). The browser could not be driven during the critique, so Phase 13 lists explicit manual QA steps for the user.

## Phase 0: Build, typecheck and test foundation

**Value:** Bundles are built only from the five real entry points for the browser, CSS comes from ordered partials, the codebase is typechecked in CI, and DOM behaviour can be unit tested. Nothing user-visible changes.
**Done when:** `bun install && bun run build && bun test && bunx biome check . && bun run typecheck && bun run security` all pass; `find dist -name '*.js'` lists only `src/content-scripts/{editable-text-area,profile,job-description}.js`, `src/background/service-worker.js` and `src/options/options.js`; `dist/styles.css` is byte-identical to today's `public/styles.css` (diff against `git show HEAD:public/styles.css`); CI runs the typecheck step.

| Done | Task | Model |
|---|---|---|
| [x] | Typecheck: run `bun install`; add `typescript` (exact version from `bun.lock`, 5.9.3) to `devDependencies`; add `"typecheck": "tsc --noEmit"` to `package.json`; widen `tsconfig.json` `include` to `src/**/*.ts` and `tests/**/*.ts` (drop `rootDir` if it blocks tests; keep `noEmit`, add `bun-types` via `types` if tests need it); fix any type errors without behaviour changes. Accept: `bun run typecheck` exits 0. | claude-agent/sonnet |
| [x] | CI: add `- run: bun run typecheck` after `bun test` in `.github/workflows/ci.yml`. Accept: workflow YAML lists build, test, typecheck, biome check, security in that order. | claude-agent/haiku |
| [x] | Build entries: replace the `src/**/*.ts` glob in the `build` script with the five explicit entries (`src/content-scripts/editable-text-area.ts`, `src/content-scripts/profile.ts`, `src/content-scripts/job-description.ts`, `src/background/service-worker.ts`, `src/options/options.ts`), switch `--target node` to `--target browser`, keep `--format iife --root . --outdir dist` so manifest paths stay `src/.../*.js`; make `dev` still rebuild on change. Add a test in `tests/extension-load.test.ts` asserting `dist/` contains exactly those five `.js` files. Accept: Done-when file list, existing manifest tests green, extension loads in Chrome with no console errors. | claude-agent/opus |
| [x] | CSS pipeline: move `public/styles.css` into ordered partials under `src/styles/` (`00-tokens.css`, `10-reset.css`, `20-components.css`, `30-surfaces.css`, `90-utilities.css`, split by existing section comments, no rule changes) and move `public/options.css` to `src/styles/options/`; add `scripts/build-css.cjs` (Node, no dependencies) that concatenates partials in filename order into `dist/styles.css` and the shared token, reset and component partials plus options partials into `dist/options.css`; call it from `build`; make `copy` no longer ship the old files; update `copy:watch`/`dev` to watch `src/styles`. Document the pipeline in a header comment. Accept: byte-identical `dist/styles.css`; `options.html` renders unchanged; the `package.json scripts` test finds `scripts/build-css.cjs`. | claude-agent/opus |
| [x] | DOM test setup: add `@happy-dom/global-registrator` (exact version) as a devDependency, `bunfig.toml` with `[test] preload = ["./tests/setup/happy-dom.ts"]`, and the preload file that registers it; add one smoke test `tests/setup/dom-smoke.test.ts` (create a button, focus it, assert `document.activeElement`). Confirm `tests/extension-load.test.ts` still passes with the preload. Accept: `bun test` green, `bun run security` green with the new lock. | claude-agent/sonnet |
| [x] | Text helpers: move the three duplicated `countWords`/`WHITESPACE` definitions (`src/ui/text-modal.ts`, `src/content-scripts/editable-text-area.ts`, `src/ui/quick-replies-panel.ts`) into `src/lib/text.ts` and import them; add `tests/lib/text.test.ts` (empty, whitespace-only, newlines, punctuation). Accept: one definition remains (`trail grep countWords`), tests green. | claude-agent/haiku |

## Phase 1: P0, stop signing messages as the author

**Value:** Message presets no longer sign as "Sanyam Arya" for every user; they sign with the user's own name, or not at all when it is unknown.
**Done when:** `trail grep "Sanyam"` finds no match in `src/`; new unit tests for signature handling pass; on the options page a "Name for sign-offs" field saves and reloads; with the field empty and no detectable name, presets end with no signature line.

| Done | Task | Model |
|---|---|---|
| [x] | Pure signature logic in `src/lib/signature.ts`: `formatSignOff(style: "regards" or "best", name?: string)` returning `"Regards,\n<full name>"`, `"Best, <first name>"`, or `""` when the name is blank; `applySignature(template, signOff)` that strips the trailing blank lines when the sign-off is empty. Tests in `tests/lib/signature.test.ts` cover full name, single-word name, blank, whitespace-only. | claude-agent/sonnet |
| [x] | Storage: extend the worker-owned settings (follow `src/lib/voice-settings.ts` and `src/background/voice-store.ts` runtime-message pattern) with a `signerName` string (max 80 chars, trimmed); add `loadSignerName()` for content scripts. Accept: unit test for the clean and trim function; content scripts never call `chrome.storage` directly. | claude-agent/sonnet |
| [x] | Detection fallback: add a selector constant (verified live, see Ground rules) to `src/lib/constants.ts` and `readSignedInName()` in `src/content-scripts/extract/` returning the name or `undefined`. Options value wins over detection. Accept: unit test with an inline HTML fixture for found and missing cases. | claude-agent/sonnet |
| [x] | Wire it: in `src/ui/message-reply-modal.ts` remove `SIGNATURE_REGARDS` and `SIGNATURE_BEST` (lines 40-41), build presets from `formatSignOff` with the resolved name passed in by `src/content-scripts/editable-text-area.ts`; add the "Name for sign-offs" field and hint to `public/options.html` and `src/options/options.ts` (current markup style; rebuilt in Phase 11). Add a CHANGELOG "Unreleased, Fixed" line. Accept: Done-when checks. | claude-agent/sonnet |

## Phase 2: One prefix, `nw-`

**Value:** All injected classes, attributes and the port name use one Netwrite prefix, so later phases build on final names and stale `la-`/`linkedin-assist` references disappear.
**Done when:** `rg -n "\bla-\|data-la-\|netwrite__\|linkedin-assist" src public CLAUDE.md README.md` finds nothing (escape the alternation for rg); build, tests, biome, typecheck pass; the extension still injects buttons on a LinkedIn feed page.

| Done | Task | Model |
|---|---|---|
| [x] | Rename CSS classes `la-*` and `netwrite__*` to `nw-*` (keep BEM shape: `nw-block__elem--mod`) across `src/styles/**`, `src/**/*.ts`, `public/options.html`. Accept: rg check above for classes. | claude-agent/haiku |
| [x] | Rename attributes `data-la-*` to `data-nw-*` in `src/lib/constants.ts` (`DOM.ATTR`) and any literal uses; rename `AI_GENERATE_PORT` value `la-generate` to `nw-generate` in `src/lib/ai-bridge.ts` (both ends import the constant; confirm with `trail callers AI_GENERATE_PORT`). Accept: rg check, generation still streams after a full extension reload. | claude-agent/haiku |
| [x] | Docs: replace `linkedin-assist__*` and `la-` mentions in `CLAUDE.md` and `README.md` with `nw-`. Accept: rg check for docs. | claude-agent/haiku |

## Phase 3: Tokens, themes and the scoped reset

**Value:** One documented token set drives every colour, size, radius, layer and focus ring; injected UI follows LinkedIn's light or dark theme, survives forced colors, and stops fighting LinkedIn with `!important`.
**Done when:** `tests/ui-kit/tokens.test.ts` passes (contrast: text pairs at least 4.5:1, control borders and focus ring at least 3:1 against both grounds in both themes); `rg -n "#[0-9a-fA-F]{3,6}" src/styles` matches only `00-tokens.css`; `rg -c "!important" src/styles` is 0 outside the forced-colors block; `99cc00` is gone; `color-scheme: light` is gone; dark theme visibly applies on LinkedIn dark mode.

| Done | Task | Model |
|---|---|---|
| [x] | Token spec: write `src/ui-kit/tokens.ts` (typed source of truth: palette ink navy `#16233F`, liner blue `#2F4A7D`, liner tint `#E9EEF6`, paper white, seal red `#B54A2E`; one danger, one success; type scale of at most 5 sizes with the draft at 15px; spacing 4px scale; at most 4 radii; z-index layers `popover`, `modal`, `notice`; focus ring width, offset, colour; motion durations) with light and dark (envelope inside: liner-navy ground, paper card) values, plus `contrastRatio()` and a `toCssVariables(theme)` helper. Add `tests/ui-kit/tokens.test.ts` enforcing the ratios in Done when. Mirror the values in `src/styles/00-tokens.css` as `--nw-*` custom properties under `.nw-root` and `[data-nw-theme="dark"] .nw-root`, plus a test that parses the CSS file and asserts it matches `tokens.ts`. | claude-agent/opus |
| [x] | Theme follow: `src/lib/host-theme.ts` (feature side, LinkedIn-specific) detects the host theme from the verified selector, sets `data-nw-theme` on `document.documentElement`, and updates it via one `MutationObserver` on that element's `class`; start it from the three content scripts; options page sets it from `prefers-color-scheme`. Remove `color-scheme: light`. Unit test the detection function with fixtures. | claude-agent/sonnet |
| [x] | Scoped reset: `src/styles/10-reset.css` resets box-sizing, font, margins, buttons, inputs, checkboxes and `appearance` only under `.nw-root` with low-specificity `:where()` selectors; delete the 15 `!important` declarations on `.nw-checkbox`; add a `@media (forced-colors: active)` block (borders `CanvasText`, focus ring `Highlight`, keep icons visible with `currentColor`); add `@media (prefers-reduced-motion: reduce)` that zeroes transitions. Accept: Done-when rg checks; a checkbox in the message modal renders and toggles on LinkedIn. | claude-agent/sonnet |
| [x] | Replace every hard-coded value in `src/styles/20-*`, `30-*`, `options/*` with tokens: collapse 8 font sizes, 10 radii, ~15 colours (including `#b24020` and `#b42318` into the danger token) and z-index `10000`/`10001` into token layers; raise input borders to the 3:1 border token; delete the lime `#99cc00` border on the post commentary text. Accept: Done-when rg checks. | claude-agent/sonnet |

## Phase 4: Kit foundation and primitives

**Value:** A `src/ui-kit` library exists with DOM helpers, one icon registry and the basic primitives, guarded so it can never pull in zod or `chrome.*`.
**Done when:** `tests/ui-kit/boundary.test.ts` fails if any file under `src/ui-kit/` imports outside it or references `chrome.`; primitive tests pass; `src/ui-kit/index.ts` exports every primitive; no surface uses them yet (no visual change).

| Done | Task | Model |
|---|---|---|
| [x] | `src/ui-kit/dom.ts`: port `el`, `fieldset`, `labeled` from `src/ui/components/dom.ts` plus `uid(prefix)` for label and aria ids; `src/ui-kit/index.ts` barrel. Boundary test `tests/ui-kit/boundary.test.ts` (scan imports with a regex; also assert no `innerHTML` in the kit). | claude-agent/sonnet |
| [x] | Icon registry `src/ui-kit/icons.ts`: move the seven icons (IDEA, CONNECT, CLOSE from `UI.SVG` in `src/lib/constants.ts`; WARNING from `src/ui/notice.ts`; COPY, CHECK, SPARKLE from `src/ui/text-modal.ts`) as path data, redraw to one stroke width (1.75 on a 24 grid), build with `createElementNS`, `aria-hidden` by default; `icon(name, { label? })`. Replace SPARKLE with a neutral "pen" or "refresh" glyph (brief forbids sparkles). Test: every name renders an `svg` with the shared stroke width. Old constants stay until surfaces migrate. | claude-agent/haiku |
| [x] | Primitives in `src/ui-kit/primitives/`: `button` (variants primary, secondary, quiet, danger; sizes; `busy` state with `aria-busy` and disabled), `iconButton` (requires an accessible label), `link`, `chip` (toggle, `aria-pressed`), `pill` (static label), `badge`, `stepBar` (ordered list, `aria-current="step"`). One shared `.nw-pill` base in `src/styles/20-components.css` replaces the six near-duplicate pill styles' rules (old class names stay as aliases until their surfaces migrate). Tests in `tests/ui-kit/primitives.test.ts` for roles, aria states, busy toggling, and that `iconButton` without a label throws. | claude-agent/sonnet |

## Phase 5: Forms and feedback components

**Value:** Every input and status pattern exists once in the kit with labels tied to controls, ready for surfaces to use.
**Done when:** form and feedback tests pass; each control's `<label for>` or `aria-labelledby` resolves to an element in tests; hints link through `aria-describedby`.

| Done | Task | Model |
|---|---|---|
| [x] | `src/ui-kit/forms/`: `field` (label, hint, error with `aria-describedby` and `aria-invalid`), `input`, `textArea` (optional live counter with `maxChars`), `select`, `pillGroup` and `segmented` (radio semantics, arrow-key roving), `checkboxList`, `toggleSwitch` (`role="switch"`), `fieldRow`, `postPreview` (read-only quoted post, no lime border). Port behaviour from `src/ui/components/inputs.ts` (including `updateOptions`). Tests in `tests/ui-kit/forms.test.ts`: label association, arrow keys in `segmented`, counter over limit state. | claude-agent/sonnet |
| [x] | `src/ui-kit/feedback/`: `notice` (info, success, error; error persists until dismissed; auto-hide pauses on hover and focus; `role="status"` or `role="alert"` for error), `statusText` (icon plus text, `aria-live="polite"`), `checksList` (list of issues with optional fix action), `spinner` (respects reduced motion, has text alternative). Tests in `tests/ui-kit/feedback.test.ts` for persistence, pause on focus, live-region roles. | claude-agent/sonnet |
| [x] | `src/ui-kit/feedback/liner-strip.ts`: the signature privacy strip, a footer edge with the fine-line liner pattern (CSS `repeating-linear-gradient` in `src/styles/20-components.css`, confined to the strip, text on a solid paper band, pattern removed under forced colors) taking `{ destination?: string }` and rendering "Stays on this page" or "Sent to <host> when you generate"; plus `linerEmptyState(message)` for the one empty state. Test both texts and that the text node is not inside the patterned element. | claude-agent/sonnet |

## Phase 6: Accessible dialog and popover

**Value:** One dialog primitive gives every modal proper semantics, a focus trap, focus return, Escape scoped to the focused dialog, a non-blocking unsaved-changes confirm, and no stacked modals; one popover primitive does the same for small anchored panels.
**Done when:** `tests/ui-kit/dialog.test.ts` and `tests/ui-kit/popover.test.ts` (happy-dom) pass covering every behaviour in the task rows; no `window.confirm` in the kit.

| Done | Task | Model |
|---|---|---|
| [x] | `src/ui-kit/overlay/dialog.ts`: `openDialog({ title, description?, body, footer, isDirty?, onClose, initialFocus? })` rendering `.nw-root` overlay with `role="dialog"`, `aria-modal="true"`, `aria-labelledby` to the title id and `aria-describedby`; Tab and Shift+Tab wrap inside; focus moves to `initialFocus` or the first field and returns to the opener on close (or to `document.body` safely if the opener is gone); Escape handled on the dialog element only and only when focus is inside it; backdrop click and Escape route through `requestClose()` which, when `isDirty()` is true, shows an in-dialog confirm bar ("Discard changes?" with Keep editing and Discard, Keep editing focused) instead of `window.confirm`; a module-level singleton closes or refuses a second dialog (document the choice); `inert` on nothing outside (host page untouched); returns a handle with `close`, `setBusy`, `replaceBody`. Tests for each behaviour. | claude-agent/opus |
| [x] | `src/ui-kit/overlay/popover.ts`: anchored panel for quick replies: `aria-expanded` and `aria-controls` on the trigger, focus first item on open, arrow keys move between items, Escape and outside click close and return focus to the trigger, repositions within the viewport, z-index from the popover token. Tests in `tests/ui-kit/popover.test.ts`. | claude-agent/sonnet |

## Phase 7: Idea button, quick actions and quick replies on the kit

**Value:** The first injected surfaces use the kit: a quiet circular idea button at LinkedIn toolbar size with a text label on first use, and an accessible quick replies popover.
**Done when:** `src/ui/idea-button.ts` and `src/ui/quick-replies-panel.ts` import only from `src/ui-kit` for UI; manual check on a feed post and a messaging thread: button visible, keyboard reachable, popover opens and closes with keyboard, focus returns; tests pass.

| Done | Task | Model |
|---|---|---|
| [x] | `src/ui/idea-button.ts`: build from `iconButton` and `icon("idea")`; 32px circle; on first use show a visible text label ("Draft") next to it, remembered by a `data-nw-*` flag per session (no storage); keep the `DOM.ATTR.DATA_MUTATED` guard in callers. Drop its `../lib` UI import. Update the quick-action buttons in `src/content-scripts/editable-text-area.ts` (repost) the same way. Test the first-use label logic. | claude-agent/sonnet |
| [x] | `src/ui/quick-replies-panel.ts`: rebuild on `popover` and `chip`; keep preset content and `applyMessageTemplate()` behaviour; max 4 visible choices per decision point (group the rest under "More"). Delete its old pill CSS. | claude-agent/sonnet |

## Phase 8: The four form modals on the kit

**Value:** Comment, message reply, repost and connection note forms open as accessible dialogs with labelled fields, consistent controls and at most 4 visible options per choice.
**Done when:** the four modals and `src/ui/compose-fields.ts` use `openDialog` and kit forms only; Escape with edits shows the discard bar; focus returns to the idea button on close; tests pass; manual open, fill, submit on each surface.

| Done | Task | Model |
|---|---|---|
| [x] | `src/ui/compose-fields.ts`: rebuild tone and length pickers on `segmented` and `pillGroup`; tone list stays the same data but shows 4 with "More tones" disclosure. Unit test the visible-versus-more split. | claude-agent/sonnet |
| [x] | `src/ui/post-prompt-modal.ts` and `src/ui/repost-prompt-modal.ts` on `openDialog`, `field`, `postPreview`, `button`; pass `isDirty`. | claude-agent/sonnet |
| [x] | `src/ui/message-reply-modal.ts` and `src/ui/connection-note-modal.ts` on the kit; connection note uses `textArea` counter with `maxChars` (200 or 300); message groups collapse to at most 4 visible. Keep Phase 1 signature wiring. | claude-agent/sonnet |

## Phase 9: Result modal split and privacy strip

**Value:** The result window follows the agreed reading order (step bar, draft panel with counts, checks and refine row, privacy liner strip, actions with one primary button), announces streaming text politely, never steals focus mid-stream, and its logic is testable on its own.
**Done when:** `src/ui/text-modal.ts` is gone or under 150 lines of composition; `src/ui/result/flow.ts` (step state machine, streaming, abort) has unit tests for transitions inputs to prompt to answer, regenerate, refine, abort on close, and error restoring the previous answer; the liner strip shows the right text with and without a provider; tests pass; manual generate, refine, copy, insert work.

| Done | Task | Model |
|---|---|---|
| [x] | Split `src/ui/text-modal.ts`: extract the step machine and streaming (`Step`, `enterPromptView`, `enterAnswerView`, `startGeneration`, `appendDelta`, `finishAnswer`, `restoreAnswer`, `stop`) into `src/ui/result/flow.ts` as a DOM-free controller with injected `generate` and `render` callbacks; extract `findLengthProblems` and check rendering into `src/ui/result/checks.ts`; `createTextModal` keeps its signature and callers (`trail callers createTextModal`) unchanged and composes `openDialog`, `stepBar`, `textArea`, `checksList`, `chip` refine row, `linerStrip`, `button` (one primary). Draft text at 15px with word and character counts. Streaming region `aria-live="polite"` with `aria-busy` while streaming; focus moves only after the stream ends and only if focus is still on the dialog's busy control. Tests in `tests/ui/result-flow.test.ts`. | claude-agent/opus |
| [x] | Provider picker and copy button: move `providerPicker` to `src/ui/result/provider-picker.ts` on `select`; replace local `copyButton`/`iconButton` with kit `button` plus a "Copied" `statusText`; liner strip destination from the active provider's host (`new URL(baseUrl).host`), passed in by the content script, never the token. Test host derivation for http, https, localhost with port. | claude-agent/sonnet |

## Phase 10: Notice, profile and job buttons

**Value:** Errors that need action stay until dismissed, notices pause while focused, and the profile and job buttons match the kit.
**Done when:** `src/ui/notice.ts` is a thin wrapper over kit `notice` (or removed with callers updated) and no longer imports UI from `../lib`; profile and job buttons use `button` and `icon`; tests pass.

| Done | Task | Model |
|---|---|---|
| [x] | Replace `src/ui/notice.ts` with kit `notice`; callers pass `tone: "error"` for failures that need action. Remove WARNING SVG from it. | claude-agent/sonnet |
| [x] | `src/content-scripts/profile.ts` (summary and connection note buttons) and `src/content-scripts/job-description.ts` buttons on kit `button` and `icon`; keep the job modal's current output (raw JSON) but present it in a read-only `textArea` inside `openDialog`; log "job description shows raw JSON" as a follow-up in Out of scope. | claude-agent/sonnet |

## Phase 11: Options page on the kit

**Value:** Settings render from kit components with no duplicated markup, readable status messages with icons, a clear provider list, dark theme and a layout that works on narrow windows.
**Done when:** `public/options.html` holds only the page shell (`<main class="nw-root nw-options" id="app">` plus the script and CSS links); `src/options/options.ts` builds sections from kit `field`, `input`, `select`, `button`, `statusText`, `badge`, `linerEmptyState`; all existing settings (providers add, edit, use, delete, fetch models, voice samples, sign-off name) still work; `tests/extension-load.test.ts` options script check passes; page usable at 360px width and 200% zoom.

| Done | Task | Model |
|---|---|---|
| [x] | Split `src/options/options.ts` into `src/options/providers-section.ts`, `voice-section.ts`, `signoff-section.ts`, and a small `options.ts` that mounts them; markup from kit only, ids via `uid`; provider list as a radio group (`segmented` semantics) with `badge` for the active one; empty provider list uses `linerEmptyState`. Keep storage and permission calls (`requestAccess`, `updateProviders`) unchanged. | claude-agent/sonnet |
| [x] | `src/styles/options/` partials: responsive single column below 640px, token spacing, no `!important`; `options.html` stops loading the content-script `styles.css` (gets `dist/options.css` from Phase 0 pipeline). | claude-agent/sonnet |

## Phase 12: Cleanup and docs

**Value:** One place for every reusable piece; no dead code, styles or strings; docs describe the real structure.
**Done when:** `src/ui/components/` is deleted; `UI.SVG` and unused `UI.TEXT` entries are gone from `src/lib/constants.ts`; `rg -n "innerHTML" src` finds no icon uses; dead CSS selectors are removed (a check script or test lists classes in `src/styles` with no reference in `src` or `public`, and the list is empty); `bun run security` passes; docs updated.

| Done | Task | Model |
|---|---|---|
| [x] | Delete `src/ui/components/` and old pill aliases; remove `UI.SVG` and every `UI.TEXT` key with no reference (`trail grep` each); remove the `src/ui/index.ts` re-exports that no longer exist. | claude-agent/haiku |
| [x] | Dead CSS: add `tests/styles/unused-classes.test.ts` that collects `.nw-*` classes from `src/styles/**` and fails for any not found in `src/**/*.ts` or `public/*.html`; delete what it reports (including the old `.la-checkbox-row` equivalents). | claude-agent/sonnet |
| [x] | Docs: update `CLAUDE.md` (architecture, structure tree with `src/ui-kit/`, `src/styles/`, the `nw-` prefix, kit import rule, CSS pipeline, typecheck command) and `README.md` structure section; add a CHANGELOG "Unreleased" entry (new look, dark theme, accessibility, sign-off fix). | claude-agent/haiku |

## Phase 13: Verification against the critique and manual QA

**Value:** The user has evidence that the critique's findings are fixed and a checklist they can run on linkedin.com, since the browser could not be driven during the critique.
**Done when:** `docs/ui-kit-qa.md` exists with every item ticked or a filed follow-up; all verification commands pass; the user has run the manual checklist.

| Done | Task | Model |
|---|---|---|
| [x] | Heuristic re-check: walk each finding in `.impeccable/critique/2026-12-12T14-16-28Z__src-ui.md` (P0 signature, dialog semantics; P1 choice overload, token drift, contrast 1.54:1 input border, no dark mode, raw JSON, lime border) and record fixed, partly fixed (with reason) or deferred in `docs/ui-kit-qa.md`, citing file:line. | claude-agent/sonnet |
| [x] | Write the manual QA checklist in `docs/ui-kit-qa.md` for the user, light and dark LinkedIn themes each: feed post comment, post page comment and reply to a comment, repost, messaging page and chat pop-up (quick replies, preset with and without sign-off name), profile (summary, connection note 200 and 300 limits), jobs page button, options page (add, edit, use, delete provider; voice samples; sign-off name). Each step states the action and the expected result, including the liner strip text. | claude-agent/haiku |
| [x] | Add the a11y section to `docs/ui-kit-qa.md`: keyboard-only flow (Tab order, focus visible, trap, Escape closes only the focused dialog, focus returns to the idea button), forced colors (Windows High Contrast or Chrome DevTools emulation: focus ring, borders, icons, liner strip readable), 200% zoom and 360px width (no clipped actions), reduced motion, screen reader spot check of dialog name and streaming announcement. | claude-agent/haiku |

## Out of scope

- Making "Generate" the primary flow over the prompt-copy step (decided later).
- Logo changes (`public/logo.svg` unchanged this round).
- Shadow DOM isolation (decided against).
- Formatting the job description modal output instead of raw JSON (follow-up after Phase 10).
- Prompt wording, new presets, new tones, or new LinkedIn surfaces.
- A visual regression or Playwright suite against linkedin.com.
- A CSS preprocessor, PostCSS, or a UI framework.
- Store listing images and screenshots refresh.

## Decisions log

| Date | Decision |
|---|---|
| 2026-12-12 | Visual identity: distinct Netwrite "Security Envelope Liner" world (ink navy, liner blue, liner tint, white paper, one seal red), not a LinkedIn clone; no sparkles, gradients, glow or "magic" copy. |
| 2026-12-12 | Work on `main`, one commit per phase, no branches or worktrees. Roster haiku, sonnet, opus as `claude-agent/*`. |
| 2026-12-12 | No Shadow DOM: prefixed CSS (`nw-`) plus a scoped `:where()` reset under `.nw-root`. |
| 2026-12-12 | CSS build: ordered plain-CSS partials in `src/styles/` concatenated by a dependency-free `scripts/build-css.cjs`; least tooling, keeps the `package.json scripts` test meaningful. |
| 2026-12-12 | DOM tests use `@happy-dom/global-registrator` preloaded via `bunfig.toml`: focus trap, Escape scoping and focus return cannot be checked with pure functions, and it is one dev dependency. |
| 2026-12-12 | Build narrowed to five explicit entries with `--target browser`; the kit is never an entry. |
| 2026-12-12 | Signer name: options field first, LinkedIn signed-in name second, otherwise no signature. Stored through the worker like voice samples. |
| 2026-12-12 | Theme follows the host page via `data-nw-theme` on `<html>`; exact LinkedIn dark-theme selector to be verified live in Phase 3 (fallback `prefers-color-scheme`). |
| 2026-12-12 | Found at planning time: `bunx tsc --noEmit` fails because `node_modules/` is not installed (`chrome-types` missing) and `typescript` is only a peer dependency; Phase 0 installs and adds it. |
| 2026-12-12 | SPARKLE icon replaced by a neutral glyph to honour "no sparkles". |
| 2026-12-13 | Phase 0: CSS partials are named by contiguous cascade order (00-tokens, 20-host-injection, 30-components, 40-surfaces, 50-feedback-and-controls, 90-responsive) instead of the planned component/surface split, so `dist/styles.css` stays byte-identical; Phase 3 inserts `10-reset.css` and may reorder. `options.html` keeps linking `styles.css` then `options.css` until Phase 11. |
| 2026-12-13 | Phase 1: sign-off name detection reads the `alt` of the global-nav "Me" photo (`img.global-nav__me-photo`). It could not be verified on a live LinkedIn page in this session (no browser), so it only applies when the options name is empty and a miss means no signature. Verify manually (Phase 13 QA). Release prepare inserts new versions above `[Unreleased]`; move the Unreleased notes into the new section when releasing. |
| 2026-12-13 | Phase 3: the LinkedIn dark theme is detected by marker class (`theme--dark`/`theme--light` on html or body), then by the real body background colour, then by `prefers-color-scheme`. Not verified on a live page (no browser); the background-colour step is the safety net. Danger and the seal-red mark share one token (`--nw-danger`). Spacing literals snap to the 4px scale (6->8, 10->12, 14->16, 18->20), a small visible tightening. The checkbox fight with LinkedIn is now `.nw-root input.nw-checkbox` (0,2,1) instead of `!important`; verify a checkbox toggles on linkedin.com (Phase 13 QA). |
| 2026-12-13 | Phase 4: kit primitives get their own partial `55-kit-primitives.css` (after the older button rules so variants win by order). The six old pill-like rule sets are not merged yet; each is deleted when its surface migrates (Phases 7-11), and Phase 12 removes what is left. `tsconfig` gained `DOM.Iterable`. |
| 2026-12-13 | Phase 6: dialog singleton policy: a second `openDialog` while one is mounted returns the first (stops double-click stacking); a dialog the host removed from the page, or one that was `hide()`n, does not block a new one, so flows hide the form before opening the result dialog. Backdrop clicks only close when the press also started on the backdrop (a drag ending outside no longer discards). Escape is handled on the dialog element, not the document. An outside press closes a popover without stealing focus. |
| 2026-12-13 | Phase 7: the idea button keeps `aria-label` always (the visible "Draft" is extra text, not a replacement for the name), and the label is claimed per page session through `data-nw-intro` on `<html>` (shared by the three content scripts, nothing stored). Quick replies show 4 presets and fold 2 behind "More replies"; the popover gained an `onPosition` hook for the compact layout. `UI.SVG.IDEA/CONNECT/CLOSE` are now unused by the idea button and go in Phase 12. |
| 2026-12-13 | Phase 8: forms hide themselves BEFORE handing over (`dialog.hide(); onSubmit(data, dialog.show)`), because the dialog guard allows one mounted dialog at a time. The connection-note form has no text area for the note itself, so the plan's character counter is not applied there; the limit is a two-option segmented choice, and the counter lives in the result window (Phase 9, `maxChars`). The fact-check switch description no longer claims the AI "checks the topic online" (most OpenAI-compatible endpoints cannot browse). Intent "qualify-lead" shows as "Check if it's a fit"; its value is unchanged. Footer hint is now "You can edit the prompt before you use it." |
| 2026-12-13 | Phase 9: `text-modal.ts` is now 44 lines of wiring. The state machine is `result/flow.ts` (DOM-free, 15 tests), rendering is `result/view.ts` (21 tests against a fake backend). Closing the window with an edited prompt now asks through the dialog bar (it used to discard silently; only Back asked). "Back" uses `dialog.confirmThen`, so no `window.confirm`. Focus is claimed only when lost (including focus left on a hidden element), Stop gets focus while streaming, and Insert gets it afterwards only if focus was still on Stop; this fixed the old behaviour of yanking focus out of the prompt box when the provider status arrived. The privacy strip shows `Sent to <host> when you generate` from the worker status host (now via `hostOf`). Copy failures are announced instead of logged. A failed first generation explains itself in the answer panel with a Regenerate cue and a persistent error notice. |
| 2026-12-13 | Phase 10: `src/ui/notice.ts` is deleted; callers use the kit `showNotice({ title, message, tone })`. Read and validation failures are errors (they stay until dismissed, pause on focus); the form validation notice is an error that fades. Profile and job buttons were already kit iconButtons through `createIdeaButton`; their labels now start with the first-use word (Draft, Quick replies, Details) and no longer promise generation. The job modal still opens through `createTextModal(generate: false)`, which is a read-only textarea in `openDialog` with a Copy button, so no separate dialog was written. |
| 2026-12-13 | Phase 11: `options.html` is a shell (`<body class="nw-root"><main class="nw-options" id="app">`; the root class sits on `<body>` so the page background also gets the tokens) that loads only `options.css`. `dist/options.css` is built from the shared partials listed in `scripts/build-css.cjs` plus `src/styles/options/`, so it no longer carries host-page injection styles (a test checks this). The options page is three kit-built sections (`providers-section`, `signoff-section`, `voice-section`); Remove and Clear now ask inline with the new kit `confirmBar` (also used by the dialog) instead of `window.confirm` or deleting at once. New kit helpers: `inlineField` and `confirmBar`; `field` gained `setHint`. Provider storage, permission requests (still first in the click handler) and model loading are unchanged and covered by tests that mock only the storage layer. `tsconfig` module is now ES2022 for top-level await in tests. |
| 2026-12-13 | Phase 12: `src/ui/components/`, `UI.SVG`, `UI.CLASSES.BUTTON_DEFAULTS` and the unused `UI.TEXT` keys are gone. `tests/styles/unused-classes.test.ts` fails on any `.nw-*` class no code references (it understands built names like `nw-btn--${variant}`), and on unbalanced braces or a selector left dangling before a comment; it found only the two dead checkbox-row rules. The one remaining `innerHTML` (src/lib/editable-text.ts) is the escaped fallback that writes text into LinkedIn's editor, not UI. Lesson recorded: regex edits to CSS need their diff read (one removal briefly left a dangling selector that the formatter folded into a descendant selector; the new test would now catch it). |
| 2026-12-13 | Phase 13: re-checking the critique found one finding the plan had not covered: the content scripts printed extracted post, message and profile text to the page console (and four warnings included it). Fixed here, with `tests/content-scripts/no-private-logging.test.ts`. `docs/ui-kit-qa.md` records each critique finding as fixed, partly fixed or deferred with file and line, and holds the manual checklist (light and dark, every surface, options page) and the accessibility pass. The last "Done when" item, the user running that checklist, is theirs and is left open. Three assumptions need a live page: dark-theme detection, the signed-in name selector, and the checkbox specificity. |
