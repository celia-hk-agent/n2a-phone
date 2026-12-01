import type {AppManifest} from '../../os/types/manifest';
import {IcLauncher} from './res/icons';
export const manifest: AppManifest = {
  id: 'ctrip', packageName: 'ctrip.android.view', displayName: '携程旅行', displayNameEn: 'Trip.com',
  aliases: ['携程', 'Ctrip', 'Trip.com'], version: '1.0.0', versionCode: 1, type: 'plugin',
  icon: IcLauncher, iconBackground: '#1681ff', iconForeground: '#ffffff', preferManifestIcon: true,
  theme: {colors: {primary:'#087dff', background:'#f4f7fb', surface:'#ffffff', textPrimary:'#172638',
    textSecondary:'#788697', border:'#e7edf3', statusBarForeground:'dark', navigationBarForeground:'dark'}},
};
