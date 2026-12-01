import {create} from 'zustand';
import type {LauncherWallpaper} from '../../../os/launcher/types';
import {launcherWallpaperStyle} from '../../../os/launcher/wallpaper';
import {DEFAULT_WALLPAPER} from '../../../os/launcher/layout';
import fallback from '../celia-v2/assets/wallpaper.webp';

const defaultWallpaper:LauncherWallpaper={kind:'image',imageUrl:fallback};
/** Replace the inherited OS default in Xiaoyi only; keep explicit wallpaper choices. */
export function resolveXWallpaper(wallpaper:LauncherWallpaper):LauncherWallpaper{
  return !wallpaper.imageUrl||wallpaper.imageUrl===DEFAULT_WALLPAPER.imageUrl?defaultWallpaper:wallpaper;
}

/** Shared presentation projection; the saved launcher layout is never rewritten. */
export const useXWallpaper=create<{image:string}>(()=>({image:`url(${JSON.stringify(fallback)})`}));
export function updateXWallpaper(wallpaper:LauncherWallpaper){
  const image=launcherWallpaperStyle(wallpaper,fallback).backgroundImage as string;
  if(useXWallpaper.getState().image!==image)useXWallpaper.setState({image});
}
