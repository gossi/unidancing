import type { Maybe } from '#support/content';

export interface Awfulpractice {
  id: string;
  title: string;
  tags?: Maybe<string[]>;
  see?: Maybe<string[]>;
  body?: Maybe<string>;
}

export enum Tag {
  Choreo = 'choreography',
  Artistry = 'artistry',
  Tricks = 'tricks',
  Flow = 'flow',
  Posture = 'posture',
  Competition = 'competition',
  Misc = 'misc'
}
export const TAGS = Object.values(Tag);

export function asTag(tag: Maybe<string>): Tag {
  return tag as unknown as Tag;
}

export function filterByTag(practices: Awfulpractice[], tag: Tag) {
  return practices.filter((practice) => practice.tags?.includes(tag));
}
