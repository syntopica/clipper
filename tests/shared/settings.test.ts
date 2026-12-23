import { getSettings } from '../../src/shared/get-settings'
import { setSettings } from '../../src/shared/set-settings'
import { installChromeMock } from '../chrome-mock'

const settings = {
  owner: 'an-owner',
  repo: 'clips',
  branch: 'main',
  machineName: 'mac-arm64-a3f2',
  githubAppClientId: 'Iv1example',
  captureServiceOrigin: 'https://capture.example.test',
  denylistedHostnames: ['bank.example'],
  privateHostnames: ['intranet.example'],
}

test('round-trips settings, keeping the machine name out of sync storage', async () => {
  const stores = installChromeMock()
  await setSettings(settings)

  expect(await getSettings()).toEqual(settings)
  expect(stores.sync.data).toEqual({
    owner: 'an-owner',
    repo: 'clips',
    branch: 'main',
    githubAppClientId: 'Iv1example',
    captureServiceOrigin: 'https://capture.example.test',
    denylistedHostnames: ['bank.example'],
    privateHostnames: ['intranet.example'],
  })
  expect(stores.local.data).toEqual({ machineName: 'mac-arm64-a3f2' })
})

test('drops a machine name left in sync storage by an earlier build', async () => {
  const stores = installChromeMock()
  stores.sync.data['machineName'] = 'stale'
  await setSettings(settings)

  expect(stores.sync.data['machineName']).toBeUndefined()
})

test('returns null when settings are incomplete', async () => {
  installChromeMock()
  expect(await getSettings()).toBeNull()
})

test('returns null when only the machine name is missing', async () => {
  const stores = installChromeMock()
  Object.assign(stores.sync.data, { owner: 'o', repo: 'r', branch: 'main' })
  expect(await getSettings()).toBeNull()
})

test('an install that configured neither the app nor the capture service is still valid', async () => {
  const stores = installChromeMock()
  Object.assign(stores.sync.data, { owner: 'o', repo: 'r', branch: 'main' })
  stores.local.data['machineName'] = 'm'

  expect(await getSettings()).toMatchObject({
    githubAppClientId: null,
    captureServiceOrigin: null,
  })
})

test('a configuration saved before the hostname lists existed still loads, with both lists empty', async () => {
  const stores = installChromeMock()
  Object.assign(stores.sync.data, {
    owner: 'o',
    repo: 'r',
    branch: 'main',
    githubAppClientId: 'Iv1',
    captureServiceOrigin: null,
  })
  stores.local.data['machineName'] = 'm'
  expect(await getSettings()).toMatchObject({
    owner: 'o',
    denylistedHostnames: [],
    privateHostnames: [],
  })
})

test('a malformed stored hostname list makes the settings unreadable rather than silently empty', async () => {
  const stores = installChromeMock()
  Object.assign(stores.sync.data, {
    owner: 'o',
    repo: 'r',
    branch: 'main',
    denylistedHostnames: ['https://x.example/'],
  })
  stores.local.data['machineName'] = 'm'
  expect(await getSettings()).toBeNull()
})
