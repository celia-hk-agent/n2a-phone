import { useSyncExternalStore } from 'react';
import { useAppStrings } from '../../os/useAppStrings';
import { optionalUIStrings, optionalUIStringsEn } from './res/optional';
import { createOptionalUIController, type OptionalUITransitionGuard } from './optionalController';
import type { UIVersion } from './registry';
import { useUI } from './state';

export type OptionalUIModule = typeof import('./xiaoyi-v3/runtime');
export type OptionalUIState = { module: OptionalUIModule | null; loading: boolean; error: string | null };
export type { OptionalUITransitionGuard, OptionalUIFallbackReason } from './optionalController';
const controller = createOptionalUIController(() => import('./xiaoyi-v3/runtime'));
// One request/acceptance lifecycle for Phone, approvals and conversation together.
useUI.subscribe((state, previous) => {
  if (state.version !== previous.version) controller.request(state.version);
});
/** Installed by the bridge, which owns live safety state and the parent channel. */
export function configureOptionalUITransition(guard: OptionalUITransitionGuard) {
  controller.configure(guard);
  controller.request(useUI.getState().version);
}
/** Consumers never activate their own import or replace a surface independently. */
export function useOptionalUI(_version?: UIVersion): OptionalUIState {
  const snapshot = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  const strings = useAppStrings(optionalUIStrings, optionalUIStringsEn);
  return { module: snapshot.module, loading: snapshot.loading,
    error: snapshot.error === 'blocked' ? strings.switchBlocked : snapshot.error === 'load-failed' ? strings.loadFailed : null };
}
