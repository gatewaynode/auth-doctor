import type { Message, MessageType } from './types.js';

/** Build a typed message for chrome.runtime.sendMessage */
export function createMessage<T>(type: MessageType, payload: T): Message<T> {
  return { type, payload };
}

/** Send a message to the service worker and await the response */
export function sendToBackground<T, R = unknown>(
  type: MessageType,
  payload: T,
): Promise<R> {
  return chrome.runtime.sendMessage(createMessage(type, payload));
}

/** Send a message to a content script in a specific tab */
export function sendToTab<T, R = unknown>(
  tabId: number,
  type: MessageType,
  payload: T,
): Promise<R> {
  return chrome.tabs.sendMessage(tabId, createMessage(type, payload));
}
