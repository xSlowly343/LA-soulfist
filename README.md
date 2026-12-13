# Ки-мастер (Soulfist) — Интерактивный рейдовый гайд Lost Ark RU

Интерактивное веб-руководство по рейдовому эндгейму для класса **Ки-мастер (Soulfist)** в российской версии **Lost Ark RU**: обе классовые стойки **Энергия Ци (RS)** и **Вечный покой (EO)**, Арк Пассивка Т4, Сетка Ковчега (`База / 111 / 222 / 333`), интерактивные ротации Медитации (Хайпа) и калькуляторы брейкпоинтов.

## Стек

- **React 19** + **TypeScript 5.8**
- **Vite 6** (`base: './'` для корректной работы на GitHub Pages и локально)
- **Tailwind CSS v4** + динамические CSS-токены (`data-spec="rs" | "eo"`)
- **Framer Motion** + **Lucide React**
- **Playwright** (`@playwright/test`) для сквозной проверки верстки и интерактива

## Локальный запуск

```bash
npm install
npm run dev
```

## Сборка и проверка типов

```bash
npx tsc --noEmit
npm run build
npm run preview
```

## Деплой на GitHub Pages

Репозиторий настроен с готовым workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).
Для публикации откройте **Settings → Pages → Build and deployment → Source: GitHub Actions** и запушьте ветку `main`.
Благодаря `base: './'` и локальным ресурсам в `public/`, сайт работает по любому подпути (`https://<user>.github.io/<repo>/`).

## Прямые ссылки на билды

Состояние активной стойки и набора ядер сохраняется в URL-хеше:

- `#rs-base`, `#rs-111`, `#rs-222`, `#rs-333` — **Энергия Ци (RS)**
- `#eo-base`, `#eo-111`, `#eo-222`, `#eo-333` — **Вечный покой (EO)**
- `?en=1` — включить отображение EN-названий рядом с RU-терминами
