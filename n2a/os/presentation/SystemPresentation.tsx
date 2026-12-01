import React, { createContext, useContext } from 'react';
import type { AppManifest } from '../types/manifest';
import type { LauncherItem, LauncherWallpaper } from '../launcher/types';

/** Presentation-only extensions; the OS owns tasks, layout and permissions. */
export interface SystemPresentationPolicy {
  id: string;
  resolveAppArtwork?: (manifest: AppManifest) => string | undefined;
  iconStyle?: React.CSSProperties;
  trustedLockInput?: boolean;
  launcher?: {
    wallpaperFallback?: string;
    /** Resolve a presentation default without modifying the saved launcher layout. */
    resolveWallpaper?: (wallpaper:LauncherWallpaper) => LauncherWallpaper;
    /** Read-only projection of the wallpaper actually displayed. */
    onWallpaperChange?: (wallpaper:LauncherWallpaper) => void;
    hiddenWmrIds?: readonly string[];
    renderWidget?: (item: Extract<LauncherItem, { kind: 'widget' }>, callbacks: {
      onLaunchApp: (appId: string) => void;
      onLongPress: (anchor: HTMLElement) => void;
    }) => React.ReactNode | undefined;
  };
}
const SystemPresentationContext = createContext<SystemPresentationPolicy | undefined>(undefined);
export const SystemPresentationProvider = SystemPresentationContext.Provider;
export function useSystemPresentation() { return useContext(SystemPresentationContext); }
export function presentationArtwork(policy: SystemPresentationPolicy | undefined, manifest: AppManifest) {
  return manifest.preferManifestIcon ? undefined : policy?.resolveAppArtwork?.(manifest);
}
