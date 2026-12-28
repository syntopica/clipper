import { processJob } from './process-job'
import { isJobDue } from './queue/is-job-due'
import { listJobs } from './queue/list-jobs'
import { purgeDeniedJobs } from './queue/purge-denied-jobs'
import { scheduleRetryAlarm } from './queue/schedule-retry-alarm'

// Pick up every job that is due - fresh, waiting out a retry whose time has
// come, or left `uploading` by a worker whose lease has lapsed - one at a
// time, then re-arm the alarm for whatever is still waiting. Runs on browser
// start, on install or update, when the retry alarm fires and when the
// denylist changes. Jobs for denied hosts are deleted first.
export async function resumeQueue(): Promise<void> {
  await purgeDeniedJobs()
  const now = Date.now()
  const due = (await listJobs()).filter((job) => isJobDue(job, now))
  for (const job of due) await processJob(job.clipId)
  await scheduleRetryAlarm()
}
