import { imagesEnabled } from '../background/assets/images-enabled'
import { defaultMachineName } from '../shared/default-machine-name'
import { getCaptureToken } from '../shared/get-capture-token'
import { getSettings } from '../shared/get-settings'
import { hasPublicRepoConsent } from '../shared/has-public-repo-consent'
import { element } from './element'
import { field } from './field'
import { renderAuth } from './render-auth'
import { renderFailedJobs } from './render-failed-jobs'
import { textArea } from './text-area'

export async function load(): Promise<void> {
  const settings = await getSettings()
  // No owner or repository default: one person's inbox is not a sensible
  // starting value for anyone else's install.
  field('owner').value = settings?.owner ?? ''
  field('repo').value = settings?.repo ?? ''
  field('branch').value = settings?.branch ?? 'main'
  field('githubAppClientId').value = settings?.githubAppClientId ?? ''
  field('captureServiceOrigin').value = settings?.captureServiceOrigin ?? ''
  field('machineName').value =
    settings?.machineName ?? (await defaultMachineName())
  field('captureToken').value = (await getCaptureToken()) ?? ''
  textArea('denylistedHostnames').value = (
    settings?.denylistedHostnames ?? []
  ).join('\n')
  textArea('privateHostnames').value = (settings?.privateHostnames ?? []).join(
    '\n',
  )
  field('downloadImages').checked = await imagesEnabled()
  field('allowPublicRepo').checked =
    settings !== null &&
    (await hasPublicRepoConsent(settings.owner, settings.repo))
  ;(element('settings') as HTMLFieldSetElement).disabled = false
  await renderAuth()
  await renderFailedJobs()
}
