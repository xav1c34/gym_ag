import { expect, test, type Page } from '@playwright/test';

function ui(page: Page) {
  const button = (name:string | RegExp) => page.getByRole('button',{name,exact:typeof name === 'string'}).first();
  const field = (name:RegExp) => page.getByRole('textbox',{name}).first();
  const click = (name:string | RegExp) => button(name).click();
  async function start() {
    await page.goto('/');
    await click('Выбрать пресет');
    await page.getByRole('region',{name:'Full Body A / B / C'}).getByRole('button',{name:'Выбрать программу'}).click();
    await click('Начать тренировку');
    await expect(button('Фокус')).toBeEnabled();
  }
  return {button,field,click,start};
}

test.describe('Workout safety', () => {
  test('focus, reps, RIR, pause, reload, queue, jump and return',async ({page}) => {
    const {button,click,start,field} = ui(page);
    await start();
    await click('Фокус');
    const w=field(/^Вес .*подход 1,/);
    const plus = button(/^Увеличить вес/);
    await expect(plus).toBeVisible();
    expect((await plus.boundingBox())!.width).toBeGreaterThanOrEqual(44);
    await plus.click();
    await expect(w).toHaveValue('2.5');
    await click(/^Отменить действие · Изменение подхода/);
    await expect(w).toHaveValue('0');
    await w.fill('62,5');
    await w.blur();
    await click('Добавить повтор');
    await expect(field(/^Повторения/)).toHaveValue('9');
    await click('2');
    await expect(button('2')).toHaveAttribute('aria-pressed','true');
    await click('Записать 62,5 кг × 9');
    await expect(field(/^Вес .*подход 2,/)).toBeVisible();
    await click('Пауза');
    await expect(page.getByText('Тренировка на паузе')).toBeVisible();
    await page.reload();
    await expect(page.getByText('Тренировка на паузе')).toBeVisible();
    await click('Продолжить');
    await expect(field(/^Вес .*подход 2,/)).toBeVisible();
    await expect(button('Пауза таймера')).toBeVisible();
    await click('Занято');
    await click('Перенести в конец');
    await expect(field(/^Вес .*Жим ногами/)).toBeVisible();
    await page.reload();
    await expect(field(/^Вес .*Жим ногами/)).toBeVisible();
    await click('Порядок упражнений');
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button',{name:/Горизонтальная тяга/}).first().click();
    await expect(field(/^Вес .*Горизонтальная тяга/)).toBeVisible();
    await click(/^Вернуть · Наклонный/);
    await expect(field(/^Вес .*подход 2, Наклонный/)).toBeVisible();
    await click('Назад');
    await expect(w).toHaveValue('62.5');
    await expect(button('2')).toHaveAttribute('aria-pressed','true');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test('partial replacement, undo, finish undo, trash and integrity report',async ({page})=>{
    const {click,button,field,start}=ui(page);
    await start();
    const weight=field(/^Вес .*подход 1, Наклонный/);
    await weight.fill('60');
    await weight.blur();
    await click(/^Отметить выполненным подход 1,/);
    await expect(page.getByText('Подх. 1/21')).toBeVisible();
    await click('Заменить');
    await page.getByRole('dialog').getByRole('button',{name:/^Жим гантелей на наклонной/}).first().click();
    await click('Заменить оставшиеся подходы');
    await expect(field(/^Вес .*подход 1, Жим гантелей/)).toBeVisible();
    await expect(page.getByText('Подх. 1/21')).toBeVisible();
    await click(/^Отменить действие · Замена/);
    await expect(weight).toHaveValue('60');
    await click('Завершить');
    await click('Сохранить выполненные подходы');
    await click('Отменить завершение');
    await expect(weight).toHaveValue('60');
    await expect(field(/^Вес .*подход 3, Наклонный/)).toBeVisible();
    await click('Завершить');
    await click('Сохранить выполненные подходы');
    await click('Удалить тренировку');
    await click('Удалить');
    await expect(button('Корзина · 1')).toBeVisible();
    await page.reload();
    await click('Корзина · 1');
    await click('Восстановить');
    await expect(button('Подробнее')).toBeVisible();
    await page.goto('/settings');
    await click('Проверить данные');
    await expect(page.getByText('Проблем не найдено')).toBeVisible();
  });

  test('changes display units without rewriting the set, rejects a typo and recovers a cancelled session',async ({page})=>{
    const {field,click,start}=ui(page);
    await start();
    const weight=field(/^Вес .кг., подход 1,/);
    await weight.fill('60');
    await weight.blur();
    await click(/^Отметить выполненным подход 1,/);
    page.once('dialog',d=>d.dismiss());
    await weight.fill('600');
    await weight.blur();
    await expect(weight).toHaveValue('60');
    await page.goto('/settings');
    await page.getByLabel('Единицы веса').selectOption('lb');
    await expect(page.getByText('Шаг увеличения веса (lb)')).toBeVisible();
    await click('Вернуться');
    await expect(field(/^Вес .lb., подход 1,/)).toHaveValue('132.28');
    await click('Отменить тренировку');
    await click('Удалить тренировку');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/history');
    await click('Корзина · 1');
    await click('Восстановить');
    await click('Продолжить');
    await expect(field(/^Вес .lb., подход 1,/)).toHaveValue('132.28');
    await page.goto('/settings');
    await page.getByLabel('Единицы веса').selectOption('kg');
    await expect(page.getByText('Шаг увеличения веса (кг)')).toBeVisible();
    await click('Вернуться');
    await expect(weight).toHaveValue('60');
  });
});

test('Workout safety · side ordering, rest, warmups and collapsing exercise', async ({page}) => {
  const {start, click, button, field} = ui(page);
  await start();
  await click('Фокус');
  await click('Порядок упражнений');
  await page.getByRole('dialog').getByRole('button',{name:/Сгибание ноги/}).first().click();
  await expect(field(/^Вес .*подход 1Л/)).toBeVisible();
  await click(/^Записать /);
  await expect(field(/^Вес .*подход 1П/)).toBeVisible();
  await expect(button('Пропустить отдых')).toHaveCount(0);
  await click(/^Записать /);
  await expect(button('Пропустить отдых')).toBeVisible();
  await click('Порядок упражнений');
  await page.getByRole('dialog').getByRole('button',{name:/Наклонный жим/}).first().click();
  await click('+ Разминка');
  await expect(field(/^Вес .*подход Р1,/)).toBeVisible();
  await click('Весь список');
  await expect(field(/^Вес /)).toHaveAttribute('aria-label',/подход Р1,/);
  for (const n of [1,2,3]) {
    const row = button(new RegExp('^Отметить выполненным подход '+n+', Наклонный'));
    await row.click();
    if (n<3) await expect(row).toHaveAttribute('aria-pressed','true');
  }
  await click(/^Отметить выполненным подход Р1,/);
  await expect(button(/^Наклонный жим.*✓ 3/)).toBeVisible();
  await click(/^Наклонный жим.*✓ 3/);
  await expect(field(/^Вес .*подход 3, Наклонный/)).toBeVisible();
});
