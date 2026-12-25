# The proof page

One page per run that answers "does it work?" for someone who reads no code: the request, the bug on video, the fix on video, each check with a
link to its run, what earlier tests ran again, and what nobody checked. It works offline. Up to 25 MB of videos are inside the page, so it can be
sent as one file; above that the script says so, and the page goes together with its `media` folder.

A script makes it and decides the verdict from the run results you copy into `proof.json`. It does not take your word for "done", and every
result links to its run, so anyone can compare.

## Make it

1. For every run on the page, `get_test_case_results` with `result_id` (about 800 tokens). Don't use `get_execution_step_details` for this.
2. Write `<run folder>/proof.json`. Copy the result fields as they are; never fill one in from memory.
3. `node <this skill's folder>/scripts/proof-page.cjs <run folder>/proof.json` (Node 18 or later, also when the repo uses an older one). It
   saves the videos in the run folder and writes `proof.html`.
   The video links in the results work for one hour: run it soon after reading them. No Node → give the receipts and the run links, and say so.
   The user does not want videos on their machine → leave `recording` out of every run: the page then links to the runs instead.
4. Exit code 2 = at least one item is "Not proven", with the reasons. Do what is missing and run it again. Not possible → the item stays "Not
   proven" for the user too. Never edit a result, a commit or a status to change the verdict.
5. Give the user the file as a link, and offer to open it.

```json
{"project": "My app", "date": "24 Dec 2026",
 "items": [{
   "id": "ABC-12", "url": "https://tracker/ABC-12", "type": "bug", "status": "done", "title": "The topic does not follow my edits",
   "asked": "After I edit a note so that it is about something else, the old topic stays.",
   "what_was_wrong": "The topic service sends a name and a score. We tried to save both and that failed without a message.",
   "what_changed": "We save the name. Topics now change about 10 seconds after an edit.",
   "checks": [
     {"text": "Change the soup note to a bill, save, reload → the topic says Money", "kind": "new", "by": "contextqa", "before_run": 11756, "after_run": 11761},
     {"text": "Notes nobody touched keep their lines", "kind": "keeps", "by": "contextqa", "after_run": 11761},
     {"text": "Two files with the same name", "kind": "new", "by": "unit", "before": "failed", "result": "passed"}],
   "guards": [{"name": "Upload a file", "run": 11770}],
   "caught": [], "review": ["An old, slow answer could overwrite a newer one"],
   "not_checked": ["Deleting a file from the Attachments page"],
   "try_it": ["Open the soup note", "Change its text and save", "Wait 15 seconds: the topic changes"], "try_url": "https://...",
   "branch": "factory/ABC-12-topic", "commit": "d78616a0", "pr": null, "server_log": "clean", "minutes": 9, "credits": 22}],
 "runs": {
   "11756": {"result": "FAILURE", "passed_steps": 9, "total_steps": 10, "message": "<short_message>", "url": "<link to the run>", "recording": "<first screen_recordings link>", "build": "32f342d0"},
   "11761": {"result": "SUCCESS", "passed_steps": 22, "total_steps": 22, "url": "...", "recording": "...", "build": "d78616a0"}}}
```

- `type`: `bug`, `feature` or `enhancement`. A bug needs a run that failed at the symptom on the old build; a run that stopped at the sign-in or never
  started did not show the bug, so don't list it as `before_run`.
- `status`: `done`, `needs_person` or `not_done`; the last two with `reason`, in one sentence the user can act on.
- `build`: the commit the address served during that run. `commit`: the finished commit. They must match for the last runs.
- `by`: `contextqa`, `unit`, `local`, or `none` when nobody checked it.
- `caught`: only a real problem in the app that ContextQA found after your local checks were green. A mistake in your own test is not one. Empty is fine.
- `not_checked`: always there. `[]` only when it is true.
- Write for the person who asked: what they see, in their words. No file names, no function names.
- No passwords, tokens or customer data in the text. The videos show the test user's data: say so before the page goes outside the team.
