//! Standalone Tokenicode remote API server (no Tauri window).
//! Run on the PC; browser/phone clients connect via HTTP + WebSocket.

fn main() {
    let rt = tokio::runtime::Runtime::new().expect("tokio runtime");
    rt.block_on(async {
        if let Err(e) = tokenicode_lib::run_remote_server().await {
            eprintln!("tokenicode-server error: {}", e);
            std::process::exit(1);
        }
    });
}