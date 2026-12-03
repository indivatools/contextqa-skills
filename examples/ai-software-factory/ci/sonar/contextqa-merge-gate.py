"""Evaluate a normalized evidence receipt from the factory. Exit 0 for GO, 1 for NO-GO."""
import argparse
import json
import re
from pathlib import Path


def evaluate(r):
    reasons = []
    sha = r["head"]
    if not re.fullmatch("[0-9a-f]{40}", sha) or sha != r["current_head"]:
        reasons.append("Candidate is stale or unknown")
    if r["review"] != "APPROVE" or r["required_checks"] != "PASSED":
        reasons.append("Independent review or required checks incomplete")
    generated = set(r["generated_case_ids"])
    if not r["discovery_complete"] or not generated:
        reasons.append("Code-generated case inventory missing or incomplete")
    required = generated | set(r["required_case_ids"])
    if r["mode"] == "pr":
        a = r["impact"]
        if (a["lifecycle"] != "COMPLETED" or a["head"] != sha or not a["id"]
                or a["repo"] != r["repo"] or a["pr"] != r["pr"]):
            reasons.append("Impact analysis incomplete or mismatched")
        if a["partial"] is not False or a["preflight_resolved"] is not True:
            reasons.append("Impact scope or preflight remains unresolved")
        if not a["dispositions_complete"]:
            reasons.append("Open impact recommendations or coverage gaps")
        required |= set(a["required_case_ids"])
    elif r["mode"] != "local":
        reasons.append("Unknown delivery mode")
    for case in sorted(required):
        run = r["latest"].get(str(case), {})
        if (run.get("case_id") != case or run.get("head") != sha
                or run.get("environment_id") != r["environment_id"]
                or run.get("verdict") != "PASSED" or not run.get("result_id")
                or not run.get("verified_build") or not run.get("passed_steps")
                or run.get("failed_steps") != 0 or run.get("incomplete_steps") != 0):
            reasons.append(f"Case {case} lacks a verified passing result on the current build")
    if r["open_failures"]:
        reasons.append("Unresolved failures or disputed classifications")
    return reasons


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("receipt", type=Path)
    args = parser.parse_args()
    try:
        reasons = evaluate(json.loads(args.receipt.read_text()))
    except (KeyError, TypeError, ValueError, OSError) as exc:
        reasons = [f"Incomplete or invalid evidence receipt: {exc}"]
    print(json.dumps({"decision": "NO-GO" if reasons else "GO", "reasons": reasons}, indent=2))
    return int(bool(reasons))


if __name__ == "__main__":
    raise SystemExit(main())
