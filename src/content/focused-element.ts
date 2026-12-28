// The element that holds the focus, looking inside open shadow roots, where
// the document only names the host.
export function focusedElement(doc: Document): Element | null {
  let element = doc.activeElement
  while (element?.shadowRoot?.activeElement)
    element = element.shadowRoot.activeElement
  return element
}
