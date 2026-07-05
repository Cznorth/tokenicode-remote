import { useCallback, useRef, useState } from 'react';
import { getConfiguredBridgeMode } from '../lib/bridge/runtime';
import { RemoteFolderPicker } from '../components/remote/RemoteFolderPicker';

export function useRemoteFolderPicker() {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState<string | undefined>();
  const pendingRef = useRef<((path: string | null) => void) | null>(null);

  const pickRemoteFolder = useCallback((dialogTitle?: string): Promise<string | null> => {
    if (getConfiguredBridgeMode() !== 'remote') {
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      pendingRef.current = resolve;
      setTitle(dialogTitle);
      setOpen(true);
    });
  }, []);

  const handleClose = useCallback(() => {
    setOpen(false);
    pendingRef.current?.(null);
    pendingRef.current = null;
  }, []);

  const handleSelect = useCallback((path: string) => {
    pendingRef.current?.(path);
    pendingRef.current = null;
    setOpen(false);
  }, []);

  const remoteFolderPicker = (
    <RemoteFolderPicker open={open} title={title} onClose={handleClose} onSelect={handleSelect} />
  );

  return { pickRemoteFolder, remoteFolderPicker };
}