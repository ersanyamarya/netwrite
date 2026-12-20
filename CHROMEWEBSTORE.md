# Chrome Web Store Listing — Netwrite

> Last Updated: 2026-12-20

This file is the single source for the Chrome Developer Dashboard form. It is not shipped in the extension zip (`bun run package` zips `dist/` only).

## Store Listing

**Extension Name** [REQUIRED]

Netwrite

**Short Description** [REQUIRED]

Drafts LinkedIn comments, replies and connection notes in your voice. Use your own AI provider, or copy the prompt.

**Detailed Description** [REQUIRED]

Netwrite helps you write LinkedIn comments, replies, reposts and connection notes in your own voice. You tell it what you think, and it builds the prompt from the post, the comments or the profile in front of you.

What you can do
A lightbulb button appears where you write on LinkedIn.
Comments and replies: pick a tone and a length, and reference other comments. In a reply box, the prompt switches to reply wording.
Connection notes: written from the profile, with the 200 character (free) or 300 character (Premium) limit built in.
Messages: quick-reply presets and a reply form for message threads and chat pop-ups.
Profile summary, reposts and job pages: prompts for a profile summary, a repost with your thoughts, and a job description.
Your voice: add up to five writing samples on the settings page and every prompt uses them.
Refine and check: rewrite a draft with one click (shorter, more casual, more direct, add a question, more specific). A local check flags filler wording and drafts that run long.
Your choice of AI: copy the prompt into any chat, or connect an OpenAI-compatible API (hosted, or a local server such as Ollama or LM Studio) and generate inside the page. Save several providers and switch between them.

How to use it

1. Click the lightbulb button next to a comment box, a message box or on a profile.
2. Write your take and choose a tone and a length.
3. Copy the prompt into any chat, or press Generate if you connected a provider.
4. Read the draft, edit it, and post it yourself.

Privacy
There is no Netwrite server, no account and no analytics. If you don't connect a provider, nothing leaves the page. If you do, Netwrite sends the prompt you can see and edit, only to the provider you chose, and only when you click Generate or Load models. Your API token and writing samples stay on your device, encrypted, and are never synced.

Netwrite writes drafts. You stay in control of what you post. It is an independent project and is not affiliated with, endorsed by or sponsored by LinkedIn.

Support
Questions and bug reports: https://github.com/ersanyamarya/netwrite/issues

**Category** [REQUIRED]

Social & Communication

**Single Purpose** [REQUIRED]

Helps you write LinkedIn comments, replies, reposts and connection notes by building a prompt from the page you are on and, if you connect an AI provider, generating a draft.

**Primary Language** [REQUIRED]

English

## Graphics & Assets

| Asset                          | Dimensions  | Status   | Filename                                        |
| ------------------------------ | ----------- | -------- | ----------------------------------------------- |
| Store Icon [REQUIRED]          | 128×128 PNG | ✅ Ready | `public/icons/icon-128.png`                     |
| Screenshot 1 [REQUIRED]        | 1280×800    | ✅ Ready | `store-assets/screenshot-1-comment.png`         |
| Screenshot 2 [RECOMMENDED]     | 1280×800    | ✅ Ready | `store-assets/screenshot-2-answer.png`          |
| Screenshot 3 [RECOMMENDED]     | 1280×800    | ✅ Ready | `store-assets/screenshot-3-connection-note.png` |
| Screenshot 4                   | 1280×800    | ✅ Ready | `store-assets/screenshot-4-providers.png`       |
| Small Promo Tile [RECOMMENDED] | 440×280     | ✅ Ready | `store-assets/promo-small.png`                  |
| Marquee Promo Tile             | 1400×560    | ✅ Ready | `store-assets/promo-marquee.png`                |

### Screenshot Notes

1. The comment form on a LinkedIn post: your take, a tone and a length.
2. A generated draft with Regenerate, Copy and Insert buttons.
3. The connection note form with the 200 or 300 character limit.
4. The settings page, where an AI provider is added.

The screenshots match the 0.3.0 look. Re-check them against the UI before each submission (user to-do).

## Permissions Justification

| Permission                     | Type                      | Justification                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storage`                      | permissions               | Saves your settings on this device: the AI providers you add (name, server address, model), the encrypted API token, your writing samples and the name you sign messages with. Nothing is synced or sent anywhere by this permission.                                                                                                                                                          |
| `https://www.linkedin.com/*`   | content script matches    | Adds the writing button to comment boxes, message replies, profiles and job pages, and reads the post, comments, thread or profile you clicked on to build the prompt. The extension reads the page only after you click its button.                                                                                                                                                           |
| `https://*/*` and `http://*/*` | optional_host_permissions | Needed only if you connect your own AI server. You choose any OpenAI-compatible server, including one on your own machine (for example Ollama or LM Studio), so its address can't be known in advance. Chrome asks you to allow that one server when you save the provider, never at install, and the extension contacts no other host. If you don't connect a provider, none of this is used. |

**Remote code:** the extension runs only the code in its package. AI calls send the prompt and receive text; they load no code, and nothing is evaluated from a response.

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** Yes, locally. Nothing is collected by or sent to the developer.

| Data Type                    | Collected?                                        | Transmitted Off-Device?                                                             | Purpose                                          | Shared with Third Parties?              |
| ---------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------- |
| Personally identifiable info | Sign-off name you type, stored locally            | No                                                                                  | Signs message replies                            | No                                      |
| Health info                  | No                                                | No                                                                                  |                                                  |                                         |
| Financial info               | No                                                | No                                                                                  |                                                  |                                         |
| Authentication info          | API token you enter, stored encrypted locally     | Sent only to the AI server you chose, as the request's credential                   | Lets the provider you chose accept your requests | No (it goes to the provider you set up) |
| Personal communications      | Message thread text read after you click          | Only inside the prompt you see, to the AI server you chose, when you click Generate | Writes the reply you asked for                   | No (it goes to the provider you set up) |
| Location                     | No                                                | No                                                                                  |                                                  |                                         |
| Web history                  | No                                                | No                                                                                  |                                                  |                                         |
| User activity                | No                                                | No                                                                                  |                                                  |                                         |
| Website content              | Post, comments, profile text read after you click | Only inside the prompt you see, to the AI server you chose, when you click Generate | Builds the prompt and writes the draft           | No (it goes to the provider you set up) |

Writing samples you add are also stored encrypted on the device and sent inside the prompt to your chosen provider on Generate.

### Data Use Certification

- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]

https://github.com/ersanyamarya/netwrite/blob/main/docs/privacy.md

This page is live only once `docs/privacy.md` is pushed to `main` (user to-do). Open the URL in a browser before submitting.

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]

Sanyam Arya

**Contact Email** [REQUIRED]

TODO (user): the email on the developer account, shown publicly on the listing.

**Support URL / Email** [RECOMMENDED]

https://github.com/ersanyamarya/netwrite/issues

**Homepage URL** [RECOMMENDED]

https://github.com/ersanyamarya/netwrite#readme

## Version History

| Version | Date       | Changes                                                                                                                                                                                                                                     | Status |
| ------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 0.3.0   | 2026-12-16 | A new look with a dark theme that follows LinkedIn; a privacy line in the result window; accessible windows and a single-column settings page; message presets sign with your own name; fewer, clearer choices; copy failures are reported. | Draft  |
| 0.2.0   | 2026-10-06 | Optional AI generation with your own provider, voice profile, connection notes, reply to a comment, refine and check, profile summary, reposts, quick replies, job description extraction.                                                  | Draft  |

## Review Notes

A reviewer can test without an AI server: on a LinkedIn post, click the lightbulb next to a comment box, write a take and choose a tone, then use Copy prompt. No account or token is needed. To test generation, add a provider on the settings page (any OpenAI-compatible server) and press Generate.

### Known Issues / Limitations

- Netwrite relies on LinkedIn's page layout. If LinkedIn changes it, a button may not appear until the extension is updated.
- Chrome asks for access to the AI server's address when the provider is saved. This is expected.

### Rejection History

None yet.

## Pre-publish checklist

Checked 2026-12-20 against `public/manifest.json`, the built zip (`release/netwrite-v0.3.0.zip`) and this file. Pass, or user to-do.

### Manifest & Package

- [x] manifest_version is 3.
- [ ] Version bumped: user to-do. The code and wording changed after v0.3.0 was released (error handling, smaller content scripts, privacy text), so cut 0.3.1 first and upload that zip. The store rejects a version that isn't higher than the published one.
- [x] Name matches: `Netwrite`.
- [x] Manifest description is under 132 characters (104). The store short description above is 115.
- [x] No unnecessary files in the zip: 17 files, all from `dist/`, no source maps, no `CHROMEWEBSTORE.md`, no `docs/`.
- [x] Zip is far under 2 GB (0.4 MB).
- [x] All manifest paths are relative.

### Permissions

- [x] Minimum permissions: `storage` only. Hosts are optional and asked per server.
- [x] Every permission justified above.
- [x] No unused permissions.
- [x] `activeTab` and `tabs` not needed: content scripts are matched to `linkedin.com`.
- [x] Host access justified, including `https://*/*` and `http://*/*` as optional, requested per origin at provider save time.

### Store Listing Content

- [x] Detailed description is specific and has no implementation details.
- [x] Single purpose is narrow.
- [x] No misleading claims; the LinkedIn non-affiliation line is included.
- [x] No keyword stuffing.
- [x] LinkedIn is named only to say what the extension works on and that it isn't affiliated. User to-do: confirm the name use is acceptable to you.
- [ ] Contact email: user to-do, set it on the developer account.

### Graphics

- [x] Store icon 128×128 PNG.
- [x] Four screenshots at 1280×800, a 440×280 small promo tile and a 1400×560 marquee.
- [ ] Screenshots are current: user to-do, compare them with the 0.3.0 UI.

### Privacy & Compliance

- [x] Data disclosure matches the code and `docs/privacy.md` and README "Privacy".
- [ ] Privacy policy URL is live: user to-do, push `docs/privacy.md` to `main`, then open the URL.
- [x] `chrome.storage.sync` is not used (only `chrome.storage.local`).
- [x] No remote code: AI calls send data and receive text; CSP is `script-src 'self'; object-src 'self'` (`bun run check-csp` passes).
- [x] No obfuscated code; the build is not minified.

### Functionality

- [ ] Load `dist/` unpacked in Chrome and test on a LinkedIn feed, a profile and a message thread with the console open: user to-do (needs your LinkedIn login).
- [x] Typecheck, 265 tests, format, security scan and package pass.
- [x] Handles missing setup: with no provider, Generate shows "AI generation isn't set up yet" and the Copy path still works. A failure while loading settings now ends with an error message instead of waiting forever.
