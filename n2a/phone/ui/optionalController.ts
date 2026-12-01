/** A single accepted presentation per phone session; loading never owns business state. */
export type OptionalUIFallbackReason = 'blocked' | 'load-failed';
export type OptionalUITransitionGuard = {
  /** Read live pending/draft/delivery/scripted-input state at the actual commit boundary. */
  canCommit: () => boolean;
  /** Restore the selector to original and tell the parent, preserving all current input. */
  onFallback: (reason: OptionalUIFallbackReason) => void;
};
export type OptionalUISnapshot<T> = {
  module: T | null;
  loading: boolean;
  error: OptionalUIFallbackReason | null;
};

export function createOptionalUIController<T>(load: () => Promise<T>) {
  let snapshot: OptionalUISnapshot<T> = { module: null, loading: false, error: null };
  let requested: 'original' | 'xiaoyi-v3' = 'original';
  let guard: OptionalUITransitionGuard | undefined;
  let generation = 0;
  let modulePromise: Promise<T> | undefined;
  const listeners = new Set<() => void>();
  const publish = (next: OptionalUISnapshot<T>) => {
    snapshot = next;
    listeners.forEach(listener => listener());
  };
  const available = () => {
    try { return guard?.canCommit() === true; } catch { return false; }
  };
  const fallback = (reason: OptionalUIFallbackReason, ticket: number) => {
    if (ticket !== generation || requested !== 'xiaoyi-v3') return;
    // Invalidate before callbacks: the selector rollback cannot start another transition.
    generation++;
    requested = 'original';
    publish({ module: null, loading: false, error: reason });
    guard?.onFallback(reason);
  };
  function request(version: 'original' | 'xiaoyi-v3') {
    if (version === requested) return;
    requested = version;
    const ticket = ++generation;
    if (version === 'original') {
      // Immediate requests are already guarded by the bridge. Cancels any old import.
      publish({ module: null, loading: false, error: null });
      return;
    }
    if (!available()) { fallback('blocked', ticket); return; }
    publish({ module: null, loading: true, error: null });
    modulePromise ??= Promise.resolve().then(load).catch(error => { modulePromise = undefined; throw error; });
    void modulePromise.then(module => {
      if (ticket !== generation || requested !== 'xiaoyi-v3') return;
      // The original surface remained usable during download. Its state may have changed.
      if (!available()) { fallback('blocked', ticket); return; }
      publish({ module, loading: false, error: null });
    }, () => fallback('load-failed', ticket));
  }
  return {
    configure(next: OptionalUITransitionGuard) { guard = next; },
    request,
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
}
