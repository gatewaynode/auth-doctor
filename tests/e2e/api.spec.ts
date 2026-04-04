import { test, expect } from './fixtures';

test.describe('AuthDoctor API', () => {
  test('api.html loads and exposes window.AuthDoctor', async ({ apiPage }) => {
    const hasApi = await apiPage.evaluate(() => typeof window.AuthDoctor === 'object');
    expect(hasApi).toBe(true);
  });

  test('AuthDoctor exposes expected methods', async ({ apiPage }) => {
    const methods = await apiPage.evaluate(() => {
      const ad = window.AuthDoctor;
      return {
        getCookies: typeof ad.getCookies,
        getStorage: typeof ad.getStorage,
        getHeaders: typeof ad.getHeaders,
        getTabInfo: typeof ad.getTabInfo,
        requestHeaderPermission: typeof ad.requestHeaderPermission,
        startRecording: typeof ad.startRecording,
        stopRecording: typeof ad.stopRecording,
        getRecordingState: typeof ad.getRecordingState,
        getSessions: typeof ad.getSessions,
        getSession: typeof ad.getSession,
        deleteSession: typeof ad.deleteSession,
        getConfig: typeof ad.getConfig,
        saveConfig: typeof ad.saveConfig,
        connectLive: typeof ad.connectLive,
      };
    });

    for (const [name, type] of Object.entries(methods)) {
      expect(type, `${name} should be a function`).toBe('function');
    }
  });

  test('AuthDoctor exposes MSG and LIVE constants', async ({ apiPage }) => {
    const constants = await apiPage.evaluate(() => ({
      hasMSG: typeof window.AuthDoctor.MSG === 'object',
      hasLIVE: typeof window.AuthDoctor.LIVE === 'object',
      getCookiesMsg: window.AuthDoctor.MSG.GET_COOKIES,
      headerCapturedLive: window.AuthDoctor.LIVE.HEADER_CAPTURED,
    }));

    expect(constants.hasMSG).toBe(true);
    expect(constants.hasLIVE).toBe(true);
    expect(constants.getCookiesMsg).toBe('AD:GET_COOKIES');
    expect(constants.headerCapturedLive).toBe('AD:HEADER_CAPTURED');
  });

  test('getCookies returns an array for a URL', async ({ apiPage }) => {
    const cookies = await apiPage.evaluate(
      () => window.AuthDoctor.getCookies('https://example.com'),
    );
    expect(Array.isArray(cookies)).toBe(true);
  });

  test('getRecordingState returns idle when nothing is recording', async ({ apiPage }) => {
    const result = await apiPage.evaluate(() => window.AuthDoctor.getRecordingState());
    expect(result.state).toBe('idle');
  });

  test('getSessions returns an array', async ({ apiPage }) => {
    const sessions = await apiPage.evaluate(() => window.AuthDoctor.getSessions());
    expect(Array.isArray(sessions)).toBe(true);
  });

  test('getConfig returns config with expected shape', async ({ apiPage }) => {
    const config = await apiPage.evaluate(() => window.AuthDoctor.getConfig());
    expect(config).toHaveProperty('ignoreDomains');
    expect(config).toHaveProperty('customHeaders');
    expect(config).toHaveProperty('autoRecordDomains');
    expect(Array.isArray(config.ignoreDomains)).toBe(true);
  });

  test('saveConfig round-trips config changes', async ({ apiPage }) => {
    const original = await apiPage.evaluate(() => window.AuthDoctor.getConfig());

    const modified = {
      ...original,
      customHeaders: [...original.customHeaders, 'X-Test-Header'],
    };
    await apiPage.evaluate((cfg) => window.AuthDoctor.saveConfig(cfg), modified);

    const saved = await apiPage.evaluate(() => window.AuthDoctor.getConfig());
    expect(saved.customHeaders).toContain('X-Test-Header');

    // Restore original
    await apiPage.evaluate((cfg) => window.AuthDoctor.saveConfig(cfg), original);
  });

  test('recording lifecycle: start, check state, stop', async ({ apiPage }) => {
    // Use a synthetic tabId — the recording engine doesn't validate tab existence,
    // it just stores the tabId as metadata on the session
    const tabId = 99999;
    const url = 'https://test.example.com/';

    // Start recording
    const startResult = await apiPage.evaluate(
      ({ tabId, url }) => window.AuthDoctor.startRecording(tabId, url),
      { tabId, url },
    );
    expect(startResult.ok).toBe(true);
    expect(startResult.state).toBe('recording');

    // Check state
    const state = await apiPage.evaluate(() => window.AuthDoctor.getRecordingState());
    expect(state.state).toBe('recording');

    // Stop recording
    const stopResult = await apiPage.evaluate(() => window.AuthDoctor.stopRecording());
    expect(stopResult.ok).toBe(true);
    expect(stopResult.meta).toBeTruthy();

    // Verify session was saved
    const sessions = await apiPage.evaluate(() => window.AuthDoctor.getSessions());
    expect(sessions.length).toBeGreaterThan(0);

    // Verify session metadata
    const session = sessions.find(
      (s: { url: string }) => s.url === url,
    );
    expect(session).toBeTruthy();
    expect(session.tabId).toBe(tabId);

    // Clean up: delete the session
    if (stopResult.meta) {
      await apiPage.evaluate(
        (id) => window.AuthDoctor.deleteSession(id),
        stopResult.meta.id,
      );
    }
  });
});
