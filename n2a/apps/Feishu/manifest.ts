import type { AppManifest } from '../../os/types/manifest';
import { IcLauncher } from './res/icons';
export const manifest: AppManifest = {
  id: 'feishu', packageName: 'dev.mobilegym.feishu', displayName: '飞书', displayNameEn: 'Feishu', aliases: ['Lark'],
  version: '1.0.0', versionCode: 1, type: 'plugin', icon: IcLauncher,
  iconBackground: '#3370ff', iconForeground: '#ffffff', designViewportWidth: 360,
  theme: { colors: {
    primary: '#3370ff', primaryDark: '#245bdb', background: '#f2f5fb', surface: '#ffffff',
    textPrimary: '#1f2329', textSecondary: '#646a73', border: '#e4e8ef',
    statusBarForeground: 'dark', navigationBarForeground: 'dark',
  } },
};
