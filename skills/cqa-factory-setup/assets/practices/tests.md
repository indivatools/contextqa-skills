---
name: cqa-practice-tests
description: How to test a change in this repo - a test for each behaviour that fails without the change, the right command, and no weakened tests. Use when adding or changing behaviour, fixing a bug, or when a test fails here.
---

# Tests in this repo

Run: `{{unit_test_command}}`

The repo's own rules win over this file.

## Rules
- Each new behaviour gets a test. A bug fix gets a test that fails on the old code.
- Prove it: take your change out, see the test fail, put it back. A test that never failed proves nothing.
- Test what the user or the caller sees, not how the code is written inside.
- Cover the normal case, wrong or empty input, and one case where something it depends on fails.
- Put the test where similar tests are, and reuse their helpers.
- Never delete, skip or loosen a test to get a pass. The test is wrong → say why, and let a person decide.
- No real passwords, no real customer data, and no calls to live services.
- A test that fails only sometimes is a bug. Find out why; don't add a retry.
- Run the whole test command before you push, not only your own file.
