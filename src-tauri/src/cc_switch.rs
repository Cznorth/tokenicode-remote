//! Read API providers from CC Switch SQLite (`~/.cc-switch/cc-switch.db`).

use crate::{ApiProvider, ModelMapping, ProvidersFile};
use rusqlite::Connection;
use serde::Deserialize;
use serde_json::Value;
use std::collections::HashMap;
use std::path::PathBuf;

#[derive(Debug, Deserialize)]
struct CcSwitchSettings {
    #[serde(rename = "currentProviderClaude")]
    current_provider_claude: Option<String>,
}

fn cc_switch_home() -> Option<PathBuf> {
    dirs::home_dir().map(|h| h.join(".cc-switch"))
}

pub fn cc_switch_db_path() -> Option<PathBuf> {
    let p = cc_switch_home()?.join("cc-switch.db");
    if p.is_file() {
        Some(p)
    } else {
        None
    }
}

fn read_current_claude_provider_id() -> Option<String> {
    let settings_path = cc_switch_home()?.join("settings.json");
    let raw = std::fs::read_to_string(settings_path).ok()?;
    let s: CcSwitchSettings = serde_json::from_str(&raw).ok()?;
    s.current_provider_claude
        .filter(|id| !id.trim().is_empty())
}

fn env_str(env: &serde_json::Map<String, Value>, key: &str) -> Option<String> {
    env.get(key)
        .and_then(|v| v.as_str())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
}

fn infer_api_format(base_url: &str) -> String {
    let lower = base_url.to_lowercase();
    if lower.contains("/anthropic") || lower.ends_with("/api/anthropic") {
        "anthropic".to_string()
    } else if lower.contains("openai") || lower.ends_with("/v1") {
        "openai".to_string()
    } else {
        "anthropic".to_string()
    }
}

fn model_mappings_from_env(env: &serde_json::Map<String, Value>) -> Vec<ModelMapping> {
    let mut out = Vec::new();
    let pairs = [
        ("opus", "ANTHROPIC_DEFAULT_OPUS_MODEL"),
        ("sonnet", "ANTHROPIC_DEFAULT_SONNET_MODEL"),
        ("haiku", "ANTHROPIC_DEFAULT_HAIKU_MODEL"),
    ];
    for (tier, key) in pairs {
        if let Some(m) = env_str(env, key) {
            out.push(ModelMapping {
                tier: tier.to_string(),
                provider_model: m,
            });
        }
    }
    out
}

fn provider_from_cc_row(
    id: &str,
    name: &str,
    settings_config: &str,
    created_at: Option<i64>,
) -> Result<ApiProvider, String> {
    let cfg: Value =
        serde_json::from_str(settings_config).map_err(|e| format!("CC Switch config JSON: {}", e))?;
    let env = cfg
        .get("env")
        .and_then(|v| v.as_object())
        .ok_or_else(|| format!("CC Switch provider '{}' missing env", name))?;

    let base_url = env_str(env, "ANTHROPIC_BASE_URL").unwrap_or_default();
    let api_format = infer_api_format(&base_url);
    let api_key = env_str(env, "ANTHROPIC_AUTH_TOKEN").or_else(|| env_str(env, "ANTHROPIC_API_KEY"));

    let proxy_url = env_str(env, "HTTPS_PROXY").or_else(|| env_str(env, "HTTP_PROXY"));

    let mut extra_env = HashMap::new();
    for (k, v) in env {
        if k.starts_with("ANTHROPIC_") || k == "HTTP_PROXY" || k == "HTTPS_PROXY" {
            continue;
        }
        if let Some(s) = v.as_str() {
            if !s.trim().is_empty() {
                extra_env.insert(k.clone(), s.to_string());
            }
        }
    }

    let ts = created_at.map(|s| s.max(0) as u64).unwrap_or_else(|| {
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or(0)
    });

    Ok(ApiProvider {
        id: format!("ccs:{}", id),
        name: name.to_string(),
        base_url,
        api_format,
        api_key,
        model_mappings: model_mappings_from_env(env),
        extra_env: if extra_env.is_empty() {
            None
        } else {
            Some(extra_env)
        },
        proxy_url,
        preset: Some("cc-switch".to_string()),
        created_at: ts,
        updated_at: ts,
    })
}

/// Load all Claude `app_type` providers from CC Switch DB.
pub fn load_providers_from_cc_switch() -> Result<ProvidersFile, String> {
    let db_path = cc_switch_db_path().ok_or_else(|| "CC Switch database not found".to_string())?;

    let conn = Connection::open(&db_path).map_err(|e| format!("Open CC Switch DB: {}", e))?;

    let mut stmt = conn
        .prepare(
            "SELECT id, name, settings_config, created_at FROM providers WHERE app_type = 'claude' ORDER BY sort_index, name",
        )
        .map_err(|e| format!("CC Switch query: {}", e))?;

    let rows = stmt
        .query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
                row.get::<_, Option<i64>>(3)?,
            ))
        })
        .map_err(|e| format!("CC Switch read: {}", e))?;

    let mut providers = Vec::new();
    for row in rows {
        let (id, name, settings_config, created_at) =
            row.map_err(|e| format!("CC Switch row: {}", e))?;
        match provider_from_cc_row(&id, &name, &settings_config, created_at) {
            Ok(p) => providers.push(p),
            Err(e) => {
                eprintln!("[cc-switch] skip provider {}: {}", name, e);
            }
        }
    }

    let current_raw = read_current_claude_provider_id();
    let active_provider_id = current_raw
        .as_ref()
        .map(|id| format!("ccs:{}", id))
        .filter(|aid| providers.iter().any(|p| p.id == *aid));

    Ok(ProvidersFile {
        version: 1,
        active_provider_id,
        providers,
    })
}