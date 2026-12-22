# Chrome Web Store Listing — Netwrite

> Last Updated: 2026-12-22, for version 0.3.2

This file is the single source for the Chrome Developer Dashboard form. It is not shipped in the extension zip (`bun run package` zips `dist/` only).

## Status and next steps

**Status:** not submitted yet. Nothing has been uploaded to the Chrome Web Store. The package, listing text, images and privacy policy are ready for 0.3.2. Everything left needs the owner's LinkedIn login or Google account.

Do these in order:

1. [ ] **Test 0.3.2 on LinkedIn.** Download `netwrite-v0.3.2.zip` from the [release](https://github.com/ersanyamarya/netwrite/releases/tag/v0.3.2), unzip it, and load the folder at `chrome://extensions` with **Load unpacked**. With the console open, try a comment, a reply, a message thread, a profile and a job page, and generate once with your real provider. `docs/ui-kit-qa.md` has the full checklist.
2. [ ] **Set up the developer account** in the [dashboard](https://chrome.google.com/webstore/devconsole): register and pay the one-time fee, turn on 2-Step Verification for the Google account, then set and verify the contact email.
3. [ ] **Create the item.** Upload `netwrite-v0.3.2.zip`, then fill in the form from the sections below: Store Listing, Graphics & Assets, Permissions Justification, Privacy & Data Use, Distribution.
4. [ ] **Submit for review.** Paste the Review Notes into the test instructions if the form offers them.
5. [ ] **Record the result here:** set the 0.3.2 status under Version History, and add the store link to the README.

If step 1 finds a bug, fix it, release a new version and upload that zip instead.

## Store Listing

**Extension Name** [REQUIRED]

Netwrite

**Short Description** [REQUIRED]

Drafts comments, replies, and connection notes for LinkedIn pages. Bring your own AI provider (optional).

This is the `description` in `public/manifest.json`. The store takes it from the package, so change it there.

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
There is no Netwrite server, no account and no analytics. If you don't connect a provider, nothing leaves the page. If you do, Netwrite sends the prompt you can see and edit, only to the provider you chose, and only when you click Generate, Regenerate, a rewrite button or Load models. A rewrite also sends the draft being rewritten. Your API token and writing samples stay on your device, encrypted, and are never synced.

Netwrite writes drafts. You stay in control of what you post. It is an independent project and is not affiliated with, endorsed by or sponsored by LinkedIn.

Support
Questions and bug reports: https://github.com/ersanyamarya/netwrite/issues

**Category** [REQUIRED]

Social Media & Networking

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

Regenerated on 2026-12-22 from the 0.3.2 UI with `bun run store-assets`, which builds the extension and renders its real windows with made-up content. Run it again after any UI change.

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

| Data Type                    | Collected?                                        | Transmitted Off-Device?                                                                                             | Purpose                                          | Shared with Third Parties?              |
| ---------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | --------------------------------------- |
| Personally identifiable info | Sign-off name you type, stored locally            | No                                                                                                                  | Signs message replies                            | No                                      |
| Health info                  | No                                                | No                                                                                                                  |                                                  |                                         |
| Financial info               | No                                                | No                                                                                                                  |                                                  |                                         |
| Authentication info          | API token you enter, stored encrypted locally     | Sent only to the AI server you chose, as the request's credential                                                   | Lets the provider you chose accept your requests | No (it goes to the provider you set up) |
| Personal communications      | Message thread text read after you click          | Only inside the prompt you see, to the AI server you chose, when you click Generate, Regenerate or a rewrite button | Writes the reply you asked for                   | No (it goes to the provider you set up) |
| Location                     | No                                                | No                                                                                                                  |                                                  |                                         |
| Web history                  | No                                                | No                                                                                                                  |                                                  |                                         |
| User activity                | No                                                | No                                                                                                                  |                                                  |                                         |
| Website content              | Post, comments, profile text read after you click | Only inside the prompt you see, to the AI server you chose, when you click Generate, Regenerate or a rewrite button | Builds the prompt and writes the draft           | No (it goes to the provider you set up) |

Writing samples you add are also stored encrypted on the device and sent inside the prompt to your chosen provider when you generate or rewrite.

### Data Use Certification

- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]

https://github.com/ersanyamarya/netwrite/blob/main/docs/privacy.md

Live: the URL returned 200 on 2026-12-22. It always shows the version on `main`.

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]

Sanyam Arya

**Contact Email** [REQUIRED]

Not set yet (next step 2). It lives on the developer account and is shown publicly on the listing.

**Support URL / Email** [RECOMMENDED]

https://github.com/ersanyamarya/netwrite/issues

**Homepage URL** [RECOMMENDED]

https://github.com/ersanyamarya/netwrite#readme

## Version History

| Version | Date       | Changes                                                                                                                                                                                                                                     | Status         |
| ------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| 0.3.2   | 2026-12-22 | A page left open while the extension updates now says to reload; the length label no longer runs into its hint; dependencies updated.                                                                                                       | Next to submit |
| 0.3.1   | 2026-12-20 | Generation failures show an error instead of waiting forever; content scripts about 60 percent smaller; clearer privacy text.                                                                                                               | Not submitted  |
| 0.3.0   | 2026-12-16 | A new look with a dark theme that follows LinkedIn; a privacy line in the result window; accessible windows and a single-column settings page; message presets sign with your own name; fewer, clearer choices; copy failures are reported. | Not submitted  |
| 0.2.0   | 2026-10-06 | Optional AI generation with your own provider, voice profile, connection notes, reply to a comment, refine and check, profile summary, reposts, quick replies, job description extraction.                                                  | Not submitted  |

## Review Notes

A reviewer can test without an AI server: on a LinkedIn post, click the lightbulb next to a comment box, write a take and choose a tone, then use Copy prompt. No account or token is needed. To test generation, add a provider on the settings page (any OpenAI-compatible server) and press Generate.

### Known Issues / Limitations

- Netwrite relies on LinkedIn's page layout. If LinkedIn changes it, a button may not appear until the extension is updated.
- Chrome asks for access to the AI server's address when the provider is saved. This is expected.

### Rejection History

None yet.

## Pre-publish checklist

Checked 2026-12-22 for 0.3.2. Open items are under [Status and next steps](#status-and-next-steps); this list is what already passes.

### Manifest & Package

- [x] manifest_version is 3, and the name is `Netwrite`.
- [x] Version is 0.3.2. The first upload can be any version; each later one must be higher.
- [x] Manifest description is 105 characters (limit 132).
- [x] The zip holds only files from `dist/`: no source maps, no `CHROMEWEBSTORE.md`, no `docs/`. It is 0.4 MB.
- [x] All manifest paths are relative.

### Permissions

- [x] `storage` is the only required permission. `activeTab` and `tabs` aren't needed, because content scripts are matched to `linkedin.com`.
- [x] Hosts are optional and requested per server when a provider is saved.
- [x] Every permission is justified above.

### Store Listing Content

- [x] The description is specific, with no keyword stuffing or misleading claims.
- [x] Single purpose is narrow.
- [x] LinkedIn is named only to say what the extension works on, with a non-affiliation line.
- [x] The category exists in the current store list.

### Graphics

- [x] Store icon 128×128 PNG.
- [x] Four screenshots at 1280×800, a 440×280 small promo tile and a 1400×560 marquee, with no alpha channel.
- [x] Screenshots show the current UI.

### Privacy & Compliance

- [x] Data disclosure matches the code, `docs/privacy.md` and the README "Privacy" section.
- [x] The privacy policy URL is live.
- [x] Only `chrome.storage.local` is used, never `chrome.storage.sync`.
- [x] No remote code: AI calls send data and receive text. CSP is `script-src 'self'; object-src 'self'` (`bun run check-csp`).
- [x] The code is not obfuscated or minified.

### Functionality

- [x] Typecheck, 272 tests, format, security scan and package pass.
- [x] The built service worker streams a reply, and reports a rejected token, against a local test server with `openai` 7.80.0.
- [x] With no provider, the Copy path still works. A failure while loading settings ends with an error message.
