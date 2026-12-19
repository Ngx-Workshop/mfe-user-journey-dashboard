import { Component, provideZonelessChangeDetection, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { WidgetContainerComponent } from './widget-container.component';
import { WidgetRegistryService } from '../services/widget-registry.service';
import { WidgetOrchestratorService } from '../services/widget-orchestrator.service';
import { WidgetCommunicationService } from '../services/widget-communication.service';

@Component({ template: '<p>Loaded widget content</p>' })
class TestWidget {}

describe('Widget container states and menu', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [WidgetContainerComponent],
    providers: [provideZonelessChangeDetection(), provideNoopAnimations()],
  }));

  async function setup() {
    const registry = TestBed.inject(WidgetRegistryService);
    registry.register({
      type: 'test', name: 'Test widget', description: 'Test', category: 'Test',
      component: TestWidget, defaultConfig: { title: 'Test widget', layout: { cols: 2, rows: 2 } },
    });
    const orchestrator = TestBed.inject(WidgetOrchestratorService);
    const instance = await orchestrator.createWidget('test', {});
    const mount = spyOn(orchestrator, 'loadWidgetComponent').and.callThrough();
    const fixture = TestBed.createComponent(WidgetContainerComponent);
    fixture.componentRef.setInput('instance', instance);
    return { registry, fixture, mount };
  }

  it('keeps a mount point while loading and displays the loaded component', async () => {
    const { registry, fixture, mount } = await setup();
    let finish!: (component: Type<TestWidget>) => void;
    let requested!: () => void;
    const request = new Promise<void>((resolve) => requested = resolve);
    spyOn(registry, 'loadComponent').and.callFake(() => {
      requested();
      return new Promise((resolve) => finish = resolve);
    });
    fixture.detectChanges();
    await request;
    expect(fixture.nativeElement.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(fixture.componentInstance.widgetContainer).toBeDefined();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('Loading');
    finish(TestWidget);
    await mount.calls.mostRecent().returnValue;
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('mat-spinner')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Loaded widget content');
    expect(fixture.nativeElement.querySelector('.widget-component-container').hidden).toBeFalse();
  });

  it('shows a load error and retries successfully', async () => {
    const { registry, fixture, mount } = await setup();
    let requested!: () => void;
    const request = new Promise<void>((resolve) => requested = resolve);
    const load = spyOn(registry, 'loadComponent').and.callFake(async () => {
      requested();
      throw new Error('Component unavailable');
    });
    spyOn(console, 'error');
    fixture.detectChanges();
    await request;
    await expectAsync(mount.calls.mostRecent().returnValue).toBeRejected();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Component unavailable');
    expect(fixture.nativeElement.querySelector('mat-spinner')).toBeNull();
    const retry = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find((button) => button.textContent?.trim() === 'Retry')!;
    expect(retry.hasAttribute('ngxButton')).toBeTrue();
    expect(retry.disabled).toBeFalse();
    let retried!: () => void;
    const nextRequest = new Promise<void>((resolve) => retried = resolve);
    load.and.callFake(async () => { retried(); return TestWidget; });
    retry.click();
    fixture.detectChanges();
    await nextRequest;
    await mount.calls.mostRecent().returnValue;
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Loaded widget content');
    await TestBed.inject(WidgetOrchestratorService).createWidget('test', {});
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('disables Configure (unavailable) in the real menu and emits no configure event', async () => {
    const { fixture } = await setup();
    const communication = TestBed.inject(WidgetCommunicationService);
    const configure = jasmine.createSpy('configure event');
    communication.subscribe('WIDGET_CONFIGURE_REQUEST', configure);
    fixture.detectChanges();
    const settings = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find((button) => button.textContent?.trim() === 'settings')!;
    settings.click();
    await fixture.whenStable();
    const action = Array.from(document.querySelectorAll<HTMLButtonElement>('button[mat-menu-item]'))
      .find((button) => button.textContent?.includes('Configure (unavailable)'))!;
    expect(action).toBeDefined();
    expect(action.disabled).toBeTrue();
    expect(action.getAttribute('aria-disabled')).toBe('true');
    expect(action.closest('[role="menu"]')?.classList.contains('ngx-design-system-overlay')).toBeTrue();
    action.click();
    action.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(configure).not.toHaveBeenCalled();
  });
});
