import { ClipConflictError } from '../../src/background/clip-conflict-error'
import { commitClip } from '../../src/background/commit-clip'
import { NotFastForwardError } from '../../src/background/not-fast-forward-error'

const context = { token: 't', owner: 'o', repo: 'r' }

const clip = {
  dirPath: 'clips/pending/2026/07/x',
  metadata: { clip_id: 'ID1', content_sha256: 'a'.repeat(64), title: 'Title' },
  files: {
    'clips/pending/2026/07/x/index.md': '# a',
    'clips/pending/2026/07/x/source.html': '<p>a</p>',
    'clips/pending/2026/07/x/metadata.json': '{}',
    'clips/pending/2026/07/x/state.json': '{}',
  },
  assetFiles: {},
} as unknown as Parameters<typeof commitClip>[1]['clip']

type Call = {
  url: string
  body: unknown
}

function harness(options: {
  failFirstRefUpdate: boolean
  failEveryRefUpdate?: boolean
  existing?: unknown
}) {
  const calls: Call[] = []
  let refUpdates = 0
  let head = 'commitA'

  globalThis.fetch = vi.fn(
    async (url: string | URL | Request, init?: RequestInit) => {
      const href = String(url)
      const body = init?.body ? JSON.parse(String(init.body)) : undefined
      calls.push({ url: href, body })

      if (href.includes('/contents/')) {
        return options.existing === undefined
          ? new Response('{"message":"Not Found"}', { status: 404 })
          : new Response(JSON.stringify(options.existing), { status: 200 })
      }
      if (href.includes('/git/ref/heads/'))
        return new Response(JSON.stringify({ object: { sha: head } }), {
          status: 200,
        })
      if (href.includes('/git/commits/'))
        return new Response(
          JSON.stringify({ sha: head, tree: { sha: `tree-${head}` } }),
          { status: 200 },
        )
      if (href.endsWith('/git/blobs'))
        return new Response(JSON.stringify({ sha: `blob-${calls.length}` }), {
          status: 200,
        })
      if (href.endsWith('/git/trees'))
        return new Response(JSON.stringify({ sha: `tree-new-${head}` }), {
          status: 200,
        })
      if (href.endsWith('/git/commits'))
        return new Response(JSON.stringify({ sha: `commit-new-${head}` }), {
          status: 200,
        })
      if (href.includes('/git/refs/heads/')) {
        refUpdates += 1
        if (options.failEveryRefUpdate) {
          head = `commit-${refUpdates}`
          return new Response('{"message":"Update is not a fast forward"}', {
            status: 422,
          })
        }
        if (options.failFirstRefUpdate && refUpdates === 1) {
          head = 'commitB'
          return new Response('{"message":"Update is not a fast forward"}', {
            status: 422,
          })
        }
        return new Response('{}', { status: 200 })
      }
      throw new Error(`unexpected ${href}`)
    },
  )

  return { calls, refUpdateCount: () => refUpdates }
}

test('creates four blobs and one commit on the happy path', async () => {
  const h = harness({ failFirstRefUpdate: false })
  const result = await commitClip(context, { branch: 'main', clip })

  expect(result.alreadyPresent).toBe(false)
  expect(
    h.calls.filter((call) => call.url.endsWith('/git/blobs')),
  ).toHaveLength(4)
  expect(
    h.calls.filter((call) => call.url.endsWith('/git/commits')),
  ).toHaveLength(1)
  expect(h.refUpdateCount()).toBe(1)
})

test('an image goes up as a base64 blob and lands in the tree under assets/', async () => {
  const h = harness({ failFirstRefUpdate: false })
  const assetPath = 'clips/pending/2026/07/x/assets/01-abcdef12.webp'
  const withImage = {
    ...clip,
    assetFiles: { [assetPath]: new Uint8Array([0, 255, 128]).buffer },
  }
  await commitClip(context, { branch: 'main', clip: withImage })

  const blobBodies = h.calls
    .filter((call) => call.url.endsWith('/git/blobs'))
    .map((call) => call.body)
  expect(blobBodies).toHaveLength(5)
  expect(blobBodies[4]).toEqual({ content: 'AP+A', encoding: 'base64' })
  const tree = h.calls.find((call) => call.url.endsWith('/git/trees'))
    ?.body as { tree: Array<{ path: string }> }
  expect(tree.tree.map((entry) => entry.path)).toContain(assetPath)
})

test('rebuilds tree and commit against the new head after a non-fast-forward', async () => {
  const h = harness({ failFirstRefUpdate: true })
  await commitClip(context, { branch: 'main', clip })

  const commitBodies = h.calls.filter(
    (call) => call.url.endsWith('/git/commits') && call.body,
  )
  expect(commitBodies).toHaveLength(2)
  expect((commitBodies[0]!.body as { parents: string[] }).parents).toEqual([
    'commitA',
  ])
  expect((commitBodies[1]!.body as { parents: string[] }).parents).toEqual([
    'commitB',
  ])

  const treeBodies = h.calls.filter((call) => call.url.endsWith('/git/trees'))
  expect((treeBodies[1]!.body as { base_tree: string }).base_tree).toBe(
    'tree-commitB',
  )
})

test('does not re-upload blobs on retry', async () => {
  const h = harness({ failFirstRefUpdate: true })
  await commitClip(context, { branch: 'main', clip })
  expect(
    h.calls.filter((call) => call.url.endsWith('/git/blobs')),
  ).toHaveLength(4)
})

test('an identical existing clip is a no-op', async () => {
  const h = harness({
    failFirstRefUpdate: false,
    existing: { clip_id: 'ID1', content_sha256: 'a'.repeat(64) },
  })
  const result = await commitClip(context, { branch: 'main', clip })

  expect(result.alreadyPresent).toBe(true)
  expect(
    h.calls.filter((call) => call.url.endsWith('/git/blobs')),
  ).toHaveLength(0)
})

test('a different clip at the same path is a hard failure', async () => {
  const h = harness({
    failFirstRefUpdate: false,
    existing: { clip_id: 'OTHER', content_sha256: 'b'.repeat(64) },
  })
  await expect(
    commitClip(context, { branch: 'main', clip }),
  ).rejects.toBeInstanceOf(ClipConflictError)
  expect(
    h.calls.filter((call) => call.url.endsWith('/git/blobs')),
  ).toHaveLength(0)
})

test('gives up after three conflicting attempts', async () => {
  const h = harness({ failFirstRefUpdate: false, failEveryRefUpdate: true })
  await expect(
    commitClip(context, { branch: 'main', clip }),
  ).rejects.toBeInstanceOf(NotFastForwardError)
  expect(h.refUpdateCount()).toBe(3)
})

test('a non-conflict failure propagates on the first attempt', async () => {
  let refUpdates = 0
  globalThis.fetch = vi.fn(async (url: string | URL | Request) => {
    const href = String(url)
    if (href.includes('/contents/'))
      return new Response('{"message":"Not Found"}', { status: 404 })
    if (href.includes('/git/ref/heads/'))
      return new Response('{"object":{"sha":"c1"}}', { status: 200 })
    if (href.includes('/git/commits/'))
      return new Response('{"sha":"c1","tree":{"sha":"t1"}}', { status: 200 })
    if (href.endsWith('/git/blobs'))
      return new Response('{"sha":"b1"}', { status: 200 })
    if (href.endsWith('/git/trees'))
      return new Response('{"sha":"t2"}', { status: 200 })
    if (href.endsWith('/git/commits'))
      return new Response('{"sha":"c2"}', { status: 200 })
    if (href.includes('/git/refs/heads/')) {
      refUpdates += 1
      return new Response('{"message":"Bad credentials"}', { status: 401 })
    }
    throw new Error(`unexpected ${href}`)
  })

  await expect(commitClip(context, { branch: 'main', clip })).rejects.toThrow(
    /401/,
  )
  expect(refUpdates).toBe(1)
})
