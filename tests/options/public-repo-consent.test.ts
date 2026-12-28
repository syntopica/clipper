import { readFileSync } from 'node:fs'
import { saveSettings } from '../../src/options/save-settings'
import { togglePublicRepo } from '../../src/options/toggle-public-repo'
import { installChromeMock } from '../chrome-mock'

function renderOptionsPage(): HTMLInputElement {
  const html = readFileSync('src/options/options.html', 'utf8')
  document.body.innerHTML = html.replace(/<script[\s\S]*?<\/script>/g, '')
  return document.getElementById('allowPublicRepo') as HTMLInputElement
}

test('the consent is stored for the saved destination, and unticks when it changes', async () => {
  const stores = installChromeMock()
  Object.assign(stores.sync.data, { owner: 'O', repo: 'r', branch: 'main' })
  stores.local.data['machineName'] = 'm'
  const checkbox = renderOptionsPage()

  checkbox.checked = true
  await togglePublicRepo()
  expect(stores.local.data['publicRepoConsent']).toBe('o/r')

  for (const [id, value] of Object.entries({
    owner: 'O',
    repo: 'other',
    branch: 'main',
    machineName: 'm',
  }))
    (document.getElementById(id) as HTMLInputElement).value = value
  await saveSettings()
  expect(checkbox.checked).toBe(false)
})

test('with no saved destination there is nothing to consent to', async () => {
  const stores = installChromeMock()
  const checkbox = renderOptionsPage()

  checkbox.checked = true
  await togglePublicRepo()

  expect(checkbox.checked).toBe(false)
  expect(stores.local.data['publicRepoConsent']).toBeUndefined()
})
