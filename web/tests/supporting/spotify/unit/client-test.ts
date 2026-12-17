import { describe, expect, test, vi } from 'vitest';

// deep import (not the #support/spotify barrel): the barrel's component graph
// pulls decorators that the vitest transform cannot apply
import { SpotifyClient } from '../../../../src/support/spotify/client';

// the interpreter chains transitions through promise microtasks; a few
// macrotask ticks drain them all
const tick = async () => {
  await new Promise((resolve) => globalThis.setTimeout(resolve, 0));
};

describe('Spotify | Unit | Client | machine wiring', () => {
  // Regression: the `statechart` field's setup callback runs while the class
  // is still initializing (before the service methods exist), so the machine
  // services must resolve `this.*` lazily. Eagerly destructured, invoking
  // `connectPlayer` threw "connectPlayer is not a function" right after auth
  // and `loadDevices.perform()` on undefined — see errors.md.
  test('authenticate invokes services through the live instance', async () => {
    const client = new SpotifyClient();

    vi.spyOn(client.api, 'getMe').mockResolvedValue({ id: 'tester' } as never);

    const connectPlayer = vi.spyOn(client, 'connectPlayer').mockImplementation(async () => {
      /* no SDK roundtrip */
    });
    const getPlaybackState = vi
      .spyOn(client.player, 'getPlaybackState')
      .mockResolvedValue(undefined as never);

    expect(await client.authenticate('token')).toBe(true);

    expect(client.authenticated).toBe(true);
    expect(connectPlayer).toHaveBeenCalledTimes(1);
    expect(connectPlayer).toHaveBeenCalledWith('token');
    expect(getPlaybackState).toHaveBeenCalled();
  });

  // Regression: `ready` matched `{ authenticated: 'ready' }`, but
  // `authenticated` is a parallel state ({ device, playback } regions), so the
  // flat path could never match — Dance Mix kept showing "select player" even
  // after the web player was connected and selected.
  test('a selected device marks the client ready for playback', async () => {
    const client = new SpotifyClient();

    vi.spyOn(client.api, 'getMe').mockResolvedValue({ id: 'tester' } as never);
    vi.spyOn(client.player, 'getPlaybackState').mockResolvedValue(undefined as never);

    const transfer = vi.spyOn(client.api, 'transferMyPlayback').mockResolvedValue({} as never);

    // the SDK connection only counts as successful once the player reports
    // ready — the machine's `hasDevices` guard keys off exactly that
    vi.spyOn(client, 'connectPlayer').mockImplementation(() => {
      (client.player as unknown as { _ready?: boolean })._ready = true;

      return Promise.resolve();
    });

    expect(await client.authenticate('token')).toBe(true);

    expect(client.ready).toBe(false);

    await tick();
    await tick();
    await tick();

    expect(client.ready).toBe(true);
    expect(transfer).toHaveBeenCalledTimes(1);
  });
});
