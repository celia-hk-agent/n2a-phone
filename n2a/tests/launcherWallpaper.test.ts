import {describe,it,expect} from 'vitest';
import {launcherWallpaperStyle} from '../os/launcher/wallpaper';

describe('launcher wallpaper shared presentation',()=>{
  it('preserves a custom image ahead of the optional fallback without changing its input',()=>{
    const choice={kind:'image' as const,imageUrl:'/wallpapers/my room.jpg'};
    const before=structuredClone(choice);
    expect(launcherWallpaperStyle(choice,'/fallback.webp')).toEqual({backgroundImage:'url("/wallpapers/my room.jpg"), url("/fallback.webp")',backgroundSize:'cover',backgroundPosition:'center',backgroundRepeat:'no-repeat'});
    expect(choice).toEqual(before);
  });
  it('keeps URL punctuation quoted and does not add a blank or duplicate image layer',()=>{
    expect(launcherWallpaperStyle({kind:'image',imageUrl:'/image(2).jpg'}).backgroundImage).toBe('url("/image(2).jpg")');
    expect(launcherWallpaperStyle({kind:'image',imageUrl:''},'/fallback.webp').backgroundImage).toBe('url("/fallback.webp")');
    expect(launcherWallpaperStyle({kind:'image',imageUrl:'/same'},'/same').backgroundImage).toBe('url("/same")');
  });
});
