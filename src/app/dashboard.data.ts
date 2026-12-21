import { Injectable, signal } from '@angular/core';
import { Dashboard, Kind, suggested, targets, readLayout, serialize } from './dashboard.model';

export const workshops = '/workshops/overview';
export const labs = '/coding-labs/explore';
export const assessments = '/take-assessment-test/overview';
export const initialDashboard = (): Dashboard => ({
  layout: suggested(),
  goal: 100,
  lists: {
    tasks: [
      { title: 'Review Angular inputs', done: false, subject: 'Angular', due: 'Today' },
      { title: 'Finish the double lab', done: false, subject: 'Coding labs', due: 'Tomorrow' },
      { title: 'Read about RxJS streams', done: true, subject: 'RxJS' },
    ],
  },
  note: 'Use parentheses for events and square brackets for property bindings.',
});

export interface Resource {
  title: string;
  detail: string;
  href: string;
}
export interface Activity {
  icon: string;
  action: string;
  title: string;
  when: string;
  href: string;
}
export interface Summary {
  lesson: {
    subject: string;
    title: string;
    workshop: string;
    viewed: number;
    total: number;
    minutes: number;
    href: string;
    outline: string;
  };
  days: number[];
  subjects: { title: string; viewed: number; total: number }[];
  labs: Resource[];
  assessments: Resource[];
  bookmarks: Resource[];
  activity: Activity[];
}

export const sample: Summary = {
  lesson: {
    subject: 'Angular',
    title: 'Templates & bindings',
    workshop: 'Introduction to Angular',
    viewed: 2,
    total: 5,
    minutes: 12,
    href: workshops,
    outline: workshops,
  },
  days: [15, 0, 25, 15, 20, 0, 0],
  subjects: [
    { title: 'Angular', viewed: 2, total: 5 },
    { title: 'RxJS', viewed: 6, total: 6 },
    { title: 'NestJS', viewed: 1, total: 4 },
  ],
  labs: [
    { title: 'Double a number', detail: 'TypeScript   ·   Saved draft', href: '/coding-labs/history' },
    { title: 'Build a route matcher', detail: '0 of 8 tests passed   ·   Retry', href: labs },
  ],
  assessments: [
    { title: 'Rust starting point', detail: 'Unlock your first Rust workshop', href: assessments },
    {
      title: 'RxJS operators',
      detail: '3 of 3 correct   ·   Passed',
      href: '/take-assessment-test/history',
    },
  ],
  bookmarks: [
    { title: 'Component inputs', detail: 'Angular   ·   Lesson', href: workshops },
    { title: 'Mapping streams', detail: 'RxJS   ·   Workshop', href: workshops },
  ],
  activity: [
    {
      icon: 'code',
      action: 'Saved a draft',
      title: 'Double a number',
      when: 'Today',
      href: '/coding-labs/history',
    },
    {
      icon: 'book',
      action: 'Viewed lesson 2',
      title: 'Your first component',
      when: 'Yesterday',
      href: workshops,
    },
    {
      icon: 'assignment',
      action: 'Passed assessment',
      title: 'RxJS operators',
      when: 'Dec 16',
      href: '/take-assessment-test/history',
    },
  ],
};

// Replace this adapter when the authenticated dashboard endpoints are available.
@Injectable()
export class DashboardData {
  readonly summary = signal<Summary>(sample);
  readonly unavailable = signal<Kind[]>([]);
  retry(kind: Kind) {
    this.unavailable.update((items) => items.filter((item) => item !== kind));
  }
  read(owner: string): Dashboard {
    const raw = localStorage.getItem('ngx.dashboard.v1.' + owner);
    if (!raw) return initialDashboard();
    const state: Dashboard = JSON.parse(raw);
    if (
      !Array.isArray(state?.layout) ||
      !state.lists ||
      typeof state.lists !== 'object' ||
      !targets.includes(state.goal) ||
      typeof state.note !== 'string' ||
      new Set(state.layout.map((item) => item.id)).size !== state.layout.length ||
      state.layout.some(
        (item) => item.id !== item.kind && (item.kind !== 'tasks' || !/^[-a-f0-9]{36}$/.test(item.id))
      ) ||
      Object.values(state.lists).some(
        (tasks) =>
          !Array.isArray(tasks) ||
          tasks.some((t) => typeof t?.title !== 'string' || typeof t.done !== 'boolean')
      )
    )
      throw Error('Invalid local data');
    // Validate the widget types and options while preserving local list identities.
    readLayout(serialize(state.layout));
    return state;
  }
  write(owner: string, value: Dashboard) {
    localStorage.setItem('ngx.dashboard.v1.' + owner, JSON.stringify(value));
  }
}
