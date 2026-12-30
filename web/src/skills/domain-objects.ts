import type { Maybe } from '#support/content';

export interface Skill {
  id: string;
  title: string;
  body?: Maybe<string>;
}
