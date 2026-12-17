import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { registerDestructor } from '@ember/destroyable';
import { getOwner } from '@ember/owner';
import { next } from '@ember/runloop';
import { service } from '@ember/service';
import { htmlSafe } from '@ember/template';

import { didCancel, dropTask, timeout } from 'ember-concurrency';
import { service as polarisService } from 'ember-polaris-service';
import { use } from 'ember-resources';
import { setup } from 'xstate';

import { AudioPlayer, AudioService } from '#support/audio';
import {
  formatArtists,
  getRandomTracks,
  getTracks,
  loadPlaylist,
  MaybeSpotifyPlayerWarning,
  PlaylistChooser,
  playTrackForDancing,
  SpotifyPlayButton,
  SpotifyService,
  WithSpotify
} from '#support/spotify';
import { useMachine } from '#support/statechart';
import { WakeLockService } from '#support/wake-lock';

import { Button, Form } from '@hokulea/ember';

import type { TOC } from '@ember/component/template-only';
import type Owner from '@ember/owner';
import type RouterService from '@ember/routing/router-service';
import type { Playlist, Track, UserPlaylist } from '#support/spotify';

enum PlaylistOptions {
  Epic = 'epic',
  Mood = 'mood'
}

const PLAYLISTS: Record<PlaylistOptions, string> = {
  epic: '3qaxO2Z99batsuhi12MDsn',
  mood: '1IYCpukYnxGg2Yps59E9F6'
};

export enum DanceMixParam {
  Amount = 'amount',
  Duration = 'duration',
  Pause = 'pause',
  Playlist = 'playlist',
  PlaylistId = 'playlistId'
}

export interface DanceMixParams {
  [DanceMixParam.Amount]?: number;
  [DanceMixParam.Duration]?: number;
  [DanceMixParam.Pause]?: number;
  [DanceMixParam.Playlist]?: PlaylistOptions;
  [DanceMixParam.PlaylistId]?: string;
}

type GameParams = Required<
  Pick<DanceMixParams, DanceMixParam.Amount | DanceMixParam.Duration | DanceMixParam.Pause>
>;

const DEFAULTS = {
  [DanceMixParam.Amount]: 5,
  [DanceMixParam.Duration]: 30,
  [DanceMixParam.Pause]: 1,
  [DanceMixParam.Playlist]: undefined,
  [DanceMixParam.PlaylistId]: undefined
};

const getParam =
  <A extends DanceMixParams>(args: A, router: RouterService) =>
  <P extends DanceMixParam>(param: P): A[P] => {
    // NB: `Object.hasOwn(args, param)` throws here — `this.args` is Glimmer's
    // NamedArgsProxy and has no real property descriptors. Keep truthy check.
    if (args[param]) {
      return args[param];
    }

    if (router.currentRoute?.queryParams[param]) {
      return router.currentRoute.queryParams[param] as A[P];
    }

    return DEFAULTS[param] as A[P];
  };

const DanceMixMachine = setup({
  types: {
    events: {} as
      { type: 'play' } | { type: 'stop' } | { type: 'choosePlaylist' } | { type: 'selectPlaylist' }
  },
  // `exit: 'stop'` was never implemented in v4 either (it only warned); the
  // stub keeps that reference valid under v5.
  actions: {
    /* eslint-disable-next-line @typescript-eslint/no-empty-function */
    stop: () => {}
  }
}).createMachine({
  id: 'Dance Mix',
  initial: 'preparing',
  // entry: ['selectPlayer', 'readSettings'],
  states: {
    preparing: {
      on: {
        play: {
          target: 'playing'
        },
        choosePlaylist: {
          target: 'choosing-playlist'
        }
      }
    },
    playing: {
      exit: 'stop',
      on: {
        stop: {
          target: 'preparing'
        }
      }
    },

    'choosing-playlist': {
      on: {
        selectPlaylist: {
          target: 'preparing'
        }
      }
    }
  }
});

const Header: TOC<{ Args: { playlist?: Playlist }; Blocks: { default: [] } }> = <template>
  <div class="header">
    <p>
      {{#if @playlist}}
        <strong>{{htmlSafe @playlist.name}}</strong><br />
        <small>{{htmlSafe (if @playlist.description @playlist.description "")}}</small>
      {{/if}}
    </p>

    {{yield}}
  </div>

  <style scoped>
    .header {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(0%, 1fr));
      gap: var(--spacing-container-2);

      p {
        overflow: hidden;
        text-overflow: ellipsis;

        small {
          white-space: nowrap;
        }
      }
    }
  </style>
</template>;

interface PlaySignature {
  Args: GameParams & {
    playlist: Playlist;
    finish: () => void;
  };
}

class Play extends Component<PlaySignature> {
  @polarisService(SpotifyService) declare spotify: SpotifyService;
  @polarisService(WakeLockService) declare wakeLock: WakeLockService;

  @tracked counter?: number;
  @tracked declare tracks: Track[];
  @tracked declare currentTrack: Track;

  playTrackForDancing = playTrackForDancing(getOwner(this) as Owner);

  constructor(owner: Owner, args: PlaySignature['Args']) {
    super(owner, args);

    void this.start();
  }

  start = async () => {
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (!this.args.playlist.tracks) {
      return;
    }

    this.tracks = getRandomTracks(getTracks(this.args.playlist), this.args.amount);

    try {
      await this.mix.perform({
        duration: this.args.duration,
        pause: this.args.pause,
        tracks: this.tracks
      });
    } catch (error) {
      if (!didCancel(error)) {
        throw error;
      }
    }

    void this.finish();
  };

  mix = dropTask(
    async ({ tracks, duration, pause }: { duration: number; pause: number; tracks: Track[] }) => {
      // Track switching and the countdown run on timers, which stop when the
      // screen locks; see WakeLockService. The finally block covers natural
      // completion, `stop()` cancels and component destruction alike.
      this.wakeLock.hold();

      try {
        for (const track of tracks) {
          // start track
          this.currentTrack = track;
          await this.playTrackForDancing(track, duration);

          // start countdown
          this.counter = duration;

          while (this.counter > 0) {
            await timeout(1000);
            this.counter--;
          }

          // pause
          void this.spotify.client.pause();
          await timeout(pause * 1000);
        }
      } finally {
        this.wakeLock.drop();
      }
    }
  );

  // playTrack = dropTask(async (track: SpotifyApi.TrackObjectFull, duration: number) => {
  //   const start = Math.round(track.duration_ms * 0.33);
  //   await this.spotify.client.play({
  //     uris: [track.uri],
  //     position_ms: start
  //   });

  //   this.counter = duration;

  //   while (this.counter > 0) {
  //     await timeout(1000);
  //     this.counter--;
  //   }
  // });

  stop = async () => {
    // await this.playTrack.cancelAll();
    await this.mix.cancelAll();

    void this.finish();
  };

  finish = async () => {
    if (this.spotify.client.playing) {
      await this.spotify.client.pause();
    }

    this.args.finish();
  };

  <template>
    <SpotifyPlayButton @intent="stop" {{on "click" this.stop}}>Stop</SpotifyPlayButton>
    <div class="play">
      <ol class="tracks">
        {{#each this.tracks as |track|}}
          <li data-current={{eq track this.currentTrack}}>
            {{track.name}}<br />
            <small>{{formatArtists track.artists}}</small>
          </li>
        {{/each}}
      </ol>

      <div>
        <p class="counter">{{this.counter}}</p>
      </div>
    </div>

    <style scoped>
      .play {
        overflow-y: auto;
        overscroll-behavior: contain;
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--spacing-container-4);
      }

      .tracks {
        padding-inline-start: 1.25em;

        li {
          margin-bottom: var(--spacing-container0);
        }

        [data-current] {
          font-weight: bold;
        }
      }

      .counter {
        position: sticky;
        top: 0;

        font-size: 8rem;
        font-variant-numeric: tabular-nums;
        text-align: center;
        white-space: nowrap;
      }
    </style>
  </template>
}

interface LobbySignature {
  Args: Partial<GameParams> & {
    play: (params: GameParams) => void;
  };
}

class Lobby extends Component<LobbySignature> {
  @service declare router: RouterService;

  get getParam() {
    return getParam(this.args, this.router);
  }

  get params() {
    return {
      duration: this.getParam(DanceMixParam.Duration),
      pause: this.getParam(DanceMixParam.Pause),
      amount: this.getParam(DanceMixParam.Amount)
    };
  }

  start = (data: GameParams) => {
    this.args.play(data);
  };

  <template>
    <Form @data={{this.params}} @submit={{this.start}} as |f|>
      <f.Number @name="duration" @label="Dauer pro Lied [sec]" />
      <f.Number @name="pause" @label="Pause zwischen den Liedern [sec]" />
      <f.Number @name="amount" @label="Lieder [Anzahl]" />

      <MaybeSpotifyPlayerWarning />

      <SpotifyPlayButton type="submit">Start</SpotifyPlayButton>
    </Form>
  </template>
}

export interface DanceMixSignature {
  Args: DanceMixParams;
}

class Game extends Component<DanceMixSignature> {
  @service declare router: RouterService;

  get getParam() {
    return getParam(this.args, this.router);
  }

  //
  // Boot
  //
  constructor(owner: Owner, args: DanceMixSignature['Args']) {
    super(owner, args);

    this.readSettings();
  }

  readSettings = () => {
    // eslint-disable-next-line ember/no-runloop
    next(() => {
      this.selectedPlaylistId = localStorage.getItem('dance-playlist') as string;
    });
  };

  machine = useMachine(this, () => ({
    machine: DanceMixMachine
  }));

  //
  // Manage Playlist
  //

  @tracked selectedPlaylistId?: string;

  get playlistId(): string {
    if (this.selectedPlaylistId) {
      return this.selectedPlaylistId;
    }

    const playlistId = this.getParam(DanceMixParam.PlaylistId) as string;

    if (playlistId) {
      return playlistId;
    }

    const playlist = this.getParam(DanceMixParam.Playlist) as PlaylistOptions;

    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (playlist && PLAYLISTS[playlist]) {
      return PLAYLISTS[playlist];
    }

    const savedPlaylist = localStorage.getItem('dance-playlist') as string;

    if (savedPlaylist) {
      return savedPlaylist;
    }

    // fallback to epic playlist
    return PLAYLISTS[PlaylistOptions.Epic];
  }

  playlistResource = use(
    this,
    loadPlaylist(() => this.playlistId)
  );

  get playlist() {
    return this.playlistResource.current;
  }

  selectPlaylist = (playlist: UserPlaylist) => {
    const id = playlist.id;

    localStorage.setItem('dance-playlist', id);

    this.selectedPlaylistId = id;
    this.machine.send('selectPlaylist');
  };

  get playlistLocked() {
    return (
      this.getParam(DanceMixParam.Playlist) !== undefined ||
      this.getParam(DanceMixParam.PlaylistId) !== undefined
    );
  }

  //
  // Game Loop
  //

  @tracked declare params: GameParams;

  play = (params: GameParams) => {
    this.params = params;
    this.machine.send('play');
  };

  finish = () => {
    this.machine.send('stop');
  };

  <template>
    {{#if (this.machine.state.matches "choosing-playlist")}}
      <PlaylistChooser @select={{this.selectPlaylist}} />
    {{else if (this.machine.state.matches "preparing")}}
      <Header @playlist={{this.playlist}}>
        {{#unless this.playlistLocked}}

          <Button
            @importance="subtle"
            @disabled={{this.machine.state.matches "playing"}}
            @push={{fn this.machine.send "choosePlaylist"}}
          >
            Playlist wechseln
          </Button>

        {{/unless}}
      </Header>
      <Lobby @duration={{@duration}} @pause={{@pause}} @amount={{@amount}} @play={{this.play}} />
    {{else if (this.machine.state.matches "playing")}}
      <Header @playlist={{this.playlist}} />
      <Play
        @playlist={{this.playlist}}
        @duration={{this.params.duration}}
        @pause={{this.params.pause}}
        @amount={{this.params.amount}}
        @finish={{this.finish}}
      />
    {{/if}}
  </template>
}

export class DanceMix extends Component<DanceMixSignature> {
  @polarisService(AudioService) declare audio: AudioService;

  constructor(owner: Owner, args: DanceMixSignature['Args']) {
    super(owner, args);

    this.audio.player = AudioPlayer.Spotify;

    registerDestructor(this, () => {
      this.audio.player = undefined;
    });
  }

  <template>
    <h1>Dance Mix</h1>

    <WithSpotify>
      <Game
        @amount={{@amount}}
        @duration={{@duration}}
        @pause={{@pause}}
        @playlist={{@playlist}}
        @playlistId={{@playlistId}}
      />
    </WithSpotify>
  </template>
}
