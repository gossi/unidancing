import type { Art } from '#arts';
import type { LinkItem, Maybe } from '#support/content';

export interface Move {
  id: string;
  title: string;
  art?: Maybe<Art>;
  description?: Maybe<string>;
  instruction?: Maybe<string>;
  video?: Maybe<string>;
  links?: Maybe<LinkItem[]>;
  moves?: Maybe<Move[]>;
  body?: Maybe<string>;
  tags?: Maybe<string[]>;
}
