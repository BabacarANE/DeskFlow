import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <section class="flex max-w-md flex-col items-start gap-3 py-6">
      <p class="font-mono text-5xl text-ink-muted" aria-hidden="true">403</p>
      <h1 class="page-title">Accès refusé</h1>
      <p class="text-ink-muted">Votre rôle ne permet pas d’ouvrir cette page.</p>
      <a routerLink="/" class="btn btn-secondary mt-3">Retour à l’accueil</a>
    </section>
  `,
})
export class Forbidden {}
