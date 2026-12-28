import type { CapturedPagePayload } from '../background/captured-page-payload'
import { byteLength } from '../shared/byte-length'
import { LIMITS } from '../shared/limits'
import { appendDroppedLinks } from './append-dropped-links'
import { applyXPageMetadata } from './apply-x-page-metadata'
import { collectPageMetadata } from './collect-page-metadata'
import { droppedContentLinks } from './dropped-content-links'
import { extractContent } from './extract-content'
import { getSelectionHtml } from './get-selection-html'
import { imageUrlsInHtml } from './image-urls-in-html'
import { pinImageSources } from './pin-image-sources'
import { prepareXPage } from './prepare-x-page'
import { resolveUrls } from './resolve-urls'
import { sanitizeHtml } from './sanitize-html'
import { toMarkdown } from './to-markdown'

export async function buildCapturedPayload(
  doc: Document,
  win: Window,
  url: string,
): Promise<CapturedPagePayload> {
  // Read first: the repairs below rewrite text nodes, which collapses a
  // selection inside them and would turn a selection clip into a page clip.
  const selectionHtml = getSelectionHtml(win)

  // Before extraction: on X pages, restore full text and missing thread
  // tweets from the GraphQL stash the collector content script has been
  // filling since document_start.
  const focalTweet = prepareXPage(doc, url)

  const extracted = await extractContent(doc, selectionHtml)

  // Defuddle already absolutizes hrefs/srcs internally; every other
  // extraction branch reads innerHTML straight off the live DOM and keeps
  // relative urls as authored, so only those need resolving here.
  const resolvedHtml =
    extracted.extractor === 'defuddle'
      ? extracted.html
      : resolveUrls(extracted.html, doc.baseURI)
  const cleanExtracted = sanitizeHtml(pinImageSources(resolvedHtml, doc))

  // A selection is all the user chose to upload: no page snapshot and no
  // links recovered from the rest of the document.
  const isSelection = extracted.extractor === 'selection'
  const wholePage = isSelection
    ? null
    : sanitizeHtml(doc.documentElement.outerHTML)
  const snapshot =
    wholePage !== null && byteLength(wholePage) <= LIMITS.MAX_SOURCE_HTML_BYTES
      ? wholePage
      : null

  const recovered = isSelection
    ? []
    : droppedContentLinks(doc, cleanExtracted, doc.baseURI)

  return {
    type: 'clip-captured',
    url,
    markdown: appendDroppedLinks(toMarkdown(cleanExtracted), recovered),
    sourceHtml: snapshot ?? cleanExtracted,
    snapshotMode: snapshot === null ? 'extracted' : 'sanitized',
    extractor: extracted.extractor,
    siteExtractor: extracted.siteExtractor,
    page: applyXPageMetadata(collectPageMetadata(doc, url), focalTweet),
    imageUrls: imageUrlsInHtml(cleanExtracted),
  }
}
