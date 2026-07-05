//! Broadcast hub for session stream events (WebSocket subscribers).

use serde_json::Value;
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::{broadcast, RwLock};

use crate::commands::{ProcessManager, StdinManager};

#[derive(Clone)]
pub struct StreamHub {
    inner: Arc<RwLock<HashMap<String, broadcast::Sender<WsEnvelope>>>>,
}

#[derive(Clone, serde::Serialize)]
pub struct WsEnvelope {
    pub channel: String,
    pub payload: Value,
}

impl StreamHub {
    pub fn new() -> Self {
        Self {
            inner: Arc::new(RwLock::new(HashMap::new())),
        }
    }

    pub async fn publish(&self, stdin_id: &str, channel: &str, payload: Value) {
        let tx = {
            let mut map = self.inner.write().await;
            map.entry(stdin_id.to_string())
                .or_insert_with(|| broadcast::channel(512).0)
                .clone()
        };
        let _ = tx.send(WsEnvelope {
            channel: channel.to_string(),
            payload,
        });
    }

    pub async fn subscribe(&self, stdin_id: &str) -> broadcast::Receiver<WsEnvelope> {
        let mut map = self.inner.write().await;
        map.entry(stdin_id.to_string())
            .or_insert_with(|| broadcast::channel(512).0)
            .subscribe()
    }
}

#[derive(Clone)]
pub struct RemoteConfig {
    pub token: String,
    pub version: String,
    pub cors_origins: Vec<String>,
}

pub struct RemoteState {
    pub config: RemoteConfig,
    pub streams: StreamHub,
    pub process: Option<Arc<ProcessManager>>,
    pub stdin: Option<Arc<StdinManager>>,
}

impl RemoteState {
    pub fn new() -> Result<Self, String> {
        let token = super::token::resolve_remote_token()?;
        let cors_origins = super::token::cors_allowed_origins();
        Ok(Self {
            config: RemoteConfig {
                token,
                version: env!("CARGO_PKG_VERSION").to_string(),
                cors_origins,
            },
            streams: StreamHub::new(),
            process: Some(Arc::new(ProcessManager::new())),
            stdin: Some(Arc::new(StdinManager::new())),
        })
    }

    pub fn process(&self) -> Result<Arc<ProcessManager>, String> {
        self.process
            .clone()
            .ok_or_else(|| "ProcessManager not available on remote server".to_string())
    }

    pub fn stdin(&self) -> Result<Arc<StdinManager>, String> {
        self.stdin
            .clone()
            .ok_or_else(|| "StdinManager not available on remote server".to_string())
    }
}