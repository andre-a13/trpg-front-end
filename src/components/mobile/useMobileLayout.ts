import { useSyncExternalStore } from "react";

const query = "(max-width: 700px)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(query);
  media?.addEventListener("change", onChange);
  return () => media?.removeEventListener("change", onChange);
}

function getSnapshot() {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.(query).matches);
}

export default function useMobileLayout() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
