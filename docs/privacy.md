# Privacy Policy for Netwrite

Last updated: 2026-12-22

Netwrite is a Chrome extension that helps you write LinkedIn comments, replies, reposts and connection notes. This page says what it reads, what it keeps, and what leaves your browser.

## What data we collect

Netwrite has no server, no account and no analytics. It collects nothing about you for itself.

On LinkedIn pages, when you click one of its buttons, it reads the text it needs to write the prompt: the post and its visible comments, the last messages in a thread, or the profile you are viewing. It reads this only after you click, and it stays on the page until you choose to generate.

It keeps these on your device only:

- **AI provider settings:** the name, server address and model of each provider you add, and the list of models last loaded from it.
- **API token:** the token for each provider, if you enter one.
- **Writing samples:** the samples you add on the options page, so replies sound like you.
- **Sign-off name:** the name you save for signing messages.

## How data is stored

Everything above is stored in `chrome.storage.local` in your browser profile. Nothing is synced to other devices or to Google.

The API token and the writing samples are encrypted before they are stored. The encryption key can't be exported from the browser, so a copy of the storage files alone does not reveal them. Software or people with access to your browser profile while you are signed in could still use them. Only the extension's background worker reads them. The scripts running on LinkedIn pages can't.

## How data is used

- The page text is used to build the prompt you see and can edit.
- Your provider settings, token and writing samples are used when you click **Generate**, **Regenerate**, a rewrite button or **Load models**.
- The sign-off name is added to message replies you generate.

## Third-party services

If you connect an AI provider, Netwrite sends it the prompt you can see and edit, and any writing samples you added, when you click **Generate** or **Regenerate**. A rewrite button also sends the draft being rewritten. It also contacts the provider's server to list its models when you click **Load models**. The provider is the one you chose, at the address you entered. It may be a hosted service or a server on your own machine. Its own privacy policy applies to what it does with the prompt.

If you don't connect a provider, nothing leaves the page. You copy the prompt yourself.

Netwrite makes no other network requests and loads no code from outside its package.

## Data sharing

We don't sell your data, share it, or send it anywhere other than the provider you set up.

## Data retention and deletion

Data stays on your device until you delete it. Remove a provider on the options page to delete its settings and token. Clear the writing samples on the options page to delete them. Uninstalling the extension removes everything it stored.

## Changes to this policy

If Netwrite's practices change, this page is updated and the date at the top changes. Changes that affect what leaves your browser are listed in the [changelog](../CHANGELOG.md).

## Contact

Questions about privacy: open an issue at <https://github.com/ersanyamarya/netwrite/issues>.
