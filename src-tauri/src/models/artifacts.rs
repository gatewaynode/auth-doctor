use serde::{Deserialize, Serialize};
use std::collections::HashMap;

// ---------------------------------------------------------------------------
// Cookie
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CookieArtifact {
    pub name: String,
    pub value: String,
    pub domain: String,
    pub path: String,
    pub secure: bool,
    pub http_only: bool,
    pub same_site: SameSitePolicy,
    pub expiration_date: Option<f64>,
    pub session: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SameSitePolicy {
    Strict,
    Lax,
    Unspecified,
    NoRestriction,
}

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageEntry {
    pub key: String,
    pub value: String,
    pub size: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageArtifact {
    pub local_storage: Vec<StorageEntry>,
    pub session_storage: Vec<StorageEntry>,
}

// ---------------------------------------------------------------------------
// Headers
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HeaderEntry {
    pub name: String,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HeaderCapture {
    pub id: String,
    pub url: String,
    pub method: String,
    pub tab_id: i32,
    pub timestamp: f64,
    pub direction: Direction,
    pub status_code: Option<u16>,
    pub headers: Vec<HeaderEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Direction {
    Request,
    Response,
}

// ---------------------------------------------------------------------------
// WebAuthn
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WebAuthnEventData {
    pub operation: WebAuthnOperation,
    pub rp_id: Option<String>,
    pub rp_name: Option<String>,
    pub user_name: Option<String>,
    pub user_display_name: Option<String>,
    pub algorithms: Option<Vec<i32>>,
    pub authenticator_attachment: Option<String>,
    pub resident_key: Option<String>,
    pub user_verification: Option<String>,
    pub attestation: Option<String>,
    pub allow_credentials_count: Option<u32>,
    pub extensions: Option<HashMap<String, serde_json::Value>>,
    pub timeout: Option<u64>,
    pub timestamp: f64,
    pub success: bool,
    pub error: Option<String>,
    pub credential_id: Option<String>,
    pub credential_type: Option<String>,
    pub result_attachment: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum WebAuthnOperation {
    Create,
    Get,
}

// ---------------------------------------------------------------------------
// Push payloads (extension -> desktop)
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArtifactPush {
    pub site_url: String,
    pub tab_id: i32,
    pub cookies: Vec<CookieArtifact>,
    pub storage: Option<StorageArtifact>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HeaderPush {
    pub site_url: String,
    pub captures: Vec<HeaderCapture>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WebAuthnPush {
    pub site_url: String,
    pub event: WebAuthnEventData,
}
