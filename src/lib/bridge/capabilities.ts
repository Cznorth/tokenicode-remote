import type { BridgeMode } from './types';

export interface BridgeCapabilities {
  mode: BridgeMode;
  osIntegration: boolean;
  localCliSetup: boolean;
  fileWatcher: boolean;
  webviewPreview: boolean;
  nativeDialogs: boolean;
  /** Full desktop shell (file tree, secondary panel, CLI wizard). */
  fullDesktopShell: boolean;
  cliUpdateCheck: boolean;
  fileExplorer: boolean;
  exportToDisk: boolean;
  mcpPanel: boolean;
  pluginsPanel: boolean;
  setupWizard: boolean;
}

export function capabilitiesForMode(mode: BridgeMode): BridgeCapabilities {
  if (mode === 'tauri') {
    return {
      mode: 'tauri',
      osIntegration: true,
      localCliSetup: true,
      fileWatcher: true,
      webviewPreview: true,
      nativeDialogs: true,
      fullDesktopShell: true,
      cliUpdateCheck: true,
      fileExplorer: true,
      exportToDisk: true,
      mcpPanel: true,
      pluginsPanel: true,
      setupWizard: true,
    };
  }
  return {
    mode: 'remote',
    osIntegration: false,
    localCliSetup: false,
    fileWatcher: false,
    webviewPreview: false,
    nativeDialogs: false,
    fullDesktopShell: false,
    cliUpdateCheck: false,
    fileExplorer: false,
    exportToDisk: false,
    mcpPanel: false,
    pluginsPanel: false,
    setupWizard: false,
  };
}