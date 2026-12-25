# Tests that stay and guard the next change

A finished item leaves its tests behind. The next item runs the ones it could break. This is what a one-time check cannot do: the more
items are done here, the better the next one is protected.

## 1. After an item is done: add its guards

In `.contextqa/reuse.json`, one entry per kept test:

```json
{"guards": [
  {"case_id": 2701, "name": "Lines under a note follow an edit", "item": "ABC-12",
   "files": ["gateway/digest/client.mjs", "gateway/config.json", "web/src/NoteDigest.tsx"],
   "data": "changes the note 'Onion soup'", "steps": 22, "seconds": 45, "passed_on": "d78616a"}
]}
```

- `files`: the files this item changed, plus the page the test opens. They decide when the test runs again.
- Only a test that passed on the finished build and that failed without the change (or is a "still works" check).
- A test that checks the same thing as an older guard → keep one.

## 2. Before the next item: pick by the code, not by names

A guard is picked when one of its `files` is changed by this item, or imports or calls something this item changes. Look it up in the
code. Nothing matches → none, and say "none" on the card. More than 5 match → the ones whose own files change first, then the ones that call them; name
the ones you leave out.
Their credits are on the card. Guards that change the same data as another test run one after the other.

## 3. Run them last, on the final build

After the item's own tests pass. A guard that fails:

| Check | Then |
|---|---|
| The request changes this behaviour on purpose | Show the old and the new behaviour. The user says yes → update the guard and say so in the receipt. Never on your own |
| Not on purpose | Run it once on the old build. Passes there → **this change broke something that worked.** Fix the code, one fix round. Write it under "Caught" |
| Also fails on the old build | It was broken before, or its data is gone. Say which. It does not count against the item |

A guard whose case was deleted, or whose page is gone → take it out of the file and say so.
