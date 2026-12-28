import { clipDirName } from '../../src/shared/clip-dir-name'
import { LIMITS } from '../../src/shared/limits'

const base = {
  clippedAt: '2026-07-26T14:03:11Z',
  site: 'simonwillison.net',
  title: 'Agents are just tools',
  clipId: '01J3ABCDEF123456789ABCDEFG',
}

test('builds date, site, title and id suffix', () => {
  expect(clipDirName(base)).toBe(
    '2026-07-26-simonwillison-net-agents-are-just-tools-9abcdefg',
  )
})

test('truncates the title so the leaf fits the cap, keeping the id suffix', () => {
  const name = clipDirName({ ...base, title: 'x'.repeat(400) })
  expect(name.length).toBeLessThanOrEqual(LIMITS.MAX_DIR_NAME_CHARS)
  expect(name.endsWith('-9abcdefg')).toBe(true)
})

test('bounds a pathological hostname too, not just the title', () => {
  const name = clipDirName({ ...base, site: `${'a'.repeat(200)}.example.com` })
  expect(name.length).toBeLessThanOrEqual(LIMITS.MAX_DIR_NAME_CHARS)
  expect(name.endsWith('-9abcdefg')).toBe(true)
})

test('a title that slugifies to nothing leaves no double separator', () => {
  expect(clipDirName({ ...base, title: '***' })).toBe(
    '2026-07-26-simonwillison-net-9abcdefg',
  )
})

// A ULID starts with its timestamp: the first 8 characters repeat for about a
// second, the last 8 are random.
test('two clips of one page in the same second get different names', () => {
  expect(
    clipDirName({ ...base, clipId: '01J3ABCDEF0000000000000001' }),
  ).not.toBe(clipDirName({ ...base, clipId: '01J3ABCDEF0000000000000002' }))
})
