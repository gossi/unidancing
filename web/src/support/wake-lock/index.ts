import { registerDestructor } from '@ember/destroyable';

import Service from 'ember-polaris-service';

import { isSSR } from '#support/utils';

import type { Scope } from 'ember-polaris-service';

/**
 * Holds the browser's screen wake lock while an assistant is playing.
 *
 * On mobile, a screen lock hides the tab: JS timers are throttled or frozen
 * and the Spotify Web Playback SDK stops output. Both the loop scheduler and
 * the audio need a visible tab, so keeping the screen on is the only fix a
 * web app has. Consumers bracket their playback with `hold()`/`drop()`; the
 * lock itself is reference counted across all callers.
 */
export class WakeLockService extends Service {
  #holds = 0;
  #pending = false;
  #sentinel?: WakeLockSentinel;

  constructor(scope: Scope) {
    super(scope);

    if (!isSSR()) {
      document.addEventListener('visibilitychange', this.handleDocumentVisibility);

      registerDestructor(this, () => {
        document.removeEventListener('visibilitychange', this.handleDocumentVisibility);
        this.#releaseSentinel();
      });
    }
  }

  get supported() {
    return !isSSR() && Boolean(navigator.wakeLock);
  }

  /** Request the lock for a running playback; pair every call with `drop()`. */
  hold() {
    if (!this.supported) {
      return;
    }

    this.#holds++;

    void this.#request();
  }

  /** Signal that one playback ended; the lock is released once none remain. */
  drop() {
    this.#holds = Math.max(0, this.#holds - 1);

    if (this.#holds === 0) {
      this.#releaseSentinel();
    }
  }

  /**
   * The browser releases the lock whenever the page goes hidden — pressing
   * the power button counts, too. Re-acquire as soon as the page is visible
   * again, as long as someone still holds a request.
   */
  handleDocumentVisibility = () => {
    if (document.visibilityState === 'visible') {
      void this.#request();
    }
  };

  #request = async () => {
    if (this.#sentinel || this.#pending || this.#holds === 0) {
      return;
    }

    if (document.visibilityState !== 'visible') {
      return;
    }

    this.#pending = true;

    try {
      this.#sentinel = await navigator.wakeLock.request('screen');

      // everyone let go while the request was in flight — hand the lock back
      if (this.#holds === 0) {
        this.#releaseSentinel();

        return;
      }

      this.#sentinel.addEventListener('release', () => {
        this.#sentinel = undefined;
      });
    } catch {
      // Refused (battery saver, OS policy) — the screen sleeps as usual
    } finally {
      this.#pending = false;
    }
  };

  #releaseSentinel = () => {
    const sentinel = this.#sentinel;

    this.#sentinel = undefined;

    void sentinel?.release();
  };
}
