---
name: dataminer-apps-debug
description: 'Director for the Debug phase of a DataMiner app. Use when a request is classified as BUG in Intake, or when the app fails on the live DataMiner system in Publish: reproduce the problem on the live app with evidence, find the cause, then hand the fix over to Build.'
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# Debug

Reproduce the problem with evidence and find its cause before changing any code. Use the DataMiner version from Intake. Do these steps in order, and only perform a step if the current scenario is listed in its title.

You get here in two ways:

- **From Intake:** the request is classified as **BUG**.
- **From Publish Step 7:** the app failed on the live DataMiner system. Treat the request as **BUG** from here on, whatever its original scenario.

## Step 1 — Open the live app - BUG

Open the app on the DataMiner system with the `dataminer-apps-inspect` skill. Ask the user for the host if you don't know it, and open the live app in the shared browser.

Use Inspect to check the project setup when source is available.

- **Integrated app:** open the app through DataMiner (for example from its landing page or its app link).
- **Legacy `/public` app:** open it through `/auth/?url=%2Fpublic%2F{BuildFolderName}%2Findex.html`.

## Step 2 — Reproduce and collect evidence - BUG

Reproduce the problem with the `dataminer-apps-inspect` skill and collect evidence from the console, network requests and WebSocket frames.

- Find the cause yourself before asking the user.
- If you can't reproduce the problem, ask the user for the exact steps, the data involved and what they expected to see.
- Write down the cause and the evidence that shows it.

## Step 3 — Route to the next phase - BUG

Fix the problem in Build: `dataminer-apps-build`. Pass on the cause, evidence, and project setup from Inspect. Verification happens in Build's Verify step, and Publish adds a regression test.
