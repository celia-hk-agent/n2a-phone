import {afterEach, describe, expect, it, vi} from 'vitest';
import {hasLocalVoice, voiceApi} from '../phone/mobile/voiceClient';

afterEach(() => vi.unstubAllGlobals());

describe('phone voice client', () => {
  it('reports voice unavailable without a host key', () => {
    vi.stubGlobal('document', {querySelector: () => null});
    expect(hasLocalVoice()).toBe(false);
  });
  it('establishes a same-origin session before sending the host key', async () => {
    vi.stubGlobal('document', {querySelector: () => ({content: 'test-key'})});
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ok: true, json: async () => ({ok: true})})
      .mockResolvedValueOnce({ok: true, json: async () => ({ok: true, data: {ready: true}})});
    vi.stubGlobal('fetch', fetchMock);
    expect(await voiceApi('state')).toEqual({ready: true});
    expect(fetchMock.mock.calls[0][0]).toBe('/api/studio/session');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/studio/voice/state');
    expect(fetchMock.mock.calls[1][1].headers['X-N2A-Voice-Key']).toBe('test-key');
  });
});
