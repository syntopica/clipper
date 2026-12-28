import { hasPublicRepoConsent } from '../shared/has-public-repo-consent'
import { githubFetch, type GithubContext } from './github-fetch'
import { GithubRequestError } from './github-request-error'
import type { RepositoryVisibility } from './repository-visibility'

// Refuse to upload unless GitHub says the repository is private, or the user
// allowed this very one. Asked before every upload, so it follows the
// destination a queued clip will really go to. A failed lookup throws: not
// knowing is not private. `internal` repositories report `private: true` but
// are readable across a whole enterprise.
export async function assertDestinationAllowed(
  context: GithubContext,
): Promise<void> {
  if (await hasPublicRepoConsent(context.owner, context.repo)) return
  // GitHub lets this answer be cached; a stale `private` must not count.
  const response = await githubFetch(context, '', { cache: 'no-store' })
  if (!response.ok) throw new GithubRequestError('repository lookup', response)
  const repository = (await response.json()) as RepositoryVisibility
  if (repository.private === true && repository.visibility !== 'internal')
    return
  throw new Error(
    `${context.owner}/${context.repo} is not private - open the options page to use another repository or allow this one`,
  )
}
