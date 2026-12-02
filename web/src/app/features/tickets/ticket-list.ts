import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { debounceTime, firstValueFrom } from 'rxjs';
import { ApiClient } from '../../core/api/api-client';
import {
  PRIORITIES,
  PRIORITY_LABELS,
  SORT_LABELS,
  STATUSES,
  STATUS_LABELS,
} from '../../core/api/labels';
import { Category, TicketSort, UserRef } from '../../core/api/models';
import { isSlaBreached } from '../../core/api/ticket-rules';
import { AuthService } from '../../core/auth/auth.service';
import { RealtimeService } from '../../core/realtime/realtime.service';
import { Pager } from '../../shared/pager';
import { StatusMessage } from '../../shared/status-message';
import { PriorityBadge, SlaBadge, StatusBadge } from './ticket-badges';
import { TICKET_PAGE_SIZE, TicketFilters, TicketListState } from './ticket-list-state';

const REFRESH_DEBOUNCE_MS = 400;

@Component({
  selector: 'app-ticket-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink, Pager, StatusMessage, StatusBadge, PriorityBadge, SlaBadge],
  template: `
    <section class="page" aria-labelledby="tickets-title">
      <div class="page-header">
        <div class="flex flex-wrap items-baseline gap-x-3">
          <h1 id="tickets-title" class="page-title">Tickets</h1>
          @if (hasResults()) {
            <p class="meta" role="status">
              {{ state.total() }} ticket{{ state.total() > 1 ? 's' : '' }}
            </p>
          }
        </div>
        <a routerLink="/tickets/new" class="btn btn-accent">Nouveau ticket</a>
      </div>

      <!-- One compact bar: every filter stays visible, with its label. -->
      <form
        class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-x-3 gap-y-3 border-b border-line pb-5 text-sm pointer-coarse:grid-cols-[repeat(auto-fill,minmax(min(100%,12.5rem),1fr))] [&_select]:px-1.5 [&_select]:text-[0.8125rem]"
        role="search"
        aria-label="Filtrer les tickets"
        (submit)="$event.preventDefault(); search(searchInput.value)"
      >
        <div class="col-span-full">
          <label for="filter-q" class="label"> Rechercher (titre ou numéro) </label>
          <div class="flex max-w-xl gap-2">
            <input
              #searchInput
              id="filter-q"
              type="search"
              class="field"
              maxlength="100"
              autocomplete="off"
              [value]="state.filters().q"
            />
            <button type="submit" class="btn btn-secondary">Rechercher</button>
          </div>
        </div>

        <div>
          <label for="filter-status" class="label">Statut</label>
          <select id="filter-status" class="field" (change)="setFilter('status', value($event))">
            <option value="" [selected]="state.filters().status === ''">Tous les statuts</option>
            @for (status of statuses; track status) {
              <option [value]="status" [selected]="state.filters().status === status">
                {{ statusLabels[status] }}
              </option>
            }
          </select>
        </div>

        <div>
          <label for="filter-priority" class="label">Priorité</label>
          <select
            id="filter-priority"
            class="field"
            (change)="setFilter('priority', value($event))"
          >
            <option value="" [selected]="state.filters().priority === ''">
              Toutes les priorités
            </option>
            @for (priority of priorities; track priority) {
              <option [value]="priority" [selected]="state.filters().priority === priority">
                {{ priorityLabels[priority] }}
              </option>
            }
          </select>
        </div>

        @if (state.canFilterAssignee()) {
          <div>
            <label for="filter-assignee" class="label">Assigné à</label>
            <select
              id="filter-assignee"
              class="field"
              (change)="setFilter('assignee', value($event))"
            >
              <option value="" [selected]="state.filters().assignee === ''">Tout le monde</option>
              <option value="me" [selected]="state.filters().assignee === 'me'">Moi</option>
              <option value="unassigned" [selected]="state.filters().assignee === 'unassigned'">
                Non assigné
              </option>
              @for (assignee of assignees(); track assignee.id) {
                <option [value]="assignee.id" [selected]="state.filters().assignee === assignee.id">
                  {{ assignee.displayName }}
                </option>
              }
            </select>
          </div>
        }

        <div>
          <label for="filter-category" class="label">Catégorie</label>
          <select
            id="filter-category"
            class="field"
            (change)="setFilter('categoryId', value($event))"
          >
            <option value="" [selected]="state.filters().categoryId === ''">
              Toutes les catégories
            </option>
            @for (category of categories(); track category.id) {
              <option [value]="category.id" [selected]="state.filters().categoryId === category.id">
                {{ category.name }}
              </option>
            }
          </select>
        </div>

        <div>
          <label for="filter-sort" class="label">Trier par</label>
          <select id="filter-sort" class="field" (change)="setFilter('sort', value($event))">
            @for (sort of sorts; track sort) {
              <option [value]="sort" [selected]="state.filters().sort === sort">
                {{ sortLabels[sort] }}
              </option>
            }
          </select>
        </div>

        <div>
          <label for="filter-direction" class="label">Ordre</label>
          <select
            id="filter-direction"
            class="field"
            (change)="setFilter('direction', value($event))"
          >
            <option value="desc" [selected]="state.filters().direction === 'desc'">
              Décroissant
            </option>
            <option value="asc" [selected]="state.filters().direction === 'asc'">Croissant</option>
          </select>
        </div>

        @if (state.hasActiveFilters()) {
          <div class="flex items-end">
            <button type="button" class="btn link" (click)="reset(searchInput)">
              Réinitialiser les filtres
            </button>
          </div>
        }
      </form>

      @switch (state.status()) {
        @case ('loading') {
          <app-status-message kind="loading" message="Chargement des tickets…" />
        }
        @case ('error') {
          <app-status-message kind="error" [message]="state.error()" (retry)="state.load()" />
        }
        @default {
          @if (state.items().length === 0) {
            <app-status-message
              kind="empty"
              [message]="
                state.hasActiveFilters()
                  ? 'Aucun ticket ne correspond à ces filtres.'
                  : 'Aucun ticket pour le moment.'
              "
            />
          } @else {
            <div
              class="table-wrap"
              tabindex="0"
              role="region"
              aria-label="Tableau des tickets, défilement horizontal possible"
            >
              <table class="table">
                <caption class="sr-only">
                  Liste des tickets
                </caption>
                <thead>
                  <tr>
                    <th scope="col">N°</th>
                    <th scope="col">Titre</th>
                    <th scope="col">Statut</th>
                    <th scope="col">Priorité</th>
                    <th scope="col">{{ isAgent() ? 'Demandeur' : 'Catégorie' }}</th>
                    @if (isAgent()) {
                      <th scope="col">Assigné à</th>
                    }
                    <th scope="col">Mis à jour</th>
                  </tr>
                </thead>
                <tbody>
                  @for (ticket of state.items(); track ticket.id) {
                    <tr>
                      <td class="mono whitespace-nowrap text-ink-muted">#{{ ticket.number }}</td>
                      <td class="min-w-60">
                        <a [routerLink]="['/tickets', ticket.id]" class="link font-medium">
                          {{ ticket.title }}
                        </a>
                        @if (ticket.category) {
                          <span class="block text-[0.8125rem] text-ink-muted">
                            {{ ticket.category.name }}
                          </span>
                        }
                        @if (isAgent() && breached(ticket)) {
                          <app-sla-badge class="mt-1 block" />
                        }
                      </td>
                      <td><app-status-badge [status]="ticket.status" /></td>
                      <td><app-priority-badge [priority]="ticket.priority" /></td>
                      <td class="whitespace-nowrap">
                        @if (isAgent()) {
                          {{ ticket.requester.displayName }}
                        } @else {
                          {{ ticket.category?.name ?? '—' }}
                        }
                      </td>
                      @if (isAgent()) {
                        <td class="whitespace-nowrap">
                          {{ ticket.assignee?.displayName ?? 'Non assigné' }}
                        </td>
                      }
                      <td class="mono whitespace-nowrap">
                        {{ ticket.updatedAt | date: 'dd/MM/yyyy HH:mm' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <app-pager
              [page]="state.page()"
              [pageSize]="pageSize"
              [total]="state.total()"
              (pageChange)="state.goToPage($event)"
            />
          }
        }
      }
    </section>
  `,
})
export class TicketList implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthService);
  protected readonly state = inject(TicketListState);

  protected readonly statuses = STATUSES;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly priorities = PRIORITIES;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly sorts: TicketSort[] = ['createdAt', 'updatedAt', 'priority', 'number'];
  protected readonly sortLabels = SORT_LABELS;
  protected readonly pageSize = TICKET_PAGE_SIZE;

  protected readonly categories = signal<Category[]>([]);
  protected readonly assignees = signal<UserRef[]>([]);
  protected readonly isAgent = this.state.canFilterAssignee;
  /** A loaded, non-empty list: the header then shows the counter. */
  protected readonly hasResults = computed(
    () => !['loading', 'error'].includes(this.state.status()) && this.state.items().length > 0,
  );

  constructor() {
    // Any ticket event may change the list (new ticket, assignment, reply): refresh discreetly.
    inject(RealtimeService)
      .events.pipe(debounceTime(REFRESH_DEBOUNCE_MS), takeUntilDestroyed())
      .subscribe(() => void this.state.reloadQuietly());
  }

  ngOnInit(): void {
    void this.state.load();
    void this.loadOptions();
  }

  protected readonly breached = isSlaBreached;

  /** Value of the control that fired a change event. */
  protected value(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected setFilter<K extends keyof TicketFilters>(key: K, value: string): void {
    void this.state.setFilters({ [key]: value as TicketFilters[K] });
  }

  protected search(value: string): void {
    void this.state.setFilters({ q: value });
  }

  protected reset(search: HTMLInputElement): void {
    search.value = '';
    void this.state.reset();
  }

  /** Filter choices are best effort: a failure leaves the lists empty, the tickets still load. */
  private async loadOptions(): Promise<void> {
    try {
      this.categories.set(await firstValueFrom(this.api.listCategories()));
    } catch {
      this.categories.set([]);
    }
    if (this.state.canFilterAssignee() && this.auth.user()) {
      try {
        this.assignees.set(await firstValueFrom(this.api.listAssignees()));
      } catch {
        this.assignees.set([]);
      }
    }
  }
}
