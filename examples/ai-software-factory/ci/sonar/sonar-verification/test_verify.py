import unittest
from urllib.parse import urlsplit

import demo
from verify import fixed, selection, verify


class VerificationTests(unittest.TestCase):
    def run_gate(self, shipment=None, api=demo.provider):
        return verify(demo.POLICY, demo.PR, demo.HEAD, [demo.KEY],
                      demo.receipt(False) if shipment is None else shipment, api)

    def test_repaired_candidate(self):
        report = self.run_gate()
        self.assertEqual(report["decision"], "GO")
        self.assertEqual(report["selection"]["added_cases"], [101])
        self.assertEqual(report["findings"][demo.KEY], "fixed")

    def test_label_regression_with_green_provider_checks(self):
        report = self.run_gate(demo.receipt(True))
        self.assertEqual(report["decision"], "NO-GO")
        self.assertEqual(report["ship_results"]["101"]["verdict"], "FAILED")

    def test_missing_added_case(self):
        shipment = demo.receipt(False)
        del shipment["latest"]["101"]
        self.assertEqual(self.run_gate(shipment)["decision"], "NO-GO")

    def test_wrong_scope_in_receipt(self):
        for field, value in (("mode", "local"), ("repo", "other/repo"), ("pr", 8),
                             ("head", "b" * 40), ("environment_id", 6)):
            with self.subTest(field=field):
                shipment = demo.receipt(False)
                shipment[field] = value
                self.assertEqual(self.run_gate(shipment)["decision"], "NO-GO")

    def test_partial_impact(self):
        shipment = demo.receipt(False)
        shipment["impact"]["partial"] = True
        self.assertEqual(self.run_gate(shipment)["decision"], "NO-GO")

    def test_different_ship_installation_receipt(self):
        shipment = demo.receipt(False)
        shipment["impact"]["id"] = "another"
        self.assertEqual(self.run_gate(shipment)["decision"], "NO-GO")

    def test_corrupt_or_stale_steps(self):
        for field, value in (("head", "f" * 40), ("verified_build", "false"), ("failed_steps", False),
                             ("incomplete_steps", 1), ("passed_steps", -1)):
            with self.subTest(field=field):
                shipment = demo.receipt(False)
                shipment["latest"]["101"][field] = value
                self.assertEqual(self.run_gate(shipment)["decision"], "NO-GO")

    def test_unmapped_finding(self):
        with self.assertRaises(ValueError):
            selection(demo.POLICY, ["new-key"], [101])

    def test_sonar_statuses(self):
        for change in ({"issueStatus": "ACCEPTED"}, {"key": "different"}, {"component": "other"},
                       {"project": "other"}, {"rule": "other"}, {"issueStatus": "OPEN"}):
            with self.subTest(change=change):
                response = demo.provider("https://sonarcloud.io/api/issues/search", "")
                response["issues"][0].update(change)
                self.assertFalse(fixed(demo.POLICY, demo.KEY, response))
        self.assertFalse(fixed(demo.POLICY, demo.KEY, {"issues": []}))

    def test_outdated_pr(self):
        def api(url, name):
            if urlsplit(url).path.endswith("/pulls/7"):
                return {"head": {"sha": "b" * 40}}
            return demo.provider(url, name)
        self.assertEqual(self.run_gate(api=api)["decision"], "NO-GO")

    def test_provider_errors(self):
        def unavailable(url, name):
            raise OSError("offline")
        self.assertEqual(self.run_gate(api=unavailable)["decision"], "NO-GO")

    def test_wrong_or_unfinished_provider_check(self):
        for change in ({"app": {"id": 123}}, {"status": "in_progress"}, {"conclusion": "cancelled"},
                       {"details_url": "https://sonarcloud.io/dashboard?id=other&pullRequest=7"},
                       {"pull_requests": []}):
            with self.subTest(change=change):
                def api(url, name):
                    data = demo.provider(url, name)
                    if "app_id=9001" in url:
                        data["check_runs"][0].update(change)
                    return data
                self.assertEqual(self.run_gate(api=api)["decision"], "NO-GO")

    def test_provider_replacement_during_verification(self):
        calls = []
        def api(url, name):
            data = demo.provider(url, name)
            if "app_id=9001" in url:
                calls.append(1)
                data["check_runs"][0]["id"] = len(calls)
            return data
        self.assertEqual(self.run_gate(api=api)["decision"], "NO-GO")


if __name__ == "__main__":
    unittest.main()
