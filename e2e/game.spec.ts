import { expect, test, type Page } from '@playwright/test';

const SHOTS = process.env.SHOTS;
const shot = async (page: Page, name: string) => {
  if (!SHOTS) return;
  await page.waitForTimeout(700); // The entrance animations end.
  await page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${name}.png` });
};

/** Changes the save on the device, and opens the game again. */
async function edit(page: Page, change: string) {
  await page.evaluate((code) => new Promise<void>((resolve, reject) => {
    const q = indexedDB.open('rabbit_reading_game_db_v1');
    q.onerror = () => reject(q.error);
    q.onsuccess = () => {
      const store = q.result.transaction('state', 'readwrite').objectStore('state');
      const get = store.get('game_state');
      get.onsuccess = () => {
        new Function('s', code)(get.result);
        store.put(get.result, 'game_state').onsuccess = () => { q.result.close(); resolve(); };
      };
    };
  }), change);
  await page.reload();
  await expect(page.locator('.room')).toBeVisible();
}

/** Every test has a browser of its own, so the game always starts from the name. */
async function open(page: Page, change?: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'קְפִיצִי' }).click();
  await page.getByRole('button', { name: 'זֶה הַשֵּׁם!' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  if (change) await edit(page, change);
}

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

test('fits the screen on every tab', async ({ page }) => {
  await open(page);
  for (const tab of ['סִפּוּרִים', 'חֲנוּת', 'עִצּוּב', 'מַדְבֵּקוֹת', 'הַבַּיִת']) {
    await page.locator('.tabbar').getByRole('button', { name: tab }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('waits after a mistake, and pays less for a guess', async ({ page }) => {
  await open(page, `
    s.settings.readingDelaySeconds = 1;
    s.settings.reviewedOnly = true;
    s.settings.reviewedQuestionIds = ['q_read_02'];
  `);
  await page.getByRole('button', { name: 'קְרִיאָה וּשְׁאֵלָה' }).click();
  const right = page.getByRole('button', { name: 'עַל הַסַּפָּה' });
  await expect(right).toBeEnabled();
  await page.getByRole('button', { name: 'בַּגִּנָּה' }).click();
  await expect(right).toBeDisabled();
  await shot(page, 'mistake');
  await expect(right).toBeEnabled({ timeout: 9000 });
  await right.click();
  await expect(page.locator('.reward .coin')).toHaveText('10');
  await shot(page, 'reward');
});

test('explains the daily gift, and opens it after three questions', async ({ page }) => {
  await open(page);
  await page.locator('.daily').click();
  await expect(page.getByText('עוֹד שָׁלוֹשׁ מְשִׂימוֹת')).toBeVisible();
  await shot(page, 'daily-info');
  await edit(page, `s.progress.dailyMission = { date: '${today()}', completed: 3, target: 3, claimed: false }`);
  await page.locator('.daily').click();
  await expect(page.getByRole('dialog')).toContainText('שָׁלוֹשׁ מְשִׂימוֹת הַיּוֹם');
  await shot(page, 'daily-won');
  await page.getByRole('button', { name: 'יֵשׁ! תּוֹדָה!' }).click();
  await expect(page.locator('.hud .coin')).toHaveText('20');
});

test('each companion keeps its own gender', async ({ page }) => {
  await open(page);
  const nav = page.locator('.tabbar');
  await nav.getByRole('button', { name: 'עִצּוּב' }).click();
  await page.getByRole('button', { name: 'אַרְנֶבֶת' }).click();
  for (const [name, she] of [['כְּלַבְלַב', 'כְּלַבְלָבָה'], ['דְּרָקוֹן', 'דְּרָקוֹנִית']] as const) {
    await page.getByRole('group', { name: 'בחירת חבר' }).getByRole('button', { name, exact: true }).click();
    await expect(page.getByRole('button', { name: she })).toHaveAttribute('aria-pressed', 'false');
    await shot(page, `design-${name === 'דְּרָקוֹן' ? 'dragon' : 'puppy'}`);
  }
  await page.getByRole('group', { name: 'בחירת חבר' }).getByRole('button', { name: 'אַרְנָב' }).click();
  await expect(page.getByRole('button', { name: 'אַרְנֶבֶת' })).toHaveAttribute('aria-pressed', 'true');
});

for (const id of ['rabbit', 'puppy', 'dragon']) {
  for (const xp of [0, 300, 1700]) {
    test(`${id} with ${xp} XP sneezes when its nose is touched`, async ({ page }) => {
      await open(page, `s.pet.xp = ${xp}; ${id === 'rabbit' ? '' : `s.activeCharacter = '${id}'`}`);
      const box = (await page.locator('.room-rabbit svg.rabbit-rig').boundingBox())!;
      // The nose of all three is about here in a drawing of 240 by 240.
      await page.mouse.click(box.x + box.width / 2, box.y + (box.height * 107) / 240);
      await expect(page.locator('.toast')).toContainText(/אַפְּצִ׳י|בּוּפּ/);
      const toast = (await page.locator('.toast').boundingBox())!;
      // The message must not hide the eyes.
      if (page.viewportSize()!.height > 480) expect(toast.y + toast.height).toBeLessThan(box.y + (box.height * 92) / 240);
      await shot(page, `sneeze-${id}-${xp}`);
      // Still there for a beginner to read, and a tap closes it.
      await page.waitForTimeout(2000);
      await page.locator('.toast').click();
      await expect(page.locator('.toast')).toHaveCount(0);
    });
  }
}

test('parents see reading patterns and can connect a cloud', async ({ page }) => {
  await open(page, 's.pet.xp = 1700');
  await shot(page, 'room-stars');
  await page.getByRole('button', { name: 'מפת הגדילה' }).click();
  await shot(page, 'growth');
  await page.getByRole('button', { name: 'סגירה' }).click();
  await page.getByRole('button', { name: 'אזור הורים' }).click();
  const [a, b] = (await page.locator('.gate-sum').innerText()).split('×').map(Number);
  await page.locator('#gate-input').fill(String(a! * b!));
  await page.getByRole('button', { name: 'כניסה' }).click();
  await expect(page.getByRole('heading', { name: 'דפוסי קריאה' })).toBeVisible();
  await page.getByRole('button', { name: 'גיבוי', exact: true }).click();
  await expect(page.getByRole('button', { name: 'חיבור' })).toBeDisabled();
  await shot(page, 'cloud');
  await page.getByRole('button', { name: 'הגדרות', exact: true }).click();
  await expect(page.getByLabel('חיזוק דפוס קריאה')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});

test('opens without internet after the first visit', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright cannot cut WebKit off from the network with a service worker');
  await open(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.room')).toBeVisible();
});
