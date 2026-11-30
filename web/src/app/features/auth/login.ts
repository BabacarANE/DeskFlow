import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiClient } from '../../core/api/api-client';
import { errorMessage } from '../../core/api/api-error';
import { DEMO_ROLES } from '../../core/api/labels';
import { DemoRole, Provider } from '../../core/api/models';
import { AuthService, homeFor } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <div class="grid min-h-dvh grid-cols-[minmax(0,1fr)] lg:grid-cols-2">
      <section
        class="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-8 sm:px-8 lg:justify-center lg:px-12"
        aria-labelledby="login-title"
      >
        <p class="brand">DeskFlow</p>

        <div>
          <h1 id="login-title" class="page-title">Connexion</h1>
          <p class="mt-1 text-ink-muted">Plateforme de ticketing helpdesk multi-entreprises.</p>
        </div>

        @if (invitation()) {
          <p class="notice" role="status">
            Vous avez une invitation. Connectez-vous avec le compte dont l’adresse e-mail correspond
            à celle de l’invitation.
          </p>
        }

        <div class="section">
          <h2 class="section-title">Se connecter avec un compte existant</h2>
          <div class="grid gap-2">
            @for (p of providers; track p.id) {
              <a class="btn btn-secondary w-full" [href]="url(p.id)"
                >Continuer avec {{ p.label }}</a
              >
            }
          </div>
          <p class="hint">
            Le premier accès nécessite une invitation envoyée par l’administrateur de votre
            entreprise.
          </p>
        </div>

        <form class="section" [formGroup]="demoForm" (ngSubmit)="startDemo()">
          <fieldset>
            <legend class="section-title">Essayer la démo</legend>
            <p class="mt-1 text-sm text-ink-muted">
              Sans compte, avec des données fictives. Choisissez un profil.
            </p>
            <div class="rows mt-3">
              @for (r of demoRoles; track r.value) {
                <label
                  class="group flex min-h-11 cursor-pointer items-start gap-3 px-2 py-2.5 hover:bg-hover has-checked:bg-primary-soft"
                >
                  <input
                    type="radio"
                    class="mt-1 size-4"
                    formControlName="role"
                    [value]="r.value"
                  />
                  <span class="min-w-0">
                    <span class="block text-sm font-medium">{{ r.label }}</span>
                    <span class="block text-[0.8125rem] text-ink-muted group-has-checked:text-ink">
                      {{ r.hint }}
                    </span>
                  </span>
                </label>
              }
            </div>
          </fieldset>

          @if (error(); as message) {
            <p class="notice" role="alert">
              {{ message }}
            </p>
          }

          <button type="submit" class="btn btn-accent w-full" [disabled]="busy()">
            {{ busy() ? 'Connexion…' : 'Essayer la démo' }}
          </button>
        </form>
      </section>

      <!-- The real path of a new ticket: API, outbox and exchange, e-mail consumer of the Worker. -->
      <section
        class="hidden flex-col justify-center bg-ink px-12 py-12 text-surface lg:flex xl:px-20"
        aria-labelledby="flow-title"
      >
        <h2 id="flow-title" class="text-2xl font-semibold leading-tight">
          Le parcours d’un ticket
        </h2>
        <ol class="mt-8 max-w-md divide-y divide-on-ink-line border-y border-on-ink-line">
          @for (step of flow; track step.code) {
            <li class="py-5">
              <code class="break-words text-sm text-on-ink-signal">{{ step.code }}</code>
              <p class="mt-1.5 text-on-ink-muted">{{ step.text }}</p>
            </li>
          }
        </ol>
      </section>
    </div>
  `,
})
export class Login {
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly query = toSignal(inject(ActivatedRoute).queryParamMap);

  protected readonly providers: { id: Provider; label: string }[] = [
    { id: 'google', label: 'Google' },
    { id: 'github', label: 'GitHub' },
  ];
  protected readonly demoRoles = DEMO_ROLES;
  /** Shown beside the form: the route, the event and the consumer queue that really exist. */
  protected readonly flow = [
    { code: 'POST /api/v1/tickets', text: 'Le ticket est enregistré.' },
    { code: 'ticket.created', text: 'L’événement est publié sur RabbitMQ.' },
    { code: 'desk.email-ack', text: 'Le demandeur reçoit un accusé de réception par e-mail.' },
  ];
  /** The invitation token from `?invitation=` is carried into the OAuth redirect. */
  protected readonly invitation = computed(() => this.query()?.get('invitation') ?? null);
  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly demoForm = inject(NonNullableFormBuilder).group({
    role: 'demandeur' as DemoRole,
  });

  protected url(provider: Provider): string {
    return this.api.externalLoginUrl(provider, this.invitation());
  }

  protected async startDemo(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const me = await this.auth.loginDemo(this.demoForm.controls.role.value);
      await this.router.navigateByUrl(homeFor(me.role));
    } catch (err) {
      this.error.set(errorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}
