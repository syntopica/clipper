// Text selected inside an input or textarea belongs to the field, not to the
// document's own selection. A password is never clipped.
export function selectedFieldHtml(element: Element): string | null {
  if (!element.matches('input:not([type="password" i]), textarea')) return null
  const { selectionStart, selectionEnd, value } = element as
    HTMLInputElement | HTMLTextAreaElement
  if (selectionStart === null || selectionEnd === null) return null
  const text = value.slice(selectionStart, selectionEnd).trim()
  if (!text) return null

  const container = element.ownerDocument.createElement('div')
  for (const line of text.split('\n')) {
    if (container.hasChildNodes())
      container.append(element.ownerDocument.createElement('br'))
    container.append(line)
  }
  return container.innerHTML
}
