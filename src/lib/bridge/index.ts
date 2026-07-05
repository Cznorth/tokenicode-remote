import { capabilitiesForMode } from './capabilities';
import {
  onClaudeStream as remoteOnClaudeStream,
  onClaudeStderr as remoteOnClaudeStderr,
  onSessionExit as remoteOnSessionExit,
  onPermissionRequest as remoteOnPermissionRequest,
  onFileChange as remoteOnFileChange,
  onSetupInstallOutput as remoteOnSetupInstallOutput,
  onSetupInstallExit as remoteOnSetupInstallExit,
  onSetupLoginOutput as remoteOnSetupLoginOutput,
  onSetupLoginExit as remoteOnSetupLoginExit,
  onDownloadProgress as remoteOnDownloadProgress,
  onLocalModelPullProgress as remoteOnLocalModelPullProgress,
  remoteBridge,
} from './remote';
import { getConfiguredBridgeMode } from './runtime';
import { bridge as tauriBridge } from '../tauri-bridge';
import type {
  PermissionRequest,
  FileChangeEvent,
  SetupOutputEvent,
  SetupExitEvent,
  DownloadProgressEvent,
  LocalModelPullEvent,
} from './types';
import type { UnlistenFn } from '@tauri-apps/api/event';

export * from './types';
export * from './runtime';
export { capabilitiesForMode };
export type { BridgeCapabilities } from './capabilities';

type TauriBridge = typeof tauriBridge;

let cachedBridge: TauriBridge | null = null;
let cachedMode: ReturnType<typeof getConfiguredBridgeMode> | null = null;

export function getBridge(): TauriBridge {
  const mode = getConfiguredBridgeMode();
  if (cachedBridge && cachedMode === mode) return cachedBridge;
  cachedMode = mode;
  cachedBridge =
    mode === 'remote' ? (remoteBridge as unknown as TauriBridge) : tauriBridge;
  return cachedBridge;
}

export const bridge: TauriBridge = new Proxy({} as TauriBridge, {
  get(_target, prop) {
    const impl = getBridge();
    const value = (impl as Record<string | symbol, unknown>)[prop];
    if (typeof value === 'function') {
      return (value as (...args: unknown[]) => unknown).bind(impl);
    }
    return value;
  },
});

function useRemoteEvents(): boolean {
  return getConfiguredBridgeMode() === 'remote';
}

export function getBridgeMode() {
  return getConfiguredBridgeMode();
}

export function getCapabilities() {
  return capabilitiesForMode(getConfiguredBridgeMode());
}

export function onPermissionRequest(
  stdinId: string,
  callback: (req: PermissionRequest) => void,
): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnPermissionRequest(stdinId, callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onPermissionRequest(stdinId, callback));
}

export function onClaudeStream(
  stdinId: string,
  callback: (message: unknown) => void,
): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnClaudeStream(stdinId, callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onClaudeStream(stdinId, callback));
}

export function onClaudeStderr(
  stdinId: string,
  callback: (line: string) => void,
): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnClaudeStderr(stdinId, callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onClaudeStderr(stdinId, callback));
}

export function onSessionExit(
  stdinId: string,
  callback: (code: number | null) => void,
): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnSessionExit(stdinId, callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onSessionExit(stdinId, callback));
}

export function onFileChange(callback: (event: FileChangeEvent) => void): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnFileChange(callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onFileChange(callback));
}

export function onSetupInstallOutput(callback: (event: SetupOutputEvent) => void): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnSetupInstallOutput(callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onSetupInstallOutput(callback));
}

export function onSetupInstallExit(callback: (event: SetupExitEvent) => void): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnSetupInstallExit(callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onSetupInstallExit(callback));
}

export function onSetupLoginOutput(callback: (event: SetupOutputEvent) => void): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnSetupLoginOutput(callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onSetupLoginOutput(callback));
}

export function onSetupLoginExit(callback: (event: SetupExitEvent) => void): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnSetupLoginExit(callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onSetupLoginExit(callback));
}

export function onDownloadProgress(callback: (event: DownloadProgressEvent) => void): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnDownloadProgress(callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onDownloadProgress(callback));
}

export function onLocalModelPullProgress(
  callback: (event: LocalModelPullEvent) => void,
): Promise<UnlistenFn> {
  return useRemoteEvents()
    ? (remoteOnLocalModelPullProgress(callback) as Promise<UnlistenFn>)
    : import('../tauri-bridge').then((m) => m.onLocalModelPullProgress(callback));
}