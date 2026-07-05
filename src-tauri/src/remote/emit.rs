//! Session event sink: Tauri webview and/or remote WebSocket hub.

use serde_json::Value;
use std::sync::Arc;
use tauri::{AppHandle, Emitter};

use super::state::{RemoteState, StreamHub};
use crate::commands::{ProcessManager, StdinManager};

/// How to deliver session events for a spawn.
#[derive(Clone)]
pub enum SessionEventConfig {
    Tauri(AppHandle),
    Remote { hub: StreamHub },
    Both { app: AppHandle, hub: StreamHub },
}

impl SessionEventConfig {
    pub fn sink_for(&self, stdin_id: &str) -> SessionEventSink {
        match self {
            SessionEventConfig::Tauri(app) => SessionEventSink::from_tauri(app.clone()),
            SessionEventConfig::Remote { hub } => {
                SessionEventSink::from_remote(hub.clone(), stdin_id)
            }
            SessionEventConfig::Both { app, hub } => {
                SessionEventSink::both(app.clone(), hub.clone(), stdin_id)
            }
        }
    }
}

/// Emit session events to desktop UI and/or remote subscribers.
#[derive(Clone)]
pub enum SessionEventSink {
    Tauri(AppHandle),
    Remote {
        hub: StreamHub,
        stdin_id: String,
    },
    Both {
        app: AppHandle,
        hub: StreamHub,
        stdin_id: String,
    },
}

impl SessionEventSink {
    pub fn from_tauri(app: AppHandle) -> Self {
        Self::Tauri(app)
    }

    pub fn from_remote(hub: StreamHub, stdin_id: impl Into<String>) -> Self {
        Self::Remote {
            hub,
            stdin_id: stdin_id.into(),
        }
    }

    pub fn both(app: AppHandle, hub: StreamHub, stdin_id: impl Into<String>) -> Self {
        Self::Both {
            app,
            hub,
            stdin_id: stdin_id.into(),
        }
    }

    pub fn emit(&self, channel: &str, payload: Value) {
        match self {
            SessionEventSink::Tauri(app) => {
                let _ = emit_to_main(app, channel, payload);
            }
            SessionEventSink::Remote { hub, stdin_id } => {
                let hub = hub.clone();
                let sid = stdin_id.clone();
                let ch = channel.to_string();
                tokio::spawn(async move {
                    hub.publish(&sid, &ch, payload).await;
                });
            }
            SessionEventSink::Both { app, hub, stdin_id } => {
                let _ = emit_to_main(app, channel, payload.clone());
                let hub = hub.clone();
                let sid = stdin_id.clone();
                let ch = channel.to_string();
                tokio::spawn(async move {
                    hub.publish(&sid, &ch, payload).await;
                });
            }
        }
    }
}

fn emit_to_main(app: &AppHandle, event: &str, payload: Value) -> Result<(), String> {
    if let Err(e1) = app.emit_to("main", event, payload.clone()) {
        if let Err(e2) = app.emit(event, payload) {
            return Err(format!("emit_to failed: {}, emit failed: {}", e1, e2));
        }
    }
    Ok(())
}

pub fn attach_process_managers(
    state: &mut RemoteState,
    process: ProcessManager,
    stdin: StdinManager,
) {
    state.process = Some(Arc::new(process));
    state.stdin = Some(Arc::new(stdin));
}