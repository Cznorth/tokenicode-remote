import { useEffect, useState } from 'react';
import { useSettingsStore } from '../stores/settingsStore';

/** Matches Tailwind `lg` breakpoint — below this width uses mobile shell. */
export const MOBILE_LAYOUT_MAX_WIDTH = 1023;

export function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.innerWidth <= MOBILE_LAYOUT_MAX_WIDTH;
}

export function useIsMobileLayout(): boolean {
  const [isMobile, setIsMobile] = useState(isMobileViewport);

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_LAYOUT_MAX_WIDTH}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}

/** Close the sidebar overlay when navigating on narrow viewports. */
export function closeSidebarIfMobile(): void {
  if (!isMobileViewport()) return;
  const { sidebarOpen, toggleSidebar } = useSettingsStore.getState();
  if (sidebarOpen) toggleSidebar();
}
