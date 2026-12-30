import type { LinkItem } from '#support/content';

export interface Art {
  id: string;
  title: string;
  parent?: Art;
  video?: string;
  links?: LinkItem[];
  body?: string;
}

export interface Technique {
  id: string;
  title: string;
  body?: string;
  art?: Art;
  links?: LinkItem[];
}
