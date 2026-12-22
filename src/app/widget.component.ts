import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatMenu, MatMenuModule } from '@angular/material/menu';
import { NgxButton } from '@tmdjr/ngx-workshop-design-system';
import { DashboardStore } from './dashboard.store';
import { catalog, Tile } from './dashboard.model';
import { labs, assessments } from './dashboard.data';
import { FlightComponent } from './flight.component';
import { FocusTimer } from './focus-timer';

@Component({
  selector: 'ngx-widget',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatMenuModule,
    MatIconModule,
    NgxButton,
    FlightComponent,
    FocusTimer,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './widget.component.html',
  styleUrls: ['./widget.component.scss', './widget.responsive.scss'],
})
export class WidgetComponent {
  readonly vm = inject(DashboardStore);
  readonly item = input.required<Tile>();
  readonly menu = input.required<MatMenu>();
  readonly manage = output();
  readonly catalog = catalog;
  readonly labs = labs;
  readonly assessments = assessments;
  readonly peak = computed(() => Math.max(25, ...this.vm.summary().days));
  readonly days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  readonly today = (new Date().getDay() + 6) % 7;
  readonly tasks = computed(() => this.vm.tasks(this.item().id));
  readonly done = computed(() => this.tasks().filter((t) => t.done).length);
  readonly lesson = computed(() => this.vm.summary().lesson);
  readonly pages = computed(() => Array.from({ length: this.lesson()?.total ?? 0 }, (_, i) => i));
  readonly rows = computed(() => {
    const kind = this.item().kind;
    return kind === 'labs' || kind === 'assessments' || kind === 'bookmarks'
      ? this.vm.summary()[kind]
      : [];
  });
  private readonly router = inject(Router, { optional: true });
  go(href: string) {
    if (this.router) void this.router.navigateByUrl(href);
    else window.location.assign(href);
  }
}
