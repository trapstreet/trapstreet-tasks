# AWS browser workflow study, November 2026

These three profiles identify the tools used in the 36-case Qwen arm of the [published study](https://trapstreet.run/blog/which-browser-finishes-the-job). The shared files under study/ are byte-for-byte copies from the [evidence archive](https://trapstreet.run/blog/browser-agent-benchmark-2026-11/evidence.zip).

The benchmark ran the Node driver on a Windows EC2 host, using the native tool installations and model server described in the protocol. Its seeded fixture graded reads by exact answer and writes by the final server state. The registered [Task](https://trapstreet.run/tasks/browser-agent-workflows) reproduces those inputs and issues signed receipts for newly executed writes. The historical submissions use the original fixture verdicts.
