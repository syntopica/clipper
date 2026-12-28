import { destinationName } from './destination-name'
import { PUBLIC_REPO_CONSENT_KEY } from './public-repo-consent-key'

export async function hasPublicRepoConsent(
  owner: string,
  repo: string,
): Promise<boolean> {
  const stored = await chrome.storage.local.get([PUBLIC_REPO_CONSENT_KEY])
  return stored[PUBLIC_REPO_CONSENT_KEY] === destinationName(owner, repo)
}
