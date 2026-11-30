import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="flex max-w-md flex-col items-start gap-3 py-6">
      <p class="font-mono text-5xl text-ink-muted" aria-hidden="true">404</p>
      <h1 class="page-title">Page introuvable</h1>
      <p class="text-ink-muted">Cette adresse n’existe pas ou n’existe plus.</p>
      <a routerLink="/" class="btn btn-secondary mt-3">Retour à l’accueil</a>
    </section>
  `,
})
export class NotFound {}
