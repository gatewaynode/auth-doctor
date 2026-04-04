mod auth;
mod routes;

use crate::state::AppState;
use axum::Router;
use std::net::SocketAddr;
use std::sync::Arc;
use tower_http::cors::{Any, CorsLayer};

/// Build the axum router with all routes and middleware.
fn build_router(state: Arc<AppState>) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let public = Router::new().route("/api/v1/status", axum::routing::get(routes::status));

    let protected = Router::new()
        .route("/api/v1/artifacts", axum::routing::post(routes::push_artifacts))
        .route("/api/v1/headers", axum::routing::post(routes::push_headers))
        .route("/api/v1/webauthn", axum::routing::post(routes::push_webauthn))
        .route_layer(axum::middleware::from_fn_with_state(
            state.clone(),
            auth::require_token,
        ));

    Router::new()
        .merge(public)
        .merge(protected)
        .layer(cors)
        .with_state(state)
}

/// Start the HTTP server. Tries the given port, then falls back to +1..+9.
pub async fn run(state: Arc<AppState>, preferred_port: u16) {
    let router = build_router(state.clone());

    for port in preferred_port..=preferred_port + 9 {
        let addr = SocketAddr::from(([127, 0, 0, 1], port));
        match tokio::net::TcpListener::bind(addr).await {
            Ok(listener) => {
                // Store the actual bound port
                *state.port.write().unwrap() = port;
                println!("[auth-doctor] HTTP server listening on http://127.0.0.1:{port}");
                if let Err(e) = axum::serve(listener, router).await {
                    eprintln!("[auth-doctor] Server error: {e}");
                }
                return;
            }
            Err(e) => {
                eprintln!("[auth-doctor] Port {port} unavailable: {e}");
            }
        }
    }

    eprintln!("[auth-doctor] Failed to bind to any port in range {preferred_port}-{}", preferred_port + 9);
}
