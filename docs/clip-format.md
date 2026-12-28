# What a clip contains

Open `index.md` to read a clip. The other files let you inspect the source, compare saves or process the clip with a separate tool. Clipper writes one directory per new clip under `clips/pending/YYYY/MM/`.

```text
YYYY-MM-DD-<site>-<title>-<last-eight-id-characters>/
  index.md
  metadata.json
  state.json
  source.html
  assets/
```

The date uses UTC. Clipper turns the site and title into short, filename-safe text, limits the site to 32 characters and fits the directory name into 96 characters. An empty title slug drops out of the name. The suffix uses the last eight characters of the lowercase clip ID, the random end of the ULID. Clips saved by version 1.0.1 and earlier use the first eight and keep those paths. The [snapshot](#html-snapshot) and [images](#images) are optional.

## Markdown and metadata

`index.md` starts with the contents of `metadata.json` in YAML, followed by the Markdown body. The [metadata schema](../src/shared/clip-metadata-schema.ts) defines the fields.

| Fields | Meaning |
| --- | --- |
| `schema_version`, `clip_id`, `clipped_at`, `clipped_from`, `extension_version` | Format version, full ULID, time, machine label and Clipper version |
| `title`, `site`, `author`, `published`, `language` | Page details. Some sites provide only a title and hostname. |
| `url`, `normalized_url`, `canonical_url` | Original URL, a copy without the fragment, credentials and common tracking parameters, and the page's canonical URL if available |
| `extractor`, `extractor_version`, `site_extractor` | How Clipper found the text, the Defuddle version if used, and whether a site-specific extractor ran |
| `snapshot_mode`, `content_sha256`, `source_html_sha256` | Snapshot choice and hashes of the normalized body and candidate HTML |
| `word_count`, `asset_count`, `asset_failures` | Whitespace-separated word count, saved image count and image errors |
| `sensitivity`, `note`, `tags` | A [host label](setup.md#host-rules), an empty string and an empty list. There is no note or tag editor. |

The full original URL remains in both files. Avoid clipping URLs that contain secrets. HTML cleanup does not remove sensitive text.

`state.json` starts with `status` set to `pending`, `updatedAt` set to the capture time, and `failure` and `brainCommit` set to `null`. A separate importer can set `processed` or `needs-claude` and record a commit. Clipper never performs that step. This repository includes no desktop import CLI, processing ledger or domain adapter framework.

## Extraction

1. On X, Clipper first expands links in the live page. Scripts on X and Twitter observe GraphQL responses the page loads and keep the longest available text per post in the tab. When you clip, Clipper can restore truncated text and missing posts in a thread. This changes the visible page. If the scripts missed a post, the clip can be incomplete.
2. A nonempty selection supplies the main text (`selection`), and then nothing else from the page body goes into the clip. It can be inside a form field or a frame of the same origin. A selection in a password field or in a frame of another origin is not read, so the whole page is clipped. Otherwise [Defuddle](https://github.com/kepano/defuddle) runs on the live page. It needs markers such as `data-testid` on X and the `octolytics-url` meta tag on GitHub that sanitizing would remove.
3. If Defuddle returns fewer than 100 characters of trimmed text or fails, Clipper tries `article`, `main` (including `role="main"`), `body`, then plain text (`innertext`).
4. Clipper resolves relative links, chooses image sources and sanitizes the extracted HTML with DOMPurify. It removes scripts, styles, embedded frames and form controls. Turndown converts the result to GitHub Flavored Markdown. Clipper then checks for missing links.

Clipper switched from Mozilla Readability to Defuddle for its site-specific extraction. The bundled version includes handlers for X, Reddit, YouTube, GitHub, Hacker News, Substack, Wikipedia, LinkedIn, Mastodon, Bluesky, Medium, Discourse and shared ChatGPT, Claude, Gemini and Grok pages. Other pages can use generic extraction. The schema accepts `readability` for older clips. The `site_extractor` flag is a boolean because minification can shorten extractor class names to a single letter.

### Network requests during extraction

The [fetch wrapper](../src/content/same-origin-fetch.ts) compares the initial request hostname with the hostname of the document's base URL. It does not check the scheme or port. It follows no redirect. This is separate from the stricter image download policy.

On a typical YouTube watch page, Defuddle can request player data, chapters and caption XML from the same host. It may open the transcript panel and wait for text. A transcript can include a `## Transcript` heading, `###` chapter headings and timestamped paragraphs. If the asynchronous parser fails or takes over 15 seconds, Clipper tries the synchronous parser. A clip can arrive without a transcript.

On X, the hostname check normally blocks requests to `publish.twitter.com` and `api.fxtwitter.com`, which would disclose the post to other hosts. On Reddit in the browser, the extractor can read the comment tree already on the page.

### Recovered links

Extractors sometimes drop real links along with navigation. Readability once dropped a list of URL-labeled links from an X post, leaving the description without its destinations. Defuddle kept those links. Other pages can lose a related-links section such as "See also".

Unless you selected text, Clipper scans the whole document for links with URL-like labels. It appends up to 100 missing HTTP or HTTPS destinations under `## Links removed by the extractor`. It skips duplicates and links it can find in the extracted HTML. A label like "Read more" does not qualify.

For YouTube description links, Clipper checks the `q` parameter of `/redirect` on `www.youtube.com` and `m.youtube.com`. This recovers the destination even when the visible label is short, avoids saving an expiring redirect token and helps identify duplicates.

## HTML snapshot

Check `snapshot_mode` to see what `source.html` holds.

| Value | Result |
| --- | --- |
| `sanitized` | The cleaned page body. A selection never produces this mode. DOMPurify drops the outer HTML element, head, title and document language attribute. |
| `extracted` | The cleaned fragment used to make the Markdown: the selection, or the extracted text when the cleaned page exceeds 950,000 bytes. |
| `omitted` | The fragment also exceeded 950,000 bytes. Clipper leaves out `source.html` and can still save the other files. |

The [size limits](../src/shared/limits.ts) also cap the normalized Markdown body at 950,000 bytes and all clip files together at 15,000,000 bytes. Exceeding either limit fails the clip.

## Images

With downloads off, Markdown keeps remote image URLs and `asset_count` is zero. Viewing a clip with remote images can cause new requests to their hosts.

**Download images into the clip** in Options takes effect immediately on this device. Chrome asks for all HTTPS sites because the extension cannot know the image hosts until extraction. Downloads require both this switch and the Chrome permission. To withdraw access, turn the switch off and change site access under `chrome://extensions`.

For each extracted image, Clipper looks for the displayed source (`currentSrc`), then a usable `src`, lazy-loading attributes like `data-src`, or the largest candidate in a source set on the image or its `picture` element. It attempts the first 30 distinct URLs, four at a time.

1. The worker checks permission for the original origin. The [URL policy](../src/background/assets/vet-asset-url.ts) requires HTTPS on port 443, rejects embedded credentials and blocks [local names and private address literals](setup.md#host-rules). It cannot check where a public DNS name resolves.
2. The worker omits cookies, rechecks each visible redirect target and stops after three redirects. If Chrome hides the target, Clipper refuses the redirect. Each fetch has a 20-second deadline and a streaming limit of 20,000,000 bytes.
3. Clipper inspects the file format and applies the checks below. Each stored image must fit in 950,000 bytes.
4. Clipper combines identical files by SHA-256 hash and fits them into a 12,000,000-byte budget. It numbers the files in page order, for example `assets/01-<hash8>.webp`, and replaces matching Markdown image URLs with relative paths.

An individual failure leaves the remote URL in place. The clip can still succeed. Check `asset_failures` for entries in the form `<url>: <reason>`.

### Image formats

- **SVG** uses DOMPurify's SVG profile in an offscreen document. Clipper rejects internal DTD subsets and filters out style elements, `foreignObject`, external references and CSS escapes.
- **PNG, JPEG, GIF and still WebP** need readable dimensions before decoding. Clipper limits the canvas to 24 million pixels and checks the decoded bitmap again before drawing.
- **GIF** keeps its original bytes and animation after a decode check. Dimensions include the largest extent of any frame. The sum of frame areas cannot exceed 200 million pixels.
- **PNG, JPEG and still WebP** go through WebP encoding at quality 0.82 with the long edge capped at 1,600 pixels. If no resize was necessary and encoding saved no space, Clipper keeps the original bytes. WebP must contain a single VP8 or VP8L image. An extended WebP must have a matching canvas and no animation.
- **AVIF, animated WebP, BMP, ICO and unknown formats** stay remote. Clipper lacks a size check for them. For example, AVIF can combine grids, overlays, auxiliary images and transforms that a simple header check cannot bound before decoding.

## Retries

The worker ignores a second invocation in the same tab during script injection and for five seconds afterward. Each accepted capture gets a fresh ULID and UTC timestamp. The queue does not merge separate captures.

After extraction and before downloading images or uploading files, Clipper saves the payload as `captured` in the local `clip-queue` IndexedDB database. Each attempt leases the job for five minutes and tries to keep the worker alive. Clipper stores prepared images with the job as it moves from `fetching-assets` to `ready` to `uploading`. Retrying with the same images keeps the Markdown paths and hash stable. An attempt writes its progress back only while the job still exists and is leased to it, so a job deleted meanwhile stays deleted.

- A successful commit removes the job.
- A network failure, HTTP 429, rate-limited 403, server error or repeated branch conflict can leave a `transient-failure`. Clipper schedules a Chrome alarm using GitHub's `Retry-After` with a 30-second minimum. Otherwise it starts at 30 seconds and doubles the delay up to one hour.
- After 30 unsuccessful attempts, or for problems such as missing settings, revoked access, a blocked host or a conflicting clip, the job waits in `permanent-failure`. See [Failed clips](setup.md#failed-clips) to retry or discard it.
- Startup, installation, updates and retry alarms resume due jobs. An interrupted upload becomes eligible when the lease expires. An alarm set for that moment wakes the worker.

### GitHub writes and duplicate clips

The worker checks for `metadata.json` at the target path before sending any files. Matching `clip_id` and `content_sha256` mean the job already landed. The retry finishes without another commit. A mismatch raises `ClipConflictError`.

The hash covers the normalized Markdown body after image links change, excluding the YAML header. Identical bodies have the same hash across captures, so another tool can find duplicates later. Clipper does not search other folders for that hash.

Clipper sends blobs one at a time through the GitHub Git Data API to reduce bursts. Each blob can take up to four attempts with delays for temporary errors. Clipper builds a tree on the latest branch head, creates a commit and updates the branch without forcing it. If the branch moves, it rebuilds against the new head, up to three attempts. Only the branch update makes the files visible together on that branch. The initial metadata check does not repeat during these rebuilds. Avoid saving the same page from two devices at once.
