import type { Art } from '#arts';
import type { LinkItem } from '#support/content';

export interface Move {
  id: string;
  title: string;
  art?: Art;
  description?: string;
  instruction?: string;
  video?: string;
  links?: LinkItem[];
  moves?: Move[];
  body?: string;
  tags?: string[];
}
