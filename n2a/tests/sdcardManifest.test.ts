import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {scanSdcard} from '../os/sdcardManifest';

const manifest = {totalFiles: 1, totalDirectories: 0, files: [{path: '/sdcard/readme.txt', uri: '/sdcard/readme.txt', name: 'readme.txt', mimeType: 'text/plain', size: 5}], directories: []};
const response = () => ({ok: true, status: 200, json: async () => manifest});

beforeEach(() => {
  vi.stubEnv('BASE_URL', '/preview/');
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('preset SD card discovery', () => {
  it('production loads the emitted manifest without probing a dev-only API', async () => {
    vi.stubEnv('DEV', false);
    const fetcher = vi.fn().mockResolvedValue(response()); vi.stubGlobal('fetch', fetcher);
    expect(await scanSdcard()).toEqual(manifest);
    expect(fetcher.mock.calls).toEqual([['/preview/sdcard/manifest.json']]);
  });
  it('development reads the live scan API first', async () => {
    vi.stubEnv('DEV', true);
    const fetcher = vi.fn().mockResolvedValue(response()); vi.stubGlobal('fetch', fetcher);
    expect(await scanSdcard()).toEqual(manifest);
    expect(fetcher.mock.calls).toEqual([['/api/sdcard']]);
  });
  it('a failed development scan falls back to the manifest with a visible warning', async () => {
    vi.stubEnv('DEV', true);
    const fetcher = vi.fn().mockResolvedValueOnce({ok: false, status: 503}).mockResolvedValueOnce(response()); vi.stubGlobal('fetch', fetcher);
    expect(await scanSdcard()).toEqual(manifest);
    expect(fetcher.mock.calls).toEqual([['/api/sdcard'], ['/preview/sdcard/manifest.json']]);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('HTTP 503'));
  });
  it('a disconnected development API preserves the existing static fallback', async () => {
    vi.stubEnv('DEV', true);
    const fetcher = vi.fn().mockRejectedValueOnce(new TypeError('network unavailable')).mockResolvedValueOnce(response()); vi.stubGlobal('fetch', fetcher);
    expect(await scanSdcard()).toEqual(manifest);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(console.warn).toHaveBeenCalled();
  });
  it('missing production manifests remain visible failures, not fake empty data', async () => {
    vi.stubEnv('DEV', false);
    const fetcher = vi.fn().mockResolvedValue({ok: false, status: 404}); vi.stubGlobal('fetch', fetcher);
    expect(await scanSdcard()).toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('HTTP 404'));
  });
  it('invalid manifest JSON reports the failure', async () => {
    vi.stubEnv('DEV', false);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ok: true, json: async () => { throw new SyntaxError('Invalid JSON'); }}));
    expect(await scanSdcard()).toBeNull();
    expect(console.warn).toHaveBeenCalledWith('[FileSystem] SD card manifest unavailable', expect.any(SyntaxError));
  });
});
