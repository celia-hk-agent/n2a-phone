import type { AppManifest } from '../../os/types/manifest';
import { IcLauncher } from './res/icons';
export const manifest: AppManifest = {
  id: 'email', packageName: 'dev.mobilegym.email', displayName: '邮件', displayNameEn: 'Mail',
  version: '1.0.0', versionCode: 1, type: 'plugin', icon: IcLauncher,
  iconBackground: '#2563eb', iconForeground: '#ffffff', designViewportWidth: 360,
  theme: { colors: {
    primary: '#2563eb', primaryDark: '#1d4ed8', background: '#f6f8fc', surface: '#ffffff',
    textPrimary: '#17243c', textSecondary: '#6b7890', border: '#e5eaf2',
    statusBarForeground: 'dark', navigationBarForeground: 'dark',
  } },
};
