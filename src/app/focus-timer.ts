import { ChangeDetectionStrategy, Component, computed, input, signal, OnDestroy } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { NgxButton } from '@tmdjr/ngx-workshop-design-system';

@Component({
  selector: 'ngx-focus-timer',
  imports: [MatButtonModule, NgxButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <div role="timer">{{ display() }}</div>
    <p aria-live="polite">
      {{
        remaining() === 0
          ? 'Focus session complete'
          : running()
            ? 'Focus session in progress'
            : paused()
              ? 'Session paused'
              : 'One uninterrupted study session'
      }}
    </p>
    <section>
      <button mat-flat-button ngxButton motion="none" (click)="toggle()">
        {{ running() ? 'Pause timer' : paused() ? 'Resume timer' : 'Start timer' }}
      </button>
      @if (paused() || remaining() === 0) {
        <button class="link" (click)="reset()">Reset</button>
      }
    </section>`,
  styles: [
    `
      :host {
        display: flex;
        flex: 1;
        flex-direction: column;
        justify-content: space-around;
        text-align: center;
        gap: 10px;
      }
      div {
        font: 500 48px/1.2 var(--ngx-font-mono);
      }
      p {
        color: var(--muted);
      }
      section {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 18px;
        flex-wrap: wrap;
      }
    `,
  ],
})
export class FocusTimer implements OnDestroy {
  readonly minutes = input(25);
  private readonly seconds = signal<number | null>(null);
  readonly remaining = computed(() => this.seconds() ?? this.minutes() * 60);
  readonly running = signal(false);
  readonly paused = computed(() => !this.running() && this.remaining() > 0 && this.seconds() !== null);
  readonly display = computed(() =>
    [Math.floor(this.remaining() / 60), this.remaining() % 60]
      .map((n) => String(n).padStart(2, '0'))
      .join(':')
  );
  private handle?: number;
  private until = 0;
  private tick() {
    this.seconds.set(Math.max(0, Math.ceil((this.until - Date.now()) / 1000)));
    if (!this.remaining()) this.stop();
  }
  private stop() {
    window.clearInterval(this.handle);
    this.running.set(false);
  }
  toggle() {
    if (this.running()) {
      this.tick();
      this.stop();
      return;
    }
    if (!this.remaining()) this.reset();
    this.until = Date.now() + 1000 * this.remaining();
    this.running.set(true);
    this.handle = window.setInterval(() => this.tick(), 250);
  }
  reset() {
    this.stop();
    this.seconds.set(null);
  }
  ngOnDestroy() {
    this.stop();
  }
}
