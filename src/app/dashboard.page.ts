import {
  ChangeDetectionStrategy,
  Component,
  inject,
  ViewEncapsulation,
  computed,
  HostListener,
} from '@angular/core';
import { Router } from '@angular/router';
import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule, MAT_ICON_DEFAULT_OPTIONS } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { NgxButton } from '@tmdjr/ngx-workshop-design-system';
import { DashboardData, assessments, labs, workshops } from './dashboard.data';
import { DashboardStore } from './dashboard.store';
import { kinds, tile, Tile } from './dashboard.model';
import { FlightComponent } from './flight.component';
import { WidgetComponent } from './widget.component';
import { SheetComponent } from './sheet.component';

@Component({
  selector: 'ngx-dashboard-page',
  providers: [
    DashboardData,
    DashboardStore,
    { provide: MAT_ICON_DEFAULT_OPTIONS, useValue: { fontSet: 'material-symbols-outlined' } },
  ],
  imports: [
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    NgxButton,
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    FlightComponent,
    WidgetComponent,
    SheetComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  templateUrl: './dashboard.page.html',
  styleUrls: [
    './dashboard.theme.scss',
    './dashboard.controls.scss',
    './dashboard.page.scss',
    './dashboard.responsive.scss',
  ],
})
export class DashboardPage {
  readonly vm = inject(DashboardStore);
  private readonly router = inject(Router, { optional: true });

  @HostListener('click', ['$event'])
  followLink(event: MouseEvent) {
    if (
      !this.router ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (
      !(link instanceof HTMLAnchorElement) ||
      link.origin !== location.origin ||
      link.target ||
      link.download
    )
      return;
    event.preventDefault();
    void this.router.navigateByUrl(link.pathname + link.search + link.hash);
  }

  readonly date = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date());
  readonly starters = [
    { href: workshops, label: 'Explore workshops', icon: 'book' },
    { href: assessments, label: 'Unlock a subject', icon: 'assignment' },
    { href: labs, label: 'Try a coding lab', icon: 'code' },
  ];
  readonly items = computed(() => (this.vm.collection() ? kinds.map((k) => tile(k)) : this.vm.layout()));
  readonly empty = computed(
    () => !this.vm.editing() && !this.vm.collection() && (this.vm.welcome() || !this.vm.layout().length)
  );
  actions(item: Tile) {
    if (this.vm.editing()) return;
    if (item.kind === 'goal') this.vm.open('goal');
    else this.vm.edit();
  }
}
