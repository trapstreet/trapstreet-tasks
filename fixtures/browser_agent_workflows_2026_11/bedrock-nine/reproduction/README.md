# Reproducing the Stockholm runs

The 27 native reports point to solver commit `667fc0abd7523184664f3d88a7f5edfa646eeca6` in this repository. The independent task checkout uses commit `016417a335954257a333ed776e42eaf71ecb71ea`. The EC2 m6i.2xlarge in Frankfurt used Windows Server 2022 (10.0.20348), Node 22.16.0, Python 3.13.5 and Trapstreet CLI commit `7729f718a9c660cf5a20677de495453d4528dcc0`. Three lanes ran concurrently, one per tool. Within each lane, each model completed all 36 cases in task order.

Place the clean solver checkout at `C:\trapbench\src` and the task checkout at `C:\trapbench\task`. Copy the two npm files from this folder to `C:\trapbench`, run `npm ci` there and install Chromium with `PLAYWRIGHT_BROWSERS_PATH` set to `C:\trapbench\browsers`. The study used Chrome for Testing 159.0.8154.6, agent-browser 0.45.0, Playwright MCP 0.0.86 and the stock signed Windows release of ego-lite 0.6.4.22. Complete the standard ego first-run screens on the test machine. The task judge and grader invoke `python3`; that command must resolve to the installed Python.

Set `BROWSER_RUNTIME_DIR=C:\trapbench`. Start the pinned `gateway.mjs` with a worker role that can call the nine models on Bedrock Mantle in eu-north-1. Set `OPENAI_BASE_URL=http://127.0.0.1:17993`. The CLI identifies this protocol as OpenAI-compatible. Each observed model response came from the signed Bedrock endpoint. Copy the pinned `stockholm-prices.json` to a working file, set its `fetched_at` property to the current Unix timestamp, and point `TRAP_PRICING_CACHE` at that file. Keep the original price snapshot for comparison.

On the test machine, `tp-windows.py` invokes the pinned CLI with a Windows-compatible timestamp in its workspace directory name. The upstream CLI uses colons in the directory name. The wrapper changes only that name. The solution, judge, grader, usage proxy and native report writer are the upstream code. From the runtime directory, run the following with the profile path of interest.

```powershell
python tp-windows.py run C:\trapbench\src\fixtures\browser_agent_workflows_2026_11\bedrock-nine\deepseek_ego-lite --workspace C:\trapbench\work --cost --no-live --no-site-grading --output json
```

Each case retains its official score and a private `trial.json` with snapshot, actions and metered model responses. Use the official `tp submit` command on the resulting native report to publish a new run. The study verified reported calls, tokens and cost for every case against the retained trace. The public CSV includes its SHA-256 digest. Write answers contain reusable signed receipts and stay private.
