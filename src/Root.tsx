import { useState } from 'react';
import App from './App';
import { RemoteConnectPage } from './components/remote/RemoteConnectPage';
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
    return (
      <div className="h-dvh max-h-dvh flex flex-col overflow-hidden">
        <div className="bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs px-4 py-2 text-center border-b border-amber-500/20 shrink-0">
          Web 远程模式：请确保电脑端已运行 <code className="mx-1">tokenicode-server</code>。添加项目时可在电脑上浏览文件夹。
        </div>
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <App />
        </div>
      </div>
    );
  }

  return <App />;
}

export function Root() {
  return <WebBootstrap />;
}