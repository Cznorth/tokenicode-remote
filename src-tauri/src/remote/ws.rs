//! WebSocket session stream fan-out.

use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        Path,
    },
    response::IntoResponse,
};
use futures_util::{SinkExt, StreamExt};
use std::sync::Arc;

use super::state::RemoteState;

pub async fn ws_session_handler(
    ws: WebSocketUpgrade,
    Path(stdin_id): Path<String>,
    axum::Extension(state): axum::Extension<Arc<RemoteState>>,
) -> impl IntoResponse {
    ws.on_upgrade(move |socket| handle_socket(socket, state, stdin_id))
}

async fn handle_socket(socket: WebSocket, state: Arc<RemoteState>, stdin_id: String) {
    let (mut sender, mut receiver) = socket.split();
    let mut rx = state.streams.subscribe(&stdin_id).await;

    let mut send_task = tokio::spawn(async move {
        loop {
            match rx.recv().await {
                Ok(env) => {
                    let text = match serde_json::to_string(&env) {
                        Ok(t) => t,
                        Err(_) => continue,
                    };
                    if sender.send(Message::Text(text.into())).await.is_err() {
                        break;
                    }
                }
                Err(tokio::sync::broadcast::error::RecvError::Lagged(_)) => continue,
                Err(tokio::sync::broadcast::error::RecvError::Closed) => break,
            }
        }
    });

    let mut recv_task = tokio::spawn(async move {
        while let Some(Ok(msg)) = receiver.next().await {
            if matches!(msg, Message::Close(_)) {
                break;
            }
            // Client → server control frames (stdin, permission) wired in milestone 1.1
            let _ = msg;
        }
    });

    tokio::select! {
        _ = (&mut send_task) => recv_task.abort(),
        _ = (&mut recv_task) => send_task.abort(),
    }
}