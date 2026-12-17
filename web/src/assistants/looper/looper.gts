import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { registerDestructor } from '@ember/destroyable';

import { ability } from 'ember-ability';
import { action } from 'ember-command';
import { restartableTask, timeout } from 'ember-concurrency';
import { modifier } from 'ember-modifier';
import Service, { service } from 'ember-polaris-service';
import { resource, resourceFactory, use } from 'ember-resources';
import { trackedFunction } from 'reactiveweb/function';

import { AudioPlayer, AudioService } from '#support/audio';
import {
  findTrack,
  formatArtists,
  isAuthenticated,
  MaybeSpotifyPlayerWarning,
  SpotifyPlayButton,
  SpotifyService,
  WithSpotify
} from '#support/spotify';
import { WakeLockService } from '#support/wake-lock';

import { Form } from '@hokulea/ember';

import { data } from './data';

import type { LoopDescriptor, LoopTrackDescriptor } from './domain-objects';
import type { TOC } from '@ember/component/template-only';
import type Owner from '@ember/owner';
import type { Track } from '#support/spotify';

const DEV = false;

// describing the raw data

interface LoopData extends LoopDescriptor {
  name: string;
  duration: number;
  track: Track;
  id: string;
}

interface LoopTrackData extends LoopTrackDescriptor {
  track: Track;
  loops: LoopData[];
}

function isSameLoop(a: LoopData, b: LoopData) {
  return a.id === b.id && a.name === b.name;
}

export const loadLoop = resourceFactory((loop: LoopTrackDescriptor) => {
  return resource(({ use: useResource }): (() => LoopTrackData) => {
    const request = useResource(
      trackedFunction(() => {
        const trackResource = useResource(findTrack(loop.trackId));

        return {
          ...loop,
          get track() {
            return trackResource.current;
          },
          get loops() {
            return loop.loops.map((lp) => {
              return {
                id: loop.id,
                track: trackResource.current,
                ...lp,
                name: lp.name ?? 'default',
                duration: lp.end - lp.start
              };
            });
          }
        };
      })
    );

    return () => request.current.value as unknown as LoopTrackData;
  });
});

class LoopService extends Service {
  @service(SpotifyService) declare spotify: SpotifyService;
  @service(WakeLockService) declare wakeLock: WakeLockService;

  @tracked latency = 250;
  @tracked playing?: LoopData;
  @tracked elapsedTime = 0;

  start = async (loop: LoopData, offset?: number) => {
    this.playing = loop;

    try {
      await this.play.perform(loop, offset);
      // eslint-disable-next-line no-empty
    } catch {}
  };

  play = restartableTask(async (loop: LoopData, offset?: number) => {
    let max = loop.end - loop.start - this.latency;

    this.elapsedTime = offset ? (offset < 0 ? max + offset : offset) : 0;

    // The loop is rescheduled by timers, and the Spotify web player stops
    // output when the tab goes hidden — a screen lock would kill both. The
    // wake lock keeps the tab visible for as long as this task runs; the
    // finally block also covers restartable cancels and `stop()`.
    this.wakeLock.hold();

    try {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      while (true) {
        await this.spotify.client.play({
          uris: [loop.track.uri],

          position_ms: loop.start + this.elapsedTime // elapsed time includes the duration offset
        });

        while (this.elapsedTime < max) {
          max = loop.end - loop.start - this.latency;

          const rest = max - this.elapsedTime;
          const tick = rest <= 2000 ? rest : 1000;

          this.elapsedTime += tick;

          await timeout(tick);
        }

        this.elapsedTime = 0;
      }
    } finally {
      this.wakeLock.drop();
    }
  });

  stop = async () => {
    await this.play.last?.cancel();
    await this.spotify.client.pause();
    this.playing = undefined;
  };
}

// eslint-disable-next-line @typescript-eslint/no-shadow, @typescript-eslint/no-inferrable-types
const start = action(({ service }) => async (loop: LoopData, offset: number = 0) => {
  const loopService = service(LoopService);

  await loopService.start(loop, offset);
});

// eslint-disable-next-line @typescript-eslint/no-shadow
const stop = action(({ service }) => async () => {
  const loopService = service(LoopService);

  await loopService.stop();
});

// eslint-disable-next-line @typescript-eslint/no-shadow
const isPlaying = ability(({ service }) => (loop: LoopData) => {
  const loopService = service(LoopService);

  return loopService.playing === loop;
});

// eslint-disable-next-line @typescript-eslint/no-shadow
const playingPercentage = ability(({ service }) => () => {
  const loopService = service(LoopService);

  if (!loopService.playing) {
    return 0;
  }

  return Math.round((loopService.elapsedTime / loopService.playing.duration) * 100);
});

const applyPercentage = modifier((element: HTMLElement, [percentage]: [number]) => {
  element.style.setProperty('--percent', `${percentage}%`);
});

const formatDuration = (ms: number) => {
  if (ms < 0) ms = -ms;

  const time = {
    m: Math.floor(ms / 60_000) % 60,
    s: Math.floor(ms / 1000) % 60,
    ms: Math.floor(ms) % 1000
  };

  return `${String(time.m).padStart(2, '0')}:${String(time.s).padStart(2, '0')},${time.ms}`;
};

class Latency extends Component {
  @service(LoopService) declare loop: LoopService;

  // eslint-disable-next-line @typescript-eslint/no-shadow
  updateLatency = (data: { latency: number }) => {
    this.loop.latency = data.latency;
  };

  get data() {
    return {
      latency: this.loop.latency
    };
  }

  <template>
    <details>
      <summary>Einstellungen</summary>

      <Form @data={{this.loop}} @submit={{this.updateLatency}} as |f|>
        <f.Number @name="latency" @label="Latenz [ms]" {{on "blur" f.submit}} />
      </Form>
    </details>
  </template>
}

interface PlayButtonSignature {
  Args: {
    loop: LoopData;
  };
}

const PlayButton: TOC<PlayButtonSignature> = <template>
  {{#if (isPlaying @loop)}}
    <SpotifyPlayButton
      @intent="stop"
      class="playbutton"
      data-playing
      {{on "click" (stop)}}
      {{applyPercentage (playingPercentage)}}
    >
      Stop
    </SpotifyPlayButton>
  {{else}}
    <SpotifyPlayButton class="playbutton" {{on "click" (fn (start) @loop 0)}}>
      Play
    </SpotifyPlayButton>
  {{/if}}

  <style scoped>
    .playbutton {
      --percent: -1%;

      border-width: 0;

      &[data-playing] {
        background-image: linear-gradient(
          to right,
          rgb(0 0 0 / 15%) calc(var(--percent) - 1%),
          rgb(0 0 0 / 55%) var(--percent),
          transparent calc(var(--percent) + 1%)
        );
      }
    }
  </style>
</template>;

interface LoopSignature {
  Args: {
    track: LoopTrackDescriptor;
    loop?: string;
  };
}

class Loop extends Component<LoopSignature> {
  @service(LoopService) declare loop: LoopService;
  @service(AudioService) declare audio: AudioService;

  loaded = false;

  constructor(owner: Owner, args: LoopSignature['Args']) {
    super(owner, args);

    this.audio.player = AudioPlayer.Spotify;

    registerDestructor(this, () => {
      this.audio.player = undefined;

      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (this.track && this.loop.playing) {
        for (const loop of this.track.loops) {
          if (isSameLoop(loop, this.loop.playing)) {
            void this.loop.stop();
          }
        }
      }
    });
  }

  trackResource = use(this, loadLoop(this.args.track));

  get track() {
    return this.trackResource.current;
  }

  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  getLoop = (track: LoopTrackData) => {
    if (track.loops.length === 1) {
      return track.loops[0];
    }

    if (this.args.loop) {
      return track.loops.find((loop) => loop.name === this.args.loop);
    }
  };

  <template>
    {{#if (isAuthenticated)}}
      {{#if this.track}}
        {{#let (this.getLoop this.track) as |l|}}
          {{#if l}}
            <PlayButton @loop={{l}} />
          {{/if}}
        {{/let}}
      {{/if}}
    {{else}}
      Login mit Spotify
    {{/if}}
  </template>
}

interface LoopCardSignature {
  Args: {
    loop: LoopTrackDescriptor;
  };
}

class LoopCard extends Component<LoopCardSignature> {
  @service(LoopService) declare loop: LoopService;

  constructor(owner: Owner, args: LoopCardSignature['Args']) {
    super(owner, args);

    registerDestructor(this, () => {
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (this.data && this.loop.playing) {
        for (const loop of this.data.loops) {
          if (isSameLoop(loop, this.loop.playing)) {
            void this.loop.stop();
          }
        }
      }
    });
  }

  loopResource = use(this, loadLoop(this.args.loop));

  get data() {
    return this.loopResource.current;
  }

  <template>
    <article class="card">
      {{#if (and this.data this.data.track)}}
        <div class="header">
          <strong>{{this.data.track.name}}</strong>
          <small>{{formatArtists this.data.track.artists}}</small>
        </div>

        {{#each this.data.loops as |loop|}}
          <div class="loop">
            <div>
              <time>{{formatDuration loop.duration}}</time>
              <span>{{loop.description}}</span>
            </div>

            <div class="buttons">
              {{#if DEV}}
                <SpotifyPlayButton {{on "click" (fn (start) loop -10000)}}>-10</SpotifyPlayButton>
                <SpotifyPlayButton {{on "click" (fn (start) loop -5000)}}>-5</SpotifyPlayButton>
              {{/if}}
              <PlayButton @loop={{loop}} />
            </div>
          </div>
        {{/each}}
      {{/if}}
    </article>

    <style scoped>
      .card {
        display: grid;
        row-gap: 0.8rem;

        small {
          color: var(--muted-color);
        }

        .header {
          display: grid;
        }

        .buttons {
          display: flex;
          flex-direction: row;
          gap: 0.5em;
        }
      }

      .loop {
        display: grid;
        grid-template-columns: auto auto;
        gap: 0.5em;
        justify-content: space-between;
        padding-inline-start: var(--spacing-container-1);

        div {
          display: flex;
          flex-direction: column;
        }

        time {
          font-family: monospace;
          font-size: 0.8em;
        }

        button {
          width: auto;
          margin: 0;
        }
      }
    </style>
  </template>
}

class Game extends Component {
  @service(AudioService) declare audio: AudioService;

  constructor(owner: Owner, args: object) {
    super(owner, args);

    this.audio.player = AudioPlayer.Spotify;

    registerDestructor(this, () => {
      this.audio.player = undefined;
    });
  }

  <template>
    <Latency />

    <MaybeSpotifyPlayerWarning />

    {{#each data as |loop|}}
      <LoopCard @loop={{loop}} />
    {{/each}}
  </template>
}

const Looper: TOC<object> = <template>
  <h1>Loops</h1>

  <WithSpotify>
    <Game />
  </WithSpotify>
</template>;

export { Loop, Looper };
