//! Remote server token persistence (~/.tokenicode/remote_token).

use rand::Rng;
use std::path::PathBuf;

pub fn tokenicode_data_dir() -> Result<PathBuf, String> {
    dirs::home_dir()
        .map(|h| h.join(".tokenicode"))
        .ok_or_else(|| "Cannot resolve home directory".to_string())
}

pub fn remote_token_file() -> Result<PathBuf, String> {
    Ok(tokenicode_data_dir()?.join("remote_token"))
}

/// Load token from env, or file, or generate and persist a new one.
pub fn resolve_remote_token() -> Result<String, String> {
    if let Ok(t) = std::env::var("TOKENICODE_REMOTE_TOKEN") {
        let t = t.trim().to_string();
        if !t.is_empty() {
            return Ok(t);
        }
    }

    let path = remote_token_file()?;
    if path.exists() {
        let data = std::fs::read_to_string(&path)
            .map_err(|e| format!("read remote_token: {}", e))?
            .trim()
            .to_string();
        if !data.is_empty() {
            return Ok(data);
        }
    }

    let token: String = rand::thread_rng()
        .sample_iter(&rand::distributions::Alphanumeric)
        .take(48)
        .map(char::from)
        .collect();

    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|e| format!("mkdir {:?}: {}", parent, e))?;
    }
    std::fs::write(&path, &token).map_err(|e| format!("write remote_token: {}", e))?;
    eprintln!(
        "[tokenicode-remote] 已生成访问令牌并写入 {:?}（也可用环境变量 TOKENICODE_REMOTE_TOKEN 覆盖）",
        path
    );
    Ok(token)
}

pub fn allow_lan_bind() -> bool {
    std::env::var("TOKENICODE_REMOTE_ALLOW_LAN")
        .map(|v| v == "1" || v.eq_ignore_ascii_case("true"))
        .unwrap_or(false)
}

pub fn cors_allowed_origins() -> Vec<String> {
    std::env::var("TOKENICODE_REMOTE_CORS_ORIGINS")
        .ok()
        .map(|s| {
            s.split(',')
                .map(|x| x.trim().to_string())
                .filter(|x| !x.is_empty())
                .collect()
        })
        .unwrap_or_default()
}