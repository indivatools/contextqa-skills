import copy
import json
from pathlib import Path
import subprocess
import tempfile
import unittest

from factory_check import CONFIG_OBJECTS, SKILLS, check_evidence, doctor, read_object


SAMPLE = Path(__file__).resolve().parents[1] / "examples/ai-software-factory/00-secure-quickstart"


class EvidenceTests(unittest.TestCase):
    def setUp(self):
        self.contract = read_object(SAMPLE / "contract.json")
        self.receipt = read_object(SAMPLE / "candidate-pass.json")

    def test_expected_evidence_is_complete(self):
        self.assertEqual(check_evidence(self.contract, self.receipt), {
            "status": "evidence_complete", "issues": [], "release_approval": "separate",
        })

    def test_stale_or_wrong_phase_receipt_holds(self):
        stale = read_object(SAMPLE / "candidate-stale.json")
        self.assertIn("deployed_revision_mismatch", check_evidence(self.contract, stale)["issues"])
        self.receipt["phase"] = "release"
        self.assertIn("phase_mismatch", check_evidence(self.contract, self.receipt)["issues"])

    def test_incomplete_attempts_hold(self):
        for state in ("failed", "blocked", "excluded", "not applicable"):
            with self.subTest(state=state):
                receipt = copy.deepcopy(self.receipt)
                receipt["checks"][0]["outcome"] = state
                self.assertEqual(check_evidence(self.contract, receipt)["status"], "hold")
        self.receipt["checks"] = []
        self.assertEqual(check_evidence(self.contract, self.receipt)["status"], "hold")

    def test_updated_date_and_reviewed_snapshot_references(self):
        for reference in ("2026-12-25T02:00:00Z", "case-snapshots/task-persistence-approved.json"):
            with self.subTest(reference=reference):
                self.contract["required"][0]["case_version"] = reference
                self.receipt["checks"][0]["case_version"] = reference
                self.assertEqual(check_evidence(self.contract, self.receipt)["status"],
                                 "evidence_complete")
                self.receipt["checks"][0]["case_version"] = reference + "-changed"
                self.assertIn("case_version_mismatch",
                              check_evidence(self.contract, self.receipt)["issues"])

    def test_duplicate_and_missing_required_case_hold(self):
        case = self.receipt["checks"][0]
        self.receipt["checks"].append(case.copy())
        self.contract["required"].append({
            **self.contract["required"][0], "case_id": "different-case",
        })
        status = check_evidence(self.contract, self.receipt)
        self.assertEqual(status["status"], "hold")
        self.assertIn("duplicate_result", status["issues"])
        self.assertIn("missing_required_result", status["issues"])

    def test_changed_case_version_and_missing_execution_reference_hold(self):
        self.receipt["checks"][0]["case_version"] = "3"
        self.receipt["checks"][0].pop("result_id")
        status = check_evidence(self.contract, self.receipt)
        self.assertIn("case_version_mismatch", status["issues"])
        self.assertIn("incomplete_execution_evidence", status["issues"])

    def test_malformed_inputs_fail_without_guessing(self):
        self.contract["version"] = True
        self.contract["phase"] = []
        self.receipt["checks"][0]["outcome"] = {}
        status = check_evidence(self.contract, self.receipt)
        self.assertEqual(status["status"], "hold")
        self.assertIn("unsupported_schema_version", status["issues"])
        self.assertIn("unknown_result_state", status["issues"])

    def test_duplicate_json_keys_fail(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "receipt.json"
            path.write_text('{"version": 1, "version": 2}', encoding="utf-8")
            with self.assertRaises(ValueError):
                read_object(path)


class DoctorTests(unittest.TestCase):
    def test_local_config_without_live_checks(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = root / "pack"
            project = root / "project"
            project.mkdir()
            subprocess.run(["git", "init", "-q", str(project)], check=True)
            for skill in SKILLS:
                path = package / "skills" / skill / "SKILL.md"
                path.parent.mkdir(parents=True)
                path.write_text("example", encoding="utf-8")
            self.assertEqual(doctor(project, package)["status"], "setup_needed")
            config = project / ".contextqa" / "factory.json"
            config.parent.mkdir()
            config.write_text(json.dumps({key: {} for key in CONFIG_OBJECTS}), encoding="utf-8")
            result = doctor(project, package)
            self.assertEqual(result["status"], "local_ready")
            self.assertEqual(result["live_checks"], "not_run")


if __name__ == "__main__":
    unittest.main()
