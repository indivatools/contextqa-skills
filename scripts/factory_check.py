#!/usr/bin/env python3
"""Read-only preflight and release-evidence consistency checks for ContextQA."""

import argparse
from collections import Counter
import json
from pathlib import Path
import re
import subprocess
import sys

SKILLS = (
    "cqa-init", "cqa-factory-setup", "cqa-factory", "cqa-spec-to-tests",
    "cqa-build", "cqa-run-and-verify", "cqa-pr-impact-loop", "cqa-bug-loop",
    "cqa-release-scorecard",
)
CONFIG_OBJECTS = ("steps", "approvals", "credits", "environment")
SHA = re.compile(r"(?:[0-9a-f]{40}|[0-9a-f]{64})")
PHASES = {"candidate", "release"}
OUTCOMES = {"passed", "failed", "blocked", "excluded", "not applicable"}


def read_object(path):
    # Fail closed on duplicate keys, which otherwise hide earlier input values.
    def unique_object(pairs):
        value = {}
        for key, item in pairs:
            if key in value:
                raise ValueError("duplicate JSON key")
            value[key] = item
        return value

    def reject_constant(_):
        raise ValueError("non-finite JSON constant")

    try:
        with path.open(encoding="utf-8") as source:
            value = json.load(
                source, object_pairs_hook=unique_object, parse_constant=reject_constant
            )
    except (OSError, ValueError, RecursionError) as exc:
        raise ValueError(f"{path.name}: unreadable or invalid JSON") from exc
    if not isinstance(value, dict):
        raise ValueError(f"{path.name}: expected a JSON object")
    return value


def project_root(project):
    try:
        result = subprocess.run(
            ["git", "-C", str(project), "rev-parse", "--show-toplevel"],
            check=True, capture_output=True, text=True, timeout=5,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    return Path(result.stdout.rstrip("\n"))


def doctor(project, package):
    root = project_root(project)
    checks = {"git_checkout": "ready" if root else "missing"}
    missing = [name for name in SKILLS if not (package / "skills" / name / "SKILL.md").is_file()]
    checks["factory_skill_files"] = "ready" if not missing else "incomplete"
    if root:
        try:
            config = read_object(root / ".contextqa" / "factory.json")
        except ValueError:
            checks["factory_config"] = "missing_or_invalid"
        else:
            checks["factory_config"] = (
                "ready" if all(isinstance(config.get(key), dict) for key in CONFIG_OBJECTS)
                else "invalid_shape"
            )
    result = {
        "status": "local_ready" if all(value == "ready" for value in checks.values()) else "setup_needed",
        "checks": checks,
        "missing_skills": missing,
        "live_checks": "not_run",
        "next": "Use cqa-init for the active workspace, then verify preview reachability and permissions."
        if checks.get("factory_config") == "ready"
        else "Open a trusted project and use cqa-factory-setup to review local configuration.",
    }
    return result


def is_text(value):
    return isinstance(value, str) and bool(value.strip())


def is_sha(value):
    return isinstance(value, str) and SHA.fullmatch(value) is not None


def case_keys(items):
    if not isinstance(items, list) or not items:
        return None
    keys = []
    for item in items:
        if not isinstance(item, dict):
            return None
        pair = (item.get("criterion_id"), item.get("case_id"))
        if not all(is_text(part) for part in pair):
            return None
        keys.append(pair)
    return keys


def check_evidence(contract, evidence):
    issues = []
    if any(type(data.get("version")) is not int or data["version"] != 1
           for data in (contract, evidence)):
        issues.append("unsupported_schema_version")
    phase = contract.get("phase")
    if not isinstance(phase, str) or phase not in PHASES or evidence.get("phase") != phase:
        issues.append("phase_mismatch")
    if not is_sha(contract.get("expected_sha")) or evidence.get("deployed_sha") != contract.get("expected_sha"):
        issues.append("deployed_revision_mismatch")
    for field in ("environment", "fixture", "spec_version"):
        if not is_text(contract.get(field)) or evidence.get(field) != contract.get(field):
            issues.append(f"{field}_mismatch")

    planned = case_keys(contract.get("required"))
    observed = case_keys(evidence.get("checks"))
    if planned is None or len(set(planned)) != len(planned):
        issues.append("invalid_required_checks")
    if observed is None:
        issues.append("missing_or_invalid_results")
    elif planned is not None:
        counts = Counter(observed)
        if any(count != 1 for count in counts.values()):
            issues.append("duplicate_result")
        if set(planned) - counts.keys():
            issues.append("missing_required_result")
        if counts.keys() - set(planned):
            issues.append("unexpected_result")
        for check in evidence["checks"]:
            outcome = check.get("outcome")
            if not isinstance(outcome, str) or outcome not in OUTCOMES:
                issues.append("unknown_result_state")
            elif outcome != "passed":
                issues.append("result_" + outcome.replace(" ", "_"))
            elif not all(is_text(check.get(field)) for field in ("result_id", "expected", "observed")):
                issues.append("incomplete_execution_evidence")
            if not is_text(check.get("case_version")):
                issues.append("missing_case_version")
        versions = {
            (item["criterion_id"], item["case_id"]): item.get("case_version")
            for item in contract["required"]
        }
        if not all(is_text(version) for version in versions.values()):
            issues.append("invalid_required_case_version")
        if any(
            item.get("case_version") != versions.get((item["criterion_id"], item["case_id"]))
            for item in evidence["checks"]
        ):
            issues.append("case_version_mismatch")

    return {"status": "hold" if issues else "evidence_complete",
            "issues": list(dict.fromkeys(issues)), "release_approval": "separate"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    setup = commands.add_parser("doctor", help="inspect local files without connecting or writing")
    setup.add_argument("--project", type=Path, default=Path.cwd())
    verify = commands.add_parser("verify", help="compare reviewed scope with a run receipt")
    verify.add_argument("contract", type=Path)
    verify.add_argument("evidence", type=Path)
    arguments = parser.parse_args()
    try:
        if arguments.command == "doctor":
            result = doctor(arguments.project, Path(__file__).resolve().parents[1])
        else:
            result = check_evidence(read_object(arguments.contract), read_object(arguments.evidence))
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        return 2
    print(json.dumps(result, indent=2))
    return 0 if result["status"] in {"local_ready", "evidence_complete"} else 1


if __name__ == "__main__":
    sys.exit(main())
