import { useEffect } from 'react';

const CSS_VAR = '--tokenicode-keyboard-offset';

/** Android Chrome often shrinks layout viewport with the keyboard — extra bottom offset doubles the lift. */
function isAndroid(): boolean {
  return /Android/i.test(navigator.userAgent);
}

/**
 * iOS Safari: layout viewport stays tall while visual viewport shrinks — lift fixed bottom UI.
 * Android: prefer layout shrink + interactive-widget=resizes-content; only apply residual offset.
 */
function updateKeyboardOffset(layoutBaseline: { current: number }): void {
  const root = document.documentElement;
  const vv = window.visualViewport;
  if (!vv) {
    root.style.setProperty(CSS_VAR, '0px');
    layoutBaseline.current = window.innerHeight;
    return;
  }

  const layoutH = window.innerHeight;
  let offset = Math.max(0, Math.round(layoutH - vv.height - vv.offsetTop));

  if (offset === 0) {
    layoutBaseline.current = layoutH;
    root.style.setProperty(CSS_VAR, '0px');
    return;
  }

  const layoutShrunk = layoutH < layoutBaseline.current - 12;
  if (layoutShrunk) {
    const shrinkPx = Math.max(0, Math.round(layoutBaseline.current - layoutH));
    offset = Math.max(0, offset - shrinkPx);
  }

  // Residual vv gap on Android is often stale / wrong — browser already resized the page.
  if (isAndroid() && layoutShrunk) {
    offset = 0;
  }

  const cap = Math.round(layoutH * 0.85);
  offset = Math.min(offset, cap);

  root.style.setProperty(CSS_VAR, `${offset}px`);
}

export function useVisualViewportKeyboardOffset(enabled: boolean): void {
  useEffect(() => {
    const layoutBaseline = { current: window.innerHeight };

    if (!enabled) {
      document.documentElement.style.setProperty(CSS_VAR, '0px');
      return;
    }

    updateKeyboardOffset(layoutBaseline);

    const vv = window.visualViewport;
    if (!vv) return;

    const onChange = () => {
      requestAnimationFrame(() => updateKeyboardOffset(layoutBaseline));
    };

    vv.addEventListener('resize', onChange);
    vv.addEventListener('scroll', onChange);
    window.addEventListener('resize', onChange);
    window.addEventListener('orientationchange', onChange);

    return () => {
      vv.removeEventListener('resize', onChange);
      vv.removeEventListener('scroll', onChange);
      window.removeEventListener('resize', onChange);
      window.removeEventListener('orientationchange', onChange);
      document.documentElement.style.setProperty(CSS_VAR, '0px');
    };
  }, [enabled]);
}