//! Bearer token gate — token is always required (M2 security).

use axum::{
    body::Body,
    http::{header, Request, StatusCode},
    middleware::Next,
    response::{IntoResponse, Response},
};
use std::sync::Arc;

use super::state::RemoteState;

pub async fn require_auth(
    axum::Extension(state): axum::Extension<Arc<RemoteState>>,
    req: Request<Body>,
    next: Next,
) -> Response {
    let expected = state.config.token.as_str();

    let auth = req
        .headers()
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");

    let token = auth.strip_prefix("Bearer ").unwrap_or(auth).trim();
    let query_token = req.uri().query().and_then(|q| {
        q.split('&')
            .find_map(|pair| pair.strip_prefix("token=").map(|t| t.to_string()))
    });

    if token == expected || query_token.as_deref() == Some(expected) {
        return next.run(req).await;
    }

    (StatusCode::UNAUTHORIZED, "invalid or missing token").into_response()
}