import { expect, test } from '@playwright/test';

test.describe('GymTrack PWA End-to-End', () => {
  test('renders neutral empty-start home screen without console errors and with zero horizontal overflow', async ({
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
    await expect(page.getByRole('heading', { name: 'Программа ещё не задана' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Свободная тренировка' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Создать программу' })).toBeVisible();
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

  test('creates custom templates, runs workout flow, persists across reload, and advances cycle', async ({
    page
  }) => {
    await page.goto('/program');

    // Create Day 1 with Bench/Smith Press
    await page.getByRole('button', { name: 'Новый день' }).first().click();
    await page.getByPlaceholder('Напр. День 1').fill('День 1 — Верх');
    await page.getByPlaceholder('Напр. Грудь, спина, плечи').fill('Базовые жимы');
    await page.getByRole('button', { name: 'Создать', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Редактор: День 1 — Верх' })).toBeVisible();
    await page.getByRole('button', { name: 'Добавить' }).click();
    await page.getByPlaceholder('Поиск...').fill('Наклонный жим в Смите');
    await page.getByRole('button', { name: /^Наклонный жим в Смите, 30°/ }).click();
    await page.getByRole('button', { name: 'Сохранить' }).click();

    // Create Day 2 with Leg Press
    await page.getByRole('button', { name: 'Новый день' }).first().click();
    await page.getByPlaceholder('Напр. День 1').fill('День 2 — Низ');
    await page.getByPlaceholder('Напр. Грудь, спина, плечи').fill('Ноги');
    await page.getByRole('button', { name: 'Создать', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Редактор: День 2 — Низ' })).toBeVisible();
    await page.getByRole('button', { name: 'Добавить' }).click();
    await page.getByPlaceholder('Поиск...').fill('Жим ногами');
    await page.getByRole('button', { name: /^Жим ногами\s+Жим ногами$/ }).click();
    await page.getByRole('button', { name: 'Сохранить' }).click();

    // Start Day 1 from Home
    await page.getByRole('link', { name: 'Главная' }).click();
    await expect(page.getByRole('heading', { name: 'День 1 — Верх' })).toBeVisible();
    await page.getByRole('button', { name: 'Начать тренировку' }).click();

    await expect(page).toHaveURL(/\/workout$/);
    await expect(page.getByRole('heading', { name: 'День 1 — Верх' })).toBeVisible();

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
    await expect(page.getByRole('heading', { name: 'День 1 — Верх' })).toBeVisible();

    // Home should now advance to Day 2 and show 1 / 3
    await page.getByRole('link', { name: 'Главная' }).click();
    await expect(page.getByRole('heading', { name: 'День 2 — Низ' })).toBeVisible();
    await expect(page.getByText('1 / 3')).toBeVisible();
  });

  test('supports free ad-hoc workout without preset templates', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Свободная тренировка' }).click();
    await expect(page).toHaveURL(/\/workout$/);
    await expect(page.getByRole('heading', { name: 'Свободная тренировка' })).toBeVisible();

    await page.getByRole('button', { name: 'Добавить упражнение' }).click();
    await expect(page.getByRole('heading', { name: 'Добавить упражнение' })).toBeVisible();
    await page.getByPlaceholder('Поиск упражнения...').fill('Жим ногами');
    await page.getByRole('button', { name: /^Жим ногами\s+Жим ногами$/ }).click();

    const legPressWeightInput = page.getByRole('textbox', {
      name: 'Вес (кг), подход 1, Жим ногами'
    });
    await legPressWeightInput.fill('120');
    await legPressWeightInput.blur();

    const legPressRepsInput = page.getByRole('textbox', {
      name: 'Повторения, подход 1, Жим ногами'
    });
    await legPressRepsInput.fill('10');
    await legPressRepsInput.blur();

    await page
      .getByRole('button', { name: 'Отметить выполненным подход 1, Жим ногами' })
      .click();

    await page.getByRole('button', { name: 'Завершить' }).first().click();
    await expect(page.getByRole('heading', { name: 'Итоги тренировки' })).toBeVisible();
    await page.getByRole('button', { name: 'Сохранить выполненные подходы' }).click();

    await expect(page).toHaveURL(/\/history$/);
    await expect(page.getByRole('heading', { name: 'Свободная тренировка' })).toBeVisible();
  });

  test('supports interactive muscle map, theme switching, and JSON backup export', async ({
    page
  }) => {
    await page.goto('/progress');
    await page.getByRole('button', { name: 'Мышцы' }).click();
    await expect(
      page.getByText(
        'Выберите мышечную группу на схеме или в таблице ниже, чтобы увидеть подробную разбивку.'
      )
    ).toBeVisible();
    await page.getByRole('button', { name: /Квадрицепс/i }).first().click();
    await expect(page.getByRole('heading', { name: 'Квадрицепс' })).toBeVisible();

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

  test('allows configuring leg press platform weight and baseline in settings without faking history', async ({
    page
  }) => {
    await page.goto('/settings');

    const platformInput = page.getByLabel('Вес пустой платформы жима ногами по умолч. (кг)');
    await platformInput.fill('40');
    await page.getByRole('button', { name: 'Обновить' }).click();

    await page.getByRole('button', { name: 'Ориентир жима ногами' }).click();
    await expect(page.getByRole('heading', { name: 'Ориентир жима ногами' })).toBeVisible();

    await page.getByPlaceholder('Напр. 120').fill('100');
    await page.getByRole('button', { name: 'Сохранить ориентир' }).click();
    await expect(page.getByText('Сначала уточните способ учёта веса на платформе.')).toBeVisible();

    await page.getByText('Только вес блинов').click();
    await expect(page.getByText('140 кг')).toBeVisible();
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
    await expect(page.getByRole('heading', { name: 'Программа ещё не задана' })).toBeVisible();
    await context.setOffline(false);
  });

  test('filters expanded exercise library by muscle and equipment cleanly', async ({ page }) => {
    await page.goto('/program');
    await page.getByRole('button', { name: 'Упражнения (110)' }).click();
    await expect(page.getByText('Найдено: 110')).toBeVisible();

    await page.getByLabel('Фильтр по мышечной группе').selectOption('back');
    await page.getByLabel('Фильтр по оборудованию').selectOption('machine');
    await page.getByPlaceholder('Поиск упражнения или тренажёра...').fill('Тяга Т-грифа');
    await expect(page.getByRole('heading', { name: 'Тяга Т-грифа с упором в грудь' })).toBeVisible();
    await page.getByText('Техника, ошибки и альтернативы').click();
    await expect(page.getByText(/Снимает осевую нагрузку с поясницы/i)).toBeVisible();
  });

  test('scrolls tall modal dialog smoothly without chaining scroll to background page', async ({
    page
  }) => {
    await page.goto('/program');

    await page.getByRole('button', { name: 'Новый день' }).first().click();
    await page.getByPlaceholder('Напр. День 1').fill('Длинный день');
    await page.getByRole('button', { name: 'Создать', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Редактор: Длинный день' })).toBeVisible();

    const exercisesToAdd = [
      'Наклонный жим в Смите',
      'Жим ногами',
      'Горизонтальная тяга',
      'Сгибание ноги в нижнем блоке',
      'Отведения рук в стороны',
      'Разгибание рук на блоке, V-рукоятка'
    ];
    for (const name of exercisesToAdd) {
      await page.getByRole('button', { name: 'Добавить' }).click();
      await page.getByPlaceholder('Поиск...').fill(name);
      await page.getByRole('button', { name: new RegExp(`^${name}`) }).first().click();
    }

    const dialogMetrics = await page.evaluate(() => {
      const d = document.querySelector('dialog[open]') as HTMLDialogElement | null;
      if (!d) return null;
      const cs = window.getComputedStyle(d);
      return {
        scrollHeight: d.scrollHeight,
        clientHeight: d.clientHeight,
        overflowY: cs.overflowY,
        overscrollBehavior: cs.overscrollBehavior,
        bgScrollYBefore: window.scrollY
      };
    });

    expect(dialogMetrics).not.toBeNull();
    expect(dialogMetrics!.scrollHeight).toBeGreaterThan(dialogMetrics!.clientHeight);
    expect(dialogMetrics!.overflowY).toBe('auto');
    expect(dialogMetrics!.overscrollBehavior).toBe('contain');

    // Scroll down inside the open modal dialog
    const saveBtn = page.getByRole('button', { name: 'Сохранить' });
    await saveBtn.scrollIntoViewIfNeeded();
    await expect(saveBtn).toBeVisible();

    const afterScroll = await page.evaluate(() => {
      const d = document.querySelector('dialog[open]') as HTMLDialogElement | null;
      return {
        dialogScrollTop: d?.scrollTop ?? 0,
        bgScrollYAfter: window.scrollY
      };
    });

    expect(afterScroll.dialogScrollTop).toBeGreaterThan(50);
    expect(afterScroll.bgScrollYAfter).toBe(dialogMetrics!.bgScrollYBefore);

    await saveBtn.click();
    await expect(page.getByRole('heading', { name: 'Длинный день', exact: true })).toBeVisible();
  });

  test('allows selecting Full Body A/B/C and other program presets in one tap', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Выбрать пресет' }).click();
    await expect(page.getByRole('heading', { name: 'Готовые программы (пресеты)' })).toBeVisible();

    const fullBodyCard = page.getByRole('region', { name: 'Full Body A / B / C' });
    await expect(fullBodyCard).toBeVisible();
    await fullBodyCard.getByRole('button', { name: 'Выбрать программу' }).click();

    await expect(page.getByRole('heading', { name: 'Тренировка A' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Начать тренировку' })).toBeVisible();

    await page.getByRole('link', { name: 'Программа' }).click();
    await expect(page.getByRole('heading', { name: 'Тренировка A' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Тренировка B' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Тренировка C' })).toBeVisible();
  });
});
