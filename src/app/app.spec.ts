import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideZonelessChangeDetection(), provideNoopAnimations()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the router outlet', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
  });

  it('inherits light/dark document themes without replacing the route outlet', () => {
    const root = document.documentElement;
    const originalTheme = root.getAttribute('data-ngx-theme');
    const fixture = TestBed.createComponent(App);
    const reference = document.createElement('span');
    reference.style.fontFamily = 'var(--ngx-font-body)';
    document.body.append(reference);
    try {
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;
      const container = host.querySelector<HTMLElement>('.ngx-design-system')!;
      const outlet = container.querySelector('router-outlet');
      expect(host.classList.contains('ngx-learner-theme')).toBeTrue();
      for (const theme of ['dark', 'light']) {
        root.setAttribute('data-ngx-theme', theme);
        const computed = getComputedStyle(container);
        expect(computed.color).toBe(theme === 'light' ? 'rgb(23, 43, 58)' : 'rgb(232, 243, 255)');
        reference.style.color = 'var(--ngx-color-text)';
        reference.style.backgroundColor = 'var(--ngx-color-canvas)';
        expect(computed.color).toBe(getComputedStyle(reference).color);
        expect(computed.backgroundColor).toBe(getComputedStyle(reference).backgroundColor);
        expect(computed.fontFamily).toBe(getComputedStyle(reference).fontFamily);
        expect(container.querySelector('router-outlet')).toBe(outlet);
      }
    } finally {
      reference.remove();
      if (originalTheme === null) root.removeAttribute('data-ngx-theme');
      else root.setAttribute('data-ngx-theme', originalTheme);
    }
  });
});
