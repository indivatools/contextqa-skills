# Save a few cases in ContextQA

## 1. Before you write

- **Address.** Open the environment's address three times from the shell, 5 seconds at most each (`curl -m 5`). One bad answer → restart the tunnel once and put the new address in the
  environment (`manage_environment` `action="update"`, `overwrite=true`; the "go" must cover it). Still bad → `blocked`: write no cases, go to the receipt. Never debug a tunnel.
  No tunnel yet, and the "go" named it (anyone with the link can open the app): `cloudflared tunnel --url http://127.0.0.1:<port>`.
- **Build.** The address serves the finished commit (`git rev-parse HEAD`). A local app: you started it from that commit and it still runs. A preview: push first, if the "go" named it; its
  deployment then names that commit. A page that opens proves nothing. Not sure → `blocked`.
- **Place.** `get_current_workspace` is the workspace of the options and the card. `list_environments` with `name` and `include_parameters=true` gives the environment
  id and its variable names. A password is missing → a person enters it (`get_secret_entry_link`).
- **Sign-in.** `environment.sign_in_case_id`, else the case `Sign in: <environment>` (`get_test_cases`, `query="name:Sign in*"`). None → write it once: open, user,
  password, button, one thing only a signed-in user sees. The app has no sign-in → skip this.

## 2. What makes a case last

- **Short and on its own.** 5 to 12 steps, one outcome. A failed step hides everything after it, so two outcomes are two cases.
- **Check the outcome, not the control.** The saved value after opening the page again, the record in the list: yes. The words on a button or in a heading: no.
- **One name and one locator per control**, the same in every step of every case (`element` below). Then one search finds all of them when the control changes.
- **A locator matches exactly one element and says where it is**: `form#profile input[name='city']`, not `input`. First a test id, then a hand-written id or name, then the role inside
  a named area. Take them from your local tests, as text: `#city`, `[data-testid='save']`, `role=button[name="Save"]`. Never guess.
- **No custom code for controls.** `custom_step_code` never holds a control's name, a button text or a heading: ContextQA can't repair it. Use it only for sums and comparisons.
- **Its own data.** Each case makes what it checks and works a second time: set a known state first, or delete the record at the end.

## 3. Write

For each case one `manage_test_case` `action="create"`: `name`, `environment_id`, `prerequisite_ids=[<sign-in case>]`, `disable_auto_wait_steps=true`. Then **one**
`manage_test_step` `action="bulk_create"` with `test_case_id` and all steps. Don't split it up, and don't list the case again.

```json
{"actionName": "enter", "naturalTextActionId": 70, "element": "City",
 "action": "Enter <span data-key=\"test-data\" data-event-key=\"value\" class=\"test_data\">Oslo</span> in the <span data-key=\"label\" data-event-key=\"label\" class=\"element\">City</span> field",
 "metadata": "Enter Oslo in the City field",
 "event": {"customEvent": "enter", "label": "City", "pwLocator": ["form#profile input[name='city']"], "value": "Oslo"}}
```

`event` is what runs. `action` is the text in the table: put `[value]` in the first kind of span and `[label]` in the second. `metadata` lets ContextQA find a moved control again: give it to
actions, **never to a check**. E = `label` and `pwLocator`.

| actionName, id | Text | event |
|---|---|---|
| navigateToUrl 425 | Navigate to [href] | `href` |
| enter 70 | Enter [value] in the [label] field | E, `value` |
| click 26 | Click on [label] | E |
| check 30 | Check the checkbox [label] | E |
| selectOptionByVisibleText 432 | Select option by text [value] in the list [label] | E, `value` |
| pressKey 456 | Press [eventKey] Key | `eventKey` |
| verifyTextPresent 467 | Verify that the current page displays text [value] | `value` |
| verifyTextContains 105 | Verify that the [label] text contains [value] | E, `value` |
| verifyValueNotEmpty 114 | Verify that the [label] has non-empty value | E |
| verifyValue 132 | Verify that the [label] inputbox has value [value] | E, `value` |
| verifyElementVisible 184 | Verify that the [label] is present (available/displayed/etc.) | E |
| verifyElementIsNotVisible 548 | Verify that the [label] is not present/displayed. | E |

- Addresses start with the environment's own variable: `"href": "*|base_url|/profile"`. Never a fixed address.
- After a page opens, first check that its data is there. After a save, first check for its sign. `verifyValue` looks once, the others wait 5 s.
- "Not there" also passes on an empty page: check something that is there first.
- Plain steps only: AI steps take far longer. Credits: steps ÷ 4 for each run, sign-in steps included.
- An id is refused, or you need another step → [plain-steps.md](plain-steps.md).

## 4. Start, go on, read

`execute_test_case` with `test_case_id` and `environment_id`: the new cases and the older ones you noted, all in one message. Cases that change the same record go one after
the other. Keep the app and the tunnel up. Then one `get_execution_status` per case with `session_id`, `wait=true`, `timeout=90`, all in one message. Not finished → once more, then
report `still running`.

Passed = `SUCCESS` with every step you wrote in `passed_steps`. Red, or a step marked as healed → [red-cases.md](red-cases.md).

Add each passed case to `guards` in `.contextqa/reuse.json`: `{"case_id": 12, "name": "...", "files": ["<files this item changed>"], "passed_on": "<commit>"}`. It is not part of the item's commit.
