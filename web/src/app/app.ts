import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  NavigationSkipped,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map } from 'rxjs';
import { ROLE_LABELS } from './core/api/labels';
import { Role } from './core/api/models';
import { isAgentRole } from './core/api/ticket-rules';
import { AuthService } from './core/auth/auth.service';
import { RealtimeService } from './core/realtime/realtime.service';
import { NotificationBell } from './shared/notification-bell';

interface NavItem {
  label: string;
  path: string;
  roles: readonly Role[];
}

const NAV: NavItem[] = [
  { label: 'Tickets', path: '/tickets', roles: ['TenantAdmin', 'Agent', 'Requester'] },
  {
    label: 'Base de connaissances',
    path: '/kb',
    roles: ['TenantAdmin', 'Agent', 'Requester'],
  },
  { label: 'Administration', path: '/admin', roles: ['TenantAdmin'] },
  { label: 'Entreprises', path: '/platform/tenants', roles: ['SuperAdmin'] },
];

/** From this width the navigation is a side rail; below it, a drawer. Same value as shell.css. */
export const DESKTOP_QUERY = '(min-width: 64rem)';

/** Parts of the shell whose controls move, hide or are rebuilt when the width crosses the query. */
type FocusZone = 'bell' | 'drawer' | 'toggle' | null;

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, NotificationBell],
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './app.css',
  templateUrl: './app.html',
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '(document:click)': 'onDocumentClick($event)',
    '(document:focusin)': 'rememberZone($event)',
    '(document:pointerdown)': 'rememberZone($event)',
  },
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly hasRealtime = computed(() => isAgentRole(this.auth.role()));

  private readonly injector = inject(Injector);
  private readonly menuToggle = viewChild<ElementRef<HTMLButtonElement>>('menuToggle');
  private readonly drawer = viewChild<ElementRef<HTMLElement>>('drawer');
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Where the user last was: the focused element itself may be gone when the width changes. */
  private focusZone: FocusZone = null;

  private readonly breakpoints = inject(BreakpointObserver);
  protected readonly isDesktop = toSignal(
    this.breakpoints.observe(DESKTOP_QUERY).pipe(map((state) => state.matches)),
    { initialValue: this.breakpoints.isMatched(DESKTOP_QUERY) },
  );

  private readonly menuOpen = signal(false);
  /** The drawer only exists on small screens, for a signed-in user. */
  protected readonly drawerOpen = computed(
    () => this.menuOpen() && !this.isDesktop() && this.auth.user() !== null,
  );

  constructor() {
    inject(RealtimeService).init();

    // Widening the window turns the drawer into the rail: it must not come back open later.
    let wasDesktop = this.isDesktop();
    effect(() => {
      const desktop = this.isDesktop();
      untracked(() => {
        if (desktop) this.menuOpen.set(false);
        if (desktop !== wasDesktop) this.keepFocus(desktop);
        wasDesktop = desktop;
      });
    });

    // Choosing a destination closes the drawer, including the page already shown.
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd || e instanceof NavigationSkipped),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        if (!this.menuOpen()) return;
        this.menuOpen.set(false);
        this.focusAfterRender(() => this.content().nativeElement);
      });
  }

  protected readonly navItems = computed(() => {
    const role = this.auth.role();
    return role ? NAV.filter((item) => item.roles.includes(role)) : [];
  });

  protected toggleMenu(): void {
    const open = !this.drawerOpen();
    this.menuOpen.set(open);
    if (open) {
      // The drawer is fixed and still sliding in: scrolling it into view would move the page.
      this.focusAfterRender(() => this.drawer()?.nativeElement.querySelector('a'), true);
    }
  }

  protected onEscape(): void {
    if (!this.drawerOpen()) return;
    this.menuOpen.set(false);
    this.menuToggle()?.nativeElement.focus();
  }

  /**
   * A click outside the drawer and its button (backdrop, notifications) closes it. After the
   * backdrop, which takes no focus, the focus goes back to the button.
   */
  protected onDocumentClick(event: Event): void {
    if (!this.drawerOpen()) return;
    const target = event.target as Node;
    const inside = [this.drawer(), this.menuToggle()].some((ref) =>
      ref?.nativeElement.contains(target),
    );
    if (inside) return;
    this.menuOpen.set(false);
    if ((target as Element).closest?.('.drawer-backdrop')) {
      this.menuToggle()?.nativeElement.focus();
    }
  }

  protected rememberZone(event: Event): void {
    this.focusZone = this.zoneOf(event.target as Element);
  }

  /**
   * With `<base href="/">`, following "#contenu" would load "/#contenu" and leave the current page
   * (troubleshooting 028): the focus is moved by hand instead.
   */
  protected skipToContent(event: Event): void {
    event.preventDefault();
    this.content().nativeElement.focus();
  }

  protected logout(): void {
    void this.auth.logout();
  }

  private zoneOf(target: Element): FocusZone {
    if (target.closest?.('app-notification-bell, [data-notification-panel]')) return 'bell';
    if (this.drawer()?.nativeElement.contains(target)) return 'drawer';
    return this.menuToggle()?.nativeElement.contains(target) ? 'toggle' : null;
  }

  /**
   * Crossing the width hides the menu button or the drawer, and rebuilds the bell elsewhere: if
   * that dropped the focus, it goes to the matching control of the new layout.
   */
  private keepFocus(desktop: boolean): void {
    const zone = this.focusZone;
    if (!zone) return;
    afterNextRender(
      () => {
        const active = document.activeElement;
        const toggle = this.menuToggle()?.nativeElement;
        const drawer = this.drawer()?.nativeElement;
        const hidden = desktop ? active === toggle : !!drawer?.contains(active);
        if (active && active !== document.body && !hidden) return;
        const bell =
          zone === 'bell'
            ? this.host.nativeElement.querySelector<HTMLElement>('app-notification-bell button')
            : null;
        const fallback = desktop
          ? drawer?.querySelector<HTMLElement>('a[aria-current="page"], a')
          : toggle;
        (bell ?? fallback)?.focus();
      },
      { injector: this.injector },
    );
  }

  /** The target only becomes focusable once the view has followed the drawer state. */
  private focusAfterRender(
    target: () => HTMLElement | null | undefined,
    preventScroll = false,
  ): void {
    afterNextRender(() => target()?.focus({ preventScroll }), { injector: this.injector });
  }
}
