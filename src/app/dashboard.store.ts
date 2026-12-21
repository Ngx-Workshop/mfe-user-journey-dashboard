import { computed, inject, Injectable, signal, effect } from '@angular/core';
import { moveItemInArray } from '@angular/cdk/drag-drop';
import { NgxUserMetadataService } from '@tmdjr/ngx-user-metadata';
import { DashboardData, initialDashboard } from './dashboard.data';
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
  readonly summary = this.source.summary;
  private readonly owner = inject(NgxUserMetadataService).userMetadata()?.uuid ?? 'standalone';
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
    try {
      this.saved.set(this.source.read(this.owner));
    } catch {
      this.problem.set('Could not open your saved dashboard. Showing the suggested layout.');
    }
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
    this.copies = {};
    this.problem.set('');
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
    this.problem.set('');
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
    this.copies[id] = this.tasks(item.id).map((task) => ({ ...task }));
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
    else if (this.persist({ ...this.saved(), layout: suggested() })) {
      this.welcome.set(false);
      this.finish('Suggested layout applied');
    }
  }
  private persist(state: Dashboard) {
    try {
      this.source.write(this.owner, state);
      this.saved.set(state);
      this.problem.set('');
      this.sheet.set(null);
      return true;
    } catch {
      this.problem.set(
        this.editing()
          ? 'Layout could not be saved'
          : 'Changes could not be saved. Check browser storage and try again.'
      );
      return false;
    }
  }
  save() {
    if (!this.changed()) return;
    const lists = { ...this.saved().lists };
    for (const item of this.layout()) if (this.copies[item.id]) lists[item.id] = this.copies[item.id];
    if (this.persist({ ...this.saved(), layout: this.layout(), lists })) this.finish('Layout saved');
  }
  setGoal(goal: number) {
    if (this.persist({ ...this.saved(), goal })) this.notice('Weekly goal updated');
  }
  setNote(note: string) {
    if (this.persist({ ...this.saved(), note })) this.notice('Note saved');
  }
  setTasks(id: string, tasks: Task[]) {
    const state = this.saved();
    return this.persist({ ...state, lists: { ...state.lists, [id]: tasks } });
  }
  toggleTask(id: string, index: number) {
    this.setTasks(
      id,
      this.tasks(id).map((t, i) => (i === index ? { ...t, done: !t.done } : t))
    );
  }
  addTask(id: string, title: string) {
    if (title.trim() && this.setTasks(id, [{ title: title.trim(), done: false }, ...this.tasks(id)]))
      this.notice('Task added');
  }
}
