import { getSelectionHtml } from '../../src/content/get-selection-html'

function found<T>(value: T | null): T {
  if (value === null) throw new Error('missing in the test page')
  return value
}

test('returns null when nothing is selected', () => {
  document.body.innerHTML = '<p id="a">hello <b>world</b></p>'
  window.getSelection()?.removeAllRanges()
  expect(getSelectionHtml(window)).toBeNull()
})

test('returns the selected range as html', () => {
  document.body.innerHTML = '<p id="a">hello <b>world</b></p>'
  const range = document.createRange()
  range.selectNodeContents(document.getElementById('a')!)
  const selection = window.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)

  expect(getSelectionHtml(window)).toBe('hello <b>world</b>')
})

test('returns only the text selected in a field, line by line and escaped', () => {
  document.body.innerHTML = '<p>unpicked</p><textarea></textarea>'
  const field = found(document.querySelector('textarea'))
  field.value = 'before one <b>\ntwo after'
  field.focus()
  field.setSelectionRange(7, 18)

  expect(getSelectionHtml(window)).toBe('one &lt;b&gt;<br>two')
})

test('finds a field inside an open shadow root', () => {
  document.body.innerHTML = '<div id="host"></div>'
  const root = found(document.querySelector('#host')).attachShadow({
    mode: 'open',
  })
  root.innerHTML = '<input value="chosen words">'
  const field = found(root.querySelector('input'))
  field.focus()
  field.setSelectionRange(0, 6)

  expect(getSelectionHtml(window)).toBe('chosen')
})

test('never returns a selected password or a field without a selection', () => {
  document.body.innerHTML =
    '<input type="password" value="secret"><input type="email" value="a@b.example"><input id="text" value="typed">'
  const [password, email, text] = [...document.querySelectorAll('input')] as [
    HTMLInputElement,
    HTMLInputElement,
    HTMLInputElement,
  ]
  password.focus()
  password.select()
  expect(getSelectionHtml(window)).toBeNull()
  email.focus()
  expect(getSelectionHtml(window)).toBeNull()
  text.focus()
  text.setSelectionRange(2, 2)
  expect(getSelectionHtml(window)).toBeNull()
})

test('returns the selection of the focused frame, with links of that frame', () => {
  document.body.innerHTML = '<p>unpicked</p><iframe></iframe>'
  const iframe = found(document.querySelector('iframe'))
  const frame = found(iframe.contentDocument)
  frame.head.innerHTML = '<base href="https://frame.example/docs/">'
  frame.body.innerHTML =
    '<p id="picked">see <a href="page">this</a></p><p>no</p>'
  iframe.focus()
  expect(getSelectionHtml(window)).toBeNull()
  found(frame.getSelection()).selectAllChildren(
    found(frame.querySelector('#picked')),
  )

  expect(getSelectionHtml(window)).toBe(
    'see <a href="https://frame.example/docs/page">this</a>',
  )
})

test('parses the html of a frame without loading or running it', () => {
  document.body.innerHTML = '<iframe></iframe>'
  const iframe = found(document.querySelector('iframe'))
  const frame = found(iframe.contentDocument)
  frame.body.innerHTML = '<p>see <img src="x" onerror="alert(1)"></p>'
  iframe.focus()
  found(frame.getSelection()).selectAllChildren(frame.body)
  const parents = vi.spyOn(document, 'createElement')

  expect(getSelectionHtml(window)).toContain('<img')
  expect(parents.mock.calls).toEqual([['template']])
  parents.mockRestore()
})
