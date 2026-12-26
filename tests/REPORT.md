# Протокол проверок

Дата: 2026-12-26. Окружение: Fedora 44, Node v22.22.2, Chromium 150.0.7871.186
(`/usr/bin/chromium-browser`, Playwright 1.x, Pillow 12.1.0).
Локальный сервер: `node scripts/serve.mjs --port 4321`, адрес
`http://127.0.0.1:4321/dekonstruktion-kode/` (тот же base, что у GitHub Pages).

## 1. Автоматические проверки сборки

```text
$ node scripts/build.mjs && node scripts/check.mjs
Сборка завершена: dist/
  index.html       46.4 KB   styles/main.css  28.4 KB
  4 × .woff2      138.9 KB   assets/og.png   106.5 KB
  favicon.svg       0.5 KB   OFL-лицензии     8.6 KB
  ИТОГО           329.3 KB (11 файлов, JS 0.0 KB)
Вставок SVG: 12 · CSS-файлов: 9
Пройдено проверок: 29/29
Все проверки пройдены.
```

Проверяются: `lang`, charset, viewport, title/description, canonical/OG/Twitter
(1200×630 PNG), один `h1`, уникальные `id`, `aria-labelledby` секций,
landmarks, skip-link; весь контент (hero, 3 проекта с описаниями/тегами и
подписями, цепочка CI/CD, подход, 4 услуги, стек из 4 групп, контакт, подвал);
внешние ссылки (только 3 площадки, `target=_blank`, `rel`, подпись), якоря,
относительные пути, запрещённые строки; разметка SVG и изображений; CSS
`url()`, шрифты, содержимое `dist/`, бюджеты.

## 2. Вьюпорты и переполнение

| Ширина | Высота | `scrollWidth − clientWidth` | Переполнение с отключённым `overflow-x: clip` | Загружено шрифтов (из 4) | Ошибки консоли / ответы ≥ 400 |
| --- | --- | --- | --- | --- | --- |
| 320 | 900 | 0 | нет | 4 | 0 / 0 |
| 360 | 900 | 0 | нет | 4 | 0 / 0 |
| 390 | 900 | 0 | нет | 4 | 0 / 0 |
| 640 | 900 | 0 | нет | 4 | 0 / 0 |
| 720 (200% zoom для 1440) | 900 | 0 | нет | 4 | 0 / 0 |
| 768 | 900 | 0 | нет | 4 | 0 / 0 |
| 900 | 900 | 0 | нет | 4 | 0 / 0 |
| 1024 | 900 | 0 | нет | 4 | 0 / 0 |
| 1280 | 900 | 0 | нет | 4 | 0 / 0 |
| 1366 | 900 | 0 | нет | 4 | 0 / 0 |
| 1440 | 900 | 0 | нет | 4 | 0 / 0 |
| 1920 | 900 | 0 | нет | 4 | 0 / 0 |

Дополнительно на 320, 390, 720, 900 и 1440 px проверено, что ни один видимый
элемент вне SVG и skip-link не выходит за левый/правый край вьюпорта.

## 3. Загрузка и сеть (1440×900)

Уникальные ответы: `200` для `/dekonstruktion-kode/` (text/html),
`styles/main.css` (text/css), 4 × `assets/fonts/*.woff2` (font/woff2),
`assets/favicon.svg` (image/svg+xml). Внешних запросов, 404 и ошибок
консоли/`pageerror` нет. `document.fonts`: `Golos Text 400–900 loaded`,
`Unbounded 400–800 loaded`.

## 4. Клавиатура, фокус, skip-link, якоря

Порядок Tab (12 элементов, все `:focus-visible`, контур `solid 3px`, offset
4 px, размер ≥ 44 px):

1. `a.skip-link` «Перейти к содержанию» (211×48)
2. `a.brand` «dekonstruktion.kode» (221×44)
3. «Работы» (55×44)
4. «Подход» (56×44)
5. «Компетенции» (101×44)
6. `a.header-contact` «Контакт» (103×44)
7. `a.button` «Обсудить задачу» (195×52)
8. `a.text-link` «Посмотреть работы» (157×44)
9. `a.contact__link` Kwork (480×60, белый контур на ультрамарине)
10. Fiverr (480×60, белый контур)
11. Upwork (480×60, белый контур)
12. `a.site-footer__top` «Наверх» (51×44)

Затем фокус уходит на `body` и циклически возвращается к skip-link.

- Skip-link при первом Tab видим в левом верхнем углу (10, 10; 211×48,
  контур ультрамарин), закрывает часть бренда, как и задумано.
- Enter на skip-link: `hash=#main`, `document.activeElement = MAIN#main`,
  контур у `main` погашен; следующий Tab ведёт на «Обсудить задачу» (мимо
  навигации шапки).
- Якоря из шапки (шапка 76 px, `scroll-padding-top: 100px`):

| Якорь | Верх секции, px | Низ шапки, px | Верх `h2`, px |
| --- | --- | --- | --- |
| `#work` | 100 | 76 | 172 |
| `#approach` | 100 | 76 | 216 |
| `#skills` | 100 | 76 | 216 |
| `#contact` | 119 (низ страницы) | 76 | 248 |

## 5. Движение и hover

- Покой после загрузки: `transform: none` у всех четырёх плит.
- Hover `.sculpture` (1440, fine pointer): плиты смещаются на
  `(-6, 6)`, `(-2, 2)`, `(3, -3)`, `(7, -7)` px; анимации `slab-settle-*`
  0.72 s; переход 0.45 s только по `transform`.
- Hover `.contact__link`: стрелка `↗` смещается на `(2, -2)` px.
- Hover бренда/навигации/кнопок: смена цвета и подчёркивания/фона.
- `reduced_motion=reduce`: `animation-name: none` (длительность 0.01 ms),
  `transform: none` у всех плит даже при наведении, `scroll-behavior: auto`.

## 6. 200% zoom и 200% текст

- 1440 px при 200% zoom эквивалентны 720 CSS px: `scrollWidth = clientWidth =
  720`, переполнения нет; страница перестраивается в планшетную раскладку.
- 720 px + корневой `font-size: 200%`: `scrollWidth = 720`, переполнения и
  выходящих узлов нет; заголовок и текст масштабируются, навигация остаётся
  доступной (на 720 px показывается мобильная шапка с брендом и «Контакт»,
  разделы — скроллом и подвалом).

## 7. Разметка

- `html.parser` по `dist/index.html`: незакрытых тегов нет, несовпадений
  вложенности нет, повторяющихся `id` нет, inline-обработчиков `on*` нет,
  `<script>` отсутствует.
- Все 12 `src/art/*.svg` и `src/assets/favicon.svg` — корректный XML
  (`xml.etree.ElementTree.parse`).
- `.github/workflows/deploy.yml` — валидный YAML (PyYAML). Версии actions
  сверены с GitHub API 2026-12-26: checkout v7.0.1, setup-node v7.2.0,
  configure-pages v6.0.0, upload-pages-artifact v5.0.1, deploy-pages v5.0.1;
  закреплены мажорные теги `@v7`, `@v7`, `@v6`, `@v5`, `@v5`.
- `deploy.yml` отработал на GitHub: push `main` — run `51968080312`
  (success, 47 с), ручной `workflow_dispatch` — run `51968518344`
  (success, 33 с) после переключения Pages на GitHub Actions.
- Live-путь: `https://dalerfayz.github.io/dekonstruktion-kode/`.

## 8. Контрольные скриншоты (`tests/screenshots/`)

| Файл | Размер | Что фиксирует |
| --- | --- | --- |
| `desktop-1440-hero.png` | 1440×900 | первый экран целиком, без прокрутки |
| `desktop-1440-full.png` | 1440×5512 | вся страница |
| `desktop-1440-contact.png` | 1440×783 | контактный блок с «собрано» |
| `focus-skip-link.png` | 520×140 | видимый skip-link при фокусе |
| `focus-contact-link-1440.png` | 1440×900 | белый контур на Kwork, стрелка, заголовок с `let’s ship it.` |
| `hover-sculpture-1440.png` | 553×584 | объект hero в hover-состоянии |
| `reduced-motion-1440.png` | 1440×900 | hero при `prefers-reduced-motion: reduce` |
| `tablet-768-hero.png` | 768×900 | планшетная шапка с навигацией, копия + объект |
| `mobile-390-hero.png` | 390×844 | мобильный первый экран: копия, кнопки, объект |
| `mobile-390-full.png` | 390×6505 | вся мобильная страница |
| `mobile-390-contact.png` | 390×727 | контактный блок на мобильном |
| `narrow-320-hero.png` | 320×700 | минимальная ширина, без переполнений |
| `narrow-320-contact.png` | 320×761 | контакт на 320: заголовок в две строки, ссылки читаемы |

Скриншоты сняты после финальных правок (`main[tabindex]`, безопасные поля,
`let’s ship it.`, `.nowrap`) при `deviceScaleFactor=1`.

## 9. Что не проверялось

- Lighthouse / полевые Core Web Vitals на опубликованном URL — Lighthouse CLI
  локально не установлен; LCP/CLS/INP подлежат замеру на проде.
- Проверка на физических устройствах (iOS Safari, Android Chrome): адаптив
  проверен в Chromium через Playwright; использованы только широко
  поддерживаемые свойства (`clamp`, `overflow: clip`, `text-wrap: balance`,
  `env()`, `backdrop-filter` с `-webkit-` префиксом).

## 10. Публикация и живой URL (2026-12-26)

- Репозиторий: `github.com/DalerFayz/dekonstruktion-kode` (ветка `main`,
  содержимое `sites/portfolio`).
- Адрес: <https://dalerfayz.github.io/dekonstruktion-kode/>; Pages →
  GitHub Actions. Первый деплой workflow (`51968080312`) лёг поверх
  устаревшей Jekyll-сборки; после переключения Source на Actions и ручного
  `workflow_dispatch` (`51968518344`, success) живой URL отдаёт новую
  главную.
- `curl`: HTML 200 47 485 байт, `title` = «Dekonstruktion.kode — Full-Stack /
  Backend developer»; `styles/main.css` 29 091; `assets/favicon.svg` 539;
  `assets/og.png` 109 027; `assets/fonts/unbounded-cyrillic.woff2` 31 424 и
  `golos-cyrillic.woff2` 22 032 — все 200, корректные `content-type`. Первый
  curl после деплоя получил старую страницу из edge-кэша GitHub Pages
  (`cache-control: max-age=600`, `age: 77`), повторный запрос после
  обновления — новый HTML.
- Живой Playwright-прогон (Chromium, 320/390/768/1440/1920): `scrollWidth −
  clientWidth = 0`, 0 ошибок консоли / `pageerror`, 0 ответов ≥ 400; 7
  уникальных ответов — все 200 (HTML, CSS, 4 шрифта, favicon); загружены
  `Golos Text` и `Unbounded`; один `h1`, 12 ссылок; внешние — только Kwork,
  Fiverr, Upwork.
- OG-превью в соцсетях и Lighthouse на проде не проверялись.
