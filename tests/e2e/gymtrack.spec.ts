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
    await page
      .getByRole('searchbox', { name: 'Поиск упражнения по названию, синониму или мышце' })
      .fill('Наклонный жим в Смите');
    await page.getByRole('button', { name: /^Наклонный жим в Смите, 30°/ }).click();
    await page.getByRole('button', { name: 'Сохранить' }).click();

    // Create Day 2 with Leg Press
    await page.getByRole('button', { name: 'Новый день' }).first().click();
    await page.getByPlaceholder('Напр. День 1').fill('День 2 — Низ');
    await page.getByPlaceholder('Напр. Грудь, спина, плечи').fill('Ноги');
    await page.getByRole('button', { name: 'Создать', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Редактор: День 2 — Низ' })).toBeVisible();
    await page.getByRole('button', { name: 'Добавить' }).click();
    await page
      .getByRole('searchbox', { name: 'Поиск упражнения по названию, синониму или мышце' })
      .fill('Жим ногами');
    await page.getByRole('button', { name: /^Жим ногами\s+Квадрицепс/ }).first().click();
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
    await page
      .getByRole('searchbox', { name: 'Поиск упражнения по названию, синониму или мышце' })
      .fill('Жим ногами');
    await page.getByRole('button', { name: /^Жим ногами\s+Квадрицепс/ }).first().click();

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
    await page.getByRole('button', { name: 'Упражнения (157)' }).click();
    await expect(page.getByText('Найдено: 157')).toBeVisible();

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
      await page
        .getByRole('searchbox', { name: 'Поиск упражнения по названию, синониму или мышце' })
        .fill(name);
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

  test('gates AI features 2, 3, and 4 behind user BYOK API settings (Polza/OpenAI) cleanly', async ({
    page
  }) => {
    // Intercept Polza.ai OpenAI-compatible completions endpoint with deterministic structured JSON mocks
    await page.route('https://api.polza.ai/api/v1/chat/completions', async (route) => {
      const req = route.request();
      const auth = req.headers()['authorization'];
      expect(auth).toBe('Bearer pza_e2e_mock_key');
      const body = JSON.parse(req.postData() ?? '{}');
      const sysText = String(body.messages?.[0]?.content ?? '');
      const userText = String(body.messages?.[1]?.content ?? '');

      let jsonPayload: unknown = { ok: true };
      if (userText === 'ping') {
        jsonPayload = { ok: true };
      } else if (sysText.includes('методист силового тренинга')) {
        jsonPayload = {
          title: 'ИИ Верх/Низ',
          summary: 'Собранная программа под гантели и блоки',
          daysPerWeek: 2,
          schedule: [1, 4],
          days: [
            {
              name: 'ИИ День 1',
              description: 'Грудь и спина',
              scheduledDays: [1],
              exercises: [
                {
                  exerciseKey: 'incline-smith-press-30',
                  targetSets: 2,
                  minReps: 8,
                  maxReps: 12,
                  restSeconds: 120,
                  targetRir: 2
                }
              ]
            }
          ]
        };
      } else if (sysText.includes('заменить упражнение')) {
        jsonPayload = {
          suggestions: [
            {
              exerciseKey: 'incline-dumbbell-press-30',
              reason: 'Близкий угол наклона на верх груди без Смита',
              suggestedWeightKg: 24
            }
          ]
        };
      } else if (sysText.includes('аналитик силовых тренировок')) {
        jsonPayload = {
          summary: 'Стабильный старт цикла, рабочий объём распределён ровно.',
          overloadRisks: ['Следите за усталостью плечевых суставов на жимах'],
          underloadedAreas: ['Стоит добавить 2 подхода на заднюю дельту'],
          recommendations: [
            {
              title: 'Плавная прогрессия',
              action: 'Сохраните шаг +2 кг после 2 недель стабильной техники с RIR 2.',
              priority: 'medium'
            }
          ]
        };
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          choices: [{ message: { content: JSON.stringify(jsonPayload) } }]
        })
      });
    });

    // 1. Without an API key, AI features stay hidden
    await page.goto('/program');
    await expect(page.getByRole('button', { name: 'ИИ-подбор' })).toHaveCount(0);
    await page.goto('/progress');
    await expect(page.getByRole('heading', { name: 'ИИ-разбор объёма и плато' })).toHaveCount(0);

    // 2. Configure Polza.ai key in Settings
    await page.goto('/settings');
    await expect(page.getByLabel('Base URL')).toHaveValue('https://api.polza.ai/api/v1');

    // Validation fires only on submit/blur
    await page.getByRole('button', { name: 'Сохранить ключ' }).click();
    await expect(page.getByText('Введите API-ключ провайдера.')).toBeVisible();

    await page.getByRole('textbox', { name: 'API-ключ' }).fill('pza_e2e_mock_key');
    await page.getByRole('button', { name: 'Проверить связь' }).click();
    await expect(page.getByText(/Соединение успешно/)).toBeVisible();

    await page.getByRole('button', { name: 'Сохранить ключ' }).click();
    await expect(page.getByText('Включён', { exact: true })).toBeVisible();

    // 3. Feature #2: AI Program Generator in /program
    await page.getByRole('link', { name: 'Программа' }).click();
    await page.getByRole('button', { name: 'ИИ-подбор' }).first().click();
    await page.getByRole('textbox', { name: 'Запрос' }).fill('Хочу 2 дня на верх с упором на грудь');
    await page.getByRole('button', { name: 'Собрать программу' }).click();
    await expect(page.getByRole('heading', { name: 'ИИ Верх/Низ' })).toBeVisible();
    await page.getByRole('button', { name: 'Сохранить программу' }).click();
    await expect(page.getByRole('heading', { name: 'ИИ День 1' })).toBeVisible();

    // 4. Feature #3: AI Smart Exercise Swap during active workout + weight prefill
    await page.getByRole('link', { name: 'Главная' }).click();
    await page.getByRole('button', { name: 'Начать тренировку' }).click();
    await expect(page).toHaveURL(/\/workout$/);

    await page.getByRole('button', { name: 'Заменить' }).click();
    await page.getByPlaceholder('Напр. занято / тянет плечо').fill('Смит занят');
    await page.getByRole('button', { name: 'Подобрать' }).click();
    await expect(page.getByText('~24 кг')).toBeVisible();
    await page
      .getByRole('button', { name: /Жим гантелей на наклонной скамье, 30°/ })
      .first()
      .click();

    const swappedWeight = page.getByRole('textbox', {
      name: 'Вес (кг), подход 1, Жим гантелей на наклонной скамье, 30°'
    });
    await expect(swappedWeight).toHaveValue('24');

    await page
      .getByRole('button', {
        name: 'Отметить выполненным подход 1, Жим гантелей на наклонной скамье, 30°'
      })
      .click();
    await page.getByRole('button', { name: 'Завершить' }).first().click();
    await page.getByRole('button', { name: 'Сохранить выполненные подходы' }).click();
    await expect(page).toHaveURL(/\/history$/);

    // 5. Feature #4: AI Progress Review on /progress
    await page.getByRole('link', { name: 'Прогресс' }).click();
    await expect(page.getByRole('heading', { name: 'ИИ-разбор объёма и плато' })).toBeVisible();
    await page.getByRole('button', { name: 'Проанализировать логи' }).click();
    await expect(
      page.getByText('Стабильный старт цикла, рабочий объём распределён ровно.')
    ).toBeVisible();
    await expect(page.getByText('Плавная прогрессия')).toBeVisible();

    // 6. Remove key -> AI controls disappear everywhere
    await page.getByRole('link', { name: 'Настройки' }).click();
    await page.getByRole('button', { name: 'Удалить ключ' }).click();
    await expect(page.getByText('Не задан', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: 'Прогресс' }).click();
    await expect(page.getByRole('heading', { name: 'ИИ-разбор объёма и плато' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Программа' }).click();
    await expect(page.getByRole('button', { name: 'ИИ-подбор' })).toHaveCount(0);
  });

  test('supports synonym picker filters, editable template NumericInputs, and custom exercise creation with aliases', async ({
    page
  }) => {
    await page.goto('/program');

    await page.getByRole('button', { name: 'Новый день' }).first().click();
    await page.getByPlaceholder('Напр. День 1').fill('Тест редактора');
    await page.getByRole('button', { name: 'Создать', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Редактор: Тест редактора' })).toBeVisible();

    // 1. Picker muscle chip + synonym search ("пек дек")
    await page.getByRole('button', { name: 'Добавить' }).click();
    const pickerSearch = page.getByRole('searchbox', {
      name: 'Поиск упражнения по названию, синониму или мышце'
    });
    await page.getByRole('button', { name: 'Грудь', exact: true }).click();
    await pickerSearch.fill('пек дек');
    await expect(page.getByText('тег: «пек дек»')).toBeVisible();
    await page.getByRole('button', { name: /Сведение рук в тренажёре «Бабочка»/ }).click();

    // 2. NumericInput bug fix: user can clear fields completely and type new values cleanly
    const setsInput = page.getByRole('textbox', {
      name: 'Подходы, Сведение рук в тренажёре «Бабочка»'
    });
    await setsInput.fill('');
    await expect(setsInput).toHaveValue('');
    await setsInput.type('4');
    await setsInput.blur();
    await expect(setsInput).toHaveValue('4');

    const minInput = page.getByRole('textbox', {
      name: 'Минимум повторений, Сведение рук в тренажёре «Бабочка»'
    });
    await minInput.fill('');
    await expect(minInput).toHaveValue('');
    await minInput.type('10');
    await minInput.blur();

    const maxInput = page.getByRole('textbox', {
      name: 'Максимум повторений, Сведение рук в тренажёре «Бабочка»'
    });
    await maxInput.fill('');
    await expect(maxInput).toHaveValue('');
    await maxInput.type('15');
    await maxInput.blur();

    const restInput = page.getByRole('textbox', {
      name: 'Отдых в секундах, Сведение рук в тренажёре «Бабочка»'
    });
    await restInput.fill('');
    await expect(restInput).toHaveValue('');
    await restInput.type('75');
    await restInput.blur();

    // 3. Create custom exercise directly from picker with pre-filled search & aliases
    await page.getByRole('button', { name: 'Добавить' }).click();
    await pickerSearch.fill('Рычажный жим сидя свой');
    await page.getByRole('button', { name: 'Создать «Рычажный жим сидя свой»' }).click();
    await expect(page.getByRole('heading', { name: 'Новое упражнение' })).toBeVisible();
    await expect(page.getByLabel(/Название/)).toHaveValue('Рычажный жим сидя свой');

    await page.getByRole('button', { name: 'Трицепс', exact: true }).click();
    await page.getByText('Дополнительно: синонимы для поиска, техника и ошибки').click();
    await page
      .getByLabel('Альтернативные названия / теги (через запятую)')
      .fill('мой жим грудь, пантэра');
    await page.getByRole('button', { name: 'Создать упражнение' }).click();

    // Custom exercise auto-inserted into open template editor without wiping earlier unsaved NumericInput edits
    await expect(
      page.getByRole('dialog').getByText('2. Рычажный жим сидя свой')
    ).toBeVisible();
    await page.getByRole('button', { name: 'Сохранить' }).click();

    await expect(page.getByText('4×10–15 · 75с')).toBeVisible();

    // Re-open editor picker and verify custom filter ("Мои") + alias matching ("пантэра")
    await page.getByRole('button', { name: 'Редактировать Тест редактора' }).click();
    await page.getByRole('button', { name: 'Добавить' }).click();
    await page.getByRole('button', { name: 'Мои', exact: true }).click();
    await pickerSearch.fill('пантэра');
    await expect(page.getByText('тег: «пантэра»')).toBeVisible();
    await expect(page.getByRole('button', { name: /Рычажный жим сидя свой/ })).toBeVisible();
  });

  test('supports manual PWA update check in Settings for iPhone Home Screen installations cleanly', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/settings');
    await page.evaluate(async () => {
      if ('serviceWorker' in navigator) {
        await navigator.serviceWorker.ready;
      }
    });

    await expect(page.getByText('Приложение на iPhone и обновления')).toBeVisible();
    await expect(page.getByText(/Сборка:/)).toBeVisible();
    await page.getByRole('button', { name: 'Проверить обновления' }).click();
    await expect(page.getByText('У вас актуальная версия')).toBeVisible();
    await expect(page.getByText(/Последняя проверка:\s*\d{2}:\d{2}:\d{2}/)).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(overflow).toBe(false);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});

test('keeps the timer visible, clears a set in place and preserves reordered exercises', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Выбрать пресет' }).click();
  await page.getByRole('region', { name: 'Full Body A / B / C' })
    .getByRole('button', { name: 'Выбрать программу' }).click();
  await page.getByRole('button', { name: 'Начать тренировку' }).click();
  const menu = page.getByRole('button', { name: 'Порядок упражнений' });
  await expect(menu).toBeEnabled();
  await page.getByRole('button', { name: '02:00', exact: true }).first().click();
  const timer = page.getByRole('region', { name: 'Таймер отдыха' });
  await expect(timer).toBeVisible();
  const weights = page.getByRole('textbox', { name: /^Вес .кг., подход 1,/ });
  const firstLabel = await weights.first().getAttribute('aria-label');
  const secondLabel = await weights.nth(1).getAttribute('aria-label');
  const input = weights.nth(1);
  await input.evaluate(el => el.scrollIntoView({ block: 'center' }));
  expect(await input.evaluate(el => el.clientWidth)).toBeGreaterThanOrEqual(64);
  expect(await timer.evaluate(el => el.clientHeight)).toBeLessThan(80);
  await input.fill('65');
  await expect(page.getByRole('navigation')).toBeHidden();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);
  await input.selectText();
  await input.press('Backspace');
  await expect(input).toHaveValue('');
  await expect(input).toBeFocused();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(Math.abs(await page.evaluate(() => window.scrollY) - before)).toBeLessThan(3);
  await input.fill('72');
  await input.blur();
  await expect(page.getByRole('navigation')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(timer).toBeInViewport({ ratio: 1 });
  await menu.click();
  const dialog = page.getByRole('dialog', { name: 'Порядок упражнений' });
  const handles = dialog.getByRole('button', { name: /^Перетащить/ });
  await handles.first().dragTo(handles.nth(1));
  await dialog.getByRole('button', { name: 'Сохранить порядок' }).click();
  await expect(weights.first()).toHaveAttribute('aria-label', secondLabel!);
  await page.reload();
  await expect(weights.first()).toHaveAttribute('aria-label', secondLabel!);
  await expect(weights.first()).toHaveValue('72');
  await expect(weights.nth(1)).toHaveAttribute('aria-label', firstLabel!);
  await expect(timer).toBeVisible();
  await menu.click();
  await dialog.getByRole('button', { name: 'Переставить нажатием' }).click();
  const rows = dialog.getByRole('listitem');
  await rows.first().getByRole('button').first().click();
  await rows.nth(1).getByRole('button').first().click();
  await dialog.getByRole('button', { name: 'Сохранить порядок' }).click();
  await expect(weights.first()).toHaveAttribute('aria-label', firstLabel!);
  await expect(weights.nth(1)).toHaveValue('72');
});
