import { useState } from 'react';
import App from './App';
import { RemoteConnectPage } from './components/remote/RemoteConnectPage';
import { useIsMobileLayout } from './hooks/useIsMobileLayout';
import { isTauriRuntime, loadRemoteConnection } from './lib/bridge/runtime';

function WebBootstrap() {
  const [ready, setReady] = useState(() => {
    if (isTauriRuntime()) return true;
    return !!loadRemoteConnection()?.baseUrl;
  });

  if (!ready) {
    return <RemoteConnectPage onConnected={() => setReady(true)} />;
  }

  if (!isTauriRuntime()) {
    return <WebRemoteShell />;
  }

  return <App />;
}

function WebRemoteShell() {
  const isMobileLayout = useIsMobileLayout();

  return (
      <div className="h-svh max-h-svh flex flex-col overflow-hidden">
        <div className={`bg-amber-500/10 text-amber-800 dark:text-amber-200 text-center border-b border-amber-500/20 shrink-0
          ${isMobileLayout ? 'text-[10px] leading-snug px-2 py-1.5' : 'text-xs px-4 py-2'}`}>
          {isMobileLayout ? (
            <>Web 远程 · 需运行 <code className="mx-0.5">tokenicode-server</code></>
          ) : (
            <>Web 远程模式：请确保电脑端已运行 <code className="mx-1">tokenicode-server</code>。添加项目时可在电脑上浏览文件夹。</>
          )}
        </div>
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <App />
        </div>
      </div>
  );
}

export function Root() {
  return <WebBootstrap />;
}