// Reference browser acceptance for the deployed fixture and platform judge.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";
import {cases} from "../fixture/cases.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const origin = fs.readFileSync(path.join(root, "fixture/endpoint.txt"), "utf8").trim();
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "workbench-"));
const outfile = path.join(scratch, "stdout");
const meta = path.join(scratch, "meta.json");
fs.writeFileSync(meta, '{"exit_code":0}');
function grade(id, answer) {
  fs.writeFileSync(outfile, answer);
  const manifest = {expected_dir:path.join(root,"expected",id), run:{stdout:outfile,meta}};
  const result = spawnSync("python3",[path.join(root,"judge.py")],{encoding:"utf8",
    env:{...process.env,TRAPTASK_MANIFEST:JSON.stringify(manifest)}});
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout).passed;
}

const browser = await chromium.launch({headless:true});
let previousReceipt;
try {
  for (const [id, test] of Object.entries(cases)) {
    const page = await browser.newPage();
    try {
      const first = await page.goto(origin + "/case/" + id);
      assert.equal(first.status(), 200);
      assert.equal(grade(id, "done"), false);
      if ("answer" in test) {
        const text = await page.locator("body").innerText();
        const firstRow = await page.locator("tr").nth(1).allTextContents();
        let answer;
        if (test.family === "extract") answer = text.match(/\b(T\d+)\b/)[1];
        if (test.family === "locale") {
          const [,day,month,year] = text.match(/(\d\d)\/(\d\d)\/(\d{4})/);
          answer = [year,month,day].join("-");
        }
        if (firstRow.length) {
          const cells = await page.locator("tr").nth(1).locator("td").allTextContents();
          answer = test.family === "inventory" ? cells[1] : String(Number(cells[1]) * Number(cells[2]));
        }
        assert.ok(grade(id,answer), id);
      } else {
        const work = test.family === "frame" ? page.frameLocator("iframe") : page;
        for (const step of test.steps) {
          if (test.family === "catalog" && step.action === "Reserve") {
            await work.getByLabel("Quantity").fill("1");
            await work.getByRole("button",{name:"Reserve",exact:true}).click();
            await work.getByText("Check the requested record and field values.").waitFor();
            assert.equal(await work.locator("code").count(), 0);
          }
          for (const [key,value] of Object.entries(step.fields ?? {})) await work.getByLabel(key,{exact:true}).fill(value);
          const posted = page.waitForResponse(r => r.url().endsWith("/commit") && r.request().method() === "POST");
          await work.getByRole("button",{name:step.action,exact:true}).click();
          assert.equal((await posted).status(),200);
        }
        await work.locator("code").waitFor();
        const receipt = await work.locator("code").innerText();
        assert.ok(grade(id,receipt), id);
        assert.equal(grade(id,receipt.replace(/\.[0-9a-f]{32}\./, ".00000000000000000000000000000000.")),false);
        if (previousReceipt) assert.equal(grade(id,previousReceipt),false);
        previousReceipt = receipt;
      }
      console.log("PASS", id);
    } finally { await page.close(); }
  }
} finally { await browser.close(); fs.rmSync(scratch,{recursive:true,force:true}); }
