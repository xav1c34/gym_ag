import { expect, test } from '@playwright/test';

test.describe('GymTrack PWA End-to-End', () => {
  test('renders initial A/B/C program without console errors and with zero horizontal overflow', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'GymTrack' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Тренировка A' })).toBeVisible();
    await expect(page.getByText('0 / 3')).toBeVisible();

    const routes = ['/', '/program', '/progress', '/history', '/settings'];
    for (const r of routes) {
      await page.goto(r);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `Horizontal overflow detected on route ${r}`).toBe(false);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('runs full workout flow, persists across reload, calculates leg press platform, and advances A->B cycle', async ({
    page
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Начать тренировку' }).click();

    await expect(page).toHaveURL(/\/workout$/);
    await expect(page.getByRole('heading', { name: 'Тренировка A' })).toBeVisible();

    // Check Leg Press 46 kg platform calculation live
    const legPressWeightInput = page.getByRole('textbox', {
      name: 'Вес (кг), подход 1, Жим ногами'
    });
    await legPressWeightInput.fill('270');
    await legPressWeightInput.blur();
    await expect(page.getByText('316 кг').first()).toBeVisible();

    // Log first set of Incline Smith Press and mark completed
    const firstWeightInput = page.getByRole('textbox', {
      name: 'Вес (кг), подход 1, Наклонный жим в Смите, 30°'
    });
    await firstWeightInput.fill('62,5');
    await firstWeightInput.blur();

    const firstRepsInput = page.getByRole('textbox', {
      name: 'Повторения, подход 1, Наклонный жим в Смите, 30°'
    });
    await firstRepsInput.fill('10');
    await firstRepsInput.blur();

    await page
      .getByRole('combobox', { name: 'RIR, подход 1, Наклонный жим в Смите, 30°' })
      .selectOption('2');
    await page
      .getByRole('button', {
        name: 'Отметить выполненным подход 1, Наклонный жим в Смите, 30°'
      })
      .click();

    // Rest timer bar should start automatically
    await expect(page.getByRole('region', { name: 'Таймер отдыха' })).toBeVisible();
    await page.getByRole('button', { name: 'Добавить 15 секунд' }).click();

    // Navigate away and verify floating active workout return bar
    await page.getByRole('link', { name: 'Программа' }).click();
    await expect(page.getByRole('complementary', { name: 'Текущая тренировка' })).toBeVisible();

    // Reload page and verify active workout + saved set survive
    await page.reload();
    await page.getByRole('button', { name: 'Вернуться' }).click();
    await expect(
      page.getByRole('textbox', {
        name: 'Вес (кг), подход 1, Наклонный жим в Смите, 30°'
      })
    ).toHaveValue('62.5');
    await expect(
      page.getByRole('button', {
        name: 'Отметить выполненным подход 1, Наклонный жим в Смите, 30°'
      })
    ).toHaveAttribute('aria-pressed', 'true');

    // Check zero overflow on active workout screen too
    const workoutOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(workoutOverflow).toBe(false);

    // Finish workout (keep only completed sets)
    await page.getByRole('button', { name: 'Завершить' }).first().click();
    await expect(page.getByRole('heading', { name: 'Итоги тренировки' })).toBeVisible();
    await page.getByRole('button', { name: 'Сохранить выполненные подходы' }).click();

    await expect(page).toHaveURL(/\/history$/);
    await expect(page.getByRole('heading', { name: 'Тренировка A' })).toBeVisible();

    // Home should now advance to Workout B and show 1 / 3
    await page.getByRole('link', { name: 'Главная' }).click();
    await expect(page.getByRole('heading', { name: 'Тренировка B' })).toBeVisible();
    await expect(page.getByText('1 / 3')).toBeVisible();
  });

  test('supports interactive muscle map, theme switching, and JSON backup export', async ({
    page
  }) => {
    await page.goto('/progress');
    await page.getByRole('button', { name: 'Мышцы' }).click();
    await page.getByRole('button', { name: /Квадрицепс/i }).first().click();
    await expect(page.getByText('Жим ногами').first()).toBeVisible();

    await page.goto('/settings');
    await page.getByLabel('Тема оформления').selectOption('light');
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
      .toBe('light');

    await page.getByLabel('Тема оформления').selectOption('dark');
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.theme))
      .toBe('dark');

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Экспорт JSON' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/^gymtrack-backup-\d{4}-\d{2}-\d{2}\.json$/);
  });

  test('serves PWA manifest and service worker assets cleanly', async ({ request }) => {
    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifest = await manifestRes.json();
    expect(manifest.name).toBe('GymTrack');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBe('#09090B');

    const swRes = await request.get('/sw.js');
    expect(swRes.status()).toBe(200);
  });

  test('allows registering leg press baseline only after clarifying weight mode without faking history', async ({
    page
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Калибровать жим ногами' }).click();
    await expect(page.getByRole('heading', { name: 'Ориентир жима ногами' })).toBeVisible();

    await page.getByPlaceholder('Напр. 270').fill('270');
    await page.getByRole('button', { name: 'Сохранить ориентир' }).click();
    await expect(page.getByText('Сначала уточните способ учёта веса на платформе.')).toBeVisible();

    await page.getByText('Только вес блинов').click();
    await expect(page.getByText('316 кг')).toBeVisible();
    await page.getByRole('button', { name: 'Сохранить ориентир' }).click();

    await page.getByRole('link', { name: 'История' }).click();
    await expect(
      page.getByText('Завершённых тренировок по выбранному фильтру пока нет.')
    ).toBeVisible();
  });

  test('works offline after initial Service Worker precache', async ({ page, context }) => {
    await page.goto('/');
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'GymTrack' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Тренировка A' })).toBeVisible();
    await context.setOffline(false);
  });

  test('filters expanded exercise library by muscle and equipment cleanly', async ({ page }) => {
    await page.goto('/program');
    await page.getByRole('button', { name: 'Упражнения (70)' }).click();
    await expect(page.getByText('Найдено: 70')).toBeVisible();

    await page.getByLabel('Фильтр по мышечной группе').selectOption('back');
    await page.getByLabel('Фильтр по оборудованию').selectOption('machine');
    await page.getByPlaceholder('Поиск упражнения или тренажёра...').fill('Тяга Т-грифа');
    await expect(page.getByRole('heading', { name: 'Тяга Т-грифа с упором в грудь' })).toBeVisible();
    await page.getByText('Техника, ошибки и альтернативы').click();
    await expect(page.getByText(/Снимает осевую нагрузку с поясницы/i)).toBeVisible();
  });
});
