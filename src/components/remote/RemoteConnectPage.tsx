import { useState } from 'react';
import {
  clearRemoteConnection,
  loadRemoteConnection,
  saveRemoteConnection,
} from '../../lib/bridge/runtime';
import { remoteBridge } from '../../lib/bridge/remote';

export function RemoteConnectPage({ onConnected }: { onConnected: () => void }) {
  const existing = loadRemoteConnection();
  const [baseUrl, setBaseUrl] = useState(existing?.baseUrl ?? '');
  const [token, setToken] = useState(existing?.token ?? '');
  const [status, setStatus] = useState<'idle' | 'testing' | 'ok' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleTest = async () => {
    setStatus('testing');
    setMessage('');
    try {
      saveRemoteConnection({ baseUrl: baseUrl.trim(), token: token.trim() });
      const health = await remoteBridge.ping();
      setStatus('ok');
      setMessage(health.version ? `已连接 · 服务版本 ${health.version}` : '已连接');
      onConnected();
    } catch (e) {
      setStatus('error');
      setMessage(e instanceof Error ? e.message : String(e));
      clearRemoteConnection();
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-6 bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-6 shadow-lg">
        <div>
          <h1 className="text-xl font-semibold">连接电脑上的 Tokenicode 服务</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            在手机或浏览器中输入电脑局域网地址（例如 <code className="text-xs">http://192.168.1.10:8787</code>
            ）。Claude CLI 与项目文件保留在电脑上。
          </p>
        </div>

        <label className="block text-sm">
          <span className="text-[var(--text-muted)]">服务地址</span>
          <input
            className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)]"
            placeholder="http://127.0.0.1:8787"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            autoComplete="url"
          />
        </label>

        <label className="block text-sm">
          <span className="text-[var(--text-muted)]">访问令牌（必填，见电脑端 ~/.tokenicode/remote_token 或 TOKENICODE_REMOTE_TOKEN）</span>
          <input
            className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)]"
            type="password"
            placeholder="Bearer token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            autoComplete="off"
          />
        </label>

        {message ? (
          <p
            className={`text-sm ${status === 'error' ? 'text-red-500' : 'text-[var(--text-muted)]'}`}
            role="status"
          >
            {message}
          </p>
        ) : null}

        <div className="flex gap-3">
          <button
            type="button"
            className="flex-1 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            disabled={!baseUrl.trim() || !token.trim() || status === 'testing'}
            onClick={() => void handleTest()}
          >
            {status === 'testing' ? '正在连接…' : '保存并连接'}
          </button>
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          第一期：会话列表与健康检查；完整聊天流式能力随服务端 API 逐步开放。桌面版仍可使用 Tauri 本机模式。
        </p>
      </div>
    </div>
  );
}