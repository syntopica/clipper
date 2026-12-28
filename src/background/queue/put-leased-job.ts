import { JOBS_STORE_NAME } from './jobs-store-name'
import { openQueueDatabase } from './open-queue-database'
import type { QueuedClipJob } from './queued-clip-job'
import { requestResult } from './request-result'
import { transactionDone } from './transaction-done'

// Persist an attempt's progress only while its job is still there and still
// leased to it, in one readwrite transaction: a job purged or discarded
// meanwhile stays gone, and one taken over keeps the new holder's state.
export async function putLeasedJob(
  owner: string | null,
  job: QueuedClipJob,
): Promise<void> {
  const database = await openQueueDatabase()
  try {
    const transaction = database.transaction(JOBS_STORE_NAME, 'readwrite')
    const store = transaction.objectStore(JOBS_STORE_NAME)
    const stored = (await requestResult(store.get(job.clipId))) as
      QueuedClipJob | undefined
    if (stored !== undefined && stored.leaseOwner === owner) store.put(job)
    await transactionDone(transaction)
  } finally {
    database.close()
  }
}
