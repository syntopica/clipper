import { focusedElement } from './focused-element'
import { focusedWindows } from './focused-windows'
import { resolveUrls } from './resolve-urls'
import { selectedFieldHtml } from './selected-field-html'
import { selectedRangeHtml } from './selected-range-html'

// The page's own selection does not include what is selected in a frame or a
// form field, so the focused ones are read first.
export function getSelectionHtml(win: Window): string | null {
  for (const candidate of focusedWindows(win)) {
    const focused = focusedElement(candidate.document)
    const html =
      (focused && selectedFieldHtml(focused)) ?? selectedRangeHtml(candidate)
    if (html) return resolveUrls(html, candidate.document.baseURI)
  }
  return null
}
