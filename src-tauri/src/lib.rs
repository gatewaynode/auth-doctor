mod commands;
mod models;
mod server;
mod state;

use state::AppState;
use std::sync::Arc;
use tauri::Manager;

const DEFAULT_PORT: u16 = 17249;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let state = Arc::new(AppState::new(DEFAULT_PORT));
            app.manage(state.clone());

            tauri::async_runtime::spawn(async move {
                server::run(state, DEFAULT_PORT).await;
            });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_connection_info,
            commands::get_sites,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
