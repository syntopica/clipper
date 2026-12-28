import { handleCapturedPage } from '../../src/background/handle-captured-page'
import { newClipJob } from '../../src/background/new-clip-job'
import { installChromeMock } from '../chrome-mock'

const job = newClipJob({
  type: 'clip-captured',
  url: 'https://example.com/a',
  markdown: 'Body',
  sourceHtml: '<p>Body</p>',
  snapshotMode: 'sanitized',
  extractor: 'defuddle',
  siteExtractor: false,
  imageUrls: [],
  page: {
    title: 'Title',
    author: null,
    published: null,
    canonicalUrl: null,
    language: 'en',
    site: 'example.com',
  },
})

function configured(consent?: string) {
  const stores = installChromeMock()
  Object.assign(stores.sync.data, { owner: 'O', repo: 'r', branch: 'main' })
  stores.local.data['machineName'] = 'm'
  stores.local.data['githubCredential'] = {
    accessToken: 'tok',
    refreshToken: null,
    expiresAt: null,
    login: 'x',
  }
  if (consent !== undefined) stores.local.data['publicRepoConsent'] = consent
}

// Answers the repository lookup with `repository`; every other call is recorded.
function mockGithub(repository: Response): string[] {
  const calls: string[] = []
  globalThis.fetch = vi.fn(async (input: string | URL | Request) => {
    const { url } = new Request(input)
    if (url === 'https://api.github.com/repos/O/r')
      return Promise.resolve(repository)
    calls.push(url)
    return Promise.resolve(new Response('{}', { status: 599 }))
  })
  return calls
}

test.each([
  ['public', new Response('{"private":false,"visibility":"public"}')],
  ['internal', new Response('{"private":true,"visibility":"internal"}')],
  ['silent about it', new Response('{}')],
])('nothing is uploaded to a repository that is %s', async (_, repository) => {
  configured()
  const calls = mockGithub(repository)

  await expect(handleCapturedPage(job)).rejects.toThrow(
    /O\/r is not private - open the options page/,
  )
  expect(calls).toEqual([])
})

test('a failed lookup uploads nothing and keeps its status for the retry rule', async () => {
  configured()
  const calls = mockGithub(new Response('{}', { status: 503 }))

  await expect(handleCapturedPage(job)).rejects.toMatchObject({ status: 503 })
  expect(calls).toEqual([])
})

test.each([
  ['a private repository', undefined, '{"private":true}'],
  ['a public one the user allowed', 'o/r', '{"private":false}'],
])('the upload goes ahead to %s', async (_, consent, repository) => {
  configured(consent)
  const calls = mockGithub(new Response(repository))

  await expect(handleCapturedPage(job)).rejects.toThrow('existing clip lookup')
  expect(calls).toHaveLength(1)
})

test('consent for another repository does not carry over', async () => {
  configured('o/other')
  mockGithub(new Response('{"private":false}'))

  await expect(handleCapturedPage(job)).rejects.toThrow(/is not private/)
})
