<p align="center"><img src="https://raw.githubusercontent.com/syntopica/clipper/main/docs/images/hero.png" width="100%" alt="A white robot lifts an article out of a crowded browser tab and saves it as a Markdown file in a private GitHub repository"></p>

# clipper

**Save web pages as clean Markdown in your own private GitHub repository with one click in Chrome.**

[![CI on main](https://github.com/syntopica/clipper/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/syntopica/clipper/actions/workflows/ci.yml)
[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/syntopica/clipper/blob/main/LICENSE)
[![Build with Node.js 26](https://img.shields.io/badge/build-Node.js%2026-43853d)](https://github.com/syntopica/clipper/blob/main/.github/workflows/ci.yml)

You bookmarked a guide to saving seeds for next spring. By the time you need it, the author has rewritten the page and the instructions you wanted are gone.

Clipper saves the text you read, its source URL and the date in one Git commit. Open the file on GitHub or read it in any Markdown editor. You can use Clipper on its own, without running a server or installing another Syntopica tool.

<p align="center"><img src="https://raw.githubusercontent.com/syntopica/clipper/main/docs/images/how-it-works.png" width="100%" alt="Click, extract, commit: a page becomes a commit in your repository"></p>

## Install

You need desktop Chrome, a GitHub account and permission to register and install a GitHub App. Use Node.js 26 and pnpm 12.28.0 to build it, as CI does.

1. [Download the source](https://github.com/syntopica/clipper/archive/refs/heads/main.zip), unzip it and open a terminal in the folder that contains `package.json`.
2. Build the extension. `--ignore-scripts` skips setup scripts, including Git hook installation.

   ```bash
   pnpm install --frozen-lockfile --ignore-scripts
   pnpm build
   ```

3. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select `dist/`. Chrome lists it as **brain clipper**. Pin it to the toolbar.
4. Create a **private** GitHub repository for your clips. Add a README when you create it so the branch exists. Clipper writes directly to the branch. Before each upload it asks GitHub who can read the repository and refuses one that is not private, unless you allow that repository in Options.
5. [Register your GitHub App](https://github.com/syntopica/clipper/blob/main/docs/setup.md#register-the-app). Enable device flow, keep token expiration on, turn off webhooks and grant **Contents** read and write access. Install the app on the clips repository alone.
6. Right-click the extension and choose **Options**. Enter the owner, repository name, branch and app **Client ID**. Keep the suggested machine name or edit it. Leave both capture service fields blank. Click **Save**, then **Sign in with GitHub**.
7. Enter the displayed code in the GitHub tab and approve access. Leave Options open until you see `Signed in.`

## Save your first page

If you select text before clicking, the clip holds that selection plus the page's URL, title and other metadata, not the rest of the page. Without a selection it holds the whole page.

Click the toolbar icon or press `Cmd+Shift+S` on macOS or `Ctrl+Shift+S` elsewhere. When the badge says `ok`, open the latest commit in your clips repository and look for `index.md` under `clips/pending/`.

A local run on a sample article with a simulated GitHub API produced this path.

```text
clips/pending/2026/12/2026-12-27-example-org-seed-saving-01mawwx6/index.md
```

Clipper left out the navigation menu and expanded the relative link. This is the Markdown body after the YAML header.

```markdown
## Dry the seeds

Spread the seeds on a plate. Turn them once a day.

Write the variety and date on a paper envelope. See the [label template](https://example.org/labels).
```

The folder stays under `pending` even after a successful save. You can read the clip there. If you see a red `!`, hover over the icon for the reason and check **Options > Failed clips**.

## What you get

- **Readable text.** Clipper extracts the article or uses your selection. It converts headings, links, lists and code blocks to GitHub Flavored Markdown.
- **A source record.** The YAML header and `metadata.json` include the original URL, capture time, title and author when available.
- **One commit per new clip.** The text, metadata, state, optional HTML snapshot and any downloaded images land together on the branch you choose.
- **Optional image copies.** By default, images link to their original hosts. Enable downloads to save up to 30 images per clip. Skipped images keep their remote links.
- **Retries after a lost connection.** Chrome keeps queued clips on your device. You can retry or discard failed clips in Options.

## Status and limits

Clipper is a pre-1.0 Chrome extension (Manifest V3, version 0.2.0). The build targets Chrome 120. CI loads the extension in Chromium. This repository has no Firefox, Safari or mobile build.

Extraction can miss parts of a page. A Markdown body over 950,000 bytes fails. Two saves of the same page can produce separate clips. You cannot add notes or tags, clip from a context menu or process saved files inside the extension.

Use a bookmark if you only need the link. For an exact picture of the page, take a screenshot. If the contents must stay on your device, copy the text into a local file instead.

## Privacy and permissions

- **GitHub.** Clipper sends the clip, including the original URL and machine label, to GitHub. Anyone with read access to that repository can see it. The `private` label in a clip only changes metadata.
- **Sign-in.** You do not need a personal access token or app secret. Clipper stores GitHub access and refresh tokens locally. It asks Chrome to keep content scripts out of that storage. Chrome can sync repository settings and host lists. It does not sync these tokens.
- **Pages.** `activeTab` and `scripting` let Clipper read the page when you clip it. Extraction can make network requests, for example to get captions. On X and Twitter, scripts also read post data as the page loads, before you click, and keep it in the tab to help rebuild threads.
- **Tabs.** The `tabs` permission lets Clipper read URLs as you browse. If you set up the optional capture service, it can receive full tab URLs, including query strings, even for pages you never clip.
- **Images.** Enabling downloads asks for access to all HTTPS sites. Image hosts receive requests without cookies. Turning downloads off leaves the permission in place until you remove it in Chrome.

Use **Never clip these hosts** in Options to extend the built-in list of mail, banking and payment sites. The list is incomplete. A page on a listed host is neither uploaded nor queued, and adding a host deletes the jobs already queued for it. See [host rules and storage](https://github.com/syntopica/clipper/blob/main/docs/setup.md#host-rules) for what the checks cover.

## Where it fits in Syntopica

Clipper writes directly to GitHub. If you run [capture](https://github.com/syntopica/capture), the toolbar can also show which URLs you have already saved and offer **Capture again**. [Codeality](https://github.com/syntopica/codeality) supplies development checks and plays no part in saving a page.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Setup and troubleshooting](https://github.com/syntopica/clipper/blob/main/docs/setup.md) | App permissions, sign-in, storage, host rules, toolbar colors and failed clips |
| [Clip format](https://github.com/syntopica/clipper/blob/main/docs/clip-format.md) | Files, extraction, recovered links, images, size limits and retries |
| [Development](https://github.com/syntopica/clipper/blob/main/docs/setup.md#development) | Build output, extension IDs, checks and packaging |
| [Chrome Web Store listing](https://github.com/syntopica/clipper/blob/main/docs/chrome-web-store.md) | Permission requests and store disclosures |

## Contributing

Read the [contribution guide](https://github.com/syntopica/.github/blob/main/CONTRIBUTING.md). For a [bug report](https://github.com/syntopica/clipper/issues), include your Chrome version and a public page or a small example that reproduces the problem. Keep private clips and tokens out of issues.

Report security problems through the [private advisory form](https://github.com/syntopica/clipper/security/advisories/new).

## License

[MIT](https://github.com/syntopica/clipper/blob/main/LICENSE)
