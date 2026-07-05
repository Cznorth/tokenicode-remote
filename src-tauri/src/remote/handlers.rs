//! HTTP handlers delegating to lib session APIs.

use axum::{
    extract::{Extension, Query},
    http::StatusCode,
    Json,
};
use serde::Deserialize;
use serde_json::{json, Value};
use std::sync::Arc;

use super::state::RemoteState;

pub async fn load_session_file(
    Query(q): Query<PathQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    if q.path.trim().is_empty() {
        return Err((StatusCode::BAD_REQUEST, "path is required".into()));
    }
    crate::remote_load_session(q.path)
        .await
        .map(Json)
        .map_err(|e| (StatusCode::BAD_REQUEST, e))
}

pub async fn home_dir() -> Result<Json<Value>, (StatusCode, String)> {
    let home = crate::remote_get_home_dir()
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
    Ok(Json(json!({
        "home": home,
        "pickerRoot": crate::PICKER_ROOT_SENTINEL,
        "platform": std::env::consts::OS,
    })))
}

pub async fn file_tree(
    Query(q): Query<FileTreeQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    if q.path.trim().is_empty() {
        return Err((StatusCode::BAD_REQUEST, "path is required".into()));
    }
    crate::remote_read_file_tree(q.path, q.depth)
        .await
        .map(Json)
        .map_err(|e| (StatusCode::BAD_REQUEST, e))
}

pub async fn recent_projects() -> Result<Json<Value>, (StatusCode, String)> {
    crate::remote_list_recent_projects()
        .await
        .map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))
}

pub async fn list_dir(
    Query(q): Query<ListDirQuery>,
) -> Result<Json<Value>, (StatusCode, String)> {
    crate::remote_list_dir_entries(q.path.unwrap_or_default())
        .await
        .map(Json)
        .map_err(|e| (StatusCode::BAD_REQUEST, e))
}

#[derive(Deserialize)]
pub struct PathQuery {
    pub path: String,
}

#[derive(Deserialize)]
pub struct FileTreeQuery {
    pub path: String,
    pub depth: Option<u32>,
}

#[derive(Deserialize)]
pub struct ListDirQuery {
    pub path: Option<String>,
}

pub async fn start_session(
    Extension(state): Extension<Arc<RemoteState>>,
    Json(body): Json<StartBody>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let info = crate::remote_api_start_session(state, body.params)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    serde_json::to_value(info)
        .map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

pub async fn session_stdin(
    Extension(state): Extension<Arc<RemoteState>>,
    Json(body): Json<StdinBody>,
) -> Result<StatusCode, (StatusCode, String)> {
    crate::remote_api_send_stdin(state, body.session_id, body.message)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn session_raw_stdin(
    Extension(state): Extension<Arc<RemoteState>>,
    Json(body): Json<StdinBody>,
) -> Result<StatusCode, (StatusCode, String)> {
    crate::remote_api_send_raw_stdin(state, body.session_id, body.message)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn session_kill(
    Extension(state): Extension<Arc<RemoteState>>,
    Json(body): Json<SessionIdOnly>,
) -> Result<StatusCode, (StatusCode, String)> {
    crate::remote_api_kill_session(state, body.session_id)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn session_permission(
    Extension(state): Extension<Arc<RemoteState>>,
    Json(body): Json<PermissionBody>,
) -> Result<StatusCode, (StatusCode, String)> {
    crate::remote_api_respond_permission(
        state,
        body.session_id,
        body.request_id,
        body.allow,
        body.message,
        body.tool_use_id,
        body.updated_input,
    )
    .await
    .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn session_control(
    Extension(state): Extension<Arc<RemoteState>>,
    Json(body): Json<ControlBody>,
) -> Result<StatusCode, (StatusCode, String)> {
    crate::remote_api_send_control(state, body.session_id, body.subtype, body.payload)
        .await
        .map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn list_active(
    Extension(state): Extension<Arc<RemoteState>>,
) -> Result<Json<Value>, (StatusCode, String)> {
    let ids = crate::remote_api_list_active(state)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
    Ok(Json(json!(ids)))
}

#[derive(Deserialize)]
pub struct StartBody {
    pub params: Value,
}

#[derive(Deserialize)]
pub struct StdinBody {
    #[serde(rename = "sessionId")]
    pub session_id: String,
    pub message: String,
}

#[derive(Deserialize)]
pub struct SessionIdOnly {
    #[serde(rename = "sessionId")]
    pub session_id: String,
}

#[derive(Deserialize)]
pub struct PermissionBody {
    #[serde(rename = "sessionId")]
    pub session_id: String,
    #[serde(rename = "requestId")]
    pub request_id: String,
    pub allow: bool,
    pub message: Option<String>,
    #[serde(rename = "toolUseId")]
    pub tool_use_id: Option<String>,
    #[serde(rename = "updatedInput")]
    pub updated_input: Option<Value>,
}

#[derive(Deserialize)]
pub struct ControlBody {
    #[serde(rename = "sessionId")]
    pub session_id: String,
    pub subtype: String,
    pub payload: Value,
}