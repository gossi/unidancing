import { service } from 'ember-polaris-service';
import { test } from 'ember-vitest';
import { afterEach, describe, expect, vi } from 'vitest';

import { WakeLockService } from '#support/wake-lock';

import type { Mock } from 'vitest';

class FakeSentinel extends EventTarget {
  released = false;

  release = vi.fn(() => {
    this.released = true;
    this.dispatchEvent(new Event('release'));

    return Promise.resolve();
  });
}

// async request() continuations settle one macrotask later
const settle = async () => {
  await new Promise((resolve) => globalThis.setTimeout(resolve, 0));
};

let visibility = 'visible';

const setVisibility = (value: 'visible' | 'hidden') => {
  visibility = value;
  document.dispatchEvent(new Event('visibilitychange'));
};

const defineVisibilityState = () => {
  visibility = 'visible';

  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => visibility
  });
};

const installWakeLock = (request: Mock) => {
  Object.defineProperty(navigator, 'wakeLock', {
    configurable: true,
    writable: true,
    value: { request }
  });
};

const uninstallWakeLock = () => {
  Reflect.deleteProperty(navigator, 'wakeLock');
};

describe('Support | Unit | Wake Lock', () => {
  afterEach(() => {
    uninstallWakeLock();
    Reflect.deleteProperty(document, 'visibilityState');
  });

  test('request once while held, release when the last holder drops', async ({ context }) => {
    defineVisibilityState();

    const sentinel = new FakeSentinel();
    const request = vi.fn().mockResolvedValue(sentinel);

    installWakeLock(request);

    const wakeLock = service(context, WakeLockService);

    wakeLock.hold();
    wakeLock.hold();
    await settle();

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0]?.[0]).toBe('screen');

    // one holder left — the lock must stay
    wakeLock.drop();
    expect(sentinel.release).not.toHaveBeenCalled();

    // last holder gone — the lock goes with it
    wakeLock.drop();
    expect(sentinel.release).toHaveBeenCalledTimes(1);
    expect(sentinel.released).toBe(true);
  });

  test('re-acquire when the page becomes visible again', async ({ context }) => {
    defineVisibilityState();

    const first = new FakeSentinel();
    const second = new FakeSentinel();
    const request = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(second);

    installWakeLock(request);

    const wakeLock = service(context, WakeLockService);

    wakeLock.hold();
    await settle();

    expect(request).toHaveBeenCalledTimes(1);

    // the browser auto-releases the sentinel when the tab goes hidden
    setVisibility('hidden');
    first.dispatchEvent(new Event('release'));
    await settle();

    expect(request).toHaveBeenCalledTimes(1);

    setVisibility('visible');
    await settle();

    expect(request).toHaveBeenCalledTimes(2);

    // nothing to re-acquire once every holder dropped
    wakeLock.drop();
    expect(second.release).toHaveBeenCalledTimes(1);

    setVisibility('hidden');
    setVisibility('visible');
    await settle();

    expect(request).toHaveBeenCalledTimes(2);
  });

  test('no request while the page is hidden', async ({ context }) => {
    defineVisibilityState();

    const request = vi.fn().mockResolvedValue(new FakeSentinel());

    installWakeLock(request);

    const wakeLock = service(context, WakeLockService);

    setVisibility('hidden');
    wakeLock.hold();
    await settle();

    // request() would reject while hidden — skip it instead
    expect(request).not.toHaveBeenCalled();

    setVisibility('visible');
    await settle();

    expect(request).toHaveBeenCalledTimes(1);
  });

  test('no-op on browsers without the wake lock API', async ({ context }) => {
    defineVisibilityState();
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: undefined });

    const wakeLock = service(context, WakeLockService);

    expect(wakeLock.supported).toBe(false);

    wakeLock.hold();
    wakeLock.drop();
    await settle();
  });
});
