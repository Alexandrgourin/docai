import { useCallback, useSyncExternalStore } from "react";

const DISMISSED_KEY = "docai_tips_dismissed";
const VIEWS_KEY = "docai_tips_views";

type DismissalState = {
  dismissed: string[];
  views: Record<string, number>;
};

function readState(): DismissalState {
  try {
    const dismissed = JSON.parse(localStorage.getItem(DISMISSED_KEY) || "[]") as string[];
    const views = JSON.parse(localStorage.getItem(VIEWS_KEY) || "{}") as Record<string, number>;
    return { dismissed, views };
  } catch {
    return { dismissed: [], views: {} };
  }
}

let cachedState = readState();
let stateVersion = 0;
const listeners = new Set<() => void>();

function notify() {
  stateVersion++;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return cachedState;
}

export function useTipDismissal() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const dismiss = useCallback((tipId: string) => {
    try {
      const next = [...cachedState.dismissed, tipId];
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
      cachedState = { ...cachedState, dismissed: next };
      notify();
    } catch {
      // localStorage unavailable — degrade gracefully
    }
  }, []);

  const recordView = useCallback((tipId: string) => {
    try {
      const next = { ...cachedState.views, [tipId]: (cachedState.views[tipId] || 0) + 1 };
      localStorage.setItem(VIEWS_KEY, JSON.stringify(next));
      cachedState = { ...cachedState, views: next };
      notify();
    } catch {
      // localStorage unavailable
    }
  }, []);

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(DISMISSED_KEY);
      localStorage.removeItem(VIEWS_KEY);
      cachedState = { dismissed: [], views: {} };
      notify();
    } catch {
      // localStorage unavailable
    }
  }, []);

  return {
    dismissedTips: state.dismissed,
    viewCounts: state.views,
    dismiss,
    recordView,
    reset,
  };
}
