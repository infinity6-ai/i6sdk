import unittest
import sys
import os

# Import the snapshot script logic
import surface_snapshot

class TestSurfaceSnapshot(unittest.TestCase):
    def test_snapshot_matches_baseline(self):
        baseline_path = os.path.join(os.path.dirname(__file__), "surface_baseline.json")
        self.assertTrue(os.path.exists(baseline_path), "Baseline file must exist")
        
        with open(baseline_path, "r") as f:
            import json
            baseline = json.load(f)
            
        current = surface_snapshot.run_snapshot()
        current_json = json.loads(json.dumps(current))
        
        if current_json != baseline:
            import difflib
            diff = list(difflib.unified_diff(
                json.dumps(baseline, indent=2, sort_keys=True).splitlines(),
                json.dumps(current_json, indent=2, sort_keys=True).splitlines(),
                fromfile='baseline', tofile='current'
            ))
            self.fail("Surface snapshot does not match baseline:\n" + "\n".join(diff))

if __name__ == "__main__":
    unittest.main()
