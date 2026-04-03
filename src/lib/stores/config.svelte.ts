import { MSG } from '$lib/types.js';
import type { AdConfig } from '$lib/types.js';
import { sendToBackground } from '$lib/messages.js';

const AD_EMPTY_CONFIG: AdConfig = {
  ignoreDomains: [],
  customHeaders: [],
  autoRecordDomains: [],
};

/** Reactive config store using Svelte 5 runes */
function createConfigStore() {
  let config = $state<AdConfig>({ ...AD_EMPTY_CONFIG });
  let loading = $state(false);

  async function load() {
    loading = true;
    const cfg = await sendToBackground<Record<string, never>, AdConfig>(MSG.GET_CONFIG, {});
    config = cfg;
    loading = false;
  }

  async function save() {
    await sendToBackground<AdConfig, { ok: boolean }>(MSG.SAVE_CONFIG, config);
  }

  function addIgnoreDomain(domain: string) {
    const d = domain.trim().toLowerCase();
    if (!d || config.ignoreDomains.includes(d)) return;
    config = { ...config, ignoreDomains: [...config.ignoreDomains, d] };
    save();
  }

  function removeIgnoreDomain(domain: string) {
    config = { ...config, ignoreDomains: config.ignoreDomains.filter(d => d !== domain) };
    save();
  }

  function addCustomHeader(header: string) {
    const h = header.trim().toLowerCase();
    if (!h || config.customHeaders.includes(h)) return;
    config = { ...config, customHeaders: [...config.customHeaders, h] };
    save();
  }

  function removeCustomHeader(header: string) {
    config = { ...config, customHeaders: config.customHeaders.filter(h => h !== header) };
    save();
  }

  function addAutoRecordDomain(domain: string) {
    const d = domain.trim().toLowerCase();
    if (!d || config.autoRecordDomains.includes(d)) return;
    config = { ...config, autoRecordDomains: [...config.autoRecordDomains, d] };
    save();
  }

  function removeAutoRecordDomain(domain: string) {
    config = { ...config, autoRecordDomains: config.autoRecordDomains.filter(d => d !== domain) };
    save();
  }

  return {
    get ignoreDomains() { return config.ignoreDomains; },
    get customHeaders() { return config.customHeaders; },
    get autoRecordDomains() { return config.autoRecordDomains; },
    get loading() { return loading; },
    load,
    addIgnoreDomain,
    removeIgnoreDomain,
    addCustomHeader,
    removeCustomHeader,
    addAutoRecordDomain,
    removeAutoRecordDomain,
  };
}

export const config = createConfigStore();
