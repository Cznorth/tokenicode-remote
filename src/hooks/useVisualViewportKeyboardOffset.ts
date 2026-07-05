import { useEffect } from 'react';

const CSS_VAR = '--tokenicode-keyboard-offset';

/**
 * iOS Safari / mobile browsers: layout viewport stays tall while the keyboard
 * shrinks the visual viewport. Lift fixed bottom UI by this offset (px).
 */
function updateKeyboardOffset(): void {
  const root = document.documentElement;
  const vv = window.visualViewport;
  if (!vv) {
    root.style.setProperty(CSS_VAR, '0px');
    return;
  }
  const layoutH = window.innerHeight;
  const offset = Math.max(0, Math.round(layoutH - vv.height - vv.offsetTop));
  root.style.setProperty(CSS_VAR, `${offset}px`);
}

export function useVisualViewportKeyboardOffset(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) {
      document.documentElement.style.setProperty(CSS_VAR, '0px');
      return;
    }

    updateKeyboardOffset();

    const vv = window.visualViewport;
    if (!vv) return;

    const onChange = () => {
      requestAnimationFrame(updateKeyboardOffset);
    };

    vv.addEventListener('resize', onChange);
    vv.addEventListener('scroll', onChange);
    window.addEventListener('orientationchange', onChange);

    return () => {
      vv.removeEventListener('resize', onChange);
      vv.removeEventListener('scroll', onChange);
      window.removeEventListener('orientationchange', onChange);
      document.documentElement.style.setProperty(CSS_VAR, '0px');
    };
  }, [enabled]);
}