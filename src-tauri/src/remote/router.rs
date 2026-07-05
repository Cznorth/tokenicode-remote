//! Axum routes for remote clients.

use axum::{
    extract::Extension,
    http::StatusCode,
    middleware,
    routing::{get, post},
    Json, Router,
};
use serde_json::{json, Value};
use std::sync::Arc;
use tower_http::cors::{Any, CorsLayer};

use super::auth::require_auth;
use super::handlers::{
    file_tree, home_dir, list_active, list_dir, load_session_file, recent_projects, session_control,
    session_kill, session_permission, session_raw_stdin, session_stdin, start_session,
};
use super::state::RemoteState;
use super::ws::ws_session_handler;

pub fn build_router(state: Arc<RemoteState>) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let api = Router::new()
        .route("/health", get(health))
        .route("/sessions", get(list_sessions))
        .route("/sessions/load", get(load_session_file))
        .route("/sessions/active", get(list_active))
        .route("/meta/home", get(home_dir))
        .route("/fs/tree", get(file_tree))
        .route("/fs/list-dir", get(list_dir))
        .route("/projects/recent", get(recent_projects))
        .route("/sessions/start", post(start_session))
        .route("/sessions/stdin", post(session_stdin))
        .route("/sessions/raw-stdin", post(session_raw_stdin))
        .route("/sessions/kill", post(session_kill))
        .route("/sessions/permission", post(session_permission))
        .route("/sessions/control", post(session_control))
        .route("/providers", get(load_providers).post(save_providers_stub))
        .route("/ws/sessions/:stdin_id", get(ws_session_handler))
        .layer(middleware::from_fn(require_auth))
        .layer(Extension(state.clone()));

    Router::new().nest("/api", api).layer(cors)
}

async fn health(Extension(state): Extension<Arc<RemoteState>>) -> Json<Value> {
    Json(json!({
        "ok": true,
        "version": state.config.version,
        "service": "tokenicode-remote",
        "authRequired": true,
    }))
}

async fn list_sessions() -> Result<Json<Value>, (StatusCode, String)> {
    crate::remote_list_sessions()
        .await
        .map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))
}

async fn load_providers() -> Result<Json<Value>, (StatusCode, String)> {
    crate::remote_load_providers_redacted()
        .await
        .map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))
}

async fn save_providers_stub() -> StatusCode {
    StatusCode::NOT_IMPLEMENTED
}