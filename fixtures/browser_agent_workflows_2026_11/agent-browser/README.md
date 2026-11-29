# agent-browser — AWS browser workflow study

This profile identifies the agent-browser 0.45.0 adapter exercised by Qwen3-4B-Instruct-2507-Q4_K_M on the Windows EC2 worker. The tool used Chromium 159.0.8154.6. The original driver selected this adapter with the argument `agent-browser`.

The [driver](../study/run.mjs) rotated the three tools across 36 seeded inputs. The [adapter](../study/adapters.mjs), [fixture and judge](../study/fixture.mjs), [model settings](../study/inference.mjs) and [protocol](../study/protocol.md) are copied from the original evidence archive. Use the [trial CSV](https://trapstreet.run/blog/browser-agent-benchmark-2026-11/trials.csv) to find this tool in the `study` arm.

The public Task was published after collection. Its write cases now return signed receipts. This archived run reports the state observed by the original fixture after each attempt.
