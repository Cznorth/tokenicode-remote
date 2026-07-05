import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { useIsMobileLayout } from '../../hooks/useIsMobileLayout';
import { useCloseOnOutsidePress } from '../../hooks/useCloseOnOutsidePress';

type Align = 'left' | 'right';

export function ChatToolbarDropdownMenu({
  open,
  anchorRef,
  align,
  className = '',
  children,
  onClose,
}: {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  align: Align;
  className?: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const isMobileLayout = useIsMobileLayout();
  const menuRef = useRef<HTMLDivElement>(null);
  const [fixedPos, setFixedPos] = useState<{
    left?: number;
    right?: number;
    bottom: number;
    minWidth?: number;
  } | null>(null);

  useCloseOnOutsidePress(open, anchorRef, onClose, menuRef);

  useLayoutEffect(() => {
    if (!open || !isMobileLayout) {
      setFixedPos(null);
      return;
    }
    const measure = () => {
      const el = anchorRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const gap = 6;
      const bottom = Math.max(0, window.innerHeight - r.top + gap);
      if (align === 'left') {
        setFixedPos({
          left: Math.max(8, Math.min(r.left, window.innerWidth - 8)),
          bottom,
          minWidth: Math.min(200, window.innerWidth - 16),
        });
      } else {
        setFixedPos({
          right: Math.max(8, window.innerWidth - r.right),
          bottom,
          minWidth: Math.min(224, window.innerWidth - 16),
        });
      }
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [open, isMobileLayout, align, anchorRef]);

  if (!open) return null;

  const panelBase =
    'bg-bg-card border border-border-subtle shadow-lg py-1 animate-fade-in ' +
    'max-h-[min(50vh,320px)] overflow-y-auto overscroll-y-contain rounded-lg';

  if (isMobileLayout && fixedPos) {
    return createPortal(
      <div
        ref={menuRef}
        data-chat-toolbar-dropdown
        className={`fixed z-[610] ${panelBase} ${className}`}
        style={{
          bottom: fixedPos.bottom,
          left: fixedPos.left,
          right: fixedPos.right,
          minWidth: fixedPos.minWidth,
        }}
      >
        {children}
      </div>,
      document.body,
    );
  }

  const horiz = align === 'right' ? 'right-0' : 'left-0';
  return (
    <div
      ref={menuRef}
      data-chat-toolbar-dropdown
      className={`absolute bottom-full ${horiz} mb-1 z-50 ${panelBase} ${className}`}
    >
      {children}
    </div>
  );
}