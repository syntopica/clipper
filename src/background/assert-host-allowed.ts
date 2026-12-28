import { getUserDenylist } from '../shared/get-user-denylist'
import { isDenylistedHostname } from '../shared/is-denylisted-hostname'

// Throws for a host on either denylist, and for any host while the user's list
// cannot be read: what it was meant to block is unknown.
export async function assertHostAllowed(hostname: string): Promise<void> {
  const userEntries = await getUserDenylist()
  if (userEntries === null) {
    throw new Error('your denylist cannot be read - open the options page')
  }
  if (isDenylistedHostname(hostname, userEntries)) {
    throw new Error(`refusing to clip a denylisted host: ${hostname}`)
  }
}
