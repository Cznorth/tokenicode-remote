import { useSettingsStore } from '../stores/settingsStore';
import { isMobileViewport } from '../hooks/useIsMobileLayout';

/** Close the sidebar overlay after navigation on phone-sized viewports. */
export function closeSidebarIfMobile(): void {
  if (!isMobileViewport()) return;
  const { sidebarOpen, toggleSidebar } = useSettingsStore.getState();
  if (sidebarOpen) toggleSidebar();
}
