import { readFileSync } from 'node:fs'
import { buildCapturedPayload } from '../../src/content/build-captured-payload'

function docFrom(fixture: string, url: string): Document {
  const html = readFileSync(`tests/fixtures/${fixture}`, 'utf8')
  const doc = new DOMParser().parseFromString(html, 'text/html')
  Object.defineProperty(doc, 'baseURI', { value: url, configurable: true })
  return doc
}

test('captures a normal article through Defuddle', async () => {
  const doc = docFrom('blog.html', 'https://example.com/agents')
  const payload = await buildCapturedPayload(
    doc,
    window,
    'https://example.com/agents',
  )

  expect(payload.type).toBe('clip-captured')
  expect(payload.extractor).toBe('defuddle')
  expect(payload.markdown).toContain('First paragraph')
  expect(payload.page.title).toBe('Agents are just tools')
})

test('absolutizes a relative link on a non-Defuddle branch', async () => {
  const doc = new DOMParser().parseFromString(
    '<html lang="en"><body><article><p>short <a href="/x">link</a></p></article></body></html>',
    'text/html',
  )
  Object.defineProperty(doc, 'baseURI', {
    value: 'https://example.com/blog/post',
    configurable: true,
  })

  const payload = await buildCapturedPayload(
    doc,
    window,
    'https://example.com/blog/post',
  )

  expect(payload.extractor).toBe('article')
  expect(payload.markdown).toContain('https://example.com/x')
})

function selectPicked(): void {
  const range = document.createRange()
  range.selectNodeContents(document.querySelector('#picked') ?? document.body)
  window.getSelection()?.removeAllRanges()
  window.getSelection()?.addRange(range)
}

test('a selection clip carries nothing from outside the selection', async () => {
  document.body.innerHTML =
    '<article><p id="picked">chosen words</p><p>unpicked paragraph <a href="https://other.example/x">https://other.example/x</a></p></article>'
  selectPicked()

  const payload = await buildCapturedPayload(
    document,
    window,
    'https://example.com/a',
  )

  expect(payload.extractor).toBe('selection')
  expect(payload.sourceHtml).toBe('chosen words')
  expect(payload.snapshotMode).toBe('extracted')
  expect(payload.markdown).toBe('chosen words')
})

test('selecting a link on X survives the link rewrite, not falling back to the page', async () => {
  document.body.innerHTML =
    '<div data-testid="tweetText"><a id="picked" href="https://t.co/abc">https://example.org/long…</a></div><p>unpicked</p>'
  selectPicked()

  const payload = await buildCapturedPayload(
    document,
    window,
    'https://x.com/someone',
  )

  expect(payload.extractor).toBe('selection')
  expect(payload.sourceHtml).not.toContain('unpicked')
})
