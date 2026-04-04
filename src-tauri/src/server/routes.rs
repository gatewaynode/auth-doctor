use crate::models::{ArtifactPush, HeaderPush, WebAuthnPush};
use crate::state::AppState;
use axum::extract::State;
use axum::http::StatusCode;
use axum::Json;
use serde::Serialize;
use std::sync::Arc;

#[derive(Serialize)]
pub struct StatusResponse {
    pub ok: bool,
    pub version: &'static str,
}

pub async fn status() -> Json<StatusResponse> {
    Json(StatusResponse {
        ok: true,
        version: env!("CARGO_PKG_VERSION"),
    })
}

pub async fn push_artifacts(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<ArtifactPush>,
) -> StatusCode {
    state.with_site(&payload.site_url, |site| {
        site.cookies = payload.cookies;
        if let Some(storage) = payload.storage {
            site.storage = Some(storage);
        }
    });
    StatusCode::OK
}

pub async fn push_headers(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<HeaderPush>,
) -> StatusCode {
    state.with_site(&payload.site_url, |site| {
        site.headers.extend(payload.captures);
        // Keep a reasonable cap to prevent unbounded growth
        if site.headers.len() > 5000 {
            let drain_count = site.headers.len() - 5000;
            site.headers.drain(..drain_count);
        }
    });
    StatusCode::OK
}

pub async fn push_webauthn(
    State(state): State<Arc<AppState>>,
    Json(payload): Json<WebAuthnPush>,
) -> StatusCode {
    state.with_site(&payload.site_url, |site| {
        site.webauthn_events.push(payload.event);
    });
    StatusCode::OK
}
