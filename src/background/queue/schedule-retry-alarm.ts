import { listJobs } from './list-jobs'
import { RETRY_ALARM_NAME } from './retry-alarm-name'

// One alarm, set for the earliest job that needs waking - a retry that is due
// later, or a lease that will have lapsed if its worker dies - and cleared when
// there is none. A queued job cannot wait for "the next event": there may not
// be one for days.
export async function scheduleRetryAlarm(): Promise<void> {
  const waiting = (await listJobs())
    .filter((job) => job.state !== 'permanent-failure')
    .map((job) => job.leaseExpiresAt ?? job.nextAttemptAt)
    .filter((when) => when !== null)
  if (waiting.length === 0) {
    await chrome.alarms.clear(RETRY_ALARM_NAME)
    return
  }
  await chrome.alarms.create(RETRY_ALARM_NAME, { when: Math.min(...waiting) })
}
