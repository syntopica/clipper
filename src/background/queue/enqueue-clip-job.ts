import { getUserDenylist } from '../../shared/get-user-denylist'
import { isDenylistedHostname } from '../../shared/is-denylisted-hostname'
import type { ClipJob } from '../clip-job'
import { putJob } from './put-job'

// Persist a capture before any network call, so a worker terminated at any
// point after this leaves a job behind rather than a lost clip.
export async function enqueueClipJob(
  job: ClipJob,
  tabId: number | null,
): Promise<void> {
  const hostname = new URL(job.payload.url).hostname
  if (isDenylistedHostname(hostname, (await getUserDenylist()) ?? [])) {
    throw new Error(`refusing to clip a denylisted host: ${hostname}`)
  }
  await putJob({
    ...job,
    tabId,
    state: 'captured',
    nextAttemptAt: null,
    leaseOwner: null,
    leaseExpiresAt: null,
    attemptCount: 0,
    lastError: null,
    assets: null,
  })
}
