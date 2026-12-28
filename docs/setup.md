# Set up Clipper and recover failed clips

Start with the [installation steps](../README.md#install). Clipper needs a branch that already has a commit. If the repository is empty, create a README on GitHub first. Use a private repository whose branch rules allow direct updates. Clipper asks GitHub before each upload and refuses a repository that is not private, including an `internal` one. To use such a repository anyway, save the settings and tick **Upload to the saved repository even though it is not private**.

## Register the app

Open **Settings > Developer settings > GitHub Apps > New GitHub App** for the account or organization that owns the clips repository. Follow [GitHub's registration guide](https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app) with these settings.

| Setting | What to choose |
| --- | --- |
| GitHub App name | Choose a unique name. GitHub uses it in the app URL. |
| Homepage URL | Use your project or account URL. |
| Callback URL | Leave it empty for device flow. |
| Enable Device Flow | Check it. Otherwise sign-in can fail with `device_flow_disabled`. |
| Expire user authorization tokens | Leave this on so GitHub issues a refresh token. |
| Webhook | Clear **Active**. Clipper has no webhook server. |
| Repository permissions | Set **Contents** to **Read and write**. Keep the required **Metadata** access at **Read-only**. Leave other permissions off. |
| Installation | Restrict installation to the account that owns the repository. |

Create the app, then open **Install App** in its settings. Choose the owner, select **Only select repositories**, select just the clips repository and install. The user token can access what both you and the app can access. Installing the app on other repositories can widen that access.

Copy the **Client ID** from the app settings. The numeric App ID will not work. The client ID is public. Earlier builds included a fixed ID. You can now configure your own app without changing the source.

## Save settings and sign in

Right-click the icon and choose **Options**, or open `chrome://extensions` and choose **Details > Extension options** for **brain clipper**.

| Field | What to enter |
| --- | --- |
| Owner | The GitHub user or organization that owns the clips repository |
| Repo | The repository name alone |
| Branch | The existing branch you want to update, initially `main` |
| GitHub App client id | The client ID from the app settings, required for sign-in |
| Machine name | An editable label that appears as `clipped_from` in every clip |
| Capture service origin and Capture token | Leave both empty for GitHub alone. See [optional capture service](#optional-capture-service). |

Click **Save** and wait for `Saved.` before you click **Sign in with GitHub**. Clipper requests a device code and displays an eight-character code. Enter it on the [GitHub device page](https://github.com/login/device) that opens and approve the app. Keep Options open until it says `Signed in.` The page polls for approval because Chrome can stop a background worker between polls. If the code expires, start sign-in again.

The [device flow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app) lets Clipper sign in without a backend or a client secret. The web application flow requires a client secret for the code exchange. GitHub also allows [refresh without a secret](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens) for device grants. With expiration enabled, access tokens last eight hours. Clipper checks before uploading and tries to renew a token within two minutes of expiry. If renewal fails, sign in again.

**Sign out on this device** deletes the local GitHub credential. To invalidate a grant, choose **Open GitHub to revoke access** and revoke the app on GitHub. Do this if a token leaks. Neither action removes saved commits or queued clips.

## Host rules

Each box takes one bare hostname per line, such as `example.org`. An entry includes subdomains. Blank lines and duplicates are harmless. URLs, paths, ports and wildcards stop the save.

- **Never clip these hosts** adds to the [built-in list](../src/shared/denylisted-hostnames.ts). The worker refuses uploads and skips normal toolbar lookups for those pages. The list covers only some mail, bank and payment sites. Add any sites you want to exclude.
- **Mark clips from these hosts private** sets `sensitivity: private` for downstream tools that route clips to manual review. Other clips get `public`. Clipper never sets `restricted`. These labels do not change GitHub access or prevent status requests.

The built-in checks also reject localhost and its subdomains, `.local` names, loopback and private or link-local address literals. The [IPv4 checks](../src/shared/is-private-ipv4.ts) cover 0/8, 127/8, 10/8, 172.16/12, 192.168/16 and 169.254/16. The [IPv6 checks](../src/shared/is-private-ipv6.ts) include unique-local and IPv4-mapped private addresses. Clipper checks names and literals. A public name can still resolve to a private address.

**A blocked page is read but not stored.** If you invoke Clipper on one, the page is extracted in the tab, then dropped before it reaches the local queue. Adding a host also deletes the jobs already queued for it, on this device and on others that sync the list. The list is read again just before the commit, and nothing is queued or uploaded while the stored list cannot be read. Page host rules do not filter links in other clips or act as a custom blocklist for [image downloads](clip-format.md#images).

## Permissions and storage

| Access | What Clipper does with it |
| --- | --- |
| `activeTab`, `scripting` | Read the URL, page content, selection and metadata in the tab where you invoke Clipper. |
| X and Twitter content scripts | Read post data from page responses on `x.com`, `twitter.com` and `mobile.twitter.com` from page start. See [thread extraction](clip-format.md#extraction). |
| `tabs` | Read tab URLs on activation, navigation and page load so the icon can show saved status. Clipper also opens a GitHub tab during sign-in. |
| `github.com`, `api.github.com` | Request and refresh credentials, look up your GitHub login to display it and commit files. |
| `storage` | Keep settings, credentials and a session cache as described below. |
| `alarms` | Wake the worker to retry queued clips. |
| `offscreen` | Open a hidden extension document to sanitize SVG images when downloads are on. |
| Optional HTTPS access | Request one origin for the capture service, or all HTTPS sites for image downloads. |

Chrome lists no separate warning for [alarms or offscreen](https://developer.chrome.com/docs/extensions/reference/permissions-list). See the [manifest](../src/manifest.json) for the full requests.

- **Chrome sync** can copy owner, repo, branch, client ID, capture origin and both host lists between profiles. Choose host entries with this in mind.
- **Local extension storage** holds the GitHub access token, refresh token, expiry and login, plus the optional capture token, machine label and image switch. On install and startup Clipper asks Chrome to restrict `chrome.storage.local` to `TRUSTED_CONTEXTS` to exclude content scripts. It reports an error if that fails. Clipper does not pass the GitHub token to the capture script or print it in its log messages. The extension sends the access token to the GitHub API and the refresh token to GitHub's token endpoint.
- **IndexedDB** holds queued clips, including their HTML and any prepared images. Successful uploads remove the job. See [retries](clip-format.md#retries).
- **Session storage** caches positive status results by full URL. Closing the browser clears that cache.

The suggested label uses the operating system and architecture from `chrome.runtime.getPlatformInfo()` plus a random suffix. This distinguishes similar devices without syncing the label. This API does not provide the hostname. Reading it would require extra setup such as a managed ChromeOS device or a native messaging host on each machine. Choose a neutral label if you do not want device details in Git history.

## Optional capture service

If you want the toolbar to recognize saved URLs, deploy [capture](https://github.com/syntopica/capture) yourself. Use its `scripts/mint-token.mjs` instructions to issue a separate bearer token per device, for example with the label `chrome-extension`. You can then revoke one device independently. Never paste the GitHub token here.

Enter the HTTPS **Capture service origin** without a path or trailing slash, enter the **Capture token** and click **Save**. Chrome asks for access to that origin. Keep the fields empty if you do not want the service to see browsing activity.

For eligible HTTP and HTTPS tabs, Clipper sends the entire URL to `GET /api/have`, including query strings and fragments. The service can learn the URL before you clip anything. A positive result can stay cached for the session. A missing token, network failure or invalid reply normally leaves the icon gray so you can still save. Clipper does not cache negative replies. Repeated visits can trigger more requests. The popup also looks up the active tab URL. Its lookup does not repeat the host check, so do not rely on the list to hide browsing activity from the service.

After a successful commit Clipper also sends the URL, source and time to `POST /api/capture`, then the state and directory path to `PATCH /api/captures/<id>`. The service receives its own bearer token. The clip files and GitHub credential go to GitHub. A failed status update does not undo the commit.

| Icon | What happens when you click |
| --- | --- |
| Gray | No known capture. The click saves the page directly. |
| Amber | The service reports `captured` or `needs-claude`. The panel distinguishes waiting from manual review. |
| Green | The service reports `ingested`. Another tool has processed the clip. |
| Red flash | An operation failed. Hover over the icon for the reason. |

The panel offers **Open the clip on GitHub** when the service supplies a link and **Capture again** to request a new clip. The keyboard shortcut starts capture directly. If it does nothing, check `chrome://extensions/shortcuts`. Chrome can leave the suggested shortcut unassigned after a reinstall.

## Failed clips

The badge shows gray `...` during work, amber `...` while queued for retry, green `ok` on success or red `!` on failure. The success and error badges last four seconds. The icon color describes the service's view of the URL separately.

Open **Options > Failed clips** for jobs that need your help. Check the URL and the reported reason. Fix the settings or sign in again, then click **Retry**. This resets the attempt count and keeps the original ID, time and any prepared images. Check the current destination first. The worker reads settings again at upload time. A queued clip can go to a new repository if you change the destination. **Discard** deletes the local job and its contents.

If the reason says a different clip exists, inspect the destination before trying again. A new capture after a short wait gets a new ID. Retrying the old job keeps the same path.

## Development

Download the source or clone the repository and work from its root. The [install commands](../README.md#install) use the lockfile and skip the `prepare` hook that normally installs Lefthook. This excerpt shows the end of one install and the build output. Install time varies.

```text
...
Done in 10.1s using pnpm v12.28.0
$ node build.mjs
```

The esbuild script replaces `dist/`. Load that directory in Chrome. The source manifest contains a placeholder. Without a local signing key, the build removes the manifest `key` and Chrome derives the unpacked ID from the directory path. Moving it can change the ID. If you maintain a signing key, keep it in a password manager and out of Git. The build derives the public key from a local, ignored `key.pem`. That [pins the extension ID](https://developer.chrome.com/docs/extensions/reference/manifest/key) across machines and paths.

The [package scripts](../package.json) define `test` (Vitest with jsdom), `type-check` (TypeScript without emitting files), `build` and `check:ci` (including build, type checks, tests, lint, formatting, Knip and dependency audit). The separate `e2e` script rebuilds and runs Playwright in Chromium. See the [CI workflow](../.github/workflows/ci.yml) for the order and dependencies.

The [store packaging script](../scripts/package-store.mjs) replaces `clipper-store.zip` and uses `store/` as temporary space. It removes the manifest key from the packaged copy. The store signs its own build, so plan to configure it and sign in again under its own ID. See the [listing](chrome-web-store.md) and [privacy policy](../PRIVACY.md).
