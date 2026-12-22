import { computed, inject, Injectable, signal, effect, DestroyRef } from '@angular/core';
import { moveItemInArray } from '@angular/cdk/drag-drop';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { tap, catchError, EMPTY, finalize, Subject, switchMap } from 'rxjs';
import { DashboardResponse, Group } from './generated/dashboard.contract';
import { DashboardDto, BookmarkDto } from './generated/metadata';
import {
  DashboardData,
  initialDashboard,
  groupFor,
  Mutation,
  present,
  savedDashboard,
  unavailable,
  zone,
} from './dashboard.data';
import { catalog, Dashboard, Kind, limit, suggested, Task, Tile, tile } from './dashboard.model';

type Sheet =
  | 'library'
  | 'timer'
  | 'goal'
  | 'task'
  | 'note'
  | 'discard'
  | 'reset'
  | 'clear'
  | 'export'
  | 'import'
  | 'review'
  | 'bookmarks';
@Injectable()
export class DashboardStore {
  readonly source = inject(DashboardData);
  private readonly destroy = inject(DestroyRef);
  private readonly requests = new Subject<{ group?: Group; refreshOnly?: boolean }>();
  private readonly response = signal<DashboardResponse | null>(null);
  readonly summary = computed(() =>
    present(
      this.response() ?? {
        state: { ...initialDashboard(), lists: [], zone: zone() },
        days: Array<number>(7).fill(0),
        unavailable: [],
      }
    )
  );
  readonly unavailable = computed(() => (this.response() ? unavailable(this.response()!) : []));
  readonly loading = signal(true);
  readonly failed = signal(false);
  readonly saving = signal(false);
  readonly conflict = signal(false);
  readonly saved = signal<Dashboard>(initialDashboard());
  private readonly draft = signal<Tile[] | null>(null);
  private copies: Record<string, Task[]> = {};
  private undoLayout: Tile[] | null = null;
  readonly editing = computed(() => this.draft() !== null);
  readonly changed = computed(
    () => this.editing() && JSON.stringify(this.saved().layout) !== JSON.stringify(this.draft())
  );
  readonly layout = computed(() => this.draft() ?? this.saved().layout);
  readonly sheet = signal<Sheet | null>(null);
  readonly active = signal<Tile | null>(null);
  readonly message = signal('');
  readonly problem = signal('');
  readonly undoable = signal(false);
  readonly welcome = signal(false);
  readonly collection = signal(false);
  readonly total = computed(() => this.summary().days.reduce((a, b) => a + b, 0));
  readonly full = computed(() => this.layout().length >= limit);
  readonly name = (item: Tile) => catalog[item.kind].title + (item.id !== item.kind ? ' (copy)' : '');
  readonly tasks = (id: string) => this.saved().lists[id] ?? this.copies[id] ?? [];

  constructor() {
    effect((cleanup) => {
      if (!this.message() || this.undoable()) return;
      const timer = window.setTimeout(() => this.message.set(''), 4000);
      cleanup(() => window.clearTimeout(timer));
    });
    this.requests
      .pipe(
        switchMap(({ group, refreshOnly }) =>
          this.source.read(group).pipe(
            catchError(() => {
              if (!refreshOnly) this.failed.set(true);
              else this.problem.set('Could not refresh the widgets. Please try again.');
              this.loading.set(false);
              return EMPTY;
            }),
            tap((result) => {
              const previous = this.response();
              if (group && previous) {
                this.response.set({
                  ...previous,
                  [group]: result[group],
                  unavailable: [
                    ...previous.unavailable.filter((g) => g !== group),
                    ...result.unavailable,
                  ],
                });
              } else {
                this.response.set(
                  refreshOnly && previous ? { ...result, state: previous.state } : result
                );
                if (!refreshOnly) {
                  this.saved.set(savedDashboard(result.state));
                  this.welcome.set(result.state.layout === null);
                  this.conflict.set(false);
                  this.problem.set('');
                }
              }
              this.loading.set(false);
            })
          )
        ),
        takeUntilDestroyed(this.destroy)
      )
      .subscribe();
    this.load();
  }
  load() {
    this.loading.set(true);
    this.failed.set(false);
    this.requests.next({});
  }
  retry(kind: Kind) {
    this.requests.next({ group: groupFor(kind), refreshOnly: true });
  }
  reload() {
    this.finish();
    this.load();
  }
  open(sheet: Sheet, item: Tile | null = null) {
    this.active.set(item);
    this.sheet.set(sheet);
  }
  edit() {
    if (this.editing()) return;
    this.welcome.set(false);
    this.collection.set(false);
    this.message.set('');
    this.draft.set(this.saved().layout);
  }
  browse() {
    this.edit();
    this.open('library');
  }
  cancel() {
    if (this.changed()) this.open('discard');
    else this.finish();
  }
  finish(message = '') {
    this.sheet.set(null);
    this.draft.set(null);
    this.welcome.set(this.response()?.state.layout === null);
    this.copies = {};
    if (!this.conflict()) this.problem.set('');
    this.notice(message);
  }
  private notice(text: string, undo: Tile[] | null = null) {
    this.undoLayout = undo;
    this.undoable.set(!!undo);
    this.message.set(text);
  }
  private update(items: Tile[], message = '', undo = false) {
    this.edit();
    this.notice(message, undo ? this.layout() : null);
    this.draft.set(items);
    this.sheet.set(null);
    if (!this.conflict()) this.problem.set('');
  }
  move(from: number, to: number) {
    const items = [...this.layout()];
    if (to < 0 || to >= items.length || from === to || from < 0) return;
    moveItemInArray(items, from, to);
    this.update(items);
  }
  resize(item: Tile) {
    this.update(
      this.alignRow(this.layout().map((t) => (t.id === item.id ? { ...t, wide: !t.wide } : t)))
    );
  }
  // Keep the main lesson row intact, then make room for a new card.
  private insert(item: Tile, index: number, message: string) {
    const items = [...this.layout()];
    items.splice(index, 0, item);
    this.update(this.alignRow(items), message);
  }
  private alignRow(items: Tile[]) {
    // On automatic changes prefer wide cards at the start of a new row.
    // Explicit user moves always keep the chosen order.
    let column = 0;
    for (let i = 0; i < items.length; i++) {
      if (column === 0 && !items[i].wide && items[i + 1]?.wide) {
        [items[i], items[i + 1]] = [items[i + 1], items[i]];
      }
      column = (column + (items[i].wide ? 2 : 1)) % 3;
    }
    return items;
  }
  add(kind: Kind, minutes = 25) {
    if (this.full() || this.layout().some((t) => t.kind === kind)) return;
    const index = this.layout()[0]?.kind === 'lesson' ? (this.layout()[1]?.kind === 'goal' ? 2 : 1) : 0;
    this.insert(tile(kind, minutes), index, catalog[kind].title + ' added');
  }
  duplicate(item: Tile) {
    if (item.kind !== 'tasks' || this.full()) return;
    const id = crypto.randomUUID();
    this.copies[id] = this.tasks(item.id).map((task) => ({ ...task, id: crypto.randomUUID() }));
    this.insert({ ...item, id }, this.layout().indexOf(item) + 1, 'To-do list duplicated');
  }
  remove(item: Tile) {
    this.update(
      this.alignRow(this.layout().filter((t) => t.id !== item.id)),
      this.name(item) + ' removed',
      true
    );
  }
  undo() {
    if (this.undoLayout) this.update(this.undoLayout);
  }
  replace(layout: Tile[]) {
    this.update(layout, 'Layout replaced', true);
  }
  restore() {
    if (this.editing()) this.replace(suggested());
    else this.persist('layout', { layout: suggested(), lists: [] }, 'Suggested layout applied');
  }
  private persist(key: Mutation, changes: Partial<DashboardDto>, message: string) {
    if (this.saving() || this.loading() || this.conflict()) return;
    this.saving.set(true);
    this.problem.set('');
    this.source
      .write(key, this.saved().revision, changes)
      .pipe(
        takeUntilDestroyed(this.destroy),
        finalize(() => this.saving.set(false))
      )
      .subscribe({
        next: (state) => {
          this.response.update((r) => (r ? { ...r, state } : null));
          this.saved.set(savedDashboard(state));
          this.welcome.set(state.layout === null);
          this.finish(message);
          if (key === 'layout' || key === 'bookmarks') this.requests.next({ refreshOnly: true });
        },
        error: (err: { status?: number }) => {
          this.conflict.set(err.status === 409);
          this.problem.set(
            this.conflict()
              ? 'Another session changed your dashboard. Reload to discard your draft and see the latest version.'
              : err.status === 400
                ? 'Review your changes and try again.'
                : key === 'layout'
                  ? 'Layout could not be saved'
                  : 'Changes could not be saved. Try again.'
          );
        },
      });
  }
  save() {
    if (!this.changed()) return;
    const lists = this.layout()
      .filter((t) => this.copies[t.id])
      .map((t) => ({ id: t.id, tasks: this.copies[t.id] }));
    this.persist('layout', { layout: this.layout(), lists }, 'Layout saved');
  }
  setGoal(goal: number) {
    this.persist('goal', { goal, zone: zone() }, 'Weekly goal updated');
  }
  setNote(note: string) {
    this.persist('note', { note }, 'Note saved');
  }
  private setTasks(id: string, tasks: Task[], message = '') {
    this.persist('tasks', { lists: [{ id, tasks }] }, message);
  }
  toggleTask(id: string, index: number) {
    this.setTasks(
      id,
      this.tasks(id).map((t, i) => (i === index ? { ...t, done: !t.done } : t))
    );
  }
  addTask(id: string, title: string) {
    if (title.trim())
      this.setTasks(
        id,
        [{ id: crypto.randomUUID(), title: title.trim(), done: false }, ...this.tasks(id)],
        'Task added'
      );
  }
  marked(page: BookmarkDto) {
    return this.saved().bookmarks.some(
      (b) => b.pageId === page.pageId && b.workshopId === page.workshopId
    );
  }
  toggleBookmark(page: BookmarkDto) {
    const { workshopId, pageId } = page;
    const remove = this.marked(page);
    const bookmarks = this.saved().bookmarks.filter(
      (b) => b.pageId !== pageId || b.workshopId !== workshopId
    );
    if (!remove) bookmarks.unshift({ workshopId, pageId });
    this.persist('bookmarks', { bookmarks }, remove ? 'Bookmark removed' : 'Lesson bookmarked');
  }
}
