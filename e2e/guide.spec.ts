import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:4173';
const ALLOW_OFFLINE_FONTS = process.env.ALLOW_OFFLINE_FONTS === '1';
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || '';
const EXTRA_SCREENSHOT_DIR = process.env.EXTRA_SCREENSHOT_DIR || '';

interface RuntimeCollectors {
  pageErrors: string[];
  consoleErrors: string[];
  httpErrors: string[];
  failedRequests: string[];
  assertClean: (label: string) => void;
}

function isGoogleFontUrl(url: string): boolean {
  return /^https:\/\/fonts\.(googleapis|gstatic)\.com\//i.test(url);
}

/**
 * Zero-tolerance runtime error collector.
 * Attaches listeners before navigation so no uncaught error, console.error,
 * failed network request, or HTTP >= 400 response slips past silently.
 */
function attachZeroToleranceCollectors(page: Page): RuntimeCollectors {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const httpErrors: string[] = [];
  const failedRequests: string[] = [];

  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      if (
        ALLOW_OFFLINE_FONTS &&
        /fonts\.(googleapis|gstatic)\.com|ERR_FAILED|ERR_NAME_NOT_RESOLVED/i.test(text)
      ) {
        return;
      }
      consoleErrors.push(text);
    }
  });

  page.on('response', (res) => {
    if (res.status() >= 400) {
      if (ALLOW_OFFLINE_FONTS && isGoogleFontUrl(res.url())) return;
      httpErrors.push(`HTTP ${res.status()} ${res.url()}`);
    }
  });

  page.on('requestfailed', (req) => {
    const url = req.url();
    if (ALLOW_OFFLINE_FONTS && isGoogleFontUrl(url)) return;
    const reason = req.failure()?.errorText ?? 'unknown';
    if (reason === 'net::ERR_ABORTED') return;
    failedRequests.push(`${url} (${reason})`);
  });

  return {
    pageErrors,
    consoleErrors,
    httpErrors,
    failedRequests,
    assertClean(label: string) {
      expect(pageErrors, `[${label}] uncaught pageerror`).toEqual([]);
      expect(consoleErrors, `[${label}] console.error`).toEqual([]);
      expect(httpErrors, `[${label}] HTTP >= 400 responses`).toEqual([]);
      expect(failedRequests, `[${label}] failed requests`).toEqual([]);
    },
  };
}

/**
 * Condition-based readiness helper (zero arbitrary waitForTimeout hacks).
 */
async function waitForStableApp(page: Page): Promise<void> {
  await expect(page.locator('#hero-title')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('img[src*="icons/"]').first()).toBeVisible({ timeout: 10_000 });
  await page.evaluate(async () => {
    if (document.fonts) {
      await Promise.race([
        document.fonts.ready,
        new Promise<void>((resolve) => window.setTimeout(resolve, 4000)),
      ]);
    }
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
}

/**
 * Scrolls cleanly through the full document so all RevealSection blocks settle
 * and all `loading="lazy"` game icons finish decoding.
 */
async function revealAndLoadAllImages(page: Page): Promise<void> {
  await page.evaluate(async () => {
    for (const img of Array.from(document.images)) {
      if (img.loading === 'lazy') {
        img.loading = 'eager';
      }
    }

    const totalHeight = document.documentElement.scrollHeight;
    const step = Math.max(300, Math.floor(window.innerHeight * 0.75));
    for (let y = 0; y <= totalHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    }
    window.scrollTo({ top: totalHeight, behavior: 'instant' as ScrollBehavior });
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

    await Promise.all(
      Array.from(document.images).map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise<void>((resolve) => {
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          window.setTimeout(done, 5000);
        });
      }),
    );

    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
    );
  });
}

async function openIsolatedContext(
  browser: Browser,
  options: { width: number; height: number; hasTouch?: boolean },
): Promise<{ context: BrowserContext; page: Page; collectors: RuntimeCollectors }> {
  const context = await browser.newContext({
    viewport: { width: options.width, height: options.height },
    hasTouch: options.hasTouch ?? false,
    locale: 'ru-RU',
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  const collectors = attachZeroToleranceCollectors(page);
  return { context, page, collectors };
}

function normalizeSpaces(value: string): string {
  return value.replace(/[\u00A0\u202F]/g, ' ').replace(/\s+/g, ' ').trim();
}

const ALL_SIX_BUILDS = [
  {
    hash: '#rs-111',
    spec: 'rs' as const,
    core: '111' as const,
    headingPrefix: 'Воплощение Силы — 111',
    orderCores: ['Небесное дао', 'Неустанное восхождение', 'Совершенный приём'],
  },
  {
    hash: '#rs-222',
    spec: 'rs' as const,
    core: '222' as const,
    headingPrefix: 'Воплощение Силы — 222',
    orderCores: ['Излучение ки', 'Сияющие потоки', 'Человек-стихия'],
  },
  {
    hash: '#rs-333',
    spec: 'rs' as const,
    core: '333' as const,
    headingPrefix: 'Воплощение Силы — 333',
    orderCores: ['Упоение мощью', 'Блеск Силы', 'Три всполоха'],
  },
  {
    hash: '#eo-111',
    spec: 'eo' as const,
    core: '111' as const,
    headingPrefix: 'Путь Отрешения — 111',
    orderCores: ['Величие пустоты', 'Неизведанный путь', 'Мудра гибели'],
  },
  {
    hash: '#eo-222',
    spec: 'eo' as const,
    core: '222' as const,
    headingPrefix: 'Путь Отрешения — 222',
    orderCores: ['Сокровище отрёкшихся', 'Воля на кончиках пальцев', 'Корона для монаха'],
  },
  {
    hash: '#eo-333',
    spec: 'eo' as const,
    core: '333' as const,
    headingPrefix: 'Путь Отрешения — 333',
    orderCores: ['Точка равновесия', 'Баланс энергий', 'Спираль тьмы и света'],
  },
] as const;

const BIS_CHAOS_CORE_NAMES = ['Решительный натиск', 'Пламя гордыни', 'Чистая мощь'] as const;

const ANCIENT_CORE_ICON_FILES = [
  'order-sun-core.png',
  'order-moon-core.png',
  'order-star-core.png',
  'chaos-sun-core.png',
  'chaos-moon-core.png',
  'chaos-star-core.png',
] as const;

const BANNED_EN_TERMS = [
  'Robust',
  'Supreme',
  'Energy',
  'Force',
  'Martial',
  'Burst',
  'Sustain',
  'Order',
  'Chaos',
  'Lost Ark',
  'Codex',
  'Astrogem',
  'Astrogems',
  'Adrenaline',
  'Grudge',
  'Destiny',
  'Hype',
  'Opener',
  '10P',
  '14P',
  '17P',
  '18P',
  '20P',
  'ex-Медитация',
  'Soulfist',
  'Spirit',
  'Overflow',
  'Engraving',
  'Tripod',
  'BiS',
  'QoL',
  'AoE',
  'APM',
  'CPM',
] as const;

const BANNED_AI_CALQUES = [
  'сжатию урона',
  '% выбора',
  'нюкинг',
  'утилити',
  'потолок',
  'окно бурста',
] as const;

function findLanguageLeaks(text: string): {
  korean: string[];
  chinese: string[];
  english: string[];
  calques: string[];
} {
  const korean: string[] = [];
  const chinese: string[] = [];
  const english: string[] = [];
  const calques: string[] = [];

  for (const match of text.matchAll(/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]+/g)) {
    const start = Math.max(0, (match.index ?? 0) - 20);
    const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 20);
    korean.push(`"${match[0]}" in "...${text.slice(start, end).replace(/\s+/g, ' ')}..."`);
  }

  for (const match of text.matchAll(/[\u4E00-\u9FFF]+/g)) {
    const start = Math.max(0, (match.index ?? 0) - 20);
    const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 20);
    chinese.push(`"${match[0]}" in "...${text.slice(start, end).replace(/\s+/g, ' ')}..."`);
  }

  for (const term of BANNED_EN_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?<![A-Za-zА-Яа-яЁё0-9])${escaped}(?![A-Za-zА-Яа-яЁё0-9])`, 'gi');
    for (const match of text.matchAll(regex)) {
      const start = Math.max(0, (match.index ?? 0) - 25);
      const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 25);
      english.push(`"${match[0]}" in "...${text.slice(start, end).replace(/\s+/g, ' ')}..."`);
    }
  }

  for (const phrase of BANNED_AI_CALQUES) {
    const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    for (const match of text.matchAll(regex)) {
      const start = Math.max(0, (match.index ?? 0) - 25);
      const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 25);
      calques.push(`"${match[0]}" in "...${text.slice(start, end).replace(/\s+/g, ' ')}..."`);
    }
  }

  return { korean, chinese, english, calques };
}

test.describe('Lost Ark RU Soulfist v4 FullHD, Mokitoki Ark, Bible Rotations, Scroll-Lock & Visual QA', () => {
  test('1. All 6 builds: No Simulators/Calc (#1/#6), КШ/КУ (#3), Mokitoki 140/100/70 & 18 Cores + Ancient PNGs (#4), No Gems Block (#5), Raid Tip Skill Icons (#7), Pure RU (#11)', async ({
    browser,
  }) => {
    for (const item of ALL_SIX_BUILDS) {
      const { context, page, collectors } = await openIsolatedContext(browser, {
        width: 1280,
        height: 800,
      });

      try {
        await page.goto(`${BASE_URL}/${item.hash}`, { waitUntil: 'networkidle' });
        await expect(page.locator('html')).toHaveAttribute('data-spec', item.spec);
        await waitForStableApp(page);
        await revealAndLoadAllImages(page);

        // #1 & #6: Simulators & Calculator completely removed
        await expect(page.locator('#calculator')).toHaveCount(0);
        await expect(page.locator('#hype')).toHaveCount(0);
        await expect(page.locator('header nav a')).toHaveText(['Сборка', 'Ядра', 'Ротации', 'Рейды']);
        await expect(
          page.getByRole('button', { name: /Переключить отображение английских терминов|RU\+EN/i }),
        ).toHaveCount(0);

        // #5: NO standalone "Самоцветы Т4 (11 шт.)" section below "Навыки и самоцветы"
        await expect(
          page.locator('#skills h3').filter({ hasText: /^Самоцветы Т4/ }),
        ).toHaveCount(0);

        // #3: Relic Engravings — Адреналин (+20% КШ) vs Моргенштерн (+52% КУ), NEVER both "крит"
        const engravingPanel = page
          .locator('#skills .anikka-panel')
          .filter({ has: page.getByRole('heading', { name: 'Гравировки', exact: true }) });
        await expect(engravingPanel).toContainText('Т4, 20/20 книг');
        const engRows = engravingPanel.locator('ul > li');
        await expect(engRows).toHaveCount(5);

        const engTexts = (await engRows.allInnerTexts()).map(normalizeSpaces);
        const adrRow = engTexts.find((t) => t.includes('Адреналин'));
        const kbwRow = engTexts.find((t) => t.includes('Моргенштерн'));
        expect(adrRow, `[${item.hash}] Адреналин row missing`).toBeTruthy();
        expect(adrRow, `[${item.hash}] Адреналин must display +20% КШ`).toContain('+20% КШ');
        expect(adrRow, `[${item.hash}] Адреналин must NOT say "+20% крит"`).not.toMatch(
          /\+20%\s*крит/i,
        );
        expect(kbwRow, `[${item.hash}] Моргенштерн row missing`).toBeTruthy();
        expect(kbwRow, `[${item.hash}] Моргенштерн must display +52% КУ`).toContain('+52% КУ');
        expect(kbwRow, `[${item.hash}] Моргенштерн must NOT say "+52% крит"`).not.toMatch(
          /\+52%\s*крит/i,
        );

        for (let i = 0; i < engTexts.length; i += 1) {
          expect(engTexts[i], `[${item.hash}] Engraving #${i} must be Реликт`).toContain('Реликт');
          expect(engTexts[i], `[${item.hash}] Engraving #${i} no legacy badges`).not.toMatch(
            /Основная|Гибкая|Древний|Обязательная/i,
          );
        }

        // #4: Mokitoki Ark Passive budgets (140/140, 100/101, 70/70, zero overcap)
        const arkPassiveText = normalizeSpaces(await page.locator('#ark-passive').innerText());
        expect(arkPassiveText, `[${item.hash}] Evolution 140/140`).toMatch(/Экспансия\s*140\s*\/\s*140/);
        expect(arkPassiveText, `[${item.hash}] Enlightenment 100/101`).toMatch(
          /Становление\s*100\s*\/\s*101/,
        );
        expect(arkPassiveText, `[${item.hash}] Leap 70/70`).toMatch(/Прогресс\s*70\s*\/\s*70/);

        // #4: Official Mokitoki RU Core Names (3 Order + 3 Chaos)
        const arkGridText = normalizeSpaces(await page.locator('#ark-grid').innerText());
        for (const coreName of item.orderCores) {
          expect(arkGridText, `[${item.hash}] missing Mokitoki Order core "${coreName}"`).toContain(
            coreName,
          );
        }
        for (const chaosName of BIS_CHAOS_CORE_NAMES) {
          expect(arkGridText, `[${item.hash}] missing Chaos core "${chaosName}"`).toContain(
            chaosName,
          );
        }

        // Expand interactive disclosures so collapsed copy is also audited for language leaks & icons
        await page.locator('#skills article[role="button"]').first().click();
        await page.locator('#ark-passive ul button[aria-expanded]').first().click();
        await page.locator('#ark-grid ul button[aria-expanded]').first().click();
        const synergyBtn = page
          .locator('#ark-grid')
          .getByRole('button', { name: /Синергия комплекта, плюсы и минусы/ });
        if ((await synergyBtn.getAttribute('aria-expanded')) === 'false') {
          await synergyBtn.click();
        }

        const audit = await page.evaluate((ancientFiles) => {
          const imgs = Array.from(document.images);
          const broken = imgs
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.getAttribute('src') || img.src);

          // #4: Verify all 6 Ancient core .png icons inside #ark-grid loaded with naturalWidth >= 64
          const arkGridImgs = Array.from(
            document.querySelectorAll<HTMLImageElement>('#ark-grid img[src*="icons/ark/"]'),
          );
          const ancientChecks = ancientFiles.map((file) => {
            const found = arkGridImgs.find((img) => img.src.includes(`icons/ark/${file}`));
            return {
              file,
              found: Boolean(found),
              complete: Boolean(found?.complete),
              naturalWidth: found?.naturalWidth ?? 0,
            };
          });

          // #5: Inline gems inside #skills (2x4 grid + SA identity gem in footer)
          const inlineSkillGems = Array.from(
            document.querySelectorAll<HTMLImageElement>('#skills img[src*="icons/gems/"]'),
          );
          const loadedInlineGems = inlineSkillGems.filter(
            (img) => img.complete && img.naturalWidth > 0,
          ).length;

          const hasIdentityGemFooter = Boolean(
            document.querySelector('#skills')?.textContent?.includes('Самоцвет стойки') ||
              document.querySelector('#skills')?.textContent?.includes('самоцвет стойки'),
          );

          // #7: Skill icons inside RaidTipsSection + zero raw {{skill:...}} tokens
          const raidTipsEl = document.getElementById('raid-tips');
          const raidTipSkillImgs = raidTipsEl
            ? Array.from(raidTipsEl.querySelectorAll<HTMLImageElement>('img[src*="icons/skills/"]'))
            : [];
          const loadedRaidTipIcons = raidTipSkillImgs.filter(
            (img) => img.complete && img.naturalWidth > 0,
          ).length;
          const brokenRaidTipIcons = raidTipSkillImgs
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.src);

          const bodyText = document.body.innerText;
          const rawSkillTokens = bodyText.match(/\{\{skill:[^}]+\}\}/g) ?? [];

          return {
            totalImages: imgs.length,
            broken,
            hasHeroArt: imgs.some((img) => img.src.includes('hero-soulfist')),
            hasStanceRs: imgs.some((img) => img.src.includes('stance-rs')),
            hasStanceEo: imgs.some((img) => img.src.includes('stance-eo')),
            ancientChecks,
            inlineSkillGemsTotal: inlineSkillGems.length,
            loadedInlineGems,
            hasIdentityGemFooter,
            raidTipSkillIconsTotal: raidTipSkillImgs.length,
            loadedRaidTipIcons,
            brokenRaidTipIcons,
            rawSkillTokens,
            bodyText,
            title: document.title,
            hasNaN: /\bNaN\b/.test(bodyText),
            hasInfinity: /\bInfinity\b/.test(bodyText),
          };
        }, ANCIENT_CORE_ICON_FILES);

        // #1 & #6: Removed features never appear in rendered copy
        expect(audit.bodyText, `[${item.hash}] RS Hype simulator copy must not exist`).not.toContain(
          'Ступень Силы и Усталость',
        );
        expect(audit.bodyText, `[${item.hash}] SA Shen simulator copy must not exist`).not.toContain(
          'Шкала энергии шэнь',
        );
        expect(audit.bodyText, `[${item.hash}] Calculator copy must not exist`).not.toMatch(
          /Калькулятор/i,
        );
        expect(audit.bodyText, `[${item.hash}] Standalone gems block must not exist`).not.toContain(
          'Самоцветы Т4 (11 шт.)',
        );

        // #4: All 6 Ancient core PNGs loaded cleanly with naturalWidth >= 64
        for (const check of audit.ancientChecks) {
          expect(check.found, `[${item.hash}] missing Ancient core icon ${check.file}`).toBe(true);
          expect(check.complete, `[${item.hash}] incomplete Ancient core icon ${check.file}`).toBe(
            true,
          );
          expect(
            check.naturalWidth,
            `[${item.hash}] Ancient core icon ${check.file} naturalWidth >= 64`,
          ).toBeGreaterThanOrEqual(64);
        }

        // #5: Inline T4 gems inside #skills load cleanly (11 gems total across skills + SA identity footer)
        expect(
          audit.loadedInlineGems,
          `[${item.hash}] inline T4 gem icons inside #skills`,
        ).toBeGreaterThanOrEqual(11);
        expect(audit.loadedInlineGems).toBe(audit.inlineSkillGemsTotal);
        if (item.spec === 'eo') {
          expect(
            audit.hasIdentityGemFooter,
            `[${item.hash}] SA build must render identity gem in skills footer`,
          ).toBe(true);
        }

        // #7: RaidTipsSection renders loaded inline skill icons and ZERO raw {{skill:...}} tokens
        expect(
          audit.loadedRaidTipIcons,
          `[${item.hash}] RaidTips inline icons/skills/* count`,
        ).toBeGreaterThanOrEqual(15);
        expect(audit.brokenRaidTipIcons, `[${item.hash}] broken RaidTip skill icons`).toEqual([]);
        expect(audit.rawSkillTokens, `[${item.hash}] raw {{skill:...}} tokens in DOM`).toEqual([]);

        // #11: Pure natural Russian + zero calques/slop/broken assets
        const leaks = findLanguageLeaks(`${audit.title}\n${audit.bodyText}`);
        expect(leaks.korean, `[${item.hash}] Korean Hangul leaked`).toEqual([]);
        expect(leaks.chinese, `[${item.hash}] Chinese Hanzi leaked`).toEqual([]);
        expect(leaks.english, `[${item.hash}] English terms leaked`).toEqual([]);
        expect(leaks.calques, `[${item.hash}] AI calques leaked`).toEqual([]);

        expect(audit.hasHeroArt, `[${item.hash}] hero key art`).toBe(true);
        expect(audit.hasStanceRs, `[${item.hash}] RS stance art`).toBe(true);
        expect(audit.hasStanceEo, `[${item.hash}] SA stance art`).toBe(true);
        expect(audit.broken, `[${item.hash}] broken images`).toEqual([]);
        expect(audit.hasNaN, `[${item.hash}] NaN in DOM`).toBe(false);
        expect(audit.hasInfinity, `[${item.hash}] Infinity in DOM`).toBe(false);

        // Audit GlossaryModal once on #rs-111
        if (item.hash === '#rs-111') {
          await page.locator('header').getByRole('button', { name: 'Словарь' }).click();
          const dialog = page.getByRole('dialog');
          await expect(dialog).toBeVisible();
          const glossaryLeaks = findLanguageLeaks(await dialog.innerText());
          expect(glossaryLeaks.korean, '[glossary] Korean Hangul').toEqual([]);
          expect(glossaryLeaks.chinese, '[glossary] Chinese Hanzi').toEqual([]);
          expect(glossaryLeaks.english, '[glossary] English terms').toEqual([]);
          expect(glossaryLeaks.calques, '[glossary] AI calques').toEqual([]);

          const searchInput = dialog.getByLabel('Поиск по названию, сокращению или описанию');
          await searchInput.fill('Шэнь');
          await expect(dialog.getByRole('status')).toContainText(/Найдено терминов: [1-9]/);
          await page.keyboard.press('Escape');
          await expect(dialog).toBeHidden();
        }

        collectors.assertClean(item.hash);
      } finally {
        await context.close();
      }
    }
  });

  test('2. Upgraded Rotations Studio (#1/#2/#6): Phase-Grouped Cast Sequence, Strict +1 Adrenaline on all 6 Openers, Zero-Overlap Timeline & Step Inspector', async ({
    browser,
  }) => {
    for (const item of ALL_SIX_BUILDS) {
      const { context, page, collectors } = await openIsolatedContext(browser, {
        width: 1280,
        height: 800,
      });

      try {
        await page.goto(`${BASE_URL}/${item.hash}`, { waitUntil: 'networkidle' });
        await waitForStableApp(page);

        const rotSection = page.locator('#rotations');
        await rotSection.scrollIntoViewIfNeeded();
        await expect(rotSection.locator('#rotations-heading')).toHaveText('Ротация в рейде');

        const timeline = rotSection.locator('#rotation-timeline');
        const castGroup = timeline.getByRole('group', {
          name: 'Выбор шага ротации со стаками Адреналина и Предназначением',
        });

        // Verify phase-grouped structure renders >= 2 phase headers on every opener
        const phaseHeaderCount = await castGroup.locator(':scope > div').count();
        expect(
          phaseHeaderCount,
          `[${item.hash}] opener must render phase-grouped Cast Sequence`,
        ).toBeGreaterThanOrEqual(2);

        // #2: Verify STRICT +1 Adrenaline progression on every opener (1/6 -> 2/6 -> ... -> 6/6)
        // and +0 on pure Z-stance (3-я ступень Силы / Досрочная отмена) and SA Z-strikes!
        const openerTiles = await castGroup.locator('button').evaluateAll((buttons) =>
          buttons.map((btn) => ({
            ariaLabel: btn.getAttribute('aria-label') ?? '',
            text: (btn.textContent ?? '').replace(/[\u00A0\u202F]/g, ' ').trim(),
          })),
        );

        expect(openerTiles.length, `[${item.hash}] opener step count`).toBeGreaterThanOrEqual(8);

        let prevStacks = 0;
        let sawSix = false;
        const observedBuildupSequence: number[] = [];

        for (let i = 0; i < openerTiles.length; i += 1) {
          const tile = openerTiles[i];
          const stackMatch = tile.ariaLabel.match(/Адреналин\s+([0-6])\s+из\s+6/);
          expect(stackMatch, `[${item.hash}] step #${i + 1} missing Adrenaline aria-label`).toBeTruthy();
          const stacks = Number(stackMatch![1]);

          const isPureStanceOrZStrike =
            /3-я ступень Силы|Досрочная отмена|Шаг отступника|Касание отступника|Венец отступника/i.test(
              tile.ariaLabel,
            );
          const hasPlusOneBadge = /\+1\s*[1-6]\/6/.test(tile.text);

          if (isPureStanceOrZStrike) {
            expect(
              stacks,
              `[${item.hash}] step #${i + 1} ("${tile.ariaLabel}") must be +0 Adrenaline (got ${prevStacks} -> ${stacks})`,
            ).toBe(prevStacks);
            expect(
              hasPlusOneBadge,
              `[${item.hash}] Z-stance / Z-strike step #${i + 1} must NOT show +1 badge`,
            ).toBe(false);
          } else if (prevStacks < 6) {
            expect(
              stacks,
              `[${item.hash}] step #${i + 1} ("${tile.ariaLabel}") must increment strictly +1 (${prevStacks} -> ${prevStacks + 1}, got ${stacks})`,
            ).toBe(prevStacks + 1);
            expect(
              hasPlusOneBadge,
              `[${item.hash}] buildup step #${i + 1} (${stacks}/6) should display +1 badge`,
            ).toBe(true);
            observedBuildupSequence.push(stacks);
          } else {
            expect(
              stacks,
              `[${item.hash}] post-cap step #${i + 1} should remain capped at 6/6`,
            ).toBe(6);
            expect(
              hasPlusOneBadge,
              `[${item.hash}] already-capped step #${i + 1} must NOT show +1 badge`,
            ).toBe(false);
          }

          if (stacks === 6) sawSix = true;
          prevStacks = stacks;
        }

        expect(
          observedBuildupSequence,
          `[${item.hash}] opener Adrenaline buildup must walk strictly [1, 2, 3, 4, 5, 6]`,
        ).toEqual([1, 2, 3, 4, 5, 6]);
        expect(sawSix, `[${item.hash}] opener must reach 6/6 Adrenaline`).toBe(true);

        // Verify scenario tablist sits cleanly below/aligned with #rotations-heading (never pushed above h2 behind navbar)
        const headerAlign = await rotSection.evaluate((sec) => {
          const h2 = sec.querySelector('#rotations-heading')?.getBoundingClientRect();
          const tablist = sec.querySelector('[role="tablist"][aria-label="Сценарии ротации"]')?.getBoundingClientRect();
          return {
            h2Top: Math.round(h2?.top ?? 0),
            tablistTop: Math.round(tablist?.top ?? 0),
          };
        });
        expect(
          headerAlign.tablistTop,
          `[${item.hash}] Scenario tablist (top=${headerAlign.tablistTop}) must not climb above #rotations-heading (top=${headerAlign.h2Top})`,
        ).toBeGreaterThanOrEqual(headerAlign.h2Top - 2);

        // Verify zero overlapping timeline blocks across ALL scenarios in this build
        const scenarioTabs = timeline.getByRole('tablist', { name: 'Сценарии ротации' }).getByRole('tab');
        const scenarioCount = await scenarioTabs.count();
        expect(scenarioCount, `[${item.hash}] must expose >= 2 rotation scenarios`).toBeGreaterThanOrEqual(2);

        for (let s = 0; s < scenarioCount; s += 1) {
          if (s > 0) {
            await scenarioTabs.nth(s).click();
          }
          const overlaps = await timeline.evaluate((root) => {
            const trackRegion = root.querySelector('[role="region"][aria-label*="Шкала ротации"]');
            if (!trackRegion) return ['MISSING_TRACK_REGION'];
            const buttons = Array.from(trackRegion.querySelectorAll('button')).map((b) => ({
              label: b.getAttribute('aria-label') ?? b.textContent?.trim() ?? '',
              rect: b.getBoundingClientRect(),
            }));
            const found: string[] = [];
            for (let i = 0; i < buttons.length; i += 1) {
              for (let j = i + 1; j < buttons.length; j += 1) {
                const a = buttons[i].rect;
                const b = buttons[j].rect;
                const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                if (ox > 2 && oy > 2) {
                  found.push(`${buttons[i].label.slice(0, 28)} <-> ${buttons[j].label.slice(0, 28)}`);
                }
              }
            }
            return found;
          });
          expect(
            overlaps,
            `[${item.hash} scenario #${s}] timeline blocks must not overlap visually`,
          ).toEqual([]);
        }

        // Switch back to Opener & verify full interactive playback, step click, inspector & keyboard scrub on #rs-333 and #eo-333
        await scenarioTabs.nth(0).click();
        if (item.hash === '#rs-333' || item.hash === '#eo-333') {
          await expect(timeline).toContainText('Стаки Адреналина');
          await expect(timeline).toContainText('Предназначение');
          await expect(timeline.locator('[role="img"][aria-label^="Стаки Адреналина:"]')).toBeVisible();

          // Play / Pause
          const playBtn = timeline.getByRole('button', { name: 'Запуск', exact: true });
          await playBtn.click();
          const pauseBtn = timeline.getByRole('button', { name: 'Пауза', exact: true });
          await expect(pauseBtn).toBeVisible();
          await pauseBtn.click();
          await expect(playBtn).toBeVisible();

          // Reset -> Next -> Step 7 click -> Keyboard ArrowRight / ArrowLeft
          await timeline.getByRole('button', { name: 'Сбросить ротацию к началу' }).click();
          await expect(timeline).toContainText(/Шаг 1 из/);
          await timeline.getByRole('button', { name: 'Следующий шаг ротации' }).click();
          await expect(timeline).toContainText(/Шаг 2 из/);

          await castGroup.locator('button').nth(6).click();
          await expect(timeline).toContainText(/Шаг 7 из/);

          const timelineRegion = timeline.getByRole('region', { name: /Шкала ротации/ });
          await timelineRegion.focus();
          await page.keyboard.press('ArrowRight');
          await expect(timeline).toContainText(/Шаг 8 из/);
          await page.keyboard.press('ArrowLeft');
          await expect(timeline).toContainText(/Шаг 7 из/);

          // Speed buttons
          const speedBtn = timeline.getByRole('button', { name: '×1,5' });
          await speedBtn.click();
          await expect(speedBtn).toHaveAttribute('aria-pressed', 'true');
        }

        collectors.assertClean(`rotations-${item.hash}`);
      } finally {
        await context.close();
      }
    }
  });

  test('3. FullHD 1920x1080 Single-Screen Main Build Fit (#8) across ALL 6 builds', async ({
    browser,
  }) => {
    for (const item of ALL_SIX_BUILDS) {
      const { context, page, collectors } = await openIsolatedContext(browser, {
        width: 1920,
        height: 1080,
      });

      try {
        await page.goto(`${BASE_URL}/${item.hash}`, { waitUntil: 'networkidle' });
        await expect(page.locator('html')).toHaveAttribute('data-spec', item.spec);
        await waitForStableApp(page);
        await revealAndLoadAllImages(page);

        const fit = await page.evaluate(() => {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          const headerRect = document.querySelector('header')?.getBoundingClientRect();
          const heroRect = document.getElementById('overview')?.getBoundingClientRect();
          const skillsRect = document.getElementById('skills')?.getBoundingClientRect();
          const arkPassiveRect = document.getElementById('ark-passive')?.getBoundingClientRect();
          const arkGridRect = document.getElementById('ark-grid')?.getBoundingClientRect();
          const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;

          return {
            headerHeight: Math.round(headerRect?.height ?? 0),
            heroBottom: Math.round(heroRect?.bottom ?? 0),
            skillsBottom: Math.round(skillsRect?.bottom ?? 0),
            skillsWidth: Math.round(skillsRect?.width ?? 0),
            arkPassiveBottom: Math.round(arkPassiveRect?.bottom ?? 0),
            arkGridBottom: Math.round(arkGridRect?.bottom ?? 0),
            overflow,
          };
        });

        expect(
          fit.skillsBottom,
          `[${item.hash}] Entire main build sheet (#skills bottom=${fit.skillsBottom}px) must fit inside 1920x1080 (<= 1080px)`,
        ).toBeLessThanOrEqual(1080);
        expect(
          fit.arkPassiveBottom,
          `[${item.hash}] #ark-passive bottom=${fit.arkPassiveBottom}px <= 1080px`,
        ).toBeLessThanOrEqual(1080);
        expect(
          fit.arkGridBottom,
          `[${item.hash}] #ark-grid bottom=${fit.arkGridBottom}px <= 1080px`,
        ).toBeLessThanOrEqual(1080);
        expect(fit.skillsWidth, `[${item.hash}] ultrawide container cap <= 1520px`).toBeLessThanOrEqual(
          1520,
        );
        expect(fit.overflow, `[${item.hash}] zero horizontal overflow at 1920x1080`).toBe(false);

        collectors.assertClean(`fullhd-fit-${item.hash}`);
      } finally {
        await context.close();
      }
    }
  });

  test('4. Scroll Position Locked on RS/SA & 111/222/333 Switches (#9) + Navbar Links NEVER Reset Build (#10) + Legacy Redirects & Mobile Drawer', async ({
    browser,
  }) => {
    // 4a. #9 Scroll-Lock Verification on #rotations, #cores, #raid-tips
    const scrollRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await scrollRun.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(scrollRun.page);
      await revealAndLoadAllImages(scrollRun.page);

      const navSpecGroup = scrollRun.page.locator('header').getByRole('group', {
        name: 'Выбор стойки Ки-мастера',
      });
      const navCoreGroup = scrollRun.page.locator('header').getByRole('group', {
        name: 'Выбор ядер Порядка',
      });

      const assertSectionPinnedAfterAction = async (
        sectionId: string,
        actionLabel: string,
        action: () => Promise<void>,
      ) => {
        const beforeTop = await scrollRun.page.evaluate(
          (id) => document.getElementById(id)?.getBoundingClientRect().top ?? 0,
          sectionId,
        );
        await action();
        // Wait two rAFs for App.tsx layout-effect / rAF scroll anchor restoration
        await scrollRun.page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        );
        const after = await scrollRun.page.evaluate((id) => ({
          top: document.getElementById(id)?.getBoundingClientRect().top ?? 0,
          scrollY: window.scrollY,
        }), sectionId);

        const topDelta = Math.abs(after.top - beforeTop);
        expect(
          after.scrollY,
          `[#${sectionId} after ${actionLabel}] must NOT jump back to top`,
        ).toBeGreaterThan(200);
        expect(
          topDelta,
          `[#${sectionId} after ${actionLabel}] viewport drift |topDelta|=${topDelta.toFixed(1)}px exceeded 12px`,
        ).toBeLessThanOrEqual(12);
      };

      // Lock test 1: Scrolled to #rotations -> SA -> 333 -> 222 -> RS -> 111
      await scrollRun.page.evaluate(() => {
        const el = document.getElementById('rotations');
        if (el) {
          window.scrollTo({
            top: el.getBoundingClientRect().top + window.scrollY - 64,
            behavior: 'instant' as ScrollBehavior,
          });
        }
      });

      await assertSectionPinnedAfterAction('rotations', 'RS->SA', async () => {
        await navSpecGroup.getByRole('button', { name: /Путь Отрешения \(SA\)/ }).click();
        await expect(scrollRun.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      });
      await assertSectionPinnedAfterAction('rotations', '111->333', async () => {
        await navCoreGroup.getByRole('button', { name: 'Ядра 333' }).click();
        await expect.poll(() => new URL(scrollRun.page.url()).hash).toMatch(/^#eo-333/);
      });
      await assertSectionPinnedAfterAction('rotations', '333->222', async () => {
        await navCoreGroup.getByRole('button', { name: 'Ядра 222' }).click();
        await expect.poll(() => new URL(scrollRun.page.url()).hash).toMatch(/^#eo-222/);
      });
      await assertSectionPinnedAfterAction('rotations', 'SA->RS', async () => {
        await navSpecGroup.getByRole('button', { name: /Воплощение Силы \(RS\)/ }).click();
        await expect(scrollRun.page.locator('html')).toHaveAttribute('data-spec', 'rs');
      });
      await assertSectionPinnedAfterAction('rotations', '222->111', async () => {
        await navCoreGroup.getByRole('button', { name: 'Ядра 111' }).click();
        await expect.poll(() => new URL(scrollRun.page.url()).hash).toMatch(/^#rs-111/);
      });

      // Lock test 2: Scrolled to #cores and #raid-tips
      for (const anchorId of ['cores', 'raid-tips'] as const) {
        await scrollRun.page.evaluate((id) => {
          const el = document.getElementById(id);
          if (el) {
            window.scrollTo({
              top: el.getBoundingClientRect().top + window.scrollY - 64,
              behavior: 'instant' as ScrollBehavior,
            });
          }
        }, anchorId);

        await assertSectionPinnedAfterAction(anchorId, 'RS->SA', async () => {
          await navSpecGroup.getByRole('button', { name: /Путь Отрешения \(SA\)/ }).click();
          await expect(scrollRun.page.locator('html')).toHaveAttribute('data-spec', 'eo');
        });
        await assertSectionPinnedAfterAction(anchorId, '111->333', async () => {
          await navCoreGroup.getByRole('button', { name: 'Ядра 333' }).click();
          await expect.poll(() => new URL(scrollRun.page.url()).hash).toMatch(/^#eo-333/);
        });
        await assertSectionPinnedAfterAction(anchorId, 'SA->RS', async () => {
          await navSpecGroup.getByRole('button', { name: /Воплощение Силы \(RS\)/ }).click();
          await expect(scrollRun.page.locator('html')).toHaveAttribute('data-spec', 'rs');
        });
        await assertSectionPinnedAfterAction(anchorId, '333->111', async () => {
          await navCoreGroup.getByRole('button', { name: 'Ядра 111' }).click();
          await expect.poll(() => new URL(scrollRun.page.url()).hash).toMatch(/^#rs-111/);
        });
      }

      // 4b. #10 Navbar & Footer Links MUST NOT Reset #eo-333 to RS-111!
      await navSpecGroup.getByRole('button', { name: /Путь Отрешения \(SA\)/ }).click();
      await navCoreGroup.getByRole('button', { name: 'Ядра 333' }).click();
      await expect(scrollRun.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect(scrollRun.page.locator('#build-sheet-heading')).toContainText(
        'Путь Отрешения — 333',
      );

      const navLinks = [
        { label: 'Сборка', sectionId: 'skills' },
        { label: 'Ядра', sectionId: 'cores' },
        { label: 'Ротации', sectionId: 'rotations' },
        { label: 'Рейды', sectionId: 'raid-tips' },
      ] as const;

      for (const link of navLinks) {
        await scrollRun.page
          .locator('header nav')
          .getByRole('link', { name: link.label, exact: true })
          .click();
        await expect(
          scrollRun.page.locator('html'),
          `[Navbar "${link.label}"] must preserve data-spec="eo"`,
        ).toHaveAttribute('data-spec', 'eo');
        await expect
          .poll(
            () => new URL(scrollRun.page.url()).hash,
            `[Navbar "${link.label}"] URL hash must stay under #eo-333`,
          )
          .toBe(`#eo-333/${link.sectionId}`);
        await expect(
          scrollRun.page.locator('#build-sheet-heading'),
          `[Navbar "${link.label}"] active build must stay Путь Отрешения — 333`,
        ).toContainText('Путь Отрешения — 333');
      }

      // Also verify Footer section links preserve #eo-333
      for (const link of navLinks) {
        await scrollRun.page
          .locator('footer nav')
          .getByRole('link', { name: link.label, exact: true })
          .click();
        await expect(scrollRun.page.locator('html')).toHaveAttribute('data-spec', 'eo');
        await expect
          .poll(() => new URL(scrollRun.page.url()).hash)
          .toBe(`#eo-333/${link.sectionId}`);
        await expect(scrollRun.page.locator('#build-sheet-heading')).toContainText(
          'Путь Отрешения — 333',
        );
      }

      scrollRun.collectors.assertClean('scroll-lock-and-nav-preserve');
    } finally {
      await scrollRun.context.close();
    }

    // 4c. Legacy #rs-base / #eo-base redirects remain intact
    for (const legacy of [
      { hash: '#rs-base', expectedSpec: 'rs', expectedHash: '#rs-111' },
      { hash: '#eo-base', expectedSpec: 'eo', expectedHash: '#eo-111' },
    ] as const) {
      const run = await openIsolatedContext(browser, { width: 1280, height: 800 });
      try {
        await run.page.goto(`${BASE_URL}/${legacy.hash}`, { waitUntil: 'networkidle' });
        await waitForStableApp(run.page);
        await expect(run.page.locator('html')).toHaveAttribute('data-spec', legacy.expectedSpec);
        await expect.poll(() => new URL(run.page.url()).hash).toBe(legacy.expectedHash);
        run.collectors.assertClean(`legacy-${legacy.hash}`);
      } finally {
        await run.context.close();
      }
    }

    // 4d. Mobile drawer check: interactive RS/SA + 111/222/333 + nav links preserve #eo-222
    const mob = await openIsolatedContext(browser, { width: 375, height: 812, hasTouch: true });
    try {
      await mob.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(mob.page);

      await mob.page.getByRole('button', { name: 'Открыть меню навигации' }).click();
      const mobileNav = mob.page.locator('#mobile-guide-nav');
      await expect(mobileNav).toBeVisible();
      await expect(mobileNav.getByRole('button', { name: /RU\+EN|английских/i })).toHaveCount(0);
      await expect(mobileNav.getByRole('link', { name: /Калькулятор/i })).toHaveCount(0);

      await mobileNav.getByRole('button', { name: /Путь Отрешения \(SA\)/ }).click();
      await mobileNav.getByRole('button', { name: 'Ядра 222' }).click();
      await expect(mob.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => new URL(mob.page.url()).hash).toBe('#eo-222');

      await mobileNav.getByRole('link', { name: 'Ротации', exact: true }).click();
      await expect(mobileNav).toBeHidden();
      await expect(mob.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => new URL(mob.page.url()).hash).toBe('#eo-222/rotations');

      mob.collectors.assertClean('mobile-drawer');
    } finally {
      await mob.context.close();
    }
  });

  test('5. Interactive Build Sheet (T4 Polish Lines, Engravings, 2x4 Skills, Ark Thresholds, Core Comparison Matrix & Raid Tips Filters)', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      const skillsSection = page.locator('#skills');

      // T4 Accessories show ONLY polish lines, ZERO combat stats
      const statsPanel = skillsSection.locator('.anikka-panel').filter({
        has: page.getByRole('heading', { name: 'Характеристики и бижутерия', exact: true }),
      });
      await expect(statsPanel).toContainText('Экспансия 140 оч.');
      await expect(statsPanel).toContainText('Линии бижутерии Т4');
      await expect(statsPanel).toContainText('без боевых характеристик');

      const accCheck = await statsPanel.evaluate((panel) => {
        const dts = Array.from(panel.querySelectorAll('dl dt'));
        const map: Record<string, string> = {};
        for (const dt of dts) {
          map[dt.textContent?.trim() ?? ''] = dt.nextElementSibling?.textContent?.trim() ?? '';
        }
        return map;
      });
      expect(accCheck['Ожерелье']).toMatch(/Урон по врагам/i);
      expect(accCheck['Серьги']).toMatch(/Сила оружия/i);
      expect(accCheck['Кольца']).toMatch(/(Шанс крит|Крит\. урон)/i);
      for (const slot of ['Ожерелье', 'Серьги', 'Кольца'] as const) {
        expect(accCheck[slot], `T4 ${slot} must NOT contain combat stats`).not.toMatch(
          /Мастерств|Смертоносност|Сноровк/i,
        );
      }

      // Breakpoints disclosure + Escape
      const bpBtn = skillsSection.getByRole('button', { name: /Пороги и браслет/ });
      await bpBtn.click();
      await expect(bpBtn).toHaveAttribute('aria-expanded', 'true');
      await expect(
        skillsSection.getByRole('region', { name: 'Ключевые пороги характеристик и браслета' }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(bpBtn).toHaveAttribute('aria-expanded', 'false');

      // Engraving details + Escape
      const engravingPanel = skillsSection.locator('.anikka-panel').filter({
        has: page.getByRole('heading', { name: 'Гравировки', exact: true }),
      });
      const firstEngBtn = engravingPanel.locator('ul button[aria-expanded]').first();
      await firstEngBtn.click();
      await expect(
        engravingPanel.getByRole('region', { name: /^Подробности гравировки/ }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(firstEngBtn).toHaveAttribute('aria-expanded', 'false');

      // 2x4 skills grid, filter pills & Skill Inspector
      await expect(skillsSection.locator('article[role="button"]')).toHaveCount(8);
      await skillsSection.getByRole('button', { name: /^Контратака/ }).click();
      const filteredCount = await skillsSection.locator('article[role="button"]').count();
      expect(filteredCount).toBeGreaterThanOrEqual(1);
      expect(filteredCount).toBeLessThan(8);
      await skillsSection.getByRole('button', { name: /^Все/ }).click();
      await expect(skillsSection.locator('article[role="button"]')).toHaveCount(8);

      const firstSkillRow = skillsSection.locator('article[role="button"]').first();
      await firstSkillRow.click();
      await expect(
        skillsSection.getByRole('region', { name: /^Подробности умения/ }),
      ).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(firstSkillRow).toHaveAttribute('aria-expanded', 'false');

      // Ark Grid threshold buttons: strictly "оч.", zero "10P/14P/17P"
      const arkGrid = page.locator('#ark-grid');
      await arkGrid.locator('ul button[aria-expanded]').first().click();
      const thresholdGroup = arkGrid.getByRole('group', { name: 'Пороги очков Рунитов' });
      await expect(thresholdGroup).toBeVisible();
      const thresholdLabels = (await thresholdGroup.getByRole('button').allInnerTexts()).join(' ');
      expect(thresholdLabels).toContain('10 оч.');
      expect(thresholdLabels).toContain('14 оч.');
      expect(thresholdLabels).toContain('17 оч.');
      expect(thresholdLabels).not.toMatch(/\b(10|14|17|18|20)P\b/);
      await page.keyboard.press('Escape');

      // CoreComparisonMatrix natural RU labels + 3 -> 6 scope toggle
      const matrix = page.locator('#cores');
      await matrix.scrollIntoViewIfNeeded();
      await expect(matrix.locator('article')).toHaveCount(3);
      const matrixText = await matrix.innerText();
      for (const label of [
        'Взрывной урон',
        'Ровный урон',
        'Сложность',
        'Требования к бою',
        'Мобильность',
        'Помощь рейду',
      ]) {
        expect(matrixText, `CoreComparisonMatrix missing natural RU metric "${label}"`).toContain(
          label,
        );
      }
      await matrix.getByRole('tab', { name: 'Все 6 сборок' }).click();
      await expect(matrix.locator('article')).toHaveCount(6);

      // RaidTipsSection category filters + inline skill icon chips
      const tips = page.locator('#raid-tips');
      await tips.scrollIntoViewIfNeeded();
      const allTipsCount = await tips.locator('article').count();
      expect(allTipsCount).toBeGreaterThanOrEqual(4);
      const filterBar = tips.getByRole('group', {
        name: 'Фильтр рейдовых советов по категории',
      });
      await filterBar.getByRole('button', { name: /^Ошибки/ }).click();
      const mistakesCount = await tips.locator('article').count();
      expect(mistakesCount).toBeGreaterThanOrEqual(1);
      expect(mistakesCount).toBeLessThan(allTipsCount);
      await filterBar.getByRole('button', { name: /^Все/ }).click();
      await expect(tips.locator('article')).toHaveCount(allTipsCount);

      // Focus an inline skill chip in RaidTips to confirm accessible label & tooltip
      const firstSkillChip = tips.locator('[role="img"][title]').first();
      await expect(firstSkillChip).toBeVisible();
      const chipLabel = await firstSkillChip.getAttribute('aria-label');
      expect(chipLabel && chipLabel.length > 2, 'RaidTip inline skill chip needs Russian aria-label').toBe(
        true,
      );

      collectors.assertClean('interactive-build-sheet-matrix-tips');
    } finally {
      await context.close();
    }
  });

  test('6. Zero horizontal overflow & responsive layout across 320/375/768/1280/1440/1920px in RS and SA', async ({
    browser,
  }) => {
    const viewports = [
      { name: '320px', width: 320, height: 640, hasTouch: true },
      { name: '375px', width: 375, height: 812, hasTouch: true },
      { name: '768px', width: 768, height: 1024, hasTouch: true },
      { name: '1280px', width: 1280, height: 800, hasTouch: false },
      { name: '1440px', width: 1440, height: 900, hasTouch: false },
      { name: '1920px', width: 1920, height: 1080, hasTouch: false },
    ] as const;

    for (const spec of ['rs', 'eo'] as const) {
      for (const vp of viewports) {
        const { context, page, collectors } = await openIsolatedContext(browser, vp);
        try {
          await page.goto(`${BASE_URL}/#${spec}-111`, { waitUntil: 'networkidle' });
          await expect(page.locator('html')).toHaveAttribute('data-spec', spec);
          await waitForStableApp(page);

          const layout = await page.evaluate(() => {
            const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
            const scrollWidth = document.documentElement.scrollWidth;
            const innerWidth = window.innerWidth;

            const h1Rect = document.querySelector('h1')?.getBoundingClientRect();
            const stanceListRect = document
              .querySelector('[aria-label="Выбор классовой стойки Ки-мастера"]')
              ?.getBoundingClientRect();

            const wrappedDesktopNav = Array.from(
              document.querySelectorAll('header nav a, header button'),
            )
              .filter((el) => {
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return false;
                const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
                return r.height > lh * 1.9;
              })
              .map((el) => el.textContent?.trim() ?? '');

            const buildSection = document.querySelector('#skills');
            const sectionWidth = buildSection?.getBoundingClientRect().width ?? 0;

            return {
              overflow,
              scrollWidth,
              innerWidth,
              h1Bottom: h1Rect?.bottom ?? 0,
              stanceBottom: stanceListRect?.bottom ?? 0,
              wrappedDesktopNav,
              sectionWidth,
            };
          });

          expect(
            layout.overflow,
            `[${spec}/${vp.name}] Horizontal overflow: scrollWidth=${layout.scrollWidth} > innerWidth=${layout.innerWidth}`,
          ).toBe(false);

          if (vp.width >= 1280) {
            expect(
              layout.wrappedDesktopNav,
              `[${spec}/${vp.name}] Wrapped desktop header controls`,
            ).toEqual([]);
          }

          if (vp.width === 1280) {
            expect(layout.h1Bottom, `[${spec}/1280px] h1 crosses 1280x800 fold`).toBeLessThanOrEqual(
              800,
            );
            expect(
              layout.stanceBottom,
              `[${spec}/1280px] stance switcher crosses 1280x800 fold`,
            ).toBeLessThanOrEqual(800);
          }

          if (vp.width === 1920) {
            expect(
              layout.sectionWidth,
              `[${spec}/1920px] container exceeded ultrawide cap`,
            ).toBeLessThanOrEqual(1520);
          }

          collectors.assertClean(`${spec}/${vp.name}`);
        } finally {
          await context.close();
        }
      }
    }
  });

  test('7. Hallmark runtime DOM audit (no blur/text-clip/pure #000/#fff, zero duplicate dividers, active nav, contrast, fonts, focus ring)', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);
      await revealAndLoadAllImages(page);

      const measureSpecAudit = async () =>
        page.evaluate(() => {
          const canvas = document.createElement('canvas');
          canvas.width = 1;
          canvas.height = 1;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });

          const toRgba = (cssColor: string): [number, number, number, number] => {
            if (!ctx || !cssColor) return [0, 0, 0, 0];
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = cssColor;
            ctx.fillRect(0, 0, 1, 1);
            const d = ctx.getImageData(0, 0, 1, 1).data;
            return [d[0], d[1], d[2], d[3]];
          };

          const relLum = ([r, g, b]: [number, number, number, number]) => {
            const c = [r, g, b].map((v) => {
              const s = v / 255;
              return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
            });
            return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
          };

          const contrastRatio = (c1: string, c2: string) => {
            const l1 = relLum(toRgba(c1));
            const l2 = relLum(toRgba(c2));
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
          };

          const html = document.documentElement;
          const styles = getComputedStyle(html);
          const lang = html.getAttribute('lang');
          const h1Count = document.querySelectorAll('h1').length;
          const activeNavText =
            document.querySelector('header nav a[aria-current="location"]')?.textContent?.trim() ??
            '';
          const landmarks = {
            header: Boolean(document.querySelector('header')),
            nav: Boolean(document.querySelector('nav')),
            main: Boolean(document.querySelector('main#main')),
            footer: Boolean(document.querySelector('footer')),
            skipLink: Boolean(document.querySelector('a.skip-link[href="#main"]')),
          };

          const paper = styles.getPropertyValue('--color-paper').trim();
          const paper2 = styles.getPropertyValue('--color-paper-2').trim();
          const ink = styles.getPropertyValue('--color-ink').trim();
          const ink2 = styles.getPropertyValue('--color-ink-2').trim();
          const muted = styles.getPropertyValue('--color-muted').trim();
          const accent = styles.getPropertyValue('--color-accent').trim();
          const accentInk = styles.getPropertyValue('--color-accent-ink').trim();

          const contrast = {
            inkOnPaper: Number(contrastRatio(ink, paper).toFixed(2)),
            ink2OnPaper2: Number(contrastRatio(ink2, paper2).toFixed(2)),
            mutedOnPaper: Number(contrastRatio(muted, paper).toFixed(2)),
            accentInkOnAccent: Number(contrastRatio(accentInk, accent).toFixed(2)),
          };

          const blurViolations: string[] = [];
          const clipTextViolations: string[] = [];
          const pureBlackWhiteViolations: string[] = [];

          for (const el of Array.from(document.querySelectorAll('*'))) {
            const st = getComputedStyle(el);
            const bf = st.backdropFilter || '';
            if (bf && bf !== 'none' && /blur/i.test(bf)) {
              blurViolations.push(`${el.tagName}.${el.className}: ${bf}`);
            }
            const bgClip = st.backgroundClip || st.webkitBackgroundClip || '';
            if (bgClip === 'text') {
              clipTextViolations.push(`${el.tagName}.${el.className}`);
            }
            const [cr, cg, cb, ca] = toRgba(st.color);
            if (ca === 255 && cr === 255 && cg === 255 && cb === 255) {
              pureBlackWhiteViolations.push(`${el.tagName}: pure #fff text`);
            }
            const [br, bg, bb, ba] = toRgba(st.backgroundColor);
            if (ba === 255 && br === 0 && bg === 0 && bb === 0) {
              pureBlackWhiteViolations.push(`${el.tagName}: pure #000 bg`);
            }
          }

          const loadedFonts = Array.from(document.fonts)
            .filter((f) => f.status === 'loaded')
            .map((f) => f.family.replace(/^["']|["']$/g, ''));

          const dividers = Array.from(document.querySelectorAll('.anikka-divider')).map((el) =>
            Math.round(el.getBoundingClientRect().top),
          );
          const stackedDividers: Array<[number, number]> = [];
          for (let i = 1; i < dividers.length; i += 1) {
            if (Math.abs(dividers[i] - dividers[i - 1]) < 120) {
              stackedDividers.push([dividers[i - 1], dividers[i]]);
            }
          }

          const skillFilterRows = new Set(
            Array.from(
              document.querySelectorAll('[aria-label="Фильтр умений по назначению"] button'),
            ).map((el) => Math.round(el.getBoundingClientRect().top / 12)),
          ).size;
          const tipFilterRows = new Set(
            Array.from(
              document.querySelectorAll(
                '[aria-label="Фильтр рейдовых советов по категории"] button',
              ),
            ).map((el) => Math.round(el.getBoundingClientRect().top / 12)),
          ).size;

          return {
            lang,
            h1Count,
            activeNavText,
            landmarks,
            accent,
            paper,
            contrast,
            blurViolations,
            clipTextViolations,
            pureBlackWhiteViolations,
            loadedFonts: Array.from(new Set(loadedFonts)),
            stackedDividers,
            skillFilterRows,
            tipFilterRows,
          };
        });

      const rsAudit = await measureSpecAudit();
      expect(rsAudit.lang).toBe('ru');
      expect(rsAudit.h1Count).toBe(1);
      expect(rsAudit.activeNavText).toBe('Сборка');
      expect(rsAudit.landmarks).toEqual({
        header: true,
        nav: true,
        main: true,
        footer: true,
        skipLink: true,
      });
      expect(rsAudit.blurViolations, 'Hallmark: backdrop-filter blur').toEqual([]);
      expect(rsAudit.clipTextViolations, 'Hallmark: background-clip: text').toEqual([]);
      expect(rsAudit.pureBlackWhiteViolations, 'Hallmark Gate 7a/7b: pure #000/#fff').toEqual([]);
      expect(rsAudit.stackedDividers, 'Duplicate consecutive .anikka-divider').toEqual([]);
      expect(rsAudit.skillFilterRows, 'Skills filter pills should sit on 1 row').toBe(1);
      expect(rsAudit.tipFilterRows, 'RaidTips filter pills should sit on 1 row').toBe(1);

      expect(rsAudit.contrast.inkOnPaper).toBeGreaterThanOrEqual(7);
      expect(rsAudit.contrast.ink2OnPaper2).toBeGreaterThanOrEqual(4.5);
      expect(rsAudit.contrast.mutedOnPaper).toBeGreaterThanOrEqual(4.5);
      expect(rsAudit.contrast.accentInkOnAccent).toBeGreaterThanOrEqual(4.5);

      if (!ALLOW_OFFLINE_FONTS) {
        expect(rsAudit.loadedFonts).toEqual(
          expect.arrayContaining(['Alegreya', 'Golos Text', 'JetBrains Mono']),
        );
      }

      // Switch to SA (eo) via Navbar switcher and verify dynamic token switch + contrast
      await page
        .locator('header')
        .getByRole('button', { name: /Путь Отрешения \(SA\)/ })
        .click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');
      const eoAudit = await measureSpecAudit();

      expect(eoAudit.accent).not.toBe(rsAudit.accent);
      expect(eoAudit.paper).not.toBe(rsAudit.paper);
      expect(eoAudit.contrast.inkOnPaper).toBeGreaterThanOrEqual(7);
      expect(eoAudit.contrast.ink2OnPaper2).toBeGreaterThanOrEqual(4.5);
      expect(eoAudit.contrast.mutedOnPaper).toBeGreaterThanOrEqual(4.5);
      expect(eoAudit.contrast.accentInkOnAccent).toBeGreaterThanOrEqual(4.5);

      // Keyboard Tab focus-visible outline check
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      const focusCheck = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active) return null;
        const st = getComputedStyle(active);
        return {
          tag: active.tagName,
          outlineStyle: st.outlineStyle,
          outlineWidth: parseFloat(st.outlineWidth) || 0,
        };
      });
      expect(focusCheck).not.toBeNull();
      expect(focusCheck?.outlineStyle).not.toBe('none');
      expect(focusCheck?.outlineWidth ?? 0).toBeGreaterThanOrEqual(2);

      collectors.assertClean('hallmark-runtime-audit');
    } finally {
      await context.close();
    }
  });

  test('8. Visual Screenshot Capture for v4 QA Review (1920x1080 FullHD, 1280x800 & 375x812)', async ({
    browser,
  }) => {
    test.skip(!SCREENSHOT_DIR, 'Set SCREENSHOT_DIR to capture visual verification screenshots');
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    if (EXTRA_SCREENSHOT_DIR) {
      fs.mkdirSync(EXTRA_SCREENSHOT_DIR, { recursive: true });
    }

    // 1. RS 111 FullHD 1920x1080 single-screen main build fit
    const rsFullHd = await openIsolatedContext(browser, { width: 1920, height: 1080 });
    try {
      await rsFullHd.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(rsFullHd.page);
      await revealAndLoadAllImages(rsFullHd.page);
      await rsFullHd.page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
      );
      await waitForStableApp(rsFullHd.page);
      await rsFullHd.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v4-rs-fullhd-1920x1080.png'),
        fullPage: false,
      });
      rsFullHd.collectors.assertClean('screenshot-rs-fullhd');
    } finally {
      await rsFullHd.context.close();
    }

    // 2. SA 333 FullHD 1920x1080 single-screen main build fit (Ancient icons & Mokitoki names)
    const eoFullHd = await openIsolatedContext(browser, { width: 1920, height: 1080 });
    try {
      await eoFullHd.page.goto(`${BASE_URL}/#eo-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(eoFullHd.page);
      await revealAndLoadAllImages(eoFullHd.page);
      await eoFullHd.page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
      );
      await waitForStableApp(eoFullHd.page);
      await eoFullHd.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v4-eo-fullhd-1920x1080.png'),
        fullPage: false,
      });
      eoFullHd.collectors.assertClean('screenshot-eo-fullhd');
    } finally {
      await eoFullHd.context.close();
    }

    // 3. Upgraded Raid Rotations Studio (1280x800, phase-grouped Cast Sequence, +1 Adrenaline, Предназначение)
    const rotRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await rotRun.page.goto(`${BASE_URL}/#rs-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(rotRun.page);
      await revealAndLoadAllImages(rotRun.page);

      const castGroup = rotRun.page
        .locator('#rotation-timeline')
        .getByRole('group', {
          name: 'Выбор шага ротации со стаками Адреналина и Предназначением',
        });
      await castGroup.locator('button').nth(6).click();

      await rotRun.page.evaluate(() => {
        const el = document.getElementById('rotations-heading');
        if (el) {
          const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 64);
          window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
        }
      });
      await waitForStableApp(rotRun.page);
      await rotRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v4-rotations-1280x800.png'),
        fullPage: false,
      });

      if (EXTRA_SCREENSHOT_DIR) {
        // Also capture the lower timeline + synchronized Step Inspector for complete visual QA
        await rotRun.page.evaluate(() => {
          const track = document.querySelector('[role="region"][aria-label*="Шкала ротации"]');
          if (track) {
            const top = Math.max(0, track.getBoundingClientRect().top + window.scrollY - 120);
            window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
          }
        });
        await waitForStableApp(rotRun.page);
        await rotRun.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'v4-rotations-timeline-inspector-1280x800.png'),
          fullPage: false,
        });
      }

      rotRun.collectors.assertClean('screenshot-rotations');
    } finally {
      await rotRun.context.close();
    }

    // 4. Raid Tips with inline skill icons + Core Comparison Matrix check (1280x800)
    const tipsRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await tipsRun.page.goto(`${BASE_URL}/#eo-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(tipsRun.page);
      await revealAndLoadAllImages(tipsRun.page);

      await tipsRun.page.evaluate(() => {
        const el = document.getElementById('raid-tips-heading');
        if (el) {
          const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 64);
          window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
        }
      });
      await waitForStableApp(tipsRun.page);
      await tipsRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v4-raid-tips-1280x800.png'),
        fullPage: false,
      });

      if (EXTRA_SCREENSHOT_DIR) {
        await tipsRun.page.evaluate(() => {
          const el = document.getElementById('cores-heading');
          if (el) {
            const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 64);
            window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
          }
        });
        await waitForStableApp(tipsRun.page);
        await tipsRun.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'v4-cores-matrix-1280x800.png'),
          fullPage: false,
        });
      }

      tipsRun.collectors.assertClean('screenshot-raid-tips');
    } finally {
      await tipsRun.context.close();
    }

    // 5. Mobile 375x812 responsive check
    const mobRun = await openIsolatedContext(browser, {
      width: 375,
      height: 812,
      hasTouch: true,
    });
    try {
      await mobRun.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(mobRun.page);
      await revealAndLoadAllImages(mobRun.page);

      await mobRun.page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
      );
      await waitForStableApp(mobRun.page);
      await mobRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v4-mobile-375x812.png'),
        fullPage: false,
      });

      mobRun.collectors.assertClean('screenshot-mobile');
    } finally {
      await mobRun.context.close();
    }
  });
});
