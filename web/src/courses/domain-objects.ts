import type { Exercise } from '#exercises';
import type { Maybe } from '#support/content';

export interface CourseLesson {
  title?: Maybe<string>;
  description?: Maybe<string>;
  exercises?: Maybe<Maybe<Exercise>[]>;
}

export interface Course {
  id: string;
  title: string;
  description?: Maybe<string>;
  about?: Maybe<string>;
  learn?: Maybe<string[]>;
  examples?: Maybe<string[]>;
  lessons?: Maybe<Maybe<CourseLesson>[]>;
}
