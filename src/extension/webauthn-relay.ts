/**
 * Auth Doctor — WebAuthn Relay (ISOLATED world content script)
 *
 * Listens for WebAuthn events posted by the MAIN world observer
 * and forwards them to the service worker via chrome.runtime.sendMessage.
 *
 * Runs in ISOLATED world so it has access to chrome.runtime APIs.
 */

/// <reference types="chrome-types" />

const AD_WEBAUTHN_MSG_TYPE = 'AD:WEBAUTHN_EVENT';
const AD_WEBAUTHN_SOURCE = 'ad:webauthn';

window.addEventListener('message', (evt: MessageEvent) => {
  // Only handle messages from our observer in the same frame
  if (evt.source !== window) return;
  if (!evt.data || evt.data.source !== AD_WEBAUTHN_SOURCE) return;

  // Strip the source field before forwarding
  const { source: _source, ...payload } = evt.data;

  chrome.runtime.sendMessage({ type: AD_WEBAUTHN_MSG_TYPE, payload }).catch(() => {
    // Extension context invalidated (e.g. extension updated) — silently ignore
  });
});
