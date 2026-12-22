import type {
  DashboardReadDto,
  BookmarkDto,
  AttemptSummaryDto,
} from './metadata';
export type Group = 'learning' | 'labs' | 'assessments';
export interface Lesson extends BookmarkDto {
  subject: string;
  workshop: string;
  title: string;
  viewed: number;
  total: number;
  position: number;
  viewedAt?: string;
  estimatedMinutes?: number;
}
export interface Learning {
  lesson: Lesson | null;
  subjects: { title: string; viewed: number; total: number }[];
  bookmarks: (BookmarkDto & { title?: string; subject?: string })[];
  recent: Lesson[];
}
export interface Assessment {
  id: string;
  name: string;
  subject: string;
  sectionTitle: string;
  attemptId: string | null;
  status: 'available' | 'in-progress' | 'completed';
  questionCount: number;
  score?: number;
  passed?: boolean;
  lastUpdated?: string;
}
export type Lab = AttemptSummaryDto & { published: boolean; language?: string };
export interface DashboardResponse extends DashboardReadDto {
  unavailable: Group[];
  learning?: Learning;
  labs?: Lab[];
  assessments?: Assessment[];
}
