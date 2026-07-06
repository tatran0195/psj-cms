// ─── User preferences store ──────────────────────────────────────────────────
// localStorage-backed favorites + recently-viewed tracking with a React hook.
// In production this would sync to the SQLite `user_prefs` table.

import { useSyncExternalStore, useCallback } from 'react';

const RECENTS_KEY = 'psj-recents';
const FAVORITES_KEY = 'psj-favorites';
const MAX_RECENTS = 8;

type Listener = () => void;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l());
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* quota / private mode — ignore */
  }
}

// ── Recents ──────────────────────────────────────────────────────────────────

export interface RecentEntry {
  path: string;
  title: string;
  visitedAt: number;
}

let recentsCache: RecentEntry[] = readJson<RecentEntry[]>(RECENTS_KEY, []);

export function pushRecent(path: string, title: string) {
  const next = [
    { path, title, visitedAt: Date.now() },
    ...recentsCache.filter((r) => r.path !== path),
  ].slice(0, MAX_RECENTS);
  recentsCache = next;
  writeJson(RECENTS_KEY, next);
  emit();
}

// ── Favorites ────────────────────────────────────────────────────────────────

export interface FavoriteEntry {
  path: string;
  title: string;
}

let favoritesCache: FavoriteEntry[] = readJson<FavoriteEntry[]>(FAVORITES_KEY, []);

export function toggleFavorite(path: string, title: string): boolean {
  const exists = favoritesCache.some((f) => f.path === path);
  favoritesCache = exists
    ? favoritesCache.filter((f) => f.path !== path)
    : [...favoritesCache, { path, title }];
  writeJson(FAVORITES_KEY, favoritesCache);
  emit();
  return !exists;
}

export function isFavorite(path: string): boolean {
  return favoritesCache.some((f) => f.path === path);
}

// ── React bindings ───────────────────────────────────────────────────────────

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useRecents(): RecentEntry[] {
  return useSyncExternalStore(subscribe, () => recentsCache);
}

export function useFavorites(): FavoriteEntry[] {
  return useSyncExternalStore(subscribe, () => favoritesCache);
}

export function useIsFavorite(path: string): boolean {
  const favs = useFavorites();
  return favs.some((f) => f.path === path);
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function useToggleFavorite() {
  return useCallback((path: string, title: string) => toggleFavorite(path, title), []);
}
