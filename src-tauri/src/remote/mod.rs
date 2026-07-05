//! Local HTTP + WebSocket server for browser/mobile clients.

mod auth;
mod emit;
mod handlers;
mod router;
mod state;
mod token;
mod ws;

pub use emit::{attach_process_managers, SessionEventConfig, SessionEventSink};
pub use router::build_router;
pub use state::{RemoteConfig, RemoteState, StreamHub};

use std::net::SocketAddr;
use std::sync::Arc;
use tokio::net::TcpListener;

pub async fn serve(state: Arc<RemoteState>, addr: SocketAddr) -> Result<(), String> {
    let app = build_router(state);
    let listener = TcpListener::bind(addr)
        .await
        .map_err(|e| format!("bind {}: {}", addr, e))?;
    eprintln!("[tokenicode-remote] listening on http://{}", addr);
    if addr.ip().is_unspecified() {
        eprintln!("[tokenicode-remote] 警告：已绑定所有网卡，请确保令牌已妥善保管");
    }
    axum::serve(listener, app)
        .await
        .map_err(|e| format!("serve: {}", e))
}

pub fn default_listen_addr() -> Result<SocketAddr, String> {
    let port: u16 = std::env::var("TOKENICODE_REMOTE_PORT")
        .ok()
        .and_then(|s| s.parse().ok())
        .unwrap_or(8787);

    let host = if token::allow_lan_bind() {
        std::env::var("TOKENICODE_REMOTE_HOST").unwrap_or_else(|_| "0.0.0.0".into())
    } else {
        std::env::var("TOKENICODE_REMOTE_HOST").unwrap_or_else(|_| "127.0.0.1".into())
    };

    if host == "0.0.0.0" && !token::allow_lan_bind() {
        return Err(
            "绑定 0.0.0.0 需设置 TOKENICODE_REMOTE_ALLOW_LAN=1".to_string(),
        );
    }

    host.parse::<std::net::IpAddr>()
        .map_err(|e| format!("invalid TOKENICODE_REMOTE_HOST: {}", e))
        .map(|ip| SocketAddr::from((ip, port)))
}