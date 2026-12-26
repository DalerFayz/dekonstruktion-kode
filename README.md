# Dekonstruktion.kode — главная страница портфолио

Авторская главная страница Full-Stack / Backend-разработчика (Душанбе).
Концепция — «Анатомия работающей системы»: разнесённые плоскости, связи и
сигнальные узлы, которые собираются в один объект; крупная кириллическая
типографика, холодная светлая палитра, один акцентный ультрамарин.

Статический сайт без JS и без зависимостей: один HTML, один CSS, локальные
шрифты, инлайновая SVG-графика, OG-изображение 1200×630.

- Исходный бриф и обоснование: `docs/PLAN.md`
- Проверенные факты и тексты: `docs/CONTENT.md`
- Арт-дирекция, отклонения от плана, аудит: `DESIGN.md`
- Протокол проверок: `tests/REPORT.md`, контрольные скриншоты: `tests/screenshots/`

## Статус

- Технически готово: сборка, 29 автопроверок, адаптив 320–1920, клавиатура,
  reduced motion, 200% zoom, скриншоты.
- **Блокер релиза:** нет подтверждённого прямого канала связи (Telegram, e-mail,
  форма). В исходных данных были только общие главные страницы Kwork, Fiverr и
  Upwork — они сохранены с честной подписью «Перейти на площадку».
- **Блокер контента:** нет проверенных ссылок на проекты и их скриншотов.
  Названия работ не оформлены ссылками, схемы подписаны «Концептуальная
  схема — не скриншот проекта».
- **Опубликовано:** <https://dalerfayz.github.io/dekonstruktion-kode/> —
  репозиторий `DalerFayz/dekonstruktion-kode`, GitHub Pages (GitHub Actions),
  HTTPS. Живой URL проверен 2026-12-26: HTML/CSS/шрифты/favicon/OG отдаются
  с 200, консоль чистая, переполнения нет на 320–1920 px.

## Быстрый старт

Нужен только Node.js ≥ 20. `npm install` не требуется: зависимостей нет,
`package-lock.json` отсутствует намеренно.

```sh
npm run build     # собрать dist/            (node scripts/build.mjs)
npm run check     # 29 проверок dist/        (node scripts/check.mjs)
npm run preview   # сервер dist/             (node scripts/serve.mjs)
npm run dev       # build + сервер
npm test          # build + check
```

Локальный адрес: <http://127.0.0.1:4321/dekonstruktion-kode/> — сервер
раздаёт `dist/` под тем же base, что и GitHub Pages. Корень `/` уводит на
base, запросы вне base получают 404.

```sh
node scripts/serve.mjs --port 4400 --base /dekonstruktion-kode/
```

## Структура

```text
src/
  index.html            разметка и весь контент; вставки SVG через <!-- include: art/file.svg -->
  styles/01…09-*.css    исходники стилей (склеиваются по имени в один main.css)
  art/*.svg             инлайновая графика: объект hero, схемы работ, иконки, знаки
  assets/               копируется в dist/assets как есть: шрифты + OFL, favicon, og.png
scripts/
  build.mjs             src/ → dist/ (вставки SVG, склейка CSS, копирование ассетов)
  check.mjs             проверки dist/: контент, SEO, ссылки, доступность, бюджеты
  serve.mjs             локальный сервер с base /dekonstruktion-kode/
docs/                   PLAN.md, CONTENT.md, SKILLS.md, skills-lock.json (бриф и провенанс)
tests/                  REPORT.md + screenshots/ (контрольные снимки)
.github/workflows/deploy.yml   сборка, проверка и публикация dist/ на GitHub Pages
.opencode/skills/       установленные skills (frontend-design, web-design-guidelines)
```

`dist/` — генерируемый каталог (в `.gitignore`), его правки затираются сборкой.
Внутри только то, что публикуется: `index.html`, `styles/main.css`,
`assets/**`, `.nojekyll`.

## Как править

### Контент

Весь текст — в `src/index.html`. Строки вида `<!-- include: art/kinomir.svg -->`
при сборке заменяются содержимым файла из `src/art/` с сохранением отступа.

Правила контента (проверяются в `check.mjs`):

- факты, описания, теги и стек — только из `docs/CONTENT.md`;
- никаких выдуманных метрик, отзывов, результатов, e-mail и `mailto:`;
- внешние ссылки — только подтверждённые адреса, с `target="_blank"` и
  `rel="noopener noreferrer"`, с видимым предупреждением об открытии новой
  вкладки (`.visually-hidden`);
- у каждой `<section>` есть `aria-labelledby`, ссылающийся на её `h2`;
- у каждого SVG: либо `aria-hidden="true" focusable="false"` (декоративный),
  либо `role="img"` + `<title>`/`<desc>` и `aria-labelledby`.

### Стили

Файлы `src/styles/NN-*.css` подключаются в порядке имён и склеиваются в
`dist/styles/main.css`. Токены (цвета, шрифты, ритм) — в `02-tokens.css`.
Пути к шрифтам в `01-fonts.css` записаны относительно итогового CSS:
`url("../assets/fonts/…")`. Все остальные `url()` — только локальные.

### Графика и ассеты

- `src/art/*.svg` — рукописные векторные схемы; вставляются в HTML как есть.
  Подписи внутри SVG стилизуются классами из CSS (`.sculpture .callout`,
  `.contact__mark .mark-caption`, `.mark-note` и т. д.).
- `src/assets/fonts/` — Golos Text и Unbounded (WOFF2, кириллица + латиница),
  лицензии OFL лежат рядом.
- `src/assets/og.png` (1200×630) и `src/assets/favicon.svg` копируются без
  изменений. OG-карточка сгенерирована из тех же шрифтов и объекта; при смене
  заголовка/бренда перегенерируйте её и проверьте `og:image:*` в `index.html`.
- После любых правок: `npm test`.

### Когда появятся материалы

- **Прямой контакт.** Добавьте проверенную ссылку (Telegram / e-mail / форма) в
  блок `#contact` и обновите `check.mjs`: список `allowed` во внешних ссылках,
  правило о трёх площадках и запрет `mailto:` (если он станет нужен). Подпись
  «Перейти на площадку» остаётся только у площадок.
- **Ссылки на проекты.** Подтверждённый URL превращает название работы в
  ссылку: внешняя ссылка получает `target="_blank"`, `rel`, уведомление о новой
  вкладке и стрелку; обновите проверку «названия проектов не ссылки» (или
  замените её на проверку подтверждённого списка URL).
- **Реальные скриншоты.** Замените соответствующую схему в `src/art/` на
  `<img>` с `width`, `height`, `alt`, `loading="lazy"` и честной подписью
  (например, «Скриншот проекта»). Для изображений `check.mjs` уже требует
  `alt`, `width`, `height`; при необходимости расширьте проверку путей.

## Публикация на GitHub Pages

Сайт уже опубликован по адресу
<https://dalerfayz.github.io/dekonstruktion-kode/> в репозитории
`github.com/DalerFayz/dekonstruktion-kode` (ветка `main`, этот каталог —
корень репозитория). Pages работает в режиме **GitHub Actions**; после
`git push` в `main` или ручного `gh workflow run deploy.yml` обновляется
живой сайт.

Чтобы пересоздать публикацию с нуля (другой владелец или имя):

1. Создайте на GitHub репозиторий `dekonstruktion-kode` и отправьте в ветку
   `main` содержимое этой папки (`sites/portfolio`), а не родительского проекта.
2. В репозитории: **Settings → Pages → Build and deployment → Source:
   GitHub Actions**. Workflow также вызывает `configure-pages` с
   `enablement: true`, поэтому на свежем репозитории Pages может включиться сам.
3. Push в `main` (или ручной запуск workflow) запускает `.github/workflows/deploy.yml`:
   `checkout@v7` → `setup-node@v7` (Node 22) → `configure-pages@v6` →
   `node scripts/build.mjs` + `node scripts/check.mjs` → `upload-pages-artifact@v5`
   (`path: dist`) → `deploy-pages@v5` в окружении `github-pages`.
   Артефакт собирается из `dist/`, рабочие файлы и `docs/` не публикуются.
4. Проверьте опубликованный адрес: страница открывается под
   `/dekonstruktion-kode/`, шрифты и favicon отдаются с 200, якоря и
   внешние ссылки работают, OG-карточка доступна по
   `…/dekonstruktion-kode/assets/og.png`, в консоли нет ошибок.
5. Прогоните Lighthouse на живом URL и зафиксируйте результат в `tests/REPORT.md`.

Права workflow: `contents: read`, `pages: write`, `id-token: write`;
concurrency `group: pages` без отмены активного деплоя.

### Смена адреса (другой владелец или имя репозитория)

Относительные ссылки (`./styles/…`, `./assets/…`, якоря) работают в любой
подпапке, поэтому менять нужно только абсолютные адреса:

- `src/index.html` — `canonical`, `og:url`, `og:image`, `twitter:image`;
- `scripts/check.mjs` — константа `SITE`;
- `README.md` / `DESIGN.md` / `tests/REPORT.md` — текстовые упоминания;
- при желании — `--base` у `serve.mjs` для локальной проверки другого base.

Если сайт публикуется в корень пользовательского сайта (`user.github.io`),
всё равно достаточно заменить абсолютные URL: относительные пути от корня
сработают так же.

## Проверки и бюджеты

`npm run check` выполняет 29 проверок по собранному `dist/`:

- документ и SEO: `lang=ru`, charset, viewport, длина title/description,
  canonical/OG/Twitter, OG PNG 1200×630, один `h1`, уникальные `id`,
  `aria-labelledby` у секций, landmarks, skip-link;
- контент: hero, все 3 проекта с описаниями/тегами/подписями, цепочка
  «изменения → контейнер → VPS», подход и факты, 4 услуги, весь стек,
  контакт, подвал;
- ссылки: только 3 разрешённых внешних адреса с `target`/`rel`/подписью,
  названия проектов не ссылки, все якоря существуют, относительные пути
  существуют в `dist/` и не начинаются с `/`, нет запрещённых строк и скриптов;
- доступность разметки: каждый SVG либо `role="img"` с `title`/`desc`, либо
  `aria-hidden`; изображения (если появятся) с `alt`, `width`, `height`;
- CSS и ассеты: все `url()` локальные и существуют, шрифты подключены, нет
  `@import` и внешних URL, поддержка `prefers-reduced-motion`, в `dist/` нет
  служебных файлов, есть `.nojekyll`;
- бюджеты: JS 0 KB (лимит 70 KB), шрифты 138.9 KB (лимит 250 KB),
  HTML + CSS + шрифты ≈ 213.7 KB (лимит 700 KB).

Фактические размеры сборки: `index.html` 46.4 KB, `styles/main.css` 28.4 KB,
4 шрифта 138.9 KB, `og.png` 106.5 KB, JS 0; весь `dist/` — 11 файлов, 329.3 KB.

## Чек-лист перед релизом

- [ ] Получен и добавлен хотя бы один прямой подтверждённый контакт.
- [x] Создан репозиторий, включены Pages, прошёл workflow, проверен живой URL.
- [ ] Проверены OG-превью и Lighthouse на проде.
- [ ] (Опционально) Добавлены подтверждённые ссылки на проекты и реальные скриншоты.
- [x] Обновлены `docs/PROJECT_STATE.md` и запись в `docs/SESSION_LOG.md`.
