import { ChangeDetectionStrategy, Component, HostListener, inject, viewChild } from '@angular/core';
import { NgxUserMetadataService } from '@tmdjr/ngx-user-metadata';
import { DashboardPage } from './dashboard.page';

@Component({
  selector: 'mfe-user-journey-dashboard',
  imports: [DashboardPage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ngx-learner-theme' },
  styles: [':host {display:block;width:100%;min-width:0}'],
  template: `@for (owner of [metadata.userMetadata()?.uuid ?? 'standalone']; track owner) {
    <ngx-dashboard-page class="ngx-design-system" />
  }`,
})
export class App {
  readonly metadata = inject(NgxUserMetadataService);
  readonly page = viewChild(DashboardPage);
  canLeave() {
    return !this.page()?.vm.changed() || window.confirm('Discard unsaved dashboard layout changes?');
  }
  @HostListener('window:beforeunload', ['$event'])
  protect(event: BeforeUnloadEvent) {
    if (this.page()?.vm.changed()) {
      event.preventDefault();
      event.returnValue = true;
    }
  }
}
export default App;
