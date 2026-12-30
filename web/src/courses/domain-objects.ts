import type { Exercise } from '#exercises';

export interface CourseLesson {
  title?: string;
  description?: string;
  exercises?: Exercise[];
}

export interface Course {
  id: string;
  title: string;
  description?: string;
  about?: string;
  learn?: string[];
  examples?: string[];
  lessons?: CourseLesson[];
}
