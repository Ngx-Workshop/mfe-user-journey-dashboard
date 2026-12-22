import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NgxButton } from '@tmdjr/ngx-workshop-design-system';
import { DashboardStore } from './dashboard.store';
import {
  catalog,
  durations,
  Kind,
  kinds,
  readLayout,
  serialize,
  targets,
  Tile,
} from './dashboard.model';

@Component({
  selector: 'ngx-dashboard-sheet',
  imports: [FormsModule, MatButtonModule, MatIconModule, NgxButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sheet.component.html',
  styleUrl: './sheet.component.scss',
})
export class SheetComponent implements AfterViewInit, OnDestroy {
  readonly vm = inject(DashboardStore);
  readonly modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  readonly mode = this.vm.sheet;
  readonly drawer = computed(() => this.mode() === 'library' || this.mode() === 'timer');
  readonly catalog = catalog;
  readonly targets = targets;
  readonly durations = durations;
  readonly query = signal('');
  readonly goal = signal(this.vm.saved().goal);
  readonly minutes = signal(25);
  readonly title = signal('');
  readonly note = signal(this.vm.saved().note);
  readonly fileName = signal('');
  readonly imported = signal<Tile[] | null>(null);
  readonly invalid = signal('');
  readonly filtered = computed(() =>
    kinds.filter((k) =>
      (catalog[k].title + ' ' + catalog[k].description)
        .toLowerCase()
        .includes(this.query().trim().toLowerCase())
    )
  );
  readonly groups = computed(() =>
    [false, true].map((added) => ({
      added,
      items: this.filtered().filter((k) => this.vm.layout().some((t) => t.kind === k) === added),
    }))
  );
  private selection = 0;
  ngAfterViewInit() {
    this.modal().nativeElement.showModal();
  }
  ngOnDestroy() {
    this.modal().nativeElement.close();
  }
  close() {
    this.vm.sheet.set(null);
    if (!this.vm.conflict()) this.vm.problem.set('');
  }
  show(mode: 'library' | 'timer' | 'review' | 'import') {
    this.mode.set(mode);
    this.modal().nativeElement.scrollTop = 0;
    this.modal().nativeElement.focus();
  }
  add(kind: Kind) {
    if (kind === 'timer') this.show('timer');
    else this.vm.add(kind);
  }
  download() {
    const item = this.vm.active();
    const file = new Blob([serialize(item ? [item] : this.vm.layout())], { type: 'application/json' });
    const a = document.createElement('a');
    a.download = item ? item.kind + '.json' : 'study-layout.json';
    a.href = URL.createObjectURL(file);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    this.close();
  }
  async choose(file?: File) {
    if (!file) return;
    const seq = ++this.selection;
    this.invalid.set('');
    this.imported.set(null);
    this.fileName.set(file.name);
    try {
      if (file.size > 65536) throw Error('Too large');
      const result = readLayout(await file.text());
      if (seq === this.selection) this.imported.set(result);
    } catch {
      if (seq === this.selection)
        this.invalid.set('Choose a valid dashboard JSON file up to 64 KB with at most 24 widgets.');
    }
  }
}
