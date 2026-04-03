/**
 * Auth Doctor — WebAuthn Observer (MAIN world content script)
 *
 * Proxies navigator.credentials.create() and .get() to capture
 * WebAuthn/passkey activity metadata. Posts events to the ISOLATED
 * world relay via window.postMessage.
 *
 * IMPORTANT: This script runs in the page's MAIN world. It must be
 * fully self-contained — no $lib imports, no chrome.* APIs.
 */

const AD_WEBAUTHN_SOURCE = 'ad:webauthn';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Convert ArrayBuffer/Uint8Array to base64url string (for credential IDs) */
function adBufToBase64url(buf: ArrayBuffer | ArrayBufferLike): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Safely extract credential ID from a PublicKeyCredential result */
function adExtractCredentialId(cred: Credential | null): string | undefined {
  if (!cred || !('rawId' in cred)) return undefined;
  try {
    return adBufToBase64url((cred as PublicKeyCredential).rawId);
  } catch {
    return undefined;
  }
}

/** Sanitize create() options to metadata (no raw buffers) */
function adSanitizeCreateOptions(options?: CredentialCreationOptions): Partial<import('$lib/types.js').WebAuthnEventData> {
  const pk = options?.publicKey;
  if (!pk) return {};
  return {
    rpId: pk.rp?.id,
    rpName: pk.rp?.name,
    userName: pk.user?.name,
    userDisplayName: pk.user?.displayName,
    algorithms: pk.pubKeyCredParams?.map(p => p.alg),
    authenticatorAttachment: pk.authenticatorSelection?.authenticatorAttachment,
    residentKey: pk.authenticatorSelection?.residentKey,
    userVerification: pk.authenticatorSelection?.userVerification,
    attestation: pk.attestation,
    timeout: pk.timeout,
    extensions: pk.extensions ? { ...pk.extensions } : undefined,
  };
}

/** Sanitize get() options to metadata */
function adSanitizeGetOptions(options?: CredentialRequestOptions): Partial<import('$lib/types.js').WebAuthnEventData> {
  const pk = options?.publicKey;
  if (!pk) return {};
  return {
    rpId: pk.rpId,
    userVerification: pk.userVerification,
    allowCredentialsCount: pk.allowCredentials?.length,
    timeout: pk.timeout,
    extensions: pk.extensions ? { ...pk.extensions } : undefined,
  };
}

/** Post event to the ISOLATED world relay */
function adPostWebAuthnEvent(data: Record<string, unknown>): void {
  window.postMessage({ source: AD_WEBAUTHN_SOURCE, ...data }, '*');
}

// ---------------------------------------------------------------------------
// Proxy installation
// ---------------------------------------------------------------------------

function adInstallProxy(): void {
  // Guard: skip if navigator.credentials is unavailable (e.g. HTTP pages)
  if (typeof navigator === 'undefined' || !navigator.credentials) return;

  const adOrigCreate = navigator.credentials.create.bind(navigator.credentials);
  const adOrigGet = navigator.credentials.get.bind(navigator.credentials);

  // Proxy create()
  const adProxyCreate = async function (
    this: CredentialsContainer,
    options?: CredentialCreationOptions,
  ): Promise<Credential | null> {
    const meta = adSanitizeCreateOptions(options);
    try {
      const result = await adOrigCreate(options);
      adPostWebAuthnEvent({
        operation: 'create',
        ...meta,
        timestamp: Date.now(),
        success: true,
        credentialId: adExtractCredentialId(result),
        credentialType: result?.type,
        resultAttachment: (result as PublicKeyCredential)?.authenticatorAttachment ?? undefined,
      });
      return result;
    } catch (err) {
      adPostWebAuthnEvent({
        operation: 'create',
        ...meta,
        timestamp: Date.now(),
        success: false,
        error: String(err),
      });
      throw err;
    }
  };

  // Proxy get()
  const adProxyGet = async function (
    this: CredentialsContainer,
    options?: CredentialRequestOptions,
  ): Promise<Credential | null> {
    const meta = adSanitizeGetOptions(options);
    try {
      const result = await adOrigGet(options);
      adPostWebAuthnEvent({
        operation: 'get',
        ...meta,
        timestamp: Date.now(),
        success: true,
        credentialId: adExtractCredentialId(result),
        credentialType: result?.type,
        resultAttachment: (result as PublicKeyCredential)?.authenticatorAttachment ?? undefined,
      });
      return result;
    } catch (err) {
      adPostWebAuthnEvent({
        operation: 'get',
        ...meta,
        timestamp: Date.now(),
        success: false,
        error: String(err),
      });
      throw err;
    }
  };

  // Preserve function name/length to reduce detection surface
  Object.defineProperty(adProxyCreate, 'name', { value: 'create' });
  Object.defineProperty(adProxyCreate, 'length', { value: adOrigCreate.length });
  Object.defineProperty(adProxyGet, 'name', { value: 'get' });
  Object.defineProperty(adProxyGet, 'length', { value: adOrigGet.length });

  navigator.credentials.create = adProxyCreate;
  navigator.credentials.get = adProxyGet;
}

adInstallProxy();
