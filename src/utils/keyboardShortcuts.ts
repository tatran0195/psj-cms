// Global keyboard shortcut manager — binds common editor/document shortcuts.
// Returns a cleanup function for use in useEffect.

import { useEffect } from 'react';

export type ShortcutAction =
  | 'search'
  | 'edit'
  | 'diff'
  | 'history'
  | 'new-doc'
  | 'nav-prev'
  | 'nav-next'
  | 'assets'
  | 'theme'
  | 'help';

interface ShortcutMap {
  action: ShortcutAction;
  key: string;
  meta: boolean;
  ctrl: boolean;
  shift?: boolean;
  alt?: boolean;
  // Optional: only fire when no input/textarea is focused
  skipWhenEditing?: boolean;
}

const DEFAULT_SHORTCUTS: ShortcutMap[] = [
  { action: 'search', key: 'k', meta: true, ctrl: true, skipWhenEditing: false },
  { action: 'edit', key: 'e', meta: true, ctrl: true, skipWhenEditing: true },
  { action: 'diff', key: 'd', meta: true, ctrl: true, skipWhenEditing: true },
  { action: 'history', key: 'h', meta: true, ctrl: true, skipWhenEditing: true },
  { action: 'new-doc', key: 'n', meta: true, ctrl: true, skipWhenEditing: true },
  { action: 'nav-prev', key: '[', meta: true, ctrl: true, skipWhenEditing: true },
  { action: 'nav-next', key: ']', meta: true, ctrl: true, skipWhenEditing: true },
  { action: 'assets', key: 'i', meta: true, ctrl: true, skipWhenEditing: true },
  { action: 'theme', key: 'j', meta: true, ctrl: true, skipWhenEditing: true },
];

export function useKeyboardShortcuts(
  handler: (action: ShortcutAction) => void,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const isEditing =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement)?.isContentEditable;

      // `?` opens shortcut help (no modifier, not while typing)
      if (e.key === '?' && !e.metaKey && !e.ctrlKey && !isEditing) {
        e.preventDefault();
        handler('help');
        return;
      }

      for (const s of DEFAULT_SHORTCUTS) {
        if (s.key !== e.key.toLowerCase()) continue;
        if ((e.metaKey || e.ctrlKey) !== (s.meta || s.ctrl)) continue;
        if (s.skipWhenEditing && isEditing) continue;

        e.preventDefault();
        handler(s.action);
        return;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handler, enabled]);
}

// Export shortcut hints for the UI
export function shortcutLabel(action: ShortcutAction): string {
  if (action === 'help') return '?';
  const s = DEFAULT_SHORTCUTS.find((s) => s.action === action);
  if (!s) return '';
  const mod = navigator.platform.toUpperCase().indexOf('MAC') >= 0 ? '⌘' : 'Ctrl+';
  return `${mod}${s.key.toUpperCase()}`;
}
