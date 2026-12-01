import { useLayoutEffect, useRef, useState } from "react";

// Volatile reading state, scoped to a run; never part of execution authority.
const positions = new Map<string, number>();
const expanded = new Map<string, boolean>();
export function useReadingPosition(key: string, visible = true) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !visible) return;
    element.scrollTop = positions.get(key) ?? 0;
    const save = () => positions.set(key, element.scrollTop);
    element.addEventListener("scroll", save, { passive: true });
    return () => element.removeEventListener("scroll", save);
  }, [key, visible]);
  return ref;
}
export function useReadingExpansion(key: string) {
  const [value, setValue] = useState(() => expanded.get(key) ?? false);
  useLayoutEffect(() => setValue(expanded.get(key) ?? false), [key]);
  return [
    value,
    (next: boolean) => {
      expanded.set(key, next);
      setValue(next);
    },
  ] as const;
}
