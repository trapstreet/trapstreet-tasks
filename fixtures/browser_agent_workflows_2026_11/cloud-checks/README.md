# Browser and model comparison

The [paired trial CSV](paired-model-trials.csv) contains the 12 identical workflow inputs executed by both decision models on all three browser tools. Each row retains the elapsed time, token counts and verdict from one archived attempt. The join uses the browser tool, workflow family and seed. There are 72 observations. [Original evidence](https://trapstreet.run/blog/browser-agent-benchmark-2026-11/evidence.zip) · [Full report](https://trapstreet.run/blog/browser-agent-benchmark-2026-11/report.pdf)

| Browser tool | Qwen3-4B-Instruct-2507 | Phi-4-mini-instruct |
| --- | ---: | ---: |
| ego-lite | 4/12 | 6/12 |
| agent-browser | 6/12 | 7/12 |
| Playwright MCP | 4/12 | 7/12 |

Both models ran through llama.cpp on Windows EC2. The cost column allocates the Frankfurt shared Windows m6i.4xlarge list rate of $1.656/hour to measured case time. The [official task](https://trapstreet.run/tasks/browser-agent-workflows?sort=cost&dir=desc) shows the separate 36-case Qwen results. [Per-case costs for those three runs](https://trapstreet.run/blog/browser-agent-benchmark-2026-11/cost-allocation.csv)

## Cloud qualification

The two CodeBuild specifications exercise a fresh localhost page inside an ephemeral Linux worker in eu-central-1. Each check opens the page, activates a button and reads the resulting confirmation through its browser interface. These checks cover installation and browser operations. No model makes a decision, and no qualification result contributes to the task leaderboard. Packages and browser builds are pinned in the specifications. [Worker observations](qualification.json)
