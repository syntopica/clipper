import { destinationName } from '../shared/destination-name'
import { getSettings } from '../shared/get-settings'
import { setPublicRepoConsent } from '../shared/set-public-repo-consent'
import { field } from './field'
import { say } from './say'

// Consent names the saved destination, not what is typed in the fields: that is
// where the worker uploads.
export async function togglePublicRepo(): Promise<void> {
  const checkbox = field('allowPublicRepo')
  const settings = await getSettings()
  if (!settings) {
    checkbox.checked = false
    say('Save the owner and repo first.')
    return
  }
  const destination = destinationName(settings.owner, settings.repo)
  await setPublicRepoConsent(checkbox.checked ? destination : null)
  say(
    checkbox.checked
      ? `Uploads to ${destination} are allowed even if it is public.`
      : `Uploads go to ${destination} only while it is private.`,
  )
}
