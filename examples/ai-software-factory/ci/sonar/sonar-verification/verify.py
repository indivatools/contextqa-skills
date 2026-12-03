"""Select ContextQA cases for a Sonar remediation and verify a PR using live Sonar and GitHub reads."""
import argparse
import json
import os
import re
import runpy
import subprocess
import sys
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

factory_gate = runpy.run_path(str(Path(__file__).resolve().parents[1] / "contextqa-merge-gate.py"))["evaluate"]
SONAR_HOSTS = {"sonarcloud.io", "sonarqube.us"}


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def read_api(url, token_name):
    token = os.environ.get(token_name)
    if not token and token_name == "GITHUB_TOKEN" and url.startswith("https://api.github.com/"):
        endpoint = url.removeprefix("https://api.github.com/")
        body = subprocess.check_output(["gh", "api", endpoint], timeout=25)
        return json.loads(body)
    if not token:
        raise ValueError(f"Missing CI binding {token_name}")
    request = Request(url, headers={"Authorization": f"Bearer {token}", "Accept": "application/json"})
    with build_opener(NoRedirect()).open(request, timeout=20) as response:
        return json.load(response)


def positive(value):
    return type(value) is int and value > 0


def ids(values):
    if not isinstance(values, list) or not all(positive(v) for v in values):
        raise ValueError("Case lists must contain positive integer IDs")
    return set(values)


def selection(policy, keys, baseline):
    baseline = ids(baseline)
    if not keys or len(set(keys)) != len(keys):
        raise ValueError("Supply each original finding key exactly once")
    mapped = set()
    for key in keys:
        finding = policy["findings"].get(key)
        if not finding or not all(finding.get(k) for k in ("component", "rule", "criteria")):
            raise ValueError(f"Missing approved workflow mapping for {key}")
        for criterion, cases in finding["criteria"].items():
            if not criterion.strip() or not ids(cases):
                raise ValueError(f"Missing criterion or cases for {key}")
            mapped.update(cases)
    return {"baseline_cases": sorted(baseline), "added_cases": sorted(mapped - baseline),
            "required_cases": sorted(baseline | mapped)}


def inspect_providers(policy, pr, sha, api=read_api):
    repo, host = policy["repo"], policy["sonar_host"]
    if (not re.fullmatch(r"[\w.-]+/[\w.-]+", repo) or host not in SONAR_HOSTS
            or not re.fullmatch("[0-9a-f]{40}", sha) or not positive(pr)):
        raise ValueError("Invalid repository, SonarCloud hostname, PR or commit")
    github = f"https://api.github.com/repos/{repo}"
    snapshot = {}
    reasons = []
    for label, name, app_id in (("sonar", policy["check_name"], policy["app_id"]),
                                ("ship", policy["ship_check_name"], policy["ship_app_id"])):
        if not positive(app_id):
            raise ValueError(f"Missing trusted app ID for {label}")
        query = urlencode({"check_name": name, "app_id": app_id, "filter": "latest", "per_page": 100})
        response = api(f"{github}/commits/{sha}/check-runs?{query}", "GITHUB_TOKEN")
        runs = [run for run in response["check_runs"] if run["name"] == name
                and run["app"]["id"] == app_id and run["head_sha"] == sha
                and pr in [p["number"] for p in run["pull_requests"]]]
        if len(runs) != 1 or response["total_count"] != len(response["check_runs"]):
            reasons.append(f"Missing or ambiguous {label} check from configured app on this PR")
            continue
        run = runs[0]
        snapshot[label] = {k: run.get(k) for k in ("id", "status", "conclusion", "details_url", "completed_at")}
        if label == "sonar":
            url = urlsplit(run.get("details_url") or "")
            params = parse_qs(url.query)
            if (url.scheme != "https" or url.hostname != host or params.get("id") != [policy["project"]]
                    or params.get("pullRequest") != [str(pr)]):
                reasons.append("Sonar project or PR link mismatch")
        if run["status"] != "completed" or run["conclusion"] != "success":
            reasons.append(f"{label} check {run['status']} / {run['conclusion']}")
    if api(f"{github}/pulls/{pr}", "GITHUB_TOKEN")["head"]["sha"] != sha:
        reasons.append("GitHub PR head changed")
    return snapshot, reasons


def fixed(policy, key, response):
    issues = response["issues"]
    if len(issues) != 1:
        return False
    issue = issues[0]
    mapping = policy["findings"][key]
    state = issue.get("issueStatus")
    disposition = state == "FIXED" if state else (
        issue.get("status") in ("CLOSED", "RESOLVED") and issue.get("resolution") == "FIXED")
    return (disposition and issue.get("key") == key and issue.get("project") == policy["project"]
            and issue.get("component") == mapping["component"] and issue.get("rule") == mapping["rule"])


def ship_evidence(policy, pr, sha, receipt, plan):
    reasons = []
    if (receipt["repo"], receipt["pr"], receipt["head"], receipt["mode"], receipt["environment_id"]) != (
            policy["repo"], pr, sha, "pr", policy["environment_id"]):
        return ["Ship receipt belongs to a different candidate or environment"], {}
    if receipt["discovery_complete"] is not True or receipt["impact"]["dispositions_complete"] is not True:
        reasons.append("Ship discovery or impact review incomplete")
    cases = set(plan["required_cases"])
    for values in (receipt["generated_case_ids"], receipt["required_case_ids"], receipt["impact"]["required_case_ids"]):
        cases.update(ids(values))
    reasons.extend(factory_gate(dict(receipt, required_case_ids=sorted(cases))))
    results = {}
    for case in sorted(cases):
        item = receipt["latest"].get(str(case), {})
        results[str(case)] = {k: item.get(k) for k in ("verdict", "result_id", "head", "environment_id")}
        if not (item.get("verified_build") is True and positive(item.get("passed_steps"))
                and type(item.get("failed_steps")) is int and type(item.get("incomplete_steps")) is int):
            reasons.append(f"Case {case} lacks typed step or deployed-build evidence")
    return reasons, results


def verify(policy, pr, sha, keys, receipt, api=read_api):
    repo, host = policy["repo"], policy["sonar_host"]
    if not positive(policy["environment_id"]):
        raise ValueError("Bind the approved Ship execution environment before verifying")
    baseline = ids(receipt["generated_case_ids"]) | ids(receipt["required_case_ids"]) | ids(receipt["impact"]["required_case_ids"])
    plan = selection(policy, keys, sorted(baseline))
    reasons, results = ship_evidence(policy, pr, sha, receipt, plan)
    report = {"repo": repo, "pr": pr, "commit": sha, "selection": plan, "ship_results": results,
              "checks": {}, "findings": {}, "reasons": reasons}
    try:
        checks, problems = inspect_providers(policy, pr, sha, api)
        report["checks"] = checks
        reasons.extend(problems)
        impact_path = urlsplit(checks.get("ship", {}).get("details_url") or "").path
        if impact_path.rstrip("/").split("/")[-1] != str(receipt["impact"]["id"]):
            reasons.append("Ship receipt impact ID differs from the selected installation's PR report")
        for key in keys:
            query = urlencode({"issues": key, "componentKeys": policy["project"], "pullRequest": pr, "resolved": "true"})
            issue = api(f"https://{host}/api/issues/search?{query}", "SONAR_TOKEN")
            report["findings"][key] = "fixed" if fixed(policy, key, issue) else "unconfirmed"
            if report["findings"][key] != "fixed":
                reasons.append(f"Sonar did not confirm the original finding {key} as fixed in this PR")
        final_checks, problems = inspect_providers(policy, pr, sha, api)
        if checks != final_checks or any(reason not in reasons for reason in problems):
            reasons.append("Candidate or provider checks changed during verification")
    except (KeyError, TypeError, ValueError, OSError, subprocess.SubprocessError) as exc:
        reasons.append(f"Could not confirm Sonar or GitHub evidence: {exc}")
    report["decision"] = "NO-GO" if reasons else "GO"
    return report


def load(path):
    return json.loads(path.read_text())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["plan", "inspect", "verify"])
    parser.add_argument("--policy", type=Path, required=True)
    parser.add_argument("--finding", action="append", default=[])
    parser.add_argument("--baseline", type=Path, help="JSON array of diff-selected case IDs for plan")
    parser.add_argument("--receipt", type=Path, help="Trusted factory PR receipt for verify")
    parser.add_argument("--pr", type=int)
    parser.add_argument("--head")
    args = parser.parse_args()
    try:
        policy = load(args.policy)
        if args.mode == "plan":
            if args.baseline is None:
                raise ValueError("plan requires --baseline")
            report = selection(policy, args.finding, load(args.baseline))
        elif args.mode == "inspect":
            checks, reasons = inspect_providers(policy, args.pr, args.head)
            report = {"repo": policy["repo"], "pr": args.pr, "commit": args.head, "checks": checks,
                      "decision": "NO-GO", "reasons": reasons + ["Inspection only. Original finding and executed case receipts required."]}
        else:
            if not (args.pr and args.head and args.receipt):
                raise ValueError("verify requires --pr, --head and --receipt")
            report = verify(policy, args.pr, args.head, args.finding, load(args.receipt))
    except (ValueError, KeyError, AttributeError, OSError, TypeError, subprocess.SubprocessError) as exc:
        report = {"decision": "NO-GO", "reasons": [f"Invalid or incomplete inputs: {exc}"]}
    print(json.dumps(report, indent=2))
    return int(report.get("decision") == "NO-GO")


if __name__ == "__main__":
    sys.exit(main())
