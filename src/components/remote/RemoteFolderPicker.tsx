import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { bridge } from '../../lib/bridge';
import { remoteBridge } from '../../lib/bridge/remote';
import { PICKER_ROOT_SENTINEL } from '../../lib/picker-root';
import { useT } from '../../lib/i18n';

export interface RemoteFolderPickerProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  onSelect: (path: string) => void;
}

interface DirRow {
  name: string;
  path: string;
}

function parentPath(p: string, pickerRoot: string): string | null {
  if (!p || p === pickerRoot) return null;
  const norm = p.replace(/\\/g, '/').replace(/\/+$/, '');
  if (/^[a-zA-Z]:$/i.test(norm)) return pickerRoot;
  if (norm === '' || norm === '/') return pickerRoot;
  const idx = norm.lastIndexOf('/');
  if (idx <= 0) return pickerRoot;
  const parent = norm.slice(0, idx);
  if (/^[a-zA-Z]:$/i.test(parent)) return `${parent}\\`;
  return parent;
}

function isWindowsPlatform(platform: string): boolean {
  return platform === 'windows' || platform === 'win32';
}

export function RemoteFolderPicker({ open, title, onClose, onSelect }: RemoteFolderPickerProps) {
  const t = useT();
  const [pickerRoot, setPickerRoot] = useState(PICKER_ROOT_SENTINEL);
  const [platform, setPlatform] = useState('');
  const [currentPath, setCurrentPath] = useState('');
  const [entries, setEntries] = useState<DirRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadDir = useCallback(async (path: string) => {
    setLoading(true);
    setError('');
    try {
      const list = await bridge.listRemoteDirEntries(path);
      setEntries(list);
      setCurrentPath(path);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void (async () => {
      try {
        const meta = await remoteBridge.getFolderPickerMeta();
        const root = meta.pickerRoot || PICKER_ROOT_SENTINEL;
        setPickerRoot(root);
        setPlatform(meta.platform || '');
        if (isWindowsPlatform(meta.platform || '')) {
          await loadDir(root);
        } else {
          await loadDir(meta.home);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    })();
  }, [open, loadDir]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const parent = parentPath(currentPath, pickerRoot);
  const showThisPc =
    isWindowsPlatform(platform) && currentPath !== pickerRoot;
  const pathLabel =
    currentPath === pickerRoot ? t('remoteFolderPicker.thisPc') : currentPath || '…';
  const canSelectHere = currentPath && currentPath !== pickerRoot;

  return createPortal(
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-border-subtle bg-bg-card shadow-lg flex flex-col max-h-[min(80vh,560px)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-border-subtle shrink-0">
          <h2 className="text-sm font-semibold text-text-primary">
            {title ?? t('remoteFolderPicker.title')}
          </h2>
          <p className="text-xs text-text-muted mt-1">{t('remoteFolderPicker.hint')}</p>
        </div>

        <div className="px-4 py-2 border-b border-border-subtle shrink-0 flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={!parent || loading}
            onClick={() => parent && void loadDir(parent)}
            className="shrink-0 p-1.5 rounded-lg border border-border-subtle text-text-muted hover:bg-bg-secondary disabled:opacity-40"
            title={t('remoteFolderPicker.up')}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M8 12V4M4 8l4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {showThisPc && (
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadDir(pickerRoot)}
              className="shrink-0 px-2 py-1 rounded-lg border border-border-subtle text-[11px] text-text-muted hover:bg-bg-secondary disabled:opacity-40"
            >
              {t('remoteFolderPicker.thisPc')}
            </button>
          )}
          <code className="flex-1 min-w-0 text-[11px] text-text-muted truncate block py-1">
            {pathLabel}
          </code>
        </div>

        <div className="flex-1 overflow-y-auto min-h-[200px] px-2 py-2 bg-bg-card">
          {loading ? (
            <p className="text-sm text-text-muted text-center py-8">{t('remoteFolderPicker.loading')}</p>
          ) : error ? (
            <p className="text-sm text-red-500 text-center py-6 px-2">{error}</p>
          ) : entries.length === 0 ? (
            <p className="text-sm text-text-muted text-center py-8">{t('remoteFolderPicker.empty')}</p>
          ) : (
            <ul className="space-y-0.5">
              {entries.map((row) => (
                <li key={row.path}>
                  <button
                    type="button"
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-sm text-text-primary hover:bg-bg-secondary"
                    onClick={() => void loadDir(row.path)}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      className="shrink-0 text-text-tertiary"
                    >
                      <path d="M2 4h4l2 2h6v7H2V4z" />
                    </svg>
                    <span className="truncate">{row.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="px-4 py-3 border-t border-border-subtle flex gap-2 justify-end shrink-0 bg-bg-card">
          <button
            type="button"
            className="px-4 py-2 rounded-lg text-sm text-text-muted hover:bg-bg-secondary"
            onClick={onClose}
          >
            {t('remoteFolderPicker.cancel')}
          </button>
          <button
            type="button"
            disabled={!canSelectHere || loading}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-accent text-text-inverse disabled:opacity-50"
            onClick={() => {
              if (canSelectHere) {
                onSelect(currentPath);
                onClose();
              }
            }}
          >
            {t('remoteFolderPicker.selectHere')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}