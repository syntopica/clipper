import { hasPublicRepoConsent } from '../shared/has-public-repo-consent'
import { parseHostnameList } from '../shared/parse-hostname-list'
import { setCaptureToken } from '../shared/set-capture-token'
import { setSettings } from '../shared/set-settings'
import { SettingsSchema } from '../shared/settings-schema'
import { field } from './field'
import { grantCaptureOrigin } from './grant-capture-origin'
import { say } from './say'
import { textArea } from './text-area'

export async function saveSettings(): Promise<void> {
  const denylisted = parseHostnameList(textArea('denylistedHostnames').value)
  const privateHosts = parseHostnameList(textArea('privateHostnames').value)
  for (const list of [denylisted, privateHosts]) {
    if (!list.ok) {
      say(`Saved nothing: not a bare hostname: ${list.invalid.join(', ')}`)
      return
    }
  }
  const parsed = SettingsSchema.safeParse({
    owner: field('owner').value.trim(),
    repo: field('repo').value.trim(),
    branch: field('branch').value.trim(),
    machineName: field('machineName').value.trim(),
    githubAppClientId: field('githubAppClientId').value.trim() || null,
    captureServiceOrigin: field('captureServiceOrigin').value.trim() || null,
    denylistedHostnames: denylisted.ok ? denylisted.hostnames : [],
    privateHostnames: privateHosts.ok ? privateHosts.hostnames : [],
  })
  if (!parsed.success) {
    say(
      'Owner, repo, branch and machine name are required; the capture origin must be a URL.',
    )
    return
  }
  if (parsed.data.captureServiceOrigin !== null) {
    const granted = await grantCaptureOrigin(parsed.data.captureServiceOrigin)
    if (!granted) {
      say(
        'Saved nothing: without permission for that origin the capture service is unreachable.',
      )
      return
    }
  }
  await setSettings(parsed.data)
  // An empty capture token is valid and means the toolbar icon stays grey: the
  // extension clips exactly as it did before the icon knew anything.
  await setCaptureToken(field('captureToken').value.trim())
  // The consent belongs to one destination; show whether it covers this one.
  field('allowPublicRepo').checked = await hasPublicRepoConsent(
    parsed.data.owner,
    parsed.data.repo,
  )
  say('Saved.')
}
