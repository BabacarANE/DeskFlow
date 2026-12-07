import { Locator, Page, expect, test } from '@playwright/test';
import { demoLogin } from './helpers';

/*
 * Below 1024 px the top bar is sticky. Two things must hold at once (troubleshooting 031 and its
 * known side effect): a focused element is never hidden under the bar, and moving the focus into
 * the bar never makes an already scrolled page jump.
 */
const BAR_HEIGHT = 56; // 3.5rem at the default font size

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/**
 * A real pointer click. Locator.click() first scrolls the target into view, which moves a
 * scrolled page by itself (the bar is sticky), and would hide what is being measured.
 */
async function tap(page: Page, target: Locator): Promise<void> {
  const box = await target.boundingBox();
  expect(box, 'the target is on screen').not.toBeNull();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
}

/** Scrolls far enough down that a jump to the top would be obvious. */
async function scrollDown(page: Page, y = 900): Promise<void> {
  await page.evaluate((to) => window.scrollTo(0, to), y);
  await expect.poll(() => scrollY(page)).toBe(y);
}

async function openTickets(page: Page, viewport: { width: number; height: number }) {
  // The sign-out button is inside the drawer, hidden on a phone: sign in wide, then narrow.
  await demoLogin(page, 'agent');
  await page.setViewportSize(viewport);
  await page.goto('/tickets');
  await expect(page.getByRole('heading', { name: 'Tickets', level: 1 })).toBeVisible();
  // The measurements only mean something on a page that is long enough to be scrolled.
  await expect(page.locator('main table tbody tr').first()).toBeVisible();
  const room = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight,
  );
  expect(room, 'the list must be tall enough to scroll to 900 px').toBeGreaterThan(900);
}

/** Top and bottom of the focused element, and where the sticky bar ends. */
const focusedBox = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const r = el.getBoundingClientRect();
    const bar = document.querySelector('.shell-header')?.getBoundingClientRect();
    return {
      label: el.tagName + ' ' + (el.getAttribute('aria-label') ?? el.textContent ?? '').trim(),
      inBar: !!el.closest('.shell-header'),
      top: r.top,
      bottom: r.bottom,
      barBottom: bar?.bottom ?? 0,
      innerHeight: window.innerHeight,
    };
  });

test.describe('sticky top bar (375 x 600)', () => {
  test.beforeEach(async ({ page }) => {
    await openTickets(page, { width: 375, height: 600 });
  });

  test('opening and closing the menu does not move the scrolled page', async ({ page }) => {
    await scrollDown(page);
    const toggle = page.getByRole('button', { name: 'Menu' });

    await tap(page, toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(await scrollY(page), 'menu opened').toBe(900);

    // The scrim: a click outside the drawer closes it and gives the focus back to the button.
    await page.mouse.click(30, 300);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    expect(await scrollY(page), 'scrim').toBe(900);

    await tap(page, toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    expect(await scrollY(page), 'Escape').toBe(900);
  });

  test('Tab into the bar and out of the notifications does not move the page', async ({ page }) => {
    await scrollDown(page);
    // Focus the page content, then walk backwards into the bar.
    await page.evaluate(() => document.getElementById('contenu')?.focus({ preventScroll: true }));
    await expect.poll(() => scrollY(page)).toBe(900);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Shift+Tab');
      if ((await focusedBox(page)).inBar) break;
    }
    expect((await focusedBox(page)).inBar, 'the focus reached the bar').toBe(true);
    expect(await scrollY(page), 'Shift+Tab into the bar').toBe(900);

    const bell = page.getByRole('button', { name: /notification/i });
    if (await bell.count()) {
      await bell.first().focus();
      await tap(page, bell.first());
      await page.keyboard.press('Escape');
      expect(await scrollY(page), 'notifications closed').toBe(900);
    }

    // Tab forward while the focus stays in the bar: the page must not move. (Leaving the bar for
    // the content legitimately scrolls to the next control.)
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      if (!(await focusedBox(page)).inBar) break;
      expect(await scrollY(page), `Tab ${i} inside the bar`).toBe(900);
    }
  });

  test('crossing the 1024 px breakpoint does not move the scrolled page', async ({ page }) => {
    // 300 px: reachable at both widths, so a change can only come from the focus.
    await scrollDown(page, 300);
    await page.getByRole('button', { name: 'Menu' }).focus();
    await page.setViewportSize({ width: 1100, height: 600 });
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    expect(await scrollY(page), 'wide').toBe(300);
    await page.setViewportSize({ width: 375, height: 600 });
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
    expect(await scrollY(page), 'narrow again').toBe(300);
  });

  test('a focused element is never hidden under the bar, going down or up', async ({ page }) => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => document.getElementById('contenu')?.focus({ preventScroll: true }));
    const seen: string[] = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const box = await focusedBox(page);
      if (box.label.startsWith('BODY')) break; // the tab cycle is complete
      if (box.inBar) continue;
      seen.push(box.label);
      expect(box.top, `${box.label} (Tab ${i})`).toBeGreaterThanOrEqual(BAR_HEIGHT - 0.5);
      expect(box.top, `${box.label} is on screen`).toBeLessThan(box.innerHeight);
    }
    expect(new Set(seen).size, 'tabbed through many different controls').toBeGreaterThan(10);

    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Shift+Tab');
      const box = await focusedBox(page);
      if (box.inBar) break;
      expect(box.top, `${box.label} (Shift+Tab ${i})`).toBeGreaterThanOrEqual(BAR_HEIGHT - 0.5);
      expect(box.top, `${box.label} is on screen`).toBeLessThan(box.innerHeight);
    }
  });
});

test('with a 32 px default font a focused control is not under the bar (640 x 800)', async ({
  page,
}) => {
  await openTickets(page, { width: 640, height: 800 });
  // A style tag survives client-side navigation, a reload would drop it.
  await page.addStyleTag({ content: 'html { font-size: 32px; }' });
  await page.locator('main table tbody a').first().click();
  const note = page.getByRole('checkbox', { name: /Note interne/ });
  await expect(note).toBeVisible();
  // Like a keyboard user: from the top of the page, Tab until the checkbox is reached.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.evaluate(() => document.getElementById('contenu')?.focus({ preventScroll: true }));
  for (let i = 0; i < 80 && !(await note.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(note).toBeFocused();
  const box = await focusedBox(page);
  expect(box.top, 'below the bar').toBeGreaterThanOrEqual(box.barBottom - 0.5);
  // Not asserted: that it is inside the viewport. Leaving the empty reply field makes its
  // "Ce champ est obligatoire." message appear after the browser scrolled, which pushes the
  // checkbox down by the height of that message (known, unrelated to the bar).
});
