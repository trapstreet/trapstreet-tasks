"""Synthetic workbench HTTP API. The deployment embeds CASES above this module."""
import base64
import json
import os
import re
import time
import uuid

import boto3
from botocore.exceptions import ClientError

TABLE = boto3.resource("dynamodb").Table(os.environ["SESSIONS"])
KMS = boto3.client("kms")
PAGE = """<!doctype html><html lang="en"><meta charset="utf-8"><title>Demo workbench</title>
<h1>Demo workspace</h1>"""
CLICK = """<output aria-live="polite"></output><script>
document.addEventListener("click", async event => {
  const el = event.composedPath().find(x => x.dataset?.name);
  if (!el || el.disabled) return;
  el.disabled = true;
  try {
    const fields = Object.fromEntries([...el.getRootNode().querySelectorAll("input")]
      .map(x => [x.getAttribute("aria-label"),x.value]));
    const r = await fetch("commit", {method:"POST", body:JSON.stringify({action:el.dataset.name,fields})});
    if (r.ok) location.reload();
    else document.querySelector("output").textContent = "Check the requested record and field values.";
  } finally { el.disabled = false; }
});
</script></html>"""


def response(status, body="", content_type="text/plain", **headers):
    return {"statusCode":status, "headers":{"content-type":content_type+"; charset=utf-8",
            "cache-control":"no-store","x-content-type-options":"nosniff",
            "referrer-policy":"no-referrer", **headers}, "body":body}


def receipt(case_id, session_id):
    payload = f"browser-workflows-v1.{case_id}.{session_id}"
    sig = KMS.sign(KeyId=os.environ["SIGNING_KEY"], Message=payload.encode("ascii"),
                   MessageType="RAW", SigningAlgorithm="RSASSA_PKCS1_V1_5_SHA_256")["Signature"]
    return payload + "." + base64.urlsafe_b64encode(sig).decode().rstrip("=")


def handler(event, context):
    method = event["requestContext"]["http"]["method"]
    path = event.get("rawPath", "")
    entry = re.fullmatch(r"/case/([a-z]+_[0-9]+)", path)
    if entry and method == "GET" and entry[1] in CASES:
        sid = uuid.uuid4().hex
        TABLE.put_item(Item={"sid":sid, "case_id":entry[1], "step":0,
                            "expires":int(time.time())+3600})
        return response(302, Location=f"/s/{sid}/work")
    match = re.fullmatch(r"/s/([a-f0-9]{32})/(work|embedded|commit)", path)
    if not match:
        return response(404, "Unknown case or workspace")
    sid, route = match.groups()
    row = TABLE.get_item(Key={"sid":sid}, ConsistentRead=True).get("Item")
    if not row or row["expires"] <= time.time():
        return response(410, "Workspace expired. Reopen the case link.")
    case_id, step = row["case_id"], int(row["step"])
    case = CASES[case_id]
    family, steps = case["family"], case["steps"]
    if family == "handoff" and f"demo={sid}" not in event.get("cookies", []):
        if method != "GET":
            return response(403, "Open the signed-in workspace first")
        reply = response(302, Location=f"/s/{sid}/work")
        reply["cookies"] = [f"demo={sid}; Path=/s/{sid}/; Secure; HttpOnly; SameSite=Strict"]
        return reply
    if route == "commit" and method == "POST":
        raw = event.get("body") or ""
        if len(raw) > 4096:
            return response(413)
        try:
            record = json.loads(base64.b64decode(raw) if event.get("isBase64Encoded") else raw)
        except (ValueError, UnicodeError):
            return response(400)
        if step >= len(steps) or not isinstance(record,dict):
            return response(409)
        expected = steps[step]
        fields = record.get("fields") or {}
        if (record.get("action") != expected["action"] or not isinstance(fields,dict)
            or any(fields.get(k) != v for k,v in expected.get("fields",{}).items())):
            return response(422, "Requested record or fields do not match")
        try:
            TABLE.update_item(Key={"sid":sid}, UpdateExpression="SET #s = :next",
                ConditionExpression="#s = :old AND expires > :now", ExpressionAttributeNames={"#s":"step"},
                ExpressionAttributeValues={":next":step+1, ":old":step, ":now":int(time.time())})
        except ClientError as exc:
            if exc.response["Error"]["Code"] == "ConditionalCheckFailedException":
                return response(409)
            raise
        return response(200, '{"ok":true}', "application/json")
    if method != "GET" or route == "commit":
        return response(405)
    if "answer" in case:
        body = case["html"]
    elif step == len(steps):
        body = "<p>Saved successfully.</p><p>Completion receipt</p><code>" + receipt(case_id,sid) + "</code>"
    else:
        body = case["pages"][step]
        if family == "frame" and route != "embedded":
            body = '<iframe title="Partner form" src="embedded"></iframe>'
        if family == "shadow":
            body = '<div id="widget"></div><script>document.querySelector("#widget").attachShadow({mode:"open"}).innerHTML='+json.dumps(body)+'</script>'
        if family == "dynamic" and step == 1:
            body = '<main id="pending">Loading…</main><script>setTimeout(()=>document.querySelector("#pending").innerHTML='+json.dumps(body)+',350)</script>'
    return response(200, PAGE+body+CLICK, "text/html")
