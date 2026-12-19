import { Component, input, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import { AssessmentTestService } from '../../assessment-test.service';
import { WidgetDashboardComponent } from './widget-dashboard.component';
import { WidgetContainerComponent } from './widget-container.component';
import { WidgetOrchestratorService } from '../services/widget-orchestrator.service';
import { WidgetRegistryService } from '../services/widget-registry.service';
import { DashboardLayoutManagerService } from '../services/dashboard-layout-manager.service';
import { WidgetDefinition, WidgetInstance, WidgetState } from '../interfaces';

@Component({ template: '' })
class SavedWidget {}

@Component({ selector: 'ngx-widget-container', template: '' })
class WidgetContainerStub {
  readonly instance = input.required<WidgetInstance>();
  readonly showHeader = input(false);
  readonly showActions = input(false);
  readonly allowResize = input(false);
  readonly allowMove = input(false);
  readonly allowRemove = input(false);
  readonly allowConfigure = input(false);
}

describe('Dashboard initialization feedback', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [WidgetDashboardComponent],
      providers: [
        provideZonelessChangeDetection(), provideNoopAnimations(),
        { provide: AssessmentTestService, useValue: {
          fetchUsersAssessments: () => of([]),
          fetchUserSubjectsEligibility: () => of([]),
        } },
      ],
    }).overrideComponent(WidgetDashboardComponent, {
      remove: { imports: [WidgetContainerComponent] },
      add: { imports: [WidgetContainerStub] },
    });
  });

  async function initialize(
    fixture: ComponentFixture<WidgetDashboardComponent>,
    create: jasmine.Spy,
    original: WidgetOrchestratorService['createWidget']
  ) {
    const pending: Promise<WidgetInstance>[] = [];
    await new Promise<void>((requested) => {
      create.and.callFake((...args: Parameters<WidgetOrchestratorService['createWidget']>) => {
        const result = original(...args);
        pending.push(result);
        if (pending.length === 2) requested();
        return result;
      });
      fixture.detectChanges();
    });
    await Promise.allSettled(pending);
    await fixture.whenStable();
  }

  it('explains an empty configuration without claiming absent learner activity', () => {
    const fixture = TestBed.createComponent(WidgetDashboardComponent);
    fixture.componentRef.setInput('autoLoad', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No widgets are configured');
    expect(fixture.nativeElement.textContent).toContain('Learner activity does not automatically add widgets');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('opens the adopted Add Widget menu and restores focus after Escape', async () => {
    const fixture = TestBed.createComponent(WidgetDashboardComponent);
    fixture.componentRef.setInput('autoLoad', false);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector('.empty-state button') as HTMLButtonElement;
    expect(trigger.hasAttribute('ngxButton')).toBeTrue();
    expect(trigger.disabled).toBeFalse();
    trigger.focus();
    trigger.click();
    await fixture.whenStable();
    const menu = document.querySelector<HTMLElement>('[role="menu"].ngx-design-system-overlay');
    expect(menu).not.toBeNull();
    expect(menu!.textContent).toContain('Available Widgets');
    menu!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
    await fixture.whenStable();
    expect(document.querySelector('[role="menu"].ngx-design-system-overlay')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('reports default failure safely, preserves the graph default and Add action, and keeps the warning after adding', async () => {
    const fixture = TestBed.createComponent(WidgetDashboardComponent);
    const orchestrator = TestBed.inject(WidgetOrchestratorService);
    const original = orchestrator.createWidget.bind(orchestrator);
    const create = spyOn(orchestrator, 'createWidget');
    spyOn(TestBed.inject(DashboardLayoutManagerService), 'loadLayout').and.returnValue(false);
    spyOn(console, 'error');
    await initialize(fixture, create, original);
    expect(create.calls.allArgs().map(([type]) => type)).toEqual(['todo-widget', 'graph-widget']);
    const message = 'The default dashboard could not be loaded.';
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(message);
    expect(fixture.nativeElement.textContent).not.toContain("Widget type 'graph-widget' not found");
    expect(fixture.nativeElement.querySelector('.empty-state button').textContent).toContain('Add Widget');
    const definition = TestBed.inject(WidgetRegistryService).getWidget('todo-widget')!;
    await fixture.componentInstance.addWidget(definition);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(message);
    expect(fixture.componentInstance.widgets().length).toBe(1);
    expect(fixture.nativeElement.textContent).not.toContain('Reload dashboard');
  });

  it('keeps partial saved-load warnings when adding and clears them only in a fresh successful initialization', async () => {
    const layout = TestBed.inject(DashboardLayoutManagerService);
    const registry = TestBed.inject(WidgetRegistryService);
    const known: WidgetDefinition = {
      type: 'saved-known', name: 'Saved known widget', description: 'Saved', category: 'Test',
      component: SavedWidget, defaultConfig: { title: 'Saved known widget', layout: { cols: 2, rows: 2 } },
    };
    const unavailable: WidgetDefinition = { ...known, type: 'saved-unavailable' };
    registry.register(known);
    const savedWidgets: WidgetInstance[] = [known, unavailable].map((definition, index) => ({
      id: `saved-${index}`, definition,
      config: { type: definition.type, title: `Saved ${index}`, layout: { cols: 2, rows: 2, x: index * 2, y: 0 } },
      data: { saved: index }, state: WidgetState.LOADED, createdAt: new Date(), updatedAt: new Date(),
    }));
    const savedSnapshot = savedWidgets.map(({ id, config, data }) => ({ id, config: structuredClone(config), data: structuredClone(data) }));
    spyOn(layout, 'loadLayout').and.callFake(() => {
      layout.updateDashboardConfig({ widgets: savedWidgets });
      return true;
    });
    spyOn(console, 'warn');
    const orchestrator = TestBed.inject(WidgetOrchestratorService);
    const original = orchestrator.createWidget.bind(orchestrator);
    const create = spyOn(orchestrator, 'createWidget');
    const fixture = TestBed.createComponent(WidgetDashboardComponent);
    await initialize(fixture, create, original);
    const warning = 'Some saved widgets could not be loaded. Reload the page to try again.';
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toBe(warning);
    expect(fixture.nativeElement.textContent).not.toContain('saved-unavailable');
    await fixture.componentInstance.addWidget(registry.getWidget('todo-widget')!);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toBe(warning);
    expect(fixture.componentInstance.widgets().length).toBe(3);
    expect(savedWidgets.map(({ id, config, data }) => ({ id, config, data }))).toEqual(savedSnapshot);
    fixture.destroy();

    const stillFailing = TestBed.createComponent(WidgetDashboardComponent);
    await initialize(stillFailing, create, original);
    expect(stillFailing.nativeElement.querySelector('[role="alert"]').textContent).toBe(warning);
    stillFailing.destroy();

    registry.register(unavailable);
    const fresh = TestBed.createComponent(WidgetDashboardComponent);
    await initialize(fresh, create, original);
    expect(fresh.nativeElement.querySelector('[role="alert"]')).toBeNull();
    expect(fresh.componentInstance.widgets()).toEqual(savedWidgets);
    expect(savedWidgets.map(({ id, config, data }) => ({ id, config, data }))).toEqual(savedSnapshot);
  });
});
