/** Shared DTOs for Tauri and remote bridge implementations. */

export type Unsubscribe = () => void;

export interface StartSessionParams {
  prompt: string;
  cwd: string;
  model?: string;
  session_id?: string;
  allowed_tools?: string[];
  resume_session_id?: string;
  thinking_level?: string;
  session_mode?: string;
  provider_id?: string;
  context_window?: number;
  permission_mode?: string;
}

export interface SessionInfo {
  session_id: string;
  pid: number;
  cli_path: string;
}

export interface SessionListItem {
  id: string;
  path: string;
  project: string;
  projectDir: string;
  modifiedAt: number;
  preview: string;
}

export interface ContentSearchResult {
  session_id: string;
  snippet: string;
  match_count: number;
  match_role: 'user' | 'assistant';
}

export interface ProfileDailyStats {
  date: string;
  input_tokens: number;
  output_tokens: number;
  cache_tokens: number;
  total_tokens: number;
  message_count: number;
}

export interface ProfileModelStats {
  model: string;
  total_tokens: number;
  message_count: number;
}

export interface ProfileStats {
  totalInputTokens: number;
  totalOutputTokens: number;
  totalCacheTokens: number;
  totalTokens: number;
  sessionCount: number;
  messageCount: number;
  activeDays: number;
  peakDayTokens: number;
  daily: ProfileDailyStats[];
  models: ProfileModelStats[];
}

export interface FileNode {
  name: string;
  path: string;
  is_dir: boolean;
  children: FileNode[] | null;
}

export interface RecentProject {
  name: string;
  path: string;
  shortPath: string;
  lastUsed: number;
}

export interface FileChangeEvent {
  kind: 'created' | 'modified' | 'removed';
  paths: string[];
  root: string;
}

export interface SlashCommand {
  name: string;
  description: string;
  source: 'builtin' | 'global' | 'project';
  has_args: boolean;
}

export interface SkillInfo {
  name: string;
  description: string;
  path: string;
  scope: 'global' | 'project';
  disable_model_invocation?: boolean;
  user_invocable?: boolean;
  allowed_tools?: string[];
  argument_hint?: string;
  model?: string;
  context?: string;
  agent?: string;
  version?: string;
}

export interface SkillTranslationItem {
  key: string;
  name: string;
  description: string;
}

export interface SkillTranslation {
  key: string;
  name: string;
  description: string;
}

export interface SkillTranslationConfig {
  baseUrl: string;
  apiFormat: 'anthropic' | 'openai';
  apiKey: string;
  model: string;
  proxyUrl?: string;
}

export interface ClaudePluginSource {
  source?: string;
  url?: string;
  path?: string;
  ref?: string;
  sha?: string;
}

export interface ClaudePluginInfo {
  pluginId: string;
  name: string;
  description?: string;
  marketplaceName?: string;
  version?: string;
  source?: ClaudePluginSource | string;
  installCount?: number;
  enabled?: boolean;
}

export interface ClaudePluginListResult {
  installed: ClaudePluginInfo[];
  available: ClaudePluginInfo[];
}

export interface CliStatus {
  installed: boolean;
  path: string | null;
  version: string | null;
  version_compatible: boolean;
  git_bash_missing: boolean;
}

export interface CliCandidate {
  path: string;
  source: 'official' | 'system' | 'appLocal' | 'versionManager' | 'dynamic';
  isNative: boolean;
  version: string | null;
  issues: string[];
}

export interface CleanupResult {
  removed: string[];
  skipped: { path: string; reason: string }[];
}

export interface AuthStatus {
  authenticated: boolean;
  unknown?: boolean;
}

export interface StepResult {
  ok: boolean;
  message: string;
}

export interface ConnectionTestResult {
  connectivity: StepResult;
  auth: StepResult;
  model: StepResult;
}

export interface SetupOutputEvent {
  stream: 'stdout' | 'stderr';
  line: string;
}

export interface SetupExitEvent {
  code: number;
}

export interface DownloadProgressEvent {
  downloaded: number;
  total: number;
  percent: number;
  phase:
    | 'version'
    | 'downloading'
    | 'installing'
    | 'complete'
    | 'native_version'
    | 'native_manifest'
    | 'native_download'
    | 'native_verify'
    | 'native_install'
    | 'npm_fallback'
    | 'node_downloading'
    | 'node_extracting'
    | 'node_complete'
    | 'git_downloading'
    | 'git_extracting'
    | 'git_complete';
}

export interface NodeEnvStatus {
  node_available: boolean;
  node_version: string | null;
  node_source: string | null;
  npm_available: boolean;
}

export interface LocalModelInfo {
  name: string;
  id: string;
  size: string;
  modified: string;
}

export interface LocalModelServiceStatus {
  installed: boolean;
  version: string | null;
  models: LocalModelInfo[];
  error: string | null;
}

export interface LocalModelPullEvent {
  model: string;
  stream: 'stdout' | 'stderr' | 'status';
  line: string;
}

export interface ProvidersFile {
  version: number;
  activeProviderId: string | null;
  providers: {
    id: string;
    name: string;
    baseUrl: string;
    apiFormat: string;
    apiKey?: string;
    modelMappings: { tier: string; providerModel: string }[];
    extra_env?: Record<string, string>;
    preset?: string;
    createdAt: number;
    updatedAt: number;
  }[];
}

export interface UnifiedCommand {
  name: string;
  description: string;
  source: 'builtin' | 'global' | 'project';
  category: 'builtin' | 'command' | 'skill';
  has_args: boolean;
  path?: string;
  immediate: boolean;
  execution?: 'ui' | 'cli' | 'session';
}

export interface PermissionRequest {
  request_id: string;
  tool_name: string;
  input: Record<string, unknown>;
  description?: string;
  tool_use_id?: string;
}

export type BridgeMode = 'tauri' | 'remote';

export const REMOTE_STORAGE_KEY = 'tokenicode-remote-connection';
export const REMOTE_TOKEN_KEY = 'tokenicode-remote-token';

export interface RemoteConnectionConfig {
  baseUrl: string;
  token?: string;
}