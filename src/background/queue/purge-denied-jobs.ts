import { getUserDenylist } from '../../shared/get-user-denylist'
import { isDenylistedHostname } from '../../shared/is-denylisted-hostname'
import { deleteJob } from './delete-job'
import { listJobs } from './list-jobs'

// A host denied after its page was queued must not stay on disk, whatever
// state the job is in. A malformed stored list deletes nothing extra: losing a
// queued clip cannot be undone.
export async function purgeDeniedJobs(): Promise<void> {
  const userEntries = (await getUserDenylist()) ?? []
  for (const job of await listJobs()) {
    const hostname = new URL(job.payload.url).hostname
    if (isDenylistedHostname(hostname, userEntries)) await deleteJob(job.clipId)
  }
}
