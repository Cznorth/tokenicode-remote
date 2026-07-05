import { useEffect, type RefObject } from 'react';

function nodeInRefs(target: Node, refs: Array<HTMLElement | null>): boolean {
  for (const el of refs) {
    if (el?.contains(target)) return true;
  }
  return false;
}

/**
 * Close a popover when the user presses outside anchor (and optional extra panels, e.g. portaled menus).
 * Defers one frame so the same tap that opened the menu does not immediately close it.
 */
export function useCloseOnOutsidePress(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  onClose: () => void,
  extraRef?: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (!open) return;

    let armed = false;
    const armId = requestAnimationFrame(() => {
      armed = true;
    });

    const handler = (e: Event) => {
      if (!armed) return;
      const target = e.target;
      if (!(target instanceof Node)) return;
      const nodes = [anchorRef.current, extraRef?.current ?? null];
      if (nodeInRefs(target, nodes)) return;
      onClose();
    };

    document.addEventListener('mousedown', handler, true);
    document.addEventListener('touchstart', handler, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(armId);
      document.removeEventListener('mousedown', handler, true);
      document.removeEventListener('touchstart', handler, true);
    };
  }, [open, anchorRef, extraRef, onClose]);
}