import type { LinkItem, Maybe } from '#support/content';

export interface Art {
  id: string;
  title: string;
  parent?: Maybe<Art>;
  video?: Maybe<string>;
  links?: Maybe<LinkItem[]>;
  body?: Maybe<string>;
}

export interface Technique {
  id: string;
  title: string;
  body?: Maybe<string>;
  art?: Maybe<Art>;
  links?: Maybe<LinkItem[]>;
}
