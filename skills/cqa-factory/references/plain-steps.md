# Every plain step, and what goes wrong

Read this when [cases.md](cases.md) does not have the step you need, or a step saves and then fails for a reason you don't see. Tested on 24 Dec 2026: 52 steps, one of each main action in
this format, passed in one run. Lines marked † come from the product's code and were not run.

## 1. Rules

1. Every step needs `actionName`, `naturalTextActionId`, `action` (the text) and `event`. The runner uses `event`, not the text. Keep the two the same.
2. The ids below can differ between installs. One is refused → `list_natural_text_actions` with `workspace_type="WebApplication"`.
3. `event.customEvent` repeats `actionName`. Without it the run shows an empty step text.
4. In `action` use only `<span>` with `class` and `data-*`. Write `&` as `&amp;` and `<` as `&lt;` there. In `event`, write the plain character.
5. Never send an empty `value` (section 6).
6. Give every action step a `metadata` text, never a check. A check must fail, not look for another element.

## 2. Waiting

`disable_auto_wait_steps=true` on the case turns off the 2-second pause after every step. Then **you** say when a page is ready:

- **After every page open or reload that loads data, first add a check that waits for the data**: `verifyValueNotEmpty` on a field the server fills, or `verifyTextPresent` for a record's name.
  Without it a step can type into a form that is still loading.
- **After an action**, first a waiting check for its sign (the new row, the closed dialog), then the checks that look **once**.
- **Something changes back a moment later** → put `think` 1 second before the check, so the case cannot pass too early.

## 3. Actions

Chips: `[label]` is the element chip, `[value]` the test-data chip, as in the template. For another key, use that key in `data-event-key`.
"Element keys" = `label`, `pwLocator`. "Waits" = tries again for 5 s. "Once" = one look, after the element is visible.

| Action | Id | Text | Event keys | Waits or once |
|---|---|---|---|---|
| navigateToUrl | 425 | Navigate to [href] | `href` | page load |
| enter | 70 | Enter [value] in the [label] field | element keys, `value` | types key by key, clears first |
| fill | 572 | Fill [value] in the [label] field | element keys, `value` | sets it at once; best for long or multi-line text |
| clear | 13 | Clear the value displayed in the [label] field | element keys | - |
| click | 26 | Click on [label] | element keys | - |
| doubleClick | 27 | Double click on [label] | element keys | - |
| mouseOver | 23 | Mouseover on [label] | element keys | - |
| check / unCheck | 30 / 450 | Check (Uncheck) the checkbox [label] | element keys | - |
| selectOptionByVisibleText | 432 | Select option by text [value] in the list [label] | element keys, `value` | - |
| selectOptionByValue | 430 | Select option by value [value] in the list [label] | element keys, `value` | - |
| pressKey | 456 | Press [eventKey] Key | `eventKey` (not `value`) | - |
| pressEnter / pressEscape | 35 / 54 | Press Enter/Return Key / Press Esc Key | none | - |
| pressKeyOnElement | 673 | Press the [value] key [repeat] time(s) in the [label] field | element keys, `value`, `repeat` | - |
| verifyTextPresent | 467 | Verify that the current page displays text [value] | `value` | waits |
| verifyTextAbsent | 168 | Verify that the current page does not displays text [value] | `value` | waits until gone; passes at once if absent |
| verifyText | 138 | Verify that the [label] displays text [value] | element keys, `value` | waits; whole text |
| verifyTextContains | 105 | Verify that the [label] text contains [value] | element keys, `value` | waits |
| verifyValue | 132 | Verify that the [label] inputbox has value [value] | element keys, `value` | **once** |
| verifyValueNotEmpty | 114 | Verify that the [label] has non-empty value | element keys | waits |
| verifyValueEmpty | 529 | Verify that the [label] has an empty value | element keys | waits |
| verifyElementVisible | 184 | Verify that the [label] is present (available/displayed/etc.) | element keys | waits |
| verifyElementIsNotVisible | 548 | Verify that the [label] is not present/displayed. | element keys | waits until gone; passes at once if absent |
| verifyElementIsDisable | 549 | Verify that the [label] is disabled or not clickable. | element keys | **once** |
| verifyElementIsenable | 590 | Verify that the [label] is enabled or clickable. | element keys | **once** |
| verifyAttribute | 478 | Verify that the [label] has value [value] for [attribute] | element keys, `attribute`, `value` | waits |
| verifyAttributeContains | 66 | Verify that the [label] contains value [value] for [attribute] | element keys, `attribute`, `value` | waits |
| verifyClassName | 465 | Verify that the [label] has class name [value] | element keys, `value` | waits |
| verifyCurrentURLContains † | 162 | Verify that the current page URL contains [value] | `value` | waits |
| BrowserRefreshButtons † | 592 | Click on the Refresh button in the browser | none | page load |
| BrowserBackButtons † | 192 | Click on the Back button in the browser | none | page load |
| acceptAlert † | 147 | Click OK button in the alert | none | see section 5 |
| think † | 116 | Wait for [value] seconds | `value`, a number as text | fixed wait |
| clickAndVerifyTransientElement | 816 | Click on [label] and verify that the transient element [verificationlabel] appears within [MaxWaitTIme] seconds. | element keys, `verificationlabel`, `MaxWaitTIme` (spelled so) | watches from before the click |
| extract_localstorage_key † | 588 | Gets the local storage value for key [key] and saves it to [storeVariableName] | `key`, `storeVariableName` | **once** |
| verifyEqualsRuntime † | 574 | Verify that the [source_value] equals [target_value] | `source_value`, `target_value` | **once** |
| uploadFileFromURL † | 547 | Upload the file at [label] from URL [file_url] with name [file_name] | element keys, `file_url` (path from `manage_assets`), `file_name` | - |
| custom_step_code † | 452 | Custom step: what it does | `custom_code` | your code decides |

- Read a stored value back as `$|name|`: `"source_value": "$|theme|", "target_value": "dark"`. The name must be a plain identifier, and not a word the runner uses (`page`, `test`, `context`, `expect`, `browser`, `request`).
- `custom_step_code` puts your JavaScript into the run as it is, with Playwright's `page` and `expect`. Use it only for sums and comparisons that no plain action covers. Find controls with normal steps before it: it has no healing, so a control's name, a button text or a heading inside it breaks with the next change of the screen. A syntax error can stop the whole case.

## 4. Locators

Pick from the source code, first match wins: test id, then a hand-written id or name, then role and name inside a named area, then label or placeholder. Text comes last: it changes most often. Never use generated ids or class hashes.

All of these work: `#name`, `[data-testid='save']`, `button.big:visible`, `xpath=//button[@id='x']`, `//button[@id='x']`, `text=Save`, `role=button[name="Save"]`, `button:has-text("Save")`, `button >> nth=2`.

- **Make it match one element**, today and later: name the area it is in (`form#profile`, a dialog, a named section). "The only text box today" stops being the only one. With several matches some actions take the first one and others fail with Playwright's `strict mode violation`, and healing does not start.
- A list in `pwLocator` means "also try these". Later entries can hide a broken first one, so send one.
- Checkbox state: verifyElementVisible on `#agree:checked` or `#agree:not(:checked)`.

**Time limits.** A step first waits for its element to be visible: 10 s by default. Then an action has about 11 s and a waiting check 5 s. `waitTime` on the step is not used for web steps. To change the first wait, set `wait_timeout_locators` on the test case.

**Healing.** If the element is not found and the step has `metadata`, AI Heal looks for it from the metadata text and a page snapshot. It takes extra seconds and can choose another element, so a step can pass on the wrong one: a run
much slower than the last one → look at its steps. Write the label and metadata as a user would name the element ("Save profile button").

**Values.**
- Quotes, backticks, backslashes, `$5`, `&` and `%` need only normal JSON escaping.
- New line: `\n` with `fill` in a textarea. With `enter`, a new line presses Enter and can submit the form.
- `*|name|` is an environment variable. `{{name}}` is a global one. `${name}`, `$|name|` and `@|name|` are also tokens, so do not use them as plain text. In `enter`, avoid `{word}` too.

## 5. Toasts, dialogs, not-there checks, late state

- **Toast that goes away:** use clickAndVerifyTransientElement instead of the click. With text only, the message must be in a pop-up (alert or status role, dialog, or fixed position). Else add `"verificationelement": ".toast"`; there only CSS or XPath works. The toast must not be on screen before the click. A toast that stays is fine with click + verifyTextPresent.
- **Browser alert or confirm:** the main tab accepts every dialog by itself, so acceptAlert is not needed. Check what the page shows after it. Cancel is not covered here.
- **Must not be there:** verifyElementIsNotVisible and verifyTextAbsent skip the long element wait. They also pass on a page that has not loaded yet. So first check something that must be there, then the absence.
- **State that arrives later:** use an action that waits. Before a "once" check, add a waiting check for a sign that the work is done (a message, a class). Use think only if there is no such sign.
- **After a failure:** later steps do not run. `"isStepOptional": true` lets the run go on, but then that failure does not fail the case. It exists on verifyTextContains, verifyValue, verifyElementVisible, verifyCurrentURL, verifyTitle and verifyEqualsRuntime. There is no "go on and still end failed". So independent checks go into separate cases.

## 5a. A value in the database

Only when the environment has a verified connection **to a test database**, never production: `manage_environment` `action="db_config_list"` gives its id (`dbConfigId`), `db_config_test` tries it. One read-only query for each step, for the
record this case made. Set the step's own `environmentId` too: without it the step does not find the connection.

```json
{"actionName": "databaseverification", "naturalTextActionId": 641, "action": "Database Verification", "environmentId": 76,
 "event": {"customEvent": "databaseverification", "Db_ID": 1, "dbConfigId": 1, "environmentId": "", "description": "",
  "Db_query": [{"query": "SELECT city FROM profile WHERE email = 'factory-test@example.com'", "variableName": "row",
   "assertionData": [{"jsonPath": "$[0].city", "verificationType": "equals", "expectedType": "string", "expectedValue": "Oslo"}]}]}}
```

- `$[0].city` is the field `city` of the first row. Numbers: `"expectedType": "number"`. Order the rows when more than one can come back.
- Put it after the check that the save is done on the page. Run the case once with a wrong expected value and see it fail, then set the right one: a query that finds nothing must not pass.
- `DB_CONFIG_NOT_FOUND` → the connection is not in the environment of the step or the run. Both are right and it still comes → the check is `blocked`, not the app's fault. Check the row on this
  machine.
- Put it in a case of its own (tag `database`), apart from the screen checks: the release check leaves it out where the environment is production.
- The query only reads. Never a password or personal data of a real person in it.

## 6. Common mistakes

Messages come from the product's code †.

| Mistake | What happens |
|---|---|
| Empty `value` in enter | It types the word `url`. Use clear. |
| Empty `value` in verifyValue or verifyText | It compares with the word `value`. Use verifyValueEmpty. |
| `value` instead of `eventKey` in pressKey | It may press Enter. |
| `value` instead of `href` in navigateToUrl | It tries to open the word `url`. |
| Unknown action | `uses action '...', which this test case's workspace does not have` |
| Wrong id | `naturalTextActionId ... is not the id of '...' in this test case's workspace` |
| No text | `has no action text, so it would save as an empty step` |
| `<b>` in the text | `Disallowed HTML tag <b> in action field` |
| Variable not in the environment | `... variable is not present in the ... Environments` |
| Locator matches two elements | `strict mode violation` |
| Wrong URL part | `The page URL was '...', which does not contain '...'.` |
| think with text | `Wait time must be a number of seconds, got "..."` |
| Key sent to a wrapper | `did not take keyboard focus` |
| Toast already on screen | `is already visible before the click` |
| Toast never came | `did not appear within 10s after clicking` |
