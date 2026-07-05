/** Panel classes for toolbar dropdowns above the chat input. */
export function chatToolbarDropdownPanelClass(
  isMobile: boolean,
  align: 'left' | 'right',
): string {
  const base =
    'bg-bg-card border border-border-subtle shadow-lg py-1 animate-fade-in max-h-[min(50vh,320px)] overflow-y-auto overscroll-y-contain';
  const z = isMobile ? 'z-[600]' : 'z-50';
  if (isMobile) {
    const horiz = align === 'right' ? 'right-0' : 'left-0';
    return `absolute top-full ${horiz} mt-1 ${z} ${base} rounded-lg`;
  }
  const horiz = align === 'right' ? 'right-0' : 'left-0';
  return `absolute bottom-full ${horiz} mb-1 ${z} ${base} rounded-lg`;
}