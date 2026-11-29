# Comparing browser tools for AI agents

## Deployment and scope

All tool execution, model inference, page hosting, grading, and numerical aggregation take place on an isolated Windows Server 2022 EC2 instance (m6i.4xlarge, eu-central-1). There is no inbound public application endpoint. The client computer sends AWS commands and receives delivery artifacts. Windows builds of ego lite 0.6.3.17, agent-browser 0.45.0, and Playwright MCP 0.0.86 use their native CLI or MCP interface. Citro ships Chromium 156.0.8078.96. The other two tools use the same Chromium 159.0.8154.6 executable. The ego browser stays open, each task gets a new task space, and the other tools use fresh named sessions or isolated contexts. Timings include session creation. Process restart and authentication time are separate deployment conditions.

## Planned workload

| Arm | Cases per tool | Source and outcome |
| --- | ---: | --- |
| Programmed control | 36 | 12 first-party workflow families, three seeded variants. Verify source observations for read tasks and final server state for actions. |
| Autonomous workflows | 36 | The same 12 families using fresh seeds. Qwen3-4B-Instruct-2507 chooses actions from native browser snapshots. Score exact answers or server state. |
| Model sensitivity | 12 | Microsoft Phi-4-mini-instruct on the first autonomous seed from each family. Use the same prompts and grading. |
| Live public pages | 8 | Two distinct read questions on each of four independently maintained sites, covering document metadata, a table, and technical prose. The exact answer must appear in the observation window and match the model response. |
| Published interactive tasks | 24 | Twelve MiniWoB++ tasks, two seeds per task. Strict success requires the suite's own raw reward of one. |

The program rotates tool order by family and seed and executes timed cases serially. Upstream source preparations used the worker during part of the programmed calibration/control period. Browser execution can include background browser housekeeping, endpoint variability, and cold start. Distinguish elapsed time, successful-task latency, token counts, and completion. The public-page arm requests the full document tree where the interface provides that option, then uses one bounded observation and one inference call. It tests readback with that budget.

## Measurement rules

The first-party tasks cover extraction, inventory lookup, invoice arithmetic, localized dates, ticket creation, reservations, calendar entry, a synthetic signed-in workspace, embedded forms, shadow DOM, delayed rendering, and a draft correction. For each paired test the three tools get the same prompt and initial state. Keep the model and its generation settings fixed within a comparison. Inference uses llama.cpp b12780 with Q4_K_M weights, CPU, eight inference threads, a 4,096-token context, greedy generation, seed 42, and up to 140 generated tokens per decision. Autonomous workflow cases allow up to ten actions. Inspect observations through a 10,500-character window. Log errors and wrong submissions. Exclude setup and separately stored calibration trials from formal outcomes. Retain timeouts and failed attempts. The first-party state grader accepts a correctly committed operation even if the model's final acknowledgment is missing.

The published interactive suite uses the Farama Foundation's MiniWoB++ revision d7bbc173878917316fb368cf4b5b59fb351bfdd7. Select text-observable clicking, editing, selection, navigation, arithmetic and inbox tasks. See the task list in miniwob.mjs. Use the upstream generator and terminal reward; the fixture wrapper supplies the seed, starts the episode, collects the visible instruction, and records the reward. Common limits are 60 seconds of upstream episode time and eight model actions. Preserve partial rewards and missing terminal rewards separately. These settings measure the named subset with a CPU model. Published full-suite scores may use different time limits, action spaces and models.

## Analysis

Report denominators and counts for each arm. Compare median and tail elapsed time on the same successful tasks. Show all-attempt latency separately. The paired, family-cluster bootstrap resamples complete workflow families or upstream tasks; for live documents it resamples source sites. It uses 4,000 draws. Intervals express within-suite uncertainty. Small numbers of sites and task templates limit extrapolation. Unmatched instructions, missing host results, and transport failures are reported. Native snapshots, action traces, model identities, versions, and raw grading records accompany the study where redistribution is appropriate. Public pages are represented by the source address and a hash instead of redistributing their text.

## Sources

- [MiniWoB++ source](https://github.com/Farama-Foundation/miniwob-plusplus/tree/d7bbc173878917316fb368cf4b5b59fb351bfdd7)
- [PEP 20](https://peps.python.org/pep-0020/), [IANA reserved domains](https://www.iana.org/domains/reserved), [SQLite guidance](https://sqlite.org/whentouse.html), [RFC 9110](https://www.rfc-editor.org/info/rfc9110/)
- [Qwen weights](https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/tree/a06e946bb6b655725eafa393f4a9745d460374c9), [Phi weights](https://huggingface.co/unsloth/Phi-4-mini-instruct-GGUF/tree/78eb92a46fc37e6b524df991ed9aca9bc6aa7b80)

## Exploratory follow-up

Two original public runs on the long RFC document failed while capturing ego lite’s full-page snapshot. Repeat both RFC questions on all three tools with a 60-second native command budget instead of 20 seconds. Hold the observation window and inference settings constant and keep these follow-up records outside the five primary arms. The follow-up was selected after reviewing the first pass.

## Reproduction on a new AWS worker

Use an empty working directory on Windows Server. The original directory was C:\TrapstreetBench. Extract the evidence archive elsewhere and copy the study scripts, package.json and package-lock.json into the new directory. Raw .ndjson files are resume checkpoints. A clean reproduction starts with no checkpoint files.

Install Node 22.16.0, run npm ci and install the Playwright distribution's matching Chromium in the working directory's browsers folder. Install the signed Windows ego lite release listed in host.json and finish its normal onboarding in a disposable profile. Confirm the installed versions against the manifest, since a vendor download may advance. Extract the pinned MiniWoB++ GitHub source archive inside upstream/ and keep its revision-suffixed directory name. Obtain the two pinned GGUF files from the Sources section and check their SHA-256 hashes against host.json. Use llama.cpp release b12780. Start the two inference servers in separate cloud shells. The timing trials run sequentially.

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $PWD 'browsers'
npm ci
.\node_modules\.bin\playwright.cmd install chromium

# Run each server in a separate cloud shell.
llama-server -m qwen.gguf --host 127.0.0.1 --port 8891 -t 8 -c 4096 -np 1
llama-server -m phi.gguf --host 127.0.0.1 --port 8890 -t 8 -c 4096 -np 1
```

```powershell
node control.mjs 3 control
node run.mjs study ego-lite,agent-browser,playwright-mcp 3
node external.mjs
$env:BENCH_MODEL = 'phi'
node run.mjs alt ego-lite,agent-browser,playwright-mcp 1
Remove-Item Env:BENCH_MODEL
node miniwob.mjs
node summarize.mjs
node external.mjs extended-rfc
```

The original Qwen workflow process used port 8889. The later worker service served the identical file on port 8891, which is the port used by the delivered scripts. The optional public-page follow-up writes external-extended.ndjson. Each scored arm writes one NDJSON file with a key for every tool, task and seed. summary.json contains counts, matched timings, model tokens, uncertainty intervals and paired model results. Trial time excludes browser teardown. The raw data preserves teardown errors.
