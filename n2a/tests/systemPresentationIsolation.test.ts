import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SystemPresentationProvider, presentationArtwork, type SystemPresentationPolicy } from '../os/presentation/SystemPresentation';
import { modernWidgetKind, LEGACY_WEATHER_WIDGET, LEGACY_DECORATION_WIDGET } from '../os/launcher/widgetData';
import type { AppManifest } from '../os/types/manifest';

vi.mock('../os/ThemeContext', () => ({ useTheme: () => ({ version: 1, themeService: { getAppIcon: () => '/main-theme.png' } }) }));
import { AppIcon } from '../os/components/AppIcon';
const manifest = { id: 'test', packageName: 'test.pkg', displayName: 'Test', icon: '/manifest.png' } as AppManifest;
const policy: SystemPresentationPolicy = { id: 'xiaoyi-v3', resolveAppArtwork: () => '/optional.png' };

describe('OS presentation is opt-in', () => {
  it('keeps main theme and manifest priority by default', () => {
    expect(presentationArtwork(undefined, manifest)).toBeUndefined();
    const main = renderToStaticMarkup(React.createElement(AppIcon, { manifest, size: 48 }));
    expect(main).toContain('/main-theme.png');
    expect(main).not.toContain('/optional.png');
    const preferred = renderToStaticMarkup(React.createElement(AppIcon, { manifest: { ...manifest, preferManifestIcon: true }, size: 48 }));
    expect(preferred).toContain('/manifest.png');
    expect(preferred).not.toContain('/main-theme.png');
  });
  it('uses optional artwork only with an injected policy; manifest opt-outs still win', () => {
    expect(presentationArtwork(policy, { ...manifest, preferManifestIcon: true })).toBeUndefined();
    const optional = renderToStaticMarkup(React.createElement(SystemPresentationProvider, { value: policy }, React.createElement(AppIcon, { manifest, size: 48 })));
    expect(optional).toContain('/optional.png');
    expect(optional).not.toContain('/main-theme.png');
  });
  it('projects legacy widgets without changing their persisted identity', () => {
    const weather = Object.freeze({ widgetType: 'wmr', widgetId: LEGACY_WEATHER_WIDGET });
    const calendar = Object.freeze({ widgetType: 'wmr', widgetId: LEGACY_DECORATION_WIDGET });
    expect(modernWidgetKind(weather)).toBe('weather');
    expect(modernWidgetKind(calendar)).toBe('calendar');
    expect(weather).toEqual({ widgetType: 'wmr', widgetId: LEGACY_WEATHER_WIDGET });
    expect(calendar.widgetType).toBe('wmr');
    expect(modernWidgetKind({widgetType:'wmr',widgetId:'custom-widget'})).toBe('wmr');
  });
});

import { feishuChats } from '../phone/ui/xiaoyi-v3/model';
import type { PhoneState } from '../shared/types';
describe('latest main source adapter', () => {
  it('reads only native phoneApps Feishu titles and senders', () => {
    const chat={id:'group',title:'Project team',kind:'group',members:[],messages:[{id:'m1',senderName:'Alice',content:'Meeting at 3',timestamp:1}]};
    const state={phoneApps:{feishu:{chats:[chat]}},feishu:{chats:[{id:'legacy'}]}} as unknown as PhoneState;
    expect(feishuChats(state)).toEqual([chat]);
    expect(feishuChats(state)[0].title).toBe('Project team');
    expect(feishuChats(state)[0].messages[0].senderName).toBe('Alice');
    expect(feishuChats({} as PhoneState)).toEqual([]);
  });
});

import { resolveUI, uiOptions, uiVersions } from '../phone/ui/registry';
describe('available UI registry', () => {
  it('keeps original default and treats historical or unknown links as original', () => {
    for (const value of [undefined, null, '', 'celia-v1', 'celia-v2', 'unknown']) expect(resolveUI(value)).toBe('original');
    expect(resolveUI('original')).toBe('original');
    expect(resolveUI('xiaoyi-v3')).toBe('xiaoyi-v3');
  });
  it('advertises only implemented optional runtime and records its integration revision', () => {
    expect(uiOptions().map(v=>v.id)).toEqual(['original','xiaoyi-v3']);
    expect(uiOptions('original')).toEqual(uiOptions('xiaoyi-v3'));
    expect(uiVersions.find(v=>v.id==='xiaoyi-v3')?.revision).toBe('2026.11.19.2');
  });
});
