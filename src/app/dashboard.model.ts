export const catalog = {
  lesson: {
    title: 'Continue learning',
    icon: 'book',
    description: 'Return to the lesson you last opened.',
  },
  goal: { title: 'Weekly goal', icon: 'flag', description: 'Set a study target and see daily minutes.' },
  tasks: {
    title: 'To-do list',
    icon: 'assignment_turned_in',
    description: 'Keep track of what you plan to do next.',
  },
  labs: { title: 'Coding labs', icon: 'code', description: 'Resume saved code or retry a lab.' },
  assessments: {
    title: 'Assessments',
    icon: 'assignment',
    description: 'Check your scores and unlock subjects.',
  },
  activity: {
    title: 'Recent activity',
    icon: 'history',
    description: 'Review your latest learning milestones.',
  },
  bookmarks: { title: 'Bookmarks', icon: 'bookmark', description: 'Jump back to saved lessons.' },
  timer: { title: 'Focus timer', icon: 'timer', description: 'Work in timed study sessions.' },
  notes: {
    title: 'Quick notes',
    icon: 'description',
    description: 'Jot down a question or a code reminder.',
  },
  subjects: {
    title: 'Subject progress',
    icon: 'insert_chart',
    description: 'Compare progress across subjects.',
  },
};
export type Kind = keyof typeof catalog;
export const kinds = Object.keys(catalog) as Kind[];
export const targets = [60, 90, 100, 120, 150];
export const durations = [5, 10, 15, 25, 30, 45, 60];
export const limit = 24;
export interface Tile {
  id: string;
  kind: Kind;
  wide: boolean;
  minutes?: number;
}
export interface Task {
  id: string;
  title: string;
  done: boolean;
  subject?: string;
  due?: string;
}
export interface Dashboard {
  revision: number;
  bookmarks: { workshopId: string; pageId: string }[];
  layout: Tile[];
  lists: Record<string, Task[]>;
  goal: number;
  note: string;
}
export function tile(kind: Kind, minutes = 25, id: string = kind): Tile {
  return {
    id,
    kind,
    wide: kind === 'lesson' || kind === 'activity',
    ...(kind === 'timer' ? { minutes } : {}),
  };
}
export const suggested = () => kinds.slice(0, 7).map((kind) => tile(kind));
export const serialize = (layout: Tile[]) =>
  JSON.stringify(
    { version: 1, widgets: layout.map(({ kind, wide, minutes }) => ({ kind, wide, minutes })) },
    null,
    2
  );

// Only accept known widget settings. Never import account data, HTML, URLs or storage keys.
export function readLayout(json: string): Tile[] {
  const value = JSON.parse(json);
  if (value?.version !== 1 || !Array.isArray(value.widgets) || value.widgets.length > limit)
    throw Error('Invalid layout');
  const seen = new Set<Kind>();
  return value.widgets.map((row: Partial<Tile>) => {
    const kind = row?.kind;
    if (
      !kind ||
      !kinds.includes(kind) ||
      typeof row.wide !== 'boolean' ||
      (kind === 'timer' && !durations.includes(row.minutes ?? 0)) ||
      (seen.has(kind) && kind !== 'tasks')
    )
      throw Error('Invalid widget');
    const id = seen.has(kind) ? crypto.randomUUID() : kind;
    seen.add(kind);
    return { ...tile(kind, row.minutes, id), wide: row.wide };
  });
}
