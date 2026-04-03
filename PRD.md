# Auth Doctor

## A development auth powertool

Goal: Create a browser extension that can investigate problems with website authentication and authorization artifacts.  This should be a multipurpose tool to aid in the analysis and debugging of websites in development, it should support cookie auth, local storage auth, passkeys if possible.  All avaialable artifacts should be simply revealed similarly to browser web developer tools but simplified and specialized for just authentication and authorization.

Desired Features:

- View Artifacts: expose all authentication and authorization artifacts in the browser to the end user
- Export Artifacts: auth artifacts should be exportable to local drives or cloud storage solutions
- Record Auth Session: a recording mode should be able to be turned on to track multi-step page load solutions and show every auth artifact and the timeline of actions
- Configuration: a persistent configuration should be available per website
- Headless: should be able to be installed in headless browsers like Chrome for Playwright

NOTE: This is a development tool so we don't need to modify the artifacts, just view, record and capture them for analysis.
