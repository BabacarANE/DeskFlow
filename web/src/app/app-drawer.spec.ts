import { readFileSync } from 'node:fs';
import { BreakpointObserver } from '@angular/cdk/layout';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BehaviorSubject, map } from 'rxjs';
import { App } from './app';
import { Me } from './core/api/models';
import { AuthService } from './core/auth/auth.service';
import { HUB_FACTORY } from './core/realtime/hub';

@Component({ template: '' })
class Blank {}

const ME: Me = {
  id: 'u1',
  email: 'agent@acme.test',
  displayName: 'Adam Agent',
  role: 'Agent',
  isDemo: false,
  tenant: { id: 't1', name: 'Acme', slug: 'acme', theme: null as never },
};

describe('App, mobile drawer', () => {
  const user = signal<Me | null>(ME);
  const logout = vi.fn();
  let desktop: BehaviorSubject<boolean>;
  let fixture: ComponentFixture<App>;

  const el = () => fixture.nativeElement as HTMLElement;
  const toggle = () => el().querySelector('.menu-toggle') as HTMLButtonElement;
  const drawer = () => el().querySelector('#navigation-drawer') as HTMLElement;
  const content = () => el().querySelector('.shell-content') as HTMLElement;
  const main = () => el().querySelector('main') as HTMLElement;
  const skipLink = () => el().querySelector('a[href="#contenu"]') as HTMLAnchorElement;
  const navLink = (text: string) =>
    Array.from(drawer().querySelectorAll('a')).find((a) => a.textContent?.includes(text))!;

  async function settle() {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  }

  async function open() {
    toggle().click();
    await settle();
  }

  function expectClosed() {
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(drawer().classList).not.toContain('is-open');
    expect(content().hasAttribute('inert')).toBe(false);
    expect(skipLink().hasAttribute('inert')).toBe(false);
  }

  const escape = () =>
    (document.activeElement ?? document.body).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );

  beforeEach(async () => {
    user.set(ME);
    desktop = new BehaviorSubject(false);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'tickets', component: Blank },
          { path: 'kb', component: Blank },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: BreakpointObserver,
          useValue: {
            observe: () => desktop.pipe(map((matches) => ({ matches, breakpoints: {} }))),
            isMatched: () => desktop.value,
          },
        },
        {
          provide: HUB_FACTORY,
          useValue: () => ({
            start: () => new Promise<void>(() => undefined),
            stop: () => Promise.resolve(),
            on: () => undefined,
            onclose: () => undefined,
          }),
        },
        {
          provide: AuthService,
          useValue: { user, role: () => user()?.role ?? null, isDemo: () => false, logout },
        },
      ],
    });
    fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/tickets');
    await settle();
  });

  afterEach(() => fixture.destroy());

  it('is closed at first, behind a named button that points to it', () => {
    expect(toggle().textContent?.trim()).toBe('Menu');
    expect(toggle().getAttribute('aria-controls')).toBe(drawer().id);
    expectClosed();
  });

  it('opens, moves focus to the first destination and sets the page aside', async () => {
    await open();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(drawer().classList).toContain('is-open');
    expect(document.activeElement).toBe(navLink('Tickets'));
    expect(content().hasAttribute('inert')).toBe(true);
    expect(skipLink().hasAttribute('inert')).toBe(true);
  });

  it('closes with the same button', async () => {
    await open();
    toggle().click();
    await settle();
    expectClosed();
  });

  it('closes on Escape and gives the focus back to the button', async () => {
    await open();
    escape();
    await settle();
    expectClosed();
    expect(document.activeElement).toBe(toggle());
  });

  it('closes on navigation and moves focus to the content', async () => {
    await open();
    navLink('Base de connaissances').click();
    await settle();
    expect(TestBed.inject(Router).url).toBe('/kb');
    expectClosed();
    expect(document.activeElement).toBe(main());
  });

  it('closes when the current page is chosen again', async () => {
    await open();
    navLink('Tickets').click();
    await settle();
    expectClosed();
    expect(document.activeElement).toBe(main());
  });

  it('stays open on a click inside and closes on a click outside', async () => {
    await open();
    drawer().querySelector<HTMLElement>('.account p')!.click();
    await settle();
    expect(drawer().classList).toContain('is-open');
    el().querySelector<HTMLElement>('.drawer-backdrop')!.click();
    await settle();
    expectClosed();
  });

  it('closes when the window widens, and does not come back open', async () => {
    await open();
    desktop.next(true);
    await settle();
    expectClosed();
    desktop.next(false);
    await settle();
    expectClosed();
  });

  it('renders each control once at both widths, the bell moving to the side rail', async () => {
    for (const wide of [false, true]) {
      desktop.next(wide);
      await settle();
      expect(el().querySelectorAll('nav'), String(wide)).toHaveLength(1);
      expect(el().querySelectorAll('app-notification-bell'), String(wide)).toHaveLength(1);
      const logouts = Array.from(el().querySelectorAll('button')).filter(
        (b) => b.textContent?.trim() === 'Se déconnecter',
      );
      expect(logouts, String(wide)).toHaveLength(1);
      expect(drawer().querySelector('app-notification-bell') !== null).toBe(wide);
    }
  });

  it('shows no navigation, and nothing inert, without a session', async () => {
    await open();
    user.set(null);
    await settle();
    expect(el().querySelector('header')).toBeNull();
    expect(content().hasAttribute('inert')).toBe(false);
  });

  // jsdom does not run transitions: the style sheet is checked instead.
  it('removes transitions under reduced motion, so the opened drawer can take the focus', () => {
    const css = readFileSync('src/styles.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));

    expect(reduced).toContain('transition: none !important');
    expect(reduced).not.toContain('transition-duration');
  });

  it('moves focus to the content with the skip link, without following its address', () => {
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    skipLink().dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(main());
  });
});
