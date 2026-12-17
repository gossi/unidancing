import { service } from 'ember-polaris-service';
import { test } from 'ember-vitest';
import { describe, expect, vi } from 'vitest';

import { AudioService, playSound } from '#support/audio';

describe('Audio | Integration | Soundboard', () => {
  // deep imports skip the barrel's component graph; `context` is the extended
  // ember-vitest fixture (TestContext with setOwner — same object the qunit
  // setupTest provided)
  test('playSound', async ({ context }) => {
    const audioService = service(context, AudioService);

    const play = vi.spyOn(audioService.soundboard, 'play').mockImplementation(async () => {
      /* captured, nothing sounds */
    });

    await playSound(context.owner)('surprise');
    expect(play).toHaveBeenCalledTimes(1);
    expect(play).toHaveBeenCalledWith('surprise');
  });
});
