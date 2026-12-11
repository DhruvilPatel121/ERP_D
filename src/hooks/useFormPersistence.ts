import { useEffect, useRef, useState, useCallback } from 'react';
import { useLocation } from 'react-router-dom';

interface FormPersistenceOptions {
  onSave?: (data?: any) => any;
  onLoad?: (data: any) => void;
  onClear?: () => void;
  enabled?: boolean;
}

// Track paths whose tab was just closed so unmounting forms do NOT re-save stale drafts
const suppressedSavePaths = new Set<string>();

/**
 * Clear all persisted form & view state for a given route path (e.g. when a tab is closed).
 */
export function clearPersistenceForPath(path: string) {
  suppressedSavePaths.add(path);
  const prefix = `form_persistence_${path}_`;
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith(prefix)) {
      localStorage.removeItem(key);
    }
  });
  sessionStorage.removeItem(`tab_view_${path}`);
}

/**
 * Persist a page's active view (e.g. "new" or "add") in sessionStorage while its tab is open,
 * so switching to another tab and returning keeps the form open, while closing the tab or
 * cancelling/submitting resets back to the default view.
 */
export function useTabViewPersistence<T extends string>(
  path: string,
  defaultView: T,
  persistableViews: T[],
): [T, (next: T) => void] {
  const [view, setViewState] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem(`tab_view_${path}`) as T | null;
      if (saved && persistableViews.includes(saved)) {
        return saved;
      }
    } catch {
      // ignore
    }
    return defaultView;
  });

  const setView = useCallback(
    (next: T) => {
      setViewState(next);
      try {
        if (persistableViews.includes(next)) {
          sessionStorage.setItem(`tab_view_${path}`, next);
        } else {
          sessionStorage.removeItem(`tab_view_${path}`);
        }
      } catch {
        // ignore
      }
    },
    [path, persistableViews],
  );

  return [view, setView];
}

/**
 * Hook to persist form data when switching between tabs/pages.
 * Saves form data to localStorage on unmount (unless cleared or tab-closed) and restores it when returning.
 */
export function useFormPersistence<T = any>(
  formKey: string,
  options: FormPersistenceOptions = {}
) {
  const { onSave, onLoad, onClear, enabled = true } = options;
  const location = useLocation();
  const hasSaved = useRef(false);
  const hasLoaded = useRef(false);

  const onSaveRef = useRef(onSave);
  const onLoadRef = useRef(onLoad);
  const onClearRef = useRef(onClear);
  onSaveRef.current = onSave;
  onLoadRef.current = onLoad;
  onClearRef.current = onClear;

  const currentPath = location.pathname;
  const storageKey = `form_persistence_${currentPath}_${formKey}`;

  // Allow saving again once a new form instance mounts for this path
  useEffect(() => {
    suppressedSavePaths.delete(currentPath);
  }, [currentPath]);

  // Save form data when component unmounts (e.g., switching tabs) unless cleared or tab closed
  useEffect(() => {
    if (!enabled) return;

    return () => {
      if (suppressedSavePaths.has(currentPath)) {
        return;
      }
      if (hasSaved.current && onSaveRef.current) {
        const data = onSaveRef.current();
        if (data) {
          localStorage.setItem(storageKey, JSON.stringify(data));
        }
      }
    };
  }, [storageKey, enabled, currentPath]);

  // Load form data when component mounts
  useEffect(() => {
    if (!enabled || hasLoaded.current) return;

    try {
      const savedData = localStorage.getItem(storageKey);
      if (savedData && onLoadRef.current) {
        const data = JSON.parse(savedData);
        onLoadRef.current(data);
        hasLoaded.current = true;
      }
    } catch (error) {
      console.error('Failed to load form data:', error);
    }
  }, [storageKey, enabled]);

  // Clear form data when user explicitly saves or cancels
  const clearPersistence = useCallback(() => {
    localStorage.removeItem(storageKey);
    hasSaved.current = false;
    hasLoaded.current = false;
    if (onClearRef.current) {
      onClearRef.current();
    }
  }, [storageKey]);

  // Mark that form has data to save
  const markAsDirty = useCallback(() => {
    hasSaved.current = true;
  }, []);

  return {
    clearPersistence,
    markAsDirty,
    hasData: localStorage.getItem(storageKey) !== null,
  };
}
