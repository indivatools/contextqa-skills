"""Offline Run Results demonstration. All identifiers, runs and provider responses are synthetic."""
import json
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from verify import verify

POLICY = json.loads(Path(__file__).with_name("policy.example.json").read_text())
KEY = "example-finding"
HEAD = "a" * 40
PR = 7


def display_run(outcomes, regressed):
    rows = []
    stopped = False
    for passed in outcomes:
        if stopped:
            rows.append("passed" if regressed else "unexecuted")
        elif passed:
            rows.append("passed")
        else:
            rows.append("failed")
            stopped = True
    return rows


def receipt(regressed, sha=HEAD):
    scenarios = {
        101: ([True, True, False, True, True], ["passed", "passed", "failed", "unexecuted", "unexecuted"]),
        102: ([True] * 5, ["passed"] * 5),
    }
    results = {}
    for case, (outcomes, expected) in scenarios.items():
        actual = display_run(outcomes, regressed)
        ok = actual == expected
        results[str(case)] = dict(case_id=case, head=sha, environment_id=12,
                                  result_id=f"fixture-{case}", verified_build=True, passed_steps=int(ok),
                                  failed_steps=int(not ok), incomplete_steps=0, verdict="PASSED" if ok else "FAILED",
                                  expected=expected, actual=actual)
    return dict(repo=POLICY["repo"], pr=PR, mode="pr", head=sha, current_head=sha, review="APPROVE",
                required_checks="PASSED", generated_case_ids=[102], required_case_ids=[], discovery_complete=True,
                impact=dict(id="fixture-impact", lifecycle="COMPLETED", repo=POLICY["repo"], pr=PR, head=sha,
                            partial=False, preflight_resolved=True, dispositions_complete=True, required_case_ids=[102]),
                environment_id=12, latest=results, open_failures=[])


def provider(url, token_name, sha=HEAD):
    path = urlsplit(url).path
    if path.endswith("/check-runs"):
        if parse_qs(urlsplit(url).query)["app_id"] == ["9002"]:
            return {"total_count": 1, "check_runs": [dict(id=432, app={"id": 9002}, head_sha=sha,
                    name="ContextQA impact", status="completed", conclusion="success", pull_requests=[{"number": PR}],
                    details_url="https://example.invalid/pull-requests/fixture-impact")]}
        return {"total_count": 1, "check_runs": [dict(id=321, app={"id": POLICY["app_id"]}, head_sha=sha,
                name=POLICY["check_name"], pull_requests=[{"number": PR}], status="completed", conclusion="success",
                details_url=f"https://sonarcloud.io/summary/new_code?id={POLICY['project']}&pullRequest={PR}")]}
    if path == "/api/issues/search":
        finding = POLICY["findings"][KEY]
        return {"issues": [dict(key=KEY, project=POLICY["project"], rule=finding["rule"],
                                component=finding["component"], issueStatus="FIXED")]}
    if path.endswith("/pulls/7"):
        return {"head": {"sha": sha}}
    raise AssertionError(f"Unexpected API path {path}")


if __name__ == "__main__":
    print("Offline demonstration using simulated provider evidence")
    for label, regressed in (("Regressed", True), ("Corrected", False)):
        candidate = HEAD if regressed else "b" * 40
        shipment = receipt(regressed, candidate)
        report = verify(POLICY, PR, candidate, [KEY], shipment,
                        lambda url, token: provider(url, token, candidate))
        print(f"{label} candidate | Sonar green | {report['decision']}")
        for case, run in shipment["latest"].items():
            print(f"  {case} {run['verdict']} | {', '.join(run['actual'])}")
        print(f"  Diff-selected {report['selection']['baseline_cases']} | added by finding {report['selection']['added_cases']}")
