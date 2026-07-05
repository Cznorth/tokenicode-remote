/**
 * HTTP + WebSocket bridge for browser / mobile clients.
 * Milestone 1: health, auth ping, session list; other methods throw until wired.
 */

import type {
  FileNode,
  PermissionRequest,
  ProvidersFile,
  RecentProject,
  SessionInfo,
  SessionListItem,
  StartSessionParams,
  Unsubscribe,
} from './types';
import { loadRemoteConnection } from './runtime';

function notImplemented(method: string): Promise<never> {
  return Promise.reject(new Error(`[remote-bridge] ${method} 在 Web 远程模式下不可用`));
}

function baseUrl(): string {
  const cfg = loadRemoteConnection();
  if (!cfg?.baseUrl) {
    throw new Error('[remote-bridge] 未配置远程服务地址，请先完成连接');
  }
  return cfg.baseUrl;
}

function authHeaders(): HeadersInit {
  const cfg = loadRemoteConnection();
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cfg?.token) h.Authorization = `Bearer ${cfg.token}`;
  return h;
}

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`${baseUrl()}${path}`, { headers: authHeaders() });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${baseUrl()}${path}`, {
    method: 'POST',
    headers: authHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

const wsSockets = new Map<string, WebSocket>();

function wsUrl(stdinId: string): string {
  const cfg = loadRemoteConnection();
  const u = new URL(baseUrl());
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
  u.pathname = `/api/ws/sessions/${encodeURIComponent(stdinId)}`;
  if (cfg?.token) u.searchParams.set('token', cfg.token);
  return u.toString();
}

function ensureWs(stdinId: string): WebSocket {
  let ws = wsSockets.get(stdinId);
  if (ws && ws.readyState === WebSocket.OPEN) return ws;
  ws = new WebSocket(wsUrl(stdinId));
  wsSockets.set(stdinId, ws);
  return ws;
}

type WsHandler = (channel: string, payload: unknown) => void;
const wsHandlers = new Map<string, Set<WsHandler>>();

function addWsHandler(stdinId: string, handler: WsHandler): Unsubscribe {
  let set = wsHandlers.get(stdinId);
  if (!set) {
    set = new Set();
    wsHandlers.set(stdinId, set);
    const ws = ensureWs(stdinId);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as { channel?: string; payload?: unknown };
        if (!msg.channel) return;
        wsHandlers.get(stdinId)?.forEach((h) => h(msg.channel!, msg.payload));
      } catch {
        /* ignore */
      }
    };
    ws.onclose = () => wsSockets.delete(stdinId);
  }
  set.add(handler);
  return () => {
    set!.delete(handler);
    if (set!.size === 0) {
      wsHandlers.delete(stdinId);
      wsSockets.get(stdinId)?.close();
      wsSockets.delete(stdinId);
    }
  };
}

/** Remote bridge — shape matches tauri `bridge` object; unimplemented methods throw. */
export const remoteBridge = {
  async ping(): Promise<{ ok: boolean; version?: string }> {
    return apiGet('/api/health');
  },

  startSession: (params: StartSessionParams) =>
    apiPost<SessionInfo>('/api/sessions/start', { params }),

  sendStdin: (sessionId: string, message: string) =>
    apiPost<void>('/api/sessions/stdin', { sessionId, message }),

  sendRawStdin: (sessionId: string, message: string) =>
    apiPost<void>('/api/sessions/raw-stdin', { sessionId, message }),

  killSession: (sessionId: string) =>
    apiPost<void>('/api/sessions/kill', { sessionId }),

  listActiveProcesses: () => apiGet<string[]>('/api/sessions/active'),

  listSessions: () => apiGet<SessionListItem[]>('/api/sessions'),

  loadProviders: () => apiGet<ProvidersFile>('/api/providers'),

  saveProviders: (data: ProvidersFile) => apiPost<void>('/api/providers', { data }),

  respondPermission: (
    sessionId: string,
    requestId: string,
    allow: boolean,
    message?: string,
    toolUseId?: string,
    updatedInput?: Record<string, unknown>,
  ) =>
    apiPost<void>('/api/sessions/permission', {
      sessionId,
      requestId,
      allow,
      message: message ?? null,
      toolUseId: toolUseId ?? null,
      updatedInput: updatedInput ?? null,
    }),

  setPermissionMode: (sessionId: string, mode: string) =>
    apiPost<void>('/api/sessions/control', {
      sessionId,
      subtype: 'set_permission_mode',
      payload: { mode },
    }),

  setModel: (sessionId: string, model: string | null) =>
    apiPost<void>('/api/sessions/control', {
      sessionId,
      subtype: 'set_model',
      payload: { model },
    }),

  interruptSession: (sessionId: string) =>
    apiPost<void>('/api/sessions/control', {
      sessionId,
      subtype: 'interrupt',
      payload: {},
    }),

  // --- Stubs: desktop / not yet exposed over HTTP ---
  previewOpenUrl: () => notImplemented('previewOpenUrl'),
  previewRefresh: () => notImplemented('previewRefresh'),
  previewBack: () => notImplemented('previewBack'),
  previewForward: () => notImplemented('previewForward'),
  sendMessage: (sessionId: string, message: string) => remoteBridge.sendStdin(sessionId, message),
  trackSession: () => notImplemented('trackSession'),
  deleteSession: () => notImplemented('deleteSession'),
  getProfileStats: () => notImplemented('getProfileStats'),
  searchSessions: () => notImplemented('searchSessions'),
  loadSession: (path: string) =>
    apiGet<unknown[]>(`/api/sessions/load?${new URLSearchParams({ path })}`),

  getHomeDir: () =>
    apiGet<{ home: string; pickerRoot?: string; platform?: string }>('/api/meta/home').then(
      (r) => r.home,
    ),

  getFolderPickerMeta: () =>
    apiGet<{ home: string; pickerRoot: string; platform: string }>('/api/meta/home'),
  openInVscode: () => notImplemented('openInVscode'),
  revealInFinder: () => notImplemented('revealInFinder'),
  openWithDefaultApp: () => notImplemented('openWithDefaultApp'),
  shareFile: () => notImplemented('shareFile'),
  shareToWechat: () => notImplemented('shareToWechat'),
  readFileTree: (path: string, depth?: number) => {
    const q = new URLSearchParams({ path });
    if (depth != null) q.set('depth', String(depth));
    return apiGet<FileNode[]>(`/api/fs/tree?${q}`);
  },
  readFileContent: () => notImplemented('readFileContent'),
  writeFileContent: () => notImplemented('writeFileContent'),
  copyFile: () => notImplemented('copyFile'),
  renameFile: () => notImplemented('renameFile'),
  deleteFile: () => notImplemented('deleteFile'),
  createDirectory: () => notImplemented('createDirectory'),
  exportSessionMarkdown: () => notImplemented('exportSessionMarkdown'),
  exportSessionJson: () => notImplemented('exportSessionJson'),
  listRecentProjects: () => apiGet<RecentProject[]>('/api/projects/recent'),
  listRemoteDirEntries: (path?: string) => {
    const q = new URLSearchParams();
    if (path?.trim()) q.set('path', path.trim());
    const suffix = q.toString() ? `?${q}` : '';
    return apiGet<{ name: string; path: string }[]>(`/api/fs/list-dir${suffix}`);
  },
  watchDirectory: () => notImplemented('watchDirectory'),
  unwatchDirectory: () => notImplemented('unwatchDirectory'),
  saveTempFile: () => notImplemented('saveTempFile'),
  getFileSize: () => notImplemented('getFileSize'),
  readFileBase64: () => notImplemented('readFileBase64'),
  checkFileAccess: () => notImplemented('checkFileAccess'),
  listSlashCommands: () => notImplemented('listSlashCommands'),
  listSkills: () => notImplemented('listSkills'),
  readSkill: () => notImplemented('readSkill'),
  writeSkill: () => notImplemented('writeSkill'),
  deleteSkill: () => notImplemented('deleteSkill'),
  toggleSkillEnabled: () => notImplemented('toggleSkillEnabled'),
  translateSkillMetadata: () => notImplemented('translateSkillMetadata'),
  translateSkillMarkdown: () => notImplemented('translateSkillMarkdown'),
  listAllCommands: () => Promise.resolve([] as import('./types').UnifiedCommand[]),
  runGitCommand: () => notImplemented('runGitCommand'),
  rewindFiles: () => notImplemented('rewindFiles'),
  setDockIcon: () => notImplemented('setDockIcon'),
  runClaudeCommand: () => notImplemented('runClaudeCommand'),
  runClaudePluginCommand: () => notImplemented('runClaudePluginCommand'),
  listClaudePlugins: () => notImplemented('listClaudePlugins'),
  installClaudePlugin: () => notImplemented('installClaudePlugin'),
  enableClaudePlugin: () => notImplemented('enableClaudePlugin'),
  disableClaudePlugin: () => notImplemented('disableClaudePlugin'),
  updateClaudePlugin: () => notImplemented('updateClaudePlugin'),
  uninstallClaudePlugin: () => notImplemented('uninstallClaudePlugin'),
  checkClaudeCli: () => notImplemented('checkClaudeCli'),
  diagnoseCli: () => notImplemented('diagnoseCli'),
  cleanupOldCli: () => notImplemented('cleanupOldCli'),
  pinCli: () => notImplemented('pinCli'),
  unpinCli: () => notImplemented('unpinCli'),
  getPinnedCli: () => notImplemented('getPinnedCli'),
  injectCliPath: () => notImplemented('injectCliPath'),
  deleteCli: () => notImplemented('deleteCli'),
  installClaudeCli: () => notImplemented('installClaudeCli'),
  updateClaudeCli: () => notImplemented('updateClaudeCli'),
  checkCliUpdate: () => notImplemented('checkCliUpdate'),
  checkNodeEnv: () => notImplemented('checkNodeEnv'),
  installNodeEnv: () => notImplemented('installNodeEnv'),
  checkLocalModelService: () => notImplemented('checkLocalModelService'),
  listLocalModels: () => notImplemented('listLocalModels'),
  pullLocalModel: () => notImplemented('pullLocalModel'),
  startClaudeLogin: () => notImplemented('startClaudeLogin'),
  checkClaudeAuth: () => notImplemented('checkClaudeAuth'),
  openTerminalLogin: () => notImplemented('openTerminalLogin'),
  loadCustomPreviews: () => notImplemented('loadCustomPreviews'),
  saveCustomPreviews: () => notImplemented('saveCustomPreviews'),
  loadPinnedSessions: () => Promise.resolve([] as string[]),
  savePinnedSessions: () => Promise.resolve(),
  loadArchivedSessions: () => Promise.resolve([] as string[]),
  saveArchivedSessions: () => Promise.resolve(),
  generateSessionTitle: () => notImplemented('generateSessionTitle'),
  testProviderConnection: () => notImplemented('testProviderConnection'),
  abortSession: (sessionId: string) => remoteBridge.killSession(sessionId),
};

export function onPermissionRequest(
  stdinId: string,
  callback: (req: PermissionRequest) => void,
): Promise<Unsubscribe> {
  const unsub = addWsHandler(stdinId, (channel, payload) => {
    if (channel === `claude:permission_request:${stdinId}`) {
      callback(payload as PermissionRequest);
    }
  });
  return Promise.resolve(unsub);
}

export function onClaudeStream(stdinId: string, callback: (message: unknown) => void): Promise<Unsubscribe> {
  const unsub = addWsHandler(stdinId, (channel, payload) => {
    if (channel === `claude:stream:${stdinId}`) callback(payload);
  });
  return Promise.resolve(unsub);
}

export function onClaudeStderr(stdinId: string, callback: (line: string) => void): Promise<Unsubscribe> {
  const unsub = addWsHandler(stdinId, (channel, payload) => {
    if (channel === `claude:stderr:${stdinId}`) callback(String(payload));
  });
  return Promise.resolve(unsub);
}

export function onSessionExit(stdinId: string, callback: (code: number | null) => void): Promise<Unsubscribe> {
  const unsub = addWsHandler(stdinId, (channel, payload) => {
    if (channel === `claude:exit:${stdinId}`) callback(payload as number | null);
  });
  return Promise.resolve(unsub);
}

export function onFileChange(
  _callback: (event: import('./types').FileChangeEvent) => void,
): Promise<Unsubscribe> {
  return Promise.resolve(() => {});
}

export function onSetupInstallOutput(
  _callback: (event: import('./types').SetupOutputEvent) => void,
): Promise<Unsubscribe> {
  return Promise.resolve(() => {});
}
export function onSetupInstallExit(
  _callback: (event: import('./types').SetupExitEvent) => void,
): Promise<Unsubscribe> {
  return Promise.resolve(() => {});
}
export function onSetupLoginOutput(
  _callback: (event: import('./types').SetupOutputEvent) => void,
): Promise<Unsubscribe> {
  return Promise.resolve(() => {});
}
export function onSetupLoginExit(
  _callback: (event: import('./types').SetupExitEvent) => void,
): Promise<Unsubscribe> {
  return Promise.resolve(() => {});
}
export function onDownloadProgress(
  _callback: (event: import('./types').DownloadProgressEvent) => void,
): Promise<Unsubscribe> {
  return Promise.resolve(() => {});
}
export function onLocalModelPullProgress(
  _callback: (event: import('./types').LocalModelPullEvent) => void,
): Promise<Unsubscribe> {
  return Promise.resolve(() => {});
}