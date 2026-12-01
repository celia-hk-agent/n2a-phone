import { create } from "zustand";
/** OS overlay navigation, separate from simulated App activity navigation. */
export const useXNavigation = create<{
  stack: string[];
  runId?: string;
  surface?: string;
}>(() => ({ stack: [] }));
export function pushX(route: string) {
  useXNavigation.setState((s) => ({ stack: [...s.stack, route] }));
}
export function backX() {
  useXNavigation.setState((s) => ({ stack: s.stack.slice(0, -1) }));
}
export function resetX(runId: string) {
  if (useXNavigation.getState().runId !== runId)
    useXNavigation.setState({ runId, stack: [] });
}

export function activateXSurface(surface: string) {
  if (useXNavigation.getState().surface !== surface)
    useXNavigation.setState({ surface, stack: [] });
}
export function clearXDetails() {
  useXNavigation.setState({ stack: [] });
}
