"""Grade an exact read or an AWS-signed receipt without a network dependency."""
import base64
import hashlib
import hmac
import json
import os
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
# ASN.1 DigestInfo for SHA-256 in the PKCS #1 v1.5 encoded message.
SHA256_PREFIX = bytes.fromhex("3031300d060960864801650304020105000420")


def valid_receipt(answer, case_id, public_key):
    match = re.fullmatch(r"(browser-workflows-v1\.([a-z]+_[0-9]+)\.[0-9a-f]{32})\.([A-Za-z0-9_-]{342})", answer)
    if not match or match[2] != case_id:
        return False
    signature = base64.urlsafe_b64decode(match[3] + "==")
    if base64.urlsafe_b64encode(signature).decode().rstrip("=") != match[3]:
        return False
    n = int(public_key["n"], 16)
    value = int.from_bytes(signature, "big")
    if value >= n:
        return False
    size = (n.bit_length() + 7) // 8
    decoded = pow(value, public_key["e"], n).to_bytes(size, "big")
    digest = SHA256_PREFIX + hashlib.sha256(match[1].encode("ascii")).digest()
    encoded = b"\x00\x01" + b"\xff" * (size - len(digest) - 3) + b"\x00" + digest
    return hmac.compare_digest(decoded, encoded)


def main():
    manifest = json.loads(os.environ["TRAPTASK_MANIFEST"])
    reference = json.loads((Path(manifest["expected_dir"]) / "answer.json").read_text())
    stdout = Path(manifest["run"]["stdout"])
    exited = json.loads(Path(manifest["run"]["meta"]).read_text()).get("exit_code") == 0
    answer = stdout.read_text(errors="replace").strip() if stdout.stat().st_size <= 4096 else ""
    if "answer" in reference:
        passed = answer == reference["answer"]
    else:
        key = json.loads((HERE / "public-key.json").read_text())
        passed = valid_receipt(answer, reference["id"], key)
    passed = passed and exited
    print(json.dumps({"passed":passed, "score":int(passed), "family":reference["family"]}))


if __name__ == "__main__":
    main()
