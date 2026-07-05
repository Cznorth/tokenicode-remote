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

    // 默认 0.0.0.0，便于手机/局域网访问 PC；仅本机可设 TOKENICODE_REMOTE_HOST=127.0.0.1
    let host = std::env::var("TOKENICODE_REMOTE_HOST").unwrap_or_else(|_| "0.0.0.0".into());

    host.parse::<std::net::IpAddr>()
        .map_err(|e| format!("invalid TOKENICODE_REMOTE_HOST: {}", e))
        .map(|ip| SocketAddr::from((ip, port)))
}