import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** Loading, empty or error block shared by every list (SPEC section 10). */
@Component({
  selector: 'app-status-message',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (kind()) {
      @case ('loading') {
        <p class="meta" role="status">
          {{ message() || 'Chargement…' }}
        </p>
        <div class="skeleton mt-2" aria-hidden="true"><span></span><span></span><span></span></div>
      }
      @case ('empty') {
        <p class="border-y border-line py-8 text-ink-muted">{{ message() }}</p>
      }
      @case ('error') {
        <div class="notice flex flex-wrap items-center justify-between gap-3" role="alert">
          <p>{{ message() }}</p>
          <button type="button" class="btn btn-secondary btn-small" (click)="retry.emit()">
            Réessayer
          </button>
        </div>
      }
    }
  `,
})
export class StatusMessage {
  readonly kind = input.required<'loading' | 'empty' | 'error'>();
  readonly message = input('');
  readonly retry = output<void>();
}
