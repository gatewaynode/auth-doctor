use crate::state::{AppState, ConnectionInfo, SiteSummary};
use std::sync::Arc;
use tauri::State;

#[tauri::command]
pub fn get_connection_info(state: State<'_, Arc<AppState>>) -> ConnectionInfo {
    ConnectionInfo {
        token: state.connection_token.clone(),
        port: *state.port.read().unwrap(),
    }
}

#[tauri::command]
pub fn get_sites(state: State<'_, Arc<AppState>>) -> Vec<SiteSummary> {
    let sites = state.sites.read().unwrap();
    sites
        .values()
        .map(|site| SiteSummary {
            url: site.url.clone(),
            cookie_count: site.cookies.len(),
            header_count: site.headers.len(),
            webauthn_count: site.webauthn_events.len(),
            has_storage: site.storage.is_some(),
        })
        .collect()
}
