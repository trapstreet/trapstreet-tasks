"""Aggregate the 36-case task. Missing cases earn no credit."""
import json
import os
from pathlib import Path


def main():
    rows = json.loads(os.environ["TRAPTASK_MANIFEST"])
    total = len(list((Path(__file__).resolve().parent / "expected").glob("*/answer.json")))
    successes = sum((row.get("metrics") or {}).get("passed") is True for row in rows)
    rate = successes / total
    print(json.dumps({"passed":successes == total, "pass_rate":rate, "score":rate,
                      "n_passed":successes, "n_total":total}))


if __name__ == "__main__":
    main()
