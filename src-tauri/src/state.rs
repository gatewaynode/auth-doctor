use crate::models::{CookieArtifact, HeaderCapture, StorageArtifact, WebAuthnEventData};
use rand::Rng;
use serde::Serialize;
use std::collections::HashMap;
use std::sync::RwLock;
use std::time::Instant;

pub struct AppState {
    pub sites: RwLock<HashMap<String, SiteData>>,
    pub connection_token: String,
    pub port: RwLock<u16>,
}

impl AppState {
    pub fn new(default_port: u16) -> Self {
        Self {
            sites: RwLock::new(HashMap::new()),
            connection_token: generate_token(),
            port: RwLock::new(default_port),
        }
    }

    /// Get or create a SiteData entry, returning a mutable reference via the write lock.
    pub fn with_site<F, R>(&self, site_url: &str, f: F) -> R
    where
        F: FnOnce(&mut SiteData) -> R,
    {
        let mut sites = self.sites.write().unwrap();
        let site = sites.entry(site_url.to_string()).or_insert_with(|| SiteData {
            url: site_url.to_string(),
            cookies: Vec::new(),
            storage: None,
            headers: Vec::new(),
            webauthn_events: Vec::new(),
            last_updated: Instant::now(),
        });
        site.last_updated = Instant::now();
        f(site)
    }
}

pub struct SiteData {
    pub url: String,
    pub cookies: Vec<CookieArtifact>,
    pub storage: Option<StorageArtifact>,
    pub headers: Vec<HeaderCapture>,
    pub webauthn_events: Vec<WebAuthnEventData>,
    pub last_updated: Instant,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SiteSummary {
    pub url: String,
    pub cookie_count: usize,
    pub header_count: usize,
    pub webauthn_count: usize,
    pub has_storage: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectionInfo {
    pub token: String,
    pub port: u16,
}

fn generate_token() -> String {
    let mut rng = rand::thread_rng();
    (0..32).map(|_| format!("{:02x}", rng.gen::<u8>())).collect::<String>()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn token_is_64_hex_chars() {
        let token = generate_token();
        assert_eq!(token.len(), 64);
        assert!(token.chars().all(|c| c.is_ascii_hexdigit()));
    }

    #[test]
    fn with_site_creates_entry() {
        let state = AppState::new(17249);
        state.with_site("https://example.com", |site| {
            site.cookies.push(CookieArtifact {
                name: "test".into(),
                value: "val".into(),
                domain: "example.com".into(),
                path: "/".into(),
                secure: true,
                http_only: true,
                same_site: crate::models::SameSitePolicy::Lax,
                expiration_date: None,
                session: true,
            });
        });
        let sites = state.sites.read().unwrap();
        assert_eq!(sites.len(), 1);
        assert_eq!(sites["https://example.com"].cookies.len(), 1);
    }
}
