import { focusedElement } from './focused-element'

// The window and the chain of focused frames inside it, innermost first. A
// frame of another origin has no readable document and ends the chain.
export function focusedWindows(win: Window): Window[] {
  const focused = focusedElement(win.document)
  if (!focused?.matches('iframe, frame')) return [win]
  const inner = (focused as HTMLIFrameElement).contentDocument?.defaultView
  return inner ? [...focusedWindows(inner), win] : [win]
}
