import {expect,it} from 'vitest';
import {DEFAULT_WALLPAPER} from '../os/launcher/layout';
import {resolveXWallpaper,updateXWallpaper,useXWallpaper} from '../phone/ui/xiaoyi-v3/wallpaper';
import bundled from '../phone/ui/celia-v2/assets/wallpaper.webp';
it('replaces the inherited default with the bundled Xiaoyi image without rewriting the layout',()=>{
  const saved={...DEFAULT_WALLPAPER};
  expect(resolveXWallpaper(saved)).toEqual({kind:'image',imageUrl:bundled});
  expect(saved).toEqual(DEFAULT_WALLPAPER);
  updateXWallpaper(resolveXWallpaper(saved));
  expect(useXWallpaper.getState().image).toBe(`url(${JSON.stringify(bundled)})`);
});
it('projects an explicit wallpaper choice for all surfaces, retaining the bundled fallback',()=>{
  const saved={kind:'image' as const,imageUrl:'/wallpapers/personal.jpg'};
  expect(resolveXWallpaper(saved)).toBe(saved);
  updateXWallpaper(resolveXWallpaper(saved));
  expect(useXWallpaper.getState().image).toBe(`url("/wallpapers/personal.jpg"), url(${JSON.stringify(bundled)})`);
  updateXWallpaper(resolveXWallpaper(DEFAULT_WALLPAPER));
});
