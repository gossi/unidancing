import type { Art, Technique } from '#arts';
import type { Move } from '#moves';
import type { Skill } from '#skills';
import type { LinkItem, Maybe } from '#support/content';

export type Personal = 'individual' | 'pair' | 'group';
export type Locomotion = 'unicycle' | 'pedes';
export type Difficulty = 'beginner' | 'intermediate' | 'advanced';

// -- media union (`exercise.media` + `instruction[].media`) --------------------
//
// The documents carry a `type` tag per entry; Sveltia's structured lists
// write exactly that (its default typeKey), so the generator passes them
// through untouched.

export interface ExerciseMediaDancemix {
  type: 'dancemix';
  label?: Maybe<string>;
  duration?: Maybe<number>;
  pause?: Maybe<number>;
  amount?: Maybe<number>;
  playlist?: Maybe<string>;
  name?: Maybe<string>;
}

export interface ExerciseMediaSong {
  type: 'song';
  id: string;
  play: string;
  start?: Maybe<number>;
}

export interface ExerciseMediaLoop {
  type: 'loop';
  name: string;
}

export interface ExerciseMediaMaterial {
  type: 'material';
  material: string[];
}

export type ExerciseMedia =
  | ExerciseMediaDancemix
  | ExerciseMediaSong
  | ExerciseMediaLoop
  | ExerciseMediaMaterial;

// Instruction media shares the shape; the documents use one union.
export type ExerciseInstructionMedia = ExerciseMedia;

// -- exercise -------------------------------------------------------------------

export interface Instruction {
  title?: Maybe<string>;
  move?: Maybe<Move>;
  duration?: Maybe<number>;
  content?: Maybe<string>;
  method?: Maybe<string>;
  goal?: Maybe<string>;
  media?: Maybe<ExerciseMedia[]>;
}

export interface Exercise {
  id: string;
  title: string;
  excerpt?: Maybe<string>;
  body?: Maybe<string>;
  media?: Maybe<ExerciseMedia[]>;
  instruction?: Maybe<Maybe<Instruction>[]>;
  difficulty: string;
  locomotion?: Maybe<string[]>;
  personal?: Maybe<string[]>;
  tags?: Maybe<string[]>;
  exercises?: Maybe<Exercise[]>;
  links?: Maybe<LinkItem[]>;
  video?: Maybe<string>;
  art?: Maybe<Art>;
  technique?: Maybe<Technique>;
  skills?: Maybe<Skill[]>;
}

// -- helpers ---------------------------------------------------------------------

// eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents
export function asPersonal(personal?: Personal | string | Maybe<string>): Personal {
  return personal as Personal;
}

// eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents
export function asLocomotion(locomotion?: Locomotion | string | Maybe<string>): Locomotion {
  return locomotion as Locomotion;
}

// eslint-disable-next-line @typescript-eslint/no-redundant-type-constituents
export function asDifficulty(difficulty?: Difficulty | string | Maybe<string>): Difficulty {
  return difficulty as Difficulty;
}

export function asMedia(media?: ExerciseMedia | string | Maybe<string>): ExerciseMedia {
  return media as ExerciseMedia;
}

export function asMediaCollection(
  media?: Maybe<ExerciseMedia>[] | Maybe<Maybe<ExerciseMedia>[]> | null
): ExerciseMedia[] {
  return media as ExerciseMedia[];
}

// The guard accepts either context's media union; `ExerciseInstructionMedia`
// is the same shape (the documents use one union), so this reads as
// ExerciseMedia.
export function isDanceMix(media: ExerciseMedia): media is ExerciseMediaDancemix {
  return media.type === 'dancemix';
}

export function isLoop(media: ExerciseMedia): media is ExerciseMediaLoop {
  return media.type === 'loop';
}

export function isSong(media: ExerciseMedia): media is ExerciseMediaSong {
  return media.type === 'song';
}

export function isMaterial(media: ExerciseMedia): media is ExerciseMediaMaterial {
  return media.type === 'material';
}

export function asDanceMix(media: ExerciseMedia): ExerciseMediaDancemix {
  return media as ExerciseMediaDancemix;
}

export function asLoop(media: ExerciseMedia): ExerciseMediaLoop {
  return media as ExerciseMediaLoop;
}

export function asSong(media: ExerciseMedia): ExerciseMediaSong {
  return media as ExerciseMediaSong;
}

export function asMaterial(media: ExerciseMedia): ExerciseMediaMaterial {
  return media as ExerciseMediaMaterial;
}
