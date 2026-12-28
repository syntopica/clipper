# Chrome Web Store listing

This draft is for the next submission. The listing settings are unlisted visibility, the Tools category and English. The [package script](../scripts/package-store.mjs) builds a fresh copy without the manifest key. The store signs its own package. Expect a different extension ID and set up the store installation separately.

From the project directory, with the dependencies and `zip` installed, run the following command. It replaces `dist/`, `store/` and `clipper-store.zip`. Only the archive and `dist/` remain after success.

```bash
pnpm store:zip
```

The build prints the two scripts it runs.

```text
$ pnpm build && node scripts/package-store.mjs
$ node build.mjs
```

[Privacy policy](https://github.com/syntopica/clipper/blob/main/PRIVACY.md)

## Summary (132 characters max)

Save web pages as clean Markdown in a private GitHub repository you own.

## Description

Use brain clipper to save an article from Chrome. Click the toolbar icon or press Cmd+Shift+S on macOS or Ctrl+Shift+S elsewhere.

- Defuddle extracts article text and handles sites such as X, Reddit, YouTube, GitHub, Hacker News, Substack and Wikipedia.
- Select text to clip only that selection, with the page's URL, title and other metadata.
- Each new clip saves the Markdown, metadata, state and any snapshot or images together in one commit. The metadata includes the URL, title, capture time, extractor and any available author and publication date.
- Images link to their original hosts by default. You can turn on downloads to keep local copies of supported images in the repository.
- Clipper queues clips locally and retries temporary upload failures. Open Options to retry or discard failed clips.
- Clipper writes directly to GitHub. You can also run your own capture service to see which pages you have saved. This sends eligible tab URLs to that service even when you do not clip them.

Create a private repository with an initial commit. Register a GitHub App with device flow enabled and Contents read and write access. Install it only on that repository. Save the repository details and the app's client ID in Options, then sign in.

[Install Clipper](https://github.com/syntopica/clipper#install) and [configure GitHub](https://github.com/syntopica/clipper/blob/main/docs/setup.md).

## Single purpose

Save a web page you choose as Markdown in a GitHub repository you own.

## Permission justifications

- `activeTab` gives temporary access to the page you choose. Clipper uses `scripting` to run the extractor in that tab.
- `tabs` lets Clipper read tab URLs to show saved status when a capture service is configured. Clipper opens the GitHub sign-in page in a new tab.
- `storage` holds settings, authorization data and a status cache. `alarms` schedules retries.
- `offscreen` provides a document to clean SVG images when downloads are on. The worker has no document of its own.
- Access to `api.github.com` lets Clipper display your login and commit clips. Before an upload it also asks whether the repository is private. Access to `github.com` supports device sign-in and token renewal.
- Optional `https://*/*` access lets Clipper request one origin when you save a capture service, or all HTTPS sites when you enable image downloads. The page determines which image hosts are needed. Image requests omit cookies and require standard HTTPS. Clipper blocks local hostnames and private address literals. It cannot check DNS resolution.
- Content scripts on x.com, twitter.com and mobile.twitter.com keep post data in the tab as the page loads. Clipper uses it to restore missing thread text when you clip.
- The package includes all extension code. Clipper loads no remote code.

## Data usage disclosures

GitHub receives the page content you clip, including any saved HTML and downloaded images. Clipper can request data such as captions during extraction. Image hosts receive requests when you download images. The optional capture service receives tab URLs and capture details. Clipper stores credentials locally and uses them to authenticate to the corresponding service. Chrome can sync settings and host lists.

The developer does not sell this data, use or transfer it for unrelated purposes, or use it for credit decisions or lending.
