import { encodeBranchPath } from './encode-branch-path'
import { githubFetch, type GithubContext } from './github-fetch'
import { GithubRequestError } from './github-request-error'

export async function getHeadCommit(
  context: GithubContext,
  branch: string,
): Promise<{ commitSha: string; treeSha: string }> {
  const refResponse = await githubFetch(
    context,
    `/git/ref/heads/${encodeBranchPath(branch)}`,
  )
  if (!refResponse.ok) throw new GithubRequestError('ref lookup', refResponse)
  const ref = (await refResponse.json()) as { object: { sha: string } }

  const commitResponse = await githubFetch(
    context,
    `/git/commits/${ref.object.sha}`,
  )
  if (!commitResponse.ok)
    throw new GithubRequestError('commit lookup', commitResponse)
  const commit = (await commitResponse.json()) as {
    sha: string
    tree: { sha: string }
  }

  return { commitSha: commit.sha, treeSha: commit.tree.sha }
}
