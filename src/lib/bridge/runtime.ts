import type { BridgeMode, RemoteConnectionConfig } from './types';
import { REMOTE_STORAGE_KEY } from './types';

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
    __TAURI__?: unknown;
  }
}

/** True when running inside the Tauri webview. */
export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return !!(window.__TAURI_INTERNALS__ || window.__TAURI__);
}

export function getConfiguredBridgeMode(): BridgeMode {
  const env = import.meta.env.VITE_BRIDGE as string | undefined;
  if (isTauriRuntime()) return 'tauri';
  if (env === 'tauri') return 'tauri';
  // Browser / Capacitor clients always use the remote HTTP bridge.
  return 'remote';
}

export function loadRemoteConnection(): RemoteConnectionConfig | null {
  try {
    const raw = localStorage.getItem(REMOTE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RemoteConnectionConfig;
    if (!parsed?.baseUrl) return null;
    return { baseUrl: parsed.baseUrl.replace(/\/$/, ''), token: parsed.token };
  } catch {
    return null;
  }
}

export function saveRemoteConnection(config: RemoteConnectionConfig): void {
  const normalized: RemoteConnectionConfig = {
    baseUrl: config.baseUrl.replace(/\/$/, ''),
    token: config.token,
  };
  localStorage.setItem(REMOTE_STORAGE_KEY, JSON.stringify(normalized));
}

export function clearRemoteConnection(): void {
  localStorage.removeItem(REMOTE_STORAGE_KEY);
}

export function isWebClient(): boolean {
  return !isTauriRuntime();
}