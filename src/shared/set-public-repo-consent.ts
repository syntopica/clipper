import { PUBLIC_REPO_CONSENT_KEY } from './public-repo-consent-key'

export async function setPublicRepoConsent(
  destination: string | null,
): Promise<void> {
  if (destination === null)
    await chrome.storage.local.remove(PUBLIC_REPO_CONSENT_KEY)
  else
    await chrome.storage.local.set({ [PUBLIC_REPO_CONSENT_KEY]: destination })
}
