import {useXNavigation,resetX,clearXDetails} from './navigation';
import React from 'react';
import type { SystemPresentationPolicy } from '../../../os/presentation/SystemPresentation';
import { getAppArtwork } from '../../../os/assets/app-icons';
import mask from '../../../os/assets/app-icons/squircle-mask.svg';
import { LauncherClockWidget, LauncherWeatherWidget, LauncherCalendarWidget } from '../../../os/launcher/LauncherWidgets';
import { modernWidgetKind, LEGACY_WEATHER_WIDGET, LEGACY_DECORATION_WIDGET } from '../../../os/launcher/widgetData';
import wallpaper from '../celia-v2/assets/wallpaper.webp';
import { resolveXWallpaper, updateXWallpaper } from './wallpaper';
import '../../../os/launcher/launcherFooter.css';
import './style.css';
export { XiaoyiOverview as Overview } from './Overview';
export { XiaoyiNotifications as Notifications } from './Notifications';
export { LauncherComposer } from './LauncherComposer';
export { XiaoyiConversationView as ConversationView } from './Conversation';
export { ApprovalLine as Approval } from './Approval';
export const systemPresentation: SystemPresentationPolicy = {
  id: 'xiaoyi-v3',
  resolveAppArtwork: manifest => getAppArtwork(manifest.packageName),
  iconStyle: { maskImage: `url(${mask})`, WebkitMaskImage: `url(${mask})`, maskSize: '100% 100%', WebkitMaskSize: '100% 100%' },
  trustedLockInput: true,
  launcher: {
    wallpaperFallback: wallpaper,
    resolveWallpaper: resolveXWallpaper,
    onWallpaperChange: updateXWallpaper,
    hiddenWmrIds: [LEGACY_WEATHER_WIDGET, LEGACY_DECORATION_WIDGET],
    renderWidget(item, { onLaunchApp, onLongPress }) {
      const kind = modernWidgetKind(item);
      const props = { onLongPress, onClick: () => onLaunchApp(kind) };
      if (kind === 'clock') return <LauncherClockWidget {...props} />;
      if (kind === 'weather') return <LauncherWeatherWidget {...props} />;
      if (kind === 'calendar') return <LauncherCalendarWidget {...props} />;
      return undefined;
    },
  },
};

/** Stable external-store contract keeps optional hooks out of the OS host. */
export const navigation = {
  subscribe: (listener:()=>void) => useXNavigation.subscribe(listener),
  getSnapshot: () => useXNavigation.getState().stack.length > 0,
  resetRun: resetX,
  clearDetails: clearXDetails,
};
