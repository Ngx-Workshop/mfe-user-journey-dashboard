import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import type { DashboardResponse } from './generated/dashboard.contract';
import type { DashboardDto } from './generated/metadata';
import { signal } from '@angular/core';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { NgxUserMetadataService } from '@tmdjr/ngx-user-metadata';
import { App } from './app';
import { Routes } from './app.routes';
import { DashboardStore } from './dashboard.store';
import { DashboardData, Mutation } from './dashboard.data';
import { kinds, readLayout, serialize, suggested, tile } from './dashboard.model';
import { FocusTimer } from './focus-timer';

describe('Learner dashboard', () => {
  const sample = (): DashboardResponse => ({
    state: {
      revision: 1,
      layout: suggested(),
      note: '',
      zone: 'UTC',
      goal: 100,
      bookmarks: [],
      lists: [
        {
          id: 'tasks',
          tasks: ['Read', 'Review', 'Start'].map((title, i) => ({
            id: crypto.randomUUID(),
            title,
            done: i === 2,
          })),
        },
      ],
    },
    days: [15, 0, 25, 15, 20, 0, 0],
    unavailable: [],
    learning: {
      lesson: {
        workshopId: 'a',
        pageId: 'b',
        title: 'Functions',
        subject: 'Rust',
        workshop: 'Basics',
        viewed: 2,
        total: 5,
        position: 3,
      },
      subjects: ['Rust', 'Go', 'Angular'].map((title) => ({ title, viewed: 1, total: 5 })),
      bookmarks: [],
      recent: [],
    },
    labs: [
      {
        id: 'id',
        labId: 'lab',
        status: 'in-progress',
        updatedAt: '2026-12-01T00:00:00Z',
        title: 'Double a number',
        published: true,
        versionId: 'v',
      },
    ],
    assessments: [
      {
        id: 'test',
        name: 'Rust starting point',
        sectionTitle: 'Rust',
        subject: 'rust',
        status: 'available',
        attemptId: null,
        questionCount: 3,
      },
    ],
  });
  let response: DashboardResponse;
  function persist(_key: Mutation, revision: number, patch: Partial<DashboardDto>) {
    const lists = [
      ...new Map([...response.state.lists, ...(patch.lists ?? [])].map((l) => [l.id, l])).values(),
    ];
    response = { ...response, state: { ...response.state, ...patch, lists, revision: revision + 1 } };
    return of(response.state);
  }
  let fixture: ComponentFixture<App>;
  let vm: DashboardStore;
  let host: HTMLElement;
  const account = signal({ uuid: 'learner' });
  const snapshot = () => fixture.detectChanges();
  const click = (selector: string) => {
    const button = host.querySelector<HTMLElement>(selector);
    expect(button).withContext(selector).toBeTruthy();
    button!.click();
    snapshot();
  };
  beforeEach(() => {
    account.set({ uuid: 'learner' });
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideHttpClient(),
        { provide: NgxUserMetadataService, useValue: { userMetadata: account } },
      ],
    });
    response = sample();
    spyOn(DashboardData.prototype, 'read').and.callFake(() => of(response));
    spyOn(DashboardData.prototype, 'write').and.callFake(persist);
    fixture = TestBed.createComponent(App);
    host = fixture.nativeElement;
    snapshot();
    vm = fixture.componentInstance.page()!.vm;
  });
  it('mounts the overview through both federation exports without adding a second navigation', () => {
    expect(Routes[0].redirectTo).toBe('overview');
    expect(Routes[1].component).toBe(App);
    expect(host.querySelectorAll('article').length).toBe(7);
    expect(host.querySelector('nav')).toBeNull();
    expect(host.querySelector('h1')?.textContent).toContain('My dashboard');
    expect(host.querySelector('ngx-flight')).toBeTruthy();
    expect(vm.total()).toBe(75);
  });
  it('keeps all widget types available in the collection', () => {
    vm.collection.set(true);
    snapshot();
    expect(host.querySelectorAll('article').length).toBe(kinds.length);
    expect(host.querySelectorAll('progress').length).toBe(3);
    expect(vm.saved().layout.length).toBe(7);
  });
  it('switches all four theme variants without resetting the draft', () => {
    const root = document.documentElement;
    const initial = root.getAttribute('data-ngx-theme');
    vm.edit();
    vm.move(2, 3);
    snapshot();
    try {
      const colors = new Set<string>();
      for (const theme of ['academy-light', 'academy-dark', 'rewind-light', 'rewind-dark']) {
        root.setAttribute('data-ngx-theme', theme);
        const page = host.querySelector('ngx-dashboard-page')!;
        colors.add(getComputedStyle(page).backgroundColor);
        expect(getComputedStyle(host.querySelector('ngx-flight')!).backgroundImage).toContain(
          '/dashboard/'
        );
        expect(vm.layout()[2].kind).toBe('labs');
      }
      expect(colors.size).toBe(4);
    } finally {
      if (initial) root.setAttribute('data-ngx-theme', initial);
      else root.removeAttribute('data-ngx-theme');
    }
  });
  it('uses the welcome artwork and keeps the saved dashboard intact when browsing', () => {
    const root = document.documentElement;
    const previous = root.getAttribute('data-ngx-theme');
    try {
      root.setAttribute('data-ngx-theme', 'rewind-dark');
      host.style.width = '1440px';
      vm.welcome.set(true);
      snapshot();
      expect(getComputedStyle(host.querySelector('ngx-flight')!).backgroundImage).toContain(
        'dark-welcome-'
      );
      vm.browse();
      vm.cancel();
      expect(vm.layout()).toEqual(suggested());
    } finally {
      if (previous) root.setAttribute('data-ngx-theme', previous);
      else root.removeAttribute('data-ngx-theme');
    }
  });
  it('does not overlap checkboxes and labels', () => {
    const control = host.querySelector('.mdc-checkbox__background')!.getBoundingClientRect();
    const label = host.querySelector('.mdc-label')!.getBoundingClientRect();
    expect(control.width).toBeGreaterThan(0);
    expect(label.left).toBeGreaterThan(control.right);
  });
  it('moves and resizes a draft without mutating saved widgets', () => {
    vm.move(0, -1);
    expect(vm.editing()).toBeFalse();
    vm.move(2, 3);
    expect(vm.saved().layout[2].kind).toBe('tasks');
    vm.resize(vm.layout()[3]);
    expect(vm.layout().find((t) => t.kind === 'tasks')?.wide).toBeTrue();
    expect(vm.source.write).not.toHaveBeenCalled();
    vm.cancel();
    snapshot();
    expect(host.querySelector('dialog')?.textContent).toContain('Discard layout changes?');
    vm.finish();
    expect(vm.layout()).toEqual(suggested());
  });
  it('guards unsaved layout changes and allows navigation after saving', () => {
    const confirm = spyOn(window, 'confirm').and.returnValue(false);
    vm.add('subjects');
    expect(fixture.componentInstance.canLeave()).toBeFalse();
    vm.save();
    expect(fixture.componentInstance.canLeave()).toBeTrue();
    expect(confirm).toHaveBeenCalledTimes(1);
  });
  it('retains the editable draft when saving fails and retries successfully', () => {
    const write = vm.source.write as jasmine.Spy;
    write.and.returnValue(throwError(() => ({ status: 503 })));
    vm.add('notes');
    vm.save();
    expect(vm.changed()).toBeTrue();
    expect(vm.problem()).toContain('could not be saved');
    expect(vm.saved().layout.length).toBe(7);
    write.and.callFake(persist);
    vm.save();
    expect(vm.layout()[2].kind).toBe('notes');
    expect(vm.editing()).toBeFalse();
    expect(vm.problem()).toBe('');
  });
  it('undoes removal and keeps saved task content after clearing and restoring', () => {
    vm.addTask('tasks', 'Read more');
    vm.remove(vm.layout()[2]);
    vm.undo();
    expect(vm.changed()).toBeFalse();
    vm.replace([]);
    vm.save();
    snapshot();
    expect(host.textContent).toContain('Your dashboard is empty');
    vm.restore();
    expect(vm.tasks('tasks')[0].title).toBe('Read more');
  });
  it('duplicates a list with independent tasks', () => {
    vm.duplicate(vm.layout()[2]);
    vm.save();
    const copy = vm.layout()[3];
    expect(copy.id).not.toBe('tasks');
    vm.toggleTask(copy.id, 0);
    expect(vm.tasks('tasks')[0].done).toBeFalse();
    expect(vm.tasks(copy.id)[0].done).toBeTrue();
  });
  it('filters the library, configures a timer and keeps it as a draft until save', () => {
    vm.browse();
    snapshot();
    const input = host.querySelector<HTMLInputElement>('input[type=search]')!;
    input.value = 'timer';
    input.dispatchEvent(new Event('input'));
    snapshot();
    expect(host.querySelectorAll('.entry').length).toBe(1);
    click('[aria-label="Preview Focus timer"]');
    expect(host.querySelector('dialog')?.textContent).toContain('Session length');
    click('dialog footer button');
    expect(vm.layout()[2]).toEqual(tile('timer'));
    expect(vm.saved().layout.length).toBe(7);
    vm.add('timer');
    expect(vm.layout().length).toBe(8);
    vm.save();
    expect(vm.source.write).toHaveBeenCalledWith('layout', 1, { layout: vm.saved().layout, lists: [] });
  });
  it('saves lesson references without materializing lesson content', () => {
    click('[aria-label="Bookmark lesson"]');
    expect(vm.source.write).toHaveBeenCalledWith('bookmarks', 1, {
      bookmarks: [{ workshopId: 'a', pageId: 'b' }],
    });
    click('[aria-label="Remove bookmark"]');
    expect(vm.saved().bookmarks).toEqual([]);
  });
  it('changes a goal after confirming a target', () => {
    click('.goal button');
    click('.targets button:nth-child(4)');
    expect(vm.saved().goal).toBe(100);
    expect(host.textContent).toContain('45 minutes left');
    click('dialog footer button:last-child');
    expect(vm.saved().goal).toBe(120);
  });
  it('ignores blank tasks and updates completed counts', () => {
    vm.addTask('tasks', '  ');
    expect(vm.tasks('tasks').length).toBe(3);
    click('mat-checkbox input');
    expect(host.textContent).toContain('2 of 3 done');
    vm.addTask('tasks', '  Learn Rust  ');
    expect(vm.tasks('tasks')[0].title).toBe('Learn Rust');
  });
  it('replaces all scoped state on account change', () => {
    vm.setNote('Private');
    vm.add('timer');
    response = sample();
    account.set({ uuid: 'someone-else' });
    snapshot();
    const other = fixture.componentInstance.page()!.vm;
    expect(other).not.toBe(vm);
    expect(other.saved().note).not.toBe('Private');
    expect(other.editing()).toBeFalse();
  });
  it('distinguishes a first visit from an intentionally cleared layout', () => {
    response.state.layout = null;
    vm.load();
    snapshot();
    expect(host.textContent).toContain('Make this space yours');
    vm.browse();
    vm.cancel();
    expect(vm.welcome()).toBeTrue();
    response.state.layout = [];
    vm.load();
    snapshot();
    expect(host.textContent).toContain('Your dashboard is empty');
  });
  it('keeps a stale draft until explicitly reloading', () => {
    (vm.source.write as jasmine.Spy).and.returnValue(throwError(() => ({ status: 409 })));
    vm.add('timer');
    vm.save();
    vm.save();
    expect(vm.conflict()).toBeTrue();
    expect(vm.changed()).toBeTrue();
    expect(vm.source.write).toHaveBeenCalledTimes(1);
    response.state.revision = 2;
    vm.reload();
    expect(vm.saved().revision).toBe(2);
    expect(vm.changed()).toBeFalse();
  });
  it('keeps other cards available during a partial failure', () => {
    response = { ...response, unavailable: ['assessments'] };
    vm.load();
    snapshot();
    expect(host.textContent).toContain('Assessments unavailable');
    expect(host.textContent).toContain('Double a number');
    response = sample();
    click('.offline button');
    expect(vm.source.read).toHaveBeenCalledWith('assessments');
    expect(host.textContent).toContain('Rust starting point');
  });
});
describe('Dashboard layout files', () => {
  it('round trips size, order and session length without private fields', () => {
    const layout = [
      tile('timer', 45),
      tile('tasks'),
      { ...tile('tasks', 25, 'private-id'), wide: true },
    ];
    const text = serialize(layout);
    expect(text).not.toContain('private-id');
    expect(serialize(readLayout(text))).toBe(text);
  });
  it('rejects invalid and oversized layouts and ignores extra settings', () => {
    const wrap = (widgets: unknown[]) => JSON.stringify({ version: 1, widgets });
    for (const bad of [
      '{}',
      '[]',
      'invalid',
      wrap([null]),
      wrap([tile('notes'), tile('notes')]),
      wrap([tile('timer', -1)]),
      wrap(Array(25).fill(tile('tasks'))),
      wrap([{ kind: '__proto__', wide: false }]),
    ]) {
      expect(() => readLayout(bad)).toThrow();
    }
    expect(readLayout(wrap([{ kind: 'labs', wide: true, id: 'foreign', url: 'untrusted' }]))).toEqual([
      { ...tile('labs'), wide: true },
    ]);
  });
});
describe('Focus session', () => {
  it('uses a deadline, supports pause and stops at zero', () => {
    jasmine.clock().install();
    try {
      jasmine.clock().mockDate(new Date(2026, 0, 1));
      const fixture = TestBed.createComponent(FocusTimer);
      const timer = fixture.componentInstance;
      timer.toggle();
      jasmine.clock().tick(1000);
      expect(timer.display()).toBe('24:59');
      timer.toggle();
      jasmine.clock().tick(5000);
      expect(timer.display()).toBe('24:59');
      timer.toggle();
      jasmine.clock().tick(1499000);
      expect(timer.display()).toBe('00:00');
      expect(timer.running()).toBeFalse();
      timer.reset();
      expect(timer.display()).toBe('25:00');
    } finally {
      jasmine.clock().uninstall();
    }
  });
});

describe('Dashboard HTTP adapter', () => {
  it('uses the session and sends only the requested change and revision', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), DashboardData],
    });
    const api = TestBed.inject(DashboardData);
    const http = TestBed.inject(HttpTestingController);
    const storage = spyOn(Storage.prototype, 'getItem');
    api.read('labs').subscribe();
    const read = http.expectOne((r) => r.url === '/api/dashboard' && r.params.get('group') === 'labs');
    expect(read.request.withCredentials).toBeTrue();
    read.flush({});
    api.write('note', 3, { note: 'Private' }).subscribe();
    const change = http.expectOne('/api/dashboard/note');
    expect(change.request.method).toBe('PUT');
    expect(change.request.body).toEqual({ revision: 3, note: 'Private' });
    expect(storage).not.toHaveBeenCalled();
    change.flush({});
    http.verify();
  });
});
