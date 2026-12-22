import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { DashboardResponse, Group, Lesson, Assessment, Lab } from './generated/dashboard.contract';
import { BookmarkDto, DashboardDto } from './generated/metadata';
import { Dashboard, Kind } from './dashboard.model';

export const workshops = '/workshops/overview';
export const labs = '/coding-labs/explore';
export const assessments = '/take-assessment-test/overview';
export const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
export type Mutation = 'layout' | 'tasks' | 'goal' | 'note' | 'bookmarks';
export const initialDashboard = (): Dashboard => ({
  revision: 0,
  layout: [],
  lists: {},
  note: '',
  goal: 100,
  bookmarks: [],
});
export function savedDashboard(state: DashboardDto): Dashboard {
  return {
    ...state,
    layout: state.layout ?? [],
    lists: Object.fromEntries(state.lists.map((l) => [l.id, l.tasks])),
  };
}
const sections: Record<Group, Kind[]> = {
  learning: ['lesson', 'subjects', 'bookmarks'],
  labs: ['labs'],
  assessments: ['assessments'],
};
export const unavailable = (response: DashboardResponse) => [
  ...response.unavailable.flatMap((k) => sections[k]),
  ...(response.unavailable.length === 3 ? ['activity' as const] : []),
];
export function groupFor(kind: Kind) {
  return (Object.keys(sections) as Group[]).find((g) => sections[g].includes(kind));
}
const lessonUrl = (l: BookmarkDto) =>
  workshops + '?' + new URLSearchParams({ workshop: l.workshopId, page: l.pageId });
const assessmentUrl = (a: Assessment) =>
  a.status === 'completed' && !a.questionCount
    ? '/take-assessment-test/history'
    : '/take-assessment-test/' +
      (a.attemptId
        ? (a.status === 'completed' ? 'results/' : 'attempts/') + encodeURIComponent(a.attemptId)
        : 'subjects/' + encodeURIComponent(a.subject));
const labUrl = (l: Lab) =>
  !l.published
    ? '/coding-labs/history'
    : l.status === 'completed'
      ? '/coding-labs/results/' + encodeURIComponent(l.id)
      : '/coding-labs/attempts/' + encodeURIComponent(l.id);
function activity(lessons: Lesson[], attempts: Lab[], results: Assessment[]) {
  const events = [
    ...lessons.map((l) => ({
      icon: 'book',
      action: 'Viewed lesson',
      title: l.title,
      href: lessonUrl(l),
      at: l.viewedAt,
    })),
    ...attempts.map((l) => ({
      icon: 'code',
      action: l.status === 'completed' ? 'Submitted a lab' : 'Saved a draft',
      title: l.title,
      href: labUrl(l),
      at: l.updatedAt,
    })),
    ...results
      .filter((a) => a.status === 'completed')
      .map((a) => ({
        icon: 'assignment',
        action: a.passed ? 'Passed assessment' : 'Took assessment',
        title: a.name,
        href: assessmentUrl(a),
        at: a.lastUpdated,
      })),
  ];
  const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
  return events
    .filter((e) => e.at && Number.isFinite(Date.parse(e.at)))
    .sort((a, b) => Date.parse(b.at!) - Date.parse(a.at!))
    .slice(0, 3)
    .map((e) => ({ ...e, when: date.format(Date.parse(e.at!)) }));
}
export function present(response: DashboardResponse) {
  const { learning, labs: attempts = [], assessments: results = [] } = response;
  const l = learning?.lesson;
  return {
    lesson: l
      ? {
          ...l,
          minutes: l.estimatedMinutes,
          href: lessonUrl(l),
          outline: workshops + '?workshop=' + encodeURIComponent(l.workshopId),
        }
      : null,
    subjects: learning?.subjects ?? [],
    days: response.days,
    bookmarks: (learning?.bookmarks ?? []).map((b) => ({
      workshopId: b.workshopId,
      pageId: b.pageId,
      title: b.title || 'Lesson unavailable',
      detail: b.subject ? b.subject + ' · Lesson' : 'Archived or locked',
      href: b.title ? lessonUrl(b) : workshops,
    })),
    labs: attempts.map((a) => ({
      title: a.title,
      href: labUrl(a),
      detail: !a.published
        ? 'Archived · View history'
        : a.status === 'completed'
          ? (a.passedTests ?? 0) +
            ' of ' +
            (a.totalTests ?? 0) +
            ' samples passed · ' +
            (a.passed ? 'Passed' : 'Retry')
          : (a.language ? a.language + ' · ' : '') + 'Saved draft',
    })),
    assessments: results.map((a) => ({
      title: a.name,
      href: assessmentUrl(a),
      detail:
        a.status === 'completed'
          ? !a.questionCount
            ? 'Archived · View history'
            : a.score + ' of ' + a.questionCount + ' correct · ' + (a.passed ? 'Passed' : 'Review')
          : a.sectionTitle + ' · ' + (a.status === 'available' ? 'Available' : 'In progress'),
    })),
    activity: activity(learning?.recent ?? [], attempts, results),
  };
}
@Injectable()
export class DashboardData {
  private readonly http = inject(HttpClient);
  read(group?: Group) {
    return this.http.get<DashboardResponse>('/api/dashboard', {
      withCredentials: true,
      params: { zone: zone(), ...(group ? { group } : {}) },
    });
  }
  write(key: Mutation, revision: number, changes: Partial<DashboardDto>) {
    return this.http.put<DashboardDto>(
      '/api/dashboard/' + key,
      { ...changes, revision },
      { withCredentials: true }
    );
  }
}
