import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { TestsInfoWidgetComponent } from './tests-info-widget.component';
import { TodoWidgetComponent } from './todo-widget.component';

describe('Assessment widget availability', () => {
  beforeEach(() => TestBed.configureTestingModule({
    imports: [TestsInfoWidgetComponent, TodoWidgetComponent],
    providers: [provideZonelessChangeDetection(), provideNoopAnimations(), provideRouter([])],
  }));

  it('distinguishes missing Assessment Info input from an explicitly empty result', () => {
    const fixture = TestBed.createComponent(TestsInfoWidgetComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('Assessment data is unavailable');
    fixture.componentRef.setInput('data', { assessmentTests: [], subjectLevels: [] });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('No assessment information');
    expect(fixture.nativeElement.textContent).not.toContain('Assessment data is unavailable');
  });

  it('keeps quick actions and reports unavailable task data without inventing connectivity or tasks', () => {
    const fixture = TestBed.createComponent(TodoWidgetComponent);
    fixture.componentInstance.config = { type: 'todo-widget', title: 'Todo List', layout: { cols: 2, rows: 2 } };
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('Task data is unavailable');
    expect(fixture.nativeElement.querySelector('.quick-actions')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('not connected');
    expect(fixture.nativeElement.querySelector('.todo-item')).toBeNull();
  });

  it('renders populated data including tasks with and without a due date', () => {
    const fixture = TestBed.createComponent(TodoWidgetComponent);
    fixture.componentInstance.config = { type: 'todo-widget', title: 'Todo List', layout: { cols: 2, rows: 2 } };
    fixture.componentRef.setInput('data', {
      subjectLevels: [
        { subject: 'ANGULAR', levelCount: 1, totalCount: 3, enabled: true },
        { subject: 'RXJS', levelCount: 0, totalCount: 3, enabled: false },
      ],
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Advance in ANGULAR');
    expect(fixture.nativeElement.textContent).toContain('Unlock RXJS');
    const items = fixture.nativeElement.querySelectorAll('.todo-item') as NodeListOf<HTMLElement>;
    expect(items.length).toBe(2);
    expect(items[0].querySelector('small')).toBeNull();
    expect(items[1].querySelector('small')?.textContent).toContain('Due:');
    expect(fixture.nativeElement.querySelector('.quick-actions')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
  });

  it('distinguishes an empty data result and updates when input becomes unavailable', () => {
    const fixture = TestBed.createComponent(TodoWidgetComponent);
    fixture.componentInstance.config = { type: 'todo-widget', title: 'Todo List', layout: { cols: 2, rows: 2 } };
    fixture.componentRef.setInput('data', { assessmentTests: [], subjectLevels: [] });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.empty-state').textContent).toContain('No learning tasks to show');
    expect(fixture.nativeElement.querySelector('.todo-item')).toBeNull();
    expect(fixture.nativeElement.querySelector('[role="status"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('.quick-actions')).not.toBeNull();
    fixture.componentRef.setInput('data', undefined);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.empty-state')).toBeNull();
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain('Task data is unavailable');
    expect(fixture.nativeElement.querySelector('.quick-actions')).not.toBeNull();
  });
});
