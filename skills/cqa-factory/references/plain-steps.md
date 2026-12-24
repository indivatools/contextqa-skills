# Plain (typed) web steps in one call

Tested on 24 Dec 2026: 52 steps, one of each main action in this format, passed in one run. Lines marked † come from
the product's code and were not run.

## 1. Rules

1. Send all steps in one `manage_test_step action="bulk_create"` call. List order is run order; `position` can be left out.
2. Take ids from `list_natural_text_actions`. They can differ between installs.
3. Every step needs `actionName`, `naturalTextActionId`, `action` (the text) and `event`.
4. The runner uses `event`, not the text. Keep the two the same.
5. `event.customEvent` repeats `actionName`. Without it the run shows an empty step text.
6. Put one locator you have seen in the page or its source in `event.pwLocator`. Never invent one.
7. Use only `<span>` with `class` and `data-*` in `action`. Write `&` as `&amp;` and `<` as `&lt;` there. In `event`, write the plain character.
8. Never send an empty `value`. See section 6.

## 2. Template

```json
{"action": "bulk_create", "test_case_id": 123, "create_steps": [
 {"actionName": "navigateToUrl", "naturalTextActionId": 425,
  "action": "Navigate to <span data-key=\"test-data\" data-event-key=\"href\" class=\"test_data\">*|base_url|/login</span>",
  "event": {"customEvent": "navigateToUrl", "href": "*|base_url|/login"}},
 {"actionName": "enter", "naturalTextActionId": 70,
  "action": "Enter <span data-key=\"test-data\" data-event-key=\"value\" class=\"test_data\">Ann</span> in the <span data-key=\"label\" data-event-key=\"label\" class=\"element\">Name</span> field", "metadata": "Enter Ann in the Name field",
  "event": {"customEvent": "enter", "label": "Name", "pwLocator": ["#name"], "value": "Ann"}},
 {"actionName": "click", "naturalTextActionId": 26,
  "action": "Click on <span data-key=\"label\" data-event-key=\"label\" class=\"element\">Save</span>", "metadata": "Click on Save",
  "event": {"customEvent": "click", "label": "Save", "pwLocator": ["[data-testid='save']"]}}
]}
```

- **Actions heal, checks do not.** Give every action step (click, enter, select ...) a `"metadata"` key next to `"action"`: the same sentence
  without tags. If the element moves later, ContextQA finds it again from that sentence. Leave `metadata` out of `verify...` steps:
  a check must fail, not look for another element.
- The answer repeats every step in full, about 450 tokens each. Do not list the case again after it.

## 2a. Fast and steady

ContextQA waits about 2 seconds after every step. Turn that off on your own cases: `manage_test_case` `action="patch"`, `id`,
`disable_auto_wait_steps=true`. The same 20 checks then took 34 to 39 s instead of 73 s. Without the pause **you** say when a page is ready:

- **After every page open or reload that loads data, first add a check that waits for the data**: `verifyValueNotEmpty` on a field
  the server fills, or `verifyTextPresent` for a record's name. Without it a step can type into a form that is still
  loading, and the old and the new value end up together.
- **After an action**, first a waiting check for its sign (the message, the new row, the closed dialog), then the checks that look **once**.
- **A bug where something changes back a moment later**: put `think` 1 second before the check, so the test cannot pass too early.
- A new tunnel address can fail on the first open. Check once that it answers from outside, then start the runs.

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
- `custom_step_code` puts your JavaScript into the run as it is, with Playwright's `page` and `expect`. Use it only when no plain action covers the check. It has no locator and no healing, and a syntax error can stop the whole case.

## 4. Locators

Pick from the source code, first match wins: test id, then a hand-written id, then role and name, then label or placeholder, then text. Never use generated ids or class hashes.

All of these work: `#name`, `[data-testid='save']`, `button.big:visible`, `xpath=//button[@id='x']`, `//button[@id='x']`, `text=Save`, `role=button[name="Save"]`, `button:has-text("Save")`, `button >> nth=2`.

- **Make it match one element.** With several matches, click, doubleClick, fill, check, unCheck and selectOptionByVisibleText use the first one. The verify actions, clear and selectOptionByValue fail with Playwright's `strict mode violation`. Add a parent, or `>> nth=0`.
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
- **After a failure:** later steps do not run. `"isStepOptional": true` lets the run go on, but then that failure does not fail the case. It exists on verifyTextContains, verifyValue, verifyElementVisible, verifyCurrentURL, verifyTitle and verifyEqualsRuntime. There is no "go on and still end failed". For independent checks, write separate cases.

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
