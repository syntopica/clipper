# Privacy policy

brain clipper saves the web page you choose into a GitHub repository you own.
It has no server of its own, no analytics and no advertising.

## What it reads

When you click the toolbar icon or press the keyboard shortcut, it reads the
page's URL, title, metadata and content. If you selected text, the clip holds only
your selection, as Markdown and as cleaned HTML in `source.html`, plus that URL,
title and metadata.

Before you clip, it reads two other things. On x.com and twitter.com it keeps the
post data the page itself loads, so that a clipped thread is complete; that data
stays in the tab until you clip it. It also reads the URLs of the tabs you open,
which it uses only for the optional capture service described below.

## Where it goes

The clip is committed to the GitHub repository you name on the options page,
through GitHub's API, using a GitHub App authorization you grant from the same
page. It includes the page's full original URL and the machine name you set.
Anyone who can read that repository can read the clip. Before each upload the
extension asks GitHub whether the repository is private, and uploads nothing if
it is not or the question fails. You can allow one non-private repository on the
options page; it is then not asked about.

If you also configure a capture service (an origin you deploy yourself)
and its token, the extension sends that service the URL of each tab you open,
so the toolbar icon can show whether the page is already clipped; hosts on the
built-in or your own denylist, and local or private addresses, are never sent.
After you save a clip it also sends the clip's URL, time, state and folder.
Without a capture service, the extension sends no record of the tabs you open.

Reading some pages needs a request to the page's own host, for example to fetch
the transcript of a YouTube video.

Images are off by default. If you switch on "Download images" on the options
page, Chrome asks you once for access to all https sites, and from then on the
images a clip references (up to 30 per clip) are fetched from the hosts the
clipped page loads them from - without your cookies - and committed to the same
repository beside the markdown. Those hosts see a request for each image, as
they did when the page displayed it.

## What it stores on your device

- Your settings: repository owner, name and branch, the GitHub App client id,
  the optional capture service origin, and host lists. These sync through your
  Chrome account. The machine name recorded in each clip stays on this device.
- Your GitHub authorization and the optional capture token, in local extension
  storage on this device only.
- Clips waiting to be committed, with their downloaded images, in the
  extension's local database, until they are committed or you discard them
  under "Failed clips" on the options page. A page on a denied host is not
  stored, and adding a host to your denylist deletes the clips already waiting
  from it.
- Whether images are downloaded, and the non-private repository you allowed, if
  any, on this device only.

## Sharing

The developer receives none of this data. It is not sold, not used for
advertising and not shared with third parties. GitHub processes the commits
under its own terms, in a repository you control.

## Removal

Sign out on the options page to delete the authorization from this device, and
revoke it on GitHub under Settings > Applications. Removing the extension
deletes everything it stored locally.

## Contact

Open an issue at https://github.com/syntopica/clipper/issues.
