# Not a plain web page, or an app that needs a server

Read this before the card when the product is a browser extension, a desktop app, a command line tool or a library, or when the app only works with a server that does not run on this machine.

## 1. Can ContextQA test it? Find out, don't guess

| Product | ContextQA |
|---|---|
| Web app, also inside another product's page | Yes |
| Browser extension (`manifest.json` with `manifest_version`) | Yes, in Chromium: section 2 |
| Android or iOS app | Yes, with an uploaded build and a device: `get_mobile_devices_and_apps` |
| API or backend without a page | Yes, API tests: [behind-the-page.md](behind-the-page.md), "An API, or a change with no page of its own" |
| Desktop app, command line tool, library | No. Test it in the repo. A page that uses it can be tested |

**Yes, but this repo has no ContextQA case of that kind yet → do a trial before you build anything.** One case, on the build as it is now: open the product, do one thing, see one result that only this product
gives. About 2 credits and a minute, so it goes on the card like any case. Then write the answer on the card: "Trial: ContextQA opened the extension and saw <result> (link)".

The trial fails, or the answer is No → say it on the card, with the reason, and **ask: go on without ContextQA?** That question comes before the build, never in the receipt.

## 2. A browser extension

Tested on 29 Dec 2026 with small extensions (manifest version 3): a page script, the panel page, saved data, and a login read from the page.

1. **Build it for the test server**, not for production and not with a pretend server inside. Pack it with `manifest.json` at the top of the zip, not in a folder.
2. **Put the zip on an address ContextQA can reach.** It ends in the file name, with nothing after `.zip` (no `?` and no `&`). Anyone with the link can download it → name it on the card and get a yes. The user doesn't want
   that → ask for another place, else `blocked`. `cloudflared tunnel` to a folder with only the zip in it works. A new tunnel address can take a few minutes to open; stop it after the last run.
3. **The case**: these two steps first, then normal steps.

```json
{"actionName": "downloadExtension", "naturalTextActionId": 542,
 "action": "Download the extension from URL <span data-key=\"extension_url\" data-event-key=\"extension_url\" class=\"test_data\">https://files.example.com/build.zip</span>",
 "event": {"customEvent": "downloadExtension", "extension_url": "https://files.example.com/build.zip"}}
{"actionName": "uploadExtension", "naturalTextActionId": 540, "action": "Upload the extension", "event": {"customEvent": "uploadExtension"}}
```

- "Upload the extension" opens a **new, empty browser**. A sign-in before it is lost: sign in after it, in the same case.
- **Next, check something that only the extension adds** to a page. A failed download can pass as a step, and without this check the case can be green with no extension in it.
- **The extension's own page** (panel, popup, options) opens like a page: `chrome-extension://<id>/panel.html`. The ID is fixed when the manifest has a `key`. No `key` → the ID changes with each run; use one custom step:
  `await page.goto('chrome-extension://' + extensionId + '/panel.html');`
- It opens in the tab, not at the side of a page. So act on the web page first, then open the panel and check what it holds. A panel that asks "which tab is active?" sees itself there: test that part in the repo's own browser tests, and name it under "Not checked".
- Shortcuts, Chrome's own permission windows, the real side panel next to a page, and other browsers: not checked with ContextQA.

**What to save as cases**, the most harmful first: sign in and see the user's own data; do the main job on a real page and save it; open the panel again and nothing is lost; switch the workspace or account.

## 3. The real server, before the first change and again before the end

Tests with a pretend server show that the code does what you think the server wants. Only the real one shows that it works: its addresses, its sign-in, its refusals.

- **No address for a test server, or no test user → ask on the card.** Nobody can give one → build, but the receipt says `DONE, NOT CONFIRMED BY CONTEXTQA` at best, and "Not checked: never ran against a real server" comes first.
- **The case has to sign in → the test password must be a variable of type Password in the ContextQA environment, and only the user can put it there.** Ask for that on the card too, with the link from `get_secret_entry_link`. Asked at the end, the most
  important case stays unfinished until somebody is back.
- **First walk:** before you change anything, start the product as it is now against the real test server: open it, sign in, load the first real data, save one thing. What fails now is not yours: tell the user.
- **Each kind of address the product supports** (production style, test, preview, a customer's own server) has its own way to go wrong. Read from the code how each address is turned into the API address and the customer's name, and add a unit test with a
  real example of each. Walk the ones you can reach. Name the others under "Not checked".
- **Last walk:** the same on the finished build, also with an old sign-in left over, and right after signing in.
- An error there → the server's own answer decides what is wrong, not the message on the page.
