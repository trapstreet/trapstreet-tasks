import fs from "node:fs";
import {fileURLToPath} from "node:url";
import path from "node:path";
import {cases} from "./cases.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const origin = fs.readFileSync(new URL("./endpoint.txt", import.meta.url), "utf8").trim();
let yaml = "name: browser_agent_workflows\ndirs:\n  inputs: inputs/\n  expected: expected/\ncases:\n";
for (const [id, test] of Object.entries(cases)) {
  const read = Object.hasOwn(test, "answer");
  const instructions = read ? "Submit only the requested value." :
    "After the change is saved, submit only the complete receipt shown in the workspace.";
  const question = [test.prompt, "Open " + origin + "/case/" + id, instructions].join("\n\n") + "\n";
  for (const kind of ["inputs","expected"]) fs.mkdirSync(path.join(root,kind,id),{recursive:true});
  fs.writeFileSync(path.join(root,"inputs",id,"question.txt"),question);
  fs.writeFileSync(path.join(root,"expected",id,"answer.json"),JSON.stringify({id, family:test.family,
    ...(read ? {answer:test.answer} : {})})+"\n");
  yaml += "  - id: " + id + "\n    description: " + JSON.stringify(test.prompt) +
    "\n    tags: [" + test.family + ", " + (read ? "read" : "write") + "]\n";
}
yaml += "judge:\n  cmd: python3 judge.py\ngrader:\n  cmd: python3 grader.py\n";
const precheck = cases.extract_4231.answer;
yaml += "precheck:\n  case: extract_4231\n  answer: " + JSON.stringify(precheck) + "\n";
fs.writeFileSync(path.join(root,"traptask.yaml"), yaml);
