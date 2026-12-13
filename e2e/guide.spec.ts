import fs from 'node:fs';
import path from 'node:path';
import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';

const BASE_URL = 'http://127.0.0.1:4173';
const ALLOW_OFFLINE_FONTS = process.env.ALLOW_OFFLINE_FONTS === '1';
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || '';
const EXTRA_SCREENSHOT_DIR = process.env.EXTRA_SCREENSHOT_DIR || '';
const V10_SCREENSHOT_PATH = process.env.V10_SCREENSHOT_PATH || '';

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

/**
 * Waits until smooth/programmatic scroll settles (scrollY stable for 4 consecutive frames).
 */
async function waitForScrollSettle(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let lastY = window.scrollY;
        let stableFrames = 0;
        const deadline = performance.now() + 2500;
        const tick = () => {
          const y = window.scrollY;
          if (Math.abs(y - lastY) < 0.5) {
            stableFrames += 1;
          } else {
            stableFrames = 0;
            lastY = y;
          }
          if (stableFrames >= 4 || performance.now() >= deadline) {
            resolve(Math.round(y));
          } else {
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
      }),
  );
}

async function openIsolatedContext(
  browser: Browser,
  options: {
    width: number;
    height: number;
    hasTouch?: boolean;
    reducedMotion?: 'reduce' | 'no-preference';
    grantClipboard?: boolean;
  },
): Promise<{ context: BrowserContext; page: Page; collectors: RuntimeCollectors }> {
  const context = await browser.newContext({
    viewport: { width: options.width, height: options.height },
    hasTouch: options.hasTouch ?? false,
    locale: 'ru-RU',
    reducedMotion: options.reducedMotion ?? 'reduce',
    permissions: options.grantClipboard ? ['clipboard-read', 'clipboard-write'] : [],
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  const collectors = attachZeroToleranceCollectors(page);
  return { context, page, collectors };
}

function normalizeSpaces(value: string): string {
  return value.replace(/[\u00A0\u202F]/g, ' ').replace(/\s+/g, ' ').trim();
}

function getPathAndHash(pageUrl: string): string {
  const parsed = new URL(pageUrl);
  return `${parsed.pathname}${parsed.hash}`;
}

const EXPECTED_NAV_LABELS = ['Сборка', 'Ядра', 'Ротации', 'Рейды', 'Пантеон', 'Коды'] as const;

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

const CANONICAL_BUILD_CODES = {
  rs111:
    '048680B01365AC0E2190D3C1B0A636EAF5402B068E3AC6DFEB065EF6B84754233831261BAA307A2BB21F7EBF0443A463005BACE81300D0242386B64C82435893',
  rs222:
    'A843D3A5DA77B4E91C1C56A0519678ED35F1861721892009D423E25D42F7CC5CEDC34FA288B0FFF9F658560646AC6DE1D567F498F086045461A2712E91C98E1F',
  rs333:
    '126613AF3CB18D868B995C7B87DDE1DFA8A7EB60492C153D59A79C65A37B5B5EE268FCE6914A128B009D1D815DCECB142AE1D2FD85868AD46A9B24142A82D6C6',
  sa222WarFlame:
    '7D14B84274C6777734A44CE612D3DF2DE9A98D704889E67374B842FCFBA5D927FA38BBC917580B7EC3AD5FBD3E501E0F21E3F27D4A0C450A9EA73F59D28FD95C',
  sa222Boundless:
    'B986D9C6F5C8BD36F0883DE1FEBAC442894D9A8F5DD71A58D394658D993567F1469E54F6F6A8260A1E1BADC452BED7BB976E870E2887BB37A6EB60374A414D58',
  sa333WarFlame:
    'BD91EAED70FCC006B0E6A2B0D45C9A04375130CC42F6B188D44F9E5ACE41708E3C77D394999E4C4ABD22963DC801DEAD597480D0FE807A0564E3BD6510DF42CF',
  sa333Boundless:
    'B7370B2976DF0B5284DEA27A80040491BF2D10014AD0D7BC220C00B110BF335E76ABFAA28B1F645BBB41B8381AB3C5BE2D3A0CC1C91604F4539BE22B7FF30230',
  pantheon:
    '3499314F31E5F1A454918BA88E96E4AD85B3D0C882DB59E563CE134740719738B0AB8F4B3E8FA78663C522C65590D406BC8281BA81433153CD0E012346FFFA91',
} as const;

const EXTERNAL_RESOURCE_URLS = {
  nexus: 'https://docs.google.com/document/d/13eqpkeGoC35mL3M967SKQr6NvusMch4tLa95UUwyB5s/edit?tab=t.0',
  invenBoard: 'https://www.inven.co.kr/board/lostark/5344',
  invenRs222: 'https://www.inven.co.kr/board/lostark/5344/118731',
  ytSa333: 'https://www.youtube.com/watch?v=xglT0b7ZCyk',
  discordT5Choice:
    'https://discord.com/channels/567277753607651338/968173313111244850/1551164258761314304',
} as const;

const PANTHEON_SPHERE_ICON_FILES = [
  'pantheon-spreading-mist.png',
  'pantheon-blazing-sun.png',
  'pantheon-rhythmic-tide.png',
  'pantheon-energy-release.png',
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

const BANNED_SLANG = ['Мужик', 'Дубина'] as const;

function findLanguageLeaks(text: string): {
  korean: string[];
  chinese: string[];
  english: string[];
  calques: string[];
  slang: string[];
} {
  const korean: string[] = [];
  const chinese: string[] = [];
  const english: string[] = [];
  const calques: string[] = [];
  const slang: string[] = [];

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

  for (const term of BANNED_SLANG) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    for (const match of text.matchAll(regex)) {
      const start = Math.max(0, (match.index ?? 0) - 25);
      const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 25);
      slang.push(`"${match[0]}" in "...${text.slice(start, end).replace(/\s+/g, ' ')}..."`);
    }
  }

  return { korean, chinese, english, calques, slang };
}

test.describe('Lost Ark RU Soulfist v6 Complete E2E, Scroll-Spy, T5 Switcher, Pantheon/Chaos, Codes & Visual QA', () => {
  test('1. All 6 builds: 6-Section Navbar, КШ/КУ, Mokitoki 140/100/70 & 18 Cores + Ancient PNGs, Raid Tip Icons, Zero Broken Assets & Pure RU (0 Banned Slang/Hangul/Hanzi)', async ({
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

        // #1 & #6: Simulators & Calculator completely removed; 6 crisp RU nav links
        await expect(page.locator('#calculator')).toHaveCount(0);
        await expect(page.locator('#hype')).toHaveCount(0);
        await expect(page.locator('header nav a')).toHaveText([...EXPECTED_NAV_LABELS]);
        await expect(
          page.getByRole('button', { name: /Переключить отображение английских терминов|RU\+EN/i }),
        ).toHaveCount(0);

        // #5: NO standalone "Самоцветы Т4 (11 шт.)" section below "Навыки и самоцветы"
        await expect(
          page.locator('#skills h3').filter({ hasText: /^Самоцветы Т4/ }),
        ).toHaveCount(0);

        // #3: Relic Engravings — Адреналин (+20% КШ) vs Моргенштерн (+52% КУ)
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

        // #4: Mokitoki Ark Passive budgets (140/140, 100/101, 70/70)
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

        // Expand interactive disclosures so collapsed copy (including v6 Alt Builds drawer) is audited
        await page.locator('#skills article[role="button"]').first().click();
        await page.locator('#ark-passive ul button[aria-expanded]').first().click();
        await page.locator('#ark-grid ul button[aria-expanded]').first().click();
        const synergyBtn = page
          .locator('#ark-grid')
          .getByRole('button', { name: /Синергия комплекта, плюсы и минусы/ });
        if ((await synergyBtn.getAttribute('aria-expanded')) === 'false') {
          await synergyBtn.click();
        }
        const altBuildsBtn = page
          .locator('#pantheon-chaos')
          .getByRole('button', { name: /Альтернативные варианты рейдовых сборок/ });
        if ((await altBuildsBtn.getAttribute('aria-expanded')) === 'false') {
          await altBuildsBtn.click();
        }

        const audit = await page.evaluate((ancientFiles) => {
          const imgs = Array.from(document.images);
          const broken = imgs
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.getAttribute('src') || img.src);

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

        expect(
          audit.loadedRaidTipIcons,
          `[${item.hash}] RaidTips inline icons/skills/* count`,
        ).toBeGreaterThanOrEqual(15);
        expect(audit.brokenRaidTipIcons, `[${item.hash}] broken RaidTip skill icons`).toEqual([]);
        expect(audit.rawSkillTokens, `[${item.hash}] raw {{skill:...}} tokens in DOM`).toEqual([]);

        // Pure natural Russian + zero Hangul/Hanzi/calques/banned slang ("Мужик", "Дубина")
        const leaks = findLanguageLeaks(`${audit.title}\n${audit.bodyText}`);
        expect(leaks.korean, `[${item.hash}] Korean Hangul leaked`).toEqual([]);
        expect(leaks.chinese, `[${item.hash}] Chinese Hanzi leaked`).toEqual([]);
        expect(leaks.english, `[${item.hash}] English terms leaked`).toEqual([]);
        expect(leaks.calques, `[${item.hash}] AI calques leaked`).toEqual([]);
        expect(leaks.slang, `[${item.hash}] Banned slang (Мужик/Дубина) leaked`).toEqual([]);

        expect(audit.hasHeroArt, `[${item.hash}] hero key art`).toBe(true);
        expect(audit.hasStanceRs, `[${item.hash}] RS stance art`).toBe(true);
        expect(audit.hasStanceEo, `[${item.hash}] SA stance art`).toBe(true);
        expect(audit.broken, `[${item.hash}] broken images across ALL sections`).toEqual([]);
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
          expect(glossaryLeaks.slang, '[glossary] Banned slang').toEqual([]);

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

  test('2. Compact Rotations Studio (v5): No Phase Grid, Strict +1 Adrenaline on all 6 Openers, Zero-Overlap Timeline & Step Inspector', async ({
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

        await expect(
          rotSection,
          `[${item.hash}] "Последовательность умений" phase grid must be completely removed`,
        ).not.toContainText('Последовательность умений');
        await expect(
          timeline.getByRole('group', {
            name: 'Выбор шага ротации со стаками Адреналина и Предназначением',
          }),
        ).toHaveCount(0);

        const timelineRegion = timeline.getByRole('region', { name: /Шкала ротации/ });
        const openerButtons = timelineRegion.locator('button');
        const openerCount = await openerButtons.count();
        expect(openerCount, `[${item.hash}] opener step count`).toBeGreaterThanOrEqual(8);

        const adrMeter = timeline.locator('[role="img"][aria-label^="Стаки Адреналина:"]');
        const adrHeaderRow = adrMeter.locator('..').locator(':scope > div').first();

        let prevStacks = 0;
        let sawSix = false;
        const observedBuildupSequence: number[] = [];

        for (let i = 0; i < openerCount; i += 1) {
          const btn = openerButtons.nth(i);
          await btn.click();

          const ariaLabel = (await btn.getAttribute('aria-label')) ?? '';
          const stackMatch = ariaLabel.match(/Адреналин\s+([0-6])\s+из\s+6/);
          expect(stackMatch, `[${item.hash}] step #${i + 1} missing Adrenaline aria-label`).toBeTruthy();
          const stacks = Number(stackMatch![1]);

          await expect(timeline).toContainText(`Шаг ${i + 1} из ${openerCount}`);
          await expect(adrMeter).toHaveAttribute('aria-label', `Стаки Адреналина: ${stacks} из 6`);

          const headerText = normalizeSpaces(await adrHeaderRow.innerText());
          const hasPlusOneBadge = /\+1\s*[1-6]\s*\/\s*6/.test(headerText);

          const isPureStanceOrZStrike =
            /3-я ступень Силы|Досрочная отмена|Шаг отступника|Касание отступника|Венец отступника/i.test(
              ariaLabel,
            );

          if (isPureStanceOrZStrike) {
            expect(
              stacks,
              `[${item.hash}] step #${i + 1} ("${ariaLabel}") must be +0 Adrenaline (got ${prevStacks} -> ${stacks})`,
            ).toBe(prevStacks);
            expect(
              hasPlusOneBadge,
              `[${item.hash}] Z-stance / Z-strike step #${i + 1} must NOT show +1 badge`,
            ).toBe(false);
          } else if (prevStacks < 6) {
            expect(
              stacks,
              `[${item.hash}] step #${i + 1} ("${ariaLabel}") must increment strictly +1 (${prevStacks} -> ${prevStacks + 1}, got ${stacks})`,
            ).toBe(prevStacks + 1);
            expect(
              hasPlusOneBadge,
              `[${item.hash}] buildup step #${i + 1} (${stacks}/6) should display +1 badge in inspector`,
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

        const scenarioTabs = timeline.getByRole('tablist', { name: 'Сценарии ротации' }).getByRole('tab');
        const scenarioCount = await scenarioTabs.count();
        expect(scenarioCount, `[${item.hash}] must expose >= 2 rotation scenarios`).toBeGreaterThanOrEqual(2);

        for (let s = 0; s < scenarioCount; s += 1) {
          if (s > 0) {
            await scenarioTabs.nth(s).click();
          }
          await expect(rotSection).not.toContainText('Последовательность умений');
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

        await scenarioTabs.nth(0).click();
        if (item.hash === '#rs-333' || item.hash === '#eo-333') {
          await expect(timeline).toContainText('Стаки Адреналина');
          await expect(timeline).toContainText('Предназначение');
          await expect(adrMeter).toBeVisible();

          const playBtn = timeline.getByRole('button', { name: 'Запуск', exact: true });
          await playBtn.click();
          const pauseBtn = timeline.getByRole('button', { name: 'Пауза', exact: true });
          await expect(pauseBtn).toBeVisible();
          await pauseBtn.click();
          await expect(playBtn).toBeVisible();

          await timeline.getByRole('button', { name: 'Сбросить ротацию к началу' }).click();
          await expect(timeline).toContainText(/Шаг 1 из/);
          await timeline.getByRole('button', { name: 'Следующий шаг ротации' }).click();
          await expect(timeline).toContainText(/Шаг 2 из/);

          await timelineRegion.locator('button').nth(6).click();
          await expect(timeline).toContainText(/Шаг 7 из/);

          await timelineRegion.focus();
          await page.keyboard.press('ArrowRight');
          await expect(timeline).toContainText(/Шаг 8 из/);
          await page.keyboard.press('ArrowLeft');
          await expect(timeline).toContainText(/Шаг 7 из/);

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

  test('3. Contextual Build Codes + Authors + Live SA T5 Switcher + FullHD 1920x1080 Fit across ALL 6 builds & BOTH SA T5 variants', async ({
    browser,
  }) => {
    const assertFullHdFit = async (page: Page, label: string) => {
      const fit = await page.evaluate(() => {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        const skillsRect = document.getElementById('skills')?.getBoundingClientRect();
        const arkPassiveRect = document.getElementById('ark-passive')?.getBoundingClientRect();
        const arkGridRect = document.getElementById('ark-grid')?.getBoundingClientRect();
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        return {
          skillsBottom: Math.round(skillsRect?.bottom ?? 0),
          skillsWidth: Math.round(skillsRect?.width ?? 0),
          arkPassiveBottom: Math.round(arkPassiveRect?.bottom ?? 0),
          arkGridBottom: Math.round(arkGridRect?.bottom ?? 0),
          overflow,
        };
      });

      expect(
        fit.skillsBottom,
        `[${label}] #skills bottom=${fit.skillsBottom}px must stay strictly <= 1080px at 1920x1080`,
      ).toBeLessThanOrEqual(1080);
      expect(
        fit.arkPassiveBottom,
        `[${label}] #ark-passive bottom=${fit.arkPassiveBottom}px <= 1080px`,
      ).toBeLessThanOrEqual(1080);
      expect(
        fit.arkGridBottom,
        `[${label}] #ark-grid bottom=${fit.arkGridBottom}px <= 1080px`,
      ).toBeLessThanOrEqual(1080);
      expect(fit.skillsWidth, `[${label}] ultrawide container cap <= 1520px`).toBeLessThanOrEqual(
        1520,
      );
      expect(fit.overflow, `[${label}] zero horizontal overflow at 1920x1080`).toBe(false);
    };

    // 3a. Verify ALL 6 builds + contextual header Build Code / Author / Guide links + FullHD 1920x1080 Fit
    const headerSpecs = [
      {
        hash: '#rs-111',
        spec: 'rs' as const,
        hasT5: false,
        expectedCode: CANONICAL_BUILD_CODES.rs111,
        author: 'LastAzura',
        authorHref:
          'https://discord.com/channels/567277753607651338/968173313111244850/1552228347491131443',
        guideLinkLabel: null,
        guideHref: null,
      },
      {
        hash: '#rs-222',
        spec: 'rs' as const,
        hasT5: false,
        expectedCode: CANONICAL_BUILD_CODES.rs222,
        author: 'xSlowly',
        authorHref:
          'https://discord.com/channels/567277753607651338/968173313111244850/1551474619519737877',
        guideLinkLabel: 'Гайд',
        guideHref: EXTERNAL_RESOURCE_URLS.invenRs222,
      },
      {
        hash: '#rs-333',
        spec: 'rs' as const,
        hasT5: false,
        expectedCode: CANONICAL_BUILD_CODES.rs333,
        author: 'Shab_NiguRaT',
        authorHref:
          'https://discord.com/channels/567277753607651338/968173313111244850/1550753061876531271',
        guideLinkLabel: null,
        guideHref: null,
      },
      {
        hash: '#eo-111',
        spec: 'eo' as const,
        hasT5: false,
        expectedCode: null,
        author: null,
        authorHref: null,
        guideLinkLabel: null,
        guideHref: null,
      },
      {
        hash: '#eo-222',
        spec: 'eo' as const,
        hasT5: true,
        expectedCode: CANONICAL_BUILD_CODES.sa222WarFlame,
        boundlessCode: CANONICAL_BUILD_CODES.sa222Boundless,
        author: 'MoloX',
        authorHref:
          'https://discord.com/channels/567277753607651338/968173313111244850/1550046754102059008',
        guideLinkLabel: 'Выбор Т5',
        guideHref: EXTERNAL_RESOURCE_URLS.discordT5Choice,
      },
      {
        hash: '#eo-333',
        spec: 'eo' as const,
        hasT5: true,
        expectedCode: CANONICAL_BUILD_CODES.sa333WarFlame,
        boundlessCode: CANONICAL_BUILD_CODES.sa333Boundless,
        author: 'xSlowly',
        authorHref:
          'https://discord.com/channels/567277753607651338/968173313111244850/1549808172720594944',
        boundlessAuthorHref:
          'https://discord.com/channels/567277753607651338/968173313111244850/1552351785694531654',
        guideLinkLabel: 'Видео',
        guideHref: EXTERNAL_RESOURCE_URLS.ytSa333,
      },
    ] as const;

    for (const item of headerSpecs) {
      const { context, page, collectors } = await openIsolatedContext(browser, {
        width: 1920,
        height: 1080,
        grantClipboard: true,
      });

      try {
        await page.goto(`${BASE_URL}/${item.hash}`, { waitUntil: 'networkidle' });
        await expect(page.locator('html')).toHaveAttribute('data-spec', item.spec);
        await waitForStableApp(page);
        await revealAndLoadAllImages(page);

        await assertFullHdFit(page, `${item.hash}-default`);

        const skillsHeader = page.locator('#skills > div').first();

        if (item.expectedCode === null) {
          // SA 111: "Код не публикуется" badge, zero copy button
          await expect(skillsHeader).toContainText('Код не публикуется');
          await expect(
            skillsHeader.getByRole('button', { name: /Копировать код/ }),
          ).toHaveCount(0);
        } else {
          // Copy active build code and verify exact clipboard contents + Скопировано state
          const copyBtn = skillsHeader.getByRole('button', { name: /Копировать код сборки/ });
          await expect(copyBtn).toBeVisible();
          await expect(copyBtn).toContainText('Копировать код');
          await copyBtn.click();
          await expect(copyBtn).toContainText('Скопировано');
          const copiedText = await page.evaluate(() => navigator.clipboard.readText());
          expect(copiedText, `[${item.hash}] clipboard code mismatch`).toBe(item.expectedCode);

          // Verify Discord author link
          const authorLink = skillsHeader.getByRole('link', {
            name: new RegExp(`Автор:\\s*${item.author}`),
          });
          await expect(authorLink).toBeVisible();
          await expect(authorLink).toHaveAttribute('href', item.authorHref);
          await expect(authorLink).toHaveAttribute('target', '_blank');

          // Verify contextual guide/video link if applicable
          if (item.guideLinkLabel && item.guideHref) {
            const guideLink = skillsHeader.getByRole('link', {
              name: item.guideLinkLabel,
              exact: true,
            });
            await expect(guideLink).toBeVisible();
            await expect(guideLink).toHaveAttribute('href', item.guideHref);
            await expect(guideLink).toHaveAttribute('target', '_blank');
          }
        }

        // SA 222 & SA 333: Live T5 switcher («Пламя войны» <-> «Безграничная мощь»)
        if (item.hasT5 && 'boundlessCode' in item) {
          const t5Group = skillsHeader.getByRole('group', {
            name: 'Узел Ступени 5 Экспансии',
          });
          const warFlameBtn = t5Group.getByRole('button', { name: 'Пламя войны', exact: true });
          const boundlessBtn = t5Group.getByRole('button', {
            name: 'Безграничная мощь',
            exact: true,
          });
          await expect(warFlameBtn).toHaveAttribute('aria-pressed', 'true');
          await expect(boundlessBtn).toHaveAttribute('aria-pressed', 'false');

          // Toggle to Безграничная мощь and verify FullHD fit, live Ark Passive sync, icon load, 140/140, exact clipboard code & zero scroll jump
          await boundlessBtn.click();
          await expect(boundlessBtn).toHaveAttribute('aria-pressed', 'true');
          await expect(warFlameBtn).toHaveAttribute('aria-pressed', 'false');

          await assertFullHdFit(page, `${item.hash}-boundless-power`);

          const arkPassive = page.locator('#ark-passive');
          await expect(arkPassive).toContainText('Безграничная мощь');
          await expect(arkPassive).toContainText('2/2');
          const arkText = normalizeSpaces(await arkPassive.innerText());
          expect(arkText, `[${item.hash} boundless] Evolution budget must remain 140/140`).toMatch(
            /Экспансия\s*140\s*\/\s*140/,
          );

          // Verify evo-boundless-power.png loaded cleanly with naturalWidth > 0
          const boundlessImgCheck = await page.evaluate(async () => {
            const imgs = Array.from(
              document.querySelectorAll<HTMLImageElement>('#ark-passive img'),
            );
            const target = imgs.find((img) => img.src.includes('evo-boundless-power.png'));
            if (!target) return { found: false, complete: false, naturalWidth: 0 };
            if (!target.complete) {
              await new Promise<void>((resolve) => {
                target.addEventListener('load', () => resolve(), { once: true });
                target.addEventListener('error', () => resolve(), { once: true });
                window.setTimeout(resolve, 4000);
              });
            }
            return {
              found: true,
              complete: target.complete,
              naturalWidth: target.naturalWidth,
            };
          });
          expect(boundlessImgCheck.found, `[${item.hash}] evo-boundless-power.png rendered`).toBe(
            true,
          );
          expect(
            boundlessImgCheck.complete && boundlessImgCheck.naturalWidth > 0,
            `[${item.hash}] evo-boundless-power.png naturalWidth > 0 (got ${boundlessImgCheck.naturalWidth})`,
          ).toBe(true);

          // Click copy button for Безграничная мощь and verify exact hex code
          const copyBtn = skillsHeader.getByRole('button', { name: /Копировать код сборки/ });
          await expect(copyBtn).toContainText('Копировать код');
          await copyBtn.click();
          await expect(copyBtn).toContainText('Скопировано');
          const copiedBoundless = await page.evaluate(() => navigator.clipboard.readText());
          expect(copiedBoundless, `[${item.hash} boundless] clipboard hex code`).toBe(
            item.boundlessCode,
          );

          if ('boundlessAuthorHref' in item && item.boundlessAuthorHref) {
            const authorLink = skillsHeader.getByRole('link', {
              name: new RegExp(`Автор:\\s*${item.author}`),
            });
            await expect(authorLink).toHaveAttribute('href', item.boundlessAuthorHref);
          }

          // Expand the live Безграничная мощь node inside #ark-passive and verify official RU copy + guidance
          const boundlessNodeBtn = arkPassive.getByRole('button', {
            name: /Безграничная мощь/,
          });
          await boundlessNodeBtn.click();
          const detailRegion = arkPassive.getByRole('region', {
            name: /Описание узла «Безграничная мощь»/,
          });
          await expect(detailRegion).toBeVisible();
          await expect(detailRegion).toContainText('80,0%');
          await expect(detailRegion).toContainText('Когда брать:');
          await expect(detailRegion).toContainText('Характеристики:');
          await page.keyboard.press('Escape');
          await expect(detailRegion).toBeHidden();

          // Verify toggling T5 while scrolled partway down (with button still visible below the 52px navbar) does NOT jump scroll position!
          const safeScrollY = await warFlameBtn.evaluate((btn) => {
            const absTop = btn.getBoundingClientRect().top + window.scrollY;
            const target = Math.max(40, Math.floor(absTop - 88));
            window.scrollTo({ top: target, behavior: 'instant' as ScrollBehavior });
            return window.scrollY;
          });
          const beforeBox = await warFlameBtn.boundingBox();
          expect(beforeBox && beforeBox.y >= 54, `[${item.hash}] T5 button visible below 52px navbar`).toBe(
            true,
          );
          const beforeToggleY = await page.evaluate(() => window.scrollY);
          expect(beforeToggleY).toBeGreaterThanOrEqual(40);
          await warFlameBtn.click();
          await expect(warFlameBtn).toHaveAttribute('aria-pressed', 'true');
          await page.evaluate(
            () =>
              new Promise<void>((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
              ),
          );
          const afterToggleY = await page.evaluate(() => window.scrollY);
          expect(
            Math.abs(afterToggleY - beforeToggleY),
            `[${item.hash}] T5 toggle scroll jump |${afterToggleY} - ${beforeToggleY}| (safeScrollY=${safeScrollY}) <= 12px`,
          ).toBeLessThanOrEqual(12);
        }

        collectors.assertClean(`fullhd-codes-t5-${item.hash}`);
      } finally {
        await context.close();
      }
    }
  });

  test('4. Bug #2 Deterministic 6-Section Scroll-Spy (#eo-222 Рейды & all 6 sections), Scroll-Lock (#9), Nav Preservation (#10), Legacy Redirects & Mobile Drawer', async ({
    browser,
  }) => {
    // 4a. Exact Bug #2 repro on #eo-222 at 1280x800 with real smooth scrolling (reducedMotion: no-preference)
    const spyRun = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
      reducedMotion: 'no-preference',
    });
    try {
      await spyRun.page.goto(`${BASE_URL}/#eo-222`, { waitUntil: 'networkidle' });
      await expect(spyRun.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await waitForStableApp(spyRun.page);
      await revealAndLoadAllImages(spyRun.page);

      const assertNavSectionActive = async (label: string, sectionId: string) => {
        const expectedPathAndHash =
          sectionId === 'skills' ? '/sa-222/' : `/sa-222/#${sectionId}`;
        const headerNav = spyRun.page.locator('header nav');
        await headerNav.getByRole('link', { name: label, exact: true }).click();

        // Immediate highlight + clean pretty URL update
        await expect(
          headerNav.locator('a[aria-current="location"]'),
          `[#eo-222 click "${label}"] immediate active tab`,
        ).toHaveText([label]);
        await expect
          .poll(() => getPathAndHash(spyRun.page.url()))
          .toBe(expectedPathAndHash);

        // Wait for smooth scroll to settle AND wait past the 850ms navLockRef window
        // (explicit timed check required to test the 850ms navLockRef expiry + unlocked computeActiveSection)
        await waitForScrollSettle(spyRun.page);
        await spyRun.page.evaluate(
          () =>
            new Promise<void>((resolve) => {
              window.setTimeout(() => {
                window.dispatchEvent(new Event('scroll'));
                requestAnimationFrame(() => resolve());
              }, 920);
            }),
        );

        // Unlocked scroll-spy MUST still highlight the exact clicked section (NOT Ротации!)
        await expect(
          headerNav.locator('a[aria-current="location"]'),
          `[#eo-222 settled "${label}"] unlocked scroll-spy must keep "${label}" active`,
        ).toHaveText([label]);
        await expect
          .poll(
            () => getPathAndHash(spyRun.page.url()),
            `[#eo-222 settled "${label}"] URL must remain ${expectedPathAndHash}`,
          )
          .toBe(expectedPathAndHash);
        await expect(spyRun.page.locator('html')).toHaveAttribute('data-spec', 'eo');
        await expect(spyRun.page.locator('#build-sheet-heading')).toContainText(
          'Путь Отрешения — 222',
        );
      };

      // Exact Bug #2 repro FIRST: click Рейды -> must highlight Рейды, NOT Ротации!
      await assertNavSectionActive('Рейды', 'raid-tips');
      await expect(
        spyRun.page.locator('header nav').getByRole('link', { name: 'Ротации', exact: true }),
      ).not.toHaveAttribute('aria-current', 'location');

      // Test all remaining 5 sections cleanly in sequence
      await assertNavSectionActive('Пантеон', 'pantheon-chaos');
      await assertNavSectionActive('Коды', 'codes');
      await assertNavSectionActive('Ротации', 'rotations');
      await assertNavSectionActive('Ядра', 'cores');
      await assertNavSectionActive('Сборка', 'skills');

      spyRun.collectors.assertClean('bug2-scroll-spy-eo222');
    } finally {
      await spyRun.context.close();
    }

    // 4b. #9 Scroll-Lock Verification on #rotations, #cores, #raid-tips, #pantheon-chaos, #codes + #10 Footer/Navbar Preservation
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

      for (const anchorId of ['cores', 'rotations', 'raid-tips', 'pantheon-chaos', 'codes'] as const) {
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
          await expect
            .poll(() => getPathAndHash(scrollRun.page.url()))
            .toBe(`/sa-111/#${anchorId}`);
        });
        await assertSectionPinnedAfterAction(anchorId, '111->333', async () => {
          await navCoreGroup.getByRole('button', { name: 'Ядра 333' }).click();
          await expect
            .poll(() => getPathAndHash(scrollRun.page.url()))
            .toBe(`/sa-333/#${anchorId}`);
        });
        await assertSectionPinnedAfterAction(anchorId, 'SA->RS', async () => {
          await navSpecGroup.getByRole('button', { name: /Воплощение Силы \(RS\)/ }).click();
          await expect(scrollRun.page.locator('html')).toHaveAttribute('data-spec', 'rs');
          await expect
            .poll(() => getPathAndHash(scrollRun.page.url()))
            .toBe(`/rs-333/#${anchorId}`);
        });
        await assertSectionPinnedAfterAction(anchorId, '333->111', async () => {
          await navCoreGroup.getByRole('button', { name: 'Ядра 111' }).click();
          await expect
            .poll(() => getPathAndHash(scrollRun.page.url()))
            .toBe(`/rs-111/#${anchorId}`);
        });
      }

      // Navbar & Footer 6 section links preserve /sa-333/
      await navSpecGroup.getByRole('button', { name: /Путь Отрешения \(SA\)/ }).click();
      await navCoreGroup.getByRole('button', { name: 'Ядра 333' }).click();
      await expect(scrollRun.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect(scrollRun.page.locator('#build-sheet-heading')).toContainText(
        'Путь Отрешения — 333',
      );

      const footerLinks = [
        { label: 'Сборка', sectionId: 'skills' },
        { label: 'Ядра', sectionId: 'cores' },
        { label: 'Ротации', sectionId: 'rotations' },
        { label: 'Рейды', sectionId: 'raid-tips' },
        { label: 'Пантеон и Хаос', sectionId: 'pantheon-chaos' },
        { label: 'Коды и источники', sectionId: 'codes' },
      ] as const;

      for (const link of footerLinks) {
        const expectedFooterUrl =
          link.sectionId === 'skills' ? '/sa-333/' : `/sa-333/#${link.sectionId}`;
        await scrollRun.page
          .locator('footer nav')
          .getByRole('link', { name: link.label, exact: true })
          .click();
        await expect(scrollRun.page.locator('html')).toHaveAttribute('data-spec', 'eo');
        await expect
          .poll(() => getPathAndHash(scrollRun.page.url()))
          .toBe(expectedFooterUrl);
        await expect(scrollRun.page.locator('#build-sheet-heading')).toContainText(
          'Путь Отрешения — 333',
        );
      }

      scrollRun.collectors.assertClean('scroll-lock-and-footer-nav-preserve');
    } finally {
      await scrollRun.context.close();
    }

    // 4c. Legacy bookmarks (#rs-base, #eo-base, #eo-222, /eo-333/) normalize cleanly to pretty URLs
    for (const legacy of [
      { route: '/#rs-base', expectedSpec: 'rs', expectedPathAndHash: '/rs-111/' },
      { route: '/#eo-base', expectedSpec: 'eo', expectedPathAndHash: '/sa-111/' },
      { route: '/#eo-222', expectedSpec: 'eo', expectedPathAndHash: '/sa-222/' },
      { route: '/eo-333/', expectedSpec: 'eo', expectedPathAndHash: '/sa-333/' },
    ] as const) {
      const run = await openIsolatedContext(browser, { width: 1280, height: 800 });
      try {
        await run.page.goto(`${BASE_URL}${legacy.route}`, { waitUntil: 'networkidle' });
        await waitForStableApp(run.page);
        await expect(run.page.locator('html')).toHaveAttribute('data-spec', legacy.expectedSpec);
        await expect
          .poll(() => getPathAndHash(run.page.url()))
          .toBe(legacy.expectedPathAndHash);
        run.collectors.assertClean(`legacy-${legacy.route}`);
      } finally {
        await run.context.close();
      }
    }

    // 4d. Mobile drawer check: all 6 nav links + interactive RS/SA & 111/222/333 preserve /sa-222/
    const mob = await openIsolatedContext(browser, { width: 375, height: 812, hasTouch: true });
    try {
      await mob.page.goto(`${BASE_URL}/#rs-111`, { waitUntil: 'networkidle' });
      await waitForStableApp(mob.page);

      await mob.page.getByRole('button', { name: 'Открыть меню навигации' }).click();
      const mobileNav = mob.page.locator('#mobile-guide-nav');
      await expect(mobileNav).toBeVisible();
      await expect(mobileNav.locator('ul a')).toHaveText([...EXPECTED_NAV_LABELS]);
      await expect(mobileNav.getByRole('button', { name: /RU\+EN|английских/i })).toHaveCount(0);
      await expect(mobileNav.getByRole('link', { name: /Калькулятор/i })).toHaveCount(0);

      await mobileNav.getByRole('button', { name: /Путь Отрешения \(SA\)/ }).click();
      await mobileNav.getByRole('button', { name: 'Ядра 222' }).click();
      await expect(mob.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => getPathAndHash(mob.page.url())).toBe('/sa-222/');

      await mobileNav.getByRole('link', { name: 'Пантеон', exact: true }).click();
      await expect(mobileNav).toBeHidden();
      await expect(mob.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => getPathAndHash(mob.page.url())).toBe('/sa-222/#pantheon-chaos');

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

  test('6. v6 Showcase Sections: #pantheon-chaos (Pantheon Spheres, Chaos 3-1-2/3-3-2/1-3-2 Switcher, Engravings & Alt Drawer) and #codes (5 External Links & 8 Build Codes + Discord Authors)', async ({
    browser,
  }) => {
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
      grantClipboard: true,
    });

    try {
      await page.goto(`${BASE_URL}/#eo-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);
      await revealAndLoadAllImages(page);

      // --- 6a. #pantheon-chaos ---
      const pantheonSection = page.locator('#pantheon-chaos');
      await pantheonSection.scrollIntoViewIfNeeded();
      await expect(pantheonSection.locator('#pantheon-chaos-heading')).toHaveText(
        'Пантеон и Хаос',
      );

      const pantheonCard = pantheonSection.locator('article').first();
      const chaosCard = pantheonSection.locator('article').nth(1);

      await expect(pantheonCard).toContainText('Пантеон героев');
      await expect(chaosCard).toContainText('Хаос и Линия фронта');

      // Pantheon copy code button + exact clipboard hex + xSlowly Discord link
      const pantheonCopyBtn = pantheonCard.getByRole('button', {
        name: /Скопировать код|Скопировано/,
      });
      await expect(pantheonCopyBtn).toContainText('Скопировать код');
      await pantheonCopyBtn.click();
      await expect(pantheonCopyBtn).toContainText('Скопировано');
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        CANONICAL_BUILD_CODES.pantheon,
      );

      const pantheonAuthorLink = pantheonCard.getByRole('link', { name: /Автор:\s*xSlowly/ });
      await expect(pantheonAuthorLink).toHaveAttribute(
        'href',
        'https://discord.com/channels/567277753607651338/968173313111244850/1550040599154139136',
      );
      await expect(pantheonAuthorLink).toHaveAttribute('target', '_blank');

      // Verify all Pantheon skill icons + all 4 pantheon-*.png sphere icons loaded cleanly
      const pantheonImgAudit = await pantheonCard.evaluate((card, sphereFiles) => {
        const skillImgs = Array.from(
          card.querySelectorAll<HTMLImageElement>('img[src*="icons/skills/"]'),
        );
        const loadedSkillImgs = skillImgs.filter((i) => i.complete && i.naturalWidth > 0).length;
        const sphereImgs = Array.from(
          card.querySelectorAll<HTMLImageElement>('img[src*="icons/ark/pantheon-"]'),
        );
        const spheres = sphereFiles.map((file) => {
          const found = sphereImgs.find((i) => i.src.includes(`icons/ark/${file}`));
          return {
            file,
            found: Boolean(found),
            loaded: Boolean(found && found.complete && found.naturalWidth > 0),
          };
        });
        return {
          skillTotal: skillImgs.length,
          loadedSkillImgs,
          spheres,
        };
      }, PANTHEON_SPHERE_ICON_FILES);

      expect(pantheonImgAudit.skillTotal, 'Pantheon 10 skill icons').toBe(10);
      expect(pantheonImgAudit.loadedSkillImgs).toBe(pantheonImgAudit.skillTotal);
      for (const s of pantheonImgAudit.spheres) {
        expect(s.found, `Missing sphere icon ${s.file}`).toBe(true);
        expect(s.loaded, `Broken sphere icon ${s.file}`).toBe(true);
      }

      // Chaos: Interactive 3-1-2 -> 3-3-2 -> 1-3-2 tripod switcher on Печать Двух Начал
      const tripodGroup = chaosCard.getByRole('group', {
        name: 'Варианты триподов Печати Двух Начал',
      });
      const btn312 = tripodGroup.getByRole('button', { name: '3-1-2', exact: true });
      const btn332 = tripodGroup.getByRole('button', { name: '3-3-2', exact: true });
      const btn132 = tripodGroup.getByRole('button', { name: '1-3-2', exact: true });

      await expect(btn312).toHaveAttribute('aria-pressed', 'true');
      await expect(chaosCard).toContainText('Быстрые руки');
      await expect(chaosCard).toContainText('Слабое место');
      await expect(chaosCard).toContainText('Быстрый поток');
      await expect(chaosCard).toContainText('Комьюнити RU');

      await btn332.click();
      await expect(btn332).toHaveAttribute('aria-pressed', 'true');
      await expect(btn312).toHaveAttribute('aria-pressed', 'false');
      await expect(chaosCard).toContainText('Воронка энергий');
      await expect(chaosCard).toContainText('Maxroll');
      await expect(chaosCard.locator('[aria-label="Триподы 3-3-2"]').first()).toBeVisible();

      await btn132.click();
      await expect(btn132).toHaveAttribute('aria-pressed', 'true');
      await expect(btn332).toHaveAttribute('aria-pressed', 'false');
      await expect(chaosCard).toContainText('Закон джунглей');
      await expect(chaosCard).toContainText('Воронка энергий');
      await expect(chaosCard).toContainText('Nexus и Inven');
      await expect(chaosCard.locator('[aria-label="Триподы 1-3-2"]').first()).toBeVisible();

      // Switch back to 3-1-2
      await btn312.click();
      await expect(btn312).toHaveAttribute('aria-pressed', 'true');

      // Chaos: 8 skill icons + 5 engraving icons (Засада, Победная эйфория, Безмятежный дух) + 3 evo node icons
      await expect(chaosCard).toContainText('Засада');
      await expect(chaosCard).toContainText('Победная эйфория');
      await expect(chaosCard).toContainText('Безмятежный дух');

      const chaosImgAudit = await chaosCard.evaluate((card) => {
        const skillImgs = Array.from(
          card.querySelectorAll<HTMLImageElement>('img[src*="icons/skills/"]'),
        );
        const engImgs = Array.from(
          card.querySelectorAll<HTMLImageElement>('img[src*="icons/engravings/"]'),
        );
        const runeImgs = Array.from(
          card.querySelectorAll<HTMLImageElement>('img[src*="icons/runes/"]'),
        );
        const arkImgs = Array.from(
          card.querySelectorAll<HTMLImageElement>('img[src*="icons/ark/"]'),
        );
        const allOk = (list: HTMLImageElement[]) =>
          list.every((img) => img.complete && img.naturalWidth > 0);
        return {
          // 1 flagship + 8 skill strip = 9 skill icons
          skillCount: skillImgs.length,
          skillsOk: allOk(skillImgs),
          engCount: engImgs.length,
          engOk: allOk(engImgs),
          engSrcs: engImgs.map((i) => i.src),
          runeCount: runeImgs.length,
          runesOk: allOk(runeImgs),
          arkCount: arkImgs.length,
          arkOk: allOk(arkImgs),
        };
      });

      expect(chaosImgAudit.skillCount, 'Chaos flagship + 8 skill icons').toBe(9);
      expect(chaosImgAudit.skillsOk, 'All Chaos skill icons loaded').toBe(true);
      expect(chaosImgAudit.engCount, 'Chaos 5 engraving icons').toBe(5);
      expect(chaosImgAudit.engOk, 'All Chaos engraving icons loaded').toBe(true);
      expect(chaosImgAudit.engSrcs.some((s) => s.includes('preemptive-strike'))).toBe(true);
      expect(chaosImgAudit.engSrcs.some((s) => s.includes('contender'))).toBe(true);
      expect(chaosImgAudit.engSrcs.some((s) => s.includes('magick-stream'))).toBe(true);
      expect(chaosImgAudit.runeCount, 'Chaos 8 rune icons').toBe(8);
      expect(chaosImgAudit.runesOk, 'All Chaos rune icons loaded').toBe(true);
      expect(chaosImgAudit.arkCount, 'Chaos 3 evolution icons').toBe(3);
      expect(chaosImgAudit.arkOk, 'All Chaos evolution icons loaded').toBe(true);

      // Collapsible "Альтернативные варианты рейдовых сборок" drawer + Escape close
      const altToggle = pantheonSection.getByRole('button', {
        name: /Альтернативные варианты рейдовых сборок/,
      });
      await expect(altToggle).toHaveAttribute('aria-expanded', 'false');
      await expect(pantheonSection.locator('#alt-builds-drawer')).toHaveCount(0);

      await altToggle.click();
      await expect(altToggle).toHaveAttribute('aria-expanded', 'true');
      const altDrawer = pantheonSection.locator('#alt-builds-drawer');
      await expect(altDrawer).toBeVisible();
      await expect(altDrawer).toContainText('RS 222');
      await expect(altDrawer).toContainText('RS 221');
      await expect(altDrawer).toContainText('SA 333');
      await expect(altDrawer).toContainText('SA 222 / 333');

      await page.keyboard.press('Escape');
      await expect(altToggle).toHaveAttribute('aria-expanded', 'false');
      await expect(pantheonSection.locator('#alt-builds-drawer')).toHaveCount(0);

      // --- 6b. #codes (Коды сборок и источники) ---
      const codesSection = page.locator('#codes');
      await codesSection.scrollIntoViewIfNeeded();
      await expect(codesSection.locator('#codes-heading')).toHaveText('Коды сборок и источники');

      // All 5 external resource links with exact hrefs + target="_blank"
      const expectedResources = [
        { label: 'Nexus', href: EXTERNAL_RESOURCE_URLS.nexus },
        { label: 'Inven', href: EXTERNAL_RESOURCE_URLS.invenBoard },
        { label: 'Гайд RS 222', href: EXTERNAL_RESOURCE_URLS.invenRs222 },
        { label: 'Видео SA 333', href: EXTERNAL_RESOURCE_URLS.ytSa333 },
        { label: 'Выбор Т5 в SA 222', href: EXTERNAL_RESOURCE_URLS.discordT5Choice },
      ] as const;

      for (const res of expectedResources) {
        const link = codesSection.locator(`a[href="${res.href}"]`).first();
        await expect(link, `Missing external resource link "${res.label}"`).toBeVisible();
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', /noopener/);
        await expect(link).toContainText(res.label);
      }

      // Verify all 8 build code copy buttons inside #codes work and copy exact 128-char hex codes
      const copyButtons = codesSection.getByRole('button', { name: /^Скопировать код / });
      await expect(copyButtons, 'All 8 build code copy buttons inside #codes').toHaveCount(8);

      const expectedCodeSet = new Set<string>(Object.values(CANONICAL_BUILD_CODES));
      const seenCopiedCodes = new Set<string>();

      for (let i = 0; i < 8; i += 1) {
        const btn = copyButtons.nth(i);
        await btn.click();
        await expect(btn).toContainText('Скопировано');
        const clip = await page.evaluate(() => navigator.clipboard.readText());
        expect(clip, `Build code #${i + 1} must be 128-char hex`).toMatch(/^[0-9A-F]{128}$/);
        expect(
          expectedCodeSet.has(clip),
          `Build code #${i + 1} (${clip.slice(0, 12)}...) must match canonical registry`,
        ).toBe(true);
        seenCopiedCodes.add(clip);
      }
      expect(seenCopiedCodes.size, 'All 8 unique canonical build codes copied').toBe(8);

      // Verify all 8 Discord author links inside #codes
      const authorLinks = codesSection.locator('a', { hasText: /^Автор:/ });
      await expect(authorLinks).toHaveCount(8);
      for (let i = 0; i < 8; i += 1) {
        const link = authorLinks.nth(i);
        const href = (await link.getAttribute('href')) ?? '';
        expect(href, `Author link #${i + 1} Discord URL`).toMatch(
          /^https:\/\/discord\.com\/channels\/567277753607651338\/968173313111244850\/\d+$/,
        );
        await expect(link).toHaveAttribute('target', '_blank');
      }

      // SA 111 unavailable note rendered in #codes
      await expect(codesSection).toContainText('Для 111 код не публикуется');

      collectors.assertClean('pantheon-chaos-and-codes');
    } finally {
      await context.close();
    }
  });

  test('7. Zero horizontal overflow (320-1920px) & zero wrapped desktop navbar links (1024-1920px) in RS and SA', async ({
    browser,
  }) => {
    const viewports = [
      { name: '320px', width: 320, height: 640, hasTouch: true },
      { name: '375px', width: 375, height: 812, hasTouch: true },
      { name: '768px', width: 768, height: 1024, hasTouch: true },
      { name: '1024px', width: 1024, height: 768, hasTouch: false },
      { name: '1280px', width: 1280, height: 800, hasTouch: false },
      { name: '1440px', width: 1440, height: 900, hasTouch: false },
      { name: '1920px', width: 1920, height: 1080, hasTouch: false },
    ] as const;

    for (const spec of ['rs', 'eo'] as const) {
      for (const vp of viewports) {
        const { context, page, collectors } = await openIsolatedContext(browser, vp);
        try {
          await page.goto(`${BASE_URL}/#${spec}-333`, { waitUntil: 'networkidle' });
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

            const headerEl = document.querySelector('header');
            const headerOverflow = headerEl
              ? headerEl.scrollWidth > headerEl.clientWidth + 1
              : false;

            const buildSection = document.querySelector('#skills');
            const sectionWidth = buildSection?.getBoundingClientRect().width ?? 0;

            return {
              overflow,
              headerOverflow,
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
          expect(layout.headerOverflow, `[${spec}/${vp.name}] Header horizontal overflow`).toBe(
            false,
          );

          if (vp.width >= 1024) {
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

  test('8. Hallmark runtime DOM audit (no blur/text-clip/pure #000/#fff, zero consecutive duplicate dividers, active nav, contrast, fonts, focus ring)', async ({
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
            dividerCount: dividers.length,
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
      expect(rsAudit.dividerCount, 'Expected 5 section dividers across 6 sections').toBe(5);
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

  test('9. Visual Screenshot Capture for v6 QA Review (1920x1080 FullHD, 1280x800 & 375x812)', async ({
    browser,
  }) => {
    test.skip(!SCREENSHOT_DIR, 'Set SCREENSHOT_DIR to capture visual verification screenshots');
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    if (EXTRA_SCREENSHOT_DIR) {
      fs.mkdirSync(EXTRA_SCREENSHOT_DIR, { recursive: true });
    }

    // 1. SA 333 FullHD 1920x1080 with T5 switcher «Безграничная мощь» active, contextual Code + Author, 100% single-screen fit
    const eoFullHd = await openIsolatedContext(browser, { width: 1920, height: 1080 });
    try {
      await eoFullHd.page.goto(`${BASE_URL}/#eo-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(eoFullHd.page);
      await revealAndLoadAllImages(eoFullHd.page);

      const boundlessBtn = eoFullHd.page
        .locator('#skills')
        .getByRole('button', { name: 'Безграничная мощь', exact: true });
      await boundlessBtn.click();
      await expect(boundlessBtn).toHaveAttribute('aria-pressed', 'true');
      await expect(eoFullHd.page.locator('#ark-passive')).toContainText('Безграничная мощь');

      await eoFullHd.page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
      );
      await waitForStableApp(eoFullHd.page);
      await eoFullHd.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v6-eo333-fullhd-1920x1080.png'),
        fullPage: false,
      });
      eoFullHd.collectors.assertClean('screenshot-v6-eo333-fullhd');
    } finally {
      await eoFullHd.context.close();
    }

    // 2. Pantheon & Chaos 2-column minimalist showcase (1280x800)
    const pantheonRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await pantheonRun.page.goto(`${BASE_URL}/#eo-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(pantheonRun.page);
      await revealAndLoadAllImages(pantheonRun.page);

      await pantheonRun.page
        .locator('header nav')
        .getByRole('link', { name: 'Пантеон', exact: true })
        .click();
      await waitForScrollSettle(pantheonRun.page);
      await waitForStableApp(pantheonRun.page);
      await pantheonRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v6-pantheon-chaos-1280x800.png'),
        fullPage: false,
      });
      if (EXTRA_SCREENSHOT_DIR) {
        await pantheonRun.page
          .locator('#pantheon-chaos')
          .getByRole('button', { name: /Альтернативные варианты рейдовых сборок/ })
          .click();
        await pantheonRun.page.locator('#pantheon-chaos').screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'qa-pantheon-chaos-full.png'),
        });
        await pantheonRun.page.evaluate(() =>
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
        );
        await pantheonRun.page
          .locator('#skills')
          .getByRole('button', { name: 'Безграничная мощь', exact: true })
          .click();
        await waitForStableApp(pantheonRun.page);
        await pantheonRun.page.screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'qa-eo333-header-1280x800.png'),
          fullPage: false,
        });
      }
      pantheonRun.collectors.assertClean('screenshot-v6-pantheon-chaos');
    } finally {
      await pantheonRun.context.close();
    }

    // 3. Build Codes, Discord Authors & External Resources showcase (1280x800)
    const codesRun = await openIsolatedContext(browser, { width: 1280, height: 800 });
    try {
      await codesRun.page.goto(`${BASE_URL}/#rs-222`, { waitUntil: 'networkidle' });
      await waitForStableApp(codesRun.page);
      await revealAndLoadAllImages(codesRun.page);

      await codesRun.page
        .locator('header nav')
        .getByRole('link', { name: 'Коды', exact: true })
        .click();
      await waitForScrollSettle(codesRun.page);
      await waitForStableApp(codesRun.page);
      await codesRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v6-codes-sources-1280x800.png'),
        fullPage: false,
      });
      if (EXTRA_SCREENSHOT_DIR) {
        await codesRun.page.locator('#codes').screenshot({
          path: path.join(EXTRA_SCREENSHOT_DIR, 'qa-codes-full.png'),
        });
      }
      codesRun.collectors.assertClean('screenshot-v6-codes-sources');
    } finally {
      await codesRun.context.close();
    }

    // 4. Proof of Bug #2 fix: #eo-222/raid-tips with Рейды highlighted in Navbar (1280x800)
    const raidTipsNavRun = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
      reducedMotion: 'no-preference',
    });
    try {
      await raidTipsNavRun.page.goto(`${BASE_URL}/#eo-222`, { waitUntil: 'networkidle' });
      await waitForStableApp(raidTipsNavRun.page);
      await revealAndLoadAllImages(raidTipsNavRun.page);

      await raidTipsNavRun.page
        .locator('header nav')
        .getByRole('link', { name: 'Рейды', exact: true })
        .click();
      await waitForScrollSettle(raidTipsNavRun.page);
      await raidTipsNavRun.page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            window.setTimeout(() => {
              window.dispatchEvent(new Event('scroll'));
              requestAnimationFrame(() => resolve());
            }, 920);
          }),
      );
      await expect(
        raidTipsNavRun.page.locator('header nav a[aria-current="location"]'),
      ).toHaveText(['Рейды']);
      await raidTipsNavRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v6-raid-tips-nav-1280x800.png'),
        fullPage: false,
      });
      raidTipsNavRun.collectors.assertClean('screenshot-v6-raid-tips-nav');
    } finally {
      await raidTipsNavRun.context.close();
    }

    // 5. Mobile 375x812 responsive check (SA 333 with T5 switcher & contextual controls)
    const mobRun = await openIsolatedContext(browser, {
      width: 375,
      height: 812,
      hasTouch: true,
    });
    try {
      await mobRun.page.goto(`${BASE_URL}/#eo-333`, { waitUntil: 'networkidle' });
      await waitForStableApp(mobRun.page);
      await revealAndLoadAllImages(mobRun.page);

      await mobRun.page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
      );
      await waitForStableApp(mobRun.page);
      await mobRun.page.screenshot({
        path: path.join(SCREENSHOT_DIR, 'v6-mobile-375x812.png'),
        fullPage: false,
      });
      mobRun.collectors.assertClean('screenshot-v6-mobile');
    } finally {
      await mobRun.context.close();
    }
  });

  test('10. v7/v8 Discord OpenGraph Embeds, Soulfist Class Emblem Favicons, Static Share Routes & Redirects', async ({
    browser,
    request,
  }) => {
    const DIST_DIR = path.resolve(process.cwd(), 'dist');
    const SITE_ORIGIN = 'https://xslowly343.github.io/LA-soulfist';

    // 10a. Verify all 7 bespoke OG PNGs in dist/og/ exist and have exact 1200x630 IHDR dimensions
    const expectedImages = [
      'main.png',
      'rs-111.png',
      'rs-222.png',
      'rs-333.png',
      'sa-111.png',
      'sa-222.png',
      'sa-333.png',
    ] as const;

    for (const file of expectedImages) {
      const fullPath = path.join(DIST_DIR, 'og', file);
      expect(fs.existsSync(fullPath), `Missing OG PNG in dist/og/${file}`).toBe(true);
      const buf = fs.readFileSync(fullPath);
      // PNG magic header + IHDR width/height at offsets 16..24
      expect(buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
      const width = buf.readUInt32BE(16);
      const height = buf.readUInt32BE(20);
      expect({ file, width, height }).toEqual({ file, width: 1200, height: 630 });
    }

    // 10b. Verify static HTML OG/Twitter tags on root dist/index.html + all 9 build routes (and ZERO description/site_name!)
    const staticPages = [
      {
        relPath: 'index.html',
        ogUrl: `${SITE_ORIGIN}/`,
        ogTitle: 'Ки-мастер — гайд по классу',
        ogImage: `${SITE_ORIGIN}/og/main.png`,
        themeColor: '#D8A84E',
      },
      {
        relPath: path.join('rs-111', 'index.html'),
        ogUrl: `${SITE_ORIGIN}/rs-111/`,
        ogTitle: 'Ки-мастер — Воплощение Силы 111 («Небесное дао»)',
        ogImage: `${SITE_ORIGIN}/og/rs-111.png`,
        themeColor: '#E05A47',
      },
      {
        relPath: path.join('rs-222', 'index.html'),
        ogUrl: `${SITE_ORIGIN}/rs-222/`,
        ogTitle: 'Ки-мастер — Воплощение Силы 222 («Излучение ки»)',
        ogImage: `${SITE_ORIGIN}/og/rs-222.png`,
        themeColor: '#E05A47',
      },
      {
        relPath: path.join('rs-333', 'index.html'),
        ogUrl: `${SITE_ORIGIN}/rs-333/`,
        ogTitle: 'Ки-мастер — Воплощение Силы 333 («Упоение мощью»)',
        ogImage: `${SITE_ORIGIN}/og/rs-333.png`,
        themeColor: '#E05A47',
      },
      {
        relPath: path.join('sa-111', 'index.html'),
        ogUrl: `${SITE_ORIGIN}/sa-111/`,
        ogTitle: 'Ки-мастер — Путь Отрешения 111 («Величие пустоты»)',
        ogImage: `${SITE_ORIGIN}/og/sa-111.png`,
        themeColor: '#2EC4B6',
      },
      {
        relPath: path.join('sa-222', 'index.html'),
        ogUrl: `${SITE_ORIGIN}/sa-222/`,
        ogTitle: 'Ки-мастер — Путь Отрешения 222 («Сокровище отрёкшихся»)',
        ogImage: `${SITE_ORIGIN}/og/sa-222.png`,
        themeColor: '#2EC4B6',
      },
      {
        relPath: path.join('sa-333', 'index.html'),
        ogUrl: `${SITE_ORIGIN}/sa-333/`,
        ogTitle: 'Ки-мастер — Путь Отрешения 333 («Точка равновесия»)',
        ogImage: `${SITE_ORIGIN}/og/sa-333.png`,
        themeColor: '#2EC4B6',
      },
      {
        relPath: path.join('eo-111', 'index.html'),
        ogUrl: `${SITE_ORIGIN}/eo-111/`,
        ogTitle: 'Ки-мастер — Путь Отрешения 111 («Величие пустоты»)',
        ogImage: `${SITE_ORIGIN}/og/sa-111.png`,
        themeColor: '#2EC4B6',
      },
      {
        relPath: path.join('eo-222', 'index.html'),
        ogUrl: `${SITE_ORIGIN}/eo-222/`,
        ogTitle: 'Ки-мастер — Путь Отрешения 222 («Сокровище отрёкшихся»)',
        ogImage: `${SITE_ORIGIN}/og/sa-222.png`,
        themeColor: '#2EC4B6',
      },
      {
        relPath: path.join('eo-333', 'index.html'),
        ogUrl: `${SITE_ORIGIN}/eo-333/`,
        ogTitle: 'Ки-мастер — Путь Отрешения 333 («Точка равновесия»)',
        ogImage: `${SITE_ORIGIN}/og/sa-333.png`,
        themeColor: '#2EC4B6',
      },
    ] as const;

    for (const entry of staticPages) {
      const fullPath = path.join(DIST_DIR, entry.relPath);
      expect(fs.existsSync(fullPath), `Missing static HTML dist/${entry.relPath}`).toBe(true);
      const html = fs.readFileSync(fullPath, 'utf8');

      expect(html, `[${entry.relPath}] og:type`).toContain(
        '<meta property="og:type" content="website" />',
      );
      expect(html, `[${entry.relPath}] og:url`).toContain(
        `<meta property="og:url" content="${entry.ogUrl}" />`,
      );
      expect(html, `[${entry.relPath}] og:title`).toContain(
        `<meta property="og:title" content="${entry.ogTitle}" />`,
      );
      expect(html, `[${entry.relPath}] og:image`).toContain(
        `<meta property="og:image" content="${entry.ogImage}" />`,
      );
      expect(html, `[${entry.relPath}] og:image:type`).toContain(
        '<meta property="og:image:type" content="image/png" />',
      );
      expect(html, `[${entry.relPath}] og:image:width`).toContain(
        '<meta property="og:image:width" content="1200" />',
      );
      expect(html, `[${entry.relPath}] og:image:height`).toContain(
        '<meta property="og:image:height" content="630" />',
      );
      expect(html, `[${entry.relPath}] twitter:card`).toContain(
        '<meta name="twitter:card" content="summary_large_image" />',
      );
      expect(html, `[${entry.relPath}] twitter:title`).toContain(
        `<meta name="twitter:title" content="${entry.ogTitle}" />`,
      );
      expect(html, `[${entry.relPath}] twitter:image`).toContain(
        `<meta name="twitter:image" content="${entry.ogImage}" />`,
      );
      expect(html, `[${entry.relPath}] theme-color`).toContain(
        `<meta name="theme-color" content="${entry.themeColor}" />`,
      );

      // CRITICAL DISCORD RULE: strictly NO description or og:site_name meta tags
      expect(html, `[${entry.relPath}] must omit name="description"`).not.toMatch(
        /<meta[^>]+name=["']description["']/i,
      );
      expect(html, `[${entry.relPath}] must omit og:description`).not.toMatch(
        /<meta[^>]+property=["']og:description["']/i,
      );
      expect(html, `[${entry.relPath}] must omit twitter:description`).not.toMatch(
        /<meta[^>]+name=["']twitter:description["']/i,
      );
      expect(html, `[${entry.relPath}] must omit og:site_name`).not.toMatch(
        /<meta[^>]+property=["']og:site_name["']/i,
      );

      // v8 Soulfist Class Emblem favicons: zero inline data:image/svg+xml, all 4 authentic assets linked
      const faviconPrefix = entry.relPath === 'index.html' ? './' : '../';
      expect(html, `[${entry.relPath}] must not use inline data:image/svg+xml favicon`).not.toContain(
        'data:image/svg+xml',
      );
      expect(html, `[${entry.relPath}] 32x32 PNG favicon`).toContain(
        `<link rel="icon" type="image/png" sizes="32x32" href="${faviconPrefix}favicon-32x32.png" />`,
      );
      expect(html, `[${entry.relPath}] 64x64 PNG favicon`).toContain(
        `<link rel="icon" type="image/png" sizes="64x64" href="${faviconPrefix}favicon-64x64.png" />`,
      );
      expect(html, `[${entry.relPath}] ICO favicon`).toContain(
        `<link rel="icon" href="${faviconPrefix}favicon.ico" sizes="any" />`,
      );
      expect(html, `[${entry.relPath}] Apple touch icon`).toContain(
        `<link rel="apple-touch-icon" sizes="180x180" href="${faviconPrefix}apple-touch-icon.png" />`,
      );
    }

    // 10b-2. Verify all 4 Soulfist favicon files exist in dist/ with exact dimensions/headers and return HTTP 200 on vite preview
    const expectedPngFavicons = [
      { file: 'favicon-32x32.png', width: 32, height: 32 },
      { file: 'favicon-64x64.png', width: 64, height: 64 },
      { file: 'apple-touch-icon.png', width: 180, height: 180 },
    ] as const;

    for (const icon of expectedPngFavicons) {
      const fullPath = path.join(DIST_DIR, icon.file);
      expect(fs.existsSync(fullPath), `Missing favicon in dist/${icon.file}`).toBe(true);
      const buf = fs.readFileSync(fullPath);
      expect(buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
      expect({
        file: icon.file,
        width: buf.readUInt32BE(16),
        height: buf.readUInt32BE(20),
      }).toEqual(icon);

      const res = await request.get(`${BASE_URL}/${icon.file}`);
      expect(res.status(), `HTTP 200 for /${icon.file} on vite preview`).toBe(200);
    }

    const icoPath = path.join(DIST_DIR, 'favicon.ico');
    expect(fs.existsSync(icoPath), 'Missing favicon in dist/favicon.ico').toBe(true);
    const icoBuf = fs.readFileSync(icoPath);
    expect(icoBuf.readUInt16LE(0), 'ICO reserved bytes').toBe(0);
    expect(icoBuf.readUInt16LE(2), 'ICO type = 1').toBe(1);
    expect(icoBuf.readUInt16LE(4), 'ICO image count = 2 (32x32 + 64x64)').toBe(2);
    expect(icoBuf.readUInt8(6), 'ICO entry #1 width = 32').toBe(32);
    expect(icoBuf.readUInt8(7), 'ICO entry #1 height = 32').toBe(32);
    expect(icoBuf.readUInt8(22), 'ICO entry #2 width = 64').toBe(64);
    expect(icoBuf.readUInt8(23), 'ICO entry #2 height = 64').toBe(64);
    const icoRes = await request.get(`${BASE_URL}/favicon.ico`);
    expect(icoRes.status(), 'HTTP 200 for /favicon.ico on vite preview').toBe(200);

    // 10c. Verify live Chromium redirects for /sa-333/, /rs-222/, /sa-111/#rotations, /eo-222/ + Navbar Ссылка URLs
    const redirectCases = [
      {
        route: '/sa-333/',
        expectedSpec: 'eo',
        expectedPathAndHash: '/sa-333/',
        expectedHeading: 'Путь Отрешения — 333',
        expectedCoreText: 'Точка равновесия',
        expectedSharePath: '/sa-333/',
      },
      {
        route: '/rs-222/',
        expectedSpec: 'rs',
        expectedPathAndHash: '/rs-222/',
        expectedHeading: 'Воплощение Силы — 222',
        expectedCoreText: 'Излучение ки',
        expectedSharePath: '/rs-222/',
      },
      {
        route: '/sa-111/#rotations',
        expectedSpec: 'eo',
        expectedPathAndHash: '/sa-111/#rotations',
        expectedHeading: 'Путь Отрешения — 111',
        expectedCoreText: 'Величие пустоты',
        expectedSharePath: '/sa-111/',
      },
      {
        route: '/eo-222/',
        expectedSpec: 'eo',
        expectedPathAndHash: '/sa-222/',
        expectedHeading: 'Путь Отрешения — 222',
        expectedCoreText: 'Сокровище отрёкшихся',
        expectedSharePath: '/sa-222/',
      },
    ] as const;

    for (const rc of redirectCases) {
      const { context, page, collectors } = await openIsolatedContext(browser, {
        width: 1280,
        height: 800,
        grantClipboard: true,
      });
      try {
        await page.goto(`${BASE_URL}${rc.route}`, { waitUntil: 'networkidle' });
        await waitForStableApp(page);

        await expect(page.locator('html')).toHaveAttribute('data-spec', rc.expectedSpec);
        await expect.poll(() => getPathAndHash(page.url())).toBe(rc.expectedPathAndHash);
        await expect(page.locator('#build-sheet-heading')).toContainText(rc.expectedHeading);
        await expect(page.locator('#ark-grid')).toContainText(rc.expectedCoreText);

        // Verify Navbar «Ссылка» emits clean Discord-ready per-build share URL
        const shareBtn = page
          .locator('header')
          .getByRole('button', { name: 'Скопировать ссылку на текущую сборку' });
        await shareBtn.click();
        await expect(shareBtn).toContainText('Скопировано');
        const copiedUrl = await page.evaluate(() => navigator.clipboard.readText());
        expect(copiedUrl, `[${rc.route}] copied Discord share URL`).toBe(
          `${BASE_URL}${rc.expectedSharePath}`,
        );

        collectors.assertClean(`v7-redirect-${rc.route}`);
      } finally {
        await context.close();
      }
    }
  });

  test('11. v9 Clean Per-Build URL, Scroll-Synced Address Bar, Zero-404 Assets After Pathname Change & F5 Reload Integrity', async ({
    browser,
  }) => {
    // 11a. Pristine root `/` on open -> scroll down to `#raid-tips` updates URL to `/rs-111/#raid-tips` -> scroll back to top cleans to `/rs-111/`
    // 11b. Switch to SA 333 while scrolled on `#raid-tips` -> URL `/sa-333/#raid-tips` WITHOUT scroll jump & 0 broken images / 0 HTTP 404s
    // 11c. F5 reload (`page.reload()`) at `/sa-333/#raid-tips` cleanly lands back on SA 333 scrolled to `#raid-tips` with `Рейды` highlighted & 0 errors
    const { context, page, collectors } = await openIsolatedContext(browser, {
      width: 1280,
      height: 800,
    });

    try {
      await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
      await waitForStableApp(page);

      // Bare root stays pristine `/` before user scrolls or switches builds
      expect(getPathAndHash(page.url()), 'Bare root URL must remain clean `/` at top').toBe('/');
      const initialHistoryLen = await page.evaluate(() => window.history.length);

      // Scroll down to `#cores`, then `#raid-tips` -> address bar auto-syncs without polluting history
      await page.evaluate(() => {
        const el = document.getElementById('cores');
        if (el) {
          window.scrollTo({
            top: el.getBoundingClientRect().top + window.scrollY - 60,
            behavior: 'instant' as ScrollBehavior,
          });
        }
      });
      await expect.poll(() => getPathAndHash(page.url())).toBe('/rs-111/#cores');
      await expect(page.locator('header nav a[aria-current="location"]')).toHaveText(['Ядра']);

      await page.evaluate(() => {
        const el = document.getElementById('raid-tips');
        if (el) {
          window.scrollTo({
            top: el.getBoundingClientRect().top + window.scrollY - 60,
            behavior: 'instant' as ScrollBehavior,
          });
        }
      });
      await expect.poll(() => getPathAndHash(page.url())).toBe('/rs-111/#raid-tips');
      await expect(page.locator('header nav a[aria-current="location"]')).toHaveText(['Рейды']);

      // Scroll back to top -> hash `#skills` is omitted, address bar cleans to `/rs-111/`
      await page.evaluate(() => {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
      await expect.poll(() => getPathAndHash(page.url())).toBe('/rs-111/');
      await expect(page.locator('header nav a[aria-current="location"]')).toHaveText(['Сборка']);

      const historyLenAfterScrolling = await page.evaluate(() => window.history.length);
      expect(
        historyLenAfterScrolling,
        'Scroll-synced URL updates must use replaceState and never pollute Back history',
      ).toBe(initialHistoryLen);

      // 11b. Scroll to `#raid-tips`, then switch SA + 333 -> URL becomes `/sa-333/#raid-tips` WITHOUT scrolling away & 0 broken images / 0 HTTP 404s
      await page.evaluate(() => {
        const el = document.getElementById('raid-tips');
        if (el) {
          window.scrollTo({
            top: el.getBoundingClientRect().top + window.scrollY - 60,
            behavior: 'instant' as ScrollBehavior,
          });
        }
      });
      await expect.poll(() => getPathAndHash(page.url())).toBe('/rs-111/#raid-tips');

      const beforeSwitch = await page.evaluate(() => ({
        top: document.getElementById('raid-tips')?.getBoundingClientRect().top ?? 0,
        scrollY: window.scrollY,
      }));

      const navSpecGroup = page.locator('header').getByRole('group', {
        name: 'Выбор стойки Ки-мастера',
      });
      const navCoreGroup = page.locator('header').getByRole('group', {
        name: 'Выбор ядер Порядка',
      });

      await navSpecGroup.getByRole('button', { name: /Путь Отрешения \(SA\)/ }).click();
      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect.poll(() => getPathAndHash(page.url())).toBe('/sa-111/#raid-tips');

      await navCoreGroup.getByRole('button', { name: 'Ядра 333' }).click();
      await expect.poll(() => getPathAndHash(page.url())).toBe('/sa-333/#raid-tips');
      await expect(page.locator('#build-sheet-heading')).toContainText('Путь Отрешения — 333');

      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );

      const afterSwitch = await page.evaluate(() => ({
        top: document.getElementById('raid-tips')?.getBoundingClientRect().top ?? 0,
        scrollY: window.scrollY,
      }));
      expect(afterSwitch.scrollY, 'Switching SA + 333 must not jump back to top').toBeGreaterThan(200);
      expect(
        Math.abs(afterSwitch.top - beforeSwitch.top),
        `Switching SA + 333 on #raid-tips drifted |topDelta|=${Math.abs(afterSwitch.top - beforeSwitch.top).toFixed(1)}px > 12px`,
      ).toBeLessThanOrEqual(12);

      // Force-decode EVERY image across the entire document after pathname changed to `/sa-333/`
      const assetCheckAfterPathChange = await page.evaluate(async () => {
        for (const img of Array.from(document.images)) {
          if (img.loading === 'lazy') img.loading = 'eager';
        }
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
        const imgs = Array.from(document.images);
        const broken = imgs
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute('src') || img.src);
        const badRelativePaths = imgs
          .map((img) => img.getAttribute('src') || '')
          .filter((src) => /\/(?:rs|sa|eo)-(?:111|222|333)\//.test(src) || src.startsWith('./'));
        return { total: imgs.length, broken, badRelativePaths };
      });

      expect(assetCheckAfterPathChange.total).toBeGreaterThan(30);
      expect(
        assetCheckAfterPathChange.broken,
        'Zero broken images after pathname switched to /sa-333/',
      ).toEqual([]);
      expect(
        assetCheckAfterPathChange.badRelativePaths,
        'All image src attributes must anchor to SPA root (never relative ./ or /sa-333/...)',
      ).toEqual([]);

      // 11c. F5 reload (`page.reload()`) while at `/sa-333/#raid-tips`!
      await page.reload({ waitUntil: 'networkidle' });
      await waitForStableApp(page);

      await expect(page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await expect(page.locator('#build-sheet-heading')).toContainText('Путь Отрешения — 333');
      await expect.poll(() => getPathAndHash(page.url())).toBe('/sa-333/#raid-tips');
      await expect(page.locator('header nav a[aria-current="location"]')).toHaveText(['Рейды']);

      await waitForScrollSettle(page);
      const reloadPos = await page.evaluate(() => ({
        scrollY: window.scrollY,
        raidTipsTop: Math.round(document.getElementById('raid-tips')?.getBoundingClientRect().top ?? -1),
      }));
      expect(reloadPos.scrollY, 'Reload at /sa-333/#raid-tips must land scrolled at #raid-tips').toBeGreaterThan(200);
      expect(
        reloadPos.raidTipsTop,
        `#raid-tips top (${reloadPos.raidTipsTop}px) should frame cleanly below 52px navbar`,
      ).toBeGreaterThanOrEqual(20);
      expect(
        reloadPos.raidTipsTop,
        `#raid-tips top (${reloadPos.raidTipsTop}px) should stay <= 140px`,
      ).toBeLessThanOrEqual(140);

      // Even after the 900ms initial nav lock expires, unlocked scroll-spy must keep `Рейды` & `/sa-333/#raid-tips`
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            window.setTimeout(() => {
              window.dispatchEvent(new Event('scroll'));
              requestAnimationFrame(() => resolve());
            }, 950);
          }),
      );
      await expect(page.locator('header nav a[aria-current="location"]')).toHaveText(['Рейды']);
      await expect.poll(() => getPathAndHash(page.url())).toBe('/sa-333/#raid-tips');

      const brokenAfterReload = await page.evaluate(async () => {
        for (const img of Array.from(document.images)) {
          if (img.loading === 'lazy') img.loading = 'eager';
        }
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
        return Array.from(document.images)
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute('src') || img.src);
      });
      expect(brokenAfterReload, 'Zero broken images after F5 reload on /sa-333/#raid-tips').toEqual([]);

      collectors.assertClean('v9-scroll-sync-and-reload');
    } finally {
      await context.close();
    }

    // 11d. Edge cases on static redirect pages: bare `#`, duplicate `#eo-333`, and direct `/sa-222/#raid-tips`
    for (const edge of [
      { route: '/rs-111/#', expectedSpec: 'rs', expectedUrl: '/rs-111/', expectedNav: 'Сборка' },
      { route: '/sa-333/#eo-333', expectedSpec: 'eo', expectedUrl: '/sa-333/', expectedNav: 'Сборка' },
      {
        route: '/sa-222/#raid-tips',
        expectedSpec: 'eo',
        expectedUrl: '/sa-222/#raid-tips',
        expectedNav: 'Рейды',
      },
    ] as const) {
      const run = await openIsolatedContext(browser, { width: 1280, height: 800 });
      try {
        await run.page.goto(`${BASE_URL}${edge.route}`, { waitUntil: 'networkidle' });
        await waitForStableApp(run.page);
        await expect(run.page.locator('html')).toHaveAttribute('data-spec', edge.expectedSpec);
        await expect.poll(() => getPathAndHash(run.page.url())).toBe(edge.expectedUrl);
        await expect(run.page.locator('header nav a[aria-current="location"]')).toHaveText([
          edge.expectedNav,
        ]);
        run.collectors.assertClean(`v9-edge-${edge.route}`);
      } finally {
        await run.context.close();
      }
    }
  });

  test('12. v10 Full T5 Build Sync (SA 222 20/20 + Golem & SA 333 25/15), Mokitoki Gems (4/7 & 6/5), Leap 5/4/2, Real RU Tripods/Runes & FullHD Fit', async ({
    browser,
  }) => {
    const assertFullHdSkillsFit = async (page: Page, label: string) => {
      const fit = await page.evaluate(() => {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        const skillsRect = document.getElementById('skills')?.getBoundingClientRect();
        const arkPassiveRect = document.getElementById('ark-passive')?.getBoundingClientRect();
        const arkGridRect = document.getElementById('ark-grid')?.getBoundingClientRect();
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        return {
          skillsBottom: Math.round(skillsRect?.bottom ?? 0),
          arkPassiveBottom: Math.round(arkPassiveRect?.bottom ?? 0),
          arkGridBottom: Math.round(arkGridRect?.bottom ?? 0),
          overflow,
        };
      });
      expect(
        fit.skillsBottom,
        `[${label}] #skills bottom=${fit.skillsBottom}px must be <= 1080px at 1920x1080`,
      ).toBeLessThanOrEqual(1080);
      expect(
        fit.arkPassiveBottom,
        `[${label}] #ark-passive bottom=${fit.arkPassiveBottom}px <= 1080px`,
      ).toBeLessThanOrEqual(1080);
      expect(
        fit.arkGridBottom,
        `[${label}] #ark-grid bottom=${fit.arkGridBottom}px <= 1080px`,
      ).toBeLessThanOrEqual(1080);
      expect(fit.overflow, `[${label}] zero horizontal overflow`).toBe(false);
    };

    const assertArkNodesLoaded = async (page: Page, expectedFiles: readonly string[], label: string) => {
      const results = await page.evaluate(async (files) => {
        const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('#ark-passive img, #skills img'));
        for (const img of imgs) {
          if (img.loading === 'lazy') img.loading = 'eager';
        }
        await Promise.all(
          imgs.map((img) => {
            if (img.complete) return Promise.resolve();
            return new Promise<void>((resolve) => {
              const done = () => resolve();
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
              window.setTimeout(done, 4000);
            });
          }),
        );
        return files.map((file) => {
          const found = imgs.find((img) => img.src.includes(file));
          return {
            file,
            found: Boolean(found),
            loaded: Boolean(found && found.complete && found.naturalWidth > 0),
          };
        });
      }, expectedFiles);

      for (const item of results) {
        expect(item.found, `[${label}] missing icon ${item.file}`).toBe(true);
        expect(item.loaded, `[${label}] broken icon ${item.file}`).toBe(true);
      }
    };

    // --- 12a. SA 222 (/sa-222/): Пламя войны (30/10, 1810/660, Карающая длань, 4/7 gems) -> Безграничная мощь (20/20, 1350/1180, Мастерский удар, Голем) ---
    const sa222 = await openIsolatedContext(browser, { width: 1920, height: 1080 });
    try {
      await sa222.page.goto(`${BASE_URL}/sa-222/`, { waitUntil: 'networkidle' });
      await expect(sa222.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await waitForStableApp(sa222.page);
      await assertFullHdSkillsFit(sa222.page, 'v10-sa222-war-flame');

      const hero = sa222.page.locator('#overview');
      const skills = sa222.page.locator('#skills');
      const arkPassive = sa222.page.locator('#ark-passive');
      const statsPanel = skills.locator('.anikka-panel').filter({
        has: sa222.page.getByRole('heading', { name: 'Характеристики и бижутерия', exact: true }),
      });
      const engPanel = skills.locator('.anikka-panel').filter({
        has: sa222.page.getByRole('heading', { name: 'Гравировки', exact: true }),
      });

      // Default Пламя войны assertions
      await expect(hero).toContainText('1810');
      await expect(hero).toContainText('4 урон / 7 КД');
      await expect(skills).toContainText('4 урон / 7 КД');
      await expect(statsPanel).toContainText('1810');
      await expect(statsPanel).toContainText('660');
      await expect(engPanel).toContainText('Карающая длань');
      await expect(engPanel).not.toContainText('Голем');

      const wfArkText = normalizeSpaces(await arkPassive.innerText());
      expect(wfArkText).toMatch(/Экспансия\s*140\s*\/\s*140/);
      expect(wfArkText).toMatch(/Становление\s*100\s*\/\s*101/);
      expect(wfArkText).toMatch(/Прогресс\s*70\s*\/\s*70/);
      expect(wfArkText).toMatch(/Сноровка\s*30\/30/);
      expect(wfArkText).toMatch(/Смертоносность\s*10\/30/);
      expect(wfArkText).toMatch(/Отточенные рефлексы\s*2\/2/);
      expect(wfArkText).toMatch(/Изнурительные тренировки\s*1\/2/);
      expect(wfArkText).toMatch(/Ликование\s*1\/1/);
      expect(wfArkText).toMatch(/Сокрушение\s*1\/1/);
      expect(wfArkText).toMatch(/Пламя войны\s*2\/2/);
      expect(wfArkText).toMatch(/Несравненная сила\s*5\/5/);
      expect(wfArkText).toMatch(/Стремительное восстановление\s*4\/5/);
      expect(wfArkText).toMatch(/Божественное вдохновение\s*2\/5/);
      expect(wfArkText).toMatch(/Небесный шаг\s*3\/3/);

      // Verify Mokitoki RU tripods, levels, runes & 4D/7C gems in SA 222
      const skillsText222 = normalizeSpaces(await skills.innerText());
      expect(skillsText222).toContain('Эйтур');
      expect(skillsText222).not.toContain('Раш');

      // Check Запретное святилище lv14 + Эйтур (poison.webp)
      const illusionCard222 = skills.locator('article[role="button"]', {
        hasText: 'Запретное святилище',
      });
      await expect(illusionCard222).toContainText('14');
      await expect(illusionCard222).toContainText('Эйтур');

      // Check Мерцающий шаг has 7th CD gem in SA 222
      const flashStepCard222 = skills.locator('article[role="button"]', {
        hasText: 'Мерцающий шаг',
      });
      await expect(flashStepCard222.locator('[aria-label^="Самоцвет перезарядки"]')).toHaveCount(1);

      // Check Длань судьбы has ONLY CD gem (no Damage gem) + 2-2-1 Контроль дыхания (−7с КД)
      const palmCard222 = skills.locator('article[role="button"]', { hasText: 'Длань судьбы' });
      await expect(palmCard222.locator('[aria-label^="Самоцвет урона"]')).toHaveCount(0);
      await expect(palmCard222.locator('[aria-label^="Самоцвет перезарядки"]')).toHaveCount(1);
      await palmCard222.click();
      await expect(skills).toContainText('Контроль дыхания');
      await expect(skills).toContainText('7,0 сек');
      await sa222.page.keyboard.press('Escape');

      // Check Взмах богомола 1-1-2 (Разрушительная мощь / Летящая волна / Слабое место)
      await skills.locator('article[role="button"]', { hasText: 'Взмах богомола' }).click();
      await expect(skills).toContainText('Разрушительная мощь');
      await expect(skills).toContainText('Летящая волна');
      await expect(skills).toContainText('Слабое место');
      await sa222.page.keyboard.press('Escape');

      // Check Пламенный танец T2 Удар с разворота (no fabricated Атака двойником)
      await skills.locator('article[role="button"]', { hasText: 'Пламенный танец' }).click();
      await expect(skills).toContainText('Удар с разворота');
      await expect(skills).not.toContainText('Атака двойником');
      await sa222.page.keyboard.press('Escape');

      // Check Грозовые раскаты 1-2-1 (Монашеская стойкость / Тактическое превосходство / Сокрушительный напор) + Агель
      const shadowCard222 = skills.locator('article[role="button"]', {
        hasText: 'Грозовые раскаты',
      });
      await expect(shadowCard222).toContainText('Агель');
      await shadowCard222.click();
      await expect(skills).toContainText('Монашеская стойкость');
      await expect(skills).toContainText('Тактическое превосходство');
      await expect(skills).toContainText('Сокрушительный напор');
      await sa222.page.keyboard.press('Escape');

      // Check Нокаутирующий прием lv10, 1-1-1, Рейде
      const boltingCard222 = skills.locator('article[role="button"]', {
        hasText: 'Нокаутирующий прием',
      });
      await expect(boltingCard222).toContainText('10');
      await expect(boltingCard222).toContainText('Рейде');
      await boltingCard222.click();
      await expect(skills).toContainText('Монашеская стойкость');
      await expect(skills).toContainText('Мантра помощи');
      await expect(skills).toContainText('Нокаутирующий рывок');
      await sa222.page.keyboard.press('Escape');

      await assertArkNodesLoaded(
        sa222.page,
        ['icons/runes/poison.webp', 'icons/ark/leap-divine-inspiration.png'],
        'v10-sa222-wf-icons',
      );

      // Toggle to Безграничная мощь and assert FULL build sync (Evolution T1/T4/T5, Stats, Engraving -> Голем, FullHD Fit)
      const boundlessBtn222 = skills
        .getByRole('group', { name: 'Узел Ступени 5 Экспансии' })
        .getByRole('button', { name: 'Безграничная мощь', exact: true });
      await boundlessBtn222.click();
      await expect(boundlessBtn222).toHaveAttribute('aria-pressed', 'true');

      const bpArkText = normalizeSpaces(await arkPassive.innerText());
      expect(bpArkText).toMatch(/Экспансия\s*140\s*\/\s*140/);
      expect(bpArkText).toMatch(/Сноровка\s*20\/30/);
      expect(bpArkText).toMatch(/Смертоносность\s*20\/30/);
      expect(bpArkText).toMatch(/Отточенные рефлексы\s*2\/2/);
      expect(bpArkText).toMatch(/Изнурительные тренировки\s*1\/2/);
      expect(bpArkText).toMatch(/Ликование\s*1\/1/);
      expect(bpArkText).toMatch(/Мастерский удар\s*1\/1/);
      expect(bpArkText).toMatch(/Безграничная мощь\s*2\/2/);
      expect(bpArkText).not.toContain('30/30');
      expect(bpArkText).not.toContain('Сокрушение');

      await expect(hero).toContainText('1350');
      await expect(statsPanel).toContainText('1350');
      await expect(statsPanel).toContainText('1180');
      await expect(engPanel).toContainText('Голем');
      await expect(engPanel).toContainText('+17%');
      await expect(engPanel).not.toContainText('Карающая длань');

      await assertArkNodesLoaded(
        sa222.page,
        [
          'icons/ark/evo-master-strike.png',
          'icons/ark/evo-boundless-power.png',
          'icons/ark/leap-divine-inspiration.png',
          'icons/runes/poison.webp',
          'icons/engravings/cursed-doll.webp',
        ],
        'v10-sa222-bp-icons',
      );
      await assertFullHdSkillsFit(sa222.page, 'v10-sa222-boundless-power');

      // Pure RU audit on SA 222 Boundless Power
      const sa222BpLeaks = findLanguageLeaks(await sa222.page.locator('body').innerText());
      expect(sa222BpLeaks.korean).toEqual([]);
      expect(sa222BpLeaks.chinese).toEqual([]);
      expect(sa222BpLeaks.english).toEqual([]);
      expect(sa222BpLeaks.calques).toEqual([]);
      expect(sa222BpLeaks.slang).toEqual([]);

      // Optional FullHD screenshot capture for v10 visual inspection
      if (V10_SCREENSHOT_PATH) {
        fs.mkdirSync(path.dirname(V10_SCREENSHOT_PATH), { recursive: true });
        await sa222.page.evaluate(() =>
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }),
        );
        await waitForStableApp(sa222.page);
        await sa222.page.screenshot({
          path: V10_SCREENSHOT_PATH,
          fullPage: false,
        });
      }

      sa222.collectors.assertClean('v10-sa222-full-sync');
    } finally {
      await sa222.context.close();
    }

    // --- 12b. SA 333 (/sa-333/): Пламя войны (30/10, 1850/650, 6/5 gems) -> Безграничная мощь (25/15, 1550/920, Мастерский удар + Сокрушение) ---
    const sa333 = await openIsolatedContext(browser, { width: 1920, height: 1080 });
    try {
      await sa333.page.goto(`${BASE_URL}/sa-333/`, { waitUntil: 'networkidle' });
      await expect(sa333.page.locator('html')).toHaveAttribute('data-spec', 'eo');
      await waitForStableApp(sa333.page);
      await assertFullHdSkillsFit(sa333.page, 'v10-sa333-war-flame');

      const hero = sa333.page.locator('#overview');
      const skills = sa333.page.locator('#skills');
      const arkPassive = sa333.page.locator('#ark-passive');
      const statsPanel = skills.locator('.anikka-panel').filter({
        has: sa333.page.getByRole('heading', { name: 'Характеристики и бижутерия', exact: true }),
      });
      const engPanel = skills.locator('.anikka-panel').filter({
        has: sa333.page.getByRole('heading', { name: 'Гравировки', exact: true }),
      });

      // Default Пламя войны assertions
      await expect(hero).toContainText('1850');
      await expect(hero).toContainText('6 урон / 5 КД');
      await expect(skills).toContainText('6 урон / 5 КД');
      await expect(statsPanel).toContainText('1850');
      await expect(statsPanel).toContainText('650');
      await expect(engPanel).toContainText('Карающая длань');

      const wfArkText333 = normalizeSpaces(await arkPassive.innerText());
      expect(wfArkText333).toMatch(/Экспансия\s*140\s*\/\s*140/);
      expect(wfArkText333).toMatch(/Сноровка\s*30\/30/);
      expect(wfArkText333).toMatch(/Смертоносность\s*10\/30/);
      expect(wfArkText333).toMatch(/Отточенные рефлексы\s*2\/2/);
      expect(wfArkText333).toMatch(/Изнурительные тренировки\s*1\/2/);
      expect(wfArkText333).toMatch(/Ликование\s*1\/1/);
      expect(wfArkText333).toMatch(/Сокрушение\s*1\/1/);
      expect(wfArkText333).toMatch(/Пламя войны\s*2\/2/);
      expect(wfArkText333).toMatch(/Божественное вдохновение\s*2\/5/);

      // Verify SA 333 6D/5C gems + Mokitoki tripods/runes
      const illusionCard333 = skills.locator('article[role="button"]', {
        hasText: 'Запретное святилище',
      });
      await expect(illusionCard333).toContainText('14');
      await expect(illusionCard333).toContainText('Рейде');
      await expect(illusionCard333.locator('[aria-label^="Самоцвет урона"]')).toHaveCount(1);
      await expect(illusionCard333.locator('[aria-label^="Самоцвет перезарядки"]')).toHaveCount(1);

      const shadowCard333 = skills.locator('article[role="button"]', {
        hasText: 'Грозовые раскаты',
      });
      await expect(shadowCard333).toContainText('Ульд');
      await expect(shadowCard333.locator('[aria-label^="Самоцвет"]')).toHaveCount(0);

      // Check Длань судьбы 1-2-1 Мощный удар
      await skills.locator('article[role="button"]', { hasText: 'Длань судьбы' }).click();
      await expect(skills).toContainText('Мощный удар');
      await sa333.page.keyboard.press('Escape');

      // Check Взмах богомола 3-1-2 Мантра защиты
      await skills.locator('article[role="button"]', { hasText: 'Взмах богомола' }).click();
      await expect(skills).toContainText('Мантра защиты');
      await expect(skills).toContainText('Летящая волна');
      await expect(skills).toContainText('Слабое место');
      await sa333.page.keyboard.press('Escape');

      // Toggle to Безграничная мощь and assert FULL build sync (25/15, 1/2 + 2/2, Мастерский удар + Сокрушение, 1550/920, FullHD Fit)
      const boundlessBtn333 = skills
        .getByRole('group', { name: 'Узел Ступени 5 Экспансии' })
        .getByRole('button', { name: 'Безграничная мощь', exact: true });
      await boundlessBtn333.click();
      await expect(boundlessBtn333).toHaveAttribute('aria-pressed', 'true');

      const bpArkText333 = normalizeSpaces(await arkPassive.innerText());
      expect(bpArkText333).toMatch(/Экспансия\s*140\s*\/\s*140/);
      expect(bpArkText333).toMatch(/Сноровка\s*25\/30/);
      expect(bpArkText333).toMatch(/Смертоносность\s*15\/30/);
      expect(bpArkText333).toMatch(/Отточенные рефлексы\s*1\/2/);
      expect(bpArkText333).toMatch(/Изнурительные тренировки\s*2\/2/);
      expect(bpArkText333).toMatch(/Мастерский удар\s*1\/1/);
      expect(bpArkText333).toMatch(/Сокрушение\s*1\/1/);
      expect(bpArkText333).toMatch(/Безграничная мощь\s*2\/2/);
      expect(bpArkText333).not.toContain('30/30');
      expect(bpArkText333).not.toContain('Ликование');

      await expect(hero).toContainText('1550');
      await expect(statsPanel).toContainText('1550');
      await expect(statsPanel).toContainText('920');
      await expect(engPanel).toContainText('Карающая длань');

      await assertArkNodesLoaded(
        sa333.page,
        [
          'icons/ark/evo-master-strike.png',
          'icons/ark/evo-boundless-power.png',
          'icons/ark/leap-divine-inspiration.png',
        ],
        'v10-sa333-bp-icons',
      );
      await assertFullHdSkillsFit(sa333.page, 'v10-sa333-boundless-power');

      // Pure RU audit on SA 333 Boundless Power
      const sa333BpLeaks = findLanguageLeaks(await sa333.page.locator('body').innerText());
      expect(sa333BpLeaks.korean).toEqual([]);
      expect(sa333BpLeaks.chinese).toEqual([]);
      expect(sa333BpLeaks.english).toEqual([]);
      expect(sa333BpLeaks.calques).toEqual([]);
      expect(sa333BpLeaks.slang).toEqual([]);

      sa333.collectors.assertClean('v10-sa333-full-sync');
    } finally {
      await sa333.context.close();
    }
  });
});
