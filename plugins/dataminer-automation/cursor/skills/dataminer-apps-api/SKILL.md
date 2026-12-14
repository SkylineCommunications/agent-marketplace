---
name: dataminer-apps-api
description: Use for documented DataMiner Web Services and host capabilities in integrated apps.
argument-hint: Use for DataMiner-only API integrations with strict endpoint verification
license: LicenseRef-Skyline-Agent-Marketplace
user-invocable: true
metadata:
  updated: 2026-12-08
  version: 1.3
---

# DataMiner API Skill for integrated apps

Use this skill for integrated apps. For legacy `/public` apps, use `dataminer-apps-api-legacy`.

## Published iframe documentation

Open and read the relevant page before implementing or testing a host feature. Use the published contract for message formats, limits, and error handling. Check the linked documentation and web release notes for feature availability on the target web version and CU. If the contract or support cannot be verified, report the limitation instead of guessing or using the local preview as evidence.

- [DataMiner apps](https://aka.dataminer.services/dataminer-apps) and [iframe hosting](https://aka.dataminer.services/dataminer-apps-iframe-hosting): the hosting model, sign-in, and how apps communicate with DataMiner.
- [Retrieving DataMiner data](https://aka.dataminer.services/dataminer-apps-data): authenticated HTTP and WebSocket traffic through the host's network bridge.
- [URLs and navigation](https://aka.dataminer.services/dataminer-apps-navigation) and [app preferences](https://aka.dataminer.services/dataminer-apps-preferences): sync the app route, open pages, and store non-sensitive preferences through the host.
- [Header controls](https://aka.dataminer.services/dataminer-apps-header-controls) and the [web app header](https://aka.dataminer.services/dataminer-web-app-header-bar): add app actions to the header. For iframe styling and additional button types, see the [frame styling and button types release note](https://docs.dataminer.services/release-notes/Web_apps/Web_apps_Feature_Release_10.7/Web_apps_Feature_Release_10.7.2.html#dataminer-apps-frame-styling-and-header-button-types-id-47180).

## App implementation checklist

- Check the target's `/API/docs/http.json` and `/API/docs/ws.json` for each endpoint's exact path, method, payload, and response fields. Use root-relative API URLs and Web Services v1. Prefer `GetDOMDefinitions` or `GetDOMInstances` for direct DOM reads when documented on the target; use `dataminer-apps-discovery` only when you need to discover a GQI query.
- Use one shared host data client per app. Wait until it is ready before loading data. Never collect credentials, implement sign-in or sign-out, or fall back to direct connections. Handle host failures and failed API responses in the app; show an error and a retry where appropriate instead of redirecting.
- For live data, share the WebSocket across subscriptions. Check keep-alive behavior against the target's WebSocket API documentation. Bound waits, clean up pending work and timers, and restore active subscriptions after reconnecting. Reconcile the displayed data so updates missed during the disconnect don't leave it stale. Don't automatically replay writes.
- For a single-entry static build, put views and meaningful selections in the query string or hash rather than in paths that require a server rewrite. Restore them on initial load and Back/Forward, and keep DataMiner's address bar in sync. Add a history entry for page navigation, not for incidental selection or filter changes.
- Cover initial loading, failure and retry, live updates after reconnecting, and copied links and Back/Forward in the app's mocked browser tests where applicable.
