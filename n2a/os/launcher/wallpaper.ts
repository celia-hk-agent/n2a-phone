import type {CSSProperties} from 'react';
import type {LauncherWallpaper} from './types';

/** Shared image stack for the desktop and optional adjacent system pages. */
export function launcherWallpaperStyle(wallpaper:LauncherWallpaper,fallback?:string):CSSProperties {
  const images=[...new Set([wallpaper.imageUrl,fallback].filter((url):url is string=>!!url))];
  return {backgroundImage:images.length?images.map(url=>`url(${JSON.stringify(url)})`).join(', '):'none',
    backgroundSize:'cover',backgroundPosition:'center',backgroundRepeat:'no-repeat'};
}
