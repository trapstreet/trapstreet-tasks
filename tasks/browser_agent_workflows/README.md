# Browser agent workflows

Use a browser tool to complete 36 synthetic tasks on an AWS-hosted workbench. Each of the 12 workflows has three fixed inputs. Runs rank by the fraction of cases completed.

## Run a case

Open the workspace URL in the case's question. Each visit starts a fresh session that lasts one hour. Use the browser to read or change the requested record. For a read, submit only the requested value. For a write, submit the full completion receipt displayed after the server saves the requested change. The embedded partner form displays its receipt inside the frame.

The four reading workflows cover tracking references, inventory counts, invoice calculations and localized dates. The eight writing workflows cover tickets, stock reservations, calendar visits, signed-in handoffs, embedded forms, shadow DOM, delayed shipment lists and draft corrections.

## Scoring

Each case is worth one point. Reads use exact text after trimming surrounding whitespace. For writes the workbench checks the action and relevant field values in order and persists accepted transitions. Its signing key can issue a receipt for a completed session. The judge checks the signature and the case identifier offline. An incorrect submission can be corrected during the same session.

Use a fresh workspace and your own browser tool for every case. The public inputs are fixed and a receipt can be reused for the same case. Scores alone cannot attest to which tool or person operated a browser.

## Study and source

The [stock reservation article](https://trapstreet.run/blog/which-browser-finishes-the-job) follows case catalog_4275. The [full report](https://trapstreet.run/blog/browser-agent-benchmark-2026-11/report.pdf) and [original trial records](https://trapstreet.run/blog/browser-agent-benchmark-2026-11/trials.csv) include separate scripted controls, public documents, a second decision model and MiniWoB++. The 36 cases here reproduce the paired Qwen workflow inputs. Historical measurements remain in the report. The public task adds a receipt submission step to support independent grading.
